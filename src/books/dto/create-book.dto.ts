import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateBookDto {
  @ApiProperty({ example: 'The Hobbit' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'J.R.R. Tolkien' })
  @IsString()
  author: string;

  @ApiPropertyOptional({ example: '9780547928227' })
  @IsOptional()
  @IsString()
  isbn?: string;

  @ApiPropertyOptional({ example: 3, minimum: 1, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  copies?: number;
}
