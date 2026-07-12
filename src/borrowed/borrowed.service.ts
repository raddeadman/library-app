import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { DrizzleService } from '../drizzle/drizzle.service';
import { books, borrowed, RoleName, users } from '../drizzle/schema';
import { LendBookDto } from './dto/lend-book.dto';

@Injectable()
export class BorrowedService {
  constructor(private drizzle: DrizzleService) {}

  async lend(dto: LendBookDto) {
    const book = await this.drizzle.db.query.books.findFirst({
      where: eq(books.id, dto.bookId),
    });
    if (!book) {
      throw new NotFoundException(`Book ${dto.bookId} not found`);
    }

    const user = await this.drizzle.db.query.users.findFirst({
      where: eq(users.id, dto.userId),
    });
    if (!user) {
      throw new NotFoundException(`User ${dto.userId} not found`);
    }

    const [{ activeBorrows }] = await this.drizzle.db
      .select({ activeBorrows: sql<number>`count(*)::int` })
      .from(borrowed)
      .where(
        and(eq(borrowed.bookUuid, dto.bookId), isNull(borrowed.returnedAt)),
      );
    if (activeBorrows >= book.copies) {
      throw new BadRequestException(`No copies of "${book.title}" available`);
    }

    const [created] = await this.drizzle.db
      .insert(borrowed)
      .values({
        bookUuid: dto.bookId,
        userId: dto.userId,
        borrowPeriod: dto.borrowPeriod,
      })
      .returning();

    return this.drizzle.db.query.borrowed.findFirst({
      where: eq(borrowed.id, created.id),
      with: { book: true, user: true },
    });
  }

  async returnBook(
    borrowedId: string,
    currentUser: { id: string; roles: RoleName[] },
  ) {
    const record = await this.drizzle.db.query.borrowed.findFirst({
      where: eq(borrowed.id, borrowedId),
    });
    if (!record) {
      throw new NotFoundException(`Borrow record ${borrowedId} not found`);
    }
    if (record.returnedAt) {
      throw new BadRequestException('Book already returned');
    }

    const isOwner = record.userId === currentUser.id;
    const isStaff = currentUser.roles.some(
      (r) => r === RoleName.ADMIN || r === RoleName.LIBRARIAN,
    );
    if (!isOwner && !isStaff) {
      throw new ForbiddenException(
        'You can only return your own borrowed books',
      );
    }

    await this.drizzle.db
      .update(borrowed)
      .set({ returnedAt: new Date() })
      .where(eq(borrowed.id, borrowedId));

    return this.drizzle.db.query.borrowed.findFirst({
      where: eq(borrowed.id, borrowedId),
      with: { book: true, user: true },
    });
  }

  findAll() {
    return this.drizzle.db.query.borrowed.findMany({
      with: { book: true, user: true },
      orderBy: [desc(borrowed.dateBorrowed)],
    });
  }

  findMine(userId: string) {
    return this.drizzle.db.query.borrowed.findMany({
      where: eq(borrowed.userId, userId),
      with: { book: true },
      orderBy: [desc(borrowed.dateBorrowed)],
    });
  }
}
