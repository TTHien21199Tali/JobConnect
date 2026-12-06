import {
  Controller, Get, Post, Put, Patch, Delete,
  Body, Param, UseGuards, Request
} from '@nestjs/common';
import { JobRequestsService } from './job-requests.service';
import { CreateJobRequestDto } from './dto/create-job-request.dto';
import { UpdateJobRequestDto } from './dto/update-job-request.dto';
import { UpdateJobRequestStatusDto } from './dto/update-job-request-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@Controller('job-requests')
@UseGuards(JwtAuthGuard)
export class JobRequestsController {
  constructor(private readonly jobRequestsService: JobRequestsService) {}

  @Post()
  @Roles(UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  create(@Request() req, @Body() dto: CreateJobRequestDto) {
    return this.jobRequestsService.create(req.user.id, dto);
  }

  // Employer xem job của mình
  @Get('my')
  @Roles(UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  findMy(@Request() req) {
    return this.jobRequestsService.findByEmployer(req.user.id);
  }

  // Worker & Admin xem tất cả
  @Get()
  findAll() {
    return this.jobRequestsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.jobRequestsService.findOne(id);
  }

  @Put(':id')
  @Roles(UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  update(@Request() req, @Param('id') id: string, @Body() dto: UpdateJobRequestDto) {
    return this.jobRequestsService.update(req.user.id, id, dto);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateJobRequestStatusDto) {
    return this.jobRequestsService.updateStatus(id, dto.status);
  }

  @Delete(':id')
  @Roles(UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  remove(@Request() req, @Param('id') id: string) {
    return this.jobRequestsService.remove(req.user.id, id);
  }

  // Employer đóng tin tuyển dụng
  @Patch(':id/close')
  @Roles(UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  closeJob(@Request() req, @Param('id') id: string) {
    return this.jobRequestsService.closeJob(req.user.id, id);
  }
}