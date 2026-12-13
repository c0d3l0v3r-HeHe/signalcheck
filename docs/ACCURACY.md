# Accuracy runs

**What was measured:** the live pipeline on the 8 synthetic demo interviews and 3 hypotheses, compared with the
planted answer key. Run on 13 Dec 2026 against Groq's free tier, temperature 0.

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

1. **Hallucinated quotes never reach the founder.** In the live runs, 1 quote in 3 three-reader runs was not in the
   transcript, and the checker removed it. The planted invented quote in the saved run is also rejected every time.
2. **The model labels strength well (92–94%) but misreads the founder's time window.** H1's verdict was wrong before
   review in 7 of 8 runs. The cause was always the same two statements:
   - I2's 2023 story ("I spent weeks emailing them");
   - I6's "I used to lose a whole afternoon a week".

   Both are real past behaviour, but both fall outside "in the last 3 months". When the founder rejects those 2 cards
   in the review step (the demo script does this), the counts give **3 of 3 correct verdicts in all 8 runs**. This is
   the measured case for the human checkpoint: the model cannot know which evidence the founder will accept, and the
   founder needs only 2 clicks to fix it, with the source line one click away.
3. **Three readers improve reliability at a cost.**
   - Gains: +6.8 points recall, +5.2 points exact label, every leading question found, and H2 exactly right in every
     run.
   - Cost: 2.2× the tokens and 2.4× the time on the free tier.

   It is therefore an option, off by default, which fits the frugality goal.
4. **Run-to-run stability is high.** Token counts vary by under 4%, and two single-reader runs gave identical
   results.

## Limits of this test

- **The data is synthetic.** Eight short interviews (950 words in total) that we wrote ourselves, with clear signals.
  Real interviews are longer and messier, so expect lower numbers.
- **The sample is small.** Five and three runs.
- **The answer key is ours**, written when the demo was designed. A second annotator was not used.
- **One case was tested separately.** A long single transcript (17,000 characters, split into 2 chunks) ran with 0
  rejected quotes and line numbers preserved. It was not scored against a key.
