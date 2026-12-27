import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AccountService } from './account.service';
import {
  AddPaymentMethodDto,
  AddPayoutAccountDto,
  ChangePasswordDto,
  DeactivateAccountDto,
  UpdateNotificationsDto,
  UpdateProfileDto,
  UpdateSecurityDto,
} from './dtos/account.dto';

interface AuthenticatedRequest {
  user: { userId: string };
}

@Controller('account')
@UseGuards(JwtAuthGuard)
export class AccountController {
  constructor(private readonly accountService: AccountService) {}
  @Get() getAccount(@Request() request: AuthenticatedRequest) {
    return this.accountService.getAccount(request.user.userId);
  }
  @Patch('profile') updateProfile(
    @Request() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.accountService.updateProfile(request.user.userId, dto);
  }
  @Patch('password') @HttpCode(HttpStatus.NO_CONTENT) changePassword(
    @Request() request: AuthenticatedRequest,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.accountService.changePassword(request.user.userId, dto);
  }
  @Patch('security') updateSecurity(
    @Request() request: AuthenticatedRequest,
    @Body() dto: UpdateSecurityDto,
  ) {
    return this.accountService.updateSecurity(request.user.userId, dto);
  }
  @Patch('notifications') updateNotifications(
    @Request() request: AuthenticatedRequest,
    @Body() dto: UpdateNotificationsDto,
  ) {
    return this.accountService.updateNotifications(request.user.userId, dto);
  }
  @Get('favorites') getFavorites(@Request() request: AuthenticatedRequest) {
    return this.accountService.getFavoriteHotelIds(request.user.userId);
  }
  @Put('favorites/:hotelId') addFavorite(
    @Request() request: AuthenticatedRequest,
    @Param('hotelId') hotelId: string,
  ) {
    return this.accountService.addFavorite(request.user.userId, hotelId);
  }
  @Delete('favorites/:hotelId') removeFavorite(
    @Request() request: AuthenticatedRequest,
    @Param('hotelId') hotelId: string,
  ) {
    return this.accountService.removeFavorite(request.user.userId, hotelId);
  }
  @Post('payment-methods') addPaymentMethod(
    @Request() request: AuthenticatedRequest,
    @Body() dto: AddPaymentMethodDto,
  ) {
    return this.accountService.addPaymentMethod(request.user.userId, dto);
  }
  @Patch('payment-methods/:id/default') setDefaultPaymentMethod(
    @Request() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.accountService.setDefaultPaymentMethod(request.user.userId, id);
  }
  @Delete('payment-methods/:id') @HttpCode(HttpStatus.NO_CONTENT) removePaymentMethod(
    @Request() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.accountService.removePaymentMethod(request.user.userId, id);
  }
  @Patch('payout-account') updatePayoutAccount(
    @Request() request: AuthenticatedRequest,
    @Body() dto: AddPayoutAccountDto,
  ) {
    return this.accountService.updatePayoutAccount(request.user.userId, dto);
  }
  @Delete() @HttpCode(HttpStatus.NO_CONTENT) deactivate(
    @Request() request: AuthenticatedRequest,
    @Body() dto: DeactivateAccountDto,
  ) {
    return this.accountService.deactivate(request.user.userId, dto.password);
  }
}
