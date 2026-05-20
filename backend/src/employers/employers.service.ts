import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employer, EmployerStatus } from './entities/employer.entity';
import { CreateEmployerDto } from './dto/create-employer.dto';
import { UpdateEmployerDto } from './dto/update-employer.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class EmployersService {
  constructor(
    @InjectRepository(Employer)
    private employersRepository: Repository<Employer>,
    private notificationsService: NotificationsService,
  ) {}

  async create(userId: string, dto: CreateEmployerDto): Promise<Employer> {
    const existing = await this.employersRepository.findOneBy({ userId });
    if (existing) {
      throw new ConflictException('Bạn đã có hồ sơ doanh nghiệp rồi');
    }
    const employer = this.employersRepository.create({
      userId,
      companyName: dto.companyName,
      contactPhone: dto.contactPhone,
      status: EmployerStatus.PENDING,
    });
    return this.employersRepository.save(employer);
  }

  async findByUserId(userId: string): Promise<Employer> {
    const employer = await this.employersRepository.findOneBy({ userId });
    if (!employer) {
      throw new NotFoundException('Chưa có hồ sơ doanh nghiệp');
    }
    return employer;
  }

  async update(userId: string, dto: UpdateEmployerDto): Promise<Employer> {
    const employer = await this.findByUserId(userId);
    Object.assign(employer, dto);
    return this.employersRepository.save(employer);
  }

  findAll(): Promise<Employer[]> {
    return this.employersRepository.find({ relations: ['user'] });
  }

  async findOne(id: string): Promise<Employer> {
    const employer = await this.employersRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!employer) {
      throw new NotFoundException('Không tìm thấy hồ sơ doanh nghiệp');
    }
    return employer;
  }

  // Admin duyệt/từ chối hồ sơ + gửi thông báo
  async updateStatus(id: string, status: EmployerStatus): Promise<Employer> {
    const employer = await this.findOne(id);
    employer.status = status;
    const updated = await this.employersRepository.save(employer);

    const message = status === EmployerStatus.APPROVED
      ? 'Hồ sơ doanh nghiệp của bạn đã được duyệt. Bạn có thể đăng yêu cầu tuyển dụng!'
      : 'Hồ sơ doanh nghiệp của bạn đã bị từ chối. Vui lòng cập nhật và thử lại.';

    await this.notificationsService.create({
      userId: employer.userId,
      title: status === EmployerStatus.APPROVED ? '✅ Hồ sơ được duyệt' : '❌ Hồ sơ bị từ chối',
      message,
    });

    return updated;
  }
}