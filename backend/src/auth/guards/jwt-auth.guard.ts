import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Guard kiểm tra có JWT Token hợp lệ không
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}