import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { UserRole } from '../../../auth/schemas/user.schema';
import { ApiResponse } from '../../../common/dto/api-response.dto';
import { CreateHotelDto, UpdateHotelDto } from '../dtos/hotel.dto';
import { SearchHotelsDto } from '../dtos/search-hotels.dto';
import { HotelsService } from '../services/hotels.service';

@ApiTags('Hotéis')
@ApiBearerAuth()
@Controller('hotels')
export class HotelsController {
  constructor(private readonly hotelsService: HotelsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async create(@Body() createHotelDto: CreateHotelDto): Promise<ApiResponse<unknown>> {
    const data = await this.hotelsService.create(createHotelDto);
    return new ApiResponse(data, HttpStatus.CREATED, 'Hotel criado com sucesso');
  }

  @Get()
  async findAll(@Query() query: SearchHotelsDto): Promise<ApiResponse<unknown>> {
    const data = await this.hotelsService.findAll({
      city: query.city ?? query.location,
      category: query.category,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice ?? query.price,
      guests: query.guests,
      checkIn: query.checkIn,
      checkOut: query.checkOut,
    });
    return new ApiResponse(data, HttpStatus.OK, 'Hoteis carregados com sucesso');
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<ApiResponse<unknown>> {
    const data = await this.hotelsService.findOne(id);
    return new ApiResponse(data, HttpStatus.OK, 'Hotel carregado com sucesso');
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string,
    @Body() updateHotelDto: UpdateHotelDto,
  ): Promise<ApiResponse<unknown>> {
    const data = await this.hotelsService.update(id, updateHotelDto);
    return new ApiResponse(data, HttpStatus.OK, 'Hotel atualizado com sucesso');
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string): Promise<void> {
    await this.hotelsService.remove(id);
  }
}
