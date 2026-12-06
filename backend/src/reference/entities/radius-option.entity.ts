import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('radius_options')
export class RadiusOption {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  value: number;

  @Column()
  label: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}