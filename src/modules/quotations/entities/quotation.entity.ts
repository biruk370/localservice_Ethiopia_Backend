export enum QuotationStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  DECLINED = 'declined',
}

import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ServiceRequest } from '../../requests/entities/request.entity';

@Entity('quotations')
@Unique(['requestId', 'providerId'])
export class Quotation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ServiceRequest)
  @JoinColumn({ name: 'request_id' })
  request: ServiceRequest;

  @Column({ name: 'request_id' })
  requestId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'provider_id' })
  provider: User;

  @Column({ name: 'provider_id' })
  providerId: string;

  @Column()
  priceEtb: number;

  @Column({ length: 60 })
  estimatedDuration: string;

  @Column({ type: 'text' })
  notes: string;

  @Column({
    type: 'enum',
    enum: QuotationStatus,
    default: QuotationStatus.PENDING,
  })
  status: QuotationStatus;

  @CreateDateColumn()
  createdAt: Date;
}
