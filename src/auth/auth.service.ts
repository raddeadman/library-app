import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import type { CookieOptions } from 'express';
import ms from 'ms';
import { DrizzleService } from '../drizzle/drizzle.service';
import { credentials } from '../drizzle/schema';

export const ACCESS_TOKEN_COOKIE = 'access_token';

@Injectable()
export class AuthService {
  constructor(
    private drizzle: DrizzleService,
    private jwtService: JwtService,
  ) {}

  private cookieOptions(): CookieOptions {
    const expiresIn = process.env.JWT_EXPIRES_IN ?? '1d';
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: ms(expiresIn as ms.StringValue),
    };
  }

  async login(username: string, password: string) {
    const credential = await this.drizzle.db.query.credentials.findFirst({
      where: eq(credentials.username, username),
      with: { user: { with: { roles: { with: { role: true } } } } },
    });

    if (!credential) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(
      password,
      credential.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const roles = credential.user.roles.map((ur) => ur.role.name);
    const payload = { sub: credential.user.id, username: credential.username };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      cookieOptions: this.cookieOptions(),
      user: {
        id: credential.user.id,
        name: credential.user.name,
        email: credential.user.email,
        roles,
      },
    };
  }
}
