# VERIFIED_AUDIT_REPORT.md

**Project:** Random Video Chat
**Repository:** mazarqabr-cloud/4
**Location:** `project-management/VERIFIED_AUDIT_REPORT.md`
**Verification date:** 2026-12-04 (initial pass), updated same day with three closed verification gaps
**Verification type:** Static re-verification of `FINAL_COMPREHENSIVE_AUDIT.txt` against source
**Mode:** READ-ONLY inspection. No application code modified, no commands executed.

---

## 1. Executive summary

The original audit, `FINAL_COMPREHENSIVE_AUDIT.txt`, is substantially accurate. All 63 of its finding IDs were re-checked against the actual source tree at the canonical commit. 55 are CONFIRMED, 3 are PARTIALLY CONFIRMED, 2 are CONDITIONAL on deployment topology, and 3 are duplicates the original audit itself cross-references. None was found to be fabricated or non-reproducible.

Six corrections to severity or description are required, and six findings the original audit did not record are added here (NEW-01 to NEW-06). The most consequential is **NEW-01**: the `main` branch does not actually contain the audited security code, despite a commit message claiming it was merged, and all green CI runs executed against that weaker tree.

The project is **not production-ready**. Authentication and the database foundation are real and reasonably well built; everything else (matching, calls, recording, reporting, moderation, admin, AI, i18n, geolocation) is an empty module or a design document.

**Key numbers:** 63 findings reviewed; 55 CONFIRMED; 6 new findings added; 6 severity/description corrections; 0 commands executed; 0 application files modified.

---

## 2. Verified repository baseline

| Item | Verified value | Method |
| --- | --- | --- |
| Canonical branch | `fix/audit-issues` | Branch listing |
| Canonical commit | `b7b935582c6ef2ce75592d9d8633feaef88ab2b2` | Branch head; matches the supplied reference |
| Canonical commit message | `docs: changelog for audit fixes` | Commit metadata |
| Canonical commit date | 2026-12-03T04:38:37Z | Commit metadata |
| Comparison branch | `main` | Branch listing |
| `main` HEAD | `66e41a942d8b08d773941a619e4c2617a9519741` | Branch listing |
| `main` reference originally supplied | `b404b459a21933f6837e64e4bb28199d57c57323` | **Stale: 2 commits behind** |
| Pull requests (open + closed) | 0 | PR listing |
| CI workflow runs | 4, all on `main`, all "completed successfully" | Actions history |
| Branch protection | None (`protected: false` on both branches) | Branch listing |

### 2.1 Divergence of `main` after the originally supplied reference

| Commit | Date | Message | Change |
| --- | --- | --- | --- |
| `b404b459` | 2026-12-03T05:18:09Z | fix: merge audited auth, database, security and PWA foundation | Original reference point |
| `b91a7ae4` | 2026-12-03T22:02Z | Create FINAL_COMPREHENSIVE_AUDIT.txt | +1 line |
| `66e41a94` | 2026-12-03T22:04:26Z | Add comprehensive project audit report | +2,395 lines, same file |

Both later commits were made through the GitHub web interface and touch only `FINAL_COMPREHENSIVE_AUDIT.txt`.

### 2.2 Verification limitations

This verification was performed by **static inspection only**. Specifically:

- **No command was executed.** No `npm install`, no typecheck, no build, no `npm test`, no migration run, no `git` invocation.
- **No working tree was inspected.** Local uncommitted user changes can neither be confirmed nor denied.
- **No runtime behaviour was observed.** Deadlocks (SEC-02), concurrent registration (SEC-07), timing deltas (SEC-06), cookie behaviour across real domains (SEC-08) and proxy IP resolution (SCALE-02) remain static inferences.
- **`STAGE_3_1_1_REVIEW_PACKAGE.zip` was not unpacked.**

**Closed in the follow-up pass (previously listed as open gaps):**

| Gap | Outcome |
| --- | --- |
| Exact Referer comparison in `csrf-origin.middleware.ts` | **Read in full.** Confirms `referer.startsWith(a)`. SEC-01 now fully CONFIRMED. |
| Whether `ck_user_role` exists in the migration | **Read in full.** The constraint **does exist**. NEW-06 corrected and downgraded. |
| Contents of `PROJECT_AUDIT_REPORT.md` | **Read in full.** DOC-03 confirmed with direct quotations. |

---

## 3. Status key

| Status | Meaning |
| --- | --- |
| CONFIRMED | Directly established by inspected code, configuration or repository metadata |
| PARTIALLY CONFIRMED | The problem is real but the original description or severity is wrong in part |
| CONDITIONAL | Occurs only under a particular deployment topology or configuration |
| DUPLICATE | Tracked under another ID; not an independent finding |
| ALREADY FIXED | Present in the original audit, resolved in the canonical tree |
| NOT REPRODUCIBLE / INACCURATE | Could not be established, or contradicted by the source |

No finding fell into ALREADY FIXED or NOT REPRODUCIBLE / INACCURATE.

---

## 4. Status summary across all 63 original findings

| Status | Count | IDs |
| --- | --- | --- |
| CONFIRMED | 55 | SEC-01, SEC-03, SEC-04, SEC-05, SEC-07, SEC-09, CFG-01…04, FEAT-01…10, AUTH-01…04, API-01…04, DB-01, SCALE-01, TEST-01…05, CI-01…05, PWA-01…03, DOC-01…06, ARCH-01…03, OPS-01…03 |
| PARTIALLY CONFIRMED | 3 | SEC-02, SEC-06, DB-02 |
| CONDITIONAL | 2 | SEC-08, SCALE-02 |
| DUPLICATE | 3 | DB-03, DB-04, DB-05 |
| **Total** | **63** | |

**Severity corrections:** SEC-05 raised; SEC-02 lowered; SEC-06 lowered; SEC-09 merged with SEC-05; DB-01 merged with SEC-07; CI-03 evidence updated. **NEW-06 was additionally downgraded after the follow-up pass.**

---

## 5. Security findings

### SEC-01 — Referer prefix validation accepts untrusted origins
**Status:** CONFIRMED (fully verified) · **Severity:** MEDIUM (unchanged)
**File:** `apps/api/src/common/middleware/csrf-origin.middleware.ts`

Verified in full. The middleware reads `CORS_ORIGINS`, splits on commas, and falls back to `["http://127.0.0.1:3000", "http://localhost:3000"]`. Safe methods (`GET`, `HEAD`, `OPTIONS`) bypass. The Origin branch is **correct**: `if (!this.allowed.includes(origin)) throw new ForbiddenException("origin_not_allowed")` — an exact match.

The Referer fallback is the defect, verbatim:

```
const ok = this.allowed.some((a) => referer.startsWith(a));
if (!ok) throw new ForbiddenException("referer_not_allowed");
```

For an allowed origin of `https://allowed.example`, a Referer of `https://allowed.example.evil.test/path` satisfies `startsWith` and passes CSRF validation. When both headers are absent the request is correctly rejected with `missing_origin_and_referer`.

**Remediation:** parse the Referer with `new URL()`, compare `url.origin` exactly against the allow-list, reject malformed values, and never use `startsWith` for origin comparison. Add CSRF regression tests covering exact match, prefix-confusion domains, unapproved subdomains, malformed URLs and both-headers-absent.

### SEC-02 — Refresh and logout have inconsistent database lock order
**Status:** PARTIALLY CONFIRMED · **Severity:** corrected MEDIUM → **LOW-MEDIUM**
**File:** `apps/api/src/modules/auth/auth.service.ts`

Verified in code: `rotate()` takes explicit `pessimistic_write` locks in the order User → Family → Token, matching `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` §2.2. `logout()` opens a transaction, performs an **unlocked** `manager.findOne(RefreshToken, ...)`, then `UPDATE refresh_token ... WHERE family_id = X AND revoked_at IS NULL`, then `UPDATE refresh_token_family ...`.

**Correction to the original audit:** logout does not "lock" records; it takes no explicit row locks at all. The ordering conflict is between implicit write locks acquired by the two `UPDATE` statements versus the explicit locks in `rotate()`. The realistic outcome is a PostgreSQL deadlock detection aborting one transaction, surfacing as a 500, not data corruption. The inconsistency is still worth fixing, but it does not belong near the top of the queue.

**Remediation:** make `logout()` follow the same documented order — lock the User row, then the Family, then the Tokens — or document a deliberate exception and add a concurrency test that runs refresh and logout against the same family in parallel.

### SEC-03 — Scrypt parameter parsing is unbounded
**Status:** CONFIRMED · **Severity:** MEDIUM (unchanged) · **Worse than described in one respect**
**File:** `apps/api/src/common/password.service.ts`

Verified: `hash()` uses fixed `PARAMS = { N: 65536, r: 8, p: 1, maxmem: 160 * 65536 * 8 }`, `KEYLEN = 32`, `SALT_BYTES = 16`. `verify()` splits the stored string on `$`, checks `parts.length !== 6` and the `scrypt` prefix, then derives N, r and p **from the stored record** and computes `maxmem` from those stored values.

**Addition to the original audit:** because `maxmem` is derived from the stored N, there is no ceiling at all. A tampered or corrupted hash carrying a large N forces a correspondingly large memory allocation. `verify()` also derives `keylen` from `expected.length`, accepts any salt length, and uses non-strict Base64 decoding.

**Also confirmed:** the file comment calls scrypt "FIPS-adjacent". scrypt is not FIPS-approved; that wording must be removed or replaced with a precise standards statement.

**Remediation:** enforce hard upper bounds on N, r and p before calling scrypt; reject key lengths other than 32 and salts other than 16 bytes; use strict Base64; cap `maxmem` with a constant independent of stored values; fail closed on any malformed record. Add regression tests for malformed, extreme and adversarial hash strings.

### SEC-04 — Database does not fully enforce token replacement ownership
**Status:** CONFIRMED · **Severity:** MEDIUM (unchanged)
**File:** `apps/api/src/database/migrations/1764700000000-CreateUserSystem.ts`

Verified in the migration source. The constraint as shipped is single-column:

```
CONSTRAINT "fk_refresh_token_replaced_by" FOREIGN KEY ("replaced_by_token_id")
  REFERENCES "refresh_token" ("id") ON DELETE SET NULL
```

The design document specifies a composite reference on `(replaced_by_token_id, family_id, user_id)` backed by `uq_refresh_token_id_family_user`. That unique constraint **does exist** in the migration, so the composite FK is implementable without further schema work. The migration's own header comment admits the deviation: "The composite self-reference for `replaced_by_token_id` is a single-column FK with ON DELETE SET NULL; family/user consistency is already enforced by uq_refresh_token_id_family_user and the service-level checks during rotation."

The database therefore cannot independently guarantee that a replacement token belongs to the same user and family; only the service layer enforces it during rotation.

**Remediation:** add a follow-up migration implementing the composite FK. Acceptance: cross-user and cross-family replacement references are rejected at the database level; normal rotation is unaffected; migration up/revert/up succeeds.

**Duplicate:** DB-03 is the same finding.

### SEC-05 — Access tokens cannot be revoked before expiry
**Status:** CONFIRMED · **Severity:** corrected MEDIUM → **HIGH**
**Files:** `apps/api/src/common/guards/jwt-auth.guard.ts`, `apps/api/src/common/guards/roles.guard.ts`, `apps/api/src/modules/auth/auth.service.ts`

Verified: `signAccessToken()` signs `{ sub: user.id, role: user.role }`. `JwtAuthGuard.canActivate()` verifies the token and sets `req.user = { id: payload.sub, role: payload.role ?? "user" }` — **it never touches the database**. `RolesGuard` then authorises purely from that JWT claim. Default access-token lifetime is 15 minutes (`JWT_EXPIRES_IN=15m`).

**Correction:** the original audit rates this MEDIUM. For a product whose core safety mechanism is moderation, a banned user retaining access and, worse, a demoted administrator retaining admin privileges for the full token lifetime is a HIGH-severity authorisation gap. Login does check `user.status`, but only at issuance.

**Remediation:** pick and document one revocation strategy — a `token_version` / `session_version` column checked per request, a Redis-backed revocation list, or database status verification on privileged routes only. Tests must cover role demotion and account suspension after token issuance.

**Merged:** SEC-09 is the same underlying problem viewed from the logout side; treat them as one work item.

### SEC-06 — Timing difference may allow username enumeration
**Status:** PARTIALLY CONFIRMED · **Severity:** corrected LOW-to-MEDIUM → **LOW**
**Files:** `apps/api/src/modules/auth/auth.service.ts`, `apps/api/src/modules/users/users.service.ts`

Verified: `login()` executes `const ok = user ? await this.users.verifyPassword(user, password) : false;` and returns the same `invalid_credentials` error in both cases. The error message is correctly uniform; the elapsed time is not, because scrypt only runs when the user exists.

**Correction:** `auth.controller.ts` applies `@Throttle({ default: { limit: 5, ttl: 60_000 } })` to both register and login. Five attempts per minute per IP makes statistical timing analysis from a single source impractical. The fix is still correct and cheap; the priority is low.

**Remediation:** compute a dummy scrypt hash against a fixed throwaway record when the user is not found, so both paths cost roughly the same.

### SEC-07 — Concurrent registration can produce an unhandled database error
**Status:** CONFIRMED · **Severity:** MEDIUM (unchanged) · **Absorbs DB-01**
**File:** `apps/api/src/modules/users/users.service.ts`

Verified: `createWithPassword()` performs an existence check **outside** the transaction, then creates the user and credential inside one. No `catch` for PostgreSQL error code `23505` appears anywhere in the file. The partial unique index `uq_user_username_norm` on `username_normalized` correctly prevents duplicate rows, so the data stays correct, but the losing request receives a raw driver error. Combined with API-02 (no global exception filter), that surfaces as an HTTP 500 instead of a 409.

**Absorbed finding DB-01:** user creation and refresh-token-family issuance occur in separate transactions, so a failure after user creation leaves an account row behind while registration returns an error. This is the same transactional-boundary defect and should be fixed in one change, not two.

**Remediation:** wrap registration — user, credential and initial token family — in a single transaction; catch `23505` and map it to `ConflictException` (409); never expose raw database errors. Add a concurrent-registration integration test.

### SEC-08 — Cross-site refresh cookie may not work with separate frontend/backend sites
**Status:** CONDITIONAL · **Severity:** MEDIUM (unchanged)
**File:** `apps/api/src/modules/auth/auth.controller.ts`

Verified: the refresh cookie is set `httpOnly: true`, `secure: NODE_ENV === "production"`, `sameSite: "lax"`, `path: "/api/v1/auth"`. CORS is configured with `credentials: true`. `DEPLOYMENT.md` proposes the frontend on Vercel or Cloudflare Pages and the backend on Render, Railway or Fly — different registrable sites.

If that split deployment is used, `SameSite=Lax` cookies will not be sent on cross-site fetches and refresh will silently fail in production while working locally. If instead both are served from one site behind a shared domain with a path or subdomain split, the current configuration is correct and `Lax` is the safer choice.

**This is a decision, not a bug.** It must be resolved before Phase 1 code is written, because the answer changes the cookie attributes, the CORS policy and the CSRF strategy.

**Remediation options:** (A) same-site topology — keep `SameSite=Lax`, no change needed; (B) cross-site topology — `SameSite=None; Secure`, strict origin allow-listing, and an additional CSRF token because the Origin check alone is now carrying more weight.

### SEC-09 — Logout does not invalidate already-issued access tokens
**Status:** CONFIRMED · **Severity:** MEDIUM · **Merge with SEC-05**
**File:** `apps/api/src/modules/auth/auth.service.ts`

Verified: `logout()` revokes the presented token's entire refresh-token family. It cannot affect the already-issued access token, which stays valid until expiry. This is inherent to stateless JWTs and is the same root cause as SEC-05.

**Remediation:** solved by whichever revocation strategy SEC-05 adopts. Until then, document the maximum remaining validity window explicitly and test it.

---

## 6. Configuration findings

### CFG-01 — Root `.env` instructions do not match workspace execution
**Status:** CONFIRMED · **Severity:** MEDIUM
**Files:** `README.md`, `package.json`, `apps/api/src/database/data-source.ts`, `.env.example`, `apps/api/.env.example`

Verified: `README.md` step 1 is `cp .env.example .env` at the repository root. `data-source.ts` calls `loadEnv()` with no path argument, so dotenv resolves relative to the process working directory, which for a workspace script is `apps/api`. Next.js likewise resolves env files relative to `apps/web`.

**Additional evidence not in the original audit:** two different env templates exist with overlapping but non-identical keys — root `.env.example` (1,522 bytes, includes the `NEXT_PUBLIC_*` web variables and extensive comments) and `apps/api/.env.example` (623 bytes, API-only, no comments). This duplication is itself a drift source.

**Remediation:** choose one strategy. Option A: per-workspace env files only, delete the root template, update the README. Option B: keep the root file and load it explicitly with `dotenv` path resolution in both workspaces. Document whichever is chosen in a single place.

### CFG-02 — Production CORS can silently fall back to localhost
**Status:** CONFIRMED · **Severity:** MEDIUM
**Files:** `apps/api/src/main.ts`, `apps/api/src/common/middleware/csrf-origin.middleware.ts`, `apps/api/src/config/env.validation.ts`

Verified: both `main.ts` and the CSRF middleware fall back to `["http://127.0.0.1:3000", "http://localhost:3000"]` when `CORS_ORIGINS` is empty. `env.validation.ts` marks `CORS_ORIGINS` `@IsOptional()`. A production deployment therefore starts cleanly and then rejects every request from its real frontend.

**Remediation:** require a non-empty, well-formed `CORS_ORIGINS` when `NODE_ENV === "production"`; validate each entry as an absolute origin; keep the localhost fallback for development and test only.

### CFG-03 — HOST configuration is outside the environment contract
**Status:** CONFIRMED · **Severity:** LOW-MEDIUM
**Files:** `apps/api/src/main.ts`, `apps/api/src/config/env.validation.ts`

Verified: `main.ts` reads `process.env.HOST ?? "127.0.0.1"` directly, bypassing `ConfigService`. `HOST` does not appear in `EnvironmentVariables`, in the root `.env.example`, or in `apps/api/.env.example`. A container deployment needs `0.0.0.0` and nothing documents that.

**Remediation:** add `HOST` to the env contract with validation, document the container value, and keep `127.0.0.1` as the local default per the Polydev rule in `AGENTS.md`.

### CFG-04 — Environment validation does not cover critical ranges
**Status:** CONFIRMED · **Severity:** MEDIUM
**File:** `apps/api/src/config/env.validation.ts`

Verified gaps, each read directly from the class: `PORT` is `@IsInt()` with no range; `DATABASE_URL` is `@IsString()` only; `JWT_EXPIRES_IN` is `@IsString()` with no duration format check; `REFRESH_TOKEN_TTL_DAYS` is `@IsString()` only; `HOST` is absent; production CORS is not required. Separately, `AuthService.refreshTtlMs()` silently substitutes 30 days when the configured value is not a finite positive number.

The positive side is real and should be preserved: `JWT_SECRET` is mandatory with `@MinLength(32)`, and a `WEAK_SECRETS` list blocks obvious placeholders.

**Remediation:** validate `PORT` 1–65535; validate `DATABASE_URL` as a PostgreSQL URL; validate `JWT_EXPIRES_IN` against a duration pattern; validate `REFRESH_TOKEN_TTL_DAYS` as a bounded positive integer; add `HOST`; require production CORS; fail startup instead of substituting defaults for critical values.

---

## 7. Product feature findings

All ten FEAT findings are CONFIRMED. The following modules exist as empty `@Module({})` declarations with no controller, service, DTO or test: `matching`, `calls`, `reporting`, `moderation`, `admin`, `ai-gateway`, `i18n`.

### FEAT-01 — Frontend security policy blocks geolocation
**Status:** CONFIRMED · **Severity:** HIGH
**File:** `apps/web/next.config.ts`

Verified exactly: `{ key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" }`. Camera and microphone are allowed for self; geolocation is denied outright. This directly contradicts the location-based matching requirement in `PROJECT_MASTER.md` §2.

**Remediation:** change to `geolocation=(self)` at the same time as implementing location handling, not before. Request the permission only at the moment the user opts into location-filtered matching.

### FEAT-02 — Frontend is only a skeleton
**Status:** CONFIRMED · **Severity:** HIGH
**File:** `apps/web/src/app/page.tsx`

Verified: the page renders a heading and the sentence "Skeleton stage — the product UI (auth, matching, calls, reporting) is built in later phases." The entire `apps/web/src` tree consists of `app/layout.tsx`, `app/page.tsx`, `app/sw-register.tsx`, `app/globals.css` and `lib/i18n.ts`. There is no registration, login, profile, lobby, matching, call, report, settings or admin UI.

### FEAT-03 — Internationalization is not implemented
**Status:** CONFIRMED · **Severity:** HIGH
**Files:** `apps/web/src/lib/i18n.ts`, `apps/web/src/app/layout.tsx`, `apps/api/src/modules/i18n/i18n.module.ts`

Verified: `i18n.ts` is 473 bytes containing exactly three things — `RTL_LOCALES = new Set(["fa", "ar", "he", "ur", "ps", "ckb"])`, `DEFAULT_LOCALE = process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? "en"`, and `dirFor(locale)`. Its own comment concedes "Full i18n (message catalogs, auto-detection, manual switcher) is a later stage". `layout.tsx` renders `<html lang={DEFAULT_LOCALE} dir={dirFor(DEFAULT_LOCALE)}>` with no `navigator.language` access. The API `i18n.module.ts` is empty.

**Measured against the project's stated language requirements:**

| Requirement | Status | Evidence |
| --- | --- | --- |
| Automatic device-language detection | **Absent** | No `navigator.language` / `navigator.languages` read anywhere in `apps/web/src` |
| English fallback | **Partial** | `DEFAULT_LOCALE` defaults to `"en"`, but it is a static default, not a fallback chain for missing keys |
| Manual language selection | **Absent** | No switcher, no persistence, no cookie or storage key |
| Extensible locale registry | **Absent** | No supported-locale config, no catalog loader, no registration mechanism |
| Persian `fa` | **Partial** | Present in `RTL_LOCALES`; no catalog, no routing |
| Kyrgyz `ky` | **Absent from code** | Listed in `LOCALIZATION.md` §4; appears nowhere in `apps/web` or `apps/api` |

**Remediation:** implement a locale registry, message catalogs, `navigator.languages` detection with an English fallback chain, a persistent manual override that takes priority over detection, and `dir` derived from the resolved locale. Add `ky` and `fa` catalogs first since they are the named requirements. Tests must cover detection, manual override priority, unsupported-locale fallback and RTL layout.

### FEAT-04 — Location management is not implemented
**Status:** CONFIRMED · **Severity:** HIGH
No location service, no country/region/city entities, no endpoints. Blocked behind FEAT-01.

### FEAT-05 — Matching module is empty
**Status:** CONFIRMED · **Severity:** HIGH
`apps/api/src/modules/matching/matching.module.ts` contains no queue, no Redis provider, no atomic claiming, no presence, no cancellation. `ioredis` is a declared dependency but no Redis client is wired anywhere in the application.

### FEAT-06 — Video calls / LiveKit not implemented
**Status:** CONFIRMED · **Severity:** HIGH
`calls` module empty. `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` exist in both env templates with no consuming code. No LiveKit SDK in either `package.json`.

### FEAT-07 — Reporting module is empty
**Status:** CONFIRMED · **Severity:** HIGH
No report entity, no evidence upload, no duplicate-report handling, no access control. S3 env variables exist with no consuming code.

### FEAT-08 — Moderation module is empty
**Status:** CONFIRMED · **Severity:** HIGH
No AI assessment, human review, confidence handling, punishment application, appeals or audit trail, despite `MODERATION_POLICY.md` specifying all of them.

### FEAT-09 — Admin module is empty
**Status:** CONFIRMED · **Severity:** HIGH
No admin controller exists, yet `role: "admin"` is already minted into every JWT and `RolesGuard` is registered globally. The authorisation surface exists before the functionality does — which is why SEC-05 is raised to HIGH.

### FEAT-10 — AI gateway is empty
**Status:** CONFIRMED · **Severity:** HIGH
`AI_PROVIDER`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` in env templates; no adapters, routing, fallback, timeout, retry, usage limits or cost tracking.

---

## 8. Authentication and user management findings

### AUTH-01 — Google OAuth is not implemented
**Status:** CONFIRMED · **Severity:** HIGH (product gap)
`auth.controller.ts` exposes only register, login, refresh and logout. An `oauth_account` table exists in the migration — with `uq_oauth_account_provider_subject UNIQUE ("provider","provider_subject_id")` and `ck_oauth_account_provider CHECK ("provider" IN ('google'))` — and `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are in the env templates, but there is no authorisation redirect, no callback, no state or nonce handling, no ID-token verification and no account-linking logic. `API_CONTRACTS.md` §3 documents the flow as if it exists.

### AUTH-02 — User profile management is incomplete
**Status:** CONFIRMED · **Severity:** MEDIUM
`users.controller.ts` is 471 bytes and exposes exactly one route: `GET /users/me`. No profile update, username change, avatar upload, settings or preferences.

### AUTH-03 — Account deletion lifecycle is not implemented
**Status:** CONFIRMED · **Severity:** MEDIUM
The schema carries `pending_deletion_at`, `deleted_at`, the `pending_deletion` and `deleted` status values (both present in `ck_user_status`) and a `purge_audit` table with `ck_purge_audit_action CHECK ("action" IN ('delete','purge'))`. `users.service.ts` (2,761 bytes) implements `findById`, `findByUsername`, `getProfile`, `createWithPassword` and `verifyPassword` — nothing else. Deletion request, session revocation on deletion, cancellation, scheduled purge, hard delete and purge-audit insertion are all missing. `getProfile` does check `user.deletedAt` and throws `NotFoundException`, which is the only lifecycle behaviour present.

**Duplicate:** DB-04 is the same finding.

### AUTH-04 — No refresh-token cleanup
**Status:** CONFIRMED · **Severity:** MEDIUM
No scheduled job, no `@nestjs/schedule` dependency, no cleanup query. Expired and revoked refresh-token rows accumulate indefinitely. Cleanup must preserve the reuse-detection window, so revoked tokens cannot simply be deleted on expiry. The migration does provide the indexes a cleanup job would need: `ix_refresh_token_expires` and `ix_refresh_token_revoked`.

---

## 9. API contract findings

### API-01 — Documented contract does not match implemented routes
**Status:** CONFIRMED · **Severity:** MEDIUM
`API_CONTRACTS.md` §5 documents `GET /api/v1/auth/me`; the implementation exposes `GET /api/v1/users/me`. The document also specifies Google OAuth, location, profile update, avatar upload, matching, call, report, admin and translation endpoints, none of which exist. Nothing in the document distinguishes implemented from planned.

**Remediation:** add an explicit status column (Implemented / Partial / Planned / Deprecated) to every endpoint in `API_CONTRACTS.md`. An endpoint may only be marked Implemented when a controller, DTO, service and test exist.

### API-02 — Uniform error envelope is not implemented
**Status:** CONFIRMED · **Severity:** MEDIUM
`API_CONTRACTS.md` §4 defines `{ error: { code, message, details } }`. No `@Catch()` exception filter is registered in `main.ts` or `app.module.ts`. NestJS default responses are returned instead. This also amplifies SEC-07, where an uncaught driver error becomes a bare 500.

### API-03 — `preferredLanguage` is not validated against supported locales
**Status:** CONFIRMED · **Severity:** MEDIUM
`register.dto.ts` validates it as `@IsOptional() @IsString() @MaxLength(35)`. Any 35-character string is accepted and written to `user.preferred_language`. The migration column is `varchar(35) NOT NULL DEFAULT 'en'` with **no CHECK constraint** — verified against the migration source, which defines CHECK constraints for `role`, `status`, `username_pair`, `username_format`, `username_norm_format` and `username_norm_sync`, but none for `preferred_language`.

**Remediation:** validate against the locale registry built for FEAT-03; accept supported locales, fall back to `en` or return a controlled validation error for unsupported ones, and keep the registry extensible.

### API-04 — Health endpoint is liveness only
**Status:** CONFIRMED · **Severity:** LOW
`health.controller.ts` returns a static `{ status: "ok", service: "chat-api", version: "0.1.0" }`. It is `@Public()` and `@SkipThrottle()`. Acceptable as liveness; it must not be treated as readiness once PostgreSQL and Redis are load-bearing.

---

## 10. Database and transaction findings

**Confirmed positives worth preserving** (all read directly from the migration source): PostgreSQL with TypeORM migrations; `synchronize` never enabled in production and `migrationsRun: false`; username normalization enforced in both application and database via `ck_user_username_norm_sync CHECK ("username" IS NULL OR "username_normalized" = lower(btrim("username")))`; partial unique index `uq_user_username_norm ... WHERE "username_normalized" IS NOT NULL`; credentials separated into `user_credential` with `uq_user_credential_user_type`; refresh tokens stored only as SHA-256 in a `varchar(64)` column with `uq_refresh_token_hash`; token families modelled with a composite FK `fk_refresh_token_family FOREIGN KEY ("family_id","user_id") REFERENCES "refresh_token_family" ("id","user_id") ON DELETE CASCADE`; `uq_refresh_token_replaced_by` preventing two tokens claiming the same replacement; `ck_refresh_token_no_self` preventing self-replacement; `purge_audit` intentionally carrying no FK to `user` so it survives deletion; `gen_random_uuid()` used instead of requiring `CREATE EXTENSION`.

### DB-01 — Registration split across two transactions
**Status:** CONFIRMED · **Reclassified:** merge into SEC-07
See SEC-07. The original audit filed this as a lesser "additional concern"; it is the same transactional-boundary defect and should be one work item.

### DB-02 — Migration advisory lock not implemented
**Status:** PARTIALLY CONFIRMED · **Severity:** LOW-MEDIUM
**File:** `apps/api/src/database/data-source.ts`

Verified: the `AppDataSource` configures `type`, `url`, `entities`, `migrations`, `migrationsTableName: "typeorm_migrations"`, `synchronize: false` and `logging`. There is no advisory-lock configuration, which matches the audit's claim. What cannot be verified statically is whether TypeORM's own migration locking is sufficient for the concurrency scenario the design document anticipates. That requires a runtime test with two concurrent migration runners.

### DB-03 / DB-04 / DB-05 — Duplicates
**Status:** DUPLICATE. DB-03 → SEC-04. DB-04 → AUTH-03. DB-05 → TEST-01. The original audit flags these as cross-references itself; they should not be counted as independent findings in any remediation total.

---

## 11. Rate limiting and scalability

### SCALE-01 — Rate limiting is not distributed
**Status:** CONFIRMED · **Severity:** MEDIUM
`ThrottlerModule` is configured in `app.module.ts` at 100 requests per minute globally, with `@Throttle({ default: { limit: 5, ttl: 60_000 } })` on register and login. No storage provider is supplied, so the default in-memory store is used and counters are process-local. With N instances the effective limit becomes roughly N times the intended one.

**Remediation:** supply a Redis-backed throttler storage before horizontal scaling, and define explicitly what happens when Redis is unavailable — fail open or fail closed. For authentication endpoints, failing closed is the safer default.

### SCALE-02 — Proxy IP handling needs deployment verification
**Status:** CONDITIONAL · **Severity:** MEDIUM
`main.ts` does not call `app.set("trust proxy", ...)`. Behind a reverse proxy, the throttler would key on the proxy IP, collapsing all clients into one bucket. Whether this bites depends entirely on the deployment topology, which is undecided.

**Remediation:** configure trust-proxy for known infrastructure hop counts only; never blanket-trust `X-Forwarded-For`.

---

## 12. Testing findings

### TEST-01 — Authentication has almost no lifecycle tests
**Status:** CONFIRMED · **Severity:** HIGH

Verified by reading every spec file in the tree:

| File | Size | What it actually tests |
| --- | --- | --- |
| `auth.service.spec.ts` | 444 B | Only the exported `sha256()` helper: 64-char hex output and determinism |
| `users.service.spec.ts` | 385 B | Only `normalizeUsername` |
| `password.service.spec.ts` | 973 B | Hash/verify round trip, wrong password, salt randomness, malformed hash |
| `env.validation.spec.ts` | — | Four environment-validation cases |
| `health.controller.spec.ts` | — | Static health response |

Not tested anywhere: registration, login, token rotation, reuse detection, family revocation, logout, expired tokens, suspended or deleted users, concurrent requests, transaction rollback. The single most security-critical code path in the repository — `rotate()` — has zero test coverage.

**Duplicate:** DB-05 is the same finding.

### TEST-02 — E2E configuration allows success without tests
**Status:** CONFIRMED · **Severity:** MEDIUM
`apps/api/test/jest-e2e.json` contains `"passWithNoTests": true` and `"testRegex": ".e2e-spec.ts$"`. The `test/` directory contains that config file and nothing else. `npm run test:e2e` therefore exits 0 while proving nothing.

### TEST-03 — No frontend test suite
**Status:** CONFIRMED · **Severity:** MEDIUM
`apps/web/package.json` declares `dev`, `build`, `start`, `lint` and `typecheck`. No test script, no test framework, no test files.

### TEST-04 — No security regression tests
**Status:** CONFIRMED · **Severity:** HIGH
Nothing covers CSRF Origin/Referer validation, JWT role enforcement, account suspension, access-token revocation, refresh/logout concurrency, scrypt parameter validation, duplicate-registration concurrency, or cookie and CORS behaviour. Every one of these corresponds to a confirmed finding above.

### TEST-05 — Coverage thresholds not enforced
**Status:** CONFIRMED · **Severity:** LOW-MEDIUM
`apps/api/jest.config.js` sets `collectCoverageFrom` and `coverageDirectory` but no `coverageThreshold`. Introduce thresholds only after meaningful tests exist; arbitrary high targets at this stage would reward padding.

---

## 13. CI/CD and dependency findings

### CI-01 — No `package-lock.json`
**Status:** CONFIRMED · **Severity:** MEDIUM
No lockfile at the root or in either workspace. The workflow runs `npm install --no-audit --no-fund --fetch-retries=3` and its own comment reads "Enable `cache: npm` once package-lock.json is committed". `CHANGELOG.md` records that the lockfile could not be generated in the Polydev environment. Dependency resolution is therefore not reproducible between CI runs.

### CI-02 — CI does not run on pushes to the audit branch
**Status:** CONFIRMED · **Severity:** MEDIUM
`.github/workflows/ci.yml` triggers on `push: branches: [main]` and `pull_request`. Direct pushes to `fix/audit-issues` trigger nothing. Neither branch is protected.

### CI-03 — No verified CI run for the canonical commit
**Status:** CONFIRMED · **Severity:** MEDIUM · **Evidence updated**

**Correction to the original audit:** it records "two workflow runs". There are **four**, all on `main`, all reported as completed successfully:

| Run | Commit | Branch | Message | Duration |
| --- | --- | --- | --- | --- |
| CI #4 | `66e41a9` | main | Add comprehensive project audit report | 1m 6s |
| CI #3 | `b91a7ae` | main | Create FINAL_COMPREHENSIVE_AUDIT.txt | 1m 2s |
| CI #2 | `b404b45` | main | fix: merge audited auth, database, security and PWA foundation | 1m 7s |
| CI #1 | `662e2b2` | main | Initial project upload | 1m 12s |

Combined with zero pull requests in the repository, **no CI run has ever executed against `b7b9355`**. The conclusion stands and is strengthened by NEW-01: the green runs executed against a tree that does not contain the audited security code.

### CI-04 — Lint is not part of CI, and lint configuration is missing
**Status:** CONFIRMED · **Severity:** MEDIUM
The workflow runs install, typecheck (web), typecheck (api), build web, build api and test api. It never runs lint. `apps/web/package.json` declares `"lint": "next lint"` but has no ESLint devDependency. `apps/api/package.json` declares a lint script over `src/**/*.ts` and `test/**/*.ts`. No `.eslintrc*` or `eslint.config.*` file was found anywhere in the tracked tree. Because CI never invokes lint, this has never failed visibly.

### CI-05 — No dependency vulnerability scanning
**Status:** CONFIRMED · **Severity:** MEDIUM
`npm install --no-audit` explicitly suppresses auditing. No separate audit step, no Dependabot configuration, no `.github/dependabot.yml`. The only contents of `.github/` are `workflows/ci.yml`.

---

## 14. PWA findings

### PWA-01 — Documentation does not match service-worker behaviour
**Status:** CONFIRMED · **Severity:** LOW-MEDIUM
`PWA_ARCHITECTURE.md` §2 describes "runtime cache for translations and API responses (stale-while-revalidate)". The actual `sw.js` pre-caches `/offline.html`, two icons and the manifest; uses network-first for navigations with an offline fallback; cache-first for selected same-origin static assets; and explicitly returns early for cross-origin requests and anything under `/api/`.

**The code is right and the document is wrong.** Not caching call or report data in Cache Storage is a correct privacy decision. Fix the document; do not add API caching to match it.

### PWA-02 — No full offline application shell
**Status:** CONFIRMED · **Severity:** LOW
Navigation failures fall back to `offline.html` rather than a cached shell. Not yet a real problem, because there is no real UI (FEAT-02).

### PWA-03 — Update flow not implemented
**Status:** CONFIRMED · **Severity:** LOW
`sw-register.tsx` registers `/sw.js` in production only and swallows errors. There is no update detection and no user-facing reload prompt, although `sw.js` does call `skipWaiting()` and `clients.claim()`, which means a new worker takes over without warning the user.

---

## 15. Documentation findings

### DOC-01 — `PROJECT_MASTER.md` status is outdated
**Status:** CONFIRMED · **Severity:** MEDIUM
Line 3, verbatim: "This is a **phase-1 planning document**. No application code has been written yet." The canonical branch contains authentication controllers and services, user services, entities, a 7,213-byte migration, security guards, CSRF middleware, a service worker and an offline page.

### DOC-02 — Stale and duplicated task lists
**Status:** CONFIRMED · **Severity:** MEDIUM
`TASKS.md` opens with "## ✅ Completed (Phase 1 — planning only)" and describes the project as planning-stage. Four separate documents now carry overlapping task or roadmap lists: `TASKS.md`, `CHANGELOG.md`, `FINAL_COMPREHENSIVE_AUDIT.txt` §17, and `project-management/REMEDIATION_ROADMAP.md`. There is no stated precedence between them. The precedence order is now defined in `project-management/PROJECT_CONTEXT.md` §4 and must be referenced from those documents.

### DOC-03 — `PROJECT_AUDIT_REPORT.md` contradicts the implementation
**Status:** CONFIRMED (fully verified) · **Severity:** raised to **MEDIUM-HIGH**

Read in full. The document is written in Persian and its executive summary states: *"وضعیت کلی: اسکلت پایه آماده است، اما هیچ قابلیت اصلی (احراز هویت، تطبیق، تماس ویدیویی، گزارش، مودریشن و…) هنوز پیاده‌سازی نشده است."* — "no core capability (authentication, matching, video calls, reporting, moderation, etc.) is yet implemented".

Specific assertions contradicted by the canonical tree:

| Claim in `PROJECT_AUDIT_REPORT.md` | Canonical reality |
| --- | --- |
| "هیچ Entity وجود ندارد" (no entities) | `user`, `user_credential`, `oauth_account`, `refresh_token_family`, `refresh_token` entities exist |
| "هیچ فایل migration وجود ندارد" (no migration file) | `1764700000000-CreateUserSystem.ts`, 7,213 bytes, six tables |
| "Service Worker وجود ندارد" | `apps/web/public/sw.js` exists |
| "هیچ Guard وجود ندارد" | `JwtAuthGuard` and `RolesGuard` are registered globally |
| "هیچ Rate Limiting وجود ندارد" | `ThrottlerModule` at 100/min with 5/min on auth routes |
| Auth module is "فقط JwtModule.registerAsync، بدون کنترلر/سرویس" | `auth.controller.ts` and a 7,388-byte `auth.service.ts` exist |
| "CI روی کامیت a50b3a2 سبز بوده است" | `a50b3a2` appears in none of the four recorded CI runs |

The document also contains text corruption from a bad find-and-replace: "به‌minus Health", "entidad", "مدیریت 스키ما" (Korean characters inside a Persian sentence).

**Severity raised** because this file is positioned as an audit report and a future agent could reasonably treat it as authoritative. It must be explicitly marked superseded. It also violates the English-only documentation requirement (NEW-05).

### DOC-04 — Password-hashing policy differs from the implementation
**Status:** CONFIRMED · **Severity:** MEDIUM
`SECURITY.md` §1, verbatim: "Optional platform password: hashed with **argon2id** (or bcrypt with high cost)". `password.service.ts` uses scrypt and documents the reason — argon2 is a native addon that cannot compile in the Alpine/proot arm64 environment. The engineering decision is sound and well reasoned; the policy document was never updated, and no ADR records the change. `PROJECT_AUDIT_REPORT.md` §10.4 repeats the stale argon2id claim.

### DOC-05 — `DECISIONS.md` statuses are stale
**Status:** CONFIRMED · **Severity:** LOW-MEDIUM
D2 (Next.js + React + TypeScript frontend) and D3 (NestJS modular monolith backend) are both recorded as "Proposed (pending approval)". Both are shipped, building and depended upon by every other decision. D1 is correctly marked "Decided (phase 1)".

Note: `PROJECT_AUDIT_REPORT.md` §4 describes a different numbering, listing D1–D14 plus new D15 (Token Family Strategy) and D16 (Account Deletion Lifecycle), and asserts "D2–D7: Next.js 15, React 19, TypeScript, NestJS, PostgreSQL, Redis, LiveKit/WebRTC". The two documents disagree about what the decision IDs mean. `DECISIONS.md` is authoritative.

### DOC-06 — PWA and security documentation mismatches
**Status:** CONFIRMED · **Severity:** LOW-MEDIUM
Aggregates PWA-01, DOC-04 and ARCH-01. Several documents describe planned capability in the present tense, as though operational.

---

## 16. High-risk architectural design issues

### ARCH-01 — Evidence encryption model is not internally consistent
**Status:** CONFIRMED (documentation inconsistency) · **Severity:** HIGH design risk
**Files:** `ARCHITECTURE.md`, `SECURITY.md`, `MODERATION_POLICY.md`

The design simultaneously asserts that recordings are AES-GCM encrypted client-side, that recording keys never leave the device, that the client decrypts when filing a report, that evidence is uploaded to server-side storage, that moderators can inspect it, and that the server never sees plaintext keys or plaintext evidence. These cannot all hold at once. If the client decrypts before upload, plaintext reaches server infrastructure and the claim in `SECURITY.md` is false. If the client uploads ciphertext only, there must be a defined mechanism for authorised moderator access — key escrow, re-encryption to a moderation public key, or a review-time key release protocol — and none is specified.

**This is the single most important unresolved design question in the project.** It blocks recording, reporting and moderation simultaneously, and it is a decision for the product owner, not an implementation detail.

### ARCH-02 — Recording capability is design-only with unresolved platform limits
**Status:** CONFIRMED · **Severity:** HIGH product risk
`PLATFORM_COMPATIBILITY.md` and `AGENTS.md` correctly record that iOS Safari and iOS PWA cannot reliably record in the background, that OPFS is unsupported in Safari, that IndexedDB storage can be evicted and that MediaRecorder behaviour differs by platform. `AGENTS.md` states plainly: "Never claim iOS background recording is supported." No recording implementation exists. A platform capability adapter and a real-device test matrix are prerequisites, and full iOS support requires the Capacitor wrapper path.

### ARCH-03 — Encrypted backup and restore is design-only
**Status:** CONFIRMED · **Severity:** HIGH product risk
`SECURITY.md` §5.1 describes a per-platform KEK strategy and passphrase derivation. No implementation exists, and the parameters that determine whether the scheme is actually secure — PBKDF2 or Argon2 iteration counts, KDF choice, salt and nonce handling, recovery semantics — are not fixed anywhere.

---

## 17. Operations findings

### OPS-01 — No production monitoring
**Status:** CONFIRMED · **Severity:** MEDIUM
No structured logging, no request correlation IDs, no error tracking, no database, Redis, LiveKit, storage or AI-cost monitoring, no alerting. The API uses NestJS default logging.

### OPS-02 — No operational readiness tooling
**Status:** CONFIRMED · **Severity:** MEDIUM
Related to API-04. No readiness probe, no graceful-degradation behaviour defined for dependency outage. `app.enableShutdownHooks()` is called, which is a correct starting point.

### OPS-03 — No implemented data-retention jobs
**Status:** CONFIRMED · **Severity:** MEDIUM
`DATA_RETENTION.md` specifies retention for local recordings (rolling archive of 10, configurable), evidence, reports and audit records. Nothing is implemented for expired refresh tokens, revoked families, pending account deletion, final purge, evidence expiration, report retention or administrative audit retention. Overlaps AUTH-04 and AUTH-03.

---

## 18. New findings not in the original audit

### NEW-01 — `main` does not contain the audited security code
**Status:** CONFIRMED · **Severity:** HIGH (process and release integrity)

Commit `b404b459` on `main` is titled "fix: merge audited auth, database, security and PWA foundation". The tree it produced does not contain that work. Verified by direct comparison:

| Artifact | `fix/audit-issues` | `main` |
| --- | --- | --- |
| `apps/api/src/common/` (guards, middleware, password service, decorators) | Present | **Does not exist** |
| `apps/api/src/modules/auth/` | controller, service, spec, dto, entities (7,388 B service) | **Only `auth.module.ts` + `entities/`** |
| `apps/api/src/main.ts` | helmet, cookie-parser, `forbidNonWhitelisted: true`, configurable HOST | No helmet, no cookie-parser, `forbidNonWhitelisted` absent, hardcoded `127.0.0.1` |
| Migration `1764700000000-CreateUserSystem.ts` | 7,213 bytes | **4,303 bytes** |
| `apps/web/public/sw.js`, `offline.html` | Present | **Absent** |
| `apps/api/src/config/env.validation.ts` | Present | Absent |
| `tmp/` directory | Removed | **Still present** |
| `FINAL_COMPREHENSIVE_AUDIT.txt` | **Absent** | Present |

**Consequence:** all four green CI runs executed against a tree without the JWT guard, the CSRF middleware, env validation, helmet, rate limiting or the service worker. The green status badge is actively misleading about the state of the audited code.

**Remediation:** decide explicitly whether `main` or `fix/audit-issues` is the release line, then reconcile them in one deliberate operation. **This requires user approval and must not be done by an agent autonomously.**

### NEW-02 — The audit document is not on the branch it audits
**Status:** CONFIRMED · **Severity:** LOW (process)
`FINAL_COMPREHENSIVE_AUDIT.txt` exists only on `main`. The canonical branch root listing does not contain it. Anyone checking out the canonical branch cannot see the audit that describes it. This `project-management/` directory deliberately avoids repeating that mistake: it is created on the canonical branch.

### NEW-03 — Locale code inconsistency: `he` versus `iw`, and missing `ky`
**Status:** CONFIRMED · **Severity:** MEDIUM
`LOCALIZATION.md` §4 lists Hebrew as `iw` (the deprecated legacy code) and marks `fa`, `ar`, `iw` as RTL. `apps/web/src/lib/i18n.ts` uses `he` in `RTL_LOCALES`. The two will never match at runtime: a device reporting `iw` would be treated as LTR, and the documented supported list would never resolve against the code's set. Separately, Kyrgyz `ky` is listed as supported in the document and appears nowhere in code.

**Remediation:** pick one canonical code per language (`he` is the modern ISO 639-1 code; `iw` should be accepted as an alias on input and normalised), and make the supported-locale list a single shared source consumed by both frontend and backend rather than a prose list in a document.

### NEW-04 — Review ZIP still tracked despite `.gitignore` and CHANGELOG claim
**Status:** CONFIRMED · **Severity:** LOW
`.gitignore` contains `*.zip` under the comment "review packages / archives (generated, never committed)". `CHANGELOG.md` states that `tmp/` with zip scripts and review packages "was committed to the repo. Removed." Yet `STAGE_3_1_1_REVIEW_PACKAGE.zip` (18,980 bytes) remains tracked at the repository root on both branches. Ignore rules do not apply to already-tracked files, so this is expected Git behaviour, but the CHANGELOG claim is inaccurate as written.

### NEW-05 — Language policy violation in two documents
**Status:** CONFIRMED · **Severity:** MEDIUM
`docs/database/STAGE_3_1_1_FINAL_DESIGN.md` is written in Persian, and its title is corrupted: "🗄 گزارشclosure نهایی Stage 3.1.1 Database Foundation" — an English word spliced into a Persian heading, indicating a bad find-and-replace. `PROJECT_AUDIT_REPORT.md` is likewise Persian and carries similar corruption ("به‌minus Health", "entidad", "스키ما"). The project's stated requirement is English for all human-readable documentation. The design document is also a source of truth referenced by both the migration header comment and the CSRF middleware comment, so its language directly limits who can verify those claims.

**Remediation:** translate `STAGE_3_1_1_FINAL_DESIGN.md` to English, keeping the SQL verbatim, and fix the corrupted heading. Do not delete the original; archive it alongside.

### NEW-06 — Design document and migration disagree on the `role` column
**Status:** CONFIRMED · **Severity:** corrected MEDIUM → **LOW-MEDIUM**

**This finding was corrected after direct inspection of the migration.** An earlier draft warned that the `role` column might accept arbitrary values. That warning is **withdrawn and was incorrect.**

Verified in `1764700000000-CreateUserSystem.ts`:

```
"role" varchar(16) NOT NULL DEFAULT 'user',
...
CONSTRAINT "ck_user_role" CHECK ("role" IN ('user','admin')),
```

The constraint exists and is correct. No database work is required.

What remains is **documentation drift only**: `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` §1.1 defines the `user` table without a `role` column, while the shipped migration has one and the entire authorisation model depends on it. The design document is nominally the source of truth for the schema and does not describe the schema that shipped.

**Remediation:** update the design document to include `role` with its CHECK constraint. No migration needed. Fold into the NEW-05 translation pass so the document is touched once.

---

## 19. Confirmed positive findings to preserve

These are correct and should not be regressed by any remediation work:

- Refresh tokens are stored only as SHA-256 hashes in a `varchar(64)` column; the raw token never reaches the database.
- Token families, rotation, reuse detection and family-wide revocation are implemented and structurally sound.
- On reuse detection, the family-wide revocation is **committed** before the error is thrown, so an attacker cannot roll it back by forcing an exception.
- The rotation `UPDATE` asserts `affected === 1` and throws on concurrent modification.
- The rotation path takes explicit `pessimistic_write` locks in the documented order.
- `uq_refresh_token_replaced_by` prevents two tokens from claiming the same replacement; `ck_refresh_token_no_self` prevents self-replacement.
- The family FK is composite: `("family_id","user_id") REFERENCES "refresh_token_family" ("id","user_id") ON DELETE CASCADE`.
- `JwtAuthGuard` is registered globally and denies by default; routes must opt out with `@Public()`.
- `ValidationPipe` on the canonical branch uses `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`.
- `TYPEORM_SYNCHRONIZE` is hard-disabled in production and `migrationsRun` is false; schema changes go only through migrations.
- `JWT_SECRET` is mandatory, minimum 32 characters, with a placeholder blocklist that stops startup.
- Rate limiting is applied globally at 100/min and tightened to 5/min on register and login.
- `ck_user_role` and `ck_user_status` constrain both enum-like columns at the database level.
- The CSRF middleware's Origin branch uses exact matching and correctly rejects requests with neither Origin nor Referer.
- The service worker never caches `/api/` or cross-origin requests, so call and report data cannot land in Cache Storage.
- `sw.js` is served with `no-cache, no-store, must-revalidate` so worker updates cannot get stuck.
- The migration uses `gen_random_uuid()` rather than requiring `CREATE EXTENSION`, which keeps it compatible with managed PostgreSQL hosts.
- `purge_audit` carries no foreign key to `user`, so audit records intentionally survive user deletion.
- Security headers are set on both the API (helmet) and the web app (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`).

---

## 20. Recommended priorities

**Decide before coding (user approval required):** domain topology (SEC-08), access-token revocation model (SEC-05/SEC-09), evidence encryption protocol (ARCH-01), and the `main` versus `fix/audit-issues` branch reconciliation (NEW-01).

**Then, in order:**

1. Establish a trustworthy verification baseline: lockfile (CI-01), CI on the canonical branch (CI-02), a real CI run against `b7b9355` (CI-03), lint configuration (CI-04), dependency scanning (CI-05). Without this, no later fix can be proven to work.
2. Security correctness: SEC-01 Referer parsing, SEC-03 scrypt bounds, SEC-07 + DB-01 transactional registration, API-02 exception filter, CFG-02 and CFG-04 environment validation.
3. Security regression tests covering every item in step 2 (TEST-01, TEST-04).
4. Database and lifecycle: SEC-04 composite FK, AUTH-03 deletion lifecycle, AUTH-04 and OPS-03 retention jobs.
5. Frontend foundation: FEAT-03 i18n with `fa` and `ky`, FEAT-02 authentication UI, FEAT-01 and FEAT-04 geolocation.
6. Product: FEAT-05 matching, FEAT-06 LiveKit, FEAT-07 reporting, FEAT-08 moderation, FEAT-09 admin.
7. Privacy and recording, once ARCH-01 is settled: ARCH-02, ARCH-03.
8. AI gateway, monitoring, production readiness: FEAT-10, OPS-01, OPS-02, SCALE-01, SCALE-02.
9. Documentation reconciliation throughout: DOC-01 to DOC-06, NEW-02 to NEW-06.

---

## 21. Next steps

1. Obtain user decisions on the four blocking questions in §20.
2. Run the real verification suite on `b7b9355` with a shell and a live PostgreSQL 16: `npm install`, `npm run typecheck`, `npm run build`, `npm run test:api`, and migration up/revert/up. Record the actual output verbatim. Until that happens, the canonical baseline has never been proven to build.
3. Mark `PROJECT_AUDIT_REPORT.md` as superseded with a dated header note rather than deleting it (DOC-03).
4. Execute `project-management/REMEDIATION_ROADMAP.md` Phase 0.

**Verification gaps closed since the first pass:** SEC-01 (Referer `startsWith` confirmed verbatim), NEW-06 (`ck_user_role` confirmed present, finding downgraded), DOC-03 (confirmed with direct quotations, severity raised). No open static-inspection gaps remain. All remaining unknowns require runtime execution and are listed in §2.2.
