export const LABELS = [
  "past_behavior",
  "workaround",
  "spend",
  "compliment",
  "hypothetical",
  "opinion",
  "leading_question",
] as const;
export type Label = (typeof LABELS)[number];

export const STRONG: Label[] = ["past_behavior", "workaround", "spend"];
export const WEAK: Label[] = ["compliment", "hypothetical", "opinion"];

export const LABEL_TEXT: Record<Label, string> = {
  past_behavior: "past behaviour",
  workaround: "workaround",
  spend: "money / time spent",
  compliment: "compliment",
  hypothetical: "hypothetical",
  opinion: "opinion",
  leading_question: "leading question",
};

export function labelClass(l: Label) {
  if (STRONG.includes(l)) return "strong";
  if (l === "leading_question") return "leading";
  return "weak";
}

export type Stance = "supports" | "contradicts";

export interface Hypothesis {
  id: string; // "H1"
  text: string;
  killMin: number; // drop it if fewer than killMin interviews show strong supporting evidence
  killText: string; // the founder's own words for the criterion
  origin?: { round: number; pattern?: string }; // round it was first tested in; pattern id if it came from a found pattern
}

export interface Transcript {
  id: string; // "I1"
  name: string; // file name
  text: string;
}

export interface EvidenceCard {
  id: string;
  interview: string; // "I3"
  line: number; // 1-based line in the scrubbed transcript
  quote: string;
  speaker: "interviewee" | "interviewer";
  label: Label;
  links: { h: string; stance: Stance }[];
  why: string;
  // Label confidence (only with several Sorter passes): how many passes found this line and agreed on the label.
  agreement?: { found: number; labelVotes: number; of: number; labels: Partial<Record<Label, number>> };
}

/** Something several interviewees did that no hypothesis covers. Untested until a later round checks it. */
export interface Pattern {
  id: string; // "R1-P1"
  round: number;
  text: string;
  why: string;
  evidence: { interview: string; line: number; quote: string }[];
}

export interface SkepticView {
  h: string;
  caseAgainst: string;
  politeSupport: string[]; // quotes that only look like support
  missing: string;
  nextQuestions: string[];
}

export interface CoachTip {
  interview: string;
  line: number;
  original: string;
  why: string;
  better: string;
}

export interface CallLog {
  agent: string;
  model: string;
  target: string;
  promptTokens: number;
  completionTokens: number;
  ms: number;
  retries: number;
}

export interface RunResult {
  mode: "live" | "sample";
  round: number;
  passes: number; // Sorter passes per interview (1, or 3 for label agreement)
  patterns: Pattern[];
  fallback?: string; // why a live run was replaced by the saved sample run
  transcripts: Transcript[]; // scrubbed text, as the models saw it
  cards: EvidenceCard[];
  dropped: { interview: string; quote: string; reason: string }[];
  skeptic: SkepticView[];
  coach: CoachTip[];
  log: CallLog[];
  redactions: number;
  ms: number;
}

export type Review = { status: "pending" | "accepted" | "rejected"; label?: Label };
export type Reviews = Record<string, Review>;

export type DecisionChoice = "keep" | "more" | "change";
export interface Decision {
  choice?: DecisionChoice;
  reason: string;
}

/** Streamed by /api/analyze while the pipeline runs. */
export type Stage = "scrub" | "sorter" | "verify" | "skeptic" | "coach" | "patterns";
export type ProgressEvent =
  | { type: "progress"; stage: Stage; done: number; total: number; note?: string }
  | { type: "wait"; agent: string; seconds: number; model: string }
  | { type: "result"; data: RunResult }
  | { type: "error"; error: string; busy: boolean };

export interface CompletedRound {
  n: number;
  hypotheses: Hypothesis[];
  gut: Record<string, number>;
  run: RunResult;
  reviews: Reviews;
  decisions: Record<string, Decision>;
  retired: string[]; // hypothesis ids the founder retired at the end of this round
  tested: string[]; // pattern ids the founder chose to test next round
}

export interface InterviewGuide {
  sections: { h: string; questions: string[]; strong: string[]; kill: string[] }[];
  rejected: { question: string; reason: string }[];
  mode: "live" | "sample";
}
