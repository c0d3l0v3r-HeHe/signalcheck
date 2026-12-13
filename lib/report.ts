import { LedgerRow, pct } from "./rounds";
import { scoreHypothesis } from "./scoring";
import { Decision, Hypothesis, LABEL_TEXT, Reviews, RunResult } from "./types";

export const fmtTime = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s` : `${s} s`;
};

const CHOICE: Record<string, string> = { keep: "Keep going", more: "Run more interviews", change: "Change direction" };

export function buildReport(opts: {
  hypotheses: Hypothesis[];
  gut: Record<string, number>;
  run: RunResult;
  reviews: Reviews;
  decisions: Record<string, Decision>;
  ledger?: LedgerRow[];
  timings?: Record<string, number>; // ms the founder spent on each step
  retired?: string[];
}) {
  const { hypotheses, gut, run, reviews, decisions, ledger, timings, retired } = opts;
  const n = run.transcripts.length;
  const overrides = Object.values(reviews).filter((r) => r.status === "rejected" || r.label).length;
  const tokens = run.log.reduce((a, c) => a + c.promptTokens + c.completionTokens, 0);
  const lines: string[] = [];

  lines.push(`# SignalCheck decision log · round ${run.round}`, ``, `Date: ${new Date().toISOString().slice(0, 10)} · Interviews: ${n} · Run: ${run.mode === "live" ? "live" : "saved sample"}${run.fallback ? ` (${run.fallback})` : ""}`);
  lines.push(`Founder overrides: ${overrides} · Statements rejected by the code checks: ${run.dropped.length} · Model calls: ${run.log.length} · Tokens: ${tokens} · Sorter passes: ${run.passes}`, ``);
  if (timings) {
    const total = Object.values(timings).reduce((a, b) => a + b, 0);
    lines.push(`Time in SignalCheck (measured in the app): ${fmtTime(total)} in total · ${Object.entries(timings).map(([k, v]) => `${k} ${fmtTime(v)}`).join(" · ")}`, ``);
  }

  for (const h of hypotheses) {
    const s = scoreHypothesis(h, run.cards, reviews, n);
    const d = decisions[h.id];
    lines.push(`## ${h.id}: ${h.text}`, ``);
    lines.push(`- Kill criterion (set before the data): ${h.killText}`);
    lines.push(`- Gut confidence before the analysis: ${gut[h.id] ?? "–"}%`);
    lines.push(`- Strong supporting evidence: ${s.strongSupport.length} of ${n} interviews (${s.evidencePct}%), bar was ${h.killMin} → ${s.meetsBar ? "meets the bar" : "below the bar"}`);
    lines.push(`- Weak support (compliments, hypotheticals, opinions): ${s.weakSupportCards.length} quotes`);
    lines.push(`- Contradicting evidence: ${s.contraCards.length} quotes from ${new Set(s.contraCards.map((c) => c.interview)).size} interviews`);
    lines.push(`- **Founder's decision: ${d?.choice ? CHOICE[d.choice] : "not decided"}**${d?.reason ? ` — ${d.reason}` : ""}${retired?.includes(h.id) ? " · **retired**" : ""}`, ``);
    if (s.strongSupportCards.length) {
      lines.push(`Strong support:`);
      for (const c of s.strongSupportCards) lines.push(`> "${c.quote}" (${c.interview}, line ${c.line}, ${LABEL_TEXT[reviews[c.id]?.label ?? c.label]})`);
      lines.push(``);
    }
    if (s.contraCards.length) {
      lines.push(`Contradicting:`);
      for (const c of s.contraCards) lines.push(`> "${c.quote}" (${c.interview}, line ${c.line})`);
      lines.push(``);
    }
    const sk = run.skeptic.find((x) => x.h === h.id);
    if (sk) {
      lines.push(`Skeptic agent: ${sk.caseAgainst}`, ``);
      if (sk.nextQuestions.length) lines.push(`Next questions:`, ...sk.nextQuestions.map((q) => `- ${q}`), ``);
    }
  }

  if (ledger?.length) {
    lines.push(`## Confidence across rounds`, ``, `Computed by code: (support + 1) / (support + contra + 2), from interviews with strong evidence. Patterns are not counted in the round that found them.`, ``);
    lines.push(`| | Statement | Status | Support | Contra | Confidence |`, `|---|---|---|---|---|---|`);
    for (const r of ledger) lines.push(`| ${r.label} | ${r.text} | ${r.status} | ${r.support} | ${r.contra} | ${pct(r.confidence)}${r.previous !== undefined ? ` (was ${pct(r.previous)})` : ""} |`);
    lines.push(``);
  }
  if (run.patterns.length) {
    lines.push(`## Patterns found this round (untested)`, ``);
    for (const p of run.patterns) lines.push(`- ${p.id}: ${p.text} (${p.evidence.map((e) => `${e.interview} line ${e.line}`).join(", ")})`);
    lines.push(``);
  }
  if (run.coach.length) {
    lines.push(`## Interview coaching`, ``);
    for (const t of run.coach) lines.push(`- ${t.interview}: "${t.original}" → "${t.better}" (${t.why})`);
    lines.push(``);
  }
  lines.push(`---`, `SignalCheck labels and links are suggestions reviewed by the founder. Counts are computed by code from the reviewed cards.`);
  return lines.join("\n");
}
