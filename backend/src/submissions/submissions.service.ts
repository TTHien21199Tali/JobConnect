import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Submission, SubmissionStatus } from './entities/submission.entity';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { UpdateSubmissionStatusDto } from './dto/update-submission-status.dto';
import { WorkersService } from '../workers/workers.service';
import { EmployersService } from '../employers/employers.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { WorkerStatus } from '../workers/entities/worker.entity';
import { JobRequest } from '../job-requests/entities/job-request.entity';

@Injectable()
export class SubmissionsService {
  constructor(
    @InjectRepository(Submission)
    private submissionsRepository: Repository<Submission>,
    @InjectRepository(JobRequest)
    private jobRequestsRepository: Repository<JobRequest>, 
    private workersService: WorkersService,
    private employersService: EmployersService,
    private notificationsService: NotificationsService,
    private activityLogsService: ActivityLogsService,
  ) {}

  async create(dto: CreateSubmissionDto, adminId?: string): Promise<Submission> {
    const submission = this.submissionsRepository.create({
      workerId: dto.workerId,
      jobRequestId: dto.jobRequestId,
      status: SubmissionStatus.SENT,
    });
    const saved = await this.submissionsRepository.save(submission);

    const worker = await this.workersService.findOne(dto.workerId);

    // Thông báo cho worker (giữ nguyên)
    await this.notificationsService.create({
      userId: worker.userId,
      type: 'submission_sent',
      jobRequestId: dto.jobRequestId,
      submissionId: saved.id,
      title: '🎯 Bạn có cơ hội việc làm mới!',
      message: 'Hồ sơ của bạn đã được giới thiệu đến nhà tuyển dụng. Vào mục "Việc làm của tôi" để xem chi tiết.',
    });

    // 👇 Thêm mới: thông báo cho employer
    const jobRequest = await this.jobRequestsRepository.findOne({
      where: { id: dto.jobRequestId },
      relations: ['employer'],
    });
    if (jobRequest?.employer?.userId) {
      await this.notificationsService.create({
        userId: jobRequest.employer.userId,
        type: 'new_application',
        jobRequestId: dto.jobRequestId,
        submissionId: saved.id,
        title: '👤 Có ứng viên mới!',
        message: `Hồ sơ của ${worker.fullName} vừa được giới thiệu vào tin tuyển dụng của bạn.`,
      });
    }

    // Ghi activity log (giữ nguyên)
    if (adminId) {
      await this.activityLogsService.log(
        adminId,
        'create_submission',
        'submission',
        saved.id,
      );
    }

    return saved;
  }

  findAll(): Promise<Submission[]> {
    return this.submissionsRepository.find({
      relations: ['worker', 'jobRequest', 'jobRequest.employer'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Submission> {
    const submission = await this.submissionsRepository.findOne({
      where: { id },
      relations: ['worker', 'jobRequest', 'jobRequest.employer'],
    });
    if (!submission) throw new NotFoundException('Không tìm thấy submission');
    return submission;
  }

  async findMyJobs(userId: string): Promise<Submission[]> {
    const workers = await this.workersService.findAllByUserId(userId);
    if (!workers.length) return [];
    const workerIds = workers.map(w => w.id);
    return this.submissionsRepository.find({
      where: { workerId: In(workerIds) },
      relations: ['jobRequest', 'jobRequest.employer'],
      order: { createdAt: 'DESC' },
    });
  }

  async findMyWorkers(userId: string, jobRequestId?: string): Promise<Submission[]> {
    const employer = await this.employersService.findByUserId(userId);
    const query = this.submissionsRepository
      .createQueryBuilder('submission')
      .leftJoinAndSelect('submission.worker', 'worker')
      .leftJoinAndSelect('submission.jobRequest', 'jobRequest')
      .where('jobRequest.employerId = :employerId', { employerId: employer.id });

    if (jobRequestId) {
      query.andWhere('submission.jobRequestId = :jobRequestId', { jobRequestId });
    }

    return query.orderBy('submission.createdAt', 'DESC').getMany();
  }

  async updateStatus(id: string, dto: UpdateSubmissionStatusDto, actorId?: string): Promise<Submission> {
    const submission = await this.findOne(id);
    const { status } = dto;

    submission.status = status;

    if (status === SubmissionStatus.INTERVIEWING) {
      if (!dto.interviewDate) throw new BadRequestException('Vui lòng cung cấp ngày phỏng vấn');
      submission.interviewDate = new Date(dto.interviewDate);
      submission.interviewLocation = dto.interviewLocation || '';
      submission.interviewNote = dto.interviewNote || '';
    }

    if (status === SubmissionStatus.HIRED) {
      submission.hiredAt = new Date();
      await this.workersService.updateStatus(submission.workerId, WorkerStatus.WORKING);
    }

    if (status === SubmissionStatus.REJECTED) {
      submission.rejectionReason = dto.rejectionReason || '';
      const worker = await this.workersService.findOne(submission.workerId);
      if (worker.status === WorkerStatus.WORKING) {
        await this.workersService.updateStatus(submission.workerId, WorkerStatus.APPROVED);
      }
    }

    if (status === SubmissionStatus.ENDED) {
      submission.endedAt = new Date();
      submission.endedReason = dto.endedReason || '';
      await this.workersService.updateStatus(submission.workerId, WorkerStatus.APPROVED);
    }

    const updated = await this.submissionsRepository.save(submission);

    // Gửi thông báo cho worker
    const worker = await this.workersService.findOne(submission.workerId);
    const notificationMap: Record<string, { title: string; message: string; type: string }> = {
      [SubmissionStatus.REVIEWING]: {
        type: 'submission_reviewing',
        title: '👀 Nhà tuyển dụng đang xem hồ sơ',
        message: 'Nhà tuyển dụng đang xem xét hồ sơ của bạn.',
      },
      [SubmissionStatus.INTERVIEWING]: {
        type: 'submission_interviewing',
        title: '📅 Bạn được mời phỏng vấn!',
        message: `Bạn có lịch phỏng vấn vào ${dto.interviewDate}${dto.interviewLocation ? ` tại ${dto.interviewLocation}` : ''}.`,
      },
      [SubmissionStatus.HIRED]: {
        type: 'submission_hired',
        title: '🎉 Chúc mừng! Bạn được nhận vào làm!',
        message: 'Nhà tuyển dụng đã chấp nhận bạn. Chào mừng bạn đến với công việc mới!',
      },
      [SubmissionStatus.REJECTED]: {
        type: 'submission_rejected',
        title: '😔 Hồ sơ bị từ chối',
        message: dto.rejectionReason
          ? `Nhà tuyển dụng không phù hợp lần này. Lý do: ${dto.rejectionReason}`
          : 'Nhà tuyển dụng không phù hợp lần này. Đừng nản lòng, sẽ có cơ hội khác!',
      },
      [SubmissionStatus.ENDED]: {
        type: 'submission_ended',
        title: '📋 Hợp đồng đã kết thúc',
        message: dto.endedReason
          ? `Hợp đồng của bạn đã kết thúc. Lý do: ${dto.endedReason}`
          : 'Hợp đồng của bạn đã kết thúc. Chúc bạn tìm được công việc mới phù hợp!',
      },
    };

    if (notificationMap[status]) {
      await this.notificationsService.create({
        userId: worker.userId,
        ...notificationMap[status],
        jobRequestId: submission.jobRequestId,   // 👈 thêm
        submissionId: submission.id,             // 👈 thêm
      });
    }

    // Ghi activity log
    if (actorId) {
      const statusLabels: Record<string, string> = {
        reviewing: 'Chuyển sang đang xem xét',
        interviewing: 'Mời phỏng vấn',
        hired: 'Xác nhận được nhận vào làm',
        rejected: 'Từ chối ứng viên',
        ended: 'Kết thúc hợp đồng',
      };
      await this.activityLogsService.log(
        actorId,
        `update_submission_${status}`,
        'submission',
        id,
      );
    }

    return updated;
  }

  async findByWorkerId(workerId: string): Promise<Submission[]> {
    return this.submissionsRepository.find({
      where: { workerId },
      relations: ['jobRequest', 'jobRequest.employer'],
      order: { createdAt: 'DESC' },
    });
  }

  async getJobStats(jobRequestId: string) {
    const submissions = await this.submissionsRepository.find({
      where: { jobRequestId },
    });
    return {
      total: submissions.length,
      sent: submissions.filter(s => s.status === SubmissionStatus.SENT).length,
      reviewing: submissions.filter(s => s.status === SubmissionStatus.REVIEWING).length,
      interviewing: submissions.filter(s => s.status === SubmissionStatus.INTERVIEWING).length,
      hired: submissions.filter(s => s.status === SubmissionStatus.HIRED).length,
      rejected: submissions.filter(s => s.status === SubmissionStatus.REJECTED).length,
      ended: submissions.filter(s => s.status === SubmissionStatus.ENDED).length,
    };
  }
}