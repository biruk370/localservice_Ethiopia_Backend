export enum RequestStatus {
  OPEN = 'open',
  QUOTED = 'quoted',
  ACCEPTED = 'accepted',
  CANCELLED = 'cancelled',
}

import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ServiceCategory } from '../../categories/entities/category.entity';

@Entity('service_requests')
export class ServiceRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'customer_id' })
  customer: User;

  @Column({ name: 'customer_id' })
  customerId: string;

  @ManyToOne(() => ServiceCategory)
  @JoinColumn({ name: 'category_id' })
  category: ServiceCategory;

  @Column({ name: 'category_id' })
  categoryId: string;

  @Column({ length: 80 })
  categoryName: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'preferred_provider_id' })
  preferredProvider: User;

  @Column({ name: 'preferred_provider_id', nullable: true })
  preferredProviderId: string;

  @Column({ length: 160 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ length: 60 })
  subCity: string;

  @Column({ type: 'text' })
  addressDetails: string;

  @Column({ type: 'timestamptz' })
  preferredDate: Date;

  @Column({ nullable: true })
  budgetHintEtb: number;

  @Column({
    type: 'enum',
    enum: RequestStatus,
    default: RequestStatus.OPEN,
  })
  status: RequestStatus;

  @CreateDateColumn()
  createdAt: Date;
}
