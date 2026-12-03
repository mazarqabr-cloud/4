import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { RefreshToken } from "./entities/refresh-token.entity";
import { RefreshTokenFamily } from "./entities/refresh-token-family.entity";
import { UsersModule } from "../users/users.module";

/**
 * Auth module: username/password sign-up and sign-in, short-lived access JWTs,
 * rotating refresh tokens with family-wide reuse detection.
 * Google OAuth lands in a later stage (the oauth_account table already exists).
 */
@Module({
  imports: [
    UsersModule,
    TypeOrmModule.forFeature([RefreshToken, RefreshTokenFamily]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>("JWT_SECRET"),
        signOptions: { expiresIn: config.get<string>("JWT_EXPIRES_IN") ?? "15m" },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [JwtModule, AuthService],
})
export class AuthModule {}
