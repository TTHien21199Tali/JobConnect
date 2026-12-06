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

  async create(userId: string, dto: CreateJobRequestDto): Promise<JobRequest> {
    const employer = await this.employersService.findByUserId(userId);
    const jobRequest = this.jobRequestsRepository.create({
      employerId: employer.id,
      jobTitle: dto.jobTitle,
      salaryMin: dto.salaryMin,
      salaryMax: dto.salaryMax,
      quantity: dto.quantity ?? 1,
      description: dto.description,
      requirements: dto.requirements,
      workLocation: dto.workLocation,
      experienceLevelId: dto.experienceLevelId,
      provinceId: dto.provinceId,
      districtId: dto.districtId,
      status: JobStatus.OPEN,
    });
    return this.jobRequestsRepository.save(jobRequest);
  }

  findAll(): Promise<JobRequest[]> {
    return this.jobRequestsRepository.find({
      relations: ['employer', 'experienceLevel', 'province', 'district'],
      order: { createdAt: 'DESC' },
    });
  }

  // Employer xem job của mình
  async findByEmployer(userId: string): Promise<JobRequest[]> {
    const employer = await this.employersService.findByUserId(userId);
    return this.jobRequestsRepository.find({
      where: { employerId: employer.id },
      relations: ['employer', 'experienceLevel', 'province', 'district'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<JobRequest> {
    const jobRequest = await this.jobRequestsRepository.findOne({
      where: { id },
      relations: ['employer', 'experienceLevel', 'province', 'district'],
    });
    if (!jobRequest) throw new NotFoundException('Không tìm thấy yêu cầu tuyển dụng');
    return jobRequest;
  }

  async update(userId: string, id: string, dto: UpdateJobRequestDto): Promise<JobRequest> {
    const employer = await this.employersService.findByUserId(userId);
    const jobRequest = await this.findOne(id);
    if (jobRequest.employerId !== employer.id) {
      throw new ForbiddenException('Bạn không có quyền cập nhật yêu cầu này');
    }
    Object.assign(jobRequest, {
      jobTitle: dto.jobTitle ?? jobRequest.jobTitle,
      salaryMin: dto.salaryMin ?? jobRequest.salaryMin,
      salaryMax: dto.salaryMax ?? jobRequest.salaryMax,
      quantity: dto.quantity ?? jobRequest.quantity,
      description: dto.description ?? jobRequest.description,
      requirements: dto.requirements ?? jobRequest.requirements,
      workLocation: dto.workLocation ?? jobRequest.workLocation,
      experienceLevelId: dto.experienceLevelId ?? jobRequest.experienceLevelId,
      provinceId: dto.provinceId ?? jobRequest.provinceId,
      districtId: dto.districtId ?? jobRequest.districtId,
    });
    return this.jobRequestsRepository.save(jobRequest);
  }

  async updateStatus(id: string, status: JobStatus): Promise<JobRequest> {
    const jobRequest = await this.findOne(id);
    jobRequest.status = status;
    return this.jobRequestsRepository.save(jobRequest);
  }

  async remove(userId: string, id: string): Promise<{ message: string }> {
    const employer = await this.employersService.findByUserId(userId);
    const jobRequest = await this.findOne(id);
    if (jobRequest.employerId !== employer.id) {
      throw new ForbiddenException('Bạn không có quyền xóa yêu cầu này');
    }
    await this.jobRequestsRepository.remove(jobRequest);
    return { message: 'Xóa yêu cầu tuyển dụng thành công' };
  }

  // Employer đóng tin tuyển dụng
  async closeJob(userId: string, id: string): Promise<JobRequest> {
    const employer = await this.employersService.findByUserId(userId);
    const jobRequest = await this.findOne(id);
    if (jobRequest.employerId !== employer.id) {
      throw new ForbiddenException('Bạn không có quyền đóng tin này');
    }
    jobRequest.status = JobStatus.CLOSED;
    return this.jobRequestsRepository.save(jobRequest);
  }
}