import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Versioned API prefix: /api/v1/...
  app.setGlobalPrefix("api/v1");

  // Security headers + cookie parsing (refresh token lives in an HttpOnly cookie).
  app.use(helmet());
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  // Allowed CORS origins come from CORS_ORIGINS (comma-separated).
  const rawOrigins = config.get<string>("CORS_ORIGINS", "");
  const origins = rawOrigins
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const allowedOrigins = origins.length
    ? origins
    : ["http://127.0.0.1:3000", "http://localhost:3000"];

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  app.enableShutdownHooks();

  const port = Number(config.get<string>("PORT")) || 3001;
  // 127.0.0.1 locally (Polydev rule); containers/hosts can override with HOST.
  const host = process.env.HOST ?? "127.0.0.1";
  await app.listen(port, host);
}

void bootstrap();
