// Plain code, not AI: every number the founder sees is counted here from their reviewed cards.
import { EvidenceCard, Hypothesis, Label, Reviews, STRONG, WEAK } from "./types";

export function effectiveLabel(card: EvidenceCard, reviews: Reviews): Label {
  return reviews[card.id]?.label ?? card.label;
}

export function isCounted(card: EvidenceCard, reviews: Reviews) {
  // Pending cards count (the founder has not objected yet); rejected cards never count.
  return reviews[card.id]?.status !== "rejected";
}

export interface HypothesisScore {
  h: Hypothesis;
  strongSupport: string[]; // interview ids
  strongContra: string[];
  weakSupportCards: EvidenceCard[];
  strongSupportCards: EvidenceCard[];
  contraCards: EvidenceCard[];
  evidencePct: number; // share of interviews with strong supporting evidence
  meetsBar: boolean;
}

export function scoreHypothesis(h: Hypothesis, cards: EvidenceCard[], reviews: Reviews, totalInterviews: number): HypothesisScore {
  const linked = (c: EvidenceCard, stance: "supports" | "contradicts") =>
    c.links.some((l) => l.h === h.id && l.stance === stance) && isCounted(c, reviews);

  const strongSupportCards = cards.filter((c) => linked(c, "supports") && STRONG.includes(effectiveLabel(c, reviews)));
  const weakSupportCards = cards.filter((c) => linked(c, "supports") && WEAK.includes(effectiveLabel(c, reviews)));
  const contraCards = cards.filter((c) => linked(c, "contradicts") && effectiveLabel(c, reviews) !== "leading_question");

  const strongSupport = [...new Set(strongSupportCards.map((c) => c.interview))];
  const strongContra = [
    ...new Set(contraCards.filter((c) => STRONG.includes(effectiveLabel(c, reviews))).map((c) => c.interview)),
  ];
  const evidencePct = totalInterviews ? Math.round((strongSupport.length / totalInterviews) * 100) : 0;

  return {
    h,
    strongSupport,
    strongContra,
    weakSupportCards,
    strongSupportCards,
    contraCards,
    evidencePct,
    meetsBar: strongSupport.length >= h.killMin,
  };
}
