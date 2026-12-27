import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { UserRole } from '../../auth/schemas/user.schema';
import { CreateReservationDto } from './dtos/create-reservation.dto';
import { UpdateReservationStatusDto } from './dtos/update-reservation-status.dto';
import { ReservationsService } from './reservations.service';

interface AuthenticatedRequest {
  user: { userId: string; email: string; role: UserRole };
}

@ApiTags('Reservas')
@ApiBearerAuth()
@Controller('reservations')
@UseGuards(JwtAuthGuard)
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Request() request: AuthenticatedRequest, @Body() dto: CreateReservationDto) {
    return this.reservationsService.create(request.user.userId, dto);
  }

  @Get('history')
  history(@Request() request: AuthenticatedRequest) {
    return this.reservationsService.history(request.user.userId);
  }

  @Get('admin/all')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.reservationsService.findAll();
  }

  @Patch('admin/process-code')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  processAdminCode(@Body() body: { code: string; action: 'checkin' | 'checkout' }) {
    return this.reservationsService.processAdminCode(body.code, body.action);
  }

  @Patch('admin/:id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateReservationStatusDto) {
    return this.reservationsService.updateStatus(id, dto.status);
  }

  @Delete('admin/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.reservationsService.remove(id);
  }

  @Patch(':id/cancel')
  cancel(@Request() request: AuthenticatedRequest, @Param('id') reservationId: string) {
    return this.reservationsService.cancel(request.user.userId, reservationId);
  }

  @Get(':id')
  findOne(@Request() request: AuthenticatedRequest, @Param('id') reservationId: string) {
    return this.reservationsService.findOneForUser(request.user.userId, reservationId);
  }
}
