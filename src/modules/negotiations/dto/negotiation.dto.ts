import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt } from 'class-validator';

export class CreateMessageDto {
  @ApiProperty()
  @IsString()
  message: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  bookingId?: string;

  @ApiProperty()
  @IsOptional()
  @IsInt()
  proposedPriceEtb?: number;
}
