import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateHotelDto } from '../dtos/hotel.dto';
import {
  HotelApplication,
  HotelApplicationDocument,
  HotelApplicationStatus,
} from '../schemas/hotel-application.schema';
import { HotelsService } from './hotels.service';

@Injectable()
export class HotelApplicationsService {
  constructor(
    @InjectModel(HotelApplication.name)
    private readonly applicationModel: Model<HotelApplicationDocument>,
    private readonly hotelsService: HotelsService,
  ) {}

  async create(applicantId: string, applicantEmail: string, hotel: CreateHotelDto) {
    const application = await new this.applicationModel({
      applicantId: new Types.ObjectId(applicantId),
      applicantEmail,
      hotel: { ...hotel },
      status: HotelApplicationStatus.PENDING,
    }).save();

    return this.toResponse(application);
  }

  async findMine(applicantId: string) {
    const applications = await this.applicationModel
      .find({ applicantId: new Types.ObjectId(applicantId) })
      .sort({ createdAt: -1 })
      .exec();
    return applications.map((application) => this.toResponse(application));
  }

  async findAll() {
    const applications = await this.applicationModel.find().sort({ createdAt: -1 }).exec();
    return applications.map((application) => this.toResponse(application, true));
  }

  async approve(id: string, reviewerId: string) {
    this.assertValidId(id);
    const application = await this.applicationModel
      .findOneAndUpdate(
        { _id: id, status: HotelApplicationStatus.PENDING },
        { status: HotelApplicationStatus.PROCESSING },
        { new: true },
      )
      .exec();
    if (!application) await this.throwUnavailable(id);

    const lockedApplication = application as HotelApplicationDocument;
    try {
      const hotel = await this.hotelsService.create(
        lockedApplication.hotel as unknown as CreateHotelDto,
        lockedApplication.applicantId.toString(),
      );
      lockedApplication.status = HotelApplicationStatus.APPROVED;
      lockedApplication.hotelId = hotel._id;
      lockedApplication.reviewedBy = new Types.ObjectId(reviewerId);
      lockedApplication.reviewedAt = new Date();
      lockedApplication.rejectionReason = undefined;
      await lockedApplication.save();
      return this.toResponse(lockedApplication, true);
    } catch (error) {
      lockedApplication.status = HotelApplicationStatus.PENDING;
      await lockedApplication.save();
      throw error;
    }
  }

  async reject(id: string, reviewerId: string, reason: string) {
    this.assertValidId(id);
    const application = await this.applicationModel
      .findOneAndUpdate(
        { _id: id, status: HotelApplicationStatus.PENDING },
        {
          status: HotelApplicationStatus.REJECTED,
          rejectionReason: reason.trim(),
          reviewedBy: new Types.ObjectId(reviewerId),
          reviewedAt: new Date(),
        },
        { new: true },
      )
      .exec();
    if (!application) await this.throwUnavailable(id);
    return this.toResponse(application as HotelApplicationDocument, true);
  }

  private toResponse(application: HotelApplicationDocument, includeApplicant = false) {
    return {
      id: application._id.toString(),
      status:
        application.status === HotelApplicationStatus.PROCESSING
          ? HotelApplicationStatus.PENDING
          : application.status,
      hotel: application.hotel,
      createdAt: application.createdAt,
      reviewedAt: application.reviewedAt,
      rejectionReason: application.rejectionReason,
      hotelId: application.hotelId?.toString(),
      ...(includeApplicant
        ? {
            applicantId: application.applicantId.toString(),
            applicantEmail: application.applicantEmail,
          }
        : {}),
    };
  }

  private assertValidId(id: string): void {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Solicitação não encontrada.');
  }

  private async throwUnavailable(id: string): Promise<never> {
    const exists = await this.applicationModel.exists({ _id: id });
    if (!exists) throw new NotFoundException('Solicitação não encontrada.');
    throw new BadRequestException('Esta solicitação já foi analisada ou está sendo processada.');
  }
}
