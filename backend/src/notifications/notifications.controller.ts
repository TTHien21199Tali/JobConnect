import {
  Controller, Get, Patch, Delete,
  Param, UseGuards, Request
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  // User xem thông báo của mình
  @Get()
  findAll(@Request() req) {
    return this.notificationsService.findByUserId(req.user.id);
  }

  // Đánh dấu tất cả đã đọc
  @Patch('read-all')
  markAllAsRead(@Request() req) {
    return this.notificationsService.markAllAsRead(req.user.id);
  }

  // Đánh dấu 1 thông báo đã đọc
  @Patch(':id/read')
  markAsRead(@Request() req, @Param('id') id: string) {
    return this.notificationsService.markAsRead(id, req.user.id);
  }

  // Xóa thông báo
  @Delete(':id')
  remove(@Request() req, @Param('id') id: string) {
    return this.notificationsService.remove(id, req.user.id);
  }
}