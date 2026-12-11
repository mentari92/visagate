# VisaGate

Pre-submission visa document audit agent. Upload (or load a sample of) a visa packet — flight PNR, hotel bookings, employer leave letter, cover letter, bank statement — and VisaGate plans the audit, extracts evidence-backed facts with AI, verifies them against the sources, converts the bank balance with live FX, cross-checks everything in code, and drafts the fix emails. Nothing is exported until the applicant approves.

Hackathon track: **PS-04 · Open innovation**.

## Try it

No login. Click **Sample A / B / C** to load a packet and run the agent in one click, or paste/upload your own documents (TXT, PDF, JPG, PNG).

| Sample | What it shows |
|---|---|
| A — Schengen, 3 red flags + blurred bank | gap night, leave letter 3 days short, name mismatch, unbooked Brussels, **Needs Manual Check** on a blurred balance → enter the balance → instant re-run |
| B — Clean packet | 0 findings, `READY TO SUBMIT`, 100/100, live INR→EUR check |
| C — Jakarta → Paris | live IDR→EUR conversion, insufficient-funds red flag |

Toggles in the UI simulate an **FX API outage** and an **AI extractor outage** so the recovery paths can be seen live.

## How the agent works

```
plan → extract → self-verify → FX → cross-check → (human confirmation gate) → export
```

| Step | Tool | Notes |
|---|---|---|
| Extract | AI (OpenRouter / Gemini / DeepSeek / Groq via `functions/api/extract.ts`), zod-validated | falls back to a deterministic parser if the AI is down, unconfigured, or returns schema-invalid output |
| Self-verify | `src/core/verify.ts` | evidence quotes must appear in the source text; a bank balance whose digits are not in the statement is **rejected** (stops a model from "filling in" blurred digits) |
| FX | [frankfurter.dev](https://frankfurter.dev) | API converts the amount (the unit rate is too coarse for INR/IDR); on failure a clearly marked `degraded` reference rate is used |
| Cross-check | `src/core/rule-engine.ts` | dates, names, cities, leave coverage and funds are computed in TypeScript, never by the model |
| Gate | `ResultPanel` | copy / download stay disabled until the applicant approves |

Safe failure: an unreadable balance never becomes a number — it becomes `NEEDS MANUAL CHECK`, with an input to supply the verified value and an instant re-run (cached extraction, no AI call).

Memory: language, region and a non-sensitive history (applicant name, status, score, provider) persist in `localStorage`. Documents, passport numbers and balances are never stored.

## Eval suite

`npm run eval` runs 9 end-to-end scenarios (mocked FX endpoint, deterministic, offline):

| # | Scenario | Result |
|---|---|---|
| S1 | Gap night, leave mismatch, name mismatch, unbooked city, blurred balance not guessed | pass |
| S2 | Clean packet → `READY_TO_SUBMIT`, 100/100, live-FX verified | pass |
| S3 | Insufficient IDR funds judged on the converted EUR amount | pass |
| S4 | Manual balance re-run without re-extracting | pass |
| S5 | FX outage → degraded fallback rate, still completes | pass |
| S6 | AI outage → deterministic fallback | pass |
| S7 | Model-invented balance for blurred digits is rejected | pass |
| S8 | Schema-invalid AI output is treated as failure | pass |
| S9 | Scanned document with no AI is never guessed | pass |

`npm test` additionally covers the `/api/extract` function (provider fallthrough, no scans sent to text-only models).

## Run locally

```bash
npm install
npm run dev          # UI only; AI extraction falls back to the deterministic parser
cp .dev.vars.example .dev.vars   # add at least one provider key
npm run dev:pages    # UI + /api/extract on Cloudflare Pages Functions
```

Provider order: OpenRouter → Gemini → DeepSeek → Groq (the last two are text-only and are skipped when the packet contains a scan or PDF). Keys live only in server-side env vars (`.dev.vars` locally, Pages → Settings → Environment variables in production).

## Deploy

```bash
npx wrangler login
npm run deploy
```

Then add the provider key(s) as Pages secrets.

## Limits

- Daily-funds figures (€100/day Schengen etc.) are guideline values, not legal advice; consulates differ.
- UI chrome is in English / Bahasa Indonesia / Hindi; findings and embassy-facing drafts are generated in English on purpose.
- `/api/extract` has no rate limiting; add Cloudflare rate-limit rules before sharing the URL widely.
