import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UpdateBookingStatusDto, RateBookingDto } from './dto/booking.dto';

@ApiTags('bookings')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get current user bookings' })
  findAll(@CurrentUser('id') userId: string, @Query('as') role: 'customer' | 'provider' = 'customer') {
    return this.bookingsService.findAllMine(userId, role);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get booking detail' })
  findOne(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.bookingsService.findOne(id, userId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update booking status' })
  updateStatus(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return this.bookingsService.updateStatus(id, userId, dto);
  }

  @Post(':id/rating')
  @ApiOperation({ summary: 'Rate a completed booking' })
  rate(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: RateBookingDto,
  ) {
    return this.bookingsService.rate(id, userId, dto);
  }
}

@ApiTags('providers')
@Controller('providers')
export class ProviderReviewsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get(':id/reviews')
  @ApiOperation({ summary: 'Get reviews for a provider' })
  findReviews(@Param('id') providerId: string) {
    return this.bookingsService.findReviews(providerId);
  }
}
