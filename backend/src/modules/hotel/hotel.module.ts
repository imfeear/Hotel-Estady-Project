import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Reservation, ReservationSchema } from '../reservations/schema/reservation.schema';
import { HotelApplicationsController } from './controllers/hotel-applications.controller';
import { HotelsController } from './controllers/hotels.controller';
import { UploadsController } from './controllers/uploads.controller';
import { HotelApplication, HotelApplicationSchema } from './schemas/hotel-application.schema';
import { Hotel, HotelSchema } from './schemas/hotel.schema';
import { HotelApplicationsService } from './services/hotel-applications.service';
import { HotelsService } from './services/hotels.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Hotel.name, schema: HotelSchema },
      { name: HotelApplication.name, schema: HotelApplicationSchema },
      { name: Reservation.name, schema: ReservationSchema },
    ]),
  ],
  controllers: [HotelsController, HotelApplicationsController, UploadsController],
  providers: [HotelsService, HotelApplicationsService],
  exports: [HotelsService],
})
export class HotelModule {}
