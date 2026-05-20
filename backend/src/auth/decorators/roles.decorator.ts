import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../users/entities/user.entity';

// Dùng để đánh dấu route cần role gì
// Ví dụ: @Roles(UserRole.ADMIN) → chỉ Admin mới vào được
export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);