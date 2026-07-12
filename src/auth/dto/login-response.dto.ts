import { ApiProperty } from '@nestjs/swagger';
import { RoleName } from '../../drizzle/schema';

class AuthenticatedUserDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Jane Doe' })
  name: string;

  @ApiProperty({ example: 'jane.doe@example.com' })
  email: string;

  @ApiProperty({ enum: RoleName, isArray: true })
  roles: RoleName[];
}

export class LoginResponseDto {
  @ApiProperty({
    description:
      'Authenticated user. The JWT is set as an httpOnly "access_token" cookie.',
    type: AuthenticatedUserDto,
  })
  user: AuthenticatedUserDto;
}
