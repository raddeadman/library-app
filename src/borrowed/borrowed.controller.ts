import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { RoleName } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { BorrowedService } from './borrowed.service';
import { LendBookDto } from './dto/lend-book.dto';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  roles: RoleName[];
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('borrowed')
export class BorrowedController {
  constructor(private borrowedService: BorrowedService) {}

  @Roles(RoleName.ADMIN, RoleName.LIBRARIAN)
  @Get()
  findAll() {
    return this.borrowedService.findAll();
  }

  @Get('me')
  findMine(@CurrentUser() user: AuthUser) {
    return this.borrowedService.findMine(user.id);
  }

  @Roles(RoleName.ADMIN, RoleName.LIBRARIAN)
  @Post('lend')
  lend(@Body() dto: LendBookDto) {
    return this.borrowedService.lend(dto);
  }

  @Patch(':id/return')
  returnBook(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.borrowedService.returnBook(id, user);
  }
}
