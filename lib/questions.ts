// Plain code, no model: flags interview questions that pitch, ask for a prediction or suggest the answer (The Mom Test).
// Used on the founder's own questions, on the Sorter's "leading question" labels and on the Guide agent's output.

const RULES: { re: RegExp; why: string }[] = [
  { re: /\b(would|wouldn't|will you|could you see)\b/i, why: "asks for a prediction about the future" },
  { re: /\bif (we|i|there|you had|it)\b/i, why: "asks about a hypothetical product or situation" },
  { re: /\b(do you think|what do you think of|how do you feel about)\b/i, why: "asks for an opinion" },
  { re: /\b(right\?|isn't it|don't you|wouldn't it|aren't you)/i, why: "suggests the answer" },
  { re: /\b(great|useful|cool|love|awesome|helpful|good idea)\b/i, why: "invites a compliment" },
  { re: /\b(pay for|switch|try it|sign up|buy|use (it|this|our))\b/i, why: "pitches the product or asks for a commitment" },
];

/** Reason the question would produce unreliable answers, or null if it looks like a good open question. */
export function leadingReason(q: string): string | null {
  for (const r of RULES) {
    const m = q.match(r.re);
    if (m) return `"${m[0].replace(/\?$/, "")}" ${r.why}`;
  }
  return null;
}

export const isOpenQuestion = (q: string) => leadingReason(q) === null;
