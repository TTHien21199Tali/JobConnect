import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Submission, SubmissionStatus } from './entities/submission.entity';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { WorkersService } from '../workers/workers.service';
import { EmployersService } from '../employers/employers.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class SubmissionsService {
  constructor(
    @InjectRepository(Submission)
    private submissionsRepository: Repository<Submission>,
    private workersService: WorkersService,
    private employersService: EmployersService,
    private notificationsService: NotificationsService,
  ) {}

  // Admin tạo submission
  async create(dto: CreateSubmissionDto): Promise<Submission> {
    const submission = this.submissionsRepository.create({
      workerId: dto.workerId,
      jobRequestId: dto.jobRequestId,
      status: SubmissionStatus.SENT,
    });
    const saved = await this.submissionsRepository.save(submission);

    // Lấy thông tin worker để gửi thông báo
    const worker = await this.workersService.findOne(dto.workerId);
    await this.notificationsService.create({
      userId: worker.userId,
      title: '🎯 Bạn có cơ hội việc làm mới!',
      message: 'Admin đã giới thiệu bạn đến một nhà tuyển dụng. Vào mục "Việc làm của tôi" để xem chi tiết.',
    });

    return saved;
  }

  // Admin xem tất cả submissions
  findAll(): Promise<Submission[]> {
    return this.submissionsRepository.find({
      relations: ['worker', 'jobRequest', 'jobRequest.employer'],
      order: { createdAt: 'DESC' },
    });
  }

  // Xem 1 submission
  async findOne(id: string): Promise<Submission> {
    const submission = await this.submissionsRepository.findOne({
      where: { id },
      relations: ['worker', 'jobRequest', 'jobRequest.employer'],
    });
    if (!submission) {
      throw new NotFoundException('Không tìm thấy submission');
    }
    return submission;
  }

  // Worker xem các job được giới thiệu
  async findMyJobs(userId: string): Promise<Submission[]> {
    const worker = await this.workersService.findByUserId(userId);
    return this.submissionsRepository.find({
      where: { workerId: worker.id },
      relations: ['jobRequest', 'jobRequest.employer'],
      order: { createdAt: 'DESC' },
    });
  }

  // Employer xem các worker được giới thiệu
  async findMyWorkers(userId: string): Promise<Submission[]> {
    const employer = await this.employersService.findByUserId(userId);
    return this.submissionsRepository
      .createQueryBuilder('submission')
      .leftJoinAndSelect('submission.worker', 'worker')
      .leftJoinAndSelect('submission.jobRequest', 'jobRequest')
      .where('jobRequest.employerId = :employerId', { employerId: employer.id })
      .orderBy('submission.createdAt', 'DESC')
      .getMany();
  }

  // Admin cập nhật trạng thái + gửi thông báo
  async updateStatus(id: string, status: SubmissionStatus): Promise<Submission> {
    const submission = await this.findOne(id);
    submission.status = status;
    const updated = await this.submissionsRepository.save(submission);

    // Gửi thông báo cho Worker
    const worker = await this.workersService.findOne(submission.workerId);
    const message = status === SubmissionStatus.ACCEPTED
      ? 'Chúc mừng! Nhà tuyển dụng đã chấp nhận hồ sơ của bạn.'
      : 'Rất tiếc! Nhà tuyển dụng đã từ chối hồ sơ của bạn lần này.';

    await this.notificationsService.create({
      userId: worker.userId,
      title: status === SubmissionStatus.ACCEPTED ? '🎉 Hồ sơ được chấp nhận!' : '😔 Hồ sơ bị từ chối',
      message,
    });

    return updated;
  }
}