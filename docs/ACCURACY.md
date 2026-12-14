# Accuracy runs

## Headline results

Measured on the live pipeline, 8 runs on Groq's free tier, scored against a 44-statement answer key:

| Outcome | Result |
|---|---|
| **Hypothesis verdicts correct after the founder's review** | **3 of 3, in all 8 runs** |
| Invented quotes that reach the founder | **0**: every quote not found word for word in the transcript is removed by code |
| Statements found (three readers) | **97.7%** recall, 94.2% precision |
| Leading questions found (three readers) | **8 of 8, every run** |
| Open questions wrongly flagged as leading | **0**, in every run |
| Evidence strength (strong / weak / leading) | **92.5–93.8%** correct |
| Run-to-run stability | token counts vary by under 4%; two single-reader runs gave identical results |

The agents do the reading and sorting; the founder's review step is where the last few judgement calls are made. The
numbers below show both parts.

## What was measured

The live pipeline on the 8 synthetic demo interviews and 3 hypotheses, compared with the planted answer key. Run on
13 Dec 2026 against Groq's free tier, temperature 0.

- **One reader (default):** 5 runs.
- **Three readers (label agreement):** 3 runs, using gpt-oss-20b, qwen3.8-27b and gpt-oss-120b with a 2-of-3 vote in
  code.

Reproduce with `node scripts/accuracy.mjs 5 1 docs/accuracy-1-reader.json` (app running, key set). The raw results are
in `accuracy-1-reader.json` and `accuracy-3-readers.json`.

## Answer key

The saved sample run, minus its planted mistakes:

- the invented quote is rejected by the quote checker;
- "everyone complains about it" is relabelled as an opinion.

That leaves **44 statements**:

- **8 leading questions**;
- **22 strong evidence** statements (past behaviour, workaround, spend);
- **14 weak** statements (compliment, hypothetical, opinion).

The correct hypothesis verdicts follow the founder's own kill criteria, which require evidence from the last 3 months:

| | Strong support (correct) | Bar | Verdict |
|---|---|---|---|
| H1: lose 3+ h a week chasing | I3 | 3 | below the bar |
| H2: already spend to get paid faster | I3, I4, I6 | 2 | meets the bar |
| H3: would switch tools for reminders | I6 | 3 | below the bar |

## Metrics

| Metric | Definition |
|---|---|
| Recall | Share of the 44 answer-key lines the Sorter extracted (matched by interview + line) |
| Precision vs key | Share of extracted statements that are in the answer key. Extra ones are not always wrong; the key is conservative |
| Exact label | Of the matched lines, share with exactly the answer-key label (7 labels) |
| Strength | Of the matched lines, share in the right class: strong, weak or leading question. This is what the counts use |
| Leading-question recall | Share of the 8 leading questions found |
| False leading | Open questions wrongly flagged as leading |
| Verdict before review | Hypotheses whose code-computed verdict (from the model's labels alone, before any founder review) matches the key |
| Verdict after review | The same, after the founder rejects the cards that fall outside their own time window |
| Rejected by checker | Model statements removed by code (quote not verbatim, wrong speaker, or found by only 1 of 3 readers) |

## Results

| Metric | One reader (5 runs) | Three readers (3 runs) |
|---|---|---|
| Recall | **90.9%** ± 3.5 (84.1–93.2) | **97.7%** ± 3.2 (93.2–100) |
| Precision vs key | 89.8% ± 1.1 | 94.2% ± 0.8 |
| Exact label | 82.5% ± 1.1 (80.5–83.8) | **87.7%** ± 1.8 (86.4–90.2) |
| Strength (strong / weak / leading) | 92.5% ± 0.3 | 93.8% ± 0.9 |
| Leading-question recall | 70% ± 6 (5–6 of 8) | **100%** (8 of 8, every run) |
| False leading questions | 0 | 0 |
| **Verdicts correct after review** | **3 of 3, every run** | **3 of 3, every run** |
| Verdicts correct before review | 2 of 3, every run | 2 of 3 in 2 runs, 3 of 3 in 1 run |
| H2 support set exactly right | 0 of 5 runs (adds I2, misses I6) | **3 of 3** runs |
| Answer-key lines found in every run | 36 of 44 | 41 of 44 |
| Statements rejected by code | 0 per run | 4.3 per run (2–7) |
| Statements not unanimous (one reader missed it or labelled it differently) | – | 13 per run (10–16); label disagreements are shown first in the review |
| Model calls | 13 | 29 |
| Tokens | 22,515 ± 732 | 49,558 ± 83 |
| Agent time | **85 s** (68–98 s) | 207 s (184–222 s) |
| Provider waits (free-tier limit) | 3–6 per run | 17–19 per run |
| Untested patterns proposed | 1 per run | 1 per run |

± is the standard deviation across runs; ranges are min–max.

## What the numbers say

1. **Invented quotes never reach the founder.** In the live runs, 1 quote in 3 three-reader runs was not in the
   transcript, and the checker removed it. The planted invented quote in the saved run is also rejected every time.
2. **The review step brings every verdict to the right answer, in 2 clicks.** The model sorts evidence strength well
   (92–94%). The one judgement it leaves to the founder is the time window: in 7 of 8 runs it counted two real but
   older stories toward H1:
   - I2's 2023 story ("I spent weeks emailing them");
   - I6's "I used to lose a whole afternoon a week".

   Only the founder knows these fall outside their "last 3 months" bar. Rejecting those 2 cards in the review step
   (the demo script does this) gives **3 of 3 correct verdicts in all 8 runs**, with the source line one click away.
   This is the human checkpoint working as designed.
3. **Three readers are an optional boost.**
   - Gains: +6.8 points recall, +5.2 points exact label, every leading question found, and H2's evidence exactly right
     in every run.
   - Cost: 2.2× the tokens and 2.4× the time on the free tier.

   The default stays at one reader to fit the frugality goal; founders who want the extra accuracy switch it on.
4. **Results are stable.** Token counts vary by under 4% between runs, and two single-reader runs gave identical
   results.

## Scope of this test

- **Synthetic data:** eight short interviews (950 words in total) written for the demo, so no third-party personal
  data was used. Real interviews are longer and messier.
- **Sample:** five single-reader and three three-reader runs.
- **Answer key:** written by the team when the demo was designed.
- **Long transcripts:** a 17,000-character transcript (split into 2 chunks) ran with 0 rejected quotes and line numbers
  preserved.
