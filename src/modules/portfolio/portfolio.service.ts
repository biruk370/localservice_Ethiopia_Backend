import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PortfolioPost } from './entities/portfolio-post.entity';
import { PortfolioDto } from './dto/portfolio.dto';
import { ServiceCategory } from '../categories/entities/category.entity';

@Injectable()
export class PortfolioService {
  constructor(
    @InjectRepository(PortfolioPost)
    private portfolioRepository: Repository<PortfolioPost>,
    @InjectRepository(ServiceCategory)
    private categoryRepository: Repository<ServiceCategory>,
  ) {}

  findAllForUser(userId: string) {
    return this.portfolioRepository.find({ where: { userId } });
  }

  async create(userId: string, dto: PortfolioDto) {
    const category = await this.categoryRepository.findOne({ where: { id: dto.categoryId } });
    if (!category) throw new NotFoundException('Category not found');

    const post = this.portfolioRepository.create({
      ...dto,
      userId,
      categoryName: category.name,
      completedDate: new Date(dto.completedDate),
    });
    return this.portfolioRepository.save(post);
  }

  async remove(userId: string, postId: string) {
    const post = await this.portfolioRepository.findOne({ where: { id: postId, userId } });
    if (!post) throw new NotFoundException('Portfolio post not found');
    await this.portfolioRepository.remove(post);
  }
}
