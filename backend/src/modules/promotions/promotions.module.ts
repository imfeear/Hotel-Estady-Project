import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../auth/auth.module';
import { Hotel, HotelSchema } from '../hotel/schemas/hotel.schema';
import { PromotionsController } from './promotions.controller';
import { PromotionsService } from './promotions.service';
import { Promotion, PromotionSchema } from './schema/promotion.schema';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: Promotion.name, schema: PromotionSchema },
      { name: Hotel.name, schema: HotelSchema },
    ]),
  ],
  controllers: [PromotionsController],
  providers: [PromotionsService],
  exports: [PromotionsService],
})
export class PromotionsModule {}
