import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSkill } from './entities/skill.entity';
import { SkillsService } from './skills.service';
import { SkillsController } from './skills.controller';
import { ServiceCategory } from '../categories/entities/category.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UserSkill, ServiceCategory])],
  providers: [SkillsService],
  controllers: [SkillsController],
  exports: [SkillsService],
})
export class SkillsModule {}
