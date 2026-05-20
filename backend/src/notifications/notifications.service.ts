import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private notificationsRepository: Repository<Notification>,
  ) {}

  // Tạo thông báo (dùng nội bộ)
  async create(dto: CreateNotificationDto): Promise<Notification> {
    const notification = this.notificationsRepository.create(dto);
    return this.notificationsRepository.save(notification);
  }

  // User xem thông báo của mình
  findByUserId(userId: string): Promise<Notification[]> {
    return this.notificationsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  // Đánh dấu đã đọc
  async markAsRead(id: string, userId: string): Promise<Notification> {
    const notification = await this.notificationsRepository.findOneBy({ id, userId });
    if (!notification) {
      throw new NotFoundException('Không tìm thấy thông báo');
    }
    notification.isRead = true;
    return this.notificationsRepository.save(notification);
  }

  // Xóa thông báo
  async remove(id: string, userId: string): Promise<{ message: string }> {
    const notification = await this.notificationsRepository.findOneBy({ id, userId });
    if (!notification) {
      throw new NotFoundException('Không tìm thấy thông báo');
    }
    await this.notificationsRepository.remove(notification);
    return { message: 'Xóa thông báo thành công' };
  }

  // Đánh dấu tất cả đã đọc
  async markAllAsRead(userId: string): Promise<{ message: string }> {
    await this.notificationsRepository.update(
      { userId, isRead: false },
      { isRead: true }
    );
    return { message: 'Đã đánh dấu tất cả là đã đọc' };
  }
}