# AI Interview Coach

[![CI](https://github.com/charangoriparthi/ai-interview-coach/actions/workflows/ci.yml/badge.svg)](https://github.com/charangoriparthi/ai-interview-coach/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-5eead4.svg)](./LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Gemini](https://img.shields.io/badge/Google-Gemini-8e75ff?logo=googlegemini&logoColor=white)](https://ai.google.dev/)

> A voice-capable mock-interview web app. Pick a role and difficulty, answer
> **out loud** (or by typing), and get **rubric-based, structured feedback** on
> every answer — plus a final read on where you stand. Powered by Google Gemini,
> with a real **evaluation suite** that measures whether the scoring actually
> discriminates good answers from bad ones.

<p align="center">
  <img src="docs/screenshot.png" alt="AI Interview Coach — interview screen with a scored answer" width="760">
  <br>
  <em>Screenshot placeholder — add <code>docs/screenshot.png</code> (see <a href="docs/README.md">docs/README.md</a>).</em>
</p>

---

## Why this project

Most "AI wrapper" demos stop at *"prompt in, text out."* This one is built like
a product I'd actually ship:

- **Structured, schema-constrained output** — scores are validated and coerced,
  never trusted blindly.
- **A measurable quality bar** — an eval harness scores a labelled dataset with
  the real model and reports a **ranking-accuracy** metric, so "it works" is a
  number, not a vibe.
- **Voice as a first-class input** with a text fallback that always works.
- **A clean, testable architecture** — the AI SDK lives behind a single seam, so
  the whole app is unit-tested **without an API key or a network call**.

---

## Features

- 🎙️ **Voice answers** via the browser `SpeechRecognition` API, streamed live
  into an editable transcript. Always-available **text fallback** for
  unsupported browsers (e.g. Firefox).
- 🔊 **Questions read aloud** via `SpeechSynthesis` (toggleable, replayable).
- 🧭 **Role + difficulty selection** — Frontend / Backend / Full-Stack / Data
  Scientist / DevOps / Product Manager, each at junior / mid / senior, with
  calibrated prompts.
- 🧠 **Context-aware questions** — prior Q&A is fed back so questions don't
  repeat and can build on earlier threads.
- 📊 **Rubric-based scoring** — every answer is scored 0–10 on **Correctness,
  Depth, Clarity, Communication**, with written feedback, an ideal-answer
  pointer, a suggested follow-up, and an overall band.
- 📈 **Running session score** and an end-of-session **summary** (strengths,
  focus areas, per-question breakdown).
- ♿ **Accessible & polished** — labelled controls, visible focus rings, ARIA
  meters, a distinctive dark theme.

---

## Architecture

All AI calls happen **server-side** in Next.js route handlers; the
`GEMINI_API_KEY` is read from `process.env` and never reaches the browser.

```mermaid
flowchart TD
    subgraph Browser["Browser (Client Components)"]
        A[SetupScreen<br/>role + difficulty] --> B[InterviewApp<br/>state machine]
        B --> C[QuestionCard<br/>SpeechSynthesis]
        B --> D[AnswerPanel<br/>SpeechRecognition + text]
        B --> E[FeedbackCard / SummaryScreen]
    end

    subgraph Server["Next.js Route Handlers (Node runtime)"]
        Q["POST /api/interview/question"]
        S["POST /api/interview/score"]
    end

    subgraph Lib["lib/ (pure + service layer)"]
        P[prompts.ts<br/>pure builders]
        R[rubric.ts<br/>zod + responseSchema]
        I[interview.ts<br/>orchestration]
        G[gemini.ts<br/>the ONLY SDK seam]
    end

    B -->|fetch| Q
    B -->|fetch| S
    Q --> I
    S --> I
    I --> P
    I --> R
    I --> G
    G -->|@google/genai| GEM[(Google Gemini)]

    style GEM fill:#1b2236,stroke:#5eead4,color:#fff
    style G fill:#10162f,stroke:#a78bfa,color:#fff
```

**Why the `gemini.ts` seam matters:** it's the only module that imports
`@google/genai`. Every other module talks to Gemini through two functions
(`generateText`, `generateStructured`). That single seam is what lets the entire
app — route handlers included — be unit-tested by mocking one module, with **no
key and no network**.

### Project layout

```
ai-interview-coach/
├── app/
│   ├── api/interview/
│   │   ├── question/route.ts     # POST → { question }
│   │   └── score/route.ts        # POST → structured ScoredAnswer
│   ├── layout.tsx · page.tsx · globals.css
├── components/
│   ├── InterviewApp.tsx          # top-level state machine
│   ├── SetupScreen · QuestionCard · AnswerPanel · FeedbackCard · SummaryScreen
│   ├── hooks/useSpeechRecognition.ts · useSpeechSynthesis.ts
│   └── ui/ScoreBar.tsx · BandBadge.tsx
├── lib/
│   ├── gemini.ts                 # the ONLY @google/genai import
│   ├── rubric.ts                 # rubric + zod schema + Gemini responseSchema
│   ├── prompts.ts                # pure prompt builders
│   ├── interview.ts              # orchestration (question / score)
│   ├── session.ts                # end-of-session aggregation
│   ├── api-schemas.ts            # zod request validation
│   └── client-api.ts · speech-types.ts
├── scripts/
│   ├── eval.ts                   # `pnpm eval` — real-model quality harness
│   └── eval-dataset.ts           # labelled fixtures
├── tests/                        # vitest — runs with NO API key
└── .github/workflows/ci.yml
```

---

## Tech stack & rationale

| Choice | Why |
| --- | --- |
| **Next.js 15 (App Router)** | One framework for UI **and** the secure server boundary. Route handlers keep the API key server-side with zero extra infra, and it deploys to Vercel in one click. |
| **TypeScript (strict, `noUncheckedIndexedAccess`)** | The whole point is a *trustworthy* contract for AI output. Strict types + zod give end-to-end safety from the model's JSON to the rendered score. |
| **`@google/genai` (Gemini)** | The current unified Google Gen AI SDK. Gemini's **`responseSchema` + `responseMimeType: "application/json"`** gives schema-constrained JSON, which is far more reliable than parsing free-form text. Flash models are fast and free-tier-friendly. |
| **zod** | Validates **and coerces** the model's output — clamps out-of-range scores, repairs missing fields, rejects unknown bands — so a flaky model never breaks the UI. |
| **Vitest** | Fast, ESM-native unit tests. The AI seam is mocked, so tests are deterministic and run keyless in CI. |
| **Tailwind CSS** | A bespoke dark theme without hand-rolling a design system. |
| **Web Speech API** | Native, zero-dependency voice in/out, feature-detected with a text fallback. |

---

## Evaluation suite

There are **two layers** of testing, deliberately separated by whether they need
a real API key.

### 1. Unit tests — `pnpm test` (no key, deterministic)

36 tests covering the parts that must never regress:

- **Prompt builders** — role/difficulty calibration, no-repeat instructions,
  empty-answer handling.
- **Rubric validation & coercion** — clamps out-of-range scores, repairs
  missing prose, derives a band when the model omits or invents one, handles a
  missing `scores` object (a blank answer), and the schema/Zod agreement.
- **Score aggregation & session summary** — averages, strengths/weaknesses,
  band derivation.
- **Service + route handlers** — with `lib/gemini` mocked: happy paths, 400s for
  invalid input, 500s when the model layer throws, and empty-answer acceptance.

These run in CI on every push with **no `GEMINI_API_KEY`** set.

### 2. Real-model eval — `pnpm eval` (needs a key; skips cleanly without one)

This is the differentiator. `scripts/eval.ts` scores a **labelled dataset** of
**12 fixtures** (`scripts/eval-dataset.ts`) using the **real** scoring logic.
Each fixture is a hand-written `(role, difficulty, question, answer)` tuple
labelled `strong` (5), `mediocre` (2), or `weak` (5), spanning Frontend,
Backend, Data Science, and Product roles. The strong/weak answers are paired on
the **same question** so the comparison is apples-to-apples.

It then reports two metrics and a PASS/FAIL:

- **Separation** — the mean overall score of `strong` answers must exceed the
  mean of `weak` answers by at least **2.0 points** (on the 0–10 scale). This is
  the headline "the rubric discriminates" check.
- **Ranking accuracy** — across every same-question `(strong, weak)` pair, the
  fraction where the strong answer scored strictly higher. The pass bar is
  **≥ 80%**. *This is the accuracy number the eval reports.*

Sample output:

```
ID                      EXPECTED   OVERALL  BAND
────────────────────────────────────────────────────────────
fe-closure-strong       strong     8.x      Strong
fe-closure-weak         weak       1.x      Needs Work
be-index-strong         strong     8.x      Exceptional
…

Aggregate
────────────────────────────────────────────────────────────
  strong   mean overall : 8.xx
  mediocre mean overall : 5.xx
  weak     mean overall : 1.xx
  separation (strong−weak): 6.xx   (need ≥ 2.0)
  ranking accuracy        : 100%   (5/5 pairs, need ≥ 80%)

✓ PASS — the model reliably ranks strong answers above weak ones.
```

> Exact numbers depend on the model version and free-tier sampling, so they're
> not hard-coded here — run `pnpm eval` to reproduce them. The harness exits
> non-zero if the bar isn't met, so it can gate a release if you wire it into a
> keyed job. It is **not** in CI because CI has no key.

---

## Getting started

### Prerequisites

- **Node 20+** and **pnpm** (`npm i -g pnpm`).
- A free **Gemini API key** from **[Google AI Studio](https://aistudio.google.com/app/apikey)**
  (the free tier is plenty for this app).

### Setup

```bash
pnpm install

# configure your key
cp .env.example .env.local
#   then edit .env.local and set GEMINI_API_KEY=...

pnpm dev          # http://localhost:3000
```

### Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm start` | Run the production build |
| `pnpm lint` | ESLint (`next/core-web-vitals`) |
| `pnpm typecheck` | `tsc --noEmit` (strict) |
| `pnpm test` | Vitest — runs **without** an API key |
| `pnpm eval` | Real-model scoring eval (needs `GEMINI_API_KEY`) |

> **Voice tip:** `SpeechRecognition` works best in Chromium-based browsers and
> requires microphone permission over `https://` (or `localhost`). Everything is
> fully usable by typing if voice isn't available.

---

## Deploy to Vercel

1. Push this repo to GitHub and **Import** it in Vercel.
2. Vercel auto-detects Next.js — no custom build command needed
   (`pnpm build` / output handled by the Next.js preset).
3. Add an environment variable:
   - `GEMINI_API_KEY` = your key (mark it for Production + Preview).
   - *(optional)* `GEMINI_MODEL` = `gemini-2.5-flash` (the default).
4. Deploy. The API routes run as serverless functions on the **Node.js runtime**
   (set explicitly via `export const runtime = 'nodejs'`), so the Gemini SDK
   works out of the box and the key stays server-side.

---

## Engineering notes — what I focused on

- **Treat the model as untrusted I/O.** The model is asked for a strict shape
  via Gemini's `responseSchema`, but the response is still run through zod
  (`normalizeScore`) that clamps, repairs, and re-derives the band. The UI can
  never receive an out-of-range score or an unknown band.
- **One seam for the SDK = a testable app.** Putting `@google/genai` behind
  `lib/gemini.ts` meant I could unit-test the route handlers and service layer
  by mocking a single module — keyless, offline, deterministic. That's why CI is
  green without secrets.
- **Pure functions where it counts.** Prompt building, aggregation, and session
  summarisation are pure and unit-tested, so prompt iteration doesn't risk the
  scoring maths.
- **An eval that means something.** Anyone can claim an LLM "works." A labelled
  dataset + a separation/ranking metric turns that into a reproducible number,
  and a non-zero exit code makes it a gate, not a demo.
- **Voice without lock-in.** The speech hooks are feature-detected and additive;
  dictation lands in the same editable textarea, so the two input modes never
  fight and unsupported browsers degrade gracefully.

---

## Limitations & honest caveats

- Scoring is **AI-generated** and meant for practice, not a hiring signal.
- Free-tier Gemini has rate limits; the eval scores fixtures sequentially to
  stay within them.
- `SpeechRecognition` availability and accuracy vary by browser and accent;
  the text path is the reliable baseline.
- Sessions are in-memory (no persistence/auth) — intentional scope for a focused
  portfolio piece.

---

## License

[MIT](./LICENSE) © 2026 Charan Goriparthi
