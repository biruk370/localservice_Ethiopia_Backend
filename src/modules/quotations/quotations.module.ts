import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Quotation } from './entities/quotation.entity';
import { QuotationsService } from './quotations.service';
import { QuotationsController, RequestQuotationsController } from './quotations.controller';
import { ServiceRequest } from '../requests/entities/request.entity';
import { User } from '../users/entities/user.entity';
import { Booking } from '../bookings/entities/booking.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Quotation, ServiceRequest, User, Booking]),
  ],
  providers: [QuotationsService],
  controllers: [QuotationsController, RequestQuotationsController],
  exports: [QuotationsService],
})
export class QuotationsModule {}
