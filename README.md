# VisaGate

Find the gap before the consulate does. VisaGate lines up a visa packet (flight, hotel bookings, employer leave letter, cover letter, bank statement) on one timeline, checks names, cities and money, converts the bank balance with live exchange rates, and drafts the emails that fix what it finds. Nothing is copied or exported until the applicant approves.

Hackathon track: PS-04, Open innovation.

Live: https://visagate.mentarich.com (backup: https://visagate-5z4.pages.dev)

![VisaGate result for Sample A: the packet on one timeline, with five numbered findings](docs/screenshots/result.png)

Landing page: [docs/screenshots/landing.png](docs/screenshots/landing.png). Phone layout: [docs/screenshots/result-mobile.png](docs/screenshots/result-mobile.png).

## Try it

No login. Run Sample A, B or C from the page, or paste or upload your own documents (TXT, PDF, JPG, PNG).

| Sample | What it shows |
|---|---|
| A, Schengen trip with problems (Lagos to Amsterdam and Paris) | a night with no hotel, a leave letter 3 days short, a misspelled name on the ticket, an unbooked Brussels, and a blurred naira balance the agent will not guess. Enter the balance and the check runs again instantly; naira is not on frankfurter.dev, so the second rate source answers |
| B, A clean packet (Dubai to Zurich) | nothing to fix, with a dirham balance converted to EUR |
| C, Jakarta to Paris | a balance written as `Rp 8.500.000,00` converted to EUR through frankfurter.dev, funds below the daily guideline |

Two switches on the page pretend the exchange rate service or the AI reading step has failed, so the recovery paths can be seen live. The page itself is available in English, Bahasa Indonesia and Hindi. Findings and the emails stay in English because they are meant for hotels, employers and embassies.

## How the agent works

```
plan, read, check its own reading, convert the balance, compare everything, approval gate, export
```

| Step | Tool | Notes |
|---|---|---|
| Read | AI (OpenRouter, Gemini, DeepSeek or Groq through `functions/api/extract.ts`), validated with zod | falls back to a deterministic parser when the AI is down, unconfigured, or returns output that fails the schema |
| Check its own reading | `src/core/verify.ts` | evidence quotes must appear in the source text. A balance whose digits are not in the statement is rejected, which stops a model from filling in blurred digits |
| Convert | [frankfurter.dev](https://frankfurter.dev), then [currency-api](https://github.com/fawazahmed0/exchange-api) | frankfurter.dev (about 30 currencies) converts the amount first, because its unit rate is too coarse for IDR and INR. Any other currency, from any country, goes to currency-api (about 340 currencies, no key). If both are down, a backup reference rate for a few common currencies is used and marked as such; for the rest the check asks you to convert by hand |
| Compare | `src/core/rule-engine.ts` | dates, names, cities, leave coverage and funds are computed in TypeScript, never by the model |
| Timeline | `src/core/timeline.ts` | the same extracted facts become the chart, so every red mark points at a real finding |
| Gate | `src/components/ResultView.tsx` | copying and the report download stay locked until the applicant approves |

Safe failure: an unreadable balance never becomes a number. It becomes a "Needs you" finding with a field to enter the verified value, then an instant re-run that reuses the earlier reading and makes no AI call.

Memory: language, region and a non sensitive history (name, status, score) are kept in `localStorage`. Documents, passport numbers and balances are never saved in the browser.

Privacy: VisaGate does not store documents. The AI reading step sends them to OpenRouter and the model provider behind it. Free models can log prompts, so use a paid model (set `OPENROUTER_MODEL`) for real passports and bank statements.

Limits: `/api/extract` allows 12 AI reads per 10 minutes per IP address (a counter in the Cloudflare edge cache, `functions/api/_rate-limit.ts`), and the OpenRouter key has a hard $1 spend cap.

## Design

The design lives in `design/visagate.pen` (open it with [pen.dev](https://pen.dev)) with PNG exports in `design/exports/`. Two palettes are kept side by side as themes: Plum (shipped) and Rose Wine. The chart, the stamp and the gate band are the identity; red marks only real problems and green only real passes. Fonts are Bricolage Grotesque and Plus Jakarta Sans.

## Tests

`npm test` runs everything, `npm run eval` runs the agent eval only.

| # | Eval scenario | Result |
|---|---|---|
| S1 | Gap night, leave mismatch, name mismatch, unbooked city, blurred balance not guessed | pass |
| S2 | Clean packet is ready, 100 out of 100, live rate verified | pass |
| S3 | Insufficient IDR funds judged on the converted EUR amount | pass |
| S4 | Manual balance re-run without reading again | pass |
| S5 | Exchange rate outage gives a backup rate and still completes | pass |
| S6 | AI outage falls back to the deterministic parser | pass |
| S7 | A balance invented for blurred digits is rejected | pass |
| S8 | Schema invalid AI output is treated as a failure | pass |
| S9 | A scanned document is never guessed when no AI is available | pass |

Plus 4 timeline tests (columns of the gap night, the short leave letter, the unbooked city, the funds bar), 5 tests of `/api/extract` (provider fallthrough, model chain, rate limit, scans never sent to text only models), and unit tests for currency detection, amount parsing (`Rp 8.500.000,00`, `3,80,400`, `5,800.00`) and the second rate source (a currency frankfurter.dev does not list, the mirror, a total failure).

## Run locally

```bash
npm install
npm run dev          # UI only; the AI step falls back to the deterministic parser
cp .dev.vars.example .dev.vars   # add at least one provider key
npm run dev:pages    # UI and /api/extract on Cloudflare Pages Functions
```

Provider order: OpenRouter, Gemini, DeepSeek, Groq. The last two are text only and are skipped when the packet contains a scan or PDF. OpenRouter tries a comma separated list of models in order; the default is `meta/muse-ember-1.1:free`, then `openrouter/free`, then the cheap paid `google/gemini-2.5-flash-lite`, so a rate limited free model never blocks a user. Keys live only in server side variables (`.dev.vars` locally, Pages settings in production).

## Deploy

```bash
npx wrangler login
npm run deploy
```

Then add the provider key as a Pages secret.

## Limits

- Daily funds figures (100 EUR a day for Schengen and so on) are guidelines, not legal advice. Consulates differ.
- `/api/extract` allows 12 AI reads per 10 minutes per IP address. The counter lives in the edge cache of each Cloudflare data centre, so it is approximate, not global.
- Quotes under "Found in" come from your documents. Dates are shown as 13 Mar 2027, and everything else, hyphens included, is as your document wrote it.
- Photos must be JPG, PNG or PDF, up to 4 MB each. HEIC photos from an iPhone should be exported as JPG first.
- The funds guideline covers five destination groups (Schengen, UK, Japan, US, other). The bank balance can be in any currency.

## Built with

| Part | What |
|---|---|
| App | React 19, TypeScript, Vite, Tailwind CSS 4, zod (schemas and checking the model's output) |
| Server | Cloudflare Pages and one Pages Function (`functions/api/extract.ts`), wrangler |
| AI models | OpenRouter: `meta/muse-ember-1.1:free`, `openrouter/free`, `google/gemini-2.5-flash-lite`. Gemini, DeepSeek and Groq are optional direct providers |
| Exchange rates | [frankfurter.dev](https://frankfurter.dev) and [currency-api](https://github.com/fawazahmed0/exchange-api) |
| Tests and checks | vitest, oxlint, TypeScript |
| Fonts | Bricolage Grotesque and Plus Jakarta Sans through Fontsource |
| Design | pen.dev (`design/visagate.pen`) |

## How AI coding assistants were used

This is a solo entry. I planned the idea before the hackathon started (notes written on 11 Dec, before kickoff); the code was written after the start, and the commit history begins on 11 Dec at 23:38 WITA.

Most of the code, tests, copy and deployment steps were written by Claude (Anthropic) through the omp coding agent, working in my project folder while I directed it. My part: choosing the problem and the product rules (the AI reads, code decides, nothing is exported without approval), choosing the design direction, deciding the privacy wording and the sample documents, trying the live app with made up documents, and deciding what to change. The agent proposed and wrote the implementation, ran the type checks and tests, and deployed to Cloudflare. No image generator was used; the design was made in pen.dev.

The AI inside the product is separate from this: it only reads the documents (`functions/api/extract.ts`), and everything it returns is validated and checked in code before any finding is shown.
