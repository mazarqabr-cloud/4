# MODERATION_POLICY

> Violation categories, AI-assisted review, punishment ladder, appeals, and audit.

---

## 1. Violation categories (initial)
- Nudity and sexual exposure
- Racism and racial abuse
- Harassment and threatening behavior
- Violence
- Animal abuse
- Human abuse
- Promotion of terrorist organizations
- Promotion of dangerous extremist ideologies
- Other harmful, illegal, or unsafe behavior

Admins can add, modify, or disable categories.

## 2. Reporting workflow
1. User opens the report UI → sees the **10 most recent conversations** (from local archive metadata).
2. User selects the conversation being reported → the app resolves its **conversation ID**.
3. **Offender identification:** the reported user is the matched participant for that conversation (from match metadata).
4. User picks a **violation category** (from the admin-managed list) and optionally writes an explanation.
5. The system **automatically locates the matching encrypted local recording** by conversation ID, decrypts it in memory, and prepares it for secure submission — the user never locates or manually uploads the file.
6. **Report metadata:** reported-user reference, conversation ID, category, optional text, date/time, and technical metadata.
7. Evidence is uploaded via a short-lived signed URL and **protected under the separate report-retention policy** (excluded from rolling deletion).
8. **Anti-abuse:** duplicate-report detection (same reporter + same conversation), rate limiting, and malicious-report heuristics; abuse is flagged for admin review.

## 3. AI-assisted review
- AI gateway analyzes evidence → category, confidence, summary, recommended action.
- Provider-independent (see AI gateway design).
- Sensitive, uncertain, or serious cases are **referred to a human administrator**.
- AI gives an initial assessment/recommendation — it does not auto-punish.
- Punishments are applied only on **confirmed violations** (human-confirmed, or high-confidence with human sign-off).

## 4. Punishment ladder (configurable defaults)
| Confirmed violation | Default punishment |
|---------------------|--------------------|
| 1st | 24-hour suspension |
| 2nd | 48-hour suspension |
| 3rd | 1-month suspension |
| 4th | Permanent ban |

- Punishments are based on **confirmed violations**, not unverified accusations.
- Admins can change levels and durations.

## 5. Appeals & audit
- Appeal mechanism for users.
- Auditable moderation history (who reviewed, what action, when).
- Admin audit log records all moderation changes.

## 6. AI administrative assistant
- Accepts natural-language instructions (e.g. "change first-violation suspension to 12h", "disable feature X", "summarize recent report trends").
- **Cannot bypass authorization or security controls** — it only issues commands the acting admin is permitted to perform.
- **Sensitive actions require explicit confirmation** before execution.
- Every administrative change is written to the **audit log** (who, what, when).
- **Provider independence:** the AI gateway supports multiple providers/models, configurable per task, fallback, and usage/cost controls. AI is **not required** for authentication, matchmaking, or video calling.
