import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ServiceRequest } from '../../requests/entities/request.entity';
import { Booking } from '../../bookings/entities/booking.entity';

@Entity('negotiation_messages')
export class NegotiationMessage {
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

  @ManyToOne(() => Booking, { nullable: true })
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @Column({ name: 'booking_id', nullable: true })
  bookingId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'sender_id' })
  sender: User;

  @Column({ name: 'sender_id' })
  senderId: string;

  @Column({ length: 120, default: 'User' })
  senderName: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ nullable: true })
  proposedPriceEtb: number;

  @Column({ default: false })
  isPriceApproved: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
