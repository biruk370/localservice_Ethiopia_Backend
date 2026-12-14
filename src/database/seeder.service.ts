import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceCategory } from '../modules/categories/entities/category.entity';

@Injectable()
export class DatabaseSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseSeeder.name);

  constructor(
    @InjectRepository(ServiceCategory)
    private categoryRepository: Repository<ServiceCategory>,
  ) {}

  async onApplicationBootstrap() {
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
}
