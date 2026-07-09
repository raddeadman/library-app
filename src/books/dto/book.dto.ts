import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BookDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  author: string;

  @ApiPropertyOptional({ nullable: true })
  isbn: string | null;

  @ApiProperty()
  copies: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: string;
}

export class BookAvailabilityDto extends BookDto {
  @ApiProperty()
  activeBorrows: number;

  @ApiProperty()
  availableCopies: number;
}
