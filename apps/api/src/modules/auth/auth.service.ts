import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { createHash, randomBytes } from "crypto";
import { DataSource, IsNull } from "typeorm";
import { User } from "../users/entities/user.entity";
import { UsersService } from "../users/users.service";
import { RefreshToken } from "./entities/refresh-token.entity";
import { RefreshTokenFamily } from "./entities/refresh-token-family.entity";

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly dataSource: DataSource,
  ) {}

  private refreshTtlMs(): number {
    const days = Number(this.config.get<string>("REFRESH_TOKEN_TTL_DAYS") ?? 30);
    return (Number.isFinite(days) && days > 0 ? days : 30) * 24 * 60 * 60 * 1000;
  }

  private signAccessToken(user: Pick<User, "id" | "role">): Promise<string> {
    return this.jwt.signAsync({ sub: user.id, role: user.role });
  }

  async register(username: string, password: string, preferredLanguage?: string): Promise<TokenPair> {
    const user = await this.users.createWithPassword(username, password, preferredLanguage ?? "en");
    return this.issueNewFamily(user);
  }

  async login(username: string, password: string): Promise<TokenPair> {
    const user = await this.users.findByUsername(username);
    const ok = user ? await this.users.verifyPassword(user, password) : false;
    // Same error for unknown user and wrong password: no username enumeration.
    if (!user || !ok) throw new UnauthorizedException("invalid_credentials");

    if (user.status === "pending_deletion" || user.status === "deleted" || user.deletedAt) {
      throw new ForbiddenException("account_unavailable");
    }
    if (user.status !== "active") throw new ForbiddenException("account_disabled");

    return this.issueNewFamily(user);
  }

  /** Creates a brand-new token family (sign-in / sign-up). */
  private async issueNewFamily(user: User): Promise<TokenPair> {
    const raw = randomBytes(48).toString("base64url");
    const expiresAt = new Date(Date.now() + this.refreshTtlMs());

    await this.dataSource.transaction(async (manager) => {
      const family = await manager.save(
        RefreshTokenFamily,
        manager.create(RefreshTokenFamily, { userId: user.id }),
      );
      await manager.save(
        RefreshToken,
        manager.create(RefreshToken, {
          familyId: family.id,
          userId: user.id,
          tokenHash: sha256(raw),
          expiresAt,
        }),
      );
    });

    return {
      accessToken: await this.signAccessToken(user),
      refreshToken: raw,
      refreshExpiresAt: expiresAt,
    };
  }

  /**
   * Refresh rotation with reuse detection.
   * Lock order is strictly User -> Family -> Token (design doc section 2.1).
   */
  async rotate(rawToken: string): Promise<TokenPair> {
    if (!rawToken) throw new UnauthorizedException("unknown_token");
    const hash = sha256(rawToken);
    const ttl = this.refreshTtlMs();

    const result = await this.dataSource.transaction(async (manager) => {
      // 1) unlocked lookup, only to learn the ids
      const lookup = await manager.findOne(RefreshToken, { where: { tokenHash: hash } });
      if (!lookup) throw new UnauthorizedException("unknown_token");

      // 2) lock user
      const user = await manager
        .createQueryBuilder(User, "u")
        .setLock("pessimistic_write")
        .where("u.id = :id", { id: lookup.userId })
        .getOne();
      if (!user) throw new UnauthorizedException("unknown_token");

      // 3) lock family
      const family = await manager
        .createQueryBuilder(RefreshTokenFamily, "f")
        .setLock("pessimistic_write")
        .where("f.id = :id", { id: lookup.familyId })
        .getOne();
      if (!family) throw new UnauthorizedException("unknown_token");

      // 4) fresh, locked re-read of the token
      const token = await manager
        .createQueryBuilder(RefreshToken, "t")
        .setLock("pessimistic_write")
        .where("t.tokenHash = :hash", { hash })
        .getOne();
      if (!token || token.familyId !== family.id || token.userId !== user.id) {
        throw new UnauthorizedException("unknown_token");
      }

      // 5) validate on fresh data
      if (family.revokedAt) throw new UnauthorizedException("family_revoked");

      // Reuse of an already-rotated token: burn the whole family and COMMIT.
      if (token.revokedAt) {
        const now = new Date();
        await manager.update(RefreshTokenFamily, { id: family.id }, { revokedAt: now });
        await manager.update(
          RefreshToken,
          { familyId: family.id, revokedAt: IsNull() },
          { revokedAt: now },
        );
        return { reuse: true as const };
      }

      if (token.expiresAt.getTime() <= Date.now()) {
        throw new UnauthorizedException("token_expired");
      }

      if (user.status === "pending_deletion" || user.status === "deleted" || user.deletedAt) {
        throw new ForbiddenException("account_unavailable");
      }
      if (user.status !== "active") throw new ForbiddenException("account_disabled");

      // 6) create replacement
      const raw = randomBytes(48).toString("base64url");
      const expiresAt = new Date(Date.now() + ttl);
      const replacement = await manager.save(
        RefreshToken,
        manager.create(RefreshToken, {
          familyId: family.id,
          userId: user.id,
          tokenHash: sha256(raw),
          expiresAt,
        }),
      );

      // 7) revoke the old token: must touch exactly one row
      const update = await manager.update(
        RefreshToken,
        { id: token.id, revokedAt: IsNull() },
        { revokedAt: new Date(), replacedByTokenId: replacement.id },
      );
      if (update.affected !== 1) {
        throw new InternalServerErrorException("concurrent_modification");
      }

      // 8) family activity
      await manager.update(RefreshTokenFamily, { id: family.id }, { lastUsedAt: new Date() });

      return { reuse: false as const, user, raw, expiresAt };
    });

    if (result.reuse) throw new UnauthorizedException("reuse_detected");

    return {
      accessToken: await this.signAccessToken(result.user),
      refreshToken: result.raw,
      refreshExpiresAt: result.expiresAt,
    };
  }

  /** Sign-out: revokes the presented token's whole family. */
  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const hash = sha256(rawToken);

    await this.dataSource.transaction(async (manager) => {
      const token = await manager.findOne(RefreshToken, { where: { tokenHash: hash } });
      if (!token) return;
      const now = new Date();
      await manager.update(
        RefreshToken,
        { familyId: token.familyId, revokedAt: IsNull() },
        { revokedAt: now },
      );
      await manager.update(RefreshTokenFamily, { id: token.familyId }, { revokedAt: now });
    });
  }
}
