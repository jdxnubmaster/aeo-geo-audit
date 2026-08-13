# AEO/GEO Citation Readiness Audit

A small Next.js app that audits a live Callbox page for AI-answer
citation readiness (GEO/AEO) against a 14-element framework. Paste a
URL, click Run Audit — the server fetches the page directly (no browser
extension needed) and scores it with Gemini.

## How it works

- `app/api/fetch-page/route.js` — server-side fetch + HTML parsing
  (via `cheerio`). Extracts visible text, headings, schema.org types,
  meta tags, and image alt coverage. Runs on Vercel's server, so this
  works for anyone who has the deployed URL — no claude-in-chrome or
  browser extension required on the visitor's end.
- `lib/auditPrompt.js` — the 14-element GEO/AEO audit prompt, shared
  between the API route and kept in one place if you need to tune it.
- `app/api/audit/route.js` — sends the extracted page data to
  **Gemini 3.1 Pro Preview** (`gemini-3.1-pro-preview`) and returns the
  structured scorecard/findings/action-plan JSON.
- `app/page.js` — the UI: URL box, Run Audit button, tabs for
  Scorecard / Detailed Findings / Action Plan / Methodology.

## Push this to your repo

```bash
cd aeo-geo-audit
git init
git add .
git commit -m "Initial commit: GEO/AEO audit tool"
git branch -M main
git remote add origin https://github.com/jdxnubmaster/aeo-geo-audit.git
git push -u origin main
```

(If the repo already has a README/license from GitHub's own init, use
`git pull origin main --allow-unrelated-histories` first, resolve any
conflict, then push.)

## Deploy to Vercel

1. Go to https://vercel.com/new and import the `aeo-geo-audit` repo
   (same flow as your other `v0-callbox-*` projects).
2. Before the first deploy — or right after, in Project Settings →
   Environment Variables — add:
   - `GEMINI_API_KEY` = a real key from
     https://aistudio.google.com/apikey
3. Deploy. Vercel will detect Next.js automatically.
4. Once live, anyone with the URL can paste a Callbox page link and
   run the audit — no Claude account, no browser extension, no
   paste-box required on their end.

## Getting a Gemini API key

1. Go to https://aistudio.google.com/apikey and sign in with a Google
   account.
2. Click **Create API key**, either in a new or existing Google Cloud
   project (no billing account required for the free tier).
3. Copy the key (starts with `AIza...`) into Vercel's
   `GEMINI_API_KEY` environment variable.

**Important — key restriction deadline:** Google is phasing out
unrestricted API keys. Starting **September 2026**, the Gemini API
will reject requests from standard, unrestricted keys — only
"restricted" keys will keep working. On the AI Studio API Keys page,
open your key's settings and restrict it to the Generative Language
API before that date, or requests from this app will start failing.
Check https://ai.google.dev/gemini-api/docs/api-key for the current
migration guidance if this date has passed.

## Local development

```bash
npm install
cp .env.example .env.local   # then fill in your real key
npm run dev
```

Visit http://localhost:3000

## Model lifecycle note

This app is pinned to `gemini-3.1-pro-preview`. Google's Gemini 3.x
line is labeled "preview" in their own docs as of mid-2026, and prior
model generations (e.g. `gemini-2.5-pro`) have had fixed shutdown
dates announced with a few months' notice. Periodically check
https://ai.google.dev/gemini-api/docs/models for the current
recommended model ID and update `MODEL_ID` in
`app/api/audit/route.js` if this model is deprecated.

## Dependency security note

Pinned to `next@14.2.35`, the latest 14.x release, which patches the
known Server-Components DoS advisories (GHSA-mwv6-3258-q52c,
GHSA-5j59-xgg2-r9c4) that apply to this version line.

One further moderate advisory (GHSA-955p-x3mx-jcvp, CVE-2026-64643)
has no fix in the 14.x line — only 15.x/16.x are patched. Its
precondition is App Router **Server Actions** (`"use server"`) or
`"use cache"` functions; this codebase uses neither (verified via
`grep -rn "use server\|use cache"` returning no matches — only plain
Route Handlers in `app/api/*/route.js`), so this app is not exposed to
that specific issue as written. If you later add Server Actions or
`use cache` to this project, re-run `npm audit` and plan a 15.x/16.x
upgrade at that point.

Run `npm audit` periodically and re-check this note if you upgrade
Next.js — the advisory landscape moves fast.

## Notes

- The server-side fetch sends a descriptive User-Agent identifying
  itself as the Callbox GEO audit tool. Some sites/CDNs may still
  block server-side fetches (bot protection, geo-blocks, JS-only
  rendering) — if a page fails to fetch, the error message will say
  why (HTTP status or network error), rather than silently guessing.
- Pages that render their main content entirely client-side via JS
  (rare on Callbox's current WordPress stack, more relevant if/when
  the v0/Next.js frontend migration lands) may return thin server-side
  HTML. If that becomes a problem, swap the fetch in
  `lib/extractPage.js` for a headless-browser fetch (e.g. via
  `@sparticuz/chromium` + `puppeteer-core` on Vercel) instead of plain
  `fetch()`.
- Cost: every "Run Audit" click makes one Gemini API call. Keep an eye
  on usage in the Google AI Studio / Cloud console if this gets shared
  broadly.
- JSON reliability: the audit route requests
  `responseMimeType: "application/json"` from Gemini in addition to
  the JSON-only instruction in the prompt itself, and still runs a
  defensive parser (strips markdown fences, extracts between the
  outermost braces) before trusting the result. If a request comes
  back with "Could not parse a structured audit," it's almost always
  the model returning malformed JSON — retrying the same URL usually
  works.
