import { Injectable, UnauthorizedException, ConflictException,BadRequestException,ForbiddenException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { ConfigService } from '@nestjs/config';
import { User } from '../users/entities/user.entity';
import { OtpChallenge, RefreshToken } from './entities/auth.entity';
import { UserSkill } from '../skills/entities/skill.entity';
import { ServiceCategory } from '../categories/entities/category.entity';
import { RegisterDto, LoginDto, VerifyOtpDto, RefreshTokenDto } from './dto/auth.dto';
import { SmsService } from './sms.service';
import { normalizePhone } from '../../common/utils/phone-normalizer';
import { createHash, randomInt } from 'crypto';
import nodemailer from 'nodemailer';
import * as crypto from 'crypto';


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
      email: dto.email.trim().toLowerCase(),
      normalizedPhone,
      passwordHash,
      isProviderActive:false,
      isVerified: false,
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

    if (user.isSuspended) {
      throw new ForbiddenException(
        'Your account has been suspended by an administrator.',
      );
    }

    const otp = randomInt(1000, 10000).toString();
    console.log(`Generated OTP for ${user.phone}: ${otp}`);  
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
    const payload = { sub: user.id, phone: user.normalizedPhone,role:user.role };
    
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
  private async sendResetEmail(toEmail: string, code: string) {
    const subject = 'Your Password Reset Code';
    const text = `Your password reset code is: ${code}\n\nThis code expires in 15 minutes.`;

    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY;

    if (serviceId && templateId && publicKey) {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: serviceId,
          template_id: templateId,
          user_id: publicKey,
          ...(privateKey ? { accessToken: privateKey } : {}),
          template_params: {
            to_email: toEmail,
            subject,
            message: text,
          },
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`EmailJS failed (${res.status}): ${body}`);
      }
      return;
    }

    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (!smtpUser || !smtpPass) {
      console.log(`[DEV PASSWORD RESET] Email: ${toEmail} | Code: ${code}`);
      return;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
      from: `"LocalService Ethiopia" <${smtpUser}>`,
      to: toEmail,
      subject,
      text,
    });
  }


    async forgotPassword(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.userRepository
      .createQueryBuilder('u')
      .where('LOWER(u.email) = :email', { email: normalizedEmail })
      .getOne();

        if (!user) {
      throw new NotFoundException('No account found with that email.');
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');

    user.resetCodeHash = codeHash;
    user.resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    await this.userRepository.save(user);

    await this.sendResetEmail(user.email, code);

    return {
      message: 'If an account with that email exists, a reset code has been sent.',
    };
  }

  async resetPassword(email: string, code: string, newPassword: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.userRepository
      .createQueryBuilder('u')
      .where('LOWER(u.email) = :email', { email: normalizedEmail })
      .getOne();

    if (
      !user ||
      !user.resetCodeHash ||
      !user.resetCodeExpiresAt ||
      user.resetCodeExpiresAt.getTime() < Date.now()
    ) {
      throw new BadRequestException('Invalid or expired reset code.');
    }

    const incomingHash = crypto
      .createHash('sha256')
      .update(code.trim())
      .digest('hex');

    if (incomingHash !== user.resetCodeHash) {
      throw new BadRequestException('Invalid or expired reset code.');
    }

    
    user.passwordHash = await argon2.hash(newPassword);
    user.resetCodeHash = null;
    user.resetCodeExpiresAt = null;
    await this.userRepository.save(user);

    await this.refreshRepository.update(
      { userId: user.id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );

    return { message: 'Password reset successful.' };
  }
    async requestRegisterCode(dto: RegisterDto) {
    const normalizedPhone = normalizePhone(dto.phone); // ቀድሞ የምትጠቀመውን normalizer ተጠቀም
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existing = await this.userRepository
      .createQueryBuilder('u')
      .where('u.normalizedPhone = :phone OR LOWER(u.email) = :email', {
        phone: normalizedPhone,
        email: normalizedEmail,
      })
      .getOne();

    if (existing) {
      throw new ConflictException('Phone number or email is already registered.');
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = createHash('sha256').update(code).digest('hex');
    const passwordHash = await argon2.hash(dto.password); // ወይም bcrypt.hash

    const registrationToken = this.jwtService.sign(
      {
        type: 'register_verify',
        codeHash,
        payload: {
          ...dto,
          email: normalizedEmail,
          passwordHash,
        },
      },
      { expiresIn: '15m' },
    );

    await this.sendVerificationEmail(normalizedEmail, code);

    return { registrationToken, expiresInSeconds: 900 };
  }

  async verifyRegisterCode(registrationToken: string, code: string) {
    let decoded: any;
    try {
      decoded = this.jwtService.verify(registrationToken);
    } catch {
      throw new BadRequestException('Verification session expired. Please try again.');
    }

    if (decoded?.type !== 'register_verify') {
      throw new BadRequestException('Invalid verification token.');
    }

    const incomingHash = createHash('sha256')
      .update(code.trim())
      .digest('hex');

    if (incomingHash !== decoded.codeHash) {
      throw new BadRequestException('Invalid verification code.');
    }

    // እዚህ ጋ ቀድሞ register() ላይ የነበረውን user + initialSkills መፍጠሪያ logic
    // (passwordHash-ን በቀጥታ ተጠቅመህ) ጠርተህ AuthResponse መልስ
    return this.register(decoded.payload);
  }
    private async sendVerificationEmail(toEmail: string, code: string) {
    const subject = 'Verify Your Email - LocalService Ethiopia';
    const message = `Your email verification code is: ${code}\nIt expires in 15 minutes.`;

    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY;

    if (serviceId && templateId && publicKey) {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: serviceId,
          template_id: templateId,
          user_id: publicKey,
          accessToken: privateKey,
          template_params: {
            to_email: toEmail,
            subject,
            message,
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error(`[EMAILJS VERIFY ERROR] ${res.status}: ${errText}`);
        throw new Error('Failed to send verification email.');
      }

      console.log(`[EMAILJS] Verification email sent to ${toEmail}`);
      return;
    }

    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (!smtpUser || !smtpPass) {
      console.log(`[DEV EMAIL VERIFY] Email: ${toEmail} | Code: ${code}`);
      return;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
      from: `"LocalService Ethiopia" <${smtpUser}>`,
      to: toEmail,
      subject,
      text: message,
    });
  }

}
