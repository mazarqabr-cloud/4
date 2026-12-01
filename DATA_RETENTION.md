# DATA_RETENTION

> Retention policies for local recordings, evidence, reports, audits, and user data.

---

## 1. Local recordings (on-device)
- Each participant stores their own encrypted local recording.
- **Rolling archive:** keep the **10 most recent conversations** per device (limit is **configurable**, default 10 — an admin setting, not hardcoded).
- **Deletion trigger:** when an **11th** (or new) conversation completes **and is safely stored**, delete the **oldest eligible** ordinary recording.
- **Eligible** = a complete, non-evidence recording. Incomplete files and active-report evidence are never eligible for rolling deletion.
- **Evidence protection:** a recording linked to an **active report** is excluded from rolling deletion until the evidence-retention policy allows deletion.

### 1.1 Handling of failures & edge cases
- **Failed recording (never started):** logged; does not count toward the archive; never offered as evidence.
- **Incomplete file (interrupted):** finalized as-is, marked incomplete; does not count toward the archive; never offered as evidence; cleaned up on recovery.
- **Quota error (`QuotaExceededError`):** the app warns the user and performs oldest-first cleanup of **non-evidence** recordings; it never crashes and never deletes evidence.
- **Archive reconciliation:** on app restart, the module verifies metadata + wrapped keys + ciphertext presence, removes temp/incomplete files, and reconciles the count to the configured limit.

## 2. Evidence (server-side)
- Evidence uploaded only when a report (or authorized security process) requires it.
- Retained for the duration of the report lifecycle + a defined evidence-retention period after resolution (configurable).
- After resolution + retention period, evidence is securely deleted.
- Access restricted to authorized moderators.

## 3. Reports & moderation records
- Reports, AI assessments, and actions retained for audit; policy-configurable retention window.
- Appeals and history kept auditable.

## 4. Audit log (admin)
- Retained per policy; append-only; used for accountability.

## 5. User data
- Collect only necessary data.
- Account deletion → purge personal data per policy (with legal/operational carve-outs, e.g. retained moderation evidence).

## 6. Configuration
- All retention windows are **configurable** by admins (settings), not hardcoded.
- Policies reviewed and documented as they are implemented.
