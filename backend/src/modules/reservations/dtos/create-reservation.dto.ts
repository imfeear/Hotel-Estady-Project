import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDateString,
  IsInt,
  IsMongoId,
  Min,
} from 'class-validator';

export class CreateReservationDto {
  @IsMongoId()
  hotelId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsMongoId({ each: true })
  roomIds!: string[];

  @IsDateString()
  checkIn!: string;

  @IsDateString()
  checkOut!: string;

  @IsInt()
  @Min(1)
  adultsCount!: number;

  @IsInt()
  @Min(0)
  childrenUnder5Count: number = 0;
}
