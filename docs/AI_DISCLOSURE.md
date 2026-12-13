# AI Disclosure Statement

## Models used at runtime

All runtime models are open-weight and called through **Groq's free tier** (no card, no paid credits). The same code
runs fully local with Ollama (see README), with no API at all.

| Model | Provider · plan | Role in SignalCheck | Calls per run (8 interviews) |
|---|---|---|---|
| `openai/gpt-oss-20b` (open-weight, Apache 2.0) | Groq · free tier | Sorter agent (labels statements), Coach agent, Pattern agent, Guide agent | 8 Sorter (more if a transcript is split into chunks) + 1 Coach + 1 Pattern; Guide 1 per request |
| `openai/gpt-oss-120b` (open-weight, Apache 2.0) | Groq · free tier | Skeptic agent (one call per hypothesis); third reader in three-reader mode | 3 (one per hypothesis); +8 in three-reader mode |
| `qwen/qwen3.8-27b` (open-weight) | Groq · free tier | Second reader in three-reader mode; fallback model when the first is rate limited | 0 by default; +8 in three-reader mode |
| `whisper-large-v3-turbo` (open-weight, MIT) | Groq · free tier | Speech to text for uploaded recordings (optional) | 1 per recording |

## Tokens and calls per run (measured)

Measured with `scripts/accuracy.mjs` on the 8 demo interviews and 3 hypotheses. Full numbers in `ACCURACY.md`.

| Mode | Model calls | Tokens per run | Agent time |
|---|---|---|---|
| One reader (default) | 13 | 22,515 on average (21,158–23,292, 5 runs) | 85 s (68–98 s) |
| Three readers (optional) | 29 | 49,558 on average (3 runs) | 207 s (184–222 s) |
| Interview guide | 1 | 893 (3 runs) | 0.8–1.1 s |
| Speech to text | 1 per recording | billed per audio second, not tokens | 26 s of audio → 0.4–1.0 s |
| Saved sample run (no key) | 0 | 0 | instant |

Cost to a founder: **€0** on the free tier. For reference only, at Groq's paid on-demand prices (reported
December 2026: gpt-oss-20b $0.17 / $0.36 and gpt-oss-120b $0.33 / $0.71 per million input / output tokens) one
default run (≈ 22,500 tokens) would cost about $0.006.

## What is not AI

Everything that produces a number or a pass/fail is plain TypeScript: the personal-data scrubber, the quote checker,
the speaker guard, the leading-question checker, the three-reader vote, the pattern grounding check, evidence counting,
and the confidence formula `(support + 1) / (support + contra + 2)`.

## AI used to build SignalCheck

| Tool | Provider · plan | Used for |
|---|---|---|
| Claude Code (Claude models) | Anthropic | AI coding assistant: writing and reviewing code, the synthetic demo interviews, documentation drafts and the architecture diagram. Every part was reviewed by the team. Not used at runtime |

Other tools (not AI): Next.js, React, Zod, Google Fonts (Inter, Playfair Display), eSpeak NG (synthetic test audio,
generated locally), Google Chrome headless (rendering the diagram).

No API key or credential appears in the repository, the video or the documentation. `.env.local` is git-ignored.
