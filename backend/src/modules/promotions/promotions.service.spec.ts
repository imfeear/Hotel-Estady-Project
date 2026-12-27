import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { PromotionType } from '../../common/enums/promotion-type.enum';
import { PromotionsService } from './promotions.service';

describe('PromotionsService', () => {
  let promotionModel: { findOne: jest.Mock };
  let service: PromotionsService;

  beforeEach(() => {
    promotionModel = { findOne: jest.fn() };
    service = new PromotionsService(promotionModel as never, {} as never);
  });

  function payload(overrides: Partial<Parameters<PromotionsService['calculateBestDiscount']>[0]> = {}) {
    return {
      hotelId: new Types.ObjectId().toString(),
      checkIn: new Date('2026-12-20T00:00:00.000Z'),
      checkOut: new Date('2026-12-22T00:00:00.000Z'),
      adultsCount: 2,
      hasKidsUnder5: false,
      baseCost: 1000,
      ...overrides,
    };
  }

  it('applies the largest eligible automatic discount', async () => {
    promotionModel.findOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });

    const result = await service.calculateBestDiscount(
      payload({ adultsCount: 8, hasKidsUnder5: true }),
    );

    expect(result.appliedPromotion).toBe(PromotionType.GROUP_DISCOUNT);
    expect(result.discountAmount).toBe(50);
    expect(result.finalCost).toBe(950);
  });

  it('prioritizes the 10% holiday discount over other discounts', async () => {
    promotionModel.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({ name: 'Feriado' }),
    });

    const result = await service.calculateBestDiscount(
      payload({ adultsCount: 8, hasKidsUnder5: true }),
    );

    expect(result.appliedPromotion).toBe(PromotionType.HOLIDAY_DISCOUNT);
    expect(result.discountAmount).toBe(100);
  });

  it('rejects a promotion with an inverted date range', async () => {
    await expect(
      service.create({
        name: 'Inválida',
        startDate: '2026-12-31',
        endDate: '2026-12-01',
        scope: 'global' as never,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
