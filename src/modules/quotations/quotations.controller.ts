import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { QuotationsService } from './quotations.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { SubmitQuotationDto } from './dto/submit-quotation.dto';

@ApiTags('quotations')
@Controller('quotations')
export class QuotationsController {
  constructor(private readonly quotationsService: QuotationsService) {}

  @Get('mine')
  @ApiOperation({ summary: 'Get current provider quotations' })
  findAllMine(@CurrentUser('id') userId: string) {
    return this.quotationsService.findAllMine(userId);
  }

  @Post(':id/accept')
  @ApiOperation({ summary: 'Accept a quotation' })
  accept(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.quotationsService.accept(id, userId);
  }
}

@ApiTags('service-requests')
@Controller('service-requests')
export class RequestQuotationsController {
  constructor(private readonly quotationsService: QuotationsService) {}

  @Post(':id/quotations')
  @ApiOperation({ summary: 'Submit a quotation for a request' })
  submit(
    @Param('id') requestId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SubmitQuotationDto,
  ) {
    return this.quotationsService.submit(requestId, userId, dto);
  }

  @Get(':id/quotations')
  @ApiOperation({ summary: 'Get quotations for a request (customer only)' })
  findForRequest(@Param('id') requestId: string, @CurrentUser('id') userId: string) {
    return this.quotationsService.findForRequest(requestId, userId);
  }
}
