import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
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
    ConfigModule.forRoot({ isGlobal: true }),

    // PostgreSQL (TypeORM). Entities auto-loaded via autoLoadEntities.
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        // synchronize must NEVER be enabled in production — schema changes go
        // through migrations there. In dev it is opt-in via env.
        const isProd = config.get<string>("NODE_ENV") === "production";
        const synchronize =
          !isProd && config.get<boolean>("TYPEORM_SYNCHRONIZE", false) === true;

        return {
          type: "postgres",
          url: config.get<string>("DATABASE_URL"),
          autoLoadEntities: true,
          synchronize,
        };
      },
    }),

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
})
export class AppModule {}
