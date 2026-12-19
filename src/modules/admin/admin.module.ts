import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { ServiceRequest } from '../requests/entities/request.entity';
import { Booking } from '../bookings/entities/booking.entity';
import { ServiceCategory } from '../categories/entities/category.entity';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, ServiceRequest, Booking, ServiceCategory])],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
