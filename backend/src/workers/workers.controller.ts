import {
  Controller, Get, Post, Put, Patch, Delete,
  Body, Param, UseGuards, Request
} from '@nestjs/common';
import { WorkersService } from './workers.service';
import { CreateWorkerDto } from './dto/create-worker.dto';
import { UpdateWorkerDto } from './dto/update-worker.dto';
import { UpdateWorkerStatusDto } from './dto/update-worker-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@Controller('workers')
@UseGuards(JwtAuthGuard)
export class WorkersController {
  constructor(private readonly workersService: WorkersService) {}

  // Worker tạo hồ sơ (cho phép nhiều hồ sơ)
  @Post()
  @Roles(UserRole.WORKER)
  @UseGuards(RolesGuard)
  create(@Request() req, @Body() dto: CreateWorkerDto) {
    return this.workersService.create(req.user.id, dto);
  }

  // Worker xem hồ sơ mới nhất của mình (giữ nguyên cho submissions và các service khác)
  @Get('me')
  @Roles(UserRole.WORKER)
  @UseGuards(RolesGuard)
  getMe(@Request() req) {
    return this.workersService.findByUserId(req.user.id);
  }

  // Worker xem tất cả hồ sơ của mình
  @Get('me/all')
  @Roles(UserRole.WORKER)
  @UseGuards(RolesGuard)
  getAllMe(@Request() req) {
    return this.workersService.findAllByUserId(req.user.id);
  }

  // Worker cập nhật hồ sơ mới nhất
  @Put('me')
  @Roles(UserRole.WORKER)
  @UseGuards(RolesGuard)
  updateMe(@Request() req, @Body() dto: UpdateWorkerDto) {
    return this.workersService.update(req.user.id, dto);
  }

  // Worker xóa 1 hồ sơ theo id
  @Delete('me/:id')
  @Roles(UserRole.WORKER)
  @UseGuards(RolesGuard)
  deleteMe(@Request() req, @Param('id') id: string) {
    return this.workersService.deleteOne(req.user.id, id);
  }

  // Admin xem tất cả hồ sơ
  @Get()
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  findAll() {
    return this.workersService.findAll();
  }

  // Admin xem 1 hồ sơ
  @Get(':id')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  findOne(@Param('id') id: string) {
    return this.workersService.findOne(id);
  }

  // Admin duyệt/từ chối hồ sơ
  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateWorkerStatusDto) {
    return this.workersService.updateStatus(id, dto.status);
  }
}