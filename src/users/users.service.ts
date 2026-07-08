import { Injectable, NotFoundException } from '@nestjs/common';
import { RoleName } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({
      include: { roles: { include: { role: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: { include: { role: true } } },
    });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return user;
  }

  async update(id: string, dto: { name?: string; email?: string; phone?: string }) {
    await this.findOne(id);
    await this.prisma.user.update({ where: { id }, data: dto });
    return this.findOne(id);
  }

  async changeRole(userId: string, role: RoleName) {
    await this.findOne(userId);

    const roleRecord = await this.prisma.role.findUnique({ where: { name: role } });
    if (!roleRecord) {
      throw new NotFoundException(`Role ${role} not found`);
    }

    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId } }),
      this.prisma.userRole.create({ data: { userId, roleId: roleRecord.id } }),
    ]);

    return this.findOne(userId);
  }

  async findBorrowers() {
    const users = await this.prisma.user.findMany({
      where: { roles: { some: { role: { name: RoleName.USER } } } },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    return users;
  }
}
