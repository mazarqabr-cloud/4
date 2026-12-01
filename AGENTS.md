# AGENTS.md — project notes

## Environment (Polydev / mobile-only)
- Alpine Linux in proot, `android_arm64`, root. `apk add` only (no apt/sudo).
- Node v22; npm with `--no-audit --no-fund`. Shell is busybox `ash`, non-interactive.
- Network bind must be `127.0.0.1` (never `0.0.0.0`).
- During phase-1 the terminal was not initialized and `read_url` was blocked by security policy — verify these at implementation time.
- Dev servers only via `start_dev_server`; builds via `run_build`; tests via `run_tests`.

## Project
- Phase 2 (stage 1) skeleton written: monorepo (`apps/web` Next.js + `apps/api` NestJS), root workspaces, docker-compose, PWA manifest. **Unverified** — terminal was not initialized, so no install/build/test has run yet.
- Architecture review revisions completed (Phases 1.1–1.3): full recording spec, AES-GCM key lifecycle, rolling-archive semantics, report workflow, location/matching filters, moderation + AI admin assistant, browser capability test matrix, encrypted backup/restore.
- Permanent docs live at repo root (PROJECT_MASTER.md, ARCHITECTURE.md, DECISIONS.md, etc.) — consult at the start of every session.
- Highest-risk requirement: automatic local encrypted recording. iOS Safari/PWA cannot record in background; OPFS unsupported in Safari. Use a Platform Capability Adapter; full iOS recording needs a Capacitor native wrapper. Never claim iOS background recording is supported.
- Capability claims must be re-verified on real devices (test matrix in PLATFORM_COMPATIBILITY.md §4a) before being declared supported.
- Next step when terminal is available: `npm install`, build web+api, run tests, start dev servers, then report real results.

## User preferences
- Communicate in Persian (فارسی). Explain decisions simply: what, why, pros/cons, free vs paid, upgrade path.
- Stage-gated development: do not proceed to the next stage until the current stage is reviewed and approved.
