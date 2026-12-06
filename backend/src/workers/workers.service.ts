import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Worker, WorkerStatus } from './entities/worker.entity';
import { CreateWorkerDto } from './dto/create-worker.dto';
import { UpdateWorkerDto } from './dto/update-worker.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';

@Injectable()
export class WorkersService {
  constructor(
    @InjectRepository(Worker)
    private workersRepository: Repository<Worker>,
    private notificationsService: NotificationsService,
    private activityLogsService: ActivityLogsService,
  ) {}

  async create(userId: string, dto: CreateWorkerDto): Promise<Worker> {
    const worker = this.workersRepository.create({
      userId,
      fullName: dto.fullName,
      phone: dto.phone,
      email: dto.email,
      dateOfBirth: dto.dateOfBirth,
      gender: dto.gender,
      address: dto.address,
      desired_positions: dto.desiredPositions,
      experienceLevelId: dto.experienceLevelId,
      experienceDescription: dto.experienceDescription,
      desiredProvinceId: dto.desiredProvinceId,
      desiredDistrictId: dto.desiredDistrictId,
      desiredWorkZoneId: dto.desiredWorkZoneId,
      desiredRadius: dto.desiredRadius,
      desiredSalaryMin: dto.desiredSalaryMin,
      desiredSalaryMax: dto.desiredSalaryMax,
      cvUrl: dto.cvUrl,
      avatarUrl: dto.avatarUrl,
      status: WorkerStatus.PENDING,
    });
    return this.workersRepository.save(worker);
  }

  // Giữ nguyên — dùng bởi submissions.service.ts và GET /workers/me
  async findByUserId(userId: string): Promise<Worker> {
    const worker = await this.workersRepository.findOne({
      where: { userId },
      relations: ['experienceLevel', 'desiredProvince', 'desiredDistrict', 'desiredWorkZone'],
      order: { createdAt: 'DESC' },
    });
    if (!worker) throw new NotFoundException('Chưa có hồ sơ');
    return worker;
  }

  // Dùng cho GET /workers/me/all — nhiều hồ sơ
  async findAllByUserId(userId: string): Promise<Worker[]> {
    return this.workersRepository.find({
      where: { userId },
      relations: ['experienceLevel', 'desiredProvince', 'desiredDistrict', 'desiredWorkZone'],
      order: { createdAt: 'DESC' },
    });
  }

  async update(userId: string, dto: UpdateWorkerDto): Promise<Worker> {
    const worker = await this.findByUserId(userId);
    Object.assign(worker, {
      fullName: dto.fullName ?? worker.fullName,
      phone: dto.phone ?? worker.phone,
      email: dto.email ?? worker.email,
      dateOfBirth: dto.dateOfBirth ?? worker.dateOfBirth,
      gender: dto.gender ?? worker.gender,
      address: dto.address ?? worker.address,
      desired_positions: dto.desiredPositions ?? worker.desired_positions,
      experienceLevelId: dto.experienceLevelId ?? worker.experienceLevelId,
      experienceDescription: dto.experienceDescription ?? worker.experienceDescription,
      desiredProvinceId: dto.desiredProvinceId ?? worker.desiredProvinceId,
      desiredDistrictId: dto.desiredDistrictId ?? worker.desiredDistrictId,
      desiredWorkZoneId: dto.desiredWorkZoneId ?? worker.desiredWorkZoneId,
      desiredRadius: dto.desiredRadius ?? worker.desiredRadius,
      desiredSalaryMin: dto.desiredSalaryMin ?? worker.desiredSalaryMin,
      desiredSalaryMax: dto.desiredSalaryMax ?? worker.desiredSalaryMax,
      cvUrl: dto.cvUrl ?? worker.cvUrl,
      avatarUrl: dto.avatarUrl ?? worker.avatarUrl,
    }
  );
    return this.workersRepository.save(worker);
  }

  // Xóa 1 hồ sơ cụ thể, kiểm tra ownership
  async deleteOne(userId: string, id: string): Promise<{ message: string }> {
    const worker = await this.workersRepository.findOne({ where: { id } });
    if (!worker) throw new NotFoundException('Không tìm thấy hồ sơ');
    if (worker.userId !== userId) throw new ForbiddenException('Bạn không có quyền xóa hồ sơ này');
    await this.workersRepository.remove(worker);
    return { message: 'Xóa hồ sơ thành công' };
  }

  findAll(): Promise<Worker[]> {
    return this.workersRepository.find({
      relations: ['user', 'experienceLevel', 'desiredProvince', 'desiredDistrict', 'desiredWorkZone'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Worker> {
    const worker = await this.workersRepository.findOne({
      where: { id },
      relations: ['user', 'experienceLevel', 'desiredProvince', 'desiredDistrict', 'desiredWorkZone'],
    });
    if (!worker) throw new NotFoundException('Không tìm thấy hồ sơ');
    return worker;
  }

  // Dùng bởi submissions.service.ts khi hired/rejected/ended
  async updateWorkerStatus(id: string, status: WorkerStatus): Promise<void> {
    await this.workersRepository.update(id, { status });
  }

  // Dùng bởi admin để duyệt/từ chối hồ sơ — có gửi thông báo
  async updateStatus(id: string, status: WorkerStatus): Promise<Worker> {
    const worker = await this.findOne(id);
    worker.status = status;
    const updated = await this.workersRepository.save(worker);

    const notificationMap: Record<string, { title: string; message: string }> = {
      [WorkerStatus.APPROVED]: {
        title: '✅ Hồ sơ được duyệt',
        message: 'Hồ sơ của bạn đã được duyệt. Chào mừng bạn đến với Kết Nối Việc Làm!',
      },
      [WorkerStatus.REJECTED]: {
        title: '❌ Hồ sơ bị từ chối',
        message: 'Hồ sơ của bạn đã bị từ chối. Vui lòng cập nhật và thử lại.',
      },
      [WorkerStatus.WORKING]: {
        title: '🎉 Bạn đã được nhận vào làm!',
        message: 'Chúc mừng! Bạn đã chính thức được nhận vào làm việc.',
      },
    };

    if (notificationMap[status]) {
      await this.notificationsService.create({
        userId: worker.userId,
        ...notificationMap[status],
      });
    }

    // Ghi activity log
    await this.activityLogsService.log(
      worker.userId,
      `worker_${status}`,
      'worker',
      worker.id,
    );

    return updated;
  }
}