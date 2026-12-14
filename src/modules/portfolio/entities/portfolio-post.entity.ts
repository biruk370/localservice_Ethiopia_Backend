import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ServiceCategory } from '../../categories/entities/category.entity';

@Entity('portfolio_posts')
export class PortfolioPost {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => ServiceCategory)
  @JoinColumn({ name: 'category_id' })
  category: ServiceCategory;

  @Column({ name: 'category_id' })
  categoryId: string;

  @Column({ length: 80 })
  categoryName: string;

  @Column({ length: 160 })
  title: string;

  @Column({ length: 80 })
  skillTag: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ length: 60 })
  subCity: string;

  @Column({ nullable: true })
  approxCostEtb: number;

  @Column({ length: 60 })
  duration: string;

  @Column({ type: 'timestamptz' })
  completedDate: Date;

  @CreateDateColumn()
  createdAt: Date;
}
