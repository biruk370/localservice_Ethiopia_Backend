import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2'; 
import { ServiceCategory } from '../modules/categories/entities/category.entity';
import { User, UserRole } from '../modules/users/entities/user.entity';

@Injectable()
export class DatabaseSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseSeeder.name);

  constructor(
    @InjectRepository(ServiceCategory)
    private categoryRepository: Repository<ServiceCategory>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async onApplicationBootstrap() {
    await this.seedCategories();
    await this.seedAdminUser();
  }

  private async seedCategories() {
    const count = await this.categoryRepository.count();
    if (count > 0) return;

    this.logger.log('Seeding initial service categories...');

    const categories = [
      { id: 'cat_plumber', name: 'Plumber', description: 'Piping, leak repair, and bathroom installations', iconKey: 'pipe', typicalStartingPriceEtb: 400 },
      { id: 'cat_electrician', name: 'Electrician', description: 'Wiring, lighting fixtures, and appliance repair', iconKey: 'bolt', typicalStartingPriceEtb: 500 },
      { id: 'cat_carpenter', name: 'Carpenter', description: 'Custom furniture, doors, windows, and shelving', iconKey: 'hammer', typicalStartingPriceEtb: 600 },
      { id: 'cat_painter', name: 'Painter', description: 'Interior and exterior painting and finishing', iconKey: 'brush', typicalStartingPriceEtb: 450 },
      { id: 'cat_cleaner', name: 'Deep Cleaning', description: 'Comprehensive home and office cleaning', iconKey: 'sparkles', typicalStartingPriceEtb: 350 },
    ];

    for (const cat of categories) {
      const entity = this.categoryRepository.create(cat);
      await this.categoryRepository.save(entity);
    }

    this.logger.log('Categories seeded successfully.');
  }

  private async seedAdminUser() {
    const email = (process.env.ADMIN_EMAIL ?? 'birukabate199@gmail.com').trim().toLowerCase();
    const rawPhone = (process.env.ADMIN_PHONE ?? '0939581482').trim();
    const digits = rawPhone.replace(/\D/g, '');
    const normalizedPhone = digits.startsWith('251')
      ? `+${digits}`
      : digits.startsWith('0')
        ? `+251${digits.slice(1)}`
        : `+251${digits}`;

    const existing = await this.userRepository.findOne({
      where: [{ email }, { normalizedPhone }],
    });
    if (existing) {
      if (existing.role !== UserRole.ADMIN) {
        existing.role = UserRole.ADMIN;
        await this.userRepository.save(existing);
        this.logger.log(`Promoted existing user (${email}) to admin.`);
      }
      return;
    }

    const password = process.env.ADMIN_PASSWORD ?? 'ChangeMe123!';
    const passwordHash = await argon2.hash(password);

    const admin = this.userRepository.create({
      fullName: process.env.ADMIN_NAME ?? 'Super Admin',
      phone: rawPhone,
      normalizedPhone,
      email,
      passwordHash,
      subCity: 'Bole',
      bio: 'System Administrator',
      role: UserRole.ADMIN,
      isProviderActive: false,
      isVerified: true,
    });

    await this.userRepository.save(admin);
    this.logger.log(`Admin user seeded: ${email} (${rawPhone})`);
  }
}
