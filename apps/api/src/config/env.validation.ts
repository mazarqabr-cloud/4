import { plainToInstance } from "class-transformer";
import {
  IsBooleanString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MinLength,
  validateSync,
} from "class-validator";

const WEAK_SECRETS = [
  "change-me-to-a-long-random-string",
  "changeme",
  "secret",
  "dev",
];

/**
 * Runtime environment contract. The app refuses to boot with a missing or
 * weak JWT_SECRET, which closes audit finding M1.
 */
export class EnvironmentVariables {
  @IsOptional()
  @IsIn(["development", "test", "production"])
  NODE_ENV?: string;

  @IsOptional()
  @IsInt()
  PORT?: number;

  @IsOptional()
  @IsString()
  CORS_ORIGINS?: string;

  @IsString()
  DATABASE_URL!: string;

  @IsOptional()
  @IsBooleanString()
  TYPEORM_SYNCHRONIZE?: string;

  @IsOptional()
  @IsString()
  REDIS_URL?: string;

  @IsString()
  @MinLength(32, { message: "JWT_SECRET must be at least 32 characters long" })
  JWT_SECRET!: string;

  @IsOptional()
  @IsString()
  JWT_EXPIRES_IN?: string;

  @IsOptional()
  @IsString()
  REFRESH_TOKEN_TTL_DAYS?: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const instance = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(instance, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(
      `Invalid environment configuration:\n${errors
        .map((e) => `  - ${e.property}: ${Object.values(e.constraints ?? {}).join(", ")}`)
        .join("\n")}`,
    );
  }

  const secret = String(instance.JWT_SECRET ?? "");
  if (WEAK_SECRETS.some((weak) => secret.toLowerCase().startsWith(weak))) {
    throw new Error(
      "JWT_SECRET still holds the placeholder value from .env.example. Generate a real secret: openssl rand -base64 48",
    );
  }

  return instance;
}
