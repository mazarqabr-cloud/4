# PLATFORM_COMPATIBILITY

> Capability matrix across Android, iOS, desktop browsers, PWAs, and future native wrappers.
> **Rule:** never claim a platform supports a capability without verification. Where a capability is missing, a native wrapper path is noted.

---

## 1. Target surfaces
- Android Chrome (browser + installed PWA)
- iOS Safari (browser + installed PWA)
- Desktop Chrome / Firefox / Edge (Windows, macOS)
- Future native wrappers: Capacitor (Android/iOS), Tauri/Electron (Windows/macOS)

## 2. Capability matrix

| Capability | Android Chrome | iOS Safari / iOS PWA | Desktop browsers | Native wrapper (future) |
|-----------|----------------|----------------------|------------------|--------------------------|
| getUserMedia (camera/mic) | ✅ | ✅ (requires permission) | ✅ | ✅ |
| WebRTC / LiveKit | ✅ | ✅ | ✅ | ✅ |
| MediaRecorder | ✅ | ✅ (foreground) | ✅ | ✅ (native) |
| **Background recording** | ⚠️ throttled | ❌ **suspended** | ⚠️ throttled | ✅ (native) |
| Origin Private File System (OPFS) | ✅ | ❌ **not supported** | ✅ | ✅ (native FS) |
| IndexedDB (blob storage) | ✅ | ✅ | ✅ | ✅ |
| Web Crypto AES-GCM | ✅ | ✅ | ✅ | ✅ (native crypto) |
| PWA install | ✅ | ✅ (since iOS 11.3) | ✅ | n/a |
| Push notifications | ✅ (PWA) | ⚠️ (iOS PWA limited) | ✅ | ✅ (native) |
| Geolocation | ✅ | ✅ | ✅ | ✅ |

## 3. Critical findings

### 3.1 iOS background recording is not possible in the browser
- iOS suspends background tabs; MediaRecorder stops. **Installed iOS PWAs have the same limitation.**
- Therefore automatic *background* recording cannot be guaranteed on iOS Safari/PWA.
- **Design response:** the Platform Capability Adapter records while the app is foregrounded; full iOS recording requires a future **Capacitor native wrapper** (native recording API).
- This is explicitly **not claimed** as supported in the browser.

### 3.2 OPFS is not available in Safari
- Safari does not implement the Origin Private File System.
- Private storage on iOS falls back to **IndexedDB** (quota-limited, not a true private filesystem).
- Encryption (AES-GCM via Web Crypto) still applies to stored blobs.

### 3.3 Browser storage quotas & eviction
- Large video blobs consume quota; browsers may evict data under pressure.
- Design must monitor quota and handle `QuotaExceededError` gracefully (e.g., warn user, oldest-first cleanup).

## 4. Verification status (honest)
- During phase-1, the sandbox's network fetch (`read_url`) was **blocked** by security policy, so external references could not be re-fetched live.
- The matrix in §2 reflects documented platform behavior and authoritative specs (W3C MediaStream Recording, OPFS, Web Crypto, storage quotas).
- **These claims must be re-verified on real devices before any capability is declared supported** — per the §3.3 test matrix. We will not promise anything that cannot be demonstrated.

## 4a. Device / browser test matrix (to be executed at implementation time)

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

- Reference specs to verify: W3C MediaStream Recording; OPFS (MDN); storage quotas/eviction (MDN); Web Crypto API (W3C); Apple Safari release notes for iOS PWA install.

## 5. Adapter design
- Common interface: `RecordingAdapter`, `PrivateStorageAdapter`, `CameraAdapter`, `MicAdapter`, `LocationAdapter`, `NotificationsAdapter`.
- Platform-specific implementations selected at runtime by capability detection.
- Core app logic never knows which platform it runs on.

## 5. Native wrapper path (future)
- **Capacitor** for Android/iOS: reuses the web app; provides native recording, private storage, notifications, and camera control where web APIs fall short.
- **Tauri/Electron** for Windows/macOS desktop.
- No separate apps built from scratch — the web app is the product.
