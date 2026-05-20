import { Test, TestingModule } from '@nestjs/testing';
import { JobRequestsController } from './job-requests.controller';

describe('JobRequestsController', () => {
  let controller: JobRequestsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobRequestsController],
    }).compile();

    controller = module.get<JobRequestsController>(JobRequestsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
