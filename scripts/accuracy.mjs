// Accuracy runs: send the 8 demo interviews through the live pipeline several times and compare with the planted labels.
// Needs the app running (npm run dev) with LLM_API_KEY set. Usage:
//   node scripts/accuracy.mjs <runs> <passes 1|3> <out.json>
// The answer key is the saved sample run with its deliberate mistakes fixed (see FIXES below).
import { writeFileSync } from "node:fs";

const [runs = "5", passes = "1", out = "docs/accuracy-results.json"] = process.argv.slice(2);
const BASE = process.env.BASE || "http://localhost:3210";
const STRONG = ["past_behavior", "workaround", "spend"];
const WEAK = ["compliment", "hypothetical", "opinion"];
const cls = (l) => (STRONG.includes(l) ? "strong" : WEAK.includes(l) ? "weak" : "leading");

const H = [
  { id: "H1", text: "Freelance designers lose 3+ hours a week chasing late invoices.", killMin: 3, killText: "Drop H1 if fewer than 3 of 8 people describe spending hours chasing late invoices in the last 3 months." },
  { id: "H2", text: "Designers already spend money or serious time trying to get paid faster.", killMin: 2, killText: "Drop H2 if fewer than 2 of 8 people describe paying for a tool, person or service to get paid faster." },
  { id: "H3", text: "Designers would switch invoicing tools to get automatic payment reminders.", killMin: 3, killText: "Drop H3 if fewer than 3 of 8 people have actually changed tools or habits to get reminders." },
];
// Interviews with real strong support, by the founder's own kill criteria (what a careful human reviewer ends with).
const GOLD_SUPPORT = { H1: ["I3"], H2: ["I3", "I4", "I6"], H3: ["I6"] };
// Planted mistakes in the saved sample run, fixed for the answer key.
const FIXES = { "Oh, everyone complains about it, it's a huge problem.": "opinion" };

async function analyze(sample) {
  const t0 = Date.now();
  const res = await fetch(BASE + "/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sample, round: 1, passes: Number(passes), hypotheses: H, transcripts: sample ? [{ id: "I1", name: "x", text: "Interviewer: placeholder text" }] : TRANSCRIPTS }),
  });
  const lines = (await res.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const err = lines.find((e) => e.type === "error");
  if (err) throw new Error(err.error);
  const result = lines.find((e) => e.type === "result").data;
  return { result, wall: Date.now() - t0, events: lines.length - 1, waits: lines.filter((e) => e.type === "wait").length };
}

const goldRun = (await analyze(true)).result;
const TRANSCRIPTS = goldRun.transcripts; // already scrubbed; scrubbing again is a no-op
const gold = new Map();
for (const c of goldRun.cards) {
  const key = `${c.interview}|${c.line}`;
  if (!gold.has(key)) gold.set(key, { ...c, label: FIXES[c.quote] ?? c.label });
}
const goldLeading = [...gold.values()].filter((c) => c.label === "leading_question");

function metrics(r) {
  const cards = r.cards;
  const byKey = new Map(cards.map((c) => [`${c.interview}|${c.line}`, c]));
  const matched = [...gold.entries()].filter(([k]) => byKey.has(k));
  const exact = matched.filter(([k, g]) => byKey.get(k).label === g.label).length;
  const sameClass = matched.filter(([k, g]) => cls(byKey.get(k).label) === cls(g.label)).length;
  const extra = cards.filter((c) => !gold.has(`${c.interview}|${c.line}`));
  const leadFound = goldLeading.filter((g) => byKey.get(`${g.interview}|${g.line}`)?.label === "leading_question").length;
  const leadFalse = cards.filter((c) => c.label === "leading_question" && gold.get(`${c.interview}|${c.line}`)?.label !== "leading_question").length;
  const hyp = {};
  for (const h of H) {
    const sup = [...new Set(cards.filter((c) => STRONG.includes(c.label) && c.links.some((l) => l.h === h.id && l.stance === "supports")).map((c) => c.interview))].sort();
    const g = GOLD_SUPPORT[h.id];
    const inter = sup.filter((i) => g.includes(i)).length;
    hyp[h.id] = {
      modelSupport: sup,
      verdictBeforeReview: sup.length >= h.killMin ? "meets bar" : "below bar",
      goldVerdict: g.length >= h.killMin ? "meets bar" : "below bar",
      verdictMatches: (sup.length >= h.killMin) === (g.length >= h.killMin),
      jaccard: +(inter / new Set([...sup, ...g]).size).toFixed(2),
      overcount: sup.filter((i) => !g.includes(i)),
    };
  }
  const tokens = r.log.reduce((a, c) => a + c.promptTokens + c.completionTokens, 0);
  return {
    statements: cards.length,
    rejectedByChecker: r.dropped.length,
    rejectedReasons: r.dropped.reduce((a, d) => ((a[d.reason.replace(/ \(reader \d\)/, "")] = (a[d.reason.replace(/ \(reader \d\)/, "")] ?? 0) + 1), a), {}),
    recall: +(matched.length / gold.size).toFixed(3),
    precisionVsKey: +(1 - extra.length / Math.max(1, cards.length)).toFixed(3),
    labelExact: +(exact / Math.max(1, matched.length)).toFixed(3),
    labelStrength: +(sameClass / Math.max(1, matched.length)).toFixed(3),
    leadingRecall: +(leadFound / goldLeading.length).toFixed(3),
    leadingFalsePositives: leadFalse,
    hypotheses: hyp,
    verdictsCorrectBeforeReview: Object.values(hyp).filter((x) => x.verdictMatches).length,
    calls: r.log.length,
    tokens,
    agentSeconds: +(r.ms / 1000).toFixed(1),
    retries: r.log.reduce((a, c) => a + c.retries, 0),
    split: cards.filter((c) => c.agreement && c.agreement.labelVotes < c.agreement.of).length,
    patterns: r.patterns.map((p) => p.text),
    foundKeys: [...byKey.keys()],
  };
}

const results = [];
for (let i = 0; i < Number(runs); i++) {
  try {
    const { result, wall, waits } = await analyze(false);
    const m = metrics(result);
    results.push({ run: i + 1, wallSeconds: +(wall / 1000).toFixed(1), providerWaits: waits, ...m });
    console.log(`run ${i + 1}: ${m.statements} statements, recall ${m.recall}, label ${m.labelExact}, strength ${m.labelStrength}, verdicts ${m.verdictsCorrectBeforeReview}/3, ${m.tokens} tokens, ${(wall / 1000).toFixed(0)} s`);
  } catch (e) {
    results.push({ run: i + 1, error: String(e.message) });
    console.log(`run ${i + 1}: ERROR ${e.message}`);
  }
  writeFileSync(out, JSON.stringify({ passes: Number(passes), goldStatements: gold.size, goldLeading: goldLeading.length, results }, null, 1));
  if (i < Number(runs) - 1) await new Promise((r) => setTimeout(r, 45000)); // let the per-minute token budget refill
}

const ok = results.filter((r) => !r.error);
const stat = (f) => {
  const v = ok.map(f);
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
  return { mean: +mean.toFixed(3), sd: +sd.toFixed(3), min: Math.min(...v), max: Math.max(...v) };
};
const inAll = [...gold.keys()].filter((k) => ok.every((r) => r.foundKeys.includes(k))).length;
const summary = {
  passes: Number(passes),
  runsOk: ok.length,
  runsFailed: results.length - ok.length,
  goldStatements: gold.size,
  recall: stat((r) => r.recall),
  precisionVsKey: stat((r) => r.precisionVsKey),
  labelExact: stat((r) => r.labelExact),
  labelStrength: stat((r) => r.labelStrength),
  leadingRecall: stat((r) => r.leadingRecall),
  leadingFalsePositives: stat((r) => r.leadingFalsePositives),
  verdictsCorrectBeforeReview: stat((r) => r.verdictsCorrectBeforeReview),
  rejectedByChecker: stat((r) => r.rejectedByChecker),
  tokens: stat((r) => r.tokens),
  calls: stat((r) => r.calls),
  agentSeconds: stat((r) => r.agentSeconds),
  wallSeconds: stat((r) => r.wallSeconds),
  goldFoundInEveryRun: `${inAll} of ${gold.size}`,
  perHypothesis: Object.fromEntries(H.map((h) => [h.id, { verdictCorrect: `${ok.filter((r) => r.hypotheses[h.id].verdictMatches).length} of ${ok.length}`, meanJaccard: stat((r) => r.hypotheses[h.id].jaccard).mean, overcounted: ok.map((r) => r.hypotheses[h.id].overcount.join("+") || "-") }])),
};
writeFileSync(out, JSON.stringify({ summary, results: results.map(({ foundKeys, ...r }) => r) }, null, 1));
console.log(JSON.stringify(summary, null, 1));
