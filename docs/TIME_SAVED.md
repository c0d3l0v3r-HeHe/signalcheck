# Time-Saved Report

**Task:** turning a round of customer-discovery interviews into a decision. For each hypothesis: what did people
actually do, does it meet the bar I set, and what should I ask next?

Each number below is labelled by where it comes from:

- **Measured**: timed by SignalCheck itself (`scripts/accuracy.mjs`, the in-app step clock, the API logs).
- **Derived**: calculated from a published rate (source given) and the size of a typical interview.
- **Yours to record**: the app measures it while you use it, so record it during your own demo run.

## Before: doing it by hand

A typical discovery interview lasts about 30 minutes. At a conversational 150 words per minute that is about **4,500
words** per transcript. A founder doing one round of **8 interviews** by hand:

| Step | Rate used | Source | Time for 8 interviews |
|---|---|---|---|
| Transcribe recordings (if not already automatic) | 4 h per audio hour (low end of 4–9 h) | York University research-methods course, "Processing your data" | **16 h** (derived) |
| Read every transcript once | 238 words per minute (adult silent reading, non-fiction) | Brysbaert (2019), *Journal of Memory and Language*, meta-analysis of 190 studies | 8 × 4,500 / 238 ≈ **2 h 31 min** (derived) |
| Code statements as evidence (Mom Test labels, links to hypotheses) | ≈ 1 min of coding per interview minute (measured range 0.75–1.52) | Focused-coding timing study of semi-structured interviews (Heidelberg, health services research) | 8 × 30 min ≈ **4 h** (derived) |
| Tally per hypothesis, compare with the bar, write up | not counted | – | – |
| **Total without transcription** | | | **≈ 6 h 30 min** |
| **Total with transcription** | | | **≈ 22 h 30 min** |

This baseline is conservative: it counts one reading pass and no write-up, and it assumes the founder codes as fast as a
trained researcher.

## After: with SignalCheck

| Step | Time | Source |
|---|---|---|
| Transcribe recordings | 26 s of audio transcribed in **0.4–1.0 s** (26–65× faster than real time); 4 h of audio ≈ 4–9 min of processing | Measured (Whisper turbo on Groq, 3 uploads: 1.04 s, 0.45 s, 0.37 s) |
| Confirm who said each line | the in-app clock records it on the Interviews step | Yours to record |
| Agents read, label, check and argue (8 demo interviews, 950 words) | **85 s** on average (68–98 s), of which most is waiting for the free tier's per-minute limit (3–6 waits per run) | Measured, 5 runs |
| Agents on 8 full-length interviews (≈ 36,000 words) | about **17–20 min, unattended**: ≈ 24 Sorter chunks × ≈ 5,500 tokens at the free tier's 8,000 tokens per minute. Faster on a paid plan or locally | Derived from measured tokens per chunk (4,149 prompt tokens for a 12,000-character chunk) |
| Founder review: cards to check instead of transcripts to read | **42–47 one-line statements** per run (mean 45), each linked to its source line | Measured, 5 runs |
| Founder review time, gut check, decisions | shown on the Decide step ("Your time in SignalCheck") and written into the decision log | Yours to record |

### What the founder reads

| | By hand | With SignalCheck (demo) |
|---|---|---|
| Material to read | 8 full transcripts (950 words in the demo; ≈ 36,000 words for real interviews) | **≈ 45 statements**, one line each, each linked to its source line |
| Quotes to verify | all of them, by searching the transcript | none: code already verified every quote word for word (unverifiable ones are listed as rejected) |
| Counting per hypothesis | by hand | done by code, live, as cards are accepted or rejected |
| Next questions | written by the founder | Skeptic and Coach suggestions + interview guide |

## Saving

| Scenario | Before | After (agents) | Founder time after |
|---|---|---|---|
| 8 transcripts already exist | ≈ 6 h 30 min of reading and coding | ≈ 17–20 min unattended | your review time (record it) |
| 8 recordings, no transcripts | ≈ 22 h 30 min | ≈ 25 min unattended (+ 4–9 min of transcription) | review + speaker confirmation (record it) |

The agents remove the reading and coding passes (≈ 6.5 h of founder attention per round of 8 interviews). What
remains for the founder is checking ≈ 45 labelled, pre-verified statements per round, which the app times.

**How to record your own number for the submission:** run the demo startup end to end while recording the video. The
Decide step shows "Your time in SignalCheck" per step, and the downloaded decision log includes the same line. Put that
number in the table above; it is a real measurement of a founder using the tool, not an estimate.

## What it does not save

SignalCheck does not shorten the interviews themselves, and it adds two short steps on purpose (commit and gut check,
under a minute each in our runs). Those are the point: they are where the founder's judgment is recorded before the AI
says anything.

## Sources

- Brysbaert, M. (2019). How many words do we read per minute? A review and meta-analysis of reading rate. *Journal of
  Memory and Language*, 109. Average silent reading rate for English non-fiction: 238 wpm.
- York University, "Processing your data in preparation for analysis" (research-methods course): manual transcription
  4–9 hours per hour of audio.
- Timing study of focused coding of semi-structured interviews across five health-services projects (Heidelberg;
  Thieme, DOI 10.1055/a-2512-8004): mean interview 36 min, mean coding time 32 min per interview, ratio 0.75–1.52.
- Groq rate limits for the free tier (console.groq.com): 8,000 tokens per minute per model for the models used.
