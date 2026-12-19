import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { ServiceRequest } from '../requests/entities/request.entity';
import { Booking } from '../bookings/entities/booking.entity';
import { ServiceCategory } from '../categories/entities/category.entity';
import { BookingStatus } from '../bookings/entities/booking.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    @InjectRepository(ServiceRequest) private readonly requestsRepo: Repository<ServiceRequest>,
    @InjectRepository(Booking) private readonly bookingsRepo: Repository<Booking>,
    @InjectRepository(ServiceCategory) private readonly categoriesRepo: Repository<ServiceCategory>,
    
  ) {}

  async getStats() {
    const [totalUsers, totalProviders, pendingVerifications, totalRequests, totalBookings, completedBookings] =
      await Promise.all([
        this.usersRepo.count(),
        this.usersRepo.count({ where: { isProviderActive: true } }),
        this.usersRepo.count({ where: { isProviderActive: true, isVerified: false } }),
        this.requestsRepo.count(),
        this.bookingsRepo.count(),
        this.bookingsRepo.count({ where: { status: BookingStatus.COMPLETED } }),
      ]);

    return {
      totalUsers,
      totalProviders,
      pendingVerifications,
      totalRequests,
      totalBookings,
      completedBookings,
    };
  }

  async getUsers(search?: string) {
    const qb = this.usersRepo
      .createQueryBuilder('u')
      .select([
        'u.id',
        'u.fullName',
        'u.phone',
        'u.email',
        'u.subCity',
        'u.role',
        'u.isProviderActive',
        'u.isVerified',
        'u.isSuspended',
        'u.rating',
        'u.reviewCount',
        'u.completedJobs',
        'u.createdAt',
      ])
      .orderBy('u.createdAt', 'DESC');

    if (search?.trim()) {
      const q = `%${search.trim().toLowerCase()}%`;
      qb.where(
        'LOWER(u.fullName) LIKE :q OR LOWER(u.email) LIKE :q OR u.phone LIKE :q',
        { q },
      );
    }

        const users = await qb.getMany();
    const skillRows: Array<{ user_id: string; cnt: string }> =
      await this.usersRepo.manager.query(
        'SELECT user_id, COUNT(*)::text AS cnt FROM user_skills GROUP BY user_id',
      );

    const skillMap = new Map<string, number>();
    for (const row of skillRows) {
      skillMap.set(row.user_id, Number(row.cnt));
    }

    return users.map((u) => ({
      ...u,
      skillCount: skillMap.get(u.id) ?? 0,
    }));
  }

    async setVerified(userId: string, isVerified: boolean) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    user.isVerified = Boolean(isVerified);
    user.isProviderActive = Boolean(isVerified); // 👈 Admin ሲያጸድቅ ብቻ active provider ይሆናል
    const saved = await this.usersRepo.save(user);

    return {
      id: saved.id,
      fullName: saved.fullName,
      isVerified: saved.isVerified,
      isProviderActive: saved.isProviderActive,
    };
  }


    async setSuspended(userId: string, isSuspended: boolean) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const suspend = isSuspended === true;
    user.isSuspended = suspend;

    if (suspend) {
      user.isProviderActive = false; 
    } else if (user.isVerified) {
      user.isProviderActive = true;
    }

    const saved = await this.usersRepo.save(user);
    return {
      id: saved.id,
      isSuspended: saved.isSuspended,
      isProviderActive: saved.isProviderActive,
    };
  }


      async getRequests() {
    const rows = await this.requestsRepo.find({
      relations: { customer: true },
      order: { createdAt: 'DESC' },
    });

    const bookings = await this.bookingsRepo.find({
      select: { requestId: true, agreedPriceEtb: true },
    });
    const agreedMap = new Map(
      bookings.map((b) => [b.requestId, Number(b.agreedPriceEtb)]),
    );

    const quoteRows: Array<{ request_id: string; priceEtb: string }> =
      await this.requestsRepo.manager.query(
        `SELECT DISTINCT ON (request_id) request_id, "priceEtb"::text AS "priceEtb"
         FROM quotations
         ORDER BY request_id, "createdAt" DESC`,
      );
    const quoteMap = new Map(
      quoteRows.map((q) => [q.request_id, Number(q.priceEtb)]),
    );

    return rows.map((r) => ({
      ...r,
      customerName: r.customer?.fullName ?? '',
      customerPhone: r.customer?.phone ?? '',
      agreedPriceEtb: agreedMap.get(r.id) ?? null,
      quotedPriceEtb: quoteMap.get(r.id) ?? null,
    }));
  }


  async getBookings() {
    return this.bookingsRepo.find({ order: { createdAt: 'DESC' } });
  }

  async createCategory(dto: {
    id: string;
    name: string;
    description: string;
    iconKey: string;
    typicalStartingPriceEtb: number;
  }) {
    const cat = this.categoriesRepo.create(dto);
    return this.categoriesRepo.save(cat);
  }

  async updateCategory(
    id: string,
    dto: Partial<{
      name: string;
      description: string;
      iconKey: string;
      typicalStartingPriceEtb: number;
    }>,
  ) {
    const cat = await this.categoriesRepo.findOne({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');
    Object.assign(cat, dto);
    return this.categoriesRepo.save(cat);
  }

  async deleteCategory(id: string) {
    const cat = await this.categoriesRepo.findOne({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');
    await this.categoriesRepo.remove(cat);
    return { deleted: true, id };
  }
}
