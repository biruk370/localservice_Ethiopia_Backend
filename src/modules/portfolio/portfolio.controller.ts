import { Controller, Get, Post, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PortfolioService } from './portfolio.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PortfolioDto } from './dto/portfolio.dto';

@ApiTags('portfolio')
@Controller()
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Get('users/:id/portfolio')
  @ApiOperation({ summary: 'Get portfolio posts for a user' })
  findAllForUser(@Param('id') userId: string) {
    return this.portfolioService.findAllForUser(userId);
  }

  @Post('users/me/portfolio')
  @ApiOperation({ summary: 'Add a portfolio post for current user' })
  create(@CurrentUser('id') userId: string, @Body() dto: PortfolioDto) {
    return this.portfolioService.create(userId, dto);
  }

  @Delete('users/me/portfolio/:id')
  @ApiOperation({ summary: 'Delete a portfolio post' })
  remove(@CurrentUser('id') userId: string, @Param('id') postId: string) {
    return this.portfolioService.remove(userId, postId);
  }
}
