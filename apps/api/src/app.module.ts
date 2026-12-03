import { MiddlewareConsumer, Module, NestModule, RequestMethod } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { validateEnv } from "./config/env.validation";
import { CommonModule } from "./common/common.module";
import { JwtAuthGuard } from "./common/guards/jwt-auth.guard";
import { RolesGuard } from "./common/guards/roles.guard";
import { CsrfOriginMiddleware } from "./common/middleware/csrf-origin.middleware";
import { HealthModule } from "./modules/health/health.module";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { MatchingModule } from "./modules/matching/matching.module";
import { CallsModule } from "./modules/calls/calls.module";
import { ReportingModule } from "./modules/reporting/reporting.module";
import { ModerationModule } from "./modules/moderation/moderation.module";
import { AiGatewayModule } from "./modules/ai-gateway/ai-gateway.module";
import { AdminModule } from "./modules/admin/admin.module";
import { I18nModule } from "./modules/i18n/i18n.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),

    // Global rate limit: 100 requests / minute / IP. Auth routes tighten this
    // with @Throttle overrides (closes audit finding M2).
    ThrottlerModule.forRoot([{ name: "default", ttl: 60_000, limit: 100 }]),

    // PostgreSQL (TypeORM). Schema is owned by migrations in src/database.
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        // synchronize must NEVER be enabled in production. In dev it is opt-in.
        const isProd = config.get<string>("NODE_ENV") === "production";
        const synchronize =
          !isProd && String(config.get("TYPEORM_SYNCHRONIZE") ?? "false") === "true";

        return {
          type: "postgres" as const,
          url: config.get<string>("DATABASE_URL"),
          autoLoadEntities: true,
          synchronize,
          migrationsRun: false, // migrations run as a separate step, never on boot
        };
      },
    }),

    CommonModule,
    HealthModule,
    AuthModule,
    UsersModule,
    MatchingModule,
    CallsModule,
    ReportingModule,
    ModerationModule,
    AiGatewayModule,
    AdminModule,
    I18nModule,
  ],
  providers: [
    // Order matters: throttle first, then authenticate, then authorise.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CsrfOriginMiddleware).forRoutes({ path: "*", method: RequestMethod.ALL });
  }
}
