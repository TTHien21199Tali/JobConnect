import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobRequest, JobStatus } from './entities/job-request.entity';
import { CreateJobRequestDto } from './dto/create-job-request.dto';
import { UpdateJobRequestDto } from './dto/update-job-request.dto';
import { EmployersService } from '../employers/employers.service';

@Injectable()
export class JobRequestsService {
  constructor(
    @InjectRepository(JobRequest)
    private jobRequestsRepository: Repository<JobRequest>,
    private employersService: EmployersService,
  ) {}

  // Employer tạo yêu cầu tuyển dụng
  async create(userId: string, dto: CreateJobRequestDto): Promise<JobRequest> {
    // Lấy hồ sơ employer của user
    const employer = await this.employersService.findByUserId(userId);

    const jobRequest = this.jobRequestsRepository.create({
      employerId: employer.id,
      jobTitle: dto.jobTitle,
      salaryMin: dto.salaryMin,
      salaryMax: dto.salaryMax,
      status: JobStatus.OPEN,
    });

    return this.jobRequestsRepository.save(jobRequest);
  }

  // Xem tất cả yêu cầu tuyển dụng
  findAll(): Promise<JobRequest[]> {
    return this.jobRequestsRepository.find({
      relations: ['employer'],
      order: { createdAt: 'DESC' },
    });
  }

  // Xem 1 yêu cầu tuyển dụng
  async findOne(id: string): Promise<JobRequest> {
    const jobRequest = await this.jobRequestsRepository.findOne({
      where: { id },
      relations: ['employer'],
    });
    if (!jobRequest) {
      throw new NotFoundException('Không tìm thấy yêu cầu tuyển dụng');
    }
    return jobRequest;
  }

  // Employer cập nhật yêu cầu
  async update(userId: string, id: string, dto: UpdateJobRequestDto): Promise<JobRequest> {
    const employer = await this.employersService.findByUserId(userId);
    const jobRequest = await this.findOne(id);

    // Kiểm tra yêu cầu có thuộc về employer này không
    if (jobRequest.employerId !== employer.id) {
      throw new ForbiddenException('Bạn không có quyền cập nhật yêu cầu này');
    }

    Object.assign(jobRequest, dto);
    return this.jobRequestsRepository.save(jobRequest);
  }

  // Admin cập nhật trạng thái
  async updateStatus(id: string, status: JobStatus): Promise<JobRequest> {
    const jobRequest = await this.findOne(id);
    jobRequest.status = status;
    return this.jobRequestsRepository.save(jobRequest);
  }

  // Employer xóa yêu cầu
  async remove(userId: string, id: string): Promise<{ message: string }> {
    const employer = await this.employersService.findByUserId(userId);
    const jobRequest = await this.findOne(id);

    if (jobRequest.employerId !== employer.id) {
      throw new ForbiddenException('Bạn không có quyền xóa yêu cầu này');
    }

    await this.jobRequestsRepository.remove(jobRequest);
    return { message: 'Xóa yêu cầu tuyển dụng thành công' };
  }
}