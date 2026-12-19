import { Injectable, NotFoundException,ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserSkill } from '../skills/entities/skill.entity';
import { PortfolioPost } from '../portfolio/entities/portfolio-post.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserSkill)
    private skillRepository: Repository<UserSkill>,
    @InjectRepository(PortfolioPost)
    private portfolioRepository: Repository<PortfolioPost>,
  ) {}

  async findMe(id: string) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateMe(id: string, dto: UpdateProfileDto) {
    const user = await this.findMe(id);
    if (dto.isProviderActive === true && !user.isVerified) {
  throw new ForbiddenException(
    'Your provider account is pending admin approval.',
  );
}

    await this.userRepository.update(id, dto);
    return this.findMe(id);
  }

  async findProviders(query: { categoryId?: string; subCity?: string; search?: string }) {
    const qb = this.userRepository.createQueryBuilder('user')
      .where('user.isProviderActive = :isActive', { isActive: true })
      .andWhere('user.isVerified = :isVerified', { isVerified: true });

    if (query.categoryId) {
      qb.innerJoin('user_skills', 'skill', 'skill.user_id = user.id')
        .andWhere('skill.category_id = :categoryId', { categoryId: query.categoryId });
    }

    if (query.subCity) {
      qb.andWhere('user.subCity = :subCity', { subCity: query.subCity });
    }
    if (query.search && query.search.trim().length > 0) {
      qb.andWhere('(user.fullName ILIKE :search OR user.bio ILIKE :search)', { search: `%${query.search}%` });
    }

    const users = await qb.getMany();
    
    return Promise.all(users.map(u => this.getServiceProviderDetail(u.id)));
  }
  async getServiceProviderDetail(id: string) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Provider not found');

    const skills = await this.skillRepository.find({ where: { userId: id } });
    const portfolioPosts = await this.portfolioRepository.find({ where: { userId: id } });

    // Remove email for privacy if not "me" - although findMe is separate
    const { email, passwordHash, ...safeUser } = user as any;

    return {
      user: safeUser,
      skills,
      portfolioPosts,
    };
  }
}
