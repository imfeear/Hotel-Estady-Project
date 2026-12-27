import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PromotionType } from '../../common/enums/promotion-type.enum';
import { Hotel } from '../hotel/schemas/hotel.schema';
import { CreatePromotionDto } from './dtos/create-promotion.dto';
import { HolidayScope, Promotion } from './schema/promotion.schema';

export interface CalculateDiscountPayload {
  hotelId: string;
  checkIn: Date;
  checkOut: Date;
  adultsCount: number;
  hasKidsUnder5: boolean;
  baseCost: number;
}

@Injectable()
export class PromotionsService {
  constructor(
    @InjectModel(Promotion.name) private readonly promotionModel: Model<Promotion>,
    @InjectModel(Hotel.name) private readonly hotelModel: Model<Hotel>,
  ) {}

  async calculateBestDiscount(payload: CalculateDiscountPayload) {
    const validDiscounts: Array<{ type: PromotionType; percentage: number }> = [];
    if (payload.hasKidsUnder5) {
      validDiscounts.push({ type: PromotionType.KIDS_DISCOUNT, percentage: 2 });
    }
    if (payload.adultsCount >= 8) {
      validDiscounts.push({ type: PromotionType.GROUP_DISCOUNT, percentage: 5 });
    }

    const activeHoliday = await this.promotionModel
      .findOne({
        hotelIds: new Types.ObjectId(payload.hotelId),
        startDate: { $lt: payload.checkOut },
        endDate: { $gte: payload.checkIn },
      })
      .lean();
    if (activeHoliday) {
      validDiscounts.push({ type: PromotionType.HOLIDAY_DISCOUNT, percentage: 10 });
    }

    const bestDiscount = validDiscounts.reduce<{ type: PromotionType; percentage: number } | null>(
      (best, current) => (!best || current.percentage > best.percentage ? current : best),
      null,
    );
    const discountAmount = bestDiscount
      ? payload.baseCost * (bestDiscount.percentage / 100)
      : 0;

    return {
      baseCost: payload.baseCost,
      appliedPromotion: bestDiscount?.type ?? null,
      discountAmount,
      finalCost: payload.baseCost - discountAmount,
    };
  }

  async create(dto: CreatePromotionDto) {
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    if (endDate < startDate) {
      throw new BadRequestException('A data final da promoção deve ser igual ou posterior à inicial');
    }

    const hotelFilter = dto.scope === HolidayScope.GLOBAL ? {} : { country: dto.country };
    const hotels = await this.hotelModel.find(hotelFilter, { _id: 1 }).lean().exec();
    const hotelIds = hotels.map((hotel) => hotel._id);
    if (hotelIds.length === 0) {
      throw new BadRequestException('Nenhum hotel corresponde ao escopo da promoção');
    }

    return new this.promotionModel({ ...dto, startDate, endDate, hotelIds }).save();
  }
}
