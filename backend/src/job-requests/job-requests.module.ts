import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobRequestsService } from './job-requests.service';
import { JobRequestsController } from './job-requests.controller';
import { JobRequest } from './entities/job-request.entity';
import { EmployersModule } from '../employers/employers.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobRequest]),
    EmployersModule,
  ],
  controllers: [JobRequestsController],
  providers: [JobRequestsService],
  exports: [
    JobRequestsService,
    TypeOrmModule, // 👈 thêm dòng này
  ],
})
export class JobRequestsModule {}