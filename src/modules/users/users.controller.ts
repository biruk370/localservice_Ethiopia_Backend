import { Controller, Get, Patch, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  getMe(@CurrentUser('id') userId: string) {
    return this.usersService.findMe(userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current user profile' })
  updateMe(@CurrentUser('id') userId: string, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateMe(userId, dto);
  }
}

@ApiTags('providers')
@Controller('providers')
export class ProvidersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Search service providers' })
  findAll(
    @Query('categoryId') categoryId?: string,
    @Query('subCity') subCity?: string,
    @Query('query') search?: string,
  ) {
    return this.usersService.findProviders({ categoryId, subCity, search });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get provider detail' })
  findOne(@Param('id') id: string) {
    return this.usersService.getServiceProviderDetail(id);
  }
}
