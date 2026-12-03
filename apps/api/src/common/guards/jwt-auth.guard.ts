import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";

export interface AuthenticatedUser {
  id: string;
  role: "user" | "admin";
}

export interface RequestWithUser extends Request {
  user?: AuthenticatedUser;
}

/**
 * Global guard: every route is protected unless explicitly marked @Public().
 * Closes audit findings C2 and H3.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const header = req.headers.authorization ?? "";
    const [scheme, token] = header.split(" ");

    if (scheme?.toLowerCase() !== "bearer" || !token) {
      throw new UnauthorizedException("missing_access_token");
    }

    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; role: "user" | "admin" }>(token);
      req.user = { id: payload.sub, role: payload.role ?? "user" };
      return true;
    } catch {
      throw new UnauthorizedException("invalid_access_token");
    }
  }
}
