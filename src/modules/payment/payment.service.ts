import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { Payment, PaymentStatus } from './entities/payment.entity';
import { Booking } from '../bookings/entities/booking.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class PaymentsService {
  private readonly chapaBase = 'https://api.chapa.co/v1';

  constructor(
    @InjectRepository(Payment) private readonly paymentsRepo: Repository<Payment>,
    @InjectRepository(Booking) private readonly bookingsRepo: Repository<Booking>,
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
  ) {}

  async initializeForBooking(bookingId: string, customerId: string) {
    const booking = await this.bookingsRepo.findOne({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.customerId !== customerId) {
      throw new ForbiddenException('Only the booking customer can pay.');
    }

    const alreadyPaid = await this.paymentsRepo.findOne({
      where: { bookingId, status: PaymentStatus.PAID },
    });
    if (alreadyPaid) {
      throw new ConflictException('This booking is already paid.');
    }

    const customer = await this.usersRepo.findOne({ where: { id: customerId } });
    if (!customer) throw new NotFoundException('Customer not found');

    const secretKey = process.env.CHAPA_SECRET_KEY;
    if (!secretKey) {
      throw new BadRequestException('CHAPA_SECRET_KEY is not configured.');
    }

    const txRef = `lse-${randomUUID()}`;
    const nameParts = customer.fullName.trim().split(/\s+/);
    const firstName = nameParts[0] || 'Customer';
    const lastName = nameParts.slice(1).join(' ') || 'User';

        const safeDescription =
      booking.serviceTitle
        .replace(/[^a-zA-Z0-9\s._-]/g, '')
        .trim()
        .slice(0, 80) || 'LocalService Ethiopia booking payment';

    const callbackUrl =
      process.env.CHAPA_CALLBACK_URL ||
      'https://localservice-ethiopia-backend.onrender.com/api/v1/payments/webhook';
    const returnUrl =
      process.env.CHAPA_RETURN_URL ||
      'https://localservice-ethiopia-backend.onrender.com/api/v1/payments/return';

    const res = await fetch(`${this.chapaBase}/transaction/initialize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: String(booking.agreedPriceEtb),
        currency: 'ETB',
        email: customer.email,
        first_name: firstName,
        last_name: lastName,
        tx_ref: txRef,
        callback_url: callbackUrl,
        return_url: `${returnUrl}?tx_ref=${txRef}`,
        customization: {
          title: 'LocalService ET',
          description: safeDescription,
        },
      }),
    });

    const data = await res.json();
    if (!res.ok || data?.status !== 'success' || !data?.data?.checkout_url) {
      const msg =
        typeof data?.message === 'string'
          ? data.message
          : JSON.stringify(data?.message || data);
      console.error('[CHAPA INIT ERROR]', res.status, msg);
      throw new BadRequestException(msg || 'Could not initialize Chapa payment.');
    }

    const payment = this.paymentsRepo.create({
      bookingId: booking.id,
      payerId: booking.customerId,
      payeeId: booking.providerId,
      txRef,
      amountEtb: booking.agreedPriceEtb,
      status: PaymentStatus.PENDING,
      checkoutUrl: data.data.checkout_url,
    });
    const saved = await this.paymentsRepo.save(payment);

    return {
      payment: saved,
      txRef: saved.txRef,
      checkoutUrl: saved.checkoutUrl,
    };
  }

  async verifyTransaction(txRef: string) {
    const payment = await this.paymentsRepo.findOne({ where: { txRef } });
    if (!payment) throw new NotFoundException('Payment not found');

    if (payment.status === PaymentStatus.PAID) {
      return { verified: true, payment };
    }

    const secretKey = process.env.CHAPA_SECRET_KEY;
    const res = await fetch(`${this.chapaBase}/transaction/verify/${txRef}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const json = await res.json();

    const paidOk =
      res.ok &&
      json?.status === 'success' &&
      json?.data?.status === 'success' &&
      Number(json?.data?.amount) >= payment.amountEtb;

    payment.status = paidOk ? PaymentStatus.PAID : PaymentStatus.FAILED;
    const saved = await this.paymentsRepo.save(payment);
    return { verified: paidOk, payment: saved };
  }

  async getMyPayments(userId: string) {
    return this.paymentsRepo.find({
      where: [{ payerId: userId }, { payeeId: userId }],
      order: { createdAt: 'DESC' },
    });
  }

  async getAllPayments() {
    return this.paymentsRepo.find({ order: { createdAt: 'DESC' } });
  }
}
