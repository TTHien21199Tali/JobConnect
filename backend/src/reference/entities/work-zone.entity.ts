import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { District } from './district.entity';

@Entity('work_zones')
export class WorkZone {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'district_id' })
  districtId: number;

  @ManyToOne(() => District, district => district.workZones)
  @JoinColumn({ name: 'district_id' })
  district: District;

  @Column()
  name: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}