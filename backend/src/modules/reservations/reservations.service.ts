import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ReservationStatus } from '../../common/enums/reservation-status.enum';
import { Hotel, HotelDocument } from '../hotel/schemas/hotel.schema';
import { PromotionsService } from '../promotions/promotions.service';
import { CreateReservationDto } from './dtos/create-reservation.dto';
import { Reservation, ReservationDocument } from './schema/reservation.schema';

const CLEANING_FEE = 150;
const SERVICE_FEE = 303;

interface EmbeddedRoom {
  _id: Types.ObjectId;
  price: number;
  adultsCapacity: number;
  childrenCapacity: number;
}

@Injectable()
export class ReservationsService {
  constructor(
    @InjectModel(Reservation.name) private readonly reservationModel: Model<ReservationDocument>,
    @InjectModel(Hotel.name) private readonly hotelModel: Model<HotelDocument>,
    private readonly promotionsService: PromotionsService,
  ) {}

  async create(userId: string, dto: CreateReservationDto) {
    const [year, month, day] = dto.checkIn.slice(0, 10).split('-').map(Number);
    const checkInCompare = new Date(year, month - 1, day);
    checkInCompare.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkInCompare < today) {
      throw new BadRequestException('Não é possível realizar reservas para datas no passado.');
    }

    const checkIn = new Date(dto.checkIn);
    const checkOut = new Date(dto.checkOut);
    const hotel = await this.hotelModel.findById(dto.hotelId).exec();

    if (!hotel) {
      throw new NotFoundException(`Hotel com ID ${dto.hotelId} não encontrado`);
    }

    const hotelRooms = hotel.rooms as unknown as EmbeddedRoom[];
    const requestedRoomIds = new Set(dto.roomIds);
    const selectedRooms = hotelRooms.filter((room) => requestedRoomIds.has(room._id.toString()));

    if (selectedRooms.length !== dto.roomIds.length) {
      throw new NotFoundException('Um ou mais quartos não pertencem ao hotel selecionado');
    }

    this.validateGuestCapacity(selectedRooms, dto.adultsCount, dto.childrenUnder5Count);
    const nights = this.calculateNights(checkIn, checkOut);
    const roomObjectIds = dto.roomIds.map((roomId) => new Types.ObjectId(roomId));

    const conflictingReservation = await this.reservationModel.exists({
      hotelId: hotel._id,
      roomIds: { $in: roomObjectIds },
      status: ReservationStatus.CONFIRMED,
      checkIn: { $lt: checkOut },
      checkOut: { $gt: checkIn },
    });

    if (conflictingReservation) {
      throw new ConflictException(
        'Um ou mais quartos não estão disponíveis nas datas selecionadas',
      );
    }

    const pricePerNight = selectedRooms.reduce((total, room) => total + room.price, 0);
    const roomCost = this.roundCurrency(pricePerNight * nights);

    const pricing = await this.promotionsService.calculateBestDiscount({
      hotelId: dto.hotelId,
      checkIn,
      checkOut,
      adultsCount: dto.adultsCount,
      hasKidsUnder5: dto.childrenUnder5Count > 0,
      baseCost: roomCost,
    });

    const discountAmount = this.roundCurrency(pricing.discountAmount);
    const finalCost = this.roundCurrency(roomCost - discountAmount + CLEANING_FEE + SERVICE_FEE);
    const appliedPromotionPercentage =
      roomCost > 0 ? this.roundPercentage((discountAmount / roomCost) * 100) : 0;

    const newReservationId = new Types.ObjectId();
    const confirmationCode = `JH-${newReservationId.toString().slice(-8).toUpperCase()}`;

    const reservation = new this.reservationModel({
      _id: newReservationId,
      userId: new Types.ObjectId(userId),
      hotelId: hotel._id,
      roomIds: roomObjectIds,
      checkIn,
      checkOut,
      adultsCount: dto.adultsCount,
      childrenUnder5Count: dto.childrenUnder5Count,
      status: ReservationStatus.CONFIRMED,
      roomCost,
      cleaningFee: CLEANING_FEE,
      serviceFee: SERVICE_FEE,
      appliedPromotion: pricing.appliedPromotion,
      appliedPromotionPercentage,
      discountAmount,
      finalCost,
      confirmedAt: new Date(),
      confirmationCode,
    });

    return reservation.save();
  }

  async processAdminCode(code: string, action: 'checkin' | 'checkout') {
    const reservation = await this.reservationModel.findOne({ confirmationCode: code }).exec();
    if (!reservation) {
      throw new NotFoundException('Reserva não encontrada. Verifique o código digitado.');
    }

    if (reservation.status === ReservationStatus.CANCELLED) {
      throw new BadRequestException('Esta reserva foi cancelada e não pode ter a entrada registrada.');
    }

    if (action === 'checkin') {
      if (reservation.isCheckedIn)
        throw new BadRequestException('A entrada já foi registrada para esta reserva.');
      reservation.isCheckedIn = true;
      reservation.status = ReservationStatus.IN_PROGRESS; // Muda o status
      reservation.actualCheckInAt = new Date(); // Registra a hora
    } else if (action === 'checkout') {
      if (!reservation.isCheckedIn)
        throw new BadRequestException(
          'Não é possível registrar a saída antes de registrar a entrada.',
        );
      if (reservation.isCheckedOut) throw new BadRequestException('A saída já foi registrada.');
      reservation.isCheckedOut = true;
      reservation.status = ReservationStatus.FINISHED; // Muda o status
      reservation.actualCheckOutAt = new Date(); // Registra a hora
    }

    return reservation.save();
  }

  async cancel(userId: string, reservationId: string) {
    const reservation = await this.findOwnedReservation(userId, reservationId);

    if (reservation.status !== ReservationStatus.CONFIRMED) {
      throw new BadRequestException('Somente reservas confirmadas podem ser canceladas');
    }

    const millisecondsUntilCheckIn = reservation.checkIn.getTime() - Date.now();
    const cancellationDeadline = 3 * 86_400_000;
    if (millisecondsUntilCheckIn <= cancellationDeadline) {
      throw new BadRequestException(
        'O cancelamento exige mais de 3 dias de antecedência em relação à data de entrada',
      );
    }

    reservation.status = ReservationStatus.CANCELLED;
    reservation.cancelledAt = new Date();

    return reservation.save();
  }

  async history(userId: string) {
    return this.reservationModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .exec();
  }

  findOneForUser(userId: string, reservationId: string) {
    return this.findOwnedReservation(userId, reservationId);
  }

  findAll() {
    return this.reservationModel.find().sort({ createdAt: -1 }).exec();
  }

  async updateStatus(reservationId: string, status: ReservationStatus) {
    if (!Types.ObjectId.isValid(reservationId)) {
      throw new NotFoundException(`Reserva com ID ${reservationId} não encontrada`);
    }
    const reservation = await this.reservationModel.findById(reservationId).exec();
    if (!reservation) {
      throw new NotFoundException(`Reserva com ID ${reservationId} não encontrada`);
    }
    reservation.status = status;
    if (status === ReservationStatus.CANCELLED) reservation.cancelledAt = new Date();
    return reservation.save();
  }

  async remove(reservationId: string): Promise<void> {
    if (!Types.ObjectId.isValid(reservationId)) {
      throw new NotFoundException(`Reserva com ID ${reservationId} não encontrada`);
    }
    const result = await this.reservationModel.findByIdAndDelete(reservationId).exec();
    if (!result) {
      throw new NotFoundException(`Reserva com ID ${reservationId} não encontrada`);
    }
  }

  private validateGuestCapacity(
    rooms: EmbeddedRoom[],
    adultsCount: number,
    childrenUnder5Count: number,
  ): void {
    const adultsCapacity = rooms.reduce((total, room) => total + room.adultsCapacity, 0);
    const childrenCapacity = rooms.reduce((total, room) => total + room.childrenCapacity, 0);

    if (adultsCount > adultsCapacity || childrenUnder5Count > childrenCapacity) {
      throw new BadRequestException(
        'Os quartos selecionados não têm capacidade suficiente para todos os hóspedes',
      );
    }
  }

  private async findOwnedReservation(userId: string, reservationId: string) {
    if (!Types.ObjectId.isValid(reservationId)) {
      throw new NotFoundException(`Reserva com ID ${reservationId} não encontrada`);
    }

    const reservation = await this.reservationModel
      .findOne({ _id: new Types.ObjectId(reservationId), userId: new Types.ObjectId(userId) })
      .exec();

    if (!reservation) {
      throw new NotFoundException(`Reserva com ID ${reservationId} não encontrada`);
    }

    return reservation;
  }

  private calculateNights(checkIn: Date, checkOut: Date): number {
    const millisecondsPerDay = 86_400_000;
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / millisecondsPerDay);

    if (nights <= 0) {
      throw new BadRequestException('A data de saída deve ser posterior à data de entrada');
    }
    return nights;
  }

  private roundCurrency(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
  private roundPercentage(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}
