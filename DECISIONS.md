# DECISIONS

> Architectural decisions, alternatives considered, reasons, and pending approvals.
> Each entry: status (Decided / Proposed / Pending approval), date, decision, rationale, alternatives.

---

## D1. Web-first, single codebase
- **Status:** Decided (phase 1)
- **Decision:** Primary product is a single responsive web app (Next.js/React) + one shared NestJS backend; future native delivery reuses this codebase via PWA/Capacitor/Tauri/Electron.
- **Why:** One product, one team of code, lower cost, fastest path; native wrappers reuse UI+backend.
- **Alternatives considered:** Flutter (rejected as primary frontend per requirement), separate native apps per platform (rejected — high cost, no code reuse), pure PWA only (kept as a delivery path, not the only one).

## D2. Next.js + React + TypeScript frontend
- **Status:** Proposed (pending approval)
- **Why:** SSR/SSG, routing, ecosystem, PWA support, TypeScript safety.
- **Alternatives:** Vite+React (lighter, but less SSR/SEO), SvelteKit (smaller ecosystem), plain HTML/JS (rejected — need a real app).

## D3. NestJS modular monolith backend
- **Status:** Proposed (pending approval)
- **Why:** Same language as frontend (TypeScript), clear module boundaries, good WebSocket/Redis integration, easy path to split services later.
- **Alternatives:** Express/Fastify (less structure), microservices now (rejected — premature complexity).

## D4. PostgreSQL
- **Status:** Proposed (pending approval)
- **Why:** Reliable, relational, JSONB, mature free tiers (Supabase/Neon).
- **Alternatives:** MySQL (similar; fewer managed free tiers), MongoDB (less relational integrity for users/reports/audit).

## D5. Redis
- **Status:** Proposed (pending approval)
- **Why:** Presence, matchmaking queues, temporary state, rate limiting; fast and cheap.
- **Alternatives:** In-memory in Node (lost on restart), PostgreSQL-only (slower for hot queues).

## D6. WebRTC + LiveKit
- **Status:** Proposed (pending approval)
- **Why:** Real-time video/audio; LiveKit provides SFU + TURN + SDKs, solving NAT traversal and reconnection. Self-hostable (open source) for low cost.
- **Alternatives:** PeerJS/raw WebRTC (more manual TURN work), Agora/Twilio (paid, per-minute), Jitsi (less flexible for custom matching).

## D7. S3-compatible object storage (R2 / B2)
- **Status:** Proposed (pending approval)
- **Why:** R2 has free egress; B2 has a free tier. S3 API is standard and portable.
- **Alternatives:** AWS S3 (paid, fine later), local disk (not durable/scalable).

## D8. Provider-independent AI gateway
- **Status:** Decided
- **Why:** Moderation must not be tied to one AI provider; fallback keeps the platform alive if a provider fails. AI is not required for auth/match/video.
- **Alternatives:** Hardcoding one provider (rejected — vendor lock-in, single point of failure).

## D9. Local encrypted recording via capability adapter
- **Status:** Decided (design), with a **documented iOS limitation**
- **Decision:** Record locally per participant, encrypt (AES-GCM), store in private storage, rolling archive of 10, evidence protection. Implement behind a Platform Capability Adapter.
- **Why:** Privacy (no continuous upload), evidence integrity.
- **Hard limitation:** iOS Safari/PWA cannot record reliably in background; OPFS unsupported in Safari. Full iOS recording requires a future native wrapper (Capacitor). See PLATFORM_COMPATIBILITY.md.

## D10. Free-first development
- **Status:** Decided
- **Why:** Low initial cost; but quotas are real and must be tracked, with documented upgrade paths.

## D11. Punishment ladder defaults
- **Status:** Proposed (pending approval)
- **Decision:** 1st confirmed violation 24h, 2nd 48h, 3rd 1 month, 4th permanent. Configurable by admins.
- **Why:** Proportionate, configurable, based on confirmed violations only.

## D12. Rolling archive size = 10
- **Status:** Proposed (pending approval)
- **Decision:** Keep 10 most recent recordings; **configurable** (default 10); active-report evidence protected from deletion; failed/incomplete files never count toward the archive.

## D13. Encryption key management (AES-GCM)
- **Status:** Proposed (pending approval)
- **Decision:** Per-recording/session 256-bit AES-GCM keys, generated via Web Crypto, stored on-device **wrapped** with a device-bound master key (secure enclave where available). Keys never leave the device; never stored in plaintext; survive app restarts; rotation never orphans retained recordings.
- **Why:** Keeps local recordings private and recoverable; avoids server-side key escrow.

## D14. Browser capability verification (test matrix)
- **Status:** Proposed (pending approval)
- **Decision:** No capability is declared supported until the corresponding row in the device/browser test matrix (PLATFORM_COMPATIBILITY.md §4a) passes on a real device. Network fetch was blocked during phase-1, so external references must be re-verified at implementation time.
- **Why:** The project rule forbids claiming unverified capabilities (esp. iOS recording/OPFS).

---

## Pending approvals (consolidated)
1. Stack confirmation (D2–D7).
2. LiveKit deployment choice: self-host VPS vs LiveKit Cloud free tier.
3. Accept iOS background-recording limitation + native-wrapper path (D9).
4. Free-tier provider selections (Supabase/Neon, Upstash, R2/B2, Vercel/Railway).
5. Punishment ladder defaults (D11).
6. Rolling archive size 10 (D12).
7. Encryption key management approach (D13).
8. Browser capability test-matrix requirement (D14).
