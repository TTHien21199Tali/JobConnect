import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubmissionsService } from './submissions.service';
import { SubmissionsController } from './submissions.controller';
import { Submission } from './entities/submission.entity';
import { WorkersModule } from '../workers/workers.module';
import { EmployersModule } from '../employers/employers.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ActivityLogsModule } from '../activity-logs/activity-logs.module';
import { JobRequest } from '../job-requests/entities/job-request.entity';
import { JobRequestsModule } from '../job-requests/job-requests.module';


@Module({
  imports: [
    TypeOrmModule.forFeature([Submission, JobRequest]), // 👈 thêm JobRequest
    WorkersModule,
    EmployersModule,
    NotificationsModule,
    ActivityLogsModule,
    JobRequestsModule,
  ],
  controllers: [SubmissionsController],
  providers: [SubmissionsService],
  exports: [SubmissionsService],
})
export class SubmissionsModule {}