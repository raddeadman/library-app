import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BookDto } from '../../books/dto/book.dto';
import { UserDto } from '../../users/dto/user.dto';

export class BorrowedRecordDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  bookUuid: string;

  @ApiProperty({ format: 'uuid' })
  userId: string;

  @ApiProperty({ type: String, format: 'date-time' })
  dateBorrowed: string;

  @ApiProperty()
  borrowPeriod: number;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  returnedAt: string | null;

  @ApiProperty({ type: BookDto })
  book: BookDto;

  @ApiPropertyOptional({ type: UserDto })
  user?: UserDto;
}
