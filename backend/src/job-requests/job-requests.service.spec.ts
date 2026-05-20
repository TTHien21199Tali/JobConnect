import { Test, TestingModule } from '@nestjs/testing';
import { JobRequestsService } from './job-requests.service';

describe('JobRequestsService', () => {
  let service: JobRequestsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobRequestsService],
    }).compile();

    service = module.get<JobRequestsService>(JobRequestsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
