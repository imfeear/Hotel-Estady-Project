import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateProfileDto {
  @IsString() @IsNotEmpty() @MaxLength(100) name!: string;
  @IsEmail() email!: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(180) address?: string;
  @IsOptional() @IsString() @MaxLength(500) bio?: string;
}

export class ChangePasswordDto {
  @IsString() @IsNotEmpty() currentPassword!: string;
  @IsString() @MinLength(6) newPassword!: string;
}

export class UpdateNotificationsDto {
  @IsBoolean() reservations!: boolean;
  @IsBoolean() messages!: boolean;
  @IsBoolean() offers!: boolean;
}

export class AddPaymentMethodDto {
  @IsString() @Matches(/^\d{13,19}$/) cardNumber!: string;
  @IsInt() @Min(1) @Max(12) expiryMonth!: number;
  @IsInt() @Min(2026) @Max(2100) expiryYear!: number;
  @IsString() @Matches(/^\d{3,4}$/) securityCode!: string;
  @IsString() @IsNotEmpty() @MaxLength(100) holderName!: string;
}

export class AddPayoutAccountDto {
  @IsString() @IsNotEmpty() @MaxLength(100) bankName!: string;
  @IsIn(['corrente', 'poupanca']) accountType!: string;
  @IsString() @Length(4, 20) @Matches(/^\d+$/) accountNumber!: string;
}

export class UpdateSecurityDto {
  @IsBoolean() twoFactorEnabled!: boolean;
}

export class DeactivateAccountDto {
  @IsString() @IsNotEmpty() password!: string;
}
