import { Model, Types } from 'mongoose';
import {
  HotelApplicationDocument,
  HotelApplicationStatus,
} from '../schemas/hotel-application.schema';
import { HotelApplicationsService } from './hotel-applications.service';
import { HotelsService } from './hotels.service';

describe('HotelApplicationsService', () => {
  const applicationId = new Types.ObjectId();
  const applicantId = new Types.ObjectId();
  const reviewerId = new Types.ObjectId();
  const hotelId = new Types.ObjectId();

  function application() {
    return {
      _id: applicationId,
      applicantId,
      applicantEmail: 'host@example.com',
      hotel: { name: 'Hotel Teste' },
      status: HotelApplicationStatus.PENDING,
      createdAt: new Date(),
      updatedAt: new Date(),
      save: jest.fn().mockImplementation(function (this: unknown) {
        return Promise.resolve(this);
      }),
    } as unknown as HotelApplicationDocument;
  }

  it('publishes the hotel and marks the application as approved', async () => {
    const locked = application();
    const model = {
      findOneAndUpdate: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(locked) }),
    } as unknown as Model<HotelApplicationDocument>;
    const hotels = {
      create: jest.fn().mockResolvedValue({ _id: hotelId }),
    } as unknown as HotelsService;
    const service = new HotelApplicationsService(model, hotels);

    const result = await service.approve(applicationId.toString(), reviewerId.toString());

    expect(hotels.create).toHaveBeenCalledWith(locked.hotel, applicantId.toString());
    expect(locked.status).toBe(HotelApplicationStatus.APPROVED);
    expect(locked.hotelId).toEqual(hotelId);
    expect(result.hotelId).toBe(hotelId.toString());
  });

  it('stores the rejection reason for the applicant', async () => {
    const rejected = application();
    rejected.status = HotelApplicationStatus.REJECTED;
    rejected.rejectionReason = 'Envie uma foto externa mais clara.';
    const model = {
      findOneAndUpdate: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(rejected) }),
    } as unknown as Model<HotelApplicationDocument>;
    const service = new HotelApplicationsService(model, {} as HotelsService);

    const result = await service.reject(
      applicationId.toString(),
      reviewerId.toString(),
      'Envie uma foto externa mais clara.',
    );

    expect(result.status).toBe(HotelApplicationStatus.REJECTED);
    expect(result.rejectionReason).toBe('Envie uma foto externa mais clara.');
  });
});
