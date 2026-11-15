# Q4.3 Event Scout: PostHog on the production build

## Intent

Record a pageview and a click from the production URL in PostHog (EU cloud).

## Changes

- `posthog-js` dependency; `src/lib/analytics.ts` initialised from `src/main.tsx`.
- Runs only when `VITE_PUBLIC_POSTHOG_KEY` is set at build time; host from `VITE_PUBLIC_POSTHOG_HOST` (default `https://eu.i.posthog.com`).
- `capture_pageview: "history_change"` so hash-route changes become `$pageview`.
- Autocapture: clicks on `a`/`button` only; ignores anything in `form` and `.ph-no-capture` (added to the application record that shows candidate data). Session replay masks all inputs.
- `src/vite-env.d.ts` types the env variables. FEATURES.md SYS-12.

## Hosting

Netlify project `doroboty-ai-pilot-q42` → Site configuration → Environment variables:
`VITE_PUBLIC_POSTHOG_KEY` (public project token, `phc_…`) and `VITE_PUBLIC_POSTHOG_HOST=https://eu.i.posthog.com`. Rebuild after changing them (Vite inlines them at build time).

## Acceptance criteria

- PostHog Activity shows `$pageview` and `$autocapture` from https://doroboty-ai-pilot-q42.netlify.app.
- No event payload carries typed values or application-record text.

## Result

- typecheck, lint, unit tests (27) and build pass; bundle contains the key only when the env var is set.
- 2026-11-15: deployed with `netlify deploy --prod --build` (env vars set in Netlify UI); production bundle contains the EU host and the project token.
- 2026-11-15 14:20: owner clicked "Zobacz rolę" on https://doroboty-ai-pilot-q42.netlify.app; PostHog Activity → Live showed `$pageview` and `$autocapture` from the production URL.
