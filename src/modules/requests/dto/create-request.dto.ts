import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsDateString, IsInt } from 'class-validator';

export class CreateRequestDto {
  @ApiProperty()
  @IsString()
  categoryId: string;

  @ApiProperty()
  @IsString()
  title: string;

  @ApiProperty()
  @IsString()
  description: string;

  @ApiProperty()
  @IsString()
  subCity: string;

  @ApiProperty()
  @IsString()
  addressDetails: string;

  @ApiProperty()
  @IsDateString()
  preferredDate: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  preferredProviderId?: string;

  @ApiProperty()
  @IsOptional()
  @IsInt()
  budgetHintEtb?: number;
}
