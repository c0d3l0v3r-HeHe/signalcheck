# Architecture

SignalCheck is one Next.js app. The browser holds all state (nothing is stored on the server). Three API routes call
free models on Groq; everything that counts, checks or decides a number is plain code.

![Architecture diagram](architecture.png)

```mermaid
flowchart TB
  subgraph F["Founder (browser)"]
    C1["1 Commit<br/>hypotheses + kill criteria<br/>(locked)"]:::human
    G["Interview guide<br/>Guide agent + leading-question check"]
    A["Recording? Whisper<br/>founder confirms who said what"]:::human
    C2["2 Interviews<br/>.txt / paste / audio"]
    C3["3 Gut check<br/>(locked before analysis)"]:::human
    C5["5 Review evidence<br/>accept / reject / relabel"]:::human
    C6["6 Gut vs evidence<br/>+ confidence across rounds"]
    C7["7 Decide · retire · pick patterns<br/>→ decision log, next round"]:::human
  end

  subgraph P["/api/analyze (streams progress as NDJSON)"]
    S0["Scrub personal data"]:::code
    S1["Sorter agent<br/>gpt-oss-20b<br/>(or 3 readers: gpt-oss-20b, qwen3.8-27b, gpt-oss-120b)"]:::ai
    S2["Quote checker + speaker guard<br/>+ majority vote if 3 readers"]:::code
    S3["Skeptic agent<br/>gpt-oss-120b, one per hypothesis"]:::ai
    S4["Coach agent<br/>gpt-oss-20b"]:::ai
    S5["Pattern agent<br/>gpt-oss-20b → code keeps only patterns<br/>citing real cards from 2+ interviews"]:::ai
  end

  K["Counting + confidence (code)<br/>lib/scoring.ts · lib/rounds.ts<br/>(s+1)/(s+c+2)"]:::code
  FB["Busy provider → fallback model,<br/>then saved sample run (demo) with a notice"]:::code

  C1 --> G --> C2
  A --> C2
  C2 --> C3 --> S0 --> S1 --> S2
  S2 --> S3 & S4 & S5
  S3 & S4 & S5 --> C5 --> K --> C6 --> C7
  C7 -. "next round: kept hypotheses (same bar) + tested patterns" .-> C1
  S1 -. "429 / 5xx" .-> FB

  classDef human fill:#e4f4ea,stroke:#14804a,color:#0b0b0c
  classDef ai fill:#e8eefb,stroke:#2f5bd3,color:#0b0b0c
  classDef code fill:#f7f7f6,stroke:#8a8a90,color:#0b0b0c
```

Green = human checkpoint (4 in every run, plus speaker confirmation for audio), blue = model call, grey = plain code.

## Components

| Piece | File | Model or code | What it does |
|---|---|---|---|
| Personal-data scrubber | `lib/text.ts` | code | Speaker names, emails, links, phone numbers → placeholders before any model sees the text |
| Sorter agent | `lib/pipeline.ts` | `openai/gpt-oss-20b` | One call per interview: extracts statements, labels them (Mom Test), links them to hypotheses |
| Three readers (optional) | `lib/pipeline.ts` `mergePasses` | 3 models + code | Same Sorter prompt on three different models; code keeps a line only if 2 of 3 found it, and takes the majority label and links |
| Quote checker | `lib/text.ts` `verify` | code | Drops any quote not found word for word; takes line number and speaker from the transcript, never from the model |
| Speaker / open-question guard | `lib/pipeline.ts`, `lib/questions.ts` | code | Evidence must be the interviewee's words; "leading question" must be the interviewer's and must match a leading pattern |
| Skeptic agent | `lib/pipeline.ts` | `openai/gpt-oss-120b` | Strongest honest case against each hypothesis, what would change its mind, next questions |
| Coach agent | `lib/pipeline.ts` | `openai/gpt-oss-20b` | Rewrites the founder's leading questions as past-behaviour questions |
| Pattern agent | `lib/pipeline.ts` | `openai/gpt-oss-20b` + code | Proposes up to 3 behaviours no hypothesis covers; code discards any that do not cite real cards from 2+ interviews |
| Guide agent | `lib/pipeline.ts` `runGuide` | `openai/gpt-oss-20b` + code | Interview questions per hypothesis; code removes any question that fails the leading-question rules |
| Question checker | `lib/questions.ts` | code | Instant check of the founder's own questions (no model) |
| Speech to text | `lib/llm.ts` `transcribe` | `whisper-large-v3-turbo` | Timed segments; the founder assigns speakers and fixes words |
| Counting | `lib/scoring.ts` | code | Strong evidence per hypothesis from the founder's reviewed cards |
| Confidence across rounds | `lib/rounds.ts` | code | (support + 1) / (support + contra + 2); patterns never count the round that found them |
| Model client | `lib/llm.ts` | code | JSON validation with one corrective retry, waits on the provider's reset headers, switches to a second model after 4 waits, logs every call |

## Reliability features

- **Grounding:** a model can never put words in an interviewee's mouth: unverifiable quotes are rejected and listed.
- **Validated output:** every model reply is parsed with a Zod schema; invalid JSON gets one corrective retry, then fails clearly.
- **Rate limits:** the client reads Groq's `retry-after` / `x-ratelimit-reset-tokens` headers and waits; after 4 waits it switches to another model with its own budget; the founder sees each wait live.
- **Busy provider:** if the live run still fails for the demo startup, the app replays the saved sample run through the same checker and counter and says so on screen and in the decision log.
- **Real progress:** `/api/analyze` streams one event per finished model call, so the progress bars show actual work.
- **Reproducible measurements:** `scripts/accuracy.mjs` reruns the pipeline and compares with the planted answer key.
