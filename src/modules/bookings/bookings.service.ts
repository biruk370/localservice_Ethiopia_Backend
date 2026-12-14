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
    const where = role === 'customer' ? { customerId: userId } : { providerId: userId };
    return this.bookingRepository.find({
      where,
      order: { updatedAt: 'DESC' },
    });
  }

  async findOne(id: string, userId: string) {
    const booking = await this.bookingRepository.findOne({ where: { id } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.customerId !== userId && booking.providerId !== userId) {
      throw new ForbiddenException('Not authorized to view this booking');
    }
    return booking;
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
