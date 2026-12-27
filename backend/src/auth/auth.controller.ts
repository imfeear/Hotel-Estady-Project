import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import type { CookieOptions, Request, Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dtos/register.dto';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { UserDocument } from './schemas/user.schema';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  private readonly refreshCookieName = 'refresh_token';

  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    const user = await this.authService.register(dto);
    return user.toJSON();
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(LocalAuthGuard)
  async login(
    @Req() req: Request & { user: UserDocument },
    @Res({ passthrough: true }) response: Response,
  ) {
    const { refresh_token, ...result } = await this.authService.login(req.user);
    response.cookie(this.refreshCookieName, refresh_token, this.refreshCookieOptions());
    return result;
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const currentRefreshToken = this.readCookie(request, this.refreshCookieName);
    if (!currentRefreshToken) {
      throw new UnauthorizedException('Refresh token não informado');
    }

    const { refresh_token, access_token } =
      await this.authService.refreshSession(currentRefreshToken);
    response.cookie(this.refreshCookieName, refresh_token, this.refreshCookieOptions());
    return { access_token };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const refreshToken = this.readCookie(request, this.refreshCookieName);
    await this.authService.revokeRefreshToken(refreshToken);
    response.clearCookie(this.refreshCookieName, this.refreshCookieOptions(false));
  }

  private readCookie(request: Request, name: string): string | undefined {
    const cookies = request.headers.cookie?.split(';') ?? [];
    const prefix = `${name}=`;
    const cookie = cookies.map((value) => value.trim()).find((value) => value.startsWith(prefix));
    if (!cookie) return undefined;

    try {
      return decodeURIComponent(cookie.slice(prefix.length));
    } catch {
      return undefined;
    }
  }

  private refreshCookieOptions(includeMaxAge = true): CookieOptions {
    const options: CookieOptions = {
      httpOnly: true,
      secure: this.configService.get<string>('NODE_ENV') === 'production',
      sameSite: 'strict',
      path: '/api/auth',
    };

    if (includeMaxAge) {
      options.maxAge = this.durationToMilliseconds(
        this.configService.get<string>('REFRESH_TOKEN_EXPIRATION', '7d'),
      );
    }

    return options;
  }

  private durationToMilliseconds(value: string): number {
    const match = /^(\d+)(s|m|h|d)$/.exec(value);
    if (!match) return 7 * 24 * 60 * 60 * 1000;

    const amount = Number(match[1]);
    const factors = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 };
    return amount * factors[match[2] as keyof typeof factors];
  }
}
