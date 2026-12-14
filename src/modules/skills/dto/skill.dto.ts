import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsArray, IsOptional, IsInt } from 'class-validator';

export class SkillDto {
  @ApiProperty()
  @IsString()
  categoryId: string;

  @ApiProperty()
  @IsString()
  categoryName: string;

  @ApiProperty()
  @IsInt()
  startingPriceEtb: number;

  @ApiProperty()
  @IsString()
  experienceDetails: string;

  @ApiProperty()
  @IsArray()
  @IsString({ each: true })
  skillTags: string[];
}
