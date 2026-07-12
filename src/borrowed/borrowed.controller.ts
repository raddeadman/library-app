import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RoleName } from '../drizzle/schema';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { BorrowedService } from './borrowed.service';
import { BorrowedRecordDto } from './dto/borrowed-record.dto';
import { LendBookDto } from './dto/lend-book.dto';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  roles: RoleName[];
}

@ApiTags('borrowed')
@ApiBearerAuth('access-token')
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('borrowed')
export class BorrowedController {
  constructor(private borrowedService: BorrowedService) {}

  @Roles(RoleName.ADMIN, RoleName.LIBRARIAN)
  @Get()
  @ApiOperation({ summary: 'List every borrow record (admin/librarian only)' })
  @ApiOkResponse({ type: BorrowedRecordDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Caller is not an admin or librarian' })
  findAll() {
    return this.borrowedService.findAll();
  }

  @Get('me')
  @ApiOperation({ summary: "List the caller's own borrow records" })
  @ApiOkResponse({ type: BorrowedRecordDto, isArray: true })
  findMine(@CurrentUser() user: AuthUser) {
    return this.borrowedService.findMine(user.id);
  }

  @Roles(RoleName.ADMIN, RoleName.LIBRARIAN)
  @Post('lend')
  @ApiOperation({ summary: 'Lend a book to a user (admin/librarian only)' })
  @ApiCreatedResponse({ type: BorrowedRecordDto })
  @ApiForbiddenResponse({ description: 'Caller is not an admin or librarian' })
  lend(@Body() dto: LendBookDto) {
    return this.borrowedService.lend(dto);
  }

  @Patch(':id/return')
  @ApiOperation({ summary: 'Return a borrowed book' })
  @ApiParam({ name: 'id', description: 'Borrow record id', format: 'uuid' })
  @ApiOkResponse({ type: BorrowedRecordDto })
  returnBook(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.borrowedService.returnBook(id, user);
  }
}
