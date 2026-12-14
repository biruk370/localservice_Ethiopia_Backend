import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceRequest } from './entities/request.entity';
import { RequestsService } from './requests.service';
import { RequestsController } from './requests.controller';
import { User } from '../users/entities/user.entity';
import { ServiceCategory } from '../categories/entities/category.entity';
import { QuotationsModule } from '../quotations/quotations.module';
import { Quotation } from '../quotations/entities/quotation.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ServiceRequest, User, ServiceCategory, Quotation]),
  ],
  providers: [RequestsService],
  controllers: [RequestsController],
  exports: [RequestsService],
})
export class RequestsModule {}
