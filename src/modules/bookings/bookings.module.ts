import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Booking } from './entities/booking.entity';
import { BookingsService } from './bookings.service';
import { BookingsController, ProviderReviewsController } from './bookings.controller';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Booking, User])],
  providers: [BookingsService],
  controllers: [BookingsController, ProviderReviewsController],
  exports: [BookingsService],
})
export class BookingsModule {}
