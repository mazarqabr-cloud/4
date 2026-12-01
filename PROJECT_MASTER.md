# PROJECT MASTER — Random Video Chat Platform

> Single source of truth for product vision, scope, requirements, and core decisions.
> This is a **phase-1 planning document**. No application code has been written yet.

---

## 1. Product Vision

A modern, secure, multiplatform **random one-to-one video chat** platform (conceptually similar to MiniChat).

The initial experience must be simple, attractive, fast, and easy to use. The product is designed as a real, production-quality product — not a disposable prototype.

**Primary product:** a single responsive web application (PWA-capable) backed by one shared codebase and one shared backend.

**Future delivery paths** (reuse the same web app + backend, no rewrite of the core):
- PWA installation (Android, iOS)
- Capacitor native wrapper (Android, iOS)
- Tauri / Electron desktop wrapper (Windows, macOS)

---

## 2. Scope

### In scope (initial product)
- User accounts (Google OAuth + username + password + profile)
- Multilingual UI with automatic language detection (Persian/Arabic/Hebrew RTL included)
- Location-based matching (country → state/province → city cascading filters)
- Random one-to-one video chat (WebRTC)
- Automatic local encrypted recording of conversations (rolling archive of 10)
- User reporting with automatic encrypted evidence retrieval
- AI-assisted moderation (provider-independent)
- Admin panel with AI administrative assistant
- Modular monolith backend with versioned APIs

### Out of scope for MVP (future)
- Gender filtering (planned paid feature)
- Subscriptions / payments
- Notifications (push)
- Native mobile/desktop apps built from scratch
- Microservices split

---

## 3. Functional Requirements (summary)

| Area | Requirement |
|------|-------------|
| Auth | Google sign-in; username; password (hashed, never plaintext); profile picture; settings; session management; sign-out |
| i18n | Auto-detect device locale; manual override persists and takes priority; English fallback; RTL for fa/ar/he; locale-aware dates/numbers |
| Location | Ask permission once after sign-in; derive country/region/city; no continuous tracking; manual update; graceful handling of revoked permission |
| Matching | Random 1:1; mandatory country filter; cascading state/city; filters apply to *next* match only (never interrupt active call); race/duplicate/stale protection |
| Video | WebRTC 1:1; camera/mic permission mgmt; camera on/off; mic mute; camera switch; call end; reconnection; secure signaling |
| Recording | Automatic local encrypted recording per participant (each records their own side: local + remote streams); AES-GCM encryption with on-device wrapped keys; private storage; configurable rolling archive (default 10); evidence protection for active reports; failed/incomplete/quota handling; platform capability adapter |
| Backup/Recovery | User-controlled **encrypted backup** of the archive + wrapped keys; restore on a new device with the recovery passphrase; integrity verified before success; server never receives keys; losing passphrase + backup = recordings unrecoverable (stated to user) |
| Reporting | Select from last 10 conversations; violation category; optional text; auto-retrieved encrypted evidence; metadata; anti-abuse |
| Moderation | AI initial assessment + confidence; human review for sensitive/uncertain; configurable punishment ladder; appeals; audit trail |
| Admin | User mgmt; report review; evidence inspection; AI assessment review; suspensions/bans; violation categories; settings; feature flags; AI assistant with authorization + audit |
| AI | Provider-independent gateway; multiple providers/models; fallback; usage/cost controls; not required for core auth/match/video |
| Backend | NestJS modular monolith; PostgreSQL; Redis; LiveKit/WebRTC; S3-compatible storage |
| Frontend | Next.js + React + TypeScript; responsive; PWA |

---

## 4. User Flows

### Onboarding
1. Open app → auto-detect language (fallback en) → landing page
2. Sign in with Google → create username (+ optional password) → profile setup
3. Location permission prompt → derive country/region/city (or manual selection)
4. Enter lobby

### Matchmaking
1. User sets filters (country mandatory; state/city optional, cascading)
2. User clicks "Start" → enters matchmaking queue
3. Backend matches via Redis queue → signals both peers → WebRTC call connects
4. Call runs; local recording starts automatically on each device
5. Either participant ends call → both return to lobby

### Reporting
1. User opens report UI → sees last 10 conversations
2. Selects the conversation → violation category → optional text
3. System auto-attaches the matching encrypted local recording as evidence
4. Report submitted → AI assessment → human review if needed → action

### Backup & Restore
1. User opens Settings → "Create encrypted backup" → sets a recovery passphrase → app exports an encrypted blob (wrapped keys + recordings) to a chosen location; integrity is verified before success is shown
2. On a new device: "Restore from backup" → import blob → enter passphrase → integrity check → archive reconstructed
3. UI clearly warns: losing both the passphrase and the backup means recordings cannot be recovered

---

## 5. Platform Requirements

- Responsive web app on: Android phones/tablets, iPhones/iPads, Windows, macOS, modern browsers
- PWA install where supported (especially Android + iOS)
- Platform-specific adapters for: camera, microphone, private encrypted storage, notifications, location, and other device features
- Do **not** assume identical capabilities across devices (esp. iOS Safari/PWA)

---

## 6. Core Decisions (summary — see DECISIONS.md for detail)

1. **Web-first, single codebase** — React/Next.js frontend + NestJS backend, shared across platforms.
2. **Modular monolith** backend initially — not microservices.
3. **PostgreSQL** as primary database.
4. **Redis** for presence, matchmaking queues, temporary state.
5. **WebRTC + LiveKit** for real-time media.
6. **S3-compatible object storage** (R2/B2) for report evidence.
7. **Provider-independent AI gateway** — replaceable, not required for core.
8. **Local encrypted recording via platform capability adapter** — critical web limitation investigated (see PLATFORM_COMPATIBILITY.md).
9. **Free-first development** — free tiers, with documented quotas and upgrade paths.
10. **Encryption key management** — per-recording/session AES-GCM keys, on-device wrapped storage, never leave the device, survive restarts (see SECURITY.md §5.1).
11. **Capability verification** — no browser capability is declared supported until the device/browser test matrix passes on a real device (see PLATFORM_COMPATIBILITY.md §4a).
12. **Encrypted backup & restore** — user-controlled, passphrase-protected export/import of the archive + wrapped keys; integrity-checked; server never sees keys; recovery not guaranteed without both (see SECURITY.md §5.2, ARCHITECTURE.md §6.7).

---

## 7. Key Risks (summary — see ARCHITECTURE.md / PLATFORM_COMPATIBILITY.md)

- **iOS Safari / PWA**: background recording is unreliable (tab suspension); OPFS not supported in Safari → recording/storage need a capability adapter + native wrapper path.
- **Browser storage quotas & eviction** for large video blobs.
- **TURN/bandwidth costs** for real video traffic.
- **AI cost/quality** variability; must stay replaceable.
- **Abuse/trust** — mandatory country filter + reporting integrity.

---

## 8. Documentation Map

| Doc | Purpose |
|-----|---------|
| ARCHITECTURE.md | System architecture, modules, data flow, scaling |
| DECISIONS.md | Decisions + alternatives considered + pending approvals |
| DEVELOPMENT_RULES.md | Coding standards, testing, git, security rules |
| TASKS.md | Completed / current / pending work |
| CHANGELOG.md | Chronological change history |
| API_CONTRACTS.md | Versioned API contracts |
| LOCALIZATION.md | i18n architecture + language list |
| SECURITY.md | Security design |
| DATA_RETENTION.md | Retention policies |
| MODERATION_POLICY.md | Violation categories + punishment ladder |
| DEPLOYMENT.md | Hosting, free tiers, upgrade paths |
| TESTING.md | Testing strategy |
| PLATFORM_COMPATIBILITY.md | Browser/PWA/native capability matrix |
| PWA_ARCHITECTURE.md | PWA design |

---

## 9. Status

- **Phase 1 (current):** environment inspection, feasibility, architecture, documentation. **No implementation yet.**
- Awaiting user approval of architecture + roadmap before implementation.
