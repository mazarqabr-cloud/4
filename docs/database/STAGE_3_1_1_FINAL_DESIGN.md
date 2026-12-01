# 🗄 گزارشclosure نهایی Stage 3.1.1 Database Foundation

## ۱. SQL نهایی پنج جدول و تمام قیود

### ۱.۱ جدول user
```sql
CREATE TABLE "user" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "username" varchar(32),
  "username_normalized" varchar(32),
  "display_name" varchar(64),
  "avatar_key" varchar(255),
  "preferred_language" varchar(35) NOT NULL DEFAULT 'en',
  "status" varchar(16) NOT NULL DEFAULT 'active',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "pending_deletion_at" timestamptz,
  "deleted_at" timestamptz,
  CONSTRAINT "pk_user" PRIMARY KEY ("id"),
  CONSTRAINT "ck_user_status" CHECK ("status" IN ('active','suspended','banned','pending_deletion','deleted')),
  CONSTRAINT "ck_user_username_pair" CHECK (("username" IS NULL) = ("username_normalized" IS NULL)),
  CONSTRAINT "ck_user_username_format" CHECK ("username" IS NULL OR "username" ~ '^[A-Za-z0-9_.-]{3,32}$'),
  CONSTRAINT "ck_user_username_norm_format" CHECK ("username_normalized" IS NULL OR "username_normalized" ~ '^[a-z0-9_.-]{3,32}$'),
  CONSTRAINT "ck_user_username_norm_sync" CHECK ("username" IS NULL OR "username_normalized" = lower(btrim("username")))
);
CREATE UNIQUE INDEX "uq_user_username" ON "user" ("username") WHERE "username" IS NOT NULL;
CREATE UNIQUE INDEX "uq_user_username_norm" ON "user" ("username_normalized") WHERE "username_normalized" IS NOT NULL;
```

### ۱.۲ جدول user_credential (فقط password در Stage 3.1.1)
```sql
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
  CONSTRAINT "ck_user_credential_type" CHECK ("type" IN ('password')),
  CONSTRAINT "ck_user_credential_password_hash" CHECK ("password_hash" IS NOT NULL)
);
```

### ۱.۳ جدول oauth_account
```sql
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
);
CREATE INDEX "ix_oauth_account_user" ON "oauth_account" ("user_id");
```

### ۱.۴ جدول refresh_token_family
```sql
CREATE TABLE "refresh_token_family" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "last_used_at" timestamptz NOT NULL DEFAULT now(),
  "revoked_at" timestamptz,
  CONSTRAINT "pk_refresh_token_family" PRIMARY KEY ("id"),
  CONSTRAINT "fk_refresh_token_family_user" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE,
  CONSTRAINT "uq_refresh_token_family_id_user" UNIQUE ("id","user_id")
);
CREATE INDEX "ix_refresh_token_family_user" ON "refresh_token_family" ("user_id");
```

### ۱.۵ جدول refresh_token
```sql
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
  CONSTRAINT "fk_refresh_token_family"
    FOREIGN KEY ("family_id", "user_id")
    REFERENCES "refresh_token_family" ("id", "user_id")
    ON DELETE CASCADE,
  CONSTRAINT "fk_refresh_token_replaced_by"
    FOREIGN KEY ("replaced_by_token_id", "family_id", "user_id")
    REFERENCES "refresh_token" ("id", "family_id", "user_id")
    ON DELETE SET NULL ("replaced_by_token_id"),
  CONSTRAINT "uq_refresh_token_hash" UNIQUE ("token_hash"),
  CONSTRAINT "uq_refresh_token_replaced_by" UNIQUE ("replaced_by_token_id"),
  CONSTRAINT "uq_refresh_token_id_family_user" UNIQUE ("id", "family_id", "user_id"),
  CONSTRAINT "ck_refresh_token_no_self" CHECK ("replaced_by_token_id" IS NULL OR "replaced_by_token_id" <> "id")
);
CREATE INDEX "ix_refresh_token_family" ON "refresh_token" ("family_id");
CREATE INDEX "ix_refresh_token_user" ON "refresh_token" ("user_id");
CREATE INDEX "ix_refresh_token_expires" ON "refresh_token" ("expires_at");
CREATE INDEX "ix_refresh_token_revoked" ON "refresh_token" ("revoked_at");
```

## ۲. الگوریتم Rotation و هم‌زمانی

### ۲.۱ قواعد پایه
- ترتیب قفل سراسری و اجباری: **User → Family → Token**.
- توکن خام فقط در کوکی `HttpOnly` نگه داده می‌شود؛ در دیتابیس فقط `sha256(token)` ذخیره می‌شود.
- شرط انقضا: `expires_at <= now()`.
- هر `UPDATE` روی توکن قبلی باید **دقیقاً ۱ ردیف** تحت تأثیر قرار دهد؛ در غیر این صورت rollback.

### ۲.۲ مراحل تراکنش Rotation
```text
BEGIN;

-- ۱) lookup اولیهٔ بدون قفل (فقط برای یافتن شناسه‌ها)
SELECT id, user_id, family_id FROM refresh_token WHERE token_hash = :h;
IF NOT FOUND → ROLLBACK; 401 unknown_token

-- ۲) قفل User
SELECT * FROM "user" WHERE id = :user_id FOR UPDATE;

-- ۳) قفل Family
SELECT * FROM refresh_token_family WHERE id = :family_id FOR UPDATE;

-- ۴) بازخوانی تازهٔ توکن
SELECT * FROM refresh_token WHERE token_hash = :h FOR UPDATE;

-- ۵) اعتبارسنجی روی دادهٔ تازه
IF token IS NULL OR token.family_id <> family.id OR token.user_id <> user.id → ROLLBACK; 401
IF family.revoked_at IS NOT NULL → ROLLBACK; 401 family_revoked
IF token.revoked_at IS NOT NULL → UPDATE refresh_token_family SET revoked_at = now()
                                  WHERE id = family.id;
                                  COMMIT; 401 reuse_detected
IF token.expires_at <= now() → ROLLBACK; 401 expired
IF user.status <> 'active' OR user.deleted_at IS NOT NULL → ROLLBACK; 403

-- ۶) ساخت جایگزین
INSERT INTO refresh_token (family_id, user_id, token_hash, expires_at)
VALUES (family.id, user.id, :new_hash, now() + :ttl) RETURNING id INTO :new_id;

-- ۷) ابطال توکن قبلی
UPDATE refresh_token SET revoked_at = now(), replaced_by_token_id = :new_id
WHERE id = :token.id;
IF row_count <> 1 → ROLLBACK; 500 concurrent_modification

-- ۸) فعالیت خانواده
UPDATE refresh_token_family SET last_used_at = now() WHERE id = family.id;

COMMIT;
```

### ۲.۳ رفتار حالات خاص
| حالت | نتیجه | تأثیر |
|------|-------|------|
| توکن ناشناخته | `401 unknown_token` | هیچ تغییری |
| توکن منقضی | `401 token_expired` | خانواده دست‌نخورده |
| **استفاده مجدد** (reuse) | `COMMIT` پس از ابطال خانواده، `401 reuse_detected` | **کل خانواده ابطال** |
| خانوادهٔ ابطال‌شده | `401 family_revoked` | بدون تغییر |
| کاربر `pending_deletion` / `deleted` / `deleted_at IS NOT NULL` | `403 account_unavailable` | خانواده‌ها از قبل ابطال شده |
| کاربر `suspended` / `banned` | `403 account_disabled` | خانواده دست‌نخورده |

## ۳. حذف حساب، لغو حذف، hard delete و tombstone

### ۳.۱ درخواست حذف (ترتیب قفل: User → Family → Token)
```text
BEGIN;
SELECT * FROM "user" WHERE id = :userId FOR UPDATE;          -- قفل ۱
IF status = 'deleted' → ROLLBACK; 409 already_deleted

SELECT id FROM refresh_token_family                          -- قفل ۲ (قطعی)
 WHERE user_id = :userId AND revoked_at IS NULL ORDER BY id FOR UPDATE;

SELECT id FROM refresh_token                                 -- قفل ۳ (قطعی)
 WHERE user_id = :userId AND revoked_at IS NULL ORDER BY id FOR UPDATE;

UPDATE refresh_token SET revoked_at = now()
 WHERE user_id = :userId AND revoked_at IS NULL;

UPDATE refresh_token_family SET revoked_at = now()
 WHERE user_id = :userId AND revoked_at IS NULL;

UPDATE "user" SET status = 'pending_deletion',
       pending_deletion_at = now(), updated_at = now()
 WHERE id = :userId;
COMMIT;
```

### ۳.۲ لغو درخواست حذف
```text
BEGIN;
SELECT * FROM "user" WHERE id = :userId FOR UPDATE;
IF status <> 'pending_deletion' → ROLLBACK; 409
UPDATE "user" SET status = 'active',
       pending_deletion_at = NULL, updated_at = now()
 WHERE id = :userId;
COMMIT;
```

### ۳.۳ حذف نهایی (hard delete)
```text
BEGIN;
SELECT * FROM "user" WHERE id = :userId FOR UPDATE;
IF status <> 'deleted' → ROLLBACK; 409
UPDATE "user" SET purged_at = now()
WHERE id = :userId;
DELETE FROM "user" WHERE id = :userId;
COMMIT;
```

### ۳.۴ جدول tombstone/purge audit
```sql
CREATE TABLE "purge_audit" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "action" varchar(20) NOT NULL, -- 'delete' | 'purge'
  "action_at" timestamptz NOT NULL DEFAULT now(),
  "deleted_at" timestamptz,   -- مقدار deleted_at قبل از purge
  "purged_at" timestamptz NOT NULL,
  "performed_by" varchar(128), -- admin session identifier
  "reason" varchar(255),      -- optional legal/moderation reason
  CONSTRAINT "pk_purge_audit" PRIMARY KEY ("id")
);
```
در هنگام purge، `deleted_at` و `purged_at` ثبت می‌شوند؛ `deleted_at` روی ردیف باقی می‌ماند (برای audit) و `purged_at` زمان واقعی حذف فیزیکی است.

## ۴. Cookie، CSRF، CORS و نرمال‌سازی username

### ۴.۱ سیاست Cookie
- `refresh_token`: کوکی `HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth/refresh`.
- `access_token`: کوتاه‌عمر در حافظه (نه localStorage).
- **SameSite=Lax** برای Google OAuth callback (GET top-level) پشتیبانی می‌شود.

### ۴.۲ CSRF و CORS
- **Origin validation**: Origin header بررسی می‌شود.
- **Referer fallback**: اگر Origin غیبت داشته باشد، Referer بررسی می‌شود.
- **رد درخواست**: اگر هر دو header (Origin و Referer) غیبت داشته باشند، درخواست رد می‌شود.
- **CORS**: تنظیمات بر اساس topology دامنه (Frontend/Backend جداگانه یا یک‌دامنه) تعیین می‌شود.

### ۴.۲ نرمال‌سازی username (سرویس و PostgreSQL یکسان)
- `username`: `[A-Za-z0-9_.-]{3,32}` (در لایه اپلیکیشن و چک DB).
- `username_normalized`: `lower(btrim(username))` (در لایه اپلیکیشن و چک DB).
- `UNIQUE` جزئی روی `username_normalized` (WHERE `username_normalized` IS NOT NULL).
- `CHECK`.sync: `username_normalized = lower(btrim(username))` (در DB).

## ۵. Cleanup و retention (قابل تنظیم مدیریتی)

| مورد | شرط |
|------|-----|
| refresh منقضی | `expires_at` گذشته + پنجره ادمین (برای reuse detection) |
| refresh لغوشده | `revoked_at` گذشته + پنجره ادمین |
| family بدون توکن معتبر | `last_used_at` گذشته + پنجره ادمین |
| pending_deletion | پایان دوره انتظار ادمین |
| حساب حذف‌شده | hard delete پس از دوره ادمین |
| moderation/audit | طبق DATA_RETENTION.md |

حذف **خانواده قبل از توکن‌ها** ممنوع (CASCADE) — ترتیب: توکن‌های قدیمی → family.

## ۵. Migration و تست

- `src/database/data-source.ts` + `src/database/migrations/`. تولید با `migration:generate` و بازبینی دستی.
- اجرا **مستقل از startup** با `pg_advisory_lock` (ضد هم‌زمانی).
- `synchronize=false` در prod.
- rollback فقط با تأیید (هشدار data loss).
- **تست CI** با سرویس postgres: up/down، یکتایی username، نرمال‌سازی، FK/cascade، مالکیت family، rotation، reuse، هم‌زمانی، حذف-account، cleanup، rollback.

## ۶. تغییرات اسناد، تصمیمات باز و نتیجه نهایی

### تغییرات اسناد
- `DECISIONS.md`: Token Family، Cookie/CSRF، حذف Account.
- `SECURITY.md`: سیاست Cookie/CSRF.
- `DATA_RETENTION.md`: پنجره‌های قابل تنظیم.
- `ARCHITECTURE.md`/`API_CONTRACTS.md`: وضعیت `pending_deletion`.
- `TESTING.md`: تست‌های DB.

### Open Decisions (هنوز نیاز به تأیید محصولی)
1. **topology دامنه** (Frontend/Backend جداگانه یا یک‌دامنه) → SameSite/Domain politics.
2. **grace period** برای هم‌زمانی refresh (بدون決策 امنیت را پایین نمی‌آورد).
3. **دوره‌های عددی retention** (قابل تنظیم ادمین).

### Known Risks
- شبکهٔ محلی Polydev (`EAI_AGAIN`) → npm install/build/test محلی ممکن نیست.
- `gen_random_uuid()` نیاز به pgcrypto ندارد (PG 13+)، اما روی PG 16 تأیید شده.

### Implementation Checklist
- [ ] ایجاد entityها (User, UserCredential, OAuthAccount, RefreshTokenFamily, RefreshToken)
- [ ] ساخت `data-source.ts` + اسکریپت‌های npm migration
- [ ] تولید migration اولیه (`CreateUserSystem`) با `migration:generate`
- [ ] اجرای `migration:run` در CI + تست‌های DB
- [ ] یکپارچه‌سازی با ماژول Users/Auth (Stage 3.1 بعدی)

### Required Tests
- Username normalization و uniqueness
- Password credential constraints
- OAuth uniqueness
- FK و Cascade
- Token family ownership
- Rotation
- Reuse detection
- هم‌زمانی refresh
- حذف-account
- Retention cleanup
- Migration up/down
- Transaction rollback

### نتیجه نهایی: **READY FOR IMPLEMENTATION**
پیش از کدنویسی فقط موارد Open Decisions (بخش ۶) را تأیید کن.