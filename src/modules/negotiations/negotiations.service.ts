import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NegotiationMessage } from './entities/negotiation-message.entity';
import { CreateMessageDto } from './dto/negotiation.dto';
import { ServiceRequest } from '../requests/entities/request.entity';
import { User } from '../users/entities/user.entity';
import { Booking } from '../bookings/entities/booking.entity';
import { Quotation } from '../quotations/entities/quotation.entity';

@Injectable()
export class NegotiationsService {
  constructor(
    @InjectRepository(NegotiationMessage)
    private messageRepository: Repository<NegotiationMessage>,
    @InjectRepository(ServiceRequest)
    private requestRepository: Repository<ServiceRequest>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Quotation)
    private quotationRepository: Repository<Quotation>,
  ) {}

  async findMessages(requestId: string, providerId: string, userId: string) {
    const request = await this.requestRepository.findOne({ where: { id: requestId } });
    if (!request) throw new NotFoundException('Request not found');

    if (request.customerId !== userId && providerId !== userId) {
      throw new ForbiddenException('Not authorized');
    }

    return this.messageRepository.find({
      where: { requestId, providerId },
      order: { createdAt: 'ASC' },
    });
  }

  async createMessage(requestId: string, providerId: string, userId: string, dto: CreateMessageDto) {
    const request = await this.requestRepository.findOne({ where: { id: requestId } });
    if (!request) throw new NotFoundException('Request not found');

    if (request.customerId !== userId && providerId !== userId) {
      throw new ForbiddenException('Not authorized');
    }

    const sender = await this.userRepository.findOne({ where: { id: userId } });

    const message = this.messageRepository.create({
      ...dto,
      requestId,
      providerId,
      senderId: userId,
      senderName: sender ? sender.fullName : 'User',
    });

    return this.messageRepository.save(message);
  }

  async approvePrice(messageId: string, userId: string) {
    const message = await this.messageRepository.findOne({ where: { id: messageId } });
    if (!message) throw new NotFoundException('Message not found');
    if (!message.proposedPriceEtb) throw new ForbiddenException('No proposed price to approve');
    if (message.senderId === userId) throw new ForbiddenException('Cannot approve your own price');

    message.isPriceApproved = true;
    await this.messageRepository.save(message);

    // Update quote or booking price
    if (message.bookingId) {
      const booking = await this.bookingRepository.findOne({ where: { id: message.bookingId } });
      if (booking) {
        booking.agreedPriceEtb = message.proposedPriceEtb;
        await this.bookingRepository.save(booking);
      }
    } else {
      const quotation = await this.quotationRepository.findOne({ where: { requestId: message.requestId, providerId: message.providerId } });
      if (quotation) {
        quotation.priceEtb = message.proposedPriceEtb;
        await this.quotationRepository.save(quotation);
      }
    }

    return message;
  }
}
