import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Booking, BookingStatus } from './entities/booking.entity';
import { UpdateBookingStatusDto, RateBookingDto } from './dto/booking.dto';
import { User } from '../users/entities/user.entity';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

    async findAllMine(userId: string, role: 'customer' | 'provider') {
    const where =
      role === 'customer' ? { customerId: userId } : { providerId: userId };
    const bookings = await this.bookingRepository.find({
      where,
      order: { updatedAt: 'DESC' },
    });

    const paymentRepo = this.bookingRepository.manager.getRepository('Payment');
    const payments = await paymentRepo.find({
      select: { bookingId: true, status: true },
    });

    const statusMap = new Map<string, string>();
    for (const p of payments as Array<{ bookingId: string; status: string }>) {
      const prev = statusMap.get(p.bookingId);
      if (p.status === 'paid' || !prev) {
        statusMap.set(p.bookingId, p.status);
      }
    }

    return bookings.map((b) => ({
      ...b,
      paymentStatus: statusMap.get(b.id) ?? null,
    }));
  }

  async findOne(id: string, userId: string) {
    const booking = await this.bookingRepository.findOne({ where: { id } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.customerId !== userId && booking.providerId !== userId) {
      throw new ForbiddenException('Not authorized to view this booking');
    }

    const paymentRepo = this.bookingRepository.manager.getRepository('Payment');
    const payments = (await paymentRepo.find({
      where: { bookingId: booking.id },
      select: { status: true },
    })) as Array<{ status: string }>;

    const paymentStatus = payments.some((p) => p.status === 'paid')
      ? 'paid'
      : (payments[0]?.status ?? null);

    return {
      ...booking,
      paymentStatus,
    };
  }


  async updateStatus(id: string, userId: string, dto: UpdateBookingStatusDto) {
    const booking = await this.bookingRepository.findOne({ where: { id } });
    if (!booking) throw new NotFoundException('Booking not found');

    if ([BookingStatus.IN_PROGRESS, BookingStatus.COMPLETION_REQUESTED].includes(dto.status)) {
      if (booking.providerId !== userId) throw new ForbiddenException('Only provider can update this status');
    }

    if (dto.status === BookingStatus.COMPLETED) {
      if (booking.customerId !== userId) throw new ForbiddenException('Only customer can mark as completed');
    }

    if (dto.status === BookingStatus.CANCELLED) {
      if (booking.customerId !== userId && booking.providerId !== userId) throw new ForbiddenException('Not authorized');
      if (booking.status === BookingStatus.COMPLETED) throw new ConflictException('Cannot cancel completed booking');
    }

    booking.status = dto.status;
    if (dto.providerNote) booking.providerNote = dto.providerNote;
    
    return this.bookingRepository.save(booking);
  }

  async rate(id: string, userId: string, dto: RateBookingDto) {
    const booking = await this.bookingRepository.findOne({ where: { id, customerId: userId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== BookingStatus.COMPLETED) throw new ConflictException('Can only rate completed bookings');
    if (booking.customerRating) throw new ConflictException('Booking already rated');

    booking.customerRating = dto.rating;
    booking.customerReview = dto.review || '';
    await this.bookingRepository.save(booking);

    const provider = await this.userRepository.findOne({ where: { id: booking.providerId } });
    if (provider) {
      const totalRating = Number(provider.rating) * provider.reviewCount + dto.rating;
      provider.reviewCount += 1;
      provider.rating = totalRating / provider.reviewCount;
      provider.completedJobs += 1;
      await this.userRepository.save(provider);
    }

    return booking;
  }

  async findReviews(providerId: string) {
    const bookings = await this.bookingRepository.createQueryBuilder('booking')
      .where('booking.providerId = :providerId', { providerId })
      .andWhere('booking.customerRating IS NOT NULL')
      .orderBy('booking.updatedAt', 'DESC')
      .getMany();

    return bookings.map(b => ({
      bookingId: b.id,
      customerName: b.customerName,
      serviceTitle: b.serviceTitle,
      categoryName: b.categoryName,
      rating: b.customerRating,
      review: b.customerReview,
      ratedAt: b.updatedAt,
    }));
  }
}
