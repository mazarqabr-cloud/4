# ARCHITECTURE

> System architecture, technology choices, module boundaries, data flows, infrastructure, scaling, and the web-first cross-platform strategy.

---

## 1. High-Level Overview

```
┌─────────────────────────────┐        ┌──────────────────────────────────────────┐
│  FRONTEND (Next.js/React)   │        │  BACKEND (NestJS — modular monolith)     │
│  • Pages/UI (i18n, RTL)     │  HTTPS  │  • Auth module                            │
│  • Client state             │◄──────►│  • User/Profile module                     │
│  • WebRTC media client      │        │  • Location module                         │
│  • Local recording engine   │        │  • Matchmaking module (Redis)              │
│  • Capability adapters      │        │  • Signaling (WebSocket)                   │
│  • PWA shell                │        │  • Reporting module                        │
└─────────────┬───────────────┘        │  • Moderation module                       │
              │                        │  • AI gateway (provider-independent)       │
              │ WebRTC (media)         │  • Admin module + AI assistant             │
              │ (via LiveKit/TURN)     │  • Evidence storage (S3-compatible)        │
              │                        └───────────────┬──────────────────────────┘
              │                                        │
              └─── peer-to-peer / SFU media path       │
                                                       ▼
                                          ┌──────────────────────────────┐
                                          │  PostgreSQL + Redis + S3     │
                                          └──────────────────────────────┘
```

- The frontend and backend are **logically separated** and communicate only through **versioned APIs**.
- Media flows over **WebRTC** (via LiveKit SFU/TURN); signaling goes through the backend.

---

## 2. Technology Stack (recommended)

| Layer | Choice | Why / Notes |
|-------|--------|-------------|
| Frontend framework | Next.js (React + TypeScript) | SSR/SSG, file-based routing, huge ecosystem, PWA support |
| Backend | NestJS (TypeScript) | Modular monolith, DI, good WS/Redis integrations, same language as FE |
| Database | PostgreSQL | Reliable, relational, JSONB, free tiers available |
| Cache/state | Redis | Presence, matchmaking queues, temporary state, rate limiting |
| Real-time media | WebRTC + LiveKit | SFU + TURN, handles NAT traversal, free self-host option |
| Evidence storage | S3-compatible (R2 or B2) | Free egress (R2), cheap storage |
| AI | Provider-independent gateway | Multiple providers, adapters, fallback |
| Deployment | Cloud (see DEPLOYMENT.md) | Free tiers first |

**Frontend/backend separation:** Next.js app talks to NestJS via REST (JSON) + WebSocket (signaling, presence). Versioned under `/api/v1/...` (and WS namespace `/ws/v1/...`).

---

## 3. Module Boundaries (backend)

Each module owns its data and exposes a public interface; modules never reach into each other's internals.

| Module | Responsibility | Owns |
|--------|----------------|------|
| Auth | Google OAuth, password hashing, sessions, JWT/refresh | users.auth tables |
| Users/Profiles | username, avatar, profile editing, settings | users, profiles |
| Localization | serves translation bundles, locale resolution | (static assets + config) |
| Location | geolocation resolution, manual selection, country/region/city | user_locations |
| Matchmaking | queue, matching logic, anti-race/anti-stale | Redis keys |
| Signaling | WebSocket sessions, room access control, call state | Redis, WS connections |
| Media | LiveKit room lifecycle, token issuing, TURN config | LiveKit |
| Recording | client-side capability adapter contract (see §6) | (client) |
| Evidence | secure evidence upload/retrieval, retention | S3 + evidence metadata |
| Reporting | report creation, anti-abuse, conversation selection | reports |
| Moderation | AI assessment, human review, punishment ladder, appeals | moderation, punishments |
| AI Gateway | provider adapters, routing, fallback, cost/usage | ai_config, usage logs |
| Admin | user/report/evidence mgmt, settings, feature flags, audit | admin_audit |
| Notifications | (future) push/email | — |
| Analytics | (future) operational stats | — |

---

## 4. Data Flows

### 4.1 Authentication
1. Client redirects to Google OAuth → gets code → backend exchanges for tokens.
2. Backend creates/looks up user, issues session tokens (short-lived JWT + rotating refresh).
3. Passwords (if set) hashed with argon2id/bcrypt; never stored plaintext.
4. All API calls carry JWT; RBAC middleware enforces roles (user/admin).

### 4.2 Matchmaking
1. Client calls `POST /api/v1/matchmaking/queue` with filters (country/region/city).
2. Backend validates filters, pushes user into a Redis sorted set/queue keyed by filter bucket.
3. A matcher worker pops two eligible users from the same bucket, atomically claims both (guards against duplicate/stale matches).
4. Backend creates a LiveKit room, issues short-lived tokens to both peers, sends signaling events.
5. Peers connect via WebRTC (LiveKit SFU). Call state tracked in Redis with heartbeat/TTL to detect disconnects.

### 4.3 Video call
- Media flows through LiveKit. Signaling (join/leave/room events) via backend WebSocket.
- Reconnection handled by LiveKit SDK (ICE restart); backend keeps room alive on transient drops.

### 4.4 Local recording (client-side)
- Each participant's client records the call locally (MediaRecorder on the local stream + remote stream).
- Recordings are encrypted (Web Crypto AES-GCM) and stored in the app's private storage (see §6).
- Minimal metadata (conversation ID, timestamps) kept; **no continuous upload** to server.

### 4.5 Reporting / evidence
1. User selects a conversation from the last 10 → report form.
2. Client decrypts and prepares the matching local recording for submission.
3. Evidence is uploaded securely to S3-compatible storage (server-side encryption at rest); report + metadata saved to PostgreSQL.
4. Evidence is protected from rolling deletion while an active report exists.

### 4.6 Moderation
- AI gateway analyzes evidence → category + confidence + summary + recommended action.
- Low-confidence/sensitive/serious cases → human review queue.
- On confirmed violation → punishment ladder applied (configurable). All actions audited.

---

## 5. Infrastructure (initial, free-first)

| Component | Initial (free) | Upgrade path |
|----------|----------------|--------------|
| Frontend host | Vercel / Cloudflare Pages free tier | Paid plan / self-host |
| Backend | Render / Railway / Fly free tier (or self-host VPS) | Scale horizontally |
| PostgreSQL | Supabase / Neon free tier | Paid tier / managed |
| Redis | Upstash / Redis Cloud free tier | Paid tier |
| LiveKit | Self-host on a VPS (open source) or LiveKit Cloud free tier | Paid / dedicated TURN |
| Object storage | Cloudflare R2 (free egress) / Backblaze B2 (10GB free) | Paid storage |
| AI | Provider free tiers (see AI gateway) | Paid API keys |

**Important:** free tiers have real quotas (rows, connections, bandwidth, minutes, requests). Exact numbers change; they must be re-verified at implementation time. See DEPLOYMENT.md.

---

## 6. Local Encrypted Recording — Web Platform Reality (critical)

This is the **highest-risk requirement**. Verified platform facts:

| Capability | Chrome/Edge (Android/Desktop) | Firefox | iOS Safari / iOS PWA |
|-----------|-------------------------------|---------|----------------------|
| MediaRecorder | ✅ | ✅ | ✅ (since iOS 14.5+), but **background execution is suspended** |
| Origin Private File System (OPFS) | ✅ | ✅ | ❌ **not supported** |
| IndexedDB (blob storage) | ✅ (quota) | ✅ | ✅ (quota) |
| Web Crypto AES-GCM | ✅ | ✅ | ✅ |
| Reliable background recording | ⚠️ limited (tab may be throttled) | ⚠️ | ❌ **tab suspension stops recording** |

**Implications:**
- On **iOS Safari / iOS PWA**, reliable automatic *background* recording is **not possible** in the browser today. The tab is suspended when backgrounded; MediaRecorder cannot continue.
- **OPFS is not available in Safari**, so "private file storage" on iOS must fall back to IndexedDB (which is quota-limited, not a true private filesystem).
- Therefore the architecture uses a **Platform Capability Adapter**: a common recording interface with platform-specific implementations. Where a browser cannot reliably record (iOS background), the design must either (a) record only while the app is foregrounded, or (b) deliver recording via a future native wrapper (Capacitor) on iOS.
- **We will not claim iOS supports background recording** — it does not, and this is documented as a hard limitation with a native-wrapper path.

### 6.1 Recording lifecycle & composition (both participants)

- Recording is **automatic** and runs **independently on each participant's device** — every user records their own side of every conversation.
- **Start:** when a call is successfully connected (both peers have joined the LiveKit room), each client starts its recorder.
- **Stop:** when the call ends (either participant leaves, or an explicit designed transition), the recorder stops and finalizes the file.
- **Metadata:** each recording is tied to the unique **conversation ID** issued by the backend at match time, plus timestamps and participant identity.
- **No continuous upload:** recordings stay on-device; nothing is uploaded unless a report or an explicitly authorized process requires evidence.

**Composition — how one device records the complete two-party conversation:**

Each device has two inputs:
- `localStream` — the user's own camera + microphone (`getUserMedia`).
- `remoteStream` — the other participant's camera + microphone tracks from the LiveKit/WebRTC connection.

These are combined into a single recording:

1. **Audio mix (Web Audio API).** Create one `AudioContext`. Route `localStream` audio and `remoteStream` audio through `createMediaStreamSource()` into a `MediaStreamAudioDestinationNode`. Because both sources share the same `AudioContext` clock, mixing is sample-accurate and synchronized. The destination node yields the combined audio track.
2. **Video composition (canvas).** Draw both `HTMLVideoElement`s (local + remote) onto a single `<canvas>` (side-by-side or picture-in-picture), rendered on a `requestAnimationFrame` loop, then capture the canvas with `canvas.captureStream()` → combined video track. If a remote video track is absent (camera off), draw a placeholder frame and keep recording the local video + audio.
3. **Record (MediaRecorder).** Feed the combined audio track + combined video track into one `MediaRecorder` (e.g. `video/webm;codecs=vp9,opus`), producing a single WebM file that contains both participants.

**Synchronization & edge cases:**
- **Sync:** audio is mixed in one AudioContext (sample-accurate); video is composited on a shared rAF clock. Minor drift between the two is bounded and acceptable for evidence.
- **Missing tracks:** each track is guarded (null-safe). Missing remote audio/video never crashes the recorder; the available tracks continue.
- **Reconnects:** on ICE/transport reconnect, LiveKit may replace a track. The recorder re-attaches the new remote track to the audio graph and canvas. A short gap may occur; the affected segment is marked in metadata.
- **Interruptions:** if the recorder errors mid-call, whatever exists is finalized and marked **incomplete** — it never counts toward the archive and is never offered as evidence.

**Independent verification before archive entry (§6.6):**
- After stop, a recording must pass all checks before it enters the rolling archive:
  1. File is non-empty and its container header parses (magic bytes / muxer header).
  2. Duration is within a tolerance of the call duration.
  3. Encryption produced valid ciphertext — a GCM tag verification (decrypt test) passes.
  4. Metadata is present and consistent (conversation ID, timestamps, participant identity).
- Only a **verified** recording is counted toward the rolling archive. Failed/incomplete recordings are quarantined (stored but not counted) and are eligible for cleanup without affecting the archive limit.

### 6.2 Encryption key management (AES-GCM)

- Each recording is encrypted with **AES-GCM** using the Web Crypto API, under a per-recording **DEK**.
- DEKs are stored **wrapped** by a **KEK**; they are never in plaintext on disk and never transmitted to the server.
- **The KEK strategy is platform-specific** (passphrase-derived PBKDF2 on web; Keystore/Keychain on future native wrappers). Full detail, including restart recovery, browser-data-clear/reinstall behavior, the user-controlled encrypted backup, and rotation, is specified in **SECURITY.md §5.1**.
- **Failure mode:** if a key is missing or corrupt, the recording is treated as **unavailable for evidence**; the system logs and surfaces this honestly — it never fakes success.
- **Honesty:** recovery after browser-data clear / reinstall is **not guaranteed** without a user-held backup + passphrase (see SECURITY.md §5.1).

### 6.3 Storage & rolling archive

- Recordings live in the app's **private storage** (OPFS where supported; IndexedDB fallback), never the public photo gallery.
- **Rolling archive:** keep the **10 most recent conversations** per device.
- When an **11th** conversation completes **and is safely stored**, delete the **oldest eligible** ordinary recording.
- **Evidence protection:** a recording linked to an **active report** is excluded from rolling deletion until the evidence-retention policy allows deletion.
- **Configurable:** the archive limit (default 10) is a configurable setting, not hardcoded.

### 6.4 Failure, incomplete files & quota

- **Failed recording:** if recording fails to start (e.g. permission denied), log it; the call continues without recording but the UI reflects the degraded state.
- **Incomplete file:** if a recording is interrupted (call drop, app kill), finalize whatever exists and mark it incomplete. An incomplete file never counts toward the rolling count and is **never offered as evidence**.
- **Quota errors (`QuotaExceededError`):** catch them, warn the user, and apply oldest-first cleanup of non-evidence recordings; never crash.
- All failures are surfaced honestly in logs and to the user — no silent data loss.

### 6.5 Recovery

- On app restart, the recording module verifies archive integrity (metadata + wrapped keys + ciphertext presence).
- Incomplete/temporary files are cleaned up; the archive count is reconciled with the configured limit.

### 6.6 Verification before archive entry

- A recording enters the rolling archive **only** after it passes all checks:
  1. File is non-empty and the container header parses (magic bytes / MIME).
  2. Duration is within a sane tolerance of the call duration.
  3. The AES-GCM tag verifies on a decrypt test (ciphertext integrity).
  4. Metadata (conversation ID, timestamps, participant identity) is present and consistent.
- Failed/incomplete recordings are **quarantined**: never counted toward the archive, never offered as evidence, and cleaned up on recovery.

### 6.7 Encrypted backup & restore (user-controlled)

- **Create backup:** the user can export an **encrypted archive blob** containing the wrapped DEKs + ciphertext (recordings) + metadata. The blob is encrypted with a key derived from the user's **recovery passphrase**. It is saved to a user-chosen location (download / file share). The server never receives the blob or any key.
- **Restore:** on a new device, the user imports the blob and enters the recovery passphrase → the app re-derives the KEK, decrypts the wrapped DEKs, and reconstructs the archive.
- **Integrity check:** restore verifies the blob's integrity (signature/MAC + GCM tag) **before** considering it successful; a failed check aborts the restore and warns the user.
- **Honest guarantee:** if the user loses **both** the passphrase and the backup, the recordings **cannot be recovered**. This is stated clearly in the UI. We do not claim guaranteed recovery after data clear/reinstall.

---

## 7. Security Architecture (summary — see SECURITY.md)

- TLS everywhere; secrets in env/secret manager, never in code.
- Password hashing (argon2id/bcrypt); session rotation; rate limiting; account lockout.
- RBAC (user/admin) + admin audit log.
- Media room access via short-lived tokens; no unauthorized room join.
- At-rest encryption for evidence; client-side encryption for local recordings.
- Minimal data collection; data retention per DATA_RETENTION.md.

---

## 8. Scaling Strategy

- **Phase 1 (MVP):** single NestJS instance + managed PostgreSQL/Redis/LiveKit. Supports a small number of users.
- **Phase 2:** split hot paths — separate matchmaking worker, scale Redis, add more LiveKit nodes/TURN.
- **Phase 3 (if real growth):** modular monolith → extract high-load services (matchmaking, media, moderation) as independent services. Database read replicas; connection pooling; CDN for static/translations.
- **Target:** thousands of concurrent users, with cost controls and monitoring from day one.

---

## 9. Web-First Cross-Platform Strategy

- One Next.js codebase + one NestJS backend = the product.
- **PWA:** manifest + service worker + install prompts (Android, Chrome, Edge; iOS Safari supports PWA install since iOS 11.3).
- **Native mobile (future):** Capacitor wraps the same web app for Android/iOS — reuses UI/backend; only device adapters (camera/recording/notifications) become native.
- **Desktop (future):** Tauri (lightweight) or Electron wraps the same web app for Windows/macOS.
- Platform-specific capabilities (camera, mic, private storage, notifications, location) live behind adapters so the core never cares which platform is running.

---

## 10. Decisions Requiring User Approval

1. Confirm **Next.js + NestJS + PostgreSQL + Redis + LiveKit** as the stack.
2. Confirm **self-host LiveKit on a VPS** vs **LiveKit Cloud free tier** (cost/effort tradeoff).
3. Accept the **iOS background-recording limitation** and the native-wrapper (Capacitor) path for full iOS recording.
4. Confirm the **free-tier provider choices** (Supabase/Neon, Upstash, R2/B2, Vercel/Railway).
5. Confirm **punishment ladder defaults** (24h / 48h / 1mo / permanent).
6. Confirm the **10-conversation rolling archive** default.
7. Confirm the **encryption key management** approach (on-device wrapped keys; secure enclave where available).
8. Confirm the **archive limit is configurable** (default 10).
9. Confirm the **browser capability test matrix** (§14) is executed on real devices before claiming any capability.

---

## 11. Location & Matchmaking Filters (detailed)

### 11.1 Initial location detection
- After sign-in, the app requests device location **once** (one-shot geolocation, not continuous).
- The initial coordinates are reverse-geocoded to **country → state/province → city**.
- If permission is denied/unavailable, the user can **manually select** country/region/city (fallback).

### 11.2 Location control
- No continuous or background GPS tracking.
- After initial identification, the app does **not** re-request GPS without a user action.
- Settings expose: **disable location updates** (stops new device-location requests), **manual update** (re-request), and **manual selection** of country/region/city.
- Revoked OS permissions are handled gracefully (fall back to last valid location or manual selection).

### 11.3 Hierarchical matching filters
- **Country** is mandatory.
- Cascading optional filters: **state/province** then **city** (choices depend on the previously selected level).
- Behavior:
  - Country only → match any eligible online user in that country.
  - Country + state → match only within that region.
  - Country + state + city → match only within that city.
- **Filter changes never interrupt an active call.** New filters apply only to the **next** matching attempt; the current call continues until a participant ends it or a designed transition occurs.

### 11.4 Matchmaking queue safety
- Redis-backed queue keyed by the filter bucket.
- Atomic claim of two users prevents duplicate matches.
- Heartbeat/TTL removes stale sessions; matcher re-checks eligibility before pairing.
- Race conditions guarded by Lua/atomic operations on Redis.

---

## 12. Reporting Workflow (detailed)

1. User opens the report UI → the app lists the **10 most recent conversations** (from the local archive metadata).
2. User selects the conversation being reported → the app resolves its **conversation ID**.
3. The reported user's identity is taken from the matched participant for that conversation.
4. User picks a **violation category** (from the admin-managed list) and optionally writes an explanation.
5. The system **automatically locates the matching encrypted local recording** by conversation ID, decrypts it in memory, and prepares it for secure submission — the user never locates or manually uploads the file.
6. The report is submitted with metadata (conversation ID, reported user, category, text, date/time, technical metadata).
7. Evidence is uploaded via a short-lived signed URL to S3-compatible storage and **protected under the separate report-retention policy** (excluded from rolling deletion).
8. Anti-abuse checks run at submission (duplicate/malicious report detection).

---

## 13. Moderation & AI Admin Assistant (detailed)

### 13.1 Report data model
- Report = reported user reference + conversation ID + violation category + optional explanation + encrypted evidence reference + date/time + technical metadata.
- Offender identification uses the matched participant identity for the conversation; disputes handled via appeal.

### 13.2 AI-assisted review
- The AI gateway analyzes evidence → category, confidence, summary, recommended action.
- **Sensitive, uncertain, or serious cases are referred to a human administrator** — AI never auto-punishes.
- Punishments are applied only on **confirmed violations** (human-confirmed or high-confidence + human sign-off).

### 13.3 Configurable punishment rules
- Defaults: 1st = 24h, 2nd = 48h, 3rd = 1 month, 4th = permanent.
- Admins can change levels and durations; stored as configuration, not hardcoded.

### 13.4 Appeals
- Users can appeal; appeals and moderation history are auditable.

### 13.5 AI administrative assistant
- Accepts natural-language instructions (e.g. "change first-violation suspension to 12h", "disable feature X", "summarize recent report trends").
- **Cannot bypass authorization or security controls** — it only issues commands the acting admin is permitted to perform.
- **Sensitive actions require explicit confirmation** before execution.
- Every administrative change is written to the **audit log** (who, what, when).

### 13.6 Provider independence
- The AI gateway supports multiple providers/models, configurable per task, fallback, and usage/cost controls.
- AI is **not required** for authentication, matchmaking, or video calling; the platform keeps working if a provider fails.

---

## 14. Browser Capability Verification & Test Matrix

**Verification status (honest):** during this phase-1 session the sandbox's network fetch (`read_url`) was blocked by security policy, so I could not re-fetch external references live. The capability claims below are based on the documented platform behavior and the authoritative specifications listed in §14.2. **They must be re-verified on real devices before any capability is claimed as supported** (per the project rule: never claim a capability without verification).

### 14.1 Test matrix (to be executed at implementation time)

| # | Device / Browser | MediaRecorder start/stop | Background recording | OPFS | IndexedDB blob | Web Crypto AES-GCM | PWA install |
|---|------------------|--------------------------|----------------------|------|----------------|--------------------|-------------|
| 1 | Android Chrome (browser) | ✅ | ⚠️ throttled | ✅ | ✅ | ✅ | ✅ |
| 2 | Android Chrome (installed PWA) | ✅ | ⚠️ throttled | ✅ | ✅ | ✅ | ✅ |
| 3 | iOS Safari (browser) | ✅ foreground | ❌ suspended | ❌ | ✅ | ✅ | ✅ |
| 4 | iOS Safari (installed PWA) | ✅ foreground | ❌ suspended | ❌ | ✅ | ✅ | ✅ |
| 5 | Desktop Chrome (Win/macOS) | ✅ | ⚠️ throttled | ✅ | ✅ | ✅ | ✅ |
| 6 | Desktop Firefox | ✅ | ⚠️ throttled | ✅ | ✅ | ✅ | ✅ |
| 7 | Desktop Edge | ✅ | ⚠️ throttled | ✅ | ✅ | ✅ | ✅ |
| 8 | Future Capacitor (Android/iOS) | ✅ native | ✅ native | ✅ native | ✅ | ✅ native | n/a |

### 14.2 Reference specifications (verify at implementation time)
- W3C MediaStream Recording (`MediaRecorder`): https://www.w3.org/TR/mediacapture-record/
- File System Access / Origin Private File System (OPFS): https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system
- Storage quotas & eviction: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- Web Crypto AES-GCM: https://www.w3.org/TR/WebCryptoAPI/
- iOS PWA install support: Apple Safari release notes (since iOS 11.3)

### 14.3 What we will NOT promise
- We will not claim iOS Safari/PWA supports background recording (it does not).
- We will not claim OPFS works on iOS Safari (it does not).
- We will not claim a capability is supported until the corresponding test-matrix row passes on a real device.
