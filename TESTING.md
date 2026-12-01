# TESTING

> Testing strategy for frontend and backend.

---

## 1. Principles
- Write tests for new functionality; regression tests when modifying existing behavior.
- **Never claim a test passed unless it actually executed.**
- Report failed tests and unresolved problems honestly.
- Run relevant tests after changes.

## 2. Backend (NestJS)
- Unit tests: services, matchmaking logic, AI gateway adapters, validation.
- Integration tests: API endpoints, auth, reporting, moderation, evidence flow.
- e2e: full flows (register → match → call state → report).
- Use a test database (PostgreSQL) + Redis; CI runs them.

## 3. Frontend (Next.js/React)
- Component tests (React Testing Library / Vitest).
- Hook tests (i18n, location, recording adapter).
- e2e (Playwright) for key user flows on desktop + mobile viewports.

## 4. Key areas that must be tested
- Matchmaking race/duplicate/stale protection.
- Recording archive rolling + evidence protection.
- Encryption round-trip (encrypt → decrypt) and key handling.
- RTL layout correctness (fa/ar/he).
- Language detection + manual override priority.
- Permission flows (camera/mic/location) incl. revoked permissions.
- Reconnection during calls.

## 5. Platform testing
- Verify on Android Chrome, iOS Safari, iOS PWA, desktop Chrome/Firefox/Edge.
- Document platform-specific behavior (see PLATFORM_COMPATIBILITY.md).
