import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReferenceService } from './reference.service';
import { ReferenceController } from './reference.controller';
import { ExperienceLevel } from './entities/experience-level.entity';
import { Province } from './entities/province.entity';
import { District } from './entities/district.entity';
import { WorkZone } from './entities/work-zone.entity';
import { RadiusOption } from './entities/radius-option.entity';

@Module({
  imports: [TypeOrmModule.forFeature([
    ExperienceLevel, Province, District, WorkZone, RadiusOption
  ])],
  controllers: [ReferenceController],
  providers: [ReferenceService],
  exports: [ReferenceService],
})
export class ReferenceModule {}