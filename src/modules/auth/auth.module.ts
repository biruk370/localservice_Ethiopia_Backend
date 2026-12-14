import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { User } from '../users/entities/user.entity';
import { OtpChallenge, RefreshToken } from './entities/auth.entity';
import { UserSkill } from '../skills/entities/skill.entity';
import { ServiceCategory } from '../categories/entities/category.entity';
import { JwtStrategy } from './jwt.strategy';
import { SmsService } from './sms.service';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: config.get<string>('JWT_EXPIRES_IN', '1h') as any },
      }),
    }),
    TypeOrmModule.forFeature([User, OtpChallenge, RefreshToken, UserSkill, ServiceCategory]),
  ],
  providers: [AuthService, JwtStrategy, SmsService],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
