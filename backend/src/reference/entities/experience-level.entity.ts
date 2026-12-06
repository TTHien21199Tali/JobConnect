import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('experience_levels')
export class ExperienceLevel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  value: string;

  @Column()
  label: string;

  @Column({ name: 'sort_order', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}