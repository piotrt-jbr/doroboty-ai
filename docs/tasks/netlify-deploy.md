# Q4.2 Deploy Pilot: publish the prototype on Netlify

## Intent

Publish the static Vite build of the prototype under a public HTTPS production URL on Netlify.

## Findings

- Static SPA, hash routing, `base: "./"`: no redirect rules needed.
- No environment variables, secrets or authentication provider: nothing to configure in Netlify environment variables.
- Role selection stays a simulation; all data is synthetic and lives in the visitor's localStorage.

## Changes

- `netlify.toml`: build command, `dist` publish directory, Node 24, basic security headers, long cache for hashed assets.

## Acceptance criteria

- Production deploy (not a draft/preview URL) on `*.netlify.app` over HTTPS.
- URL opens in a private window without a Netlify login.
- One journey works end to end on the published build.
- FEATURES.md reviewed: hosting does not change product behavior.

## Result (2026-11-15)

- Production URL: https://doroboty-ai-pilot-q42.netlify.app (Netlify project `doroboty-ai-pilot-q42`, deployed with `netlify deploy --prod --build`).
- The team default "Netlify team login" visitor protection returned 401 for every deploy; the owner limited it to non-production deploys in the Netlify UI.
- Checked after that change: `/` and `/cv/*.pdf` return 200 without a login, and the security headers from `netlify.toml` are present.
- Journey walked in the browser on production: home → offers → AI Product Manager → persona Anna Kowalska → application form (consent validation shown) → submitted → listed under "Moje aplikacje" as "Aplikacja wysłana". No console errors. Offers list checked at a 375 px mobile width.
- FEATURES.md reviewed: hosting does not change product behavior, so it was not updated.
- `./scripts/verify` was not run for this config-only change.
