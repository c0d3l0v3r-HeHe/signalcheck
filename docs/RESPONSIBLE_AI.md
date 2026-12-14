# Responsible AI

## Data used

- **Demo data is synthetic.** The startup (Dunly), its 14 interviewees (8 in round 1, 6 in round 2), their emails and
  phone numbers are invented. No real person's interview was used to build or test SignalCheck.
- **Founder data.** Transcripts and recordings a founder uploads are used only to answer that request. Nothing is
  stored on the SignalCheck server: state lives in the browser tab and disappears when it closes. The decision log is
  a file the founder downloads.
- **Test audio** for the speech-to-text feature was synthesised locally with eSpeak NG from an invented script.

## Privacy

| Data | What happens |
|---|---|
| Speaker names, emails, links, phone numbers in transcripts | Replaced with `[name]`, `[email]`, `[link]`, `[phone]` by code **before** any model call (`lib/text.ts`). The demo shows the count (11 in round 1) |
| Transcript text | Sent to Groq's API for the model calls. Groq's terms apply to that processing. For data that must not leave the laptop, the README shows how to run fully local with Ollama (`LLM_BASE_URL=http://localhost:11434/v1`) |
| Audio recordings | Voice is personal data, and can be biometric data. Upload is blocked until the founder confirms the interviewee agreed to be recorded and transcribed by AI (checked in the browser and again on the server). The audio is forwarded to Whisper once and never written to disk. Speaker names spoken aloud are not scrubbed until the text is analysed, so founders should not upload recordings that the interviewee did not agree to |
| Server logs | Only request status and timing; no transcript text is logged |
| API key | Server-side environment variable only; never sent to the browser or committed (`.env.local` is git-ignored) |

Under the GDPR, a founder interviewing people in the EU needs a legal basis (usually consent) and must tell
interviewees that an AI service will process their words. SignalCheck reminds them at the upload step but cannot
check it.

## Known limitations

- **Labels can vary slightly between runs.** Free models at temperature 0 still differ a little from run to run
  (token counts by under 4%). The founder reviews every card, which brought every hypothesis verdict to the right
  answer in all 8 measured runs (see `ACCURACY.md`), and the three-reader option adds a 2-of-3 vote.
- **Small numbers.** Eight interviews are a small sample. The confidence formula moves a lot with each interview; it is
  a way to track direction across rounds, not a statistical test.
- **The answer key is ours.** Accuracy is measured against labels we planted in synthetic interviews, which are cleaner
  than real ones. Real transcripts (cross-talk, long tangents, non-native English) will be harder.
- **English only** for the prompts and the leading-question checker. The checker is a list of phrases: it misses
  leading questions phrased in other ways ("Isn't the real problem…" is caught; a subtle framing may not be) and can
  flag a harmless question containing "would".
- **Speaker guesses on audio are rough.** Whisper does not separate speakers; the first guess uses question marks and
  question openers. The founder must confirm each line.
- **Free-tier limits.** Groq's free tier allows about 8,000 tokens per minute per model. A run uses ~20,000 tokens, so
  two runs back to back wait for the limit. Several judges sharing one key can hit the limit; the app then switches
  model, and for the demo falls back to the saved run with a visible notice.
- **The Pattern agent can miss or overstate patterns.** Code checks that each pattern cites real cards from 2+
  interviews, but not that the pattern is the best reading of them. That is why patterns are untested by design.

## Bias and failure cases

| Risk | What can go wrong | Mitigation |
|---|---|---|
| Confirmation bias (founder) | Reading praise as validation | Kill criteria and gut check locked before analysis; weak evidence (compliments, "I would") never counts as strong |
| Sycophancy (model) | The model agrees with the founder's framing | Skeptic agent argues against; models never output scores |
| Hallucinated evidence | A model invents a supporting quote | Quote checker: verbatim match or rejected and listed. The saved run contains one planted invented quote, which the checker rejects |
| Wrong speaker | The founder's own words counted as customer evidence | Speaker read from the transcript; evidence from the interviewer is rejected |
| Out-of-window evidence | "Used to" or a 2023 story counted as current | Sorter prompt reads the kill criterion literally; founder review catches the rest (measured in `ACCURACY.md`) |
| Self-confirming patterns | A pattern "confirmed" by the interviews it came from | Patterns are not counted in the round that found them |
| Over-trust in a single run | Treating one model's labels as truth | Optional three readers with majority vote and visible disagreements |
| Cultural / language bias | Politeness norms differ; indirect "no" read as interest | Not solved. Documented here; the founder reviews every label |
| Survivorship in the interview pool | Only friendly people agreed to talk | Not solved by software; the guide asks about past behaviour, which is less sensitive to politeness |

## Human oversight

Four human checkpoints in every run (commit, gut check, review, decide), plus a fifth (confirming who said what) when a recording is uploaded. No external action is
taken by the agents: SignalCheck never contacts interviewees, sends messages or changes anything outside the browser.
