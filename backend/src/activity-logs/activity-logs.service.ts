import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLog } from './entities/activity-log.entity';

@Injectable()
export class ActivityLogsService {
  constructor(
    @InjectRepository(ActivityLog)
    private activityLogsRepository: Repository<ActivityLog>,
  ) {}

  // Ghi log (dùng nội bộ)
  async log(
    userId: string,
    action: string,
    entity?: string,
    entityId?: string,
  ): Promise<ActivityLog> {
    const log = this.activityLogsRepository.create({
      userId,
      action,
      entity,
      entityId,
    });
    return this.activityLogsRepository.save(log);
  }

  // Admin xem tất cả logs
  findAll(): Promise<ActivityLog[]> {
    return this.activityLogsRepository.find({
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }
}