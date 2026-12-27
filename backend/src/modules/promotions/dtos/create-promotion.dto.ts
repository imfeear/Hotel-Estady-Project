import { IsString, IsDateString, IsEnum, ValidateIf, IsNotEmpty } from 'class-validator';
import { HolidayScope } from '../schema/promotion.schema';

export class CreatePromotionDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsEnum(HolidayScope)
  scope!: HolidayScope;

  @ValidateIf((o: CreatePromotionDto) => o.scope === HolidayScope.LOCAL)
  @IsString()
  @IsNotEmpty()
  country?: string;
}
