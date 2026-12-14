import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, IsDateString } from 'class-validator';

export class PortfolioDto {
  @ApiProperty()
  @IsString()
  categoryId: string;

  @ApiProperty()
  @IsString()
  categoryName: string;

  @ApiProperty()
  @IsString()
  title: string;

  @ApiProperty()
  @IsString()
  skillTag: string;

  @ApiProperty()
  @IsString()
  description: string;

  @ApiProperty()
  @IsString()
  subCity: string;

  @ApiProperty()
  @IsOptional()
  @IsInt()
  approxCostEtb?: number;

  @ApiProperty()
  @IsString()
  duration: string;

  @ApiProperty()
  @IsDateString()
  completedDate: string;
}
