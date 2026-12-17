# SignReceipt — IRIS 5 Hackathon pack (built 2026-12-17)

## Status
- Azeriem registered 2026-12-17; portal showed $100 / 400 credits; secret key `signreceipt-hackathon` created and saved by him. Key never in chat/repo.
- Concept: confidence-gated ASL clinic/front-desk intake. Low-confidence or high-stakes phrases block export until signer verifies by tap, re-signs, or holds for interpreter.
- Scope guard: check-in, triage prep, accommodation request ONLY. Not diagnosis, not informed consent, not interpreter replacement.
- Honest name on export: **Signer-Verified English Check-In Summary (with ASL Timestamp Reference)**.

## Rules (from hackathon page screenshots 2026-12-17)
- Submit by Dec 31, 2026 11:59 PM ET = **Jan 1, 2027 11:59 AM WIB**. Entry final once submitted. One entry per person/team.
- Adults 18+, solo/team, Indonesia eligible (excluded: Brazil, Crimea, Cuba, Iran, North Korea, Russia).
- Prizes $5,000 / $1,500 / $1,000 cash, three winners, announced ~Jan 6 2027 at CES, no travel covered/needed.
- Must make meaningful use of Sign-Speak API; IRIS 5 encouraged. Working prototype live link free for judges through Jan 5, 2027. Demo video ≤3 min YouTube/Vimeo. Technical verification: repo/walkthrough/hosted demo checked against API usage.
- Judging: Impact on Deaf community 30%, Technical Implementation 25%, Innovation 20%, Accessibility/UX 15%, Demonstration 10%.
- Credit discrepancy: page says $100 free credit; portal banner confirmed $100 / 400 credits. Gemini claimed "100 free minutes" — NOT confirmed; trust portal. Budget as finite either way.

## Verified API facts (official docs fetched 2026-12-17)
Sources: docs.sign-speak.com (v1, updated 2026-12-16), legacy docs app.theneo.io/sign-speak, sign-speak.com/release-notes.
### v1 API — this is what the portal secret key uses
- Base `https://api.sign-speak.com/v1`, auth `Authorization: Bearer <secret>` (or X-API-Key). Secret keys server-side only; legacy unversioned keys do NOT work under /v1.
- `POST /v1/sign/translations` {model, input, hint?, response_format?} → always 202 queued; poll `GET /v1/sign/translations/{id}` until completed/failed/canceled. Idempotency-Key supported.
- Input forms: {file_id} (POST /v1/files, purpose before file), {url} https, or {data: base64, mime_type} ≤100 MB decoded. Media ≤4h.
- Models verified: iris.5.glimpse / glance / view / gaze (+ slr.4.md). Glance = balanced default; view best short-utterance BLEURT 80.7; gaze best long-form.
- Segments: {id (seg_...), start, end, text} timed spans. **Confidence: ONE whole-request 0–1 score, explicitly NO per-segment scores by policy**, not a calibrated probability, null if any segment unscored. ← Gemini per-region claim is legacy-only; gate redesigned for this.
- `hint` string verified (context/names/topic).
- Feedback verified v1: `POST /v1/feedback` {segment_id, rating: good|bad, correction?, comment?} → 201. Only own key's segments.
- Limits: 600 req/min default, input-seconds quota, 429 rate_limited/quota_exceeded. Results kept 30 days.
### Legacy API (different key type, do not mix)
- `POST https://api.sign-speak.com/recognize-sign` X-api-key header, {payload: base64, request_class: BLOCKING|BATCH, model, hint}; BLOCKING may downgrade to BATCH 202 {batch_id}; caption regions with start/stop, prediction, log-confidence exp(confidence)→0–1; feedback `POST /feedback/{id}` {rating: GOOD|BAD, correction}.
- Gemini claims verified in legacy, corrected for v1: endpoints, feedback shape, confidence granularity. Models/hint/base64/202 all real.
### Unverified (needs Day-0 live probe with real key, azeriem-gated)
- Actual latency/accuracy on 10–30s clinic clips; whole-confidence distribution; credit burn per clip; whether confidence returns non-null on short clips; payload ceiling under Vercel (demo cap set 3.5 MB client / ~5 MB base64 server).

## Architecture (this scaffold)
- `public/` static phone-first UI, zero build. Sample fixture mode = zero credits, labeled synthetic.
- `lib/gate.mjs` pure gate logic (copied to public/gate.mjs): classify green/amber/red, high-stakes locks (negation/number/date-duration/dosage/allergy/body-part → amber minimum), unknown confidence → amber, export blocked until verified/held, receipt lines + SHA-256.
- `api/recognize.js` Vercel proxy: env SIGN_SPEAK_API_KEY, iris.5.glance, domain hint, 202 poll ≤110s, per-IP daily live cap (SIGNRECEIPT_DAILY_LIVE_CAP, default 5), size cap. `api/feedback.js` forwards signer corrections (opt-in by action; sample segments skipped).
- Tap-first verify: confirm / Yes-No-Unsure-Today-3days-1week chips / re-sign / hold-for-interpreter; text edit optional.
- Privacy: no database, video only transits proxy to Sign-Speak, receipt hash local, held text = [UNVERIFIED — CONFIRM WITH QUALIFIED INTERPRETER].

## Quota shield
Sample mode default for judges; live cap per IP/day; clip ≤30s guidance + 3.5 MB cap; reserve credits for Jan 1–5 judging; never ship secret key to browser; publishable key NOT used.

## Day plan
- Dec 18: Day-0 probe (azeriem pastes key into Vercel env only, 2–3 short native clips, log confidence/latency/credit burn). Source licensed native ASL sample clips with attribution; never fake signing.
- Dec 19–20: deploy, live golden path, framing guide, error states.
- Dec 21–23: receipt polish, accessibility pass (icon+text not color-only, 48px targets), feedback proof.
- Dec 24–27: demo video ≤3 min (red gate hook), submission copy, repo README with real numbers.
- Dec 28–30: judge-mode test incognito/mobile, quota check, freeze. Submit Dec 30, buffer Dec 31.

## Kill criteria
- Confidence null/unreliable on short clips → pivot framing to high-stakes locks + dual-model disagreement (glimpse vs gaze) + interpreter handoff; do not promise open medical transcription.
- Accuracy poor on native clinic clips → narrow to structured check-in templates only.
- Credit burn >20% per test day → sample-fixture-first demo, live behind cap.
- Any pressure to claim interpreter replacement → refuse wording, keep scope guard.
