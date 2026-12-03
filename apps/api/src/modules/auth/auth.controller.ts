import { Body, Controller, HttpCode, Post, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { AuthService, TokenPair } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { Public } from "../../common/decorators/public.decorator";

const REFRESH_COOKIE = "refresh_token";
const REFRESH_PATH = "/api/v1/auth";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  private setRefreshCookie(res: Response, pair: TokenPair): void {
    const isProd = this.config.get<string>("NODE_ENV") === "production";
    res.cookie(REFRESH_COOKIE, pair.refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      // Scoped to /api/v1/auth so both /refresh and /logout receive it.
      path: REFRESH_PATH,
      expires: pair.refreshExpiresAt,
    });
  }

  private readCookie(req: Request): string | undefined {
    return (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE];
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("register")
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const pair = await this.auth.register(dto.username, dto.password, dto.preferredLanguage);
    this.setRefreshCookie(res, pair);
    return { accessToken: pair.accessToken };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(200)
  @Post("login")
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const pair = await this.auth.login(dto.username, dto.password);
    this.setRefreshCookie(res, pair);
    return { accessToken: pair.accessToken };
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @Post("refresh")
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const pair = await this.auth.rotate(this.readCookie(req) ?? "");
    this.setRefreshCookie(res, pair);
    return { accessToken: pair.accessToken };
  }

  @Public()
  @HttpCode(204)
  @Post("logout")
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(this.readCookie(req));
    res.clearCookie(REFRESH_COOKIE, { path: REFRESH_PATH });
  }
}
