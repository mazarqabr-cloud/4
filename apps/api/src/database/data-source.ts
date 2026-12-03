import "reflect-metadata";
import { config as loadEnv } from "dotenv";
import { DataSource } from "typeorm";
import { join } from "path";

// The TypeORM CLI runs outside Nest, so env vars are loaded here explicitly.
loadEnv();

/**
 * Standalone DataSource used by the TypeORM CLI (migration:generate / run /
 * revert). The runtime connection is configured in app.module.ts and must stay
 * in sync with this file.
 */
export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: [join(__dirname, "..", "modules", "**", "entities", "*.entity.{ts,js}")],
  migrations: [join(__dirname, "migrations", "*.{ts,js}")],
  migrationsTableName: "typeorm_migrations",
  // Schema changes always go through migrations - never through synchronize.
  synchronize: false,
  logging: process.env.TYPEORM_LOGGING === "true",
});

export default AppDataSource;
