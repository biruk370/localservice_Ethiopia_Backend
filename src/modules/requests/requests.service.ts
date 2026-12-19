import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceRequest, RequestStatus } from './entities/request.entity';
import { CreateRequestDto } from './dto/create-request.dto';
import { User } from '../users/entities/user.entity';
import { ServiceCategory } from '../categories/entities/category.entity';
import { Quotation, QuotationStatus } from '../quotations/entities/quotation.entity';

@Injectable()
export class RequestsService {
  constructor(
    @InjectRepository(ServiceRequest)
    private requestRepository: Repository<ServiceRequest>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(ServiceCategory)
    private categoryRepository: Repository<ServiceCategory>,
    @InjectRepository(Quotation)
    private quotationRepository: Repository<Quotation>,
  ) {}

  async create(customerId: string, dto: CreateRequestDto) {
    const category = await this.categoryRepository.findOne({ where: { id: dto.categoryId } });
    if (!category) throw new NotFoundException('Category not found');

    const request = this.requestRepository.create({
      ...dto,
      customerId,
      categoryName: category.name,
      preferredDate: new Date(dto.preferredDate),
      status: RequestStatus.OPEN,
    });

    const saved = await this.requestRepository.save(request);
    return this.findOne(saved.id, customerId);
  }

  async findAllMine(customerId: string) {
    return this.requestRepository.find({
      where: { customerId },
      order: { createdAt: 'DESC' },
    });
  }

  async findIncoming(providerId: string) {
    const providerSkills = await this.userRepository.createQueryBuilder('user')
      .innerJoinAndSelect('user_skills', 'skill', 'skill.user_id = user.id')
      .where('user.id = :providerId', { providerId })
      .select('skill.category_id', 'categoryId')
      .getRawMany();

    const categoryIds = providerSkills.map(s => s.categoryId);

    if (categoryIds.length === 0) return [];

    const requests = await this.requestRepository.createQueryBuilder('request')
      .where('request.categoryId IN (:...categoryIds)', { categoryIds })
      .andWhere('request.status = :status', { status: RequestStatus.OPEN })
      .andWhere('request.customerId != :providerId', { providerId })
      .orderBy('request.createdAt', 'DESC')
      .getMany();

    return requests.map(r => this.maskRequest(r));
  }

  async findOne(id: string, userId: string) {
    const request = await this.requestRepository.findOne({
      where: { id },
      relations: { customer: true, preferredProvider: true },
    });
    if (!request) throw new NotFoundException('Request not found');

    if (request.customerId === userId) {
      return request;
    }

    const acceptedQuotation = await this.quotationRepository.findOne({
      where: { requestId: id, providerId: userId, status: QuotationStatus.ACCEPTED },
    });

    if (acceptedQuotation) {
      return request;
    }

    return this.maskRequest(request);
  }

  async cancel(id: string, userId: string) {
    const request = await this.requestRepository.findOne({ where: { id, customerId: userId } });
    if (!request) throw new NotFoundException('Request not found or not owned by you');
    
    if (request.status === RequestStatus.ACCEPTED) {
        throw new ForbiddenException('Cannot cancel an accepted request');
    }

    request.status = RequestStatus.CANCELLED;
    return this.requestRepository.save(request);
  }

  private maskRequest(request: any) {
    const res = { ...request };
    if (request.customer) {
        res.customerName = request.customer.fullName;
        res.customerPhone = request.customer.phone;
    }

    if (res.customerPhone) {
        res.customerPhone = res.customerPhone.substring(0, 4) + ' **** ' + res.customerPhone.substring(res.customerPhone.length - 2);
    }
    res.addressDetails = 'Masked until quotation is accepted';
    
    return res;
  }
}
