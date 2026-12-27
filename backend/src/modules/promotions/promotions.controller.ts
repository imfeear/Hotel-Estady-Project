import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { UserRole } from '../../auth/schemas/user.schema';
import { CreatePromotionDto } from './dtos/create-promotion.dto';
import { PromotionsService } from './promotions.service';

@ApiTags('Promoções')
@ApiBearerAuth()
@Controller('promotions')
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  create(@Body() createPromotionDto: CreatePromotionDto) {
    return this.promotionsService.create(createPromotionDto);
  }

  @Get('test-discount')
  testDiscount(
    @Query()
    query: {
      hotelId: string;
      checkIn: string;
      checkOut: string;
      adultsCount: string;
      hasKidsUnder5: string;
      baseCost: string;
    },
  ) {
    return this.promotionsService.calculateBestDiscount({
      hotelId: query.hotelId,
      checkIn: new Date(query.checkIn),
      checkOut: new Date(query.checkOut),
      adultsCount: Number(query.adultsCount),
      hasKidsUnder5: query.hasKidsUnder5 === 'true',
      baseCost: Number(query.baseCost),
    });
  }
}
