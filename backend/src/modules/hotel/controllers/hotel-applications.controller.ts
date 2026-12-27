import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { UserRole } from '../../../auth/schemas/user.schema';
import { ApiResponse } from '../../../common/dto/api-response.dto';
import { CreateHotelDto } from '../dtos/hotel.dto';
import { RejectHotelApplicationDto } from '../dtos/review-hotel-application.dto';
import { HotelApplicationsService } from '../services/hotel-applications.service';

interface AuthenticatedRequest {
  user: { userId: string; email: string };
}

@ApiTags('Solicitações de hotéis')
@ApiBearerAuth()
@Controller('hotel-applications')
export class HotelApplicationsController {
  constructor(private readonly applicationsService: HotelApplicationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async create(
    @Body() createHotelDto: CreateHotelDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<ApiResponse<unknown>> {
    const data = await this.applicationsService.create(
      request.user.userId,
      request.user.email,
      createHotelDto,
    );
    return new ApiResponse(data, HttpStatus.CREATED, 'Solicitação enviada para análise');
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  async findMine(@Req() request: AuthenticatedRequest): Promise<ApiResponse<unknown>> {
    const data = await this.applicationsService.findMine(request.user.userId);
    return new ApiResponse(data, HttpStatus.OK, 'Solicitações carregadas com sucesso');
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAll(): Promise<ApiResponse<unknown>> {
    const data = await this.applicationsService.findAll();
    return new ApiResponse(data, HttpStatus.OK, 'Solicitações carregadas com sucesso');
  }

  @Patch(':id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async approve(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<ApiResponse<unknown>> {
    const data = await this.applicationsService.approve(id, request.user.userId);
    return new ApiResponse(data, HttpStatus.OK, 'Hotel aprovado e publicado com sucesso');
  }

  @Patch(':id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async reject(
    @Param('id') id: string,
    @Body() body: RejectHotelApplicationDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<ApiResponse<unknown>> {
    const data = await this.applicationsService.reject(id, request.user.userId, body.reason);
    return new ApiResponse(data, HttpStatus.OK, 'Solicitação rejeitada');
  }
}
