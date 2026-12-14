import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { UsersController, ProvidersController } from './users.controller';
import { UserSkill } from '../skills/entities/skill.entity';
import { PortfolioPost } from '../portfolio/entities/portfolio-post.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserSkill, PortfolioPost])],
  providers: [UsersService],
  controllers: [UsersController, ProvidersController],
  exports: [UsersService],
})
export class UsersModule {}
