import { ForbiddenException, Injectable, NestMiddleware } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { NextFunction, Request, Response } from "express";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF defence for cookie-based refresh: every state-changing request must
 * carry an Origin (or, as a fallback, a Referer) that matches an allowed
 * origin. If both are absent the request is rejected.
 * Implements the policy in docs/database/STAGE_3_1_1_FINAL_DESIGN.md section 4.2.
 */
@Injectable()
export class CsrfOriginMiddleware implements NestMiddleware {
  private readonly allowed: string[];

  constructor(config: ConfigService) {
    const raw = config.get<string>("CORS_ORIGINS", "");
    const parsed = raw.split(",").map((s) => s.trim()).filter(Boolean);
    this.allowed = parsed.length
      ? parsed
      : ["http://127.0.0.1:3000", "http://localhost:3000"];
  }

  use(req: Request, _res: Response, next: NextFunction): void {
    if (SAFE_METHODS.has(req.method)) return next();

    const origin = req.headers.origin;
    if (typeof origin === "string" && origin.length > 0) {
      if (!this.allowed.includes(origin)) {
        throw new ForbiddenException("origin_not_allowed");
      }
      return next();
    }

    const referer = req.headers.referer;
    if (typeof referer === "string" && referer.length > 0) {
      const ok = this.allowed.some((a) => referer.startsWith(a));
      if (!ok) throw new ForbiddenException("referer_not_allowed");
      return next();
    }

    throw new ForbiddenException("missing_origin_and_referer");
  }
}
