import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NegotiationMessage } from './entities/negotiation-message.entity';
import { NegotiationsService } from './negotiations.service';
import { NegotiationsController } from './negotiations.controller';
import { ServiceRequest } from '../requests/entities/request.entity';
import { User } from '../users/entities/user.entity';
import { Booking } from '../bookings/entities/booking.entity';
import { Quotation } from '../quotations/entities/quotation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([NegotiationMessage, ServiceRequest, User, Booking, Quotation])],
  providers: [NegotiationsService],
  controllers: [NegotiationsController],
  exports: [NegotiationsService],
})
export class NegotiationsModule {}
