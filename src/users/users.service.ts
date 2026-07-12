import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DrizzleService } from '../drizzle/drizzle.service';
import { RoleName, roles, userRoles, users } from '../drizzle/schema';

@Injectable()
export class UsersService {
  constructor(private drizzle: DrizzleService) {}

  findAll() {
    return this.drizzle.db.query.users.findMany({
      with: { roles: { with: { role: true } } },
      orderBy: [asc(users.createdAt)],
    });
  }

  async findOne(id: string) {
    const user = await this.drizzle.db.query.users.findFirst({
      where: eq(users.id, id),
      with: { roles: { with: { role: true } } },
    });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return user;
  }

  async update(
    id: string,
    dto: { name?: string; email?: string; phone?: string },
  ) {
    await this.findOne(id);
    await this.drizzle.db.update(users).set(dto).where(eq(users.id, id));
    return this.findOne(id);
  }

  async changeRole(userId: string, role: RoleName, currentUserId: string) {
    if (userId === currentUserId) {
      throw new BadRequestException('You cannot change your own role');
    }

    await this.findOne(userId);

    const roleRecord = await this.drizzle.db.query.roles.findFirst({
      where: eq(roles.name, role),
    });
    if (!roleRecord) {
      throw new NotFoundException(`Role ${role} not found`);
    }

    await this.drizzle.db.transaction(async (tx) => {
      await tx.delete(userRoles).where(eq(userRoles.userId, userId));
      await tx.insert(userRoles).values({ userId, roleId: roleRecord.id });
    });

    return this.findOne(userId);
  }

  async findBorrowers() {
    return this.drizzle.db
      .select({ id: users.id, name: users.name })
      .from(users)
      .innerJoin(userRoles, eq(userRoles.userId, users.id))
      .innerJoin(roles, eq(roles.id, userRoles.roleId))
      .where(eq(roles.name, RoleName.USER))
      .orderBy(asc(users.name));
  }
}
