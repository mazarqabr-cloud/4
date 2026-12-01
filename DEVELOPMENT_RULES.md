# DEVELOPMENT_RULES

> Coding standards, file modification rules, testing, security, and git rules.

---

## 1. Golden rules
- **Inspect before modifying** — read a file before editing it; never guess.
- **Never delete/overwrite working code** without a clear reason and user approval.
- **Never remove an existing feature** just to make a new feature easier.
- **Prefer small, isolated, reversible changes.**
- **Avoid unnecessary restructuring.**
- **Maintain clear module boundaries** (see ARCHITECTURE.md §3).
- **Never replace a complete working file with an incomplete version.**

## 2. Coding standards
- TypeScript strict mode in both frontend (Next.js) and backend (NestJS).
- Consistent formatting (Prettier) and linting (ESLint).
- No hardcoded user-facing text — always i18n keys (see LOCALIZATION.md).
- No secrets in source code or logs — use env/secret manager.
- Modular code: components/hooks/pages on frontend; feature modules on backend.
- Meaningful names; small functions; avoid dead code.

## 3. File modification rules
- Read a file before partial edits; use targeted replacement, not blind rewrites.
- Never use shell to edit files (`sed`/`cat >` etc.) — use the file tools.
- Keep files reasonably sized; split large modules.

## 4. Testing requirements
- Write tests for new functionality; add regression tests when modifying existing behavior.
- **Never claim a test passed unless it actually executed.**
- Report failed tests and unresolved problems honestly.
- Run relevant tests after changes (see TESTING.md).

## 5. Security requirements
- Never store plaintext passwords (hash with argon2id/bcrypt).
- Use parameterized queries / ORM; validate all input.
- RBAC for all protected routes; admin actions audited.
- Keep secrets out of code and logs.
- Secure media room access with short-lived tokens.

## 6. Git rules
- Use Git checkpoints and meaningful commits.
- Commit related changes together with clear messages.
- Update documentation after significant changes.
- Do not commit secrets, build artifacts, or local config.

## 7. Documentation discipline
- Consult the permanent docs at the start of every session (PROJECT_MASTER.md etc.).
- Keep docs consistent when decisions/implementation change.
- Update CHANGELOG.md on every meaningful change.
