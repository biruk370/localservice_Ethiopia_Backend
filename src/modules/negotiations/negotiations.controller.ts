import { Controller, Get, Post, Patch, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { NegotiationsService } from './negotiations.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateMessageDto } from './dto/negotiation.dto';

@ApiTags('negotiations')
@Controller()
export class NegotiationsController {
  constructor(private readonly negotiationsService: NegotiationsService) {}

  @Get('service-requests/:id/providers/:providerId/messages')
  @ApiOperation({ summary: 'Get messages for a negotiation thread' })
  findMessages(
    @Param('id') requestId: string,
    @Param('providerId') providerId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.negotiationsService.findMessages(requestId, providerId, userId);
  }

  @Post('service-requests/:id/providers/:providerId/messages')
  @ApiOperation({ summary: 'Send a negotiation message' })
  createMessage(
    @Param('id') requestId: string,
    @Param('providerId') providerId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateMessageDto,
  ) {
    return this.negotiationsService.createMessage(requestId, providerId, userId, dto);
  }

  @Patch('negotiation-messages/:id/approve')
  @ApiOperation({ summary: 'Approve a proposed price' })
  approvePrice(@Param('id') messageId: string, @CurrentUser('id') userId: string) {
    return this.negotiationsService.approvePrice(messageId, userId);
  }
}
