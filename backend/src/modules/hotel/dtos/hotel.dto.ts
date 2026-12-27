import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/mapped-types';
import { RoomType } from '../../../common/enums/room-type.enum';

export class RoomDto {
  @IsEnum(RoomType) @IsOptional() type?: RoomType;
  @IsString() @IsNotEmpty() name!: string;
  @IsString() @IsNotEmpty() description!: string;
  @IsNumber() @Min(1) adultsCapacity!: number;
  @IsNumber() @Min(0) childrenCapacity!: number;
  @IsNumber() @Min(0) price!: number;
}

export class HotelHostDto {
  @IsString() @IsNotEmpty() name!: string;
  @IsString() @IsOptional() avatarUrl?: string;
  @IsString() @IsOptional() bio?: string;
  @IsBoolean() @IsOptional() isSuperhost?: boolean;
}

export class CreateHotelDto {
  @IsString() @IsNotEmpty() name!: string;
  @IsString() @IsNotEmpty() description!: string;
  @IsString() @IsNotEmpty() city!: string;
  @IsString() @IsNotEmpty() country!: string;
  @IsNumber() @Min(-90) @Max(90) latitude!: number;
  @IsNumber() @Min(-180) @Max(180) longitude!: number;
  @IsString() @IsNotEmpty() imageUrl!: string;
  @IsNumber() @Min(0) price!: number;
  @IsNumber() @Min(0) @Max(5) rating!: number;
  @IsString() @IsNotEmpty() dateRange!: string;
  @IsString() @IsOptional() badge?: string;
  @IsArray() @IsString({ each: true }) @IsOptional() categories?: string[];
  @ValidateNested() @Type(() => HotelHostDto) host!: HotelHostDto;
  @IsString() @IsOptional() cancellationPolicy?: string;
  @IsArray() @ValidateNested({ each: true }) @Type(() => RoomDto) @IsOptional() rooms?: RoomDto[];
}
export class UpdateHotelDto extends PartialType(CreateHotelDto) {}
