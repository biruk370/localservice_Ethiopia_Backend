import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ServiceCategory } from '../../categories/entities/category.entity';

@Entity('user_skills')
export class UserSkill {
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

  @Column()
  startingPriceEtb: number;

  @Column({ type: 'text' })
  experienceDetails: string;

  @Column({ type: 'text', array: true, default: '{}' })
  skillTags: string[];

  @CreateDateColumn()
  createdAt: Date;
}
