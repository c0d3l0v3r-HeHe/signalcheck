// Plain code, not AI: hypothesis confidence across interview rounds.
//
// confidence = (support + 1) / (support + contra + 2)   (Laplace's rule of succession: starts at 50%, moves with each interview)
//   support = interviews with strong supporting evidence (after the founder's review)
//   contra  = interviews with strong contradicting evidence and no strong support
//
// A pattern found in round N is never confirmed by round N's interviews: only rounds after N count, so it starts "untested" at 50%.

import { scoreHypothesis } from "./scoring";
import { effectiveLabel } from "./scoring";
import { CompletedRound, Hypothesis, Pattern, Reviews, RunResult, STRONG } from "./types";

export const confidence = (support: number, contra: number) => (support + 1) / (support + contra + 2);

export function roundCounts(h: Hypothesis, run: RunResult, reviews: Reviews) {
  const s = scoreHypothesis(h, run.cards, reviews, run.transcripts.length);
  const strongContra = new Set(
    s.contraCards.filter((c) => STRONG.includes(effectiveLabel(c, reviews))).map((c) => c.interview)
  );
  for (const i of s.strongSupport) strongContra.delete(i);
  return { support: s.strongSupport.length, contra: strongContra.size, interviews: run.transcripts.length };
}

export interface LedgerRow {
  key: string; // pattern id for hypotheses that came from a pattern, else the hypothesis id
  label: string; // what the founder sees: "H1", "H4 (from R1-P1)", "R2-P1"
  text: string;
  kind: "hypothesis" | "pattern";
  status: "untested" | "testing" | "retired";
  foundIn?: number; // round a pattern was found in
  perRound: { round: number; support: number; contra: number; interviews: number; counted: boolean }[];
  support: number;
  contra: number;
  confidence: number; // 0..1
  previous?: number; // confidence before the latest counted round
}

/** One row per hypothesis or pattern across every completed round (plus the current one, if it has been analysed). */
export function buildLedger(rounds: CompletedRound[], current?: { n: number; hypotheses: Hypothesis[]; run: RunResult | null; reviews: Reviews; patterns?: Pattern[] }): LedgerRow[] {
  const all = [...rounds.map((r) => ({ n: r.n, hypotheses: r.hypotheses, run: r.run as RunResult | null, reviews: r.reviews }))];
  if (current) all.push({ n: current.n, hypotheses: current.hypotheses, run: current.run, reviews: current.reviews });
  const rows = new Map<string, LedgerRow>();

  for (const r of all) {
    for (const h of r.hypotheses) {
      const key = h.origin?.pattern ?? h.id;
      const foundIn = h.origin?.pattern ? Number(h.origin.pattern.match(/^R(\d+)/)?.[1] ?? 0) : undefined;
      const row =
        rows.get(key) ??
        ({ key, label: h.id, text: h.text, kind: "hypothesis", status: "testing", foundIn, perRound: [], support: 0, contra: 0, confidence: 0.5 } as LedgerRow);
      row.label = h.origin?.pattern ? `${h.id} (from ${h.origin.pattern})` : h.id;
      row.text = h.text;
      row.status = "testing";
      if (r.run) {
        const c = roundCounts(h, r.run, r.reviews);
        row.perRound.push({ round: r.n, ...c, counted: foundIn === undefined || r.n > foundIn });
      }
      rows.set(key, row);
    }
  }

  // Patterns found but not (yet) tested: the interviews they came from do not count.
  const patterns = [...rounds.flatMap((r) => r.run.patterns), ...(current?.patterns ?? [])];
  for (const p of patterns) {
    if (rows.has(p.id)) continue;
    rows.set(p.id, { key: p.id, label: p.id, text: p.text, kind: "pattern", status: "untested", foundIn: p.round, perRound: [], support: 0, contra: 0, confidence: 0.5 });
  }

  const retired = new Set(rounds.flatMap((r) => r.retired.map((id) => r.hypotheses.find((h) => h.id === id)).filter(Boolean).map((h) => h!.origin?.pattern ?? h!.id)));
  for (const row of rows.values()) {
    const counted = row.perRound.filter((p) => p.counted);
    row.support = counted.reduce((a, p) => a + p.support, 0);
    row.contra = counted.reduce((a, p) => a + p.contra, 0);
    row.confidence = confidence(row.support, row.contra);
    if (counted.length > 1) {
      const before = counted.slice(0, -1);
      row.previous = confidence(before.reduce((a, p) => a + p.support, 0), before.reduce((a, p) => a + p.contra, 0));
    } else if (counted.length === 1) row.previous = 0.5;
    if (!counted.length && row.kind === "hypothesis" && row.foundIn !== undefined) row.status = "untested";
    if (retired.has(row.key)) row.status = "retired";
  }
  return [...rows.values()];
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
