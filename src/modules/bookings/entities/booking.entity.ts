export enum BookingStatus {
  CONFIRMED = 'confirmed',
  IN_PROGRESS = 'inProgress',
  COMPLETION_REQUESTED = 'completionRequested',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToOne } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ServiceRequest } from '../../requests/entities/request.entity';
import { Quotation } from '../../quotations/entities/quotation.entity';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => ServiceRequest)
  @JoinColumn({ name: 'request_id' })
  request: ServiceRequest;

  @Column({ name: 'request_id', unique: true })
  requestId: string;

  @OneToOne(() => Quotation)
  @JoinColumn({ name: 'quotation_id' })
  quotation: Quotation;

  @Column({ name: 'quotation_id', unique: true })
  quotationId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'customer_id' })
  customer: User;

  @Column({ name: 'customer_id' })
  customerId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'provider_id' })
  provider: User;

  @Column({ name: 'provider_id' })
  providerId: string;

  // Snapshots
  @Column({ length: 120 })
  customerName: string;

  @Column({ length: 30 })
  customerPhone: string;

  @Column({ length: 120 })
  providerName: string;

  @Column({ length: 30 })
  providerPhone: string;

  @Column({ length: 80 })
  categoryName: string;

  @Column({ length: 160 })
  serviceTitle: string;

  @Column({ length: 60 })
  subCity: string;

  @Column({ type: 'text' })
  addressDetails: string;

  @Column()
  agreedPriceEtb: number;

  @Column({ length: 60 })
  estimatedDuration: string;

  @Column({ type: 'timestamptz' })
  scheduledDate: Date;

  @Column({
    type: 'enum',
    enum: BookingStatus,
    default: BookingStatus.CONFIRMED,
  })
  status: BookingStatus;

  @Column({ type: 'text', nullable: true })
  providerNote: string;

  @Column({ type: 'smallint', nullable: true })
  customerRating: number;

  @Column({ type: 'text', nullable: true })
  customerReview: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
