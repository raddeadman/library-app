import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RoleName } from '../../drizzle/schema';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  roles: RoleName[];
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
