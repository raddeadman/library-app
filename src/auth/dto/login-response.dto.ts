import { ApiProperty } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';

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
  @ApiProperty({ description: 'JWT to send as a Bearer token on subsequent requests' })
  accessToken: string;

  @ApiProperty({ type: AuthenticatedUserDto })
  user: AuthenticatedUserDto;
}
