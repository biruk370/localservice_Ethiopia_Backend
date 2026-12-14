import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Exclude } from 'class-transformer';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 120 })
  fullName: string;

  @Column({ length: 30 })
  phone: string;

  @Column({ length: 20, unique: true })
  normalizedPhone: string;

  @Column({ length: 254 })
  email: string;

  @Column()
  @Exclude()
  passwordHash: string;

  @Column({ length: 60 })
  subCity: string;

  @Column({ type: 'text', default: '' })
  bio: string;

  @Column({ default: false })
  isProviderActive: boolean;

  @Column({ default: false })
  isVerified: boolean;

  @Column({ type: 'numeric', precision: 3, scale: 2, default: 5.00 })
  rating: number;

  @Column({ default: 0 })
  reviewCount: number;

  @Column({ default: 0 })
  completedJobs: number;

  @CreateDateColumn()
  createdAt: Date;
}
