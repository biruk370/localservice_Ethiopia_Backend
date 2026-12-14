import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PortfolioPost } from './entities/portfolio-post.entity';
import { PortfolioService } from './portfolio.service';
import { PortfolioController } from './portfolio.controller';
import { ServiceCategory } from '../categories/entities/category.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PortfolioPost, ServiceCategory])],
  providers: [PortfolioService],
  controllers: [PortfolioController],
  exports: [PortfolioService],
})
export class PortfolioModule {}
