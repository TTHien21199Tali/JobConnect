import {
  Controller, Get, Post, Put, Patch,
  Body, Param, UseGuards, Request
} from '@nestjs/common';
import { EmployersService } from './employers.service';
import { CreateEmployerDto } from './dto/create-employer.dto';
import { UpdateEmployerDto } from './dto/update-employer.dto';
import { UpdateEmployerStatusDto } from './dto/update-employer-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@Controller('employers')
@UseGuards(JwtAuthGuard)
export class EmployersController {
  constructor(private readonly employersService: EmployersService) {}

  // Employer tạo hồ sơ
  @Post()
  @Roles(UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  create(@Request() req, @Body() dto: CreateEmployerDto) {
    return this.employersService.create(req.user.id, dto);
  }

  // Employer xem hồ sơ của mình
  @Get('me')
  @Roles(UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  getMe(@Request() req) {
    return this.employersService.findByUserId(req.user.id);
  }

  // Employer cập nhật hồ sơ
  @Put('me')
  @Roles(UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  updateMe(@Request() req, @Body() dto: UpdateEmployerDto) {
    return this.employersService.update(req.user.id, dto);
  }

  // Admin xem tất cả hồ sơ
  @Get()
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  findAll() {
    return this.employersService.findAll();
  }

  // Admin xem 1 hồ sơ
  @Get(':id')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  findOne(@Param('id') id: string) {
    return this.employersService.findOne(id);
  }

  // Admin duyệt/từ chối hồ sơ
  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateEmployerStatusDto) {
    return this.employersService.updateStatus(id, dto.status);
  }
}