import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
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
import { ChangeRoleDto } from './dto/change-role.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { BorrowerDto, UserDto } from './dto/user.dto';
import { UsersService } from './users.service';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  roles: RoleName[];
}

@ApiTags('users')
@ApiBearerAuth('access-token')
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.LIBRARIAN)
  @Get('borrowers')
  @ApiOperation({
    summary: 'List users eligible to borrow books (admin/librarian only)',
  })
  @ApiOkResponse({ type: BorrowerDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Caller is not an admin or librarian' })
  findBorrowers() {
    return this.usersService.findBorrowers();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN)
  @Get()
  @ApiOperation({ summary: 'List all users (admin only)' })
  @ApiOkResponse({ type: UserDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Caller is not an admin' })
  findAll() {
    return this.usersService.findAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a user (admin only)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserDto })
  @ApiForbiddenResponse({ description: 'Caller is not an admin' })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN)
  @Patch(':id/role')
  @ApiOperation({ summary: "Change a user's role (admin only)" })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserDto })
  @ApiBadRequestResponse({ description: 'Cannot change your own role' })
  @ApiForbiddenResponse({ description: 'Caller is not an admin' })
  changeRole(
    @Param('id') id: string,
    @Body() dto: ChangeRoleDto,
    @CurrentUser() currentUser: AuthUser,
  ) {
    if (id === currentUser.id) {
      throw new BadRequestException('You cannot change your own role');
    }
    return this.usersService.changeRole(id, dto.role);
  }
}
