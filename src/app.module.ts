import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import databaseConfig from './config/database.config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import {AuthModule} from './modules/auth/auth.module';
import {UsersModule} from './modules/users/users.module';
import {SkillsModule} from './modules/skills/skills.module';
import {PortfolioModule} from './modules/portfolio/portfolio.module';
import {NegotiationsModule} from './modules/negotiations/negotiations.module';
import {RequestsModule} from './modules/requests/requests.module';
import {BookingsModule} from './modules/bookings/bookings.module';
import {QuotationsModule} from './modules/quotations/quotations.module';
import {CategoriesModule} from './modules/categories/categories.module';
import { DatabaseSeeder } from './database/seeder.service';
import { ServiceCategory } from './modules/categories/entities/category.entity';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { User } from './modules/users/entities/user.entity';
import { AdminModule } from './modules/admin/admin.module';
import { PaymentsModule } from './modules/payment/payment.module';
import { AiModule } from './modules/ai/ai.module';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => configService.get('database')!,
    }),
    AuthModule,
    UsersModule,
    SkillsModule,
    PortfolioModule,
    NegotiationsModule,
    RequestsModule,
    BookingsModule,
    QuotationsModule,
    CategoriesModule,
    AdminModule,
    PaymentsModule,
    AiModule,
    TypeOrmModule.forFeature([ServiceCategory,User]),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    DatabaseSeeder,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
