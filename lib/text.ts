// Plain code that runs before and after the models: PII scrubbing and quote verification.
import { EvidenceCard, Transcript } from "./types";

const INTERVIEWER = /^(interviewer|me|founder|q|host|us)$/i;
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const URL_RE = /\bhttps?:\/\/\S+|\bwww\.\S+/g;
const PHONE = /\+?\d[\d ().-]{7,}\d/g;

/** Replace speaker names, emails, links and phone numbers with placeholders. */
export function scrub(transcripts: Transcript[]): { transcripts: Transcript[]; redactions: number } {
  let redactions = 0;
  const out = transcripts.map((t) => {
    const names = new Set<string>();
    const lines = t.text.replace(/\r\n?/g, "\n").split("\n");
    const relabelled = lines.map((line) => {
      const m = line.match(/^\s*([A-Za-zÀ-ÿ][\wÀ-ÿ'’. -]{0,30}?)\s*:\s+(.*)$/);
      if (!m) return line;
      const [, who, rest] = m;
      if (INTERVIEWER.test(who.trim())) return `Interviewer: ${rest}`;
      if (!/^interviewee$/i.test(who.trim()) && !names.has(who.trim())) {
        names.add(who.trim());
        redactions++;
      }
      return `Interviewee: ${rest}`;
    });
    const text = relabelled
      .map((line) => {
        let l = line;
        l = l.replace(EMAIL, () => (redactions++, "[email]"));
        l = l.replace(URL_RE, () => (redactions++, "[link]"));
        l = l.replace(PHONE, (s) => (s.replace(/\D/g, "").length >= 9 ? (redactions++, "[phone]") : s));
        for (const n of names) {
          for (const part of [n, ...n.split(" ")]) {
            if (part.length < 3) continue;
            const re = new RegExp(`\\b${part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g");
            l = l.replace(re, () => (redactions++, "[name]"));
          }
        }
        return l;
      })
      .join("\n");
    return { ...t, text };
  });
  return { transcripts: out, redactions };
}

export function numbered(t: Transcript, from = 0, to?: number) {
  return t.text
    .split("\n")
    .map((l, i) => `${String(i + 1).padStart(3, " ")} | ${l}`)
    .slice(from, to)
    .join("\n");
}

/**
 * Split a long transcript into line ranges of at most `maxChars`, so one Sorter request stays inside the free tier's
 * per-minute token budget (8,000 tokens on Groq, prompt + reply). Line numbers stay those of the full transcript.
 */
export function chunkLines(t: Transcript, maxChars = 12000): { from: number; to: number }[] {
  const lines = t.text.split("\n");
  const out: { from: number; to: number }[] = [];
  let from = 0;
  let size = 0;
  lines.forEach((l, i) => {
    if (size + l.length > maxChars && i > from) {
      out.push({ from, to: i });
      from = i;
      size = 0;
    }
    size += l.length + 1;
  });
  out.push({ from, to: lines.length });
  return out;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^["'\s]+|["'\s.,!?;:]+$/g, "")
    .trim();

type Unverified = Omit<EvidenceCard, "id" | "line" | "speaker"> & { line?: number; speaker?: EvidenceCard["speaker"] };

/**
 * Keep only cards whose quote appears word for word in the cited transcript.
 * The line number and speaker are taken from the transcript itself, never from the model.
 */
export function verify(raw: Unverified[], transcripts: Transcript[]) {
  const byId = new Map(transcripts.map((t) => [t.id, t.text.split("\n")]));
  const cards: EvidenceCard[] = [];
  const dropped: { interview: string; quote: string; reason: string }[] = [];
  const seen = new Set<string>();

  for (const c of raw) {
    const lines = byId.get(c.interview);
    const q = norm(c.quote ?? "");
    if (!lines) {
      dropped.push({ interview: c.interview, quote: c.quote, reason: "Unknown interview" });
      continue;
    }
    if (q.length < 6) {
      dropped.push({ interview: c.interview, quote: c.quote, reason: "Quote too short to check" });
      continue;
    }
    // Prefer the line the model cited, then search the whole transcript.
    const order = c.line && c.line >= 1 && c.line <= lines.length ? [c.line - 1, ...lines.keys()] : [...lines.keys()];
    const idx = order.find((i) => norm(lines[i]).includes(q));
    if (idx === undefined) {
      dropped.push({ interview: c.interview, quote: c.quote, reason: "Not found word for word in the transcript" });
      continue;
    }
    const key = `${c.interview}|${q}`;
    if (seen.has(key)) continue;
    seen.add(key);
    cards.push({
      id: `${c.interview}-${cards.length + 1}`,
      interview: c.interview,
      line: idx + 1,
      quote: c.quote.trim(),
      speaker: /^interviewer:/i.test(lines[idx]) ? "interviewer" : "interviewee",
      label: c.label,
      links: c.links,
      why: c.why,
    });
  }
  return { cards, dropped };
}
