import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserSkill } from './entities/skill.entity';
import { SkillDto } from './dto/skill.dto';
import { ServiceCategory } from '../categories/entities/category.entity';

@Injectable()
export class SkillsService {
  constructor(
    @InjectRepository(UserSkill)
    private skillRepository: Repository<UserSkill>,
    @InjectRepository(ServiceCategory)
    private categoryRepository: Repository<ServiceCategory>,
  ) {}

  findAllForUser(userId: string) {
    return this.skillRepository.find({ where: { userId } });
  }

  async create(userId: string, dto: SkillDto) {
    const category = await this.categoryRepository.findOne({ where: { id: dto.categoryId } });
    if (!category) throw new NotFoundException('Category not found');

    const skill = this.skillRepository.create({
      ...dto,
      userId,
      categoryName: category.name,
    });
    return this.skillRepository.save(skill);
  }

  async update(userId: string, skillId: string, dto: SkillDto) {
    const skill = await this.skillRepository.findOne({ where: { id: skillId, userId } });
    if (!skill) throw new NotFoundException('Skill not found');

    Object.assign(skill, dto);
    return this.skillRepository.save(skill);
  }

  async remove(userId: string, skillId: string) {
    const skill = await this.skillRepository.findOne({ where: { id: skillId, userId } });
    if (!skill) throw new NotFoundException('Skill not found');
    await this.skillRepository.remove(skill);
  }
}
