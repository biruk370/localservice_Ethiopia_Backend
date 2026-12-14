import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  async sendOtp(phone: string, code: string): Promise<void> {
    // In development, we just log it.
    this.logger.log(`Sending OTP ${code} to ${phone}`);
  }
}
