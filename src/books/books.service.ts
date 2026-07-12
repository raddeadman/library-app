import { Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { DrizzleService } from '../drizzle/drizzle.service';
import { books, borrowed } from '../drizzle/schema';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

@Injectable()
export class BooksService {
  constructor(private drizzle: DrizzleService) {}

  async create(dto: CreateBookDto) {
    const [book] = await this.drizzle.db.insert(books).values(dto).returning();
    return book;
  }

  findAll(search?: string) {
    const trimmed = search?.trim();
    return this.drizzle.db
      .select()
      .from(books)
      .where(
        trimmed
          ? or(
              ilike(books.title, `%${trimmed}%`),
              ilike(books.author, `%${trimmed}%`),
            )
          : undefined,
      )
      .orderBy(asc(books.createdAt));
  }

  async findOne(id: string) {
    const book = await this.drizzle.db.query.books.findFirst({
      where: eq(books.id, id),
    });
    if (!book) {
      throw new NotFoundException(`Book ${id} not found`);
    }
    return book;
  }

  async update(id: string, dto: UpdateBookDto) {
    await this.findOne(id);
    const [book] = await this.drizzle.db
      .update(books)
      .set(dto)
      .where(eq(books.id, id))
      .returning();
    return book;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.drizzle.db.delete(books).where(eq(books.id, id));
  }

  async findByIsbnWithAvailability(isbn: string) {
    const book = await this.drizzle.db.query.books.findFirst({
      where: eq(books.isbn, isbn),
    });
    if (!book) {
      throw new NotFoundException(`No book with ISBN ${isbn} in the catalog`);
    }

    const [{ activeBorrows }] = await this.drizzle.db
      .select({ activeBorrows: sql<number>`count(*)::int` })
      .from(borrowed)
      .where(and(eq(borrowed.bookUuid, book.id), isNull(borrowed.returnedAt)));

    return {
      ...book,
      activeBorrows,
      availableCopies: book.copies - activeBorrows,
    };
  }
}
