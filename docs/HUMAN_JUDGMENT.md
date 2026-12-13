# Human judgment by design

SignalCheck is built around one risk: a founder reading interviews already wants the idea to work, and an AI assistant
tends to agree with whoever is asking. So the tool does not answer "is my idea good?". It makes the founder commit first,
shows the evidence with its sources, argues against the founder, and leaves every decision to them.

## What the agents do, what the founder decides

| Step | Agents and code | Founder | Why the human is here |
|---|---|---|---|
| 1 Commit | – | Writes hypotheses and a kill criterion for each. **Locked** once the analysis runs; carried hypotheses keep the same bar in later rounds | A bar set after seeing the data moves to fit the data |
| Guide (optional) | Guide agent writes questions; code removes leading ones | Chooses which questions to ask; can check their own questions | The founder runs the conversation |
| Audio (optional) | Whisper transcribes | **Confirms who said each line** and fixes words; must confirm consent first | Speaker labels decide what counts as evidence; consent is a human matter |
| 3 Gut check | – | Records confidence per hypothesis. **Locked** before any output appears | Deciding first avoids simply adopting the AI's view (anchoring) |
| 4 Analyse | Sorter labels, code checks quotes, Skeptic argues against, Coach critiques questions, Pattern agent proposes leads | Watches progress; can stop and use the saved run | – |
| 5 Review | Every card shows the source line; with three readers, disagreements are shown first | **Accepts, rejects or relabels every card.** All counts update from the founder's review | Labels are judgment calls (is "used to" past behaviour that counts today?) |
| 6 Reveal | Code compares gut, evidence and the founder's own bar; confidence across rounds | Sees where their belief ran ahead of the evidence | Calibration, not a verdict |
| 7 Decide | Skeptic's next questions, Coach rewrites, untested patterns | **Keep going / more interviews / change direction, with a written reason. Retires hypotheses (with a confirmation). Picks which patterns to test next** | The decision is the founder's; the log records who decided what |

## Design choices that keep the founder thinking

1. **Commit before you look.** Hypotheses, kill criteria and gut confidence are locked before the founder sees anything.
2. **The AI argues against you.** The Skeptic agent's only job is the case against each hypothesis. It is told not to
   recommend a decision.
3. **No hidden numbers.** Every percentage is counted by code from cards the founder reviewed, with a formula shown on
   screen. Models never produce a score.
4. **Check, don't trust.** Every quote links to its line in the transcript. Quotes that are not in the transcript never
   reach the founder; they are listed as rejected.
5. **Patterns stay untested.** Something the AI notices in the interviews you already did cannot be confirmed by those
   same interviews. It starts at 50% and only new interviews move it. The founder chooses whether to test it.
6. **Confidence can go down.** `(support + 1) / (support + contra + 2)` drops when new interviews contradict a
   hypothesis. In the demo, H1 goes from 33% after round 1 to 29% after round 2.
7. **Disagreement is surfaced, not hidden.** With three readers, a card where the models disagreed is marked
   ("readers split: past behaviour 2, opinion 1") and shown first in the review.
8. **It teaches.** The Coach rewrites the founder's own leading questions; the guide and the question checker stop new
   ones before the next interview. In the demo, leading questions fall from 8 in round 1 to 1 in round 2.

## Evidence from the accuracy runs

The accuracy runs (see `ACCURACY.md`) show why the review step is required rather than decorative: before the founder's
review, the model's labels alone get some hypothesis verdicts wrong, mostly by counting statements that fall outside the
founder's own time window (for example "I used to lose a whole afternoon a week"). The review step is where those are
caught, and the decision log records each override.
