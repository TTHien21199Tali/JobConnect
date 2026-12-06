import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { Response } from 'express';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private notificationsRepository: Repository<Notification>,
  ) {}

  // Lưu danh sách SSE clients: userId → Response[]
  private clients = new Map<string, Response[]>();

  // Đăng ký client SSE
  addClient(userId: string, res: Response) {
    const existing = this.clients.get(userId) || [];
    this.clients.set(userId, [...existing, res]);
  }

  // Hủy đăng ký client SSE
  removeClient(userId: string, res: Response) {
    const existing = this.clients.get(userId) || [];
    this.clients.set(userId, existing.filter(r => r !== res));
  }

  // Emit event đến user
  emitToUser(userId: string, data: any) {
    const userClients = this.clients.get(userId) || [];
    userClients.forEach(res => {
      try {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
      } catch {}
    });
  }

  // Tạo thông báo + push realtime
  async create(dto: CreateNotificationDto): Promise<Notification> {
    const notification = this.notificationsRepository.create(dto);
    const saved = await this.notificationsRepository.save(notification);
    this.emitToUser(dto.userId, saved);
    return saved;
  }

  findByUserId(userId: string): Promise<Notification[]> {
    return this.notificationsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async markAsRead(id: string, userId: string): Promise<Notification> {
    const notification = await this.notificationsRepository.findOneBy({ id, userId });
    if (!notification) throw new NotFoundException('Không tìm thấy thông báo');
    notification.isRead = true;
    return this.notificationsRepository.save(notification);
  }

  async remove(id: string, userId: string): Promise<{ message: string }> {
    const notification = await this.notificationsRepository.findOneBy({ id, userId });
    if (!notification) throw new NotFoundException('Không tìm thấy thông báo');
    await this.notificationsRepository.remove(notification);
    return { message: 'Xóa thông báo thành công' };
  }

  async markAllAsRead(userId: string): Promise<{ message: string }> {
    await this.notificationsRepository.update(
      { userId, isRead: false },
      { isRead: true }
    );
    return { message: 'Đã đánh dấu tất cả là đã đọc' };
  }
}