# Production readiness fixes (Q4.1 Launch Inspector)

## Intent

Remove the blockers found by the production-readiness audit (`docs/production-readiness.html`) before publishing the prototype as a static site, without changing product behavior.

## Changes

- `.gitattributes` forces LF line endings. On Windows with `core.autocrlf=true` the working copy had CRLF, which failed `prettier --check`, the design-system SHA-256 manifest and the participant packet comparison even though the committed content was correct.
- `docs/RELEASE.md` documents audience, owner/incident contact, pre-release gate, post-release smoke check, rollback, recovery and where errors surface.
- `.prettierignore` excludes the generated offline readiness report.

## Acceptance criteria

- `npm run check` passes on the Windows checkout, including 34 Playwright tests.
- No secrets or `VITE_*` values in `dist/`; no external requests.
- Readiness report regenerated for the new source version with no unresolved mandatory preparation requirement.

## Behavior register

FEATURES.md reviewed: no user-facing behavior changed, so it was not updated.
