# API_CONTRACTS

> API structure, endpoints, request/response formats, authentication, error conventions, and versioning.

---

## 1. Versioning
- REST base path: `/api/v1/...`
- WebSocket namespace: `/ws/v1/...`
- Breaking changes → new major version (`v2`), old version kept for a deprecation window.

## 2. Transport & format
- REST: JSON over HTTPS. `Content-Type: application/json`.
- WebSocket: JSON messages (signaling, presence, call events).
- Auth: `Authorization: Bearer <access_token>`.

## 3. Authentication
- Access token: short-lived JWT.
- Refresh token: rotating, stored server-side (hashed), invalidated on use/revoke.
- Google OAuth flow: `GET /api/v1/auth/google` (redirect) → callback → issues tokens.

## 4. Conventions
- Success: HTTP 2xx + JSON body.
- Errors: proper HTTP status + uniform error envelope:
```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Human-readable (localized) message",
    "details": {}
  }
}
```
- Pagination: `?page=1&limit=20` → `{ data: [], meta: { page, limit, total } }`.
- Idempotency: `Idempotency-Key` header for report submission and other non-idempotent writes.

## 5. Core endpoint groups (initial sketch — refined during implementation)

### Auth
- `POST /api/v1/auth/register` — username + password + Google id_token (optional).
- `POST /api/v1/auth/login` — password login.
- `POST /api/v1/auth/refresh` — rotate refresh token.
- `POST /api/v1/auth/logout` — revoke session.
- `GET /api/v1/auth/me` — current user.

### Users / Profiles
- `GET /api/v1/users/:id` — public profile.
- `PATCH /api/v1/users/me` — update profile (username, avatar, settings).
- `POST /api/v1/users/me/avatar` — upload avatar.

### Localization
- `GET /api/v1/i18n/translations?locale=fa` — translation bundle.
- `GET /api/v1/i18n/locales` — supported locales.

### Location
- `GET /api/v1/location/me` — current resolved location.
- `PUT /api/v1/location/me` — manual country/region/city selection.
- `POST /api/v1/location/me/refresh` — request a manual GPS update.

### Matchmaking
- `POST /api/v1/matchmaking/queue` — join queue with filters.
- `DELETE /api/v1/matchmaking/queue` — leave queue.
- `GET /api/v1/matchmaking/status` — queue/call status.

### Signaling (WebSocket `/ws/v1/`)
- `call.invite` / `call.accept` / `call.decline` / `call.end`
- `call.signal` — WebRTC signaling relay (or via LiveKit directly)
- `presence.heartbeat` — keepalive

### Media / LiveKit
- `POST /api/v1/media/room` — create room, return LiveKit token + URL.
- `POST /api/v1/media/token` — refresh participant token.

### Recording (client-side; minimal server surface)
- `GET /api/v1/recordings/conversations` — list last 10 conversation metadata (for report UI).

### Reporting
- `GET /api/v1/reports/categories` — active violation categories.
- `POST /api/v1/reports` — create report (conversation id, category, text; evidence uploaded via signed URL).
- `GET /api/v1/evidence/upload-url` — signed upload URL for evidence.

### Moderation (admin)
- `GET /api/v1/admin/reports` — list reports.
- `GET /api/v1/admin/reports/:id` — report + AI assessment + evidence reference.
- `POST /api/v1/admin/reports/:id/action` — approve/reject/modify recommendation, apply punishment.
- `GET /api/v1/admin/users` / `PATCH /api/v1/admin/users/:id` — user management.
- `GET/PATCH /api/v1/admin/settings` — app settings, feature flags, punishment rules, categories.

## 6. Error codes (initial set)
`UNAUTHORIZED`, `FORBIDDEN`, `VALIDATION_FAILED`, `RESOURCE_NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `INTERNAL`, `SERVICE_UNAVAILABLE`.

## 7. Security notes
- All endpoints rate-limited; auth endpoints stricter.
- Admin endpoints require `admin` role + audit logging.
- Evidence uploads use short-lived signed URLs; never public.
