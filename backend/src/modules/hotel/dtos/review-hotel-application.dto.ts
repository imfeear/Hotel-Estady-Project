import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class RejectHotelApplicationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}
