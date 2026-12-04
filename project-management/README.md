# project-management/

**Purpose:** the permanent, authoritative workspace for all non-code project-management work in this repository.

Everything here is documentation. No application code, runtime configuration, dependencies, migrations or production assets belong in this directory.

---

## 1. What lives here

| Category | Examples |
| --- | --- |
| Audits and verified audit reports | `VERIFIED_AUDIT_REPORT.md` |
| Project context and architecture documentation | `PROJECT_CONTEXT.md` |
| Remediation roadmaps and implementation plans | `REMEDIATION_ROADMAP.md` |
| Technical investigations and review reports | Added as needed, dated |
| Progress tracking and decision records | Updated in place, not duplicated |
| Handoff notes and continuation instructions | `PROJECT_CONTEXT.md` §12 |

## 2. Current documents

| File | Purpose | Last updated |
| --- | --- | --- |
| `README.md` | This file. Workspace rules and workflow. | 2026-12-04 |
| `VERIFIED_AUDIT_REPORT.md` | Verified state of all 63 original audit findings plus 6 new ones, with evidence, status, severity corrections and remediation. Section 4.1 is the single authoritative finding register. | 2026-12-04 |
| `PROJECT_CONTEXT.md` | Persistent handoff for stateless agents: purpose, stack, baseline, source-of-truth hierarchy, status, constraints, open decisions, exact next steps. | 2026-12-04 |
| `REMEDIATION_ROADMAP.md` | Dependency-ordered phased plan, Phase 0 through Phase 7, with acceptance criteria and approval gates. | 2026-12-04 |

**Read them in this order when starting fresh:** `README.md` → `PROJECT_CONTEXT.md` → `VERIFIED_AUDIT_REPORT.md` → `REMEDIATION_ROADMAP.md`.

All four files exist on the canonical branch `fix/audit-issues`. They are saved, not pending.

---

## 3. Permanent workflow rules

### 3.1 Canonical location

`project-management/` is the **canonical location** for project-management documents, audit reports, project context, remediation plans and future related reports. Future documents of these types are created or updated in this directory by default.

This standing convention authorizes **documentation creation and updates only**. It does **not** authorize code changes, Git operations, deployments or any other implementation work.

### 3.2 Rules

1. **This directory is the default and authoritative workspace** for future audits, planning, technical reviews, project context, roadmaps and related documentation.
2. **Read before writing.** When performing a similar task in a future session, read the relevant existing documents here first and continue from the latest documented state. Do not start a fresh audit from zero when a verified one exists.
3. **Save here, not elsewhere.** New reports and updates go in this directory. Do not scatter documentation files across the repository root or inside `apps/`.
4. **Keep the state current.** Project context, decisions, completed work, unresolved issues and next steps must be updated as work progresses, so that a stateless agent can resume without any conversation history.
5. **Consistency over duplication.** When a fact appears in more than one document, update every occurrence in the same change. Prefer a cross-reference to a copy. The three core documents must never disagree about finding counts, statuses, severities, branch SHAs or open decisions. `VERIFIED_AUDIT_REPORT.md` §4.1 is the single authoritative finding register; the other documents cite it and must not introduce a second counting system.
6. **No application artifacts here.** No source code, runtime configuration, dependencies, migrations or production assets.
7. **Documentation work in this directory is pre-authorized.** Creating and updating documents here is permitted by default. Do not repeatedly ask whether a report should be saved.
8. **Implementation work is not pre-authorized.** Application code changes, dependency changes, database changes, deployment and any other implementation work still require explicit task authorization.
9. **Git operations are not pre-authorized.** Commit, push, merge, rebase, reset, branch switching, branch deletion and remote configuration changes are **not** covered by this policy and always require explicit authorization. Writing a file through a hosted Git API counts as a commit and is therefore also excluded.
10. **Preserve existing work.** Never overwrite unrelated files, never delete documents. Correct a document in place; if content is superseded, archive it with a dated note rather than removing it.

---

## 4. Standard workflow for audit, report, planning and review tasks

1. Read `project-management/README.md`.
2. Review the relevant existing documents in this directory.
3. Continue from the latest recorded project state. Re-verify anything time-sensitive, especially branch SHAs, CI history and any finding marked conditional or unverifiable.
4. Save the results and update the relevant documents in this same directory.
5. Update `PROJECT_CONTEXT.md` §6 (known problems), §10 (unresolved questions), §12 (next-step instructions) and §13 (session log) whenever the project state changes.

---

## 5. Standing project requirements that apply to everything here

- **English only** for all human-readable communication, reports, progress updates and documentation. This does not restrict programming languages, identifiers, filenames or the application's own localization catalogs.
- **Narrow Persian-evidence exception.** A Persian quotation from an original source may appear in a document in this directory **only** when all four conditions hold:
  1. the quotation is necessary as audit evidence;
  2. the original wording is preserved accurately and verbatim;
  3. an English translation is given immediately alongside it;
  4. all surrounding explanation, analysis and conclusions remain in English.
  This exception exists because `PROJECT_AUDIT_REPORT.md` and `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` are written in Persian and their exact wording is the evidence for findings DOC-03 and NEW-05. It does not permit writing new documentation in any language other than English.
- **Never claim a command or test succeeded unless it was actually executed.** Record real output, including failures. This rule also appears in `DEVELOPMENT_RULES.md` §4 and `TESTING.md` §1. The same applies to files: never report a file as created unless it was actually written.
- **Always distinguish** verified facts, assumptions, conditional risks and unknowns. A finding that could not be checked must say so explicitly; never substitute plausible-sounding evidence. Static source inspection is not runtime verification and must never be described as such.
- **Language feature requirements** (product-level, non-negotiable): automatic device-language detection, English fallback, manual selection that overrides detection, an extensible locale registry, with Persian `fa` and Kyrgyz `ky` both supported.

---

## 6. Naming conventions

- `UPPER_SNAKE_CASE.md` for the core standing documents listed in §2.
- `YYYY-MM-DD-topic.md` for dated one-off investigations and review reports.
- Use `archive/` for superseded versions, with the supersession date and replacement named in the first line of the file.

---

## 7. Relationship to documents outside this directory

The repository root still holds the product and design documents: `PROJECT_MASTER.md`, `ARCHITECTURE.md`, `SECURITY.md`, `DECISIONS.md`, `API_CONTRACTS.md`, `LOCALIZATION.md`, `DATA_RETENTION.md`, `MODERATION_POLICY.md`, `PLATFORM_COMPATIBILITY.md`, `PWA_ARCHITECTURE.md`, `DEPLOYMENT.md`, `TESTING.md`, `DEVELOPMENT_RULES.md`, `AGENTS.md`, `CHANGELOG.md`, `TASKS.md`, and `docs/database/STAGE_3_1_1_FINAL_DESIGN.md`.

Those are **not** moved here. They remain the product's own specification. This directory holds audits of them, plans derived from them, and the running project state.

The full precedence order when documents disagree is in `PROJECT_CONTEXT.md` §4. The short version: **actual source code always wins over any document.**

Two root documents are known to be unreliable and are flagged in `PROJECT_CONTEXT.md`:

- `PROJECT_AUDIT_REPORT.md` — contradicts the implementation on nearly every substantive point (DOC-03). Do not rely on it.
- `FINAL_COMPREHENSIVE_AUDIT.txt` — superseded by `VERIFIED_AUDIT_REPORT.md` wherever they differ, and present **only on the `main` branch**, not on the canonical branch it audits. This is finding NEW-02 and it remains **OPEN**. Bringing that file onto the canonical branch, or archiving it, requires separate Git authorization and has not been done.
