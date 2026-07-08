import { IsEnum } from 'class-validator';
import { RoleName } from '@prisma/client';

export class ChangeRoleDto {
  @IsEnum(RoleName)
  role: RoleName;
}
