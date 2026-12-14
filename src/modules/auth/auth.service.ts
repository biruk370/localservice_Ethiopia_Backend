import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { ConfigService } from '@nestjs/config';
import { User } from '../users/entities/user.entity';
import { OtpChallenge, RefreshToken } from './entities/auth.entity';
import { UserSkill } from '../skills/entities/skill.entity';
import { ServiceCategory } from '../categories/entities/category.entity';
import { RegisterDto, LoginDto, VerifyOtpDto, RefreshTokenDto } from './dto/auth.dto';
import { SmsService } from './sms.service';
import { normalizePhone } from '../../common/utils/phone-normalizer';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(OtpChallenge)
    private otpRepository: Repository<OtpChallenge>,
    @InjectRepository(RefreshToken)
    private refreshRepository: Repository<RefreshToken>,
    @InjectRepository(UserSkill)
    private skillRepository: Repository<UserSkill>,
    @InjectRepository(ServiceCategory)
    private categoryRepository: Repository<ServiceCategory>,
    private jwtService: JwtService,
    private configService: ConfigService,
    private smsService: SmsService,
  ) {}

  async register(dto: RegisterDto) {
    const normalizedPhone = normalizePhone(dto.phone);
    const existing = await this.userRepository.findOne({ where: { normalizedPhone } });
    if (existing) {
      throw new ConflictException('Phone number already registered');
    }

    const passwordHash = await argon2.hash(dto.password);
    const user = this.userRepository.create({
      ...dto,
      normalizedPhone,
      passwordHash,
      isProviderActive: dto.activateProvider ?? false,
    });

    await this.userRepository.save(user);

    if (dto.initialSkills && dto.initialSkills.length > 0) {
      for (const skillDto of dto.initialSkills) {
        const category = await this.categoryRepository.findOne({ where: { id: skillDto.categoryId } });
        if (category) {
          const skill = this.skillRepository.create({
            userId: user.id,
            categoryId: category.id,
            categoryName: category.name,
            experienceDetails: skillDto.experienceDetails,
            skillTags: skillDto.skillTags,
            startingPriceEtb: skillDto.startingPriceEtb || category.typicalStartingPriceEtb,
          });
          await this.skillRepository.save(skill);
        }
      }
    }

    return this.generateTokens(user);
  }

  async login(dto: LoginDto) {
    const normalizedPhone = normalizePhone(dto.phone);
    const user = await this.userRepository.findOne({ where: { normalizedPhone } });
    if (!user || !(await argon2.verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const otp = '1234';
    const codeHash = await argon2.hash(otp);
    
    const challenge = this.otpRepository.create({
      userId: user.id,
      codeHash,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });
    await this.otpRepository.save(challenge);

    await this.smsService.sendOtp(user.phone, otp);

    return {
      challengeToken: challenge.id,
      expiresInSeconds: 300,
    };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const challenge = await this.otpRepository.findOne({
      where: { id: dto.challengeToken },
      relations: { user: true },
    });

    if (!challenge || challenge.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired challenge');
    }

    if (!(await argon2.verify(challenge.codeHash, dto.otp))) {
      challenge.attempts++;
      await this.otpRepository.save(challenge);
      throw new UnauthorizedException('Invalid OTP');
    }

    const user = challenge.user;
    await this.otpRepository.remove(challenge);

    return this.generateTokens(user);
  }

  async refresh(dto: RefreshTokenDto) {
    const refreshToken = await this.refreshRepository.findOne({
      where: { id: dto.refreshToken },
      relations: { user: true },
    });

    if (!refreshToken || refreshToken.expiresAt < new Date() || refreshToken.revokedAt) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    return this.generateTokens(refreshToken.user);
  }

  async logout(refreshTokenId: string) {
    const refreshToken = await this.refreshRepository.findOne({ where: { id: refreshTokenId } });
    if (refreshToken) {
      refreshToken.revokedAt = new Date();
      await this.refreshRepository.save(refreshToken);
    }
  }

  private async generateTokens(user: User) {
    const payload = { sub: user.id, phone: user.normalizedPhone };
    
    const accessToken = this.jwtService.sign(payload);
    
    const refreshTokenRecord = this.refreshRepository.create({
      userId: user.id,
      tokenHash: 'dummy',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    await this.refreshRepository.save(refreshTokenRecord);

    return {
      accessToken,
      refreshToken: refreshTokenRecord.id,
      user,
    };
  }
}
