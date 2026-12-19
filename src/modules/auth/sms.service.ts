import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly endpoint = 'https://smsethiopia.com/api/sms/send';

  constructor(private readonly configService: ConfigService) {}


  private toMsisdn(phone: string): string {
    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.startsWith('251')) {
      return digitsOnly;
    }
    if (digitsOnly.startsWith('0')) {
      return `251${digitsOnly.slice(1)}`;
    }
    return digitsOnly;
  }


  async sendOtp(phone: string, code: string): Promise<void> {
    // In development, we just log it.
    this.logger.log(`Sending OTP ${code} to ${phone}`);
  }

  // async sendOtp(phone: string, otp: string): Promise<void> {
  //   const msisdn = this.toMsisdn(phone);
  //   const text = `Your LocalServiceEthiopia OTP code is ${otp}. Valid for 5 minutes.`;
  //   const apiKey = this.configService.get<string>('sms_key');

  //   if (!apiKey) {
  //     this.logger.warn(`[DEV OTP] To ${msisdn}: ${otp}`);
  //     return;
  //   }

  //   const response = await fetch(this.endpoint, {
  //     method: 'POST',
  //     headers: {
  //       KEY: apiKey,
  //       'Content-Type': 'application/json',
  //     },
  //     body: JSON.stringify({
  //       msisdn,
  //       text,
  //     }),
  //   });

  //   if (!response.ok) {
  //     const errorBody = await response.text();
  //     this.logger.error(`SMSEthiopia error (${response.status}): ${errorBody}`);
  //     throw new Error('Failed to send OTP SMS');
  //   }

  //   const data = await response.json().catch(() => null);
  //   if (data && data.status && data.status !== 'success') {
  //     this.logger.error(`SMSEthiopia rejected request: ${JSON.stringify(data)}`);
  //     throw new Error('Failed to send OTP SMS');
  //   }
  // }
}
