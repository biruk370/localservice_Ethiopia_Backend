import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceCategory } from '../categories/entities/category.entity';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

@Module({
  imports: [TypeOrmModule.forFeature([ServiceCategory])],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
