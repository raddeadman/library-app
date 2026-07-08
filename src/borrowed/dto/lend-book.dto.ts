import { IsInt, IsUUID, Min } from 'class-validator';

export class LendBookDto {
  @IsUUID()
  bookId: string;

  @IsUUID()
  userId: string;

  @IsInt()
  @Min(1)
  borrowPeriod: number;
}
