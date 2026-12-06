# AIPH certification v2: real AI for the project card (A) and "What the candidate wrote" (C)

## Intent

Certification v1 (tag `cert-v1`, https://doroboty-ai-pilot-q42.netlify.app) shows the candidate project card as a Wizard of Oz: card texts and the concrete/vague labels are hand-written in `project-cards.json`. Version v2 (branch `feature/karta-ai`, separate Netlify project `doroboty-ai-v2-cert`) makes the process real and testable end to end:

1. The candidate fills in the project card in the application form (one or two biggest projects: own scope, how they checked it works, what they did not do themselves, optional portfolio) and may use a writing assistant for the answer.
2. The recruiter opens the candidate record. Claude labels every card field as concrete or vague with a one-sentence reason and writes an interview question for each vague field. Block C shows the candidate's own text next to the submitted version after the assistant, with scope changes (e.g. "uczestniczyłam" → "wdrażałam") highlighted by Claude.
3. Different candidate input produces a different evaluation (the result is cached per exact input).

Decisions by the product owner (2026-12-06): model Claude Opus 5.5 (`claude-opus-5-5`), evaluation starts automatically when the recruiter opens the card, block C uses a writing assistant, separate Netlify project.

## Change of the frontend-only rule

`docs/tasks/frontend-only.md` states "no database, API, credentials or external runtime requests" and "AI and Match Scores are scenario simulations". v2 deliberately breaks this for two narrow server functions only:

- `netlify/functions/ocen-karte.mts` (`POST /api/ocen-karte`): card + own/final answer → labels, questions, scope changes.
- `netlify/functions/asystent-pisania.mts` (`POST /api/asystent-pisania`): answer + job title → polished answer.

Everything else stays frontend-only: state in versioned localStorage, hash routing, synthetic data, role selection as simulation. Match Score stays a scenario value. The API key lives only in the Netlify environment variable `ANTHROPIC_API_KEY`, set by the owner; it never reaches the browser bundle and is never logged. The participant baseline package (`npm run package:participant`) is not affected by this course-specific branch and must not be distributed from it.

## Safety and cost limits

- Input validated with Zod on the server (field lengths, at most two projects); free text is sent to the model as data inside tags, with a fixed system prompt and structured output (JSON schema), so the endpoint cannot be used as a general chat proxy.
- `max_tokens` capped, effort `low`; Netlify function rate limit per IP; no request/response bodies in logs (only status, duration, token counts).
- Monthly spend limit in the Anthropic Console is the owner's backstop.

## Fallback

If the function fails (no key, rate limit, timeout, refusal, invalid output) the UI never stays empty:

- seeded scenario application (Marek): prepared labels from `project-cards.json`;
- applications created in the browser: a transparent rule-based fallback (numbers, before/after comparison and named own actions count as concrete) marked "AI niedostępne: ocena awaryjna".

The badge always says which source produced the labels ("Ocenił Claude (claude-opus-5-5)" vs fallback).

## Acceptance criteria

- Candidate can fill in, save as draft and submit the project card; validation explains missing fields; existing saves without the new fields still load.
- Writing assistant proposes a new answer; candidate can accept or keep their text; the own text and the final text are stored in the application.
- Recruiter record shows AI labels, reasons, interview questions, concrete count, source badge and "Oceń ponownie"; candidate list shows the concrete count.
- Block C shows own vs submitted answer with highlighted scope changes, or states that the assistant was not used.
- Changing the candidate's text results in a new evaluation.
- With the function unavailable, the fallback is shown and labelled.
- `./scripts/verify` passes; FEATURES.md updated; checked on the deployed v2 site; v1 site and `cert-v1` untouched.

## Follow-up changes (owner feedback, 2026-12-06)

- The writing assistant's proposal is an editable text field: the candidate can correct it by hand before "Użyj propozycji". The submitted answer is the edited text; `generatedAnswer` keeps the assistant's original proposal.
- The current person is always visible: the public header button shows the name and a role label ("Kandydat" / "Pracodawca") instead of "Moje konto" (full name from 1024 px, first name below 768 px, role only from 768 to 1023 px and below 380 px; the accessible name is always "Moje konto: name, role"). The workspace top bar shows the name with the same role label.
- The writing assistant also receives the project card typed so far (started projects, no minimum lengths) and keeps the answer consistent with it, without claiming more than "own scope" or what the candidate gave to others in "what I did not do myself". The evaluation prompt treats facts taken from the card as consistent, not as scope inflation; inflation is a role bigger than the own text and the scope field, or claiming work given to others in notMine. Checked live: with the card the proposal cites the card's numbers and keeps the engineer's integration with the engineer (no scope changes flagged); a final text claiming the integration and the model choice gets three scope changes.
- The person picker shows recruiters first ("Rekruterzy") and everyone else below ("Kandydaci i pozostali"), as two visually distinct groups with role labels.
- The "Dla firm" link in the public header adapts to who is signed in: visitors see "Dla firm" (the employer entry used in the certification instructions), a signed-in candidate sees "Jako firma" (switch to the recruiter role, with a tooltip), a signed-in employer does not see it.
- Recruiter agreement with AI labels (recruiter feedback during step 1 and the pilot, target ≥ 80% agreement; step 0 itself is coded blind outside the app so the label does not anchor the answer): under each field labelled by Claude the recruiter answers "Tak, zgadzam się" or "Nie, to konkret/ogólnik"; clicking the chosen answer again withdraws it. Answers are kept in this browser under a separate key (`doroboty-ai-zgodnosc:v1`, outside the scenario state); the card shows agreement for this candidate and for all candidates plus the count of false "konkret" labels, and "Pobierz wyniki (CSV)" downloads them (semicolon-separated, BOM, for Polish Excel). A new candidate text is a new record. Shown only for real Claude labels, not for the fallback. The summary shows this candidate on one line and, on its own line, all rated candidates with their count and initials (full names on hover), with a note that answers are kept in this browser and the details are in the CSV. If "Oceń ponownie" changes an AI label, the verdict on the old label is dropped and the field asks again.
- Hidden entry links for certification reviewers, used only in the PDF instructions (the home page has no reviewer banner, so the product looks like the product): `#/start/rekruter` signs in as Karolina Wiśniewska and opens Marek Nowak's record with the AI card; `#/start/kandydat` signs in as Anna Kowalska and opens the AI Operations Specialist application form; any other value goes to the home page.

## Status

Done (2026-12-06), not committed yet (waiting for the owner's approval).

## Verification

- `./scripts/verify` passed: 29 unit tests, 36 e2e tests (AI routes mocked or returning 503 in e2e).
- Deployed to https://doroboty-ai-v2-cert.netlify.app (project `doroboty-ai-v2-cert`), key set by the owner, visitor protection switched off by the owner.
- Live check on the deployed site: candidate Anna filled in the card and used the writing assistant; the recruiter record showed "Ocenił Claude (claude-opus-5-5)", 2 of 3 fields concrete with an interview question for the vague one, and block C listed two scope changes introduced by the assistant.
- Different input, different result: the same card with a vague "own scope" field changed that field from concrete to vague with a new interview question (direct call to `/api/ocen-karte`).
- v1 site and tag `cert-v1` untouched.
