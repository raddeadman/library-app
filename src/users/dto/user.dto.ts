import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RoleName } from '../../drizzle/schema';

export class RoleDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: RoleName })
  name: RoleName;
}

export class UserRoleDto {
  @ApiProperty({ type: RoleDto })
  role: RoleDto;
}

export class UserDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiPropertyOptional({ nullable: true })
  phone: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: string;

  @ApiProperty({ type: UserRoleDto, isArray: true })
  roles: UserRoleDto[];
}

export class BorrowerDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;
}
