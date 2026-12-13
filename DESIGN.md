# SignalCheck design system

Version 2 (13 Dec): a clean white product page in the style of the "Twinkle" SaaS reference. It replaced the first
dark "field notes" version, which looked generic and AI-made: dark hero band, monospace uppercase labels, highlighter
marks, decorative waveform, floating bobbing badges.

## What we took from the reference
Layout and tone only: pure white page, black type, a centred nav and centred hero, black pill buttons with an outline
secondary, a row of three softly tinted cards under the hero, a thin-ruled "built on" strip, a two-tone statement
headline (black, then grey), and text-left / tinted-card-right feature rows.

## What is ours
| | Reference | SignalCheck |
|---|---|---|
| Hero cards | Portrait photo, proposal workflow, "Refine and ship" | An interview transcript being labelled, the agent-and-code pipeline, gut vs evidence |
| Logo strip | Customer logos and ratings | **The research it is built on** (no logos, ratings or user counts: we have none) |
| Imagery | Stock photography of people | No photos or fake people: real product UI rendered in HTML |
| Stats | Revenue claims | Guarantees true by design: 4 human checkpoints, 0 unverified quotes, €0 to run |

## Tokens
- Background `#FFFFFF`; ink `#0B0B0C`; body grey `#47474D`; muted `#8A8A90`; lines `#EBEBEB`.
- Card tints: sky `#E8EEFB`, rose `#F7E6EC`, mint `#E4F4EA`, peach `#FBEADF`, neutral `#F7F7F6`.
- Type: **Playfair Display** (weight 500, italic for the grey second half of two-tone headlines and for research quotes)
  for headings, big numbers and the wordmark; **Inter** for body text and all UI. No monospace, no uppercase letter-spaced labels.
- Motion: hero text fades up in sequence, evidence labels pop in one by one, pipeline nodes and bars draw in, sections
  reveal on scroll (`components/Motion.tsx`), cards lift slightly on hover, app steps fade in. All off under
  `prefers-reduced-motion`. No looping or floating animation.
- Buttons: black pill (primary), white pill with grey outline (secondary). No coloured CTAs.
- Evidence pills, sentence case, 12px: strong evidence green, weak evidence grey, leading question red.
- Radius 16–20px cards, 999px pills. Soft shadow only on white cards sitting on a tint.
- Avoid: dark sections, gradients, glows, highlighters, decorative waves, animated floating elements.
