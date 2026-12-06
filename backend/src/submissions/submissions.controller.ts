import {
  Controller, Get, Post, Patch,
  Body, Param, Query, UseGuards, Request
} from '@nestjs/common';
import { SubmissionsService } from './submissions.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { UpdateSubmissionStatusDto } from './dto/update-submission-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@Controller('submissions')
@UseGuards(JwtAuthGuard)
export class SubmissionsController {
  constructor(private readonly submissionsService: SubmissionsService) {}

  // Admin tạo submission
  @Post()
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  create(@Request() req, @Body() dto: CreateSubmissionDto) {
    return this.submissionsService.create(dto, req.user.id);
  }

  // Admin xem tất cả
  @Get()
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  findAll() {
    return this.submissionsService.findAll();
  }

  // Worker xem các job được giới thiệu
  @Get('my-jobs')
  @Roles(UserRole.WORKER)
  @UseGuards(RolesGuard)
  findMyJobs(@Request() req) {
    return this.submissionsService.findMyJobs(req.user.id);
  }

  // Employer xem các worker được giới thiệu (có thể lọc theo job)
  @Get('my-workers')
  @Roles(UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  findMyWorkers(@Request() req, @Query('jobRequestId') jobRequestId?: string) {
    return this.submissionsService.findMyWorkers(req.user.id, jobRequestId);
  }

  // Thống kê theo job request
  @Get('stats/:jobRequestId')
  @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  getJobStats(@Param('jobRequestId') jobRequestId: string) {
    return this.submissionsService.getJobStats(jobRequestId);
  }

  @Get('worker/:workerId')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  findByWorkerId(@Param('workerId') workerId: string) {
    return this.submissionsService.findByWorkerId(workerId);
  }

  // Xem 1 submission
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.submissionsService.findOne(id);
  }

  // Cập nhật trạng thái — admin và employer
  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.EMPLOYER)
  @UseGuards(RolesGuard)
  updateStatus(@Request() req, @Param('id') id: string, @Body() dto: UpdateSubmissionStatusDto) {
    return this.submissionsService.updateStatus(id, dto, req.user.id);
  }
}