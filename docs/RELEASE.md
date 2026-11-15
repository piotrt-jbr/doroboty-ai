# Release and recovery runbook

Short operational guide for publishing this prototype as a static site. It covers what to check before and right after a release, how to go back to a previous version and who reacts when something breaks. The readiness evidence lives in [production-readiness.html](production-readiness.html).

## What is released and for whom

- **Audience:** AIPH3 course participants and people testing the prototype. Not the public DoRoboty.ai portal.
- **Owner and incident contact:** Piotr Twardawa (project owner). Participants report problems through the course channel.
- **Artifact:** the static `dist/` folder produced by `npm run build` from a known Git commit. There is no server, database, API key or analytics; all scenario data stays in each visitor's browser (`localStorage`). See [SECURITY.md](SECURITY.md).
- **Hosting:** any static file host (the provider is chosen in the deployment step). `vite.config.ts` uses `base: "./"` and the app uses hash routes (`#/oferty/...`), so no server rewrite rules are needed and the site works from a sub-path.

## Before publishing

1. Start from a clean, committed tree and note the commit (`git rev-parse --short HEAD`).
2. `npm ci` then `./scripts/verify` (same as `npm run check`). Every step must pass, including the 34 Playwright browser tests.
3. Publish the `dist/` folder built from that commit. Never publish a build from uncommitted changes.

## Smoke check right after publishing (about 5 minutes)

Open the published address in a private browser window and confirm:

1. The home page loads with the illustration and job categories.
2. `#/oferty` lists offers; filters and search react.
3. An offer page opens; refreshing the browser on that deep link still shows the same offer.
4. As a candidate persona, open an offer, save a draft and submit an application.
5. As the employer persona, the submitted application is visible and a decision can be recorded; it survives a page refresh.
6. Settings: export downloads a JSON file; "Resetuj scenariusz" asks for confirmation.
7. A sample CV PDF opens (`cv/` folder) and `case/baseline.csv` downloads.
8. Browser developer tools → Network: no requests to external domains; Console: no red errors.

If any step fails, roll back (below) and record what failed.

## Rolling back to a working version

A source rollback is enough because the release changes no server data.

1. Identify the last commit whose release passed the smoke check.
2. Use the hosting provider's "redeploy previous deployment" feature, or check out that commit, run `npm ci && npm run build` and publish its `dist/`.
3. Repeat the smoke check.

Visitors' browser data is not affected by a rollback. If a future release changes the saved-data format (`stateSchema` or the `doroboty.prototype.v1` key), plan that change separately: older versions reject unknown data versions and keep the unreadable save untouched.

## Recovering service

| Symptom                                   | Action                                                                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Site down or broken for everyone          | Check the hosting status/deploy log; redeploy the last good release.                                                          |
| One participant sees broken or stale data | Ask them to export data in Settings (if possible), then use "Resetuj scenariusz" or clear site data, and import a valid file. |
| Saved data cannot be read                 | The app keeps the original save untouched and offers download; import a valid export or reset the scenario.                   |

## Where to look for errors

The app intentionally sends nothing (including errors) to external services. Problems surface through:

- the hosting provider's build and deployment logs and access statistics,
- the browser console and Network panel during the smoke check,
- participant reports in the course channel, routed to the owner.

This is an accepted level of monitoring for a teaching prototype with synthetic data. Revisit it before any use with real users or real data.
