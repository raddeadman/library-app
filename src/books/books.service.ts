import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

@Injectable()
export class BooksService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateBookDto) {
    return this.prisma.book.create({ data: dto });
  }

  findAll(search?: string) {
    const trimmed = search?.trim();
    return this.prisma.book.findMany({
      where: trimmed
        ? {
            OR: [
              { title: { contains: trimmed, mode: 'insensitive' } },
              { author: { contains: trimmed, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    const book = await this.prisma.book.findUnique({ where: { id } });
    if (!book) {
      throw new NotFoundException(`Book ${id} not found`);
    }
    return book;
  }

  async update(id: string, dto: UpdateBookDto) {
    await this.findOne(id);
    return this.prisma.book.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.book.delete({ where: { id } });
  }

  async findByIsbnWithAvailability(isbn: string) {
    const book = await this.prisma.book.findUnique({ where: { isbn } });
    if (!book) {
      throw new NotFoundException(`No book with ISBN ${isbn} in the catalog`);
    }

    const activeBorrows = await this.prisma.borrowed.count({
      where: { bookUuid: book.id, returnedAt: null },
    });

    return {
      ...book,
      activeBorrows,
      availableCopies: book.copies - activeBorrows,
    };
  }
}
