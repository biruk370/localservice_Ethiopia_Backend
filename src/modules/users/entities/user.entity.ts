import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Exclude } from 'class-transformer';

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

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

  @Column({ length: 254,unique: true })
  email: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.USER })
  role: UserRole;

  @Column({ name: 'is_suspended', default: false })
  isSuspended: boolean;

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

    @Column({ name: 'reset_code_hash', type: 'text', nullable: true })
  resetCodeHash: string | null;

  @Column({ name: 'reset_code_expires_at', type: 'timestamptz', nullable: true })
  resetCodeExpiresAt: Date | null;

  @Column({ default: 0 })
  reviewCount: number;

  @Column({ default: 0 })
  completedJobs: number;

  @CreateDateColumn()
  createdAt: Date;
}
