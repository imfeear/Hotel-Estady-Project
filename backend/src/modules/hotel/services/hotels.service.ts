import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { ReservationStatus } from '../../../common/enums/reservation-status.enum';
import { Reservation, ReservationDocument } from '../../reservations/schema/reservation.schema';
import { CreateHotelDto, UpdateHotelDto } from '../dtos/hotel.dto';
import { Hotel, HotelDocument } from '../schemas/hotel.schema';

export interface HotelSearchFilters {
  city?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  checkIn?: string;
  checkOut?: string;
}

interface SearchRoom {
  _id: Types.ObjectId;
  price: number;
  adultsCapacity: number;
  childrenCapacity: number;
}

interface SearchHotel {
  _id: Types.ObjectId;
  rooms: SearchRoom[];
  [key: string]: unknown;
}

@Injectable()
export class HotelsService {
  constructor(
    @InjectModel(Hotel.name) private readonly hotelModel: Model<HotelDocument>,
    @InjectModel(Reservation.name)
    private readonly reservationModel: Model<ReservationDocument>,
  ) {}

  async create(createHotelDto: CreateHotelDto, createdBy?: string): Promise<HotelDocument> {
    return new this.hotelModel({ ...createHotelDto, createdBy }).save();
  }

  async findAll(filters: HotelSearchFilters = {}): Promise<SearchHotel[]> {
    const period = this.parseSearchPeriod(filters.checkIn, filters.checkOut);
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new BadRequestException('O preço mínimo não pode ser maior que o preço máximo');
    }

    const match: Record<string, unknown> = {};
    if (filters.city?.trim()) {
      const escaped = filters.city.trim().replace(/[.*+?^$()|[\]\\]/g, '\\$&');
      match.$or = [
        { city: { $regex: escaped, $options: 'i' } },
        { country: { $regex: escaped, $options: 'i' } },
        { name: { $regex: escaped, $options: 'i' } },
      ];
    }
    if (filters.category?.trim()) match.categories = filters.category.trim();

    const hotels = await this.hotelModel
      .aggregate<SearchHotel>([{ $match: match }, this.activePromotionsLookup()])
      .exec();

    const unavailableRoomsByHotel = new Map<string, Set<string>>();
    if (period) {
      const conflicts = await this.reservationModel
        .find(
          {
            status: ReservationStatus.CONFIRMED,
            checkIn: { $lt: period.checkOut },
            checkOut: { $gt: period.checkIn },
          },
          { hotelId: 1, roomIds: 1 },
        )
        .lean()
        .exec();

      for (const conflict of conflicts) {
        const hotelId = conflict.hotelId.toString();
        const unavailable = unavailableRoomsByHotel.get(hotelId) ?? new Set<string>();
        for (const roomId of conflict.roomIds) unavailable.add(roomId.toString());
        unavailableRoomsByHotel.set(hotelId, unavailable);
      }
    }

    return hotels.filter((hotel) => {
      const unavailable = unavailableRoomsByHotel.get(hotel._id.toString()) ?? new Set<string>();
      const availableRooms = (hotel.rooms ?? []).filter(
        (room) => !unavailable.has(room._id.toString()),
      );

      if (period && availableRooms.length === 0) return false;

      if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
        const hasRoomInPriceRange = availableRooms.some(
          (room) =>
            (filters.minPrice === undefined || room.price >= filters.minPrice) &&
            (filters.maxPrice === undefined || room.price <= filters.maxPrice),
        );
        if (!hasRoomInPriceRange) return false;
      }

      if (filters.guests !== undefined) {
        const combinedCapacity = availableRooms.reduce(
          (total, room) => total + room.adultsCapacity + room.childrenCapacity,
          0,
        );
        if (combinedCapacity < filters.guests) return false;
      }

      return true;
    });
  }

  async findOne(id: string): Promise<SearchHotel> {
    this.assertValidHotelId(id);
    const hotel = await this.hotelModel
      .aggregate<SearchHotel>([
        { $match: { _id: new Types.ObjectId(id) } },
        this.activePromotionsLookup(),
      ])
      .exec();
    if (!hotel.length) throw new NotFoundException(`Hotel com ID ${id} não encontrado`);
    return hotel[0];
  }

  async update(id: string, updateHotelDto: UpdateHotelDto): Promise<SearchHotel> {
    this.assertValidHotelId(id);
    const updatedHotel = await this.hotelModel
      .findByIdAndUpdate(id, updateHotelDto, { new: true, runValidators: true })
      .exec();
    if (!updatedHotel) throw new NotFoundException(`Hotel com ID ${id} não encontrado`);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    this.assertValidHotelId(id);
    const result = await this.hotelModel.findByIdAndDelete(id).exec();
    if (!result) throw new NotFoundException(`Hotel com ID ${id} não encontrado`);
  }

  private parseSearchPeriod(
    checkInValue?: string,
    checkOutValue?: string,
  ): { checkIn: Date; checkOut: Date } | null {
    if (!checkInValue && !checkOutValue) return null;
    if (!checkInValue || !checkOutValue) {
      throw new BadRequestException('Informe as datas de entrada e saída em conjunto');
    }

    const checkIn = new Date(checkInValue);
    const checkOut = new Date(checkOutValue);
    if (checkOut <= checkIn) {
      throw new BadRequestException('A data de saída deve ser posterior à data de entrada');
    }
    return { checkIn, checkOut };
  }

  private activePromotionsLookup(): PipelineStage.Lookup {
    return {
      $lookup: {
        from: 'promotions',
        let: { hotelId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: { $in: ['$$hotelId', '$hotelIds'] },
              startDate: { $lte: new Date() },
              endDate: { $gte: new Date() },
            },
          },
        ],
        as: 'activePromotions',
      },
    };
  }

  private assertValidHotelId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(`Hotel com ID ${id} não encontrado`);
    }
  }
}
