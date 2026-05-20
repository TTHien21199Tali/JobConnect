import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../users/entities/user.entity';
import { ROLES_KEY } from '../decorators/roles.decorator';

// Guard kiểm tra role của user có phù hợp không
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Lấy danh sách role được phép từ decorator @Roles(...)
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Nếu route không có @Roles thì cho phép tất cả
    if (!requiredRoles) return true;

    // Lấy thông tin user từ JWT token (đã được JwtStrategy validate)
    const { user } = context.switchToHttp().getRequest();

    // Kiểm tra role của user có nằm trong danh sách cho phép không
    return requiredRoles.includes(user.role);
  }
}