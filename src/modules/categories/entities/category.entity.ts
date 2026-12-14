import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('service_categories')
export class ServiceCategory {
  @PrimaryColumn({ length: 50 })
  id: string;

  @Column({ length: 80 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ length: 40 })
  iconKey: string;

  @Column()
  typicalStartingPriceEtb: number;
}
