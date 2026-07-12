import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RoleName } from '../drizzle/schema';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { BooksService } from './books.service';
import { BookAvailabilityDto, BookDto } from './dto/book.dto';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

@ApiTags('books')
@Controller('books')
export class BooksController {
  constructor(private booksService: BooksService) {}

  @Get()
  @ApiOperation({
    summary: 'List books, optionally filtered by title/author search',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Case-insensitive title/author filter',
  })
  @ApiOkResponse({ type: BookDto, isArray: true })
  findAll(@Query('search') search?: string) {
    return this.booksService.findAll(search);
  }

  @Get('isbn/:isbn')
  @ApiOperation({ summary: 'Get a book and its current availability by ISBN' })
  @ApiParam({ name: 'isbn' })
  @ApiOkResponse({ type: BookAvailabilityDto })
  @ApiNotFoundResponse({ description: 'No book with that ISBN' })
  findByIsbn(@Param('isbn') isbn: string) {
    return this.booksService.findByIsbnWithAvailability(isbn);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a book by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: BookDto })
  @ApiNotFoundResponse({ description: 'No book with that id' })
  findOne(@Param('id') id: string) {
    return this.booksService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.LIBRARIAN)
  @ApiBearerAuth('access-token')
  @Post()
  @ApiOperation({
    summary: 'Add a new book to the catalog (admin/librarian only)',
  })
  @ApiCreatedResponse({ type: BookDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
  @ApiForbiddenResponse({ description: 'Caller is not an admin or librarian' })
  create(@Body() dto: CreateBookDto) {
    return this.booksService.create(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.LIBRARIAN)
  @ApiBearerAuth('access-token')
  @Patch(':id')
  @ApiOperation({ summary: 'Update a book (admin/librarian only)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: BookDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
  @ApiForbiddenResponse({ description: 'Caller is not an admin or librarian' })
  @ApiNotFoundResponse({ description: 'No book with that id' })
  update(@Param('id') id: string, @Body() dto: UpdateBookDto) {
    return this.booksService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.LIBRARIAN)
  @ApiBearerAuth('access-token')
  @Delete(':id')
  @ApiOperation({
    summary: 'Remove a book from the catalog (admin/librarian only)',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
  @ApiForbiddenResponse({ description: 'Caller is not an admin or librarian' })
  @ApiNotFoundResponse({ description: 'No book with that id' })
  remove(@Param('id') id: string) {
    return this.booksService.remove(id);
  }
}
