// Synthetic demo data. Every person and company here is made up.
//
// The interviews contain planted signals so the demo shows the whole workflow:
// compliments and "I would" answers, leading questions, one hypothesis the evidence supports (H2),
// one it does not (H3), and one that only looks supported until the founder applies their own criterion (H1).
//
// SAMPLE_RAW_CARDS is a hand-written stand-in for the Sorter agent's raw output, used when no API key is set
// or when the founder picks "saved sample run". It deliberately includes the kinds of mistakes a model makes
// (one invented quote, one wrong label, two loose links to H1) so the checkpoints have something to catch.
// It goes through the same quote checker and counter as a live run.

import { CoachTip, EvidenceCard, Hypothesis, InterviewGuide, SkepticView, Transcript } from "./types";

export const DEMO_STARTUP = {
  name: "Dunly",
  pitch: "Automatic, polite payment reminders for freelance designers.",
};

export const DEMO_HYPOTHESES: Hypothesis[] = [
  {
    id: "H1",
    text: "Freelance designers lose 3+ hours a week chasing late invoices.",
    killMin: 3,
    killText: "Drop H1 if fewer than 3 of 8 people describe spending hours chasing late invoices in the last 3 months.",
  },
  {
    id: "H2",
    text: "Designers already spend money or serious time trying to get paid faster.",
    killMin: 2,
    killText: "Drop H2 if fewer than 2 of 8 people describe paying for a tool, person or service to get paid faster.",
  },
  {
    id: "H3",
    text: "Designers would switch invoicing tools to get automatic payment reminders.",
    killMin: 3,
    killText: "Drop H3 if fewer than 3 of 8 people have actually changed tools or habits to get reminders.",
  },
];

export const DEMO_GUT: Record<string, number> = { H1: 80, H2: 50, H3: 70 };

const t = (s: string) => s.trim().replace(/^\s+/gm, "");

export const DEMO_TRANSCRIPTS: Transcript[] = [
  {
    id: "I1",
    name: "interview_01_lea.txt",
    text: t(`
      Interviewer: Thanks for doing this. Can you tell me about the last time a client paid you late?
      Lea: Hmm, it doesn't happen that often to be honest. Most of my clients are agencies and they pay on 30 days.
      Interviewer: When was the last time it did happen?
      Lea: Maybe in March? A startup took about two months to pay for a logo project.
      Interviewer: What did you do about it?
      Lea: I sent one reminder email and then they paid. It took me five minutes.
      Interviewer: Wouldn't it be great if an app sent those reminders for you?
      Lea: Yeah, that sounds really useful, I'd love that.
      Interviewer: Would you pay for something like that?
      Lea: Probably, if it was cheap. Maybe 10 euros a month?
      Interviewer: What do you use for invoicing today?
      Lea: A spreadsheet and a Word template. It works fine for me.
      Interviewer: Anything else that frustrates you about getting paid?
      Lea: Not really. Taxes are the painful part, not invoices.
    `),
  },
  {
    id: "I2",
    name: "interview_02_tom.txt",
    text: t(`
      Interviewer: How do you usually get paid for a commission?
      Tom: Half upfront, half on delivery. I started doing that after getting burned in 2023.
      Interviewer: What happened in 2023?
      Tom: A client disappeared with 1,800 euros unpaid. I spent weeks emailing them and never got it.
      Interviewer: Since you started taking deposits, how often do you chase payments?
      Tom: Almost never. Maybe twice this year.
      Interviewer: So an automatic reminder tool would help you a lot, right?
      Tom: Honestly that sounds really cool, I'd love that.
      Interviewer: How do you send invoices today?
      Tom: Through my bank's business app. It already has a reminder button, but I've never used it.
      Interviewer: Why not?
      Tom: I prefer to write to clients myself. An automatic email feels rude.
    `),
  },
  {
    id: "I3",
    name: "interview_03_sara.txt",
    text: t(`
      Interviewer: Walk me through what happens after you send an invoice.
      Sara: Honestly, chasing is a part-time job for me. I have about twelve small clients at any time.
      Interviewer: When did you last chase one?
      Sara: Yesterday. I spent most of Monday morning going through my spreadsheet and writing reminder emails, maybe three hours.
      Interviewer: Is that a typical week?
      Sara: Most weeks, yes. Some weeks less, but it's never zero.
      Interviewer: What have you tried to fix it?
      Sara: I pay a virtual assistant 120 euros a month, partly to send reminders. She quit in October, so I'm back to doing it myself.
      Interviewer: Would you switch invoicing tools to get automatic reminders?
      Sara: I'd probably switch, yes.
      Interviewer: Can I follow up with you later?
      Sara: Sure, my email is sara.k@pixelmail.fr if you need anything else.
    `),
  },
  {
    id: "I4",
    name: "interview_04_hugo.txt",
    text: t(`
      Interviewer: How much time do you spend on admin in a normal week?
      Hugo: Maybe an hour, mostly answering emails.
      Interviewer: And chasing invoices?
      Hugo: Rarely. My clients are big brands; they pay late but they always pay, so I don't chase.
      Interviewer: How late?
      Hugo: Sixty to ninety days. It's annoying for cash flow, but chasing doesn't speed them up.
      Interviewer: What do you do about the cash-flow gap?
      Hugo: Last year I used an invoice financing service twice and paid about 3% each time to get the money early.
      Interviewer: Wouldn't it be great to never think about invoices again?
      Hugo: Sure, who wouldn't want that.
    `),
  },
  {
    id: "I5",
    name: "interview_05_ines.txt",
    text: t(`
      Interviewer: Tell me about the last invoice that was paid late.
      Ines: Last month I sent four reminder emails for one invoice. The client paid after six weeks.
      Interviewer: How long did that take you?
      Ines: Each email maybe twenty minutes, because I rewrite them to sound polite. So over an hour for one invoice.
      Interviewer: How often does that happen?
      Ines: Two or three clients a month, so a few hours a month, not a week.
      Interviewer: Have you done anything to reduce it?
      Ines: Now I take 30% upfront, so it's mostly fine.
      Interviewer: Do you think other designers have this problem?
      Ines: Oh, everyone complains about it, it's a huge problem.
    `),
  },
  {
    id: "I6",
    name: "interview_06_nadia.txt",
    text: t(`
      Interviewer: How do you handle invoices today?
      Nadia: I switched to a paid invoicing app last year, about 15 euros a month, mainly for the automatic reminders.
      Interviewer: Has it helped?
      Nadia: Yes, I used to lose a whole afternoon a week on follow-ups. Now it's maybe thirty minutes.
      Interviewer: What would make you switch away from it?
      Nadia: Nothing really, it does the job. Moving all my clients over would be a pain.
      Interviewer: If we built something better, would you try it?
      Nadia: Maybe, I'd have a look.
    `),
  },
  {
    id: "I7",
    name: "interview_07_karim.txt",
    text: t(`
      Interviewer: How did you find your last client?
      Karim: Through a friend. I only do freelance on weekends, I have a full-time job.
      Interviewer: Has anyone ever paid you late?
      Karim: Once, but it was a friend's company so I didn't want to push.
      Interviewer: What did you do?
      Karim: Nothing, I waited. They paid after a couple of months.
      Interviewer: Do you think a tool that chases for you is a good idea?
      Karim: I think it's a great idea, you should build it!
      Interviewer: Thanks Karim, that's really helpful.
      Karim: No problem, text me at +33 6 12 34 56 78 if you want me to test it.
    `),
  },
  {
    id: "I8",
    name: "interview_08_julie.txt",
    text: t(`
      Interviewer: What's the most annoying part of running your freelance business?
      Julie: Finding clients. Getting paid is fine; finding the next project is what keeps me up at night.
      Interviewer: When did you last chase a payment?
      Julie: Two weeks ago, a client was ten days late. I called them, it took ten minutes.
      Interviewer: How about the rest of the month?
      Julie: Nothing else. I invoice through a platform that holds the money in escrow, so most clients pay upfront.
      Interviewer: Would automatic reminders be useful for you?
      Julie: I would use it if it were free, I guess.
    `),
  },
];

type Raw = Omit<EvidenceCard, "id" | "line"> & { line?: number };
const sup = (h: string) => ({ h, stance: "supports" as const });
const con = (h: string) => ({ h, stance: "contradicts" as const });
const ee = "interviewee" as const;
const er = "interviewer" as const;

export const SAMPLE_RAW_CARDS: Raw[] = [
  // I1
  { interview: "I1", speaker: ee, label: "past_behavior", quote: "Most of my clients are agencies and they pay on 30 days.", links: [con("H1")], why: "Describes how clients actually pay: on time, no chasing." },
  { interview: "I1", speaker: ee, label: "past_behavior", quote: "I sent one reminder email and then they paid. It took me five minutes.", links: [con("H1")], why: "Last late payment cost five minutes, not hours." },
  { interview: "I1", speaker: er, label: "leading_question", quote: "Wouldn't it be great if an app sent those reminders for you?", links: [], why: "Suggests the answer and pitches the product." },
  { interview: "I1", speaker: ee, label: "compliment", quote: "Yeah, that sounds really useful, I'd love that.", links: [sup("H3")], why: "Reaction to a pitch, not a description of behaviour." },
  { interview: "I1", speaker: er, label: "leading_question", quote: "Would you pay for something like that?", links: [], why: "Asks about future behaviour, which people overestimate." },
  { interview: "I1", speaker: ee, label: "hypothetical", quote: "Probably, if it was cheap. Maybe 10 euros a month?", links: [sup("H3")], why: "A guess about the future." },
  { interview: "I1", speaker: ee, label: "past_behavior", quote: "A spreadsheet and a Word template. It works fine for me.", links: [con("H3")], why: "Happy with the current setup." },
  { interview: "I1", speaker: ee, label: "opinion", quote: "Taxes are the painful part, not invoices.", links: [con("H1")], why: "Points to a different pain." },
  // I2
  { interview: "I2", speaker: ee, label: "workaround", quote: "Half upfront, half on delivery. I started doing that after getting burned in 2023.", links: [con("H1")], why: "Already solved the problem with deposits." },
  { interview: "I2", speaker: ee, label: "past_behavior", quote: "A client disappeared with 1,800 euros unpaid. I spent weeks emailing them and never got it.", links: [sup("H1")], why: "Spent weeks chasing an unpaid invoice." },
  { interview: "I2", speaker: ee, label: "past_behavior", quote: "Almost never. Maybe twice this year.", links: [con("H1")], why: "Rarely chases today." },
  { interview: "I2", speaker: er, label: "leading_question", quote: "So an automatic reminder tool would help you a lot, right?", links: [], why: "Asks for agreement." },
  { interview: "I2", speaker: ee, label: "compliment", quote: "Honestly that sounds really cool, I'd love that.", links: [sup("H3")], why: "Polite reaction to a leading question." },
  { interview: "I2", speaker: ee, label: "past_behavior", quote: "It already has a reminder button, but I've never used it.", links: [con("H3")], why: "Has automatic reminders available and does not use them." },
  { interview: "I2", speaker: ee, label: "opinion", quote: "I prefer to write to clients myself. An automatic email feels rude.", links: [con("H3")], why: "Dislikes automated reminders." },
  // I3
  { interview: "I3", speaker: ee, label: "opinion", quote: "Honestly, chasing is a part-time job for me.", links: [sup("H1")], why: "Strong feeling, but a generalisation." },
  { interview: "I3", speaker: ee, label: "past_behavior", quote: "I spent most of Monday morning going through my spreadsheet and writing reminder emails, maybe three hours.", links: [sup("H1")], why: "A specific recent week with about three hours of chasing." },
  { interview: "I3", speaker: ee, label: "past_behavior", quote: "Most weeks, yes. Some weeks less, but it's never zero.", links: [sup("H1")], why: "Says it recurs weekly." },
  { interview: "I3", speaker: ee, label: "spend", quote: "I pay a virtual assistant 120 euros a month, partly to send reminders.", links: [sup("H2")], why: "Already pays money to get paid faster." },
  { interview: "I3", speaker: ee, label: "past_behavior", quote: "I spend at least five hours a week chasing clients.", links: [sup("H1")], why: "Quantifies weekly chasing time." }, // invented: not in the transcript
  { interview: "I3", speaker: er, label: "leading_question", quote: "Would you switch invoicing tools to get automatic reminders?", links: [], why: "Asks for a prediction about future behaviour." },
  { interview: "I3", speaker: ee, label: "hypothetical", quote: "I'd probably switch, yes.", links: [sup("H3")], why: "A prediction, not a past action." },
  // I4
  { interview: "I4", speaker: ee, label: "past_behavior", quote: "Rarely. My clients are big brands; they pay late but they always pay, so I don't chase.", links: [con("H1")], why: "Does not chase at all." },
  { interview: "I4", speaker: ee, label: "opinion", quote: "It's annoying for cash flow, but chasing doesn't speed them up.", links: [con("H3")], why: "Believes reminders would not change payment speed." },
  { interview: "I4", speaker: ee, label: "spend", quote: "Last year I used an invoice financing service twice and paid about 3% each time to get the money early.", links: [sup("H2")], why: "Paid fees to get paid faster." },
  { interview: "I4", speaker: er, label: "leading_question", quote: "Wouldn't it be great to never think about invoices again?", links: [], why: "Suggests the answer." },
  { interview: "I4", speaker: ee, label: "compliment", quote: "Sure, who wouldn't want that.", links: [sup("H1")], why: "Agreement with a leading question." },
  // I5
  { interview: "I5", speaker: ee, label: "past_behavior", quote: "Last month I sent four reminder emails for one invoice.", links: [sup("H1")], why: "Recent, specific chasing." },
  { interview: "I5", speaker: ee, label: "spend", quote: "Each email maybe twenty minutes, because I rewrite them to sound polite. So over an hour for one invoice.", links: [sup("H1")], why: "Real time spent on one late invoice." },
  { interview: "I5", speaker: ee, label: "past_behavior", quote: "Two or three clients a month, so a few hours a month, not a week.", links: [con("H1")], why: "Hours per month, below the 3 hours a week in H1." },
  { interview: "I5", speaker: ee, label: "workaround", quote: "Now I take 30% upfront, so it's mostly fine.", links: [con("H1")], why: "Deposits reduce the problem." },
  { interview: "I5", speaker: ee, label: "past_behavior", quote: "Oh, everyone complains about it, it's a huge problem.", links: [sup("H1")], why: "Describes a widespread problem among peers." }, // wrong label on purpose: this is an opinion
  // I6
  { interview: "I6", speaker: ee, label: "spend", quote: "I switched to a paid invoicing app last year, about 15 euros a month, mainly for the automatic reminders.", links: [sup("H2"), sup("H3")], why: "Pays monthly and switched tools for reminders." },
  { interview: "I6", speaker: ee, label: "past_behavior", quote: "I used to lose a whole afternoon a week on follow-ups.", links: [sup("H1")], why: "Lost hours a week to follow-ups." },
  { interview: "I6", speaker: ee, label: "opinion", quote: "Nothing really, it does the job. Moving all my clients over would be a pain.", links: [con("H3")], why: "Switching cost is high; current tool is good enough." },
  { interview: "I6", speaker: er, label: "leading_question", quote: "If we built something better, would you try it?", links: [], why: "Hypothetical question about our product." },
  { interview: "I6", speaker: ee, label: "hypothetical", quote: "Maybe, I'd have a look.", links: [sup("H3")], why: "Non-committal prediction." },
  // I7
  { interview: "I7", speaker: ee, label: "past_behavior", quote: "Nothing, I waited. They paid after a couple of months.", links: [con("H1")], why: "Did not chase at all." },
  { interview: "I7", speaker: er, label: "leading_question", quote: "Do you think a tool that chases for you is a good idea?", links: [], why: "Asks for an opinion on the idea." },
  { interview: "I7", speaker: ee, label: "compliment", quote: "I think it's a great idea, you should build it!", links: [sup("H3")], why: "Encouragement, not evidence." },
  // I8
  { interview: "I8", speaker: ee, label: "opinion", quote: "Getting paid is fine; finding the next project is what keeps me up at night.", links: [con("H1")], why: "Bigger pain is finding clients." },
  { interview: "I8", speaker: ee, label: "past_behavior", quote: "Two weeks ago, a client was ten days late. I called them, it took ten minutes.", links: [con("H1")], why: "Recent chasing took ten minutes." },
  { interview: "I8", speaker: ee, label: "workaround", quote: "I invoice through a platform that holds the money in escrow, so most clients pay upfront.", links: [con("H1")], why: "Escrow removes most chasing." },
  { interview: "I8", speaker: er, label: "leading_question", quote: "Would automatic reminders be useful for you?", links: [], why: "Asks for a prediction." },
  { interview: "I8", speaker: ee, label: "hypothetical", quote: "I would use it if it were free, I guess.", links: [sup("H3")], why: "Conditional and lukewarm." },
];

export const SAMPLE_SKEPTIC: SkepticView[] = [
  {
    h: "H1",
    caseAgainst:
      "Only one person (I3) describes losing hours every week right now. I2's weeks of chasing were in 2023 and they have used deposits since, and I6's lost afternoons stopped when they switched apps, so neither meets your 'last 3 months' bar. Several already handle it with deposits, escrow or one quick email (I1, I2, I5, I8). I5 describes a few hours a month, not a week.",
    politeSupport: ["Sure, who wouldn't want that.", "Oh, everyone complains about it, it's a huge problem."],
    missing: "Recent, specific weeks with 3+ hours of chasing from anyone other than I3.",
    nextQuestions: [
      "Walk me through the last week you chased a payment. How long did each follow-up take?",
      "What did you do the last time a client was more than 30 days late?",
      "Which of your clients pay late, and what do they have in common?",
    ],
  },
  {
    h: "H2",
    caseAgainst:
      "Three people already pay to get paid faster (a virtual assistant, invoice financing, a paid invoicing app), which clears your bar. But the money goes to different jobs: I4 pays for cash flow, not reminders, so a reminder tool would not replace that spend.",
    politeSupport: [],
    missing: "How much each of them would pay for reminders specifically, compared with what they pay now.",
    nextQuestions: [
      "What exactly does your assistant do for invoices, and how long does it take her each month?",
      "When you used invoice financing, what made it worth 3%?",
    ],
  },
  {
    h: "H3",
    caseAgainst:
      "Only one person (I6) has actually changed tools for reminders, and they would not switch again. Seven of the eight 'supporting' answers are compliments or guesses given right after leading questions. Two people already have reminder features and do not use them (I2) or find them unhelpful (I4).",
    politeSupport: [
      "Yeah, that sounds really useful, I'd love that.",
      "Honestly that sounds really cool, I'd love that.",
      "I think it's a great idea, you should build it!",
      "I'd probably switch, yes.",
    ],
    missing: "Anyone who has searched for, trialled or paid for a reminder tool in the last year.",
    nextQuestions: [
      "Have you ever looked for a tool to send reminders? What did you try, and why did you stop?",
      "Your bank app has a reminder button. Tell me about the last time you considered using it.",
    ],
  },
];

export const SAMPLE_COACH: CoachTip[] = [
  { interview: "I1", line: 0, original: "Wouldn't it be great if an app sent those reminders for you?", why: "It pitches the solution and invites a polite yes.", better: "What did you do the last time a client paid late?" },
  { interview: "I1", line: 0, original: "Would you pay for something like that?", why: "People overestimate what they will pay in the future.", better: "What do you pay for today to manage invoices?" },
  { interview: "I2", line: 0, original: "So an automatic reminder tool would help you a lot, right?", why: "It asks for agreement instead of facts.", better: "Since you started taking deposits, what still goes wrong with payments?" },
  { interview: "I3", line: 0, original: "Would you switch invoicing tools to get automatic reminders?", why: "A prediction, not a past action.", better: "Have you ever switched invoicing tools? What made you do it?" },
  { interview: "I4", line: 0, original: "Wouldn't it be great to never think about invoices again?", why: "Nobody says no to this, so the answer tells you nothing.", better: "What does a late payment cost you, in time or money?" },
  { interview: "I6", line: 0, original: "If we built something better, would you try it?", why: "It asks about your product instead of their life.", better: "What would have to go wrong with your current app for you to look elsewhere?" },
  { interview: "I7", line: 0, original: "Do you think a tool that chases for you is a good idea?", why: "Asks for an opinion on your idea, which invites compliments.", better: "Tell me about the time that friend's company paid you late. What did it cost you?" },
  { interview: "I8", line: 0, original: "Would automatic reminders be useful for you?", why: "A yes/no prediction.", better: "Walk me through the last time you followed up on a payment." },
];

/* ---------------- Round 2 (synthetic) ----------------
 * After round 1 the demo founder retires H3, keeps testing H1 and H2, and tests the two patterns the Pattern agent found.
 * The questions follow the Coach's rewrites, so only one leading question is left.
 */

export const DEMO_R2_PATTERN_HYPOTHESES: Record<string, Omit<Hypothesis, "id">> = {
  "R1-P1": {
    text: "Designers who have been paid late now take a deposit or use escrow instead of chasing.",
    killMin: 3,
    killText: "Drop it if fewer than 3 of 6 people describe taking a deposit or using escrow because of a late payment.",
  },
  "R1-P2": {
    text: "Designers write payment reminders personally because automated ones feel rude to clients.",
    killMin: 2,
    killText: "Drop it if fewer than 2 of 6 people describe rewriting or personally sending reminders in the last 3 months.",
  },
};

export const DEMO_R2_GUT: Record<string, number> = { H1: 40, H2: 70, "R1-P1": 60, "R1-P2": 50 };

export const DEMO_R2_TRANSCRIPTS: Transcript[] = [
  {
    id: "I1",
    name: "r2_interview_01_marc.txt",
    text: t(`
      Interviewer: Tell me about the last time a client paid you late.
      Marc: Last month, a restaurant owner. I sent one reminder and they paid two days later. Fifteen minutes, tops.
      Interviewer: How do you usually get paid for a project?
      Marc: Fifty percent before I start. I began doing that in 2024 after a client vanished with my final payment.
      Interviewer: How do you write your reminders?
      Marc: I copy the same template every time and change the name. No time to be creative.
    `),
  },
  {
    id: "I2",
    name: "r2_interview_02_chloe.txt",
    text: t(`
      Interviewer: Walk me through last week, from an invoicing point of view.
      Chloe: Two clients were late, so I spent about four hours on Thursday chasing them by email and phone.
      Interviewer: How did you write those emails?
      Chloe: I rewrite every reminder so it stays friendly. These clients send me repeat work, I can't sound annoyed.
      Interviewer: What do you pay for today that touches invoicing?
      Chloe: My accountant, 80 euros a month. She also chases the worst payers for me once they pass 60 days.
    `),
  },
  {
    id: "I3",
    name: "r2_interview_03_yann.txt",
    text: t(`
      Interviewer: How do clients pay you today?
      Yann: Through a freelance platform that holds the money until I deliver. I moved there after two bad experiences.
      Interviewer: When did you last chase a payment?
      Yann: I honestly can't remember. Since I moved to the platform I never chase.
      Interviewer: What does the platform cost you?
      Yann: Ten percent of each project. Expensive, but I sleep better.
    `),
  },
  {
    id: "I4",
    name: "r2_interview_04_sofia.txt",
    text: t(`
      Interviewer: Tell me about the last reminder you sent.
      Sofia: Two weeks ago. I wrote it myself, I always do now.
      Interviewer: Why always yourself?
      Sofia: I turned on the automatic reminders in my invoicing app last spring, and a client told me they felt pushy. I switched them off the same day.
      Interviewer: How else do you protect yourself from late payments?
      Sofia: I ask for 40% upfront on every new client since last year.
      Interviewer: How much time does chasing take you?
      Sofia: About an hour a month. It's not the time, it's the awkwardness.
    `),
  },
  {
    id: "I5",
    name: "r2_interview_05_paul.txt",
    text: t(`
      Interviewer: How do you get paid on a typical project?
      Paul: Full invoice at the end. My clients are long-term, I trust them, so no deposits.
      Interviewer: When did you last follow up on a payment?
      Paul: Last Tuesday. I spent about two hours on follow-ups. Usually it's an hour or two a week.
      Interviewer: Would you pay to have that done for you?
      Paul: Maybe, depends on the price.
    `),
  },
  {
    id: "I6",
    name: "r2_interview_06_amira.txt",
    text: t(`
      Interviewer: What happened the last time a client paid late?
      Amira: A retailer was a month late. I called them myself, I never send automatic emails to clients.
      Interviewer: What do you do so it happens less?
      Amira: I take 30% upfront, and for big retail orders I use a factoring service. It costs me 2% but I get paid in a week.
      Interviewer: When did you start using it?
      Amira: In September, after the retailer.
    `),
  },
];

const r2 = (h: string) => h; // readability: links below use hypothesis ids or the pattern ids R1-P1 / R1-P2

export const SAMPLE_R2_RAW_CARDS: Raw[] = [
  { interview: "I1", speaker: ee, label: "past_behavior", quote: "Last month, a restaurant owner. I sent one reminder and they paid two days later. Fifteen minutes, tops.", links: [con("H1")], why: "Most recent late payment took fifteen minutes." },
  { interview: "I1", speaker: ee, label: "workaround", quote: "Fifty percent before I start. I began doing that in 2024 after a client vanished with my final payment.", links: [sup(r2("R1-P1"))], why: "Takes a deposit because of a past late payment." },
  { interview: "I1", speaker: ee, label: "past_behavior", quote: "I copy the same template every time and change the name.", links: [con(r2("R1-P2"))], why: "Does not personalise reminders." },
  { interview: "I2", speaker: ee, label: "past_behavior", quote: "Two clients were late, so I spent about four hours on Thursday chasing them by email and phone.", links: [sup("H1")], why: "Four hours of chasing in a specific recent week." },
  { interview: "I2", speaker: ee, label: "past_behavior", quote: "I rewrite every reminder so it stays friendly.", links: [sup(r2("R1-P2"))], why: "Personally rewrites reminders to protect the relationship." },
  { interview: "I2", speaker: ee, label: "spend", quote: "My accountant, 80 euros a month. She also chases the worst payers for me once they pass 60 days.", links: [sup("H2")], why: "Pays someone who chases payments." },
  { interview: "I3", speaker: ee, label: "workaround", quote: "Through a freelance platform that holds the money until I deliver. I moved there after two bad experiences.", links: [sup(r2("R1-P1"))], why: "Uses escrow because of past late payments." },
  { interview: "I3", speaker: ee, label: "past_behavior", quote: "Since I moved to the platform I never chase.", links: [con("H1")], why: "No chasing at all." },
  { interview: "I3", speaker: ee, label: "spend", quote: "Ten percent of each project. Expensive, but I sleep better.", links: [sup("H2")], why: "Pays a platform fee partly to be sure of payment." },
  { interview: "I4", speaker: ee, label: "past_behavior", quote: "Two weeks ago. I wrote it myself, I always do now.", links: [sup(r2("R1-P2"))], why: "Recently wrote a reminder personally." },
  { interview: "I4", speaker: ee, label: "past_behavior", quote: "I turned on the automatic reminders in my invoicing app last spring, and a client told me they felt pushy. I switched them off the same day.", links: [sup(r2("R1-P2"))], why: "Tried automatic reminders and stopped after a complaint." },
  { interview: "I4", speaker: ee, label: "workaround", quote: "I ask for 40% upfront on every new client since last year.", links: [sup(r2("R1-P1"))], why: "Takes a deposit to avoid late payments." },
  { interview: "I4", speaker: ee, label: "past_behavior", quote: "About an hour a month.", links: [con("H1")], why: "An hour a month, far below 3 hours a week." },
  { interview: "I5", speaker: ee, label: "past_behavior", quote: "Full invoice at the end. My clients are long-term, I trust them, so no deposits.", links: [con(r2("R1-P1"))], why: "Takes no deposit." },
  { interview: "I5", speaker: ee, label: "past_behavior", quote: "Last Tuesday. I spent about two hours on follow-ups. Usually it's an hour or two a week.", links: [con("H1")], why: "One to two hours a week, below the 3-hour bar." },
  { interview: "I5", speaker: er, label: "leading_question", quote: "Would you pay to have that done for you?", links: [], why: "Asks for a prediction about paying." },
  { interview: "I5", speaker: ee, label: "hypothetical", quote: "Maybe, depends on the price.", links: [sup("H2")], why: "A guess about the future, not money spent." },
  { interview: "I6", speaker: ee, label: "past_behavior", quote: "I called them myself, I never send automatic emails to clients.", links: [sup(r2("R1-P2"))], why: "Chases personally and avoids automated emails." },
  { interview: "I6", speaker: ee, label: "spend", quote: "I take 30% upfront, and for big retail orders I use a factoring service. It costs me 2% but I get paid in a week.", links: [sup("H2"), sup(r2("R1-P1"))], why: "Pays to get paid faster and takes deposits." },
  { interview: "I6", speaker: ee, label: "past_behavior", quote: "In September, after the retailer.", links: [sup(r2("R1-P1"))], why: "Started the workaround after a late payment." },
];

export const SAMPLE_R2_SKEPTIC: SkepticView[] = [
  {
    h: "H1",
    caseAgainst:
      "Across both rounds only two people (round 1 I3, round 2 I2) describe 3+ hours of chasing in a recent week. Four of the six new interviews describe fifteen minutes, an hour a month, or one to two hours a week (I1, I3, I4, I5). I4 says the problem is the awkwardness, not the time.",
    politeSupport: [],
    missing: "Several more people with recent weeks of 3+ hours, which two rounds have not produced.",
    nextQuestions: ["What was the most time you spent chasing in a single week this year?"],
  },
  {
    h: "H2",
    caseAgainst:
      "Three of six pay for something that touches getting paid (an accountant, a platform fee, factoring), but none of it is a reminder tool. The money buys certainty of payment or cash flow, which a reminder product does not replace. I5's 'maybe' is a guess.",
    politeSupport: ["Maybe, depends on the price."],
    missing: "Anyone paying specifically for the job of sending reminders.",
    nextQuestions: ["What exactly does your accountant do when a client is late, and how often?"],
  },
  {
    h: "R1-P1",
    caseAgainst:
      "Four of six take deposits or use escrow because of a past late payment (I1, I3, I4, I6), which clears the bar. But this is a reason they need a reminder tool less, not more: the people who protect themselves upfront rarely chase.",
    politeSupport: [],
    missing: "Whether deposits fully solve it or leave a remaining problem worth paying for.",
    nextQuestions: ["Since you started taking deposits, what still goes wrong with getting paid?"],
  },
  {
    h: "R1-P2",
    caseAgainst:
      "Three people write or call personally (I2, I4, I6), and I4 switched automatic reminders off after a complaint. I1 uses a copy-paste template, so not everyone cares about tone. Three people is a small base for a whole product.",
    politeSupport: [],
    missing: "Evidence that people would trust software to write in their voice.",
    nextQuestions: ["Show me the last reminder you rewrote. What did you change and why?"],
  },
];

export const SAMPLE_R2_COACH: CoachTip[] = [
  { interview: "I5", line: 0, original: "Would you pay to have that done for you?", why: "Asks for a prediction about paying.", better: "What have you paid for in the past to save time on admin?" },
];

type SamplePattern = { text: string; why: string; quotes: { interview: string; quote: string }[] };
const R1_PATTERNS: SamplePattern[] = [
  {
    text: "Designers who were paid late once now take a deposit or use escrow, so they rarely chase.",
    why: "If this holds, the people with the problem solve it before invoicing, which shrinks the market for reminders.",
    quotes: [
      { interview: "I2", quote: "Half upfront, half on delivery. I started doing that after getting burned in 2023." },
      { interview: "I5", quote: "Now I take 30% upfront, so it's mostly fine." },
      { interview: "I8", quote: "I invoice through a platform that holds the money in escrow, so most clients pay upfront." },
    ],
  },
  {
    text: "Designers write payment reminders personally because automated ones feel rude to clients.",
    why: "Tone, not time, may be the real job: a product would have to sound like the designer.",
    quotes: [
      { interview: "I2", quote: "I prefer to write to clients myself. An automatic email feels rude." },
      { interview: "I5", quote: "Each email maybe twenty minutes, because I rewrite them to sound polite. So over an hour for one invoice." },
    ],
  },
];
const R2_PATTERNS: SamplePattern[] = [
  {
    text: "Designers hand the worst late payers to someone they already pay, such as an accountant or a finance service.",
    why: "Chasing may already be bundled into services they trust, which a new tool would compete with.",
    quotes: [
      { interview: "I2", quote: "My accountant, 80 euros a month. She also chases the worst payers for me once they pass 60 days." },
      { interview: "I6", quote: "I take 30% upfront, and for big retail orders I use a factoring service. It costs me 2% but I get paid in a week." },
    ],
  },
];

export interface SampleRound {
  transcripts: Transcript[];
  cards: Raw[];
  skeptic: SkepticView[];
  coach: CoachTip[];
  patterns: SamplePattern[];
}
export const SAMPLE_ROUNDS: Record<number, SampleRound> = {
  1: { transcripts: DEMO_TRANSCRIPTS, cards: SAMPLE_RAW_CARDS, skeptic: SAMPLE_SKEPTIC, coach: SAMPLE_COACH, patterns: R1_PATTERNS },
  2: { transcripts: DEMO_R2_TRANSCRIPTS, cards: SAMPLE_R2_RAW_CARDS, skeptic: SAMPLE_R2_SKEPTIC, coach: SAMPLE_R2_COACH, patterns: R2_PATTERNS },
};

/* ---------------- Interview guide for the demo hypotheses (used without a key) ---------------- */

export const DEMO_GUIDE: Record<string, Omit<InterviewGuide["sections"][number], "h">> = {
  H1: {
    questions: [
      "Walk me through the last week you chased a payment. How long did each follow-up take?",
      "When did a client last pay you more than 30 days late? What did you do?",
      "How many invoices are overdue right now?",
    ],
    strong: ["A specific recent week with 3+ hours of chasing", "A calendar or spreadsheet routine for follow-ups"],
    kill: ["Chasing takes minutes, or happens a few times a year", "The last real chasing was before the last 3 months"],
  },
  H2: {
    questions: [
      "What do you pay for today that has anything to do with invoices or getting paid?",
      "Have you ever paid someone to deal with a late client? What did that cost?",
      "What did you try last to get paid faster, and what happened?",
    ],
    strong: ["Money paid to an assistant, tool, platform or financing service to get paid", "A tool they switched to for this reason"],
    kill: ["Nothing paid; they just wait", "Spending is for something else, such as taxes or accounting only"],
  },
  H3: {
    questions: [
      "Which invoicing tools have you used, and why did you change the last time?",
      "Have you ever looked for a way to send reminders automatically? What did you find?",
      "Tell me about the last time you tried a new tool for admin. How did that go?",
    ],
    strong: ["Changed tools in the past for reminders", "Searched for or trialled a reminder feature"],
    kill: ["Has reminder features available and does not use them", "Never changed invoicing tools"],
  },
  "R1-P1": {
    questions: [
      "How do you get paid on a new project today, step by step?",
      "When did you start asking for money upfront, and what made you start?",
      "Since then, what still goes wrong with getting paid?",
    ],
    strong: ["A deposit or escrow started after a specific late payment", "Moved to a platform that holds the money"],
    kill: ["No deposit and no escrow", "Deposits for other reasons, such as material costs"],
  },
  "R1-P2": {
    questions: [
      "Tell me about the last reminder you sent. How did you write it?",
      "Have you ever used automatic reminders? What happened?",
      "What did a client say the last time you chased them?",
    ],
    strong: ["Rewrites or calls personally to keep the tone right", "Turned automatic reminders off after a reaction"],
    kill: ["Uses a template or automation without worrying about tone", "Never thinks about how reminders sound"],
  },
};
