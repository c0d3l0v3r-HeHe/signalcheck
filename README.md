# SignalCheck

An AI agent for customer discovery. It reads a founder's interview transcripts, separates real evidence (what people did,
the workarounds they use, the money and time they spent) from polite noise (compliments, "I would…", opinions), and shows
where the founder's gut and the evidence disagree. The founder makes every decision.

Built for the AI Agents for Founders Challenge (HETIC 2026). Demo data is synthetic.

## The flow

| Step | Who | What happens |
|---|---|---|
| 1 Commit | **Founder** | Hypotheses + kill criteria, locked before any analysis (carried hypotheses keep their bar in later rounds) |
| 2 Interviews | Founder | Optional interview guide (Guide agent, leading questions removed by code) and instant check of your own questions. Upload or paste transcripts, or upload a recording: Whisper transcribes, **you confirm who said each line** |
| 3 Gut check | **Founder** | Confidence per hypothesis, locked before the analysis appears |
| 4 Analyse | Agents + code | Scrub personal data → Sorter agent (one model, or three readers with a 2-of-3 vote) → quote checker → Skeptic, Coach and Pattern agents. Progress is streamed live |
| 5 Review | **Founder** | Accept, reject or relabel every evidence card; each links to its source line; reader disagreements first |
| 6 Reveal | Code | Gut vs evidence vs the founder's own bar, plus confidence across rounds, counted from the reviewed cards |
| 7 Decide | **Founder** | Keep going / more interviews / change direction, with a reason; retire hypotheses; pick untested patterns for the next round; export the decision log; start round 2 |

**Rounds.** Confidence per hypothesis = (support + 1) / (support + contra + 2), counted by code from interviews with
strong evidence across all rounds. Patterns the Pattern agent finds start untested at 50% and are only counted from the
next round on. The demo startup has a synthetic round 2 (6 interviews) to show this.

Models only read and sort. Plain code (`lib/text.ts`, `lib/scoring.ts`) removes personal data, verifies every quote word
for word, and does all counting.

## Keys

Only one key is needed. Create `.env.local` in this folder:

```
LLM_API_KEY=gsk_your_groq_key_here
```

Get it free at https://console.groq.com/keys (no card needed). The defaults in `.env.example` already point to Groq and
to the open-weight models `openai/gpt-oss-20b` (Sorter, Coach) and `openai/gpt-oss-120b` (Skeptic).

A live run of the 8 demo interviews takes about 70–100 s and ~22.5k tokens (13 model calls; measured in
[docs/ACCURACY.md](docs/ACCURACY.md)). Long transcripts are split into chunks of ~12,000 characters so each request
fits the free tier. Groq's free tier allows
8,000 tokens per minute per model, so the client waits for the provider's reset time instead of failing; wait about a
minute between two back-to-back runs.

Without a key the app still works for the demo startup (both rounds and the interview guide): it replays a saved sample
run through the same quote checker and counter. If the free provider stays busy during a live demo run, the client
switches to a second model, and if that fails too, it replays the saved run and says so on screen and in the log.

Optional settings: `MODEL_ALT` (second reader and fallback, default `qwen/qwen3.8-27b`), `MODEL_WHISPER` (default
`whisper-large-v3-turbo`). Audio uploads are limited to 25 MB (Groq free tier).

**Fully local (no key, data never leaves the laptop)** with Ollama:

```
ollama pull gpt-oss:20b
```

```
LLM_BASE_URL=http://localhost:11434/v1
LLM_API_KEY=ollama
MODEL_FAST=gpt-oss:20b
MODEL_SMART=gpt-oss:20b
```

## Run

```
npm install
npm run dev
```

Open http://localhost:3210. The demo startup is at http://localhost:3210/app?demo=1.

## Deploy (free)

Import the repo on Vercel (Hobby plan), add `LLM_API_KEY` under Project → Settings → Environment Variables, deploy.
Never commit `.env.local`.

## Files

| Path | What |
|---|---|
| `app/page.tsx` | Landing page |
| `components/Workspace.tsx` | The 7-step app |
| `app/api/analyze/route.ts` | Runs the pipeline (or the saved sample run) |
| `lib/pipeline.ts` | Agent prompts and orchestration |
| `lib/llm.ts` | OpenAI-compatible client: JSON validation, retries on rate limits and bad JSON, call/token log |
| `lib/text.ts` | Personal-data scrubber and quote checker |
| `lib/scoring.ts` | Evidence counting from the founder's reviewed cards |
| `lib/demo.ts` | Synthetic demo startup, 8 + 6 interviews (two rounds), saved sample runs, demo interview guide |
| `lib/rounds.ts` | Confidence across rounds (code) |
| `lib/questions.ts` | Leading-question checker (code) |
| `app/api/guide/route.ts` | Interview guide |
| `app/api/transcribe/route.ts` | Speech to text (consent required, audio never stored) |
| `scripts/accuracy.mjs` | Accuracy runs against the planted answer key |

## Submission documents

| Document | |
|---|---|
| [docs/TIME_SAVED.md](docs/TIME_SAVED.md) | Time-Saved Report |
| [docs/ACCURACY.md](docs/ACCURACY.md) | Accuracy runs (5 × one reader, 3 × three readers) |
| [docs/HUMAN_JUDGMENT.md](docs/HUMAN_JUDGMENT.md) | Human Judgment section |
| [docs/RESPONSIBLE_AI.md](docs/RESPONSIBLE_AI.md) | Responsible AI section |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture diagram and components |
| [docs/AI_DISCLOSURE.md](docs/AI_DISCLOSURE.md) | AI Disclosure Statement |
| `DESIGN.md` | Design system and what was taken from the reference template |

## AI disclosure (draft)

- Runtime: `openai/gpt-oss-20b` and `openai/gpt-oss-120b` (open-weight, Apache 2.0) on Groq's free tier, or locally via
  Ollama. About `interviews + hypotheses + 1` model calls per run; tokens per run are shown in the app.
- Built with Claude Code (AI coding assistant).
