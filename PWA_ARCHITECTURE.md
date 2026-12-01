# PWA_ARCHITECTURE

> PWA design for installability, offline resilience, and platform-specific behavior.

---

## 1. Goals
- Installable from the browser on supported devices (Android, iOS, desktop Chrome/Edge).
- App-like experience: standalone window, icons, splash, safe areas.
- Core flows work with a reliable network; graceful offline handling.

## 2. Components
- **Web App Manifest** — name, short_name, icons, theme color, display `standalone`, start_url, lang.
- **Service Worker** — precache app shell/static assets; runtime cache for translations and API responses (stale-while-revalidate); handle install/update lifecycle.
- **Icons/splash** — multiple sizes; iOS uses apple-touch-icon + meta tags.
- **Meta tags** — viewport, theme-color, apple-mobile-web-app-capable.

## 3. Platform-specific notes
- **Android:** full PWA support (install prompt, push via web push).
- **iOS:** installable since iOS 11.3 (Add to Home Screen); limitations: limited push, no background recording (see PLATFORM_COMPATIBILITY.md), storage via IndexedDB.
- **Desktop:** installable in Chrome/Edge; good for Windows/macOS deployment path.

## 4. What PWA handles here
- App shell + navigation.
- i18n bundles (cache per locale).
- Session token storage (secure, httpOnly where possible; PWA context).
- Offline-friendly landing/lobby states.

## 5. What PWA does NOT reliably handle
- Background video recording (iOS) → native wrapper path.
- True background push on iOS → native wrapper path.
- Large persistent private files (iOS) → IndexedDB quota constraints.

## 6. Update strategy
- Service worker update flow with versioning; prompt user to reload on new version.
- Cache-busted static assets.
