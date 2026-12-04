# project-management/

**Purpose:** the permanent, authoritative workspace for all non-code project-management work in this repository.

Everything here is documentation. No application code, runtime configuration, dependencies, migrations, or production assets belong in this directory.

**Last updated:** 2026-12-05  
**Canonical branch:** `fix/audit-issues`  
**Phase 1B starting HEAD:** `b77f57ed3336910019b5c8b33171682531907e69`

---

## 1. What lives here

| Category | Examples |
| --- | --- |
| Audits and verified audit reports | `VERIFIED_AUDIT_REPORT.md` |
| Discovery and onboarding reports | `PROJECT_DISCOVERY_REPORT.md` |
| Project context and architecture documentation | `PROJECT_CONTEXT.md` |
| Remediation roadmaps and implementation plans | `REMEDIATION_ROADMAP.md` |
| Technical investigations and review reports | Added as needed, dated |
| Progress tracking and decision records | Updated in place, not duplicated |
| Handoff notes and continuation instructions | `PROJECT_CONTEXT.md` §12 |

## 2. Current documents

| File | Purpose | Last updated |
| --- | --- | --- |
| `README.md` | This file. Workspace rules, inventory, reading order, and workflow. | 2026-12-05 |
| `PROJECT_CONTEXT.md` | Persistent handoff: purpose, stack, baseline, source-of-truth hierarchy, status, constraints, open decisions, exact next steps, and session history. | 2026-12-05 |
| `PROJECT_DISCOVERY_REPORT.md` | Phase 1 repository discovery: stack, module map, branch inventory, file map, commit history, documentation inventory, and U1–U11 verification. Phase 1B closed U4/U7/U10/U11; partly closed U2/U3/U9; U1/U5/U6/U8 remain open. | 2026-12-05 |
| `VERIFIED_AUDIT_REPORT.md` | Verified state of the original audit findings plus six new findings. Section 4.1 is the authoritative finding register. Its executive-summary count reconciliation remains U2 and is not silently treated as complete. | 2026-12-04 |
| `REMEDIATION_ROADMAP.md` | Dependency-ordered phased plan, Phase 0 through Phase 7, with acceptance criteria and approval gates. | 2026-12-04 |

**Required reading order:**

`PROJECT_CONTEXT.md` → `PROJECT_DISCOVERY_REPORT.md` → `VERIFIED_AUDIT_REPORT.md` → `REMEDIATION_ROADMAP.md`

All five documents exist on the canonical branch `fix/audit-issues`. Continue them in place; do not recreate or duplicate them.

---

## 3. Permanent workflow rules

### 3.1 Canonical location

`project-management/` is the canonical location for project-management documents, audit reports, project context, discovery reports, remediation plans, and future related reports.

This standing convention authorizes documentation creation and updates only. It does not authorize application changes, Git operations, deployments, or any other implementation work.

### 3.2 Rules

1. **Read before writing.** Read the current documents in the required order and continue from their latest state. Do not restart a completed audit or discovery pass.
2. **Save here, not elsewhere.** New reports and updates belong in this directory, not at the repository root or inside an application workspace.
3. **Update in place.** Correct or extend existing permanent documents instead of creating duplicate reports.
4. **Keep the handoff current.** Update project context, decisions, completed work, unresolved gaps, next steps, and the session log as work progresses.
5. **Consistency over duplication.** When a fact appears in several documents, update every relevant occurrence in the same change or replace repetition with a cross-reference.
6. **Keep one audit register.** `VERIFIED_AUDIT_REPORT.md` §4.1 is the single authoritative finding register. Other documents may summarize it but must not create a competing count.
7. **Preserve status precision.** Distinguish CLOSED, PARTLY CLOSED, OPEN, conditional risks, assumptions, and unknowns. Never promote an incomplete check to verified.
8. **No application artifacts here.** Do not place source code, runtime configuration, dependencies, migrations, build output, or production assets in this directory.
9. **Documentation work here is pre-authorized.** Creating and updating documents in this directory is permitted by default.
10. **Implementation work is not pre-authorized.** Application, dependency, database, deployment, or test changes require explicit task authorization.
11. **Git operations are not pre-authorized.** Commit, push, merge, rebase, reset, branch switching/deletion, remote changes, and hosted-API writes require explicit authorization.
12. **Preserve existing work.** Never overwrite unrelated work or delete documents. Correct a document in place; archive only with explicit need and a dated supersession note.

---

## 4. Standard workflow

For audit, discovery, planning, review, and report tasks:

1. Read this workspace in the required order.
2. Verify the actual branch and HEAD before relying on recorded SHAs.
3. Review the relevant source and permanent documents.
4. Continue from the latest recorded state; do not repeat completed investigations.
5. Reverify time-sensitive facts such as branch SHAs, comparison counts, CI history, and conditional findings.
6. Record evidence limitations and exact next steps for every open or partial item.
7. Save results in this directory and update `PROJECT_CONTEXT.md` §6, §10, §12, and §13 when project state changes.
8. Before a commit, read the complete sections being changed and check cross-document consistency.
9. After an authorized commit, verify branch HEAD, commit SHA, changed-file list, and committed tree.

---

## 5. Standing requirements

### 5.1 English-only communication

All human-readable communication, reports, progress updates, and new documentation must be in English. This does not restrict programming languages, identifiers, filenames, or the application's localization catalogs.

A narrow Persian-evidence exception applies only when all four conditions hold:

1. The quotation is necessary as audit evidence.
2. Original wording must be preserved verbatim.
3. An English translation appears immediately beside it.
4. All surrounding analysis and conclusions remain in English.

This exception exists because `PROJECT_AUDIT_REPORT.md` and `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` contain Persian source material relevant to documented findings. It does not permit new non-English project documentation.

### 5.2 Verification honesty

Never claim a command, test, build, migration, archive inspection, source review, or file write succeeded unless it actually completed. Record real output, including failures.

Static source inspection is not runtime verification. Manifest evidence is not an archive-entry listing. A branch's `protected` flag is not full ruleset verification.

### 5.3 Product language requirements

The product requirements remain:

- Automatic device-language detection.
- English fallback.
- Manual language selection that overrides detection.
- Extensible locale registration.
- Persian (`fa`) and Kyrgyz (`ky`) support.

These are requirements, not statements of current implementation.

---

## 6. Naming conventions

- Core permanent documents: `UPPER_SNAKE_CASE.md`.
- Dated one-off reports: `YYYY-MM-DD-topic.md`.
- Superseded versions: `archive/`, with the supersession date and replacement named at the top.

---

## 7. Relationship to root documents

The repository root contains product and design documents such as `PROJECT_MASTER.md`, `ARCHITECTURE.md`, `SECURITY.md`, `DECISIONS.md`, `API_CONTRACTS.md`, `LOCALIZATION.md`, `DATA_RETENTION.md`, `MODERATION_POLICY.md`, `PLATFORM_COMPATIBILITY.md`, `PWA_ARCHITECTURE.md`, `DEPLOYMENT.md`, `TESTING.md`, `DEVELOPMENT_RULES.md`, `AGENTS.md`, `CHANGELOG.md`, `TASKS.md`, and `docs/database/STAGE_3_1_1_FINAL_DESIGN.md`.

Those files remain product specifications and historical records. This directory contains their audits, discovery evidence, plans, and running project state. The full precedence order is in `PROJECT_CONTEXT.md` §4; actual canonical source code wins over documentation.

Known cautions:

- `PROJECT_AUDIT_REPORT.md` contradicts the canonical implementation on material points and must not be used as implementation truth.
- `FINAL_COMPREHENSIVE_AUDIT.txt` exists only on `main`; `VERIFIED_AUDIT_REPORT.md` supersedes it where they differ.
- Root design documents express intended behavior and are not proof that features exist.
- Branch versions of `CHANGELOG.md` differ and remain only partly reconciled under discovery gap U9.
