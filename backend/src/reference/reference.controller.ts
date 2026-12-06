import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ReferenceService } from './reference.service';

@Controller('reference')
export class ReferenceController {
  constructor(private readonly referenceService: ReferenceService) {}

  @Get('experience-levels')
  getExperienceLevels() {
    return this.referenceService.getExperienceLevels();
  }

  @Get('provinces')
  getProvinces() {
    return this.referenceService.getProvinces();
  }

  @Get('districts/:provinceId')
  getDistricts(@Param('provinceId', ParseIntPipe) provinceId: number) {
    return this.referenceService.getDistricts(provinceId);
  }

  @Get('work-zones/:districtId')
  getWorkZones(@Param('districtId', ParseIntPipe) districtId: number) {
    return this.referenceService.getWorkZones(districtId);
  }

  @Get('radius-options')
  getRadiusOptions() {
    return this.referenceService.getRadiusOptions();
  }
}