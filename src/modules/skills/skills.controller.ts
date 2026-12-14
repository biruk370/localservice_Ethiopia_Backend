import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SkillsService } from './skills.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { SkillDto } from './dto/skill.dto';

@ApiTags('skills')
@Controller()
export class SkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Get('users/:id/skills')
  @ApiOperation({ summary: 'Get skills for a user' })
  findAllForUser(@Param('id') userId: string) {
    return this.skillsService.findAllForUser(userId);
  }

  @Post('users/me/skills')
  @ApiOperation({ summary: 'Add a skill for current user' })
  create(@CurrentUser('id') userId: string, @Body() dto: SkillDto) {
    return this.skillsService.create(userId, dto);
  }

  @Put('users/me/skills/:id')
  @ApiOperation({ summary: 'Update a skill' })
  update(@CurrentUser('id') userId: string, @Param('id') skillId: string, @Body() dto: SkillDto) {
    return this.skillsService.update(userId, skillId, dto);
  }

  @Delete('users/me/skills/:id')
  @ApiOperation({ summary: 'Delete a skill' })
  remove(@CurrentUser('id') userId: string, @Param('id') skillId: string) {
    return this.skillsService.remove(userId, skillId);
  }
}
