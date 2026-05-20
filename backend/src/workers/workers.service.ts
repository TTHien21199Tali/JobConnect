import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Worker, WorkerStatus } from './entities/worker.entity';
import { CreateWorkerDto } from './dto/create-worker.dto';
import { UpdateWorkerDto } from './dto/update-worker.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class WorkersService {
  constructor(
    @InjectRepository(Worker)
    private workersRepository: Repository<Worker>,
    private notificationsService: NotificationsService,
  ) {}

  async create(userId: string, dto: CreateWorkerDto): Promise<Worker> {
    const existing = await this.workersRepository.findOneBy({ userId });
    if (existing) {
      throw new ConflictException('Bạn đã có hồ sơ rồi');
    }
    const worker = this.workersRepository.create({
      userId,
      fullName: dto.fullName,
      phone: dto.phone,
      skills: dto.skills,
      status: WorkerStatus.PENDING,
    });
    return this.workersRepository.save(worker);
  }

  async findByUserId(userId: string): Promise<Worker> {
    const worker = await this.workersRepository.findOneBy({ userId });
    if (!worker) {
      throw new NotFoundException('Chưa có hồ sơ');
    }
    return worker;
  }

  async update(userId: string, dto: UpdateWorkerDto): Promise<Worker> {
    const worker = await this.findByUserId(userId);
    Object.assign(worker, dto);
    return this.workersRepository.save(worker);
  }

  findAll(): Promise<Worker[]> {
    return this.workersRepository.find({ relations: ['user'] });
  }

  async findOne(id: string): Promise<Worker> {
    const worker = await this.workersRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!worker) {
      throw new NotFoundException('Không tìm thấy hồ sơ');
    }
    return worker;
  }

  // Admin duyệt/từ chối hồ sơ + gửi thông báo
  async updateStatus(id: string, status: WorkerStatus): Promise<Worker> {
    const worker = await this.findOne(id);
    worker.status = status;
    const updated = await this.workersRepository.save(worker);

    // Gửi thông báo cho Worker
    const message = status === WorkerStatus.APPROVED
      ? 'Hồ sơ của bạn đã được duyệt. Chào mừng bạn đến với Kết Nối Việc Làm!'
      : 'Hồ sơ của bạn đã bị từ chối. Vui lòng cập nhật và thử lại.';

    await this.notificationsService.create({
      userId: worker.userId,
      title: status === WorkerStatus.APPROVED ? '✅ Hồ sơ được duyệt' : '❌ Hồ sơ bị từ chối',
      message,
    });

    return updated;
  }
}