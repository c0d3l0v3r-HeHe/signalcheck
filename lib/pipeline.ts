// The SignalCheck agent pipeline. Models read and sort; plain code checks quotes and counts.
import { z } from "zod";
import { DEMO_GUIDE, SAMPLE_ROUNDS } from "./demo";
import { askJson, llmConfig, pool } from "./llm";
import { isOpenQuestion, leadingReason } from "./questions";
import { chunkLines, numbered, scrub, verify } from "./text";
import {
  CallLog,
  CoachTip,
  EvidenceCard,
  Hypothesis,
  InterviewGuide,
  LABELS,
  Label,
  Pattern,
  ProgressEvent,
  RunResult,
  SkepticView,
  Stance,
  Transcript,
} from "./types";

type Emit = (e: ProgressEvent) => void;

const SORTER_SYSTEM = `You are the Sorter agent in SignalCheck, a customer-discovery tool for early-stage founders.
You read ONE interview transcript and pull out the statements that matter for the founder's hypotheses.
Be strict: founders want to believe their idea works, so your job is to keep polite noise from looking like evidence.

Labels (Rob Fitzpatrick's "The Mom Test"):
INTERVIEWEE lines only:
- past_behavior: something they actually did or experienced, with specifics (when, how often, how long).
- workaround: how they already cope with or avoid the problem (deposits, spreadsheets, escrow, other tools).
- spend: money they actually paid, or a person/service they pay, because of the problem.
- compliment: praise or enthusiasm about the idea ("sounds cool", "great idea", "who wouldn't want that").
- hypothetical: a prediction about their own future ("I would", "I'd probably", "maybe I'd pay").
- opinion: general beliefs, feelings or claims about other people ("everyone complains", "it's a huge problem", "feels rude").
INTERVIEWER lines only:
- leading_question: ONLY a question that pitches the founder's idea, asks the interviewee to predict their future ("would you…", "would you pay…", "would you switch…", "if we built…"), asks for an opinion of the idea, or suggests the answer ("…right?", "wouldn't it be great…").
  Open questions about the past or the present are GOOD questions. Never extract them. Examples of good questions to skip:
  "Tell me about the last time…", "What did you do?", "How long did that take?", "How often does that happen?", "What do you use today?", "Why not?".

Linking to hypotheses — read each hypothesis AND its kill criterion literally:
- "supports" only if the statement, taken at face value, satisfies what the hypothesis claims (amounts, frequency, time window).
- "contradicts" if it shows the problem is small, rare, already solved, outside the time window, or below the stated amount.
  Examples for a hypothesis like "lose 3+ hours a week": "it took five minutes", "almost never", "a few hours a month, not a week", "I don't chase", "it took ten minutes" all CONTRADICT it.
- Something that only happened before the time window in the kill criterion, or that they "used to" do, does not support it.
- Compliments, hypotheticals and opinions that are positive about the idea are linked as "supports" (they are weighted as weak evidence later).
- No link if it is not relevant. Leading questions never have links.

Rules:
- "quote" must be copied EXACTLY, character for character, from ONE line of the transcript (without the line number or speaker label). You may copy part of a line. Never paraphrase, merge lines or fix typos. Inexact quotes are discarded.
- "line" is the line number shown at the left.
- Extract every interviewee statement that is relevant to a hypothesis, and every leading question. Usually 5 to 10 statements.
- "why" is one short sentence explaining the label and the link.

Reply with JSON only:
{"statements":[{"line":12,"quote":"...","label":"past_behavior","links":[{"h":"H1","stance":"contradicts"}],"why":"..."}]}`;

const sorterSchema = z.object({
  statements: z.array(
    z.object({
      line: z.coerce.number().int().optional(),
      quote: z.string(),
      label: z.enum(LABELS),
      links: z.array(z.object({ h: z.string(), stance: z.enum(["supports", "contradicts"]) })).default([]),
      why: z.string().default(""),
    })
  ),
});

const SKEPTIC_SYSTEM = `You are the Skeptic agent in SignalCheck. Founders tend to hear what they hoped to hear, and AI assistants tend to agree with them. Your job is the opposite: build the strongest honest case AGAINST one hypothesis, using only the evidence cards provided.

Evidence strength: past_behavior, workaround and spend are strong; compliment, hypothetical and opinion are weak; leading_question is the interviewer's own words.
Check the founder's kill criterion carefully (for example, timing such as "in the last 3 months" or amounts such as "hours a week").
Cite interviews by their ids (I1, I2...). Do not invent facts. Do not say whether the founder should continue; that is their decision.

Reply with JSON only:
{"caseAgainst":"3-5 sentences","politeSupport":["card id", "..."],"missing":"one sentence: what future interviews would have to show for this hypothesis to be genuinely supported","nextQuestions":["2-3 Mom-Test-style questions about past behaviour"]}
"politeSupport" lists ids of cards that look like support but are only compliments, hypotheticals, opinions, out of date, or do not meet the kill criterion.`;

const skepticSchema = z.object({
  caseAgainst: z.string(),
  politeSupport: z.array(z.string()).default([]),
  missing: z.string().default(""),
  nextQuestions: z.array(z.string()).default([]),
});

const COACH_SYSTEM = `You are the Coach agent in SignalCheck. You help founders become better interviewers, following "The Mom Test".
You get questions the founder asked that may produce unreliable answers. For each one that really is a problem (it pitches the idea, asks for a prediction about the future, asks for an opinion of the idea, or suggests the answer):
- "why": one short sentence on why the answer cannot be trusted.
- "better": a short, natural rewrite that asks about the interviewee's past behaviour, a specific recent situation, or what they already spend. It must be clearly different from the original and must not mention the founder's product.
Skip questions that are already fine. Never return a rewrite that is the same as the original.

Reply with JSON only:
{"tips":[{"id":"card id","why":"...","better":"..."}]}`;

const coachSchema = z.object({
  tips: z.array(z.object({ id: z.string(), why: z.string(), better: z.string() })),
});

function hypothesesBlock(hs: Hypothesis[]) {
  return hs.map((h) => `${h.id}: ${h.text}\n   Kill criterion: ${h.killText}`).join("\n");
}

function cardLine(c: EvidenceCard) {
  const links = c.links.map((l) => `${l.stance} ${l.h}`).join(", ") || "no link";
  return `[${c.id}] ${c.interview} line ${c.line} · ${c.label} · ${links}: "${c.quote}"`;
}

async function runSkeptic(h: Hypothesis, cards: EvidenceCard[], total: number, log: CallLog[], model: string, fallback: string, emit: Emit): Promise<SkepticView> {
  const relevant = cards.filter((c) => c.links.some((l) => l.h === h.id));
  const out = await askJson({
    agent: "Skeptic",
    target: h.id,
    model,
    system: SKEPTIC_SYSTEM,
    user: `Hypothesis ${h.id}: ${h.text}\nKill criterion: ${h.killText}\nInterviews analysed: ${total}\n\nEvidence cards:\n${
      relevant.map(cardLine).join("\n") || "(none)"
    }`,
    schema: skepticSchema,
    log,
    maxTokens: 2000,
    fallbackModel: fallback,
    onWait: (seconds, m) => emit({ type: "wait", agent: `Skeptic ${h.id}`, seconds, model: m }),
  });
  const byId = new Map(cards.map((c) => [c.id, c]));
  return {
    h: h.id,
    caseAgainst: out.caseAgainst,
    politeSupport: out.politeSupport.map((id) => byId.get(id.replace(/[\[\]]/g, ""))?.quote).filter((q): q is string => !!q),
    missing: out.missing,
    nextQuestions: out.nextQuestions.slice(0, 4),
  };
}

async function runCoach(cards: EvidenceCard[], log: CallLog[], model: string, fallback: string, emit: Emit): Promise<CoachTip[]> {
  const leading = cards.filter((c) => c.label === "leading_question");
  if (!leading.length) return [];
  const out = await askJson({
    agent: "Coach",
    target: `${leading.length} questions`,
    model,
    system: COACH_SYSTEM,
    user: leading.map((c) => `[${c.id}] "${c.quote}"`).join("\n"),
    schema: coachSchema,
    log,
    maxTokens: 2000,
    fallbackModel: fallback,
    onWait: (seconds, m) => emit({ type: "wait", agent: "Coach", seconds, model: m }),
  });
  const byId = new Map(leading.map((c) => [c.id, c]));
  return out.tips
    .map((t) => {
      const c = byId.get(t.id.replace(/[\[\]]/g, ""));
      if (!c || t.better.trim().toLowerCase() === c.quote.trim().toLowerCase()) return null;
      return { interview: c.interview, line: c.line, original: c.quote, why: t.why, better: t.better };
    })
    .filter((t): t is CoachTip => !!t);
}

const PATTERN_SYSTEM = `You are the Pattern agent in SignalCheck. You look for behaviour that several interviewees share but that NONE of the founder's hypotheses covers.
These are leads for the NEXT round of interviews, not conclusions: the interviews they come from cannot confirm them.

Rules:
- Only use the evidence cards provided. Cite the card ids that show the pattern.
- A pattern needs cards from at least 2 different interviews, mostly strong evidence (past_behavior, workaround, spend).
- Phrase each pattern as a testable statement about what people do, e.g. "Designers who were paid late once now take a deposit upfront".
- Do not restate or slightly reword an existing hypothesis. Do not mention the founder's product.
- At most 3 patterns. Return an empty list if nothing qualifies.

Reply with JSON only:
{"patterns":[{"text":"...","cards":["I2-3","I5-4"],"why":"one sentence: why this matters for the founder"}]}`;

const patternSchema = z.object({
  patterns: z.array(z.object({ text: z.string(), cards: z.array(z.string()).default([]), why: z.string().default("") })).default([]),
});

async function runPatterns(round: number, hs: Hypothesis[], cards: EvidenceCard[], log: CallLog[], model: string, fallback: string, emit: Emit): Promise<Pattern[]> {
  const evidence = cards.filter((c) => c.label !== "leading_question");
  if (evidence.length < 2) return [];
  const out = await askJson({
    agent: "Pattern",
    target: `${evidence.length} cards`,
    model,
    system: PATTERN_SYSTEM,
    user: `Founder's hypotheses:\n${hypothesesBlock(hs)}\n\nEvidence cards:\n${evidence.map(cardLine).join("\n")}`,
    schema: patternSchema,
    log,
    maxTokens: 1500,
    fallbackModel: fallback,
    onWait: (seconds, m) => emit({ type: "wait", agent: "Pattern", seconds, model: m }),
  });
  return groundPatterns(round, out.patterns, cards);
}

/** Code check: a pattern survives only if it cites real cards from at least 2 interviews. */
export function groundPatterns(round: number, raw: { text: string; cards: string[]; why: string }[], cards: EvidenceCard[]): Pattern[] {
  const byId = new Map(cards.map((c) => [c.id, c]));
  return raw
    .map((p) => ({ ...p, found: p.cards.map((id) => byId.get(id.replace(/[\[\]]/g, ""))).filter((c): c is EvidenceCard => !!c && c.label !== "leading_question") }))
    .filter((p) => p.text.trim().length > 10 && new Set(p.found.map((c) => c.interview)).size >= 2)
    .slice(0, 3)
    .map((p, i) => ({
      id: `R${round}-P${i + 1}`,
      round,
      text: p.text.trim(),
      why: p.why,
      evidence: p.found.map((c) => ({ interview: c.interview, line: c.line, quote: c.quote })),
    }));
}

/** Leading questions must come from the interviewer, evidence from the interviewee; good open questions are not evidence of anything. */
function speakerGuard(cards: EvidenceCard[], dropped: RunResult["dropped"]) {
  return cards.filter((c) => {
    if (c.label === "leading_question" && isOpenQuestion(c.quote)) return false;
    const ok = (c.label === "leading_question") === (c.speaker === "interviewer");
    if (!ok) dropped.push({ interview: c.interview, quote: c.quote, reason: `Labelled ${c.label} but spoken by the ${c.speaker}` });
    return ok;
  });
}

/**
 * Label agreement (code): several Sorter passes, each by a different model, vote on every line.
 * A line is kept if a majority of passes found it; its label and each hypothesis link need a majority too.
 */
export function mergePasses(passes: EvidenceCard[][], dropped: RunResult["dropped"]): EvidenceCard[] {
  const n = passes.length;
  const need = Math.floor(n / 2) + 1;
  const groups = new Map<string, EvidenceCard[]>();
  passes.forEach((cards) => {
    const seenHere = new Set<string>();
    for (const c of cards) {
      const key = `${c.interview}|${c.line}`;
      if (seenHere.has(key)) continue; // one vote per pass per line
      seenHere.add(key);
      groups.set(key, [...(groups.get(key) ?? []), c]);
    }
  });
  const merged: EvidenceCard[] = [];
  for (const votes of groups.values()) {
    if (votes.length < need) {
      dropped.push({ interview: votes[0].interview, quote: votes[0].quote, reason: `Found by only ${votes.length} of ${n} Sorter passes` });
      continue;
    }
    const labels: Partial<Record<Label, number>> = {};
    for (const v of votes) labels[v.label] = (labels[v.label] ?? 0) + 1;
    const [label, labelVotes] = (Object.entries(labels) as [Label, number][]).sort((a, b) => b[1] - a[1])[0];
    const linkVotes = new Map<string, number>();
    for (const v of votes) for (const l of v.links) linkVotes.set(`${l.h}|${l.stance}`, (linkVotes.get(`${l.h}|${l.stance}`) ?? 0) + 1);
    const links = [...linkVotes.entries()]
      .filter(([, k]) => k >= need)
      .map(([key]) => ({ h: key.split("|")[0], stance: key.split("|")[1] as Stance }));
    const base = votes.find((v) => v.label === label) ?? votes[0];
    const quote = votes.map((v) => v.quote).sort((a, b) => b.length - a.length)[0];
    merged.push({ ...base, quote, label, links: label === "leading_question" ? [] : links, agreement: { found: votes.length, labelVotes, of: n, labels } });
  }
  return merged
    .sort((a, b) => Number(a.interview.slice(1)) - Number(b.interview.slice(1)) || a.line - b.line)
    .map((c, i) => ({ ...c, id: `${c.interview}-${i + 1}` }));
}

export async function runLive(
  hypotheses: Hypothesis[],
  input: Transcript[],
  opts: { round?: number; passes?: number; emit?: Emit } = {}
): Promise<RunResult> {
  const started = Date.now();
  const cfg = llmConfig();
  const log: CallLog[] = [];
  const emit: Emit = opts.emit ?? (() => {});
  const round = opts.round ?? 1;
  const readers = (opts.passes ?? 1) >= 3 ? [cfg.fast, cfg.alt, cfg.smart] : [cfg.fast];

  emit({ type: "progress", stage: "scrub", done: 0, total: 1 });
  const { transcripts, redactions } = scrub(input);
  emit({ type: "progress", stage: "scrub", done: 1, total: 1, note: `${redactions} replaced` });

  // 1. Sorter agent: one call per transcript (or per chunk of a long transcript) per reader.
  //    Each model has its own free-tier budget, so readers run side by side.
  const jobs = transcripts.flatMap((t) => {
    const parts = chunkLines(t);
    return parts.map((r, i) => ({ t, ...r, label: parts.length > 1 ? `${t.id} part ${i + 1}/${parts.length}` : t.id }));
  });
  let sortedDone = 0;
  const sorterTotal = jobs.length * readers.length;
  emit({ type: "progress", stage: "sorter", done: 0, total: sorterTotal });
  const dropped: RunResult["dropped"] = [];
  const passes = await Promise.all(
    readers.map(async (model) => {
      const sorted = await pool(jobs, 2, async (job) => {
        const { t } = job;
        const out = await askJson({
          agent: readers.length > 1 ? `Sorter (${model.split("/").pop()})` : "Sorter",
          target: job.label,
          model,
          system: SORTER_SYSTEM,
          user: `Founder's hypotheses:\n${hypothesesBlock(hypotheses)}\n\nTranscript ${t.id}${job.label !== t.id ? ` (${job.label.slice(t.id.length + 1)}, lines ${job.from + 1}-${job.to})` : ""}:\n${numbered(t, job.from, job.to)}`,
          schema: sorterSchema,
          log,
          maxTokens: 2400, // chunk (≤ ~4.2k tokens) + reply stays under the free tier's 8,000 tokens per request-minute
          fallbackModel: readers.length === 1 ? cfg.alt : undefined,
          onWait: (seconds, m) => emit({ type: "wait", agent: `Sorter ${job.label}`, seconds, model: m }),
        });
        sortedDone++;
        emit({ type: "progress", stage: "sorter", done: sortedDone, total: sorterTotal, note: `${job.label} read by ${model.split("/").pop()}` });
        return out.statements.map((s) => ({
          ...s,
          interview: t.id,
          speaker: "interviewee" as const,
          links: s.links.filter((l) => hypotheses.some((h) => h.id === l.h)),
        }));
      });
      // 2. Quote checker (code), per pass: drop anything not found word for word; speaker read from the transcript.
      const verified = verify(sorted.flat(), transcripts);
      const passDropped: RunResult["dropped"] = [];
      const cards = speakerGuard(verified.cards, passDropped);
      return { cards, dropped: [...verified.dropped, ...passDropped] };
    })
  );
  emit({ type: "progress", stage: "verify", done: 0, total: 1 });
  let cards: EvidenceCard[];
  if (passes.length === 1) {
    cards = passes[0].cards;
    dropped.push(...passes[0].dropped);
  } else {
    // Quotes rejected by the checker in any pass are reported once per pass, labelled with the reader.
    passes.forEach((p, i) => dropped.push(...p.dropped.map((d) => ({ ...d, reason: `${d.reason} (reader ${i + 1})` }))));
    cards = mergePasses(passes.map((p) => p.cards), dropped);
  }
  emit({ type: "progress", stage: "verify", done: 1, total: 1, note: `${cards.length} kept, ${dropped.length} rejected` });

  // 3. Skeptic per hypothesis (larger model), Coach and Pattern agents (small model), side by side.
  let skDone = 0;
  emit({ type: "progress", stage: "skeptic", done: 0, total: hypotheses.length });
  emit({ type: "progress", stage: "coach", done: 0, total: 1 });
  emit({ type: "progress", stage: "patterns", done: 0, total: 1 });
  const [skeptic, coach, patterns] = await Promise.all([
    pool(hypotheses, 2, async (h) => {
      const v = await runSkeptic(h, cards, transcripts.length, log, cfg.smart, cfg.fast, emit);
      emit({ type: "progress", stage: "skeptic", done: ++skDone, total: hypotheses.length, note: h.id });
      return v;
    }),
    runCoach(cards, log, cfg.fast, cfg.alt, emit).then((c) => (emit({ type: "progress", stage: "coach", done: 1, total: 1 }), c)),
    runPatterns(round, hypotheses, cards, log, cfg.fast, cfg.alt, emit).then((p) => (emit({ type: "progress", stage: "patterns", done: 1, total: 1, note: `${p.length} found` }), p)),
  ]);

  return { mode: "live", round, passes: readers.length, patterns, transcripts, cards, dropped, skeptic, coach, log, redactions, ms: Date.now() - started };
}

/** Saved sample run of the demo startup (no model calls). Goes through the same quote checker as a live run. */
export function runSample(round: number, hypotheses: Hypothesis[], fallback?: string): RunResult {
  const started = Date.now();
  const s = SAMPLE_ROUNDS[round] ?? SAMPLE_ROUNDS[1];
  const { transcripts, redactions } = scrub(s.transcripts);
  // Sample links name hypotheses by id, or by the pattern they came from ("R1-P1"); map those to the founder's ids.
  const idFor = (h: string) => hypotheses.find((x) => x.id === h && !x.origin?.pattern)?.id ?? hypotheses.find((x) => x.origin?.pattern === h)?.id;
  const raw = s.cards.map((c) => ({
    ...c,
    links: c.links.map((l) => ({ ...l, h: idFor(l.h) ?? "" })).filter((l) => l.h),
  }));
  const { cards, dropped } = verify(raw, transcripts);
  const coach = s.coach.map((t) => ({ ...t, line: cards.find((c) => c.interview === t.interview && c.quote === t.original)?.line ?? 0 }));
  const skeptic = s.skeptic.map((k) => ({ ...k, h: idFor(k.h) ?? "" })).filter((k) => k.h);
  const cardId = (q: { interview: string; quote: string }) => cards.find((c) => c.interview === q.interview && c.quote === q.quote)?.id ?? "";
  const patterns = groundPatterns(round, s.patterns.map((p) => ({ text: p.text, why: p.why, cards: p.quotes.map(cardId) })), cards);
  return { mode: "sample", round, passes: 1, patterns, transcripts, cards, dropped, skeptic, coach, log: [], redactions, ms: Date.now() - started, fallback };
}

/* ---------------- Interview guide (before the interviews) ---------------- */

const GUIDE_SYSTEM = `You are the Guide agent in SignalCheck. You write an interview guide that tests the founder's hypotheses without biasing the answers, following "The Mom Test".
For each hypothesis:
- "questions": 3 or 4 open questions about the interviewee's PAST behaviour or a specific recent situation ("Tell me about the last time...", "What did you do...", "How long did that take?", "What do you use today?").
  Never pitch the product, never ask "would you...", never ask for an opinion of the idea, never suggest the answer.
- "strong": 2 short descriptions of answers that would count as strong evidence FOR it (things people did or paid).
- "kill": 2 short descriptions of answers that would count AGAINST it, using the founder's kill criterion.

Reply with JSON only:
{"sections":[{"h":"H1","questions":["..."],"strong":["..."],"kill":["..."]}]}`;

const guideSchema = z.object({
  sections: z.array(
    z.object({ h: z.string(), questions: z.array(z.string()).default([]), strong: z.array(z.string()).default([]), kill: z.array(z.string()).default([]) })
  ),
});

/** Code check on the guide: any generated question that fails the leading-question rules is removed and reported. */
export function checkGuide(sections: InterviewGuide["sections"], mode: InterviewGuide["mode"]): InterviewGuide {
  const rejected: InterviewGuide["rejected"] = [];
  const clean = sections.map((s) => ({
    ...s,
    questions: s.questions.filter((q) => {
      const why = leadingReason(q);
      if (why) rejected.push({ question: q, reason: why });
      return !why;
    }),
  }));
  return { sections: clean, rejected, mode };
}

export async function runGuide(hypotheses: Hypothesis[], log: CallLog[]): Promise<InterviewGuide> {
  const cfg = llmConfig();
  const out = await askJson({
    agent: "Guide",
    target: `${hypotheses.length} hypotheses`,
    model: cfg.fast,
    system: GUIDE_SYSTEM,
    user: `Founder's hypotheses:\n${hypothesesBlock(hypotheses)}`,
    schema: guideSchema,
    log,
    maxTokens: 1800,
    fallbackModel: cfg.alt,
  });
  const ids = new Set(hypotheses.map((h) => h.id));
  return checkGuide(out.sections.filter((s) => ids.has(s.h)), "live");
}

export function sampleGuide(hypotheses: Hypothesis[]): InterviewGuide | null {
  const sections = hypotheses.map((h) => DEMO_GUIDE[h.origin?.pattern ?? h.id] && { ...DEMO_GUIDE[h.origin?.pattern ?? h.id], h: h.id });
  if (sections.some((s) => !s)) return null;
  return checkGuide(sections as InterviewGuide["sections"], "sample");
}
