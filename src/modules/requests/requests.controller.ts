import { Controller, Post, Get, Body, Param, Patch, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RequestsService } from './requests.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateRequestDto } from './dto/create-request.dto';

@ApiTags('service-requests')
@Controller('service-requests')
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new service request' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateRequestDto) {
    return this.requestsService.create(userId, dto);
  }

  @Get('mine')
  @ApiOperation({ summary: 'Get current user requests' })
  findAllMine(@CurrentUser('id') userId: string) {
    return this.requestsService.findAllMine(userId);
  }

  @Get('incoming')
  @ApiOperation({ summary: 'Get incoming requests for provider' })
  findIncoming(@CurrentUser('id') userId: string) {
    return this.requestsService.findIncoming(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get request detail' })
  findOne(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.requestsService.findOne(id, userId);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a service request' })
  cancel(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.requestsService.cancel(id, userId);
  }
}
