import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Stage 3.1.1 - user & auth foundation.
 *
 * Tables: user, user_credential, oauth_account, refresh_token_family,
 * refresh_token, purge_audit.
 *
 * Matches docs/database/STAGE_3_1_1_FINAL_DESIGN.md. gen_random_uuid() is
 * built into PostgreSQL 13+, so no extension is required (managed hosts
 * often forbid CREATE EXTENSION). The composite self-reference for
 * `replaced_by_token_id` is a single-column FK with ON DELETE SET NULL;
 * family/user consistency is already enforced by uq_refresh_token_id_family_user
 * and the service-level checks during rotation.
 */
export class CreateUserSystem1764700000000 implements MigrationInterface {
  name = "CreateUserSystem1764700000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "user" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "username" varchar(32),
        "username_normalized" varchar(32),
        "display_name" varchar(64),
        "avatar_key" varchar(255),
        "preferred_language" varchar(35) NOT NULL DEFAULT 'en',
        "role" varchar(16) NOT NULL DEFAULT 'user',
        "status" varchar(16) NOT NULL DEFAULT 'active',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "pending_deletion_at" timestamptz,
        "deleted_at" timestamptz,
        CONSTRAINT "pk_user" PRIMARY KEY ("id"),
        CONSTRAINT "ck_user_role" CHECK ("role" IN ('user','admin')),
        CONSTRAINT "ck_user_status" CHECK ("status" IN ('active','suspended','banned','pending_deletion','deleted')),
        CONSTRAINT "ck_user_username_pair" CHECK (("username" IS NULL) = ("username_normalized" IS NULL)),
        CONSTRAINT "ck_user_username_format" CHECK ("username" IS NULL OR "username" ~ '^[A-Za-z0-9_.-]{3,32}$'),
        CONSTRAINT "ck_user_username_norm_format" CHECK ("username_normalized" IS NULL OR "username_normalized" ~ '^[a-z0-9_.-]{3,32}$'),
        CONSTRAINT "ck_user_username_norm_sync" CHECK ("username" IS NULL OR "username_normalized" = lower(btrim("username")))
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_user_username_norm" ON "user" ("username_normalized") WHERE "username_normalized" IS NOT NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "user_credential" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "type" varchar(16) NOT NULL,
        "password_hash" varchar(255) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_user_credential" PRIMARY KEY ("id"),
        CONSTRAINT "fk_user_credential_user" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE,
        CONSTRAINT "uq_user_credential_user_type" UNIQUE ("user_id","type"),
        CONSTRAINT "ck_user_credential_type" CHECK ("type" IN ('password'))
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "oauth_account" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "provider" varchar(16) NOT NULL,
        "provider_subject_id" varchar(255) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_oauth_account" PRIMARY KEY ("id"),
        CONSTRAINT "fk_oauth_account_user" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE,
        CONSTRAINT "uq_oauth_account_provider_subject" UNIQUE ("provider","provider_subject_id"),
        CONSTRAINT "ck_oauth_account_provider" CHECK ("provider" IN ('google'))
      )
    `);
    await queryRunner.query(`CREATE INDEX "ix_oauth_account_user" ON "oauth_account" ("user_id")`);

    await queryRunner.query(`
      CREATE TABLE "refresh_token_family" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "last_used_at" timestamptz NOT NULL DEFAULT now(),
        "revoked_at" timestamptz,
        CONSTRAINT "pk_refresh_token_family" PRIMARY KEY ("id"),
        CONSTRAINT "fk_refresh_token_family_user" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE,
        CONSTRAINT "uq_refresh_token_family_id_user" UNIQUE ("id","user_id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "ix_refresh_token_family_user" ON "refresh_token_family" ("user_id")`);

    await queryRunner.query(`
      CREATE TABLE "refresh_token" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "family_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "token_hash" varchar(64) NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "revoked_at" timestamptz,
        "replaced_by_token_id" uuid,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_refresh_token" PRIMARY KEY ("id"),
        CONSTRAINT "fk_refresh_token_family" FOREIGN KEY ("family_id","user_id")
          REFERENCES "refresh_token_family" ("id","user_id") ON DELETE CASCADE,
        CONSTRAINT "fk_refresh_token_replaced_by" FOREIGN KEY ("replaced_by_token_id")
          REFERENCES "refresh_token" ("id") ON DELETE SET NULL,
        CONSTRAINT "uq_refresh_token_hash" UNIQUE ("token_hash"),
        CONSTRAINT "uq_refresh_token_replaced_by" UNIQUE ("replaced_by_token_id"),
        CONSTRAINT "uq_refresh_token_id_family_user" UNIQUE ("id","family_id","user_id"),
        CONSTRAINT "ck_refresh_token_no_self" CHECK ("replaced_by_token_id" IS NULL OR "replaced_by_token_id" <> "id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "ix_refresh_token_family" ON "refresh_token" ("family_id")`);
    await queryRunner.query(`CREATE INDEX "ix_refresh_token_user" ON "refresh_token" ("user_id")`);
    await queryRunner.query(`CREATE INDEX "ix_refresh_token_expires" ON "refresh_token" ("expires_at")`);
    await queryRunner.query(`CREATE INDEX "ix_refresh_token_revoked" ON "refresh_token" ("revoked_at")`);

    await queryRunner.query(`
      CREATE TABLE "purge_audit" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "action" varchar(20) NOT NULL,
        "action_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        "purged_at" timestamptz NOT NULL DEFAULT now(),
        "performed_by" varchar(128),
        "reason" varchar(255),
        CONSTRAINT "pk_purge_audit" PRIMARY KEY ("id"),
        CONSTRAINT "ck_purge_audit_action" CHECK ("action" IN ('delete','purge'))
      )
    `);
    await queryRunner.query(`CREATE INDEX "ix_purge_audit_user" ON "purge_audit" ("user_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "purge_audit"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "refresh_token"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "refresh_token_family"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "oauth_account"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user_credential"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user"`);
  }
}
