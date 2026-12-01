# SECURITY

> Security design across authentication, data, media, recordings, evidence, admin, and moderation.

---

## 1. Authentication & sessions
- Google OAuth (OpenID Connect) for sign-in.
- Optional platform password: hashed with **argon2id** (or bcrypt with high cost); never plaintext.
- Access tokens: short-lived JWTs; refresh tokens rotating, stored hashed, invalidated on use/revoke.
- Session management: sign-out revokes tokens; account-level security controls.
- Protections: rate limiting, lockout after repeated failures, CSRF protection on state-changing requests.

## 2. Authorization (RBAC)
- Roles: `user`, `admin`.
- Middleware enforces role on every protected route.
- Admin actions require admin role + are written to an **audit log**.

## 3. Data protection
- TLS everywhere (HTTPS/WSS).
- Secrets in environment/secret manager — never in code or logs.
- Parameterized queries / ORM; strict input validation.
- Collect only necessary data (privacy by design).

## 4. Media room security
- Rooms created server-side; participants get **short-lived LiveKit tokens**.
- No unauthorized room join; token scoped to a specific room + identity.
- Signaling over authenticated WebSocket.

## 5. Local recordings
- Encrypted client-side with **Web Crypto AES-GCM** (256-bit keys).
- Stored in private storage (OPFS where supported; IndexedDB fallback).
- See §5.1 for key lifecycle; see DATA_RETENTION.md for archive/retention.

### 5.1 Encryption key lifecycle (AES-GCM) — per-platform strategy

**Model:** each recording gets its own random **DEK** (Data Encryption Key, AES-GCM 256-bit). DEKs are stored **wrapped** by a **KEK** (Key Encryption Key). A DEK never exists in plaintext on disk and is never transmitted to the server.

**KEK provisioning by platform:**

| Platform | KEK source | Survives restart | Survives browser-data clear / reinstall |
|---|---|---|---|
| Android PWA/browser (Chrome) | **Passphrase-derived** KEK = `PBKDF2(passphrase, salt, high-iterations)` (Web Crypto) | ✅ (user enters passphrase) | ❌ unless user restored an encrypted backup |
| iOS PWA/browser (Safari) | **Passphrase-derived** KEK = `PBKDF2(...)` (Web Crypto; no OPFS, uses IndexedDB) | ✅ (user enters passphrase) | ❌ unless backup restored |
| Android native wrapper (future Capacitor) | **Android Keystore** hardware-backed non-exportable KEK (primary), + optional passphrase recovery key | ✅ automatic | ❌ on uninstall unless backup restored |
| iOS native wrapper (future Capacitor) | **Keychain** (survives restarts; cleared on uninstall) (primary), + optional passphrase recovery key | ✅ automatic | ❌ on uninstall unless backup restored |

**Recovery & restart:**
- **Restart (web):** wrapped DEKs persist in private storage (OPFS/IndexedDB). On startup the user supplies the archive passphrase → KEK is re-derived → DEKs unwrap → recordings decryptable. Without the passphrase, recordings are **not** decryptable (by design).
- **Restart (native):** Keystore/Keychain unwraps automatically; no prompt required.
- **Browser data cleared / reinstall:** the wrapped DEKs are destroyed with the origin's storage. **Recovery is NOT guaranteed.** The only recovery path is a **user-initiated encrypted backup**: the app exports the wrapped DEKs + ciphertext (an encrypted archive blob) to a location the user chooses (download/file share); it can be re-imported and decrypted only with the passphrase. This is an **opt-in, user-controlled** mechanism.
- **Honesty:** we **do not claim guaranteed recovery** after data clear/reinstall. Without a backup and the passphrase, the recording is unrecoverable — this is stated to the user in the UI.

**Rotation:** per-session DEKs; KEK rotation re-wraps all DEKs. Rotation never orphans retained recordings (they stay decryptable for their retention window).

**Failure:** a missing/corrupt key marks the recording **unavailable for evidence** (logged honestly, never faked).

**Pending verification:** the PBKDF2 iteration count, salt handling, and the backup/restore flow must be validated in the capability test matrix before being declared production-ready.

### 5.2 Encrypted backup & restore workflow (user-controlled)

- **Create backup:** the user exports an **encrypted archive blob** = the wrapped DEKs + ciphertext (recordings) + metadata, encrypted under a key derived from the user's **recovery passphrase** (PBKDF2). Saved to a user-chosen location (download/file share). The server never receives the blob or any key.
- **Restore:** on a new device the user imports the blob and enters the recovery passphrase → KEK re-derived → wrapped DEKs decrypted → archive reconstructed.
- **Integrity verification:** restore verifies the blob's integrity (MAC/signature + GCM tag) **before** marking it successful; a failed check aborts and warns the user.
- **Honest guarantee:** losing **both** the passphrase and the backup means the recordings **cannot be recovered** — stated in the UI. No guaranteed recovery after data clear/reinstall is claimed.
- **Server boundary:** plaintext keys never leave the device; the server only ever sees encrypted evidence when a report is filed (see §5b).

## 5b. Reporting & evidence security
- Report submission includes anti-abuse checks (duplicate/malicious detection).
- Evidence is uploaded via **short-lived signed URLs**; server-side encryption at rest.
- Evidence is tied to a conversation ID and protected from rolling deletion while an active report exists (see DATA_RETENTION.md).
- Access restricted to authorized moderators; all review actions audited.

## 6. Evidence uploads
- Upload via **short-lived signed URLs**; server-side encryption at rest.
- Evidence referenced by report; access restricted to authorized moderators.
- Protected from rolling deletion while an active report exists.

## 7. Administrative functions
- Admin panel behind strong auth + RBAC + audit log.
- AI assistant cannot bypass authorization; sensitive actions require permission + confirmation.
- Audit log records every administrative change (who, what, when).

## 8. Moderation records
- Reports, AI assessments, and actions stored with integrity; access restricted.
- Appeals and history kept auditable.

## 9. Data retention & deletion
- See DATA_RETENTION.md. Collect/retain only what is necessary.
- Provide account deletion path with corresponding data purge.

## 10. Abuse prevention
- Rate limiting on all endpoints; stricter on auth/reporting.
- Anti-abuse on reporting (duplicate/malicious report checks).
- Monitoring + alerting for anomalies.
