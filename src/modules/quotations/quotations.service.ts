import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Quotation, QuotationStatus } from './entities/quotation.entity';
import { SubmitQuotationDto } from './dto/submit-quotation.dto';
import { ServiceRequest, RequestStatus } from '../requests/entities/request.entity';
import { User } from '../users/entities/user.entity';
import { Booking, BookingStatus } from '../bookings/entities/booking.entity';

@Injectable()
export class QuotationsService {
  constructor(
    @InjectRepository(Quotation)
    private quotationRepository: Repository<Quotation>,
    @InjectRepository(ServiceRequest)
    private requestRepository: Repository<ServiceRequest>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    private dataSource: DataSource,
  ) {}

    private formatQuotation(quotation: any) {
    return {
      ...quotation,
      providerName: quotation.provider?.fullName ?? '',
      providerRating: Number(quotation.provider?.rating ?? 5),
      providerSubCity: quotation.provider?.subCity ?? '',
    };
  }

  async submit(requestId: string, providerId: string, dto: SubmitQuotationDto) {
    const request = await this.requestRepository.findOne({ where: { id: requestId } });
    if (!request) throw new NotFoundException('Request not found');

    if (request.customerId === providerId) {
      throw new ForbiddenException('You cannot quote for your own request');
    }

    if (request.status !== RequestStatus.OPEN && request.status !== RequestStatus.QUOTED) {
      throw new ForbiddenException('Request is no longer open for quotations');
    }

    const existing = await this.quotationRepository.findOne({ where: { requestId, providerId } });
    if (existing) {
      throw new ConflictException('You have already submitted a quotation for this request');
    }

    const quotation = this.quotationRepository.create({
      ...dto,
      requestId,
      providerId,
      status: QuotationStatus.PENDING,
    });

    const saved = await this.quotationRepository.save(quotation);

    if (request.status === RequestStatus.OPEN) {
      request.status = RequestStatus.QUOTED;
      await this.requestRepository.save(request);
    }

    const withProvider = await this.quotationRepository.findOne({
      where: { id: saved.id },
      relations: { provider: true },
    });

    return this.formatQuotation(withProvider ?? saved);
  }

  async findAllMine(providerId: string) {
    const rows = await this.quotationRepository.find({
      where: { providerId },
      relations: { request: true, provider: true },
      order: { createdAt: 'DESC' },
    });
    return rows.map((q) => this.formatQuotation(q));
  }

  async findForRequest(requestId: string, userId: string) {
    const request = await this.requestRepository.findOne({ where: { id: requestId } });
    if (!request) throw new NotFoundException('Request not found');

    if (request.customerId !== userId) {
      throw new ForbiddenException('Only the customer can see quotations for this request');
    }

    const rows = await this.quotationRepository.find({
      where: { requestId },
      relations: { provider: true },
      order: { createdAt: 'DESC' },
    });
    return rows.map((q) => this.formatQuotation(q));
  }

  async accept(id: string, userId: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const quotation = await queryRunner.manager.findOne(Quotation, {
        where: { id },
        relations: { request: { customer: true }, provider: true },
      });

      if (!quotation) throw new NotFoundException('Quotation not found');
      if (quotation.request.customerId !== userId) {
        throw new ForbiddenException('Only the customer can accept this quotation');
      }
      if (quotation.request.status !== RequestStatus.OPEN && quotation.request.status !== RequestStatus.QUOTED) {
        throw new ForbiddenException('Request is no longer open');
      }

      quotation.status = QuotationStatus.ACCEPTED;
      quotation.request.status = RequestStatus.ACCEPTED;

      await queryRunner.manager.save(quotation);
      await queryRunner.manager.save(quotation.request);

      await queryRunner.manager.update(Quotation, 
        { requestId: quotation.requestId, status: QuotationStatus.PENDING },
        { status: QuotationStatus.DECLINED }
      );

      const booking = queryRunner.manager.create(Booking, {
        requestId: quotation.requestId,
        quotationId: quotation.id,
        customerId: quotation.request.customerId,
        providerId: quotation.providerId,
        customerName: quotation.request.customer.fullName,
        customerPhone: quotation.request.customer.phone,
        providerName: quotation.provider.fullName,
        providerPhone: quotation.provider.phone,
        categoryName: quotation.request.categoryName,
        serviceTitle: quotation.request.title,
        subCity: quotation.request.subCity,
        addressDetails: quotation.request.addressDetails,
        agreedPriceEtb: quotation.priceEtb,
        estimatedDuration: quotation.estimatedDuration,
        scheduledDate: quotation.request.preferredDate,
        status: BookingStatus.CONFIRMED,
      });

      const savedBooking = await queryRunner.manager.save(booking);

      await queryRunner.commitTransaction();
      return savedBooking;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }
}
