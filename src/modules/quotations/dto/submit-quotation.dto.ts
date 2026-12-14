import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt } from 'class-validator';

export class SubmitQuotationDto {
  @ApiProperty()
  @IsInt()
  priceEtb: number;

  @ApiProperty()
  @IsString()
  estimatedDuration: string;

  @ApiProperty()
  @IsString()
  notes: string;
}
