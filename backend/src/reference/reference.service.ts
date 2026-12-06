import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExperienceLevel } from './entities/experience-level.entity';
import { Province } from './entities/province.entity';
import { District } from './entities/district.entity';
import { WorkZone } from './entities/work-zone.entity';
import { RadiusOption } from './entities/radius-option.entity';

@Injectable()
export class ReferenceService {
  constructor(
    @InjectRepository(ExperienceLevel)
    private experienceLevelRepo: Repository<ExperienceLevel>,
    @InjectRepository(Province)
    private provinceRepo: Repository<Province>,
    @InjectRepository(District)
    private districtRepo: Repository<District>,
    @InjectRepository(WorkZone)
    private workZoneRepo: Repository<WorkZone>,
    @InjectRepository(RadiusOption)
    private radiusOptionRepo: Repository<RadiusOption>,
  ) {}

  // Năm kinh nghiệm
  getExperienceLevels(): Promise<ExperienceLevel[]> {
    return this.experienceLevelRepo.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC' },
    });
  }

  // Tỉnh/Thành phố
  getProvinces(): Promise<Province[]> {
    return this.provinceRepo.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  // Quận/Huyện theo tỉnh
  getDistricts(provinceId: number): Promise<District[]> {
    return this.districtRepo.find({
      where: { provinceId, isActive: true },
      order: { name: 'ASC' },
    });
  }

  // Khu công nghiệp theo quận
  getWorkZones(districtId: number): Promise<WorkZone[]> {
    return this.workZoneRepo.find({
      where: { districtId, isActive: true },
      order: { name: 'ASC' },
    });
  }

  // Bán kính tìm việc
  getRadiusOptions(): Promise<RadiusOption[]> {
    return this.radiusOptionRepo.find({
      where: { isActive: true },
      order: { value: 'ASC' },
    });
  }
}