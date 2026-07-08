import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { RoleName } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LendBookDto } from './dto/lend-book.dto';

@Injectable()
export class BorrowedService {
  constructor(private prisma: PrismaService) {}

  async lend(dto: LendBookDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book) {
      throw new NotFoundException(`Book ${dto.bookId} not found`);
    }

    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) {
      throw new NotFoundException(`User ${dto.userId} not found`);
    }

    const activeBorrows = await this.prisma.borrowed.count({
      where: { bookUuid: dto.bookId, returnedAt: null },
    });
    if (activeBorrows >= book.copies) {
      throw new BadRequestException(`No copies of "${book.title}" available`);
    }

    return this.prisma.borrowed.create({
      data: {
        bookUuid: dto.bookId,
        userId: dto.userId,
        borrowPeriod: dto.borrowPeriod,
      },
      include: { book: true, user: true },
    });
  }

  async returnBook(borrowedId: string, currentUser: { id: string; roles: RoleName[] }) {
    const borrowed = await this.prisma.borrowed.findUnique({ where: { id: borrowedId } });
    if (!borrowed) {
      throw new NotFoundException(`Borrow record ${borrowedId} not found`);
    }
    if (borrowed.returnedAt) {
      throw new BadRequestException('Book already returned');
    }

    const isOwner = borrowed.userId === currentUser.id;
    const isStaff = currentUser.roles.some((r) => r === RoleName.ADMIN || r === RoleName.LIBRARIAN);
    if (!isOwner && !isStaff) {
      throw new ForbiddenException('You can only return your own borrowed books');
    }

    return this.prisma.borrowed.update({
      where: { id: borrowedId },
      data: { returnedAt: new Date() },
      include: { book: true, user: true },
    });
  }

  findAll() {
    return this.prisma.borrowed.findMany({
      include: { book: true, user: true },
      orderBy: { dateBorrowed: 'desc' },
    });
  }

  findMine(userId: string) {
    return this.prisma.borrowed.findMany({
      where: { userId },
      include: { book: true },
      orderBy: { dateBorrowed: 'desc' },
    });
  }
}
