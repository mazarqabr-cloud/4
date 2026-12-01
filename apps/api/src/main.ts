import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Versioned API prefix: /api/v1/...
  app.setGlobalPrefix("api/v1");

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );

  // Allowed CORS origins come from the CORS_ORIGINS env var
  // (comma-separated). Never hardcode a single host. If unset, fall back
  // to localhost dev origins only.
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

  const port = Number(config.get<string>("PORT")) || 3001;
  await app.listen(port, "127.0.0.1");
}

void bootstrap();
