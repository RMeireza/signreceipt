# SignReceipt
Confidence-gated ASL front-desk check-in for the IRIS 5 Sign-Speak hackathon.
Uncertain or high-stakes phrases block export until the signer verifies by tap,
re-signs, or holds them for a qualified interpreter.
Check-in aid only — not diagnosis, consent, or an interpreter replacement.

## Run locally (sample mode, zero credits)
Open `public/index.html` via any static server, e.g. `npx serve public`.
Tap "Try sample clinic clip" — synthetic fixture, labeled, no API call.
Tests: `npm test` (8 gate tests).

## Deploy (Vercel)
1. Import this folder as a Vercel project (framework: Other, root = this folder).
2. Settings → Environment Variables: add `SIGN_SPEAK_API_KEY` = your Sign-Speak
   secret key (paste from password manager; never commit it).
   Optional: `SIGNRECEIPT_DAILY_LIVE_CAP` (default 5 live calls/IP/day).
3. Deploy. Live upload uses `api/recognize.js` proxy → Sign-Speak v1
   `POST /v1/sign/translations` (iris.5.glance, domain hint, 202 polling).
   Corrections forward via `api/feedback.js` → `POST /v1/feedback`.
4. Verify sample mode first, then ONE short live clip; check credit burn in portal.

## Honest limits
Sign-Speak v1 returns one whole-request confidence (no per-segment scores by
policy); the gate combines it with high-stakes term locks. Sample fixture
segment scores are synthetic and labeled. See BRIEF.md for verified API facts.
