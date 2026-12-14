"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BrandMark } from "./Brand";
import { DEMO_GUT, DEMO_HYPOTHESES, DEMO_R2_GUT, DEMO_R2_PATTERN_HYPOTHESES, DEMO_R2_TRANSCRIPTS, DEMO_STARTUP, DEMO_TRANSCRIPTS } from "@/lib/demo";
import { leadingReason } from "@/lib/questions";
import { buildReport, fmtTime } from "@/lib/report";
import { LedgerRow, buildLedger, pct } from "@/lib/rounds";
import { effectiveLabel, scoreHypothesis } from "@/lib/scoring";
import {
  CompletedRound,
  Decision,
  DecisionChoice,
  EvidenceCard,
  Hypothesis,
  InterviewGuide,
  LABELS,
  LABEL_TEXT,
  Label,
  Pattern,
  ProgressEvent,
  Reviews,
  RunResult,
  STRONG,
  Stage,
  Transcript,
  labelClass,
} from "@/lib/types";

type Status = { live: boolean; provider: string; fast: string; smart: string };

const STEPS = [
  { t: "Commit", human: true },
  { t: "Interviews", human: false },
  { t: "Gut check", human: true },
  { t: "Analyse", human: false },
  { t: "Review evidence", human: true },
  { t: "Belief vs evidence", human: false },
  { t: "Decide", human: true },
];

const blankHypothesis = (i: number): Hypothesis => ({ id: `H${i}`, text: "", killMin: 3, killText: "" });

export function Workspace() {
  const params = useSearchParams();
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [isDemo, setIsDemo] = useState(false);
  const [hypotheses, setHypotheses] = useState<Hypothesis[]>([blankHypothesis(1)]);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [gut, setGut] = useState<Record<string, number>>({});
  const [gutLocked, setGutLocked] = useState(false);
  const [run, setRun] = useState<RunResult | null>(null);
  const [reviews, setReviews] = useState<Reviews>({});
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [status, setStatus] = useState<Status | null>(null);
  const [round, setRound] = useState(1);
  const [history, setHistory] = useState<CompletedRound[]>([]);
  const [retired, setRetired] = useState<string[]>([]);
  const [tested, setTested] = useState<string[]>([]);
  const [timings, setTimings] = useState<Record<string, number>>({});

  useEffect(() => {
    fetch("/api/status").then((r) => r.json()).then(setStatus).catch(() => setStatus(null));
  }, []);

  // Step clock: measures the founder's own time on each step (paused while the tab is hidden). Feeds the Time-Saved Report.
  const clock = useRef({ step: 0, since: Date.now() });
  useEffect(() => {
    const flush = () => {
      const { step: s, since } = clock.current;
      const ms = Date.now() - since;
      if (ms > 0 && !document.hidden) setTimings((t) => ({ ...t, [STEPS[s].t]: (t[STEPS[s].t] ?? 0) + ms }));
      clock.current.since = Date.now();
    };
    const vis = () => (document.hidden ? flush() : (clock.current.since = Date.now()));
    document.addEventListener("visibilitychange", vis);
    flush();
    clock.current.step = step;
    return () => document.removeEventListener("visibilitychange", vis);
  }, [step]);

  // On the Decide step, include the time spent on it so far (ticks every second).
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (step !== 6) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [step]);
  const liveTimings = useMemo(() => {
    if (step !== 6 || !now) return timings;
    const cur = STEPS[step].t;
    return { ...timings, [cur]: (timings[cur] ?? 0) + Math.max(0, now - clock.current.since) };
  }, [timings, now, step]);

  const loadDemo = () => {
    setIsDemo(true);
    setRound(1);
    setHistory([]);
    setRetired([]);
    setTested([]);
    setTimings({});
    setHypotheses(DEMO_HYPOTHESES);
    setTranscripts(DEMO_TRANSCRIPTS);
    setGut({});
    setGutLocked(false);
    setRun(null);
    setReviews({});
    setDecisions({});
    setStep(0);
    setReached(0);
  };

  useEffect(() => {
    if (params.get("demo") === "1") loadDemo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (i: number) => {
    setStep(i);
    setReached((r) => Math.max(r, i));
    window.scrollTo({ top: 0 });
  };

  const locked = run !== null;
  const ledger = useMemo(
    () => buildLedger(history, { n: round, hypotheses, run, reviews, patterns: run?.patterns }),
    [history, round, hypotheses, run, reviews]
  );

  /** Close this round and open the next: retired hypotheses stop, the rest carry over with their bar locked, chosen patterns become hypotheses. */
  const startNextRound = () => {
    if (!run) return;
    setHistory([...history, { n: round, hypotheses, gut, run, reviews, decisions, retired, tested }]);
    const carried = hypotheses.filter((h) => !retired.includes(h.id));
    const fromPatterns = ledger
      .filter((r) => r.kind === "pattern" && tested.includes(r.key))
      .map((r) => {
        const demo = isDemo ? DEMO_R2_PATTERN_HYPOTHESES[r.key] : undefined;
        return { text: demo?.text ?? r.text, killMin: demo?.killMin ?? 2, killText: demo?.killText ?? "", origin: { round: round + 1, pattern: r.key } };
      });
    const next = [...carried, ...fromPatterns].slice(0, 6);
    let max = Math.max(0, ...[...history.flatMap((r) => r.hypotheses), ...hypotheses].map((h) => Number(h.id.slice(1))));
    setHypotheses(next.map((h) => ("id" in h ? h : { ...h, id: `H${++max}` })) as Hypothesis[]);
    setTranscripts([]);
    setGut({});
    setGutLocked(false);
    setRun(null);
    setReviews({});
    setDecisions({});
    setRetired([]);
    setTested([]);
    setRound(round + 1);
    setStep(0);
    setReached(0);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="app-shell">
      <header className="app-top">
        <div className="top-row">
          <div className="top-meta">
            {isDemo && (
              <span className="top-startup">
                Demo · <b>{DEMO_STARTUP.name}</b>
              </span>
            )}
            {(round > 1 || history.length > 0) && <span className="round-badge">Round {round}</span>}
          </div>
          <Link href="/" className="brand top-brand">
            <BrandMark />
            SignalCheck
          </Link>
          <div className="top-status">
            {status ? (
              <span className={`mode ${status.live ? "live" : "offline"}`} title="Free open-weight models. Nothing is stored on the server.">
                <span className="dot" />
                {status.live ? `Live · ${status.provider}` : "No API key · sample mode"}
              </span>
            ) : (
              <span className="mode offline"><span className="dot" />Checking…</span>
            )}
          </div>
        </div>
        <nav className="stepflow" aria-label="Steps">
          <ol>
            {STEPS.map((s, i) => {
              const state = i === step ? "active" : i < reached || (i <= reached && i !== step) ? "done" : "todo";
              return (
                <li key={s.t} className={`fstep ${state} ${s.human ? "human-node" : ""}`}>
                  <button onClick={() => go(i)} disabled={i > reached} aria-current={i === step ? "step" : undefined}>
                    <span className="n">{state === "done" ? "✓" : i + 1}</span>
                    <span className="t">{s.t}</span>
                    {s.human && <span className="human">You decide</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      <main className="app-main">
        <div key={step} className="step-in">
        {step === 0 && (
          <CommitStep
            hypotheses={hypotheses}
            setHypotheses={setHypotheses}
            locked={locked}
            isDemo={isDemo}
            loadDemo={loadDemo}
            total={transcripts.length || 8}
            round={round}
            carried={history.length ? history[history.length - 1].hypotheses.map((h) => h.id) : []}
            next={() => go(1)}
          />
        )}
        {step === 1 && (
          <InterviewsStep
            transcripts={transcripts}
            setTranscripts={setTranscripts}
            locked={locked}
            isDemo={isDemo}
            round={round}
            hypotheses={hypotheses}
            status={status}
            next={() => go(2)}
            back={() => go(0)}
          />
        )}
        {step === 2 && (
          <GutStep
            hypotheses={hypotheses}
            gut={gut}
            setGut={setGut}
            locked={gutLocked}
            isDemo={isDemo}
            round={round}
            next={() => {
              setGutLocked(true);
              go(3);
            }}
          />
        )}
        {step === 3 && (
          <AnalyseStep
            status={status}
            isDemo={isDemo}
            hypotheses={hypotheses}
            transcripts={transcripts}
            run={run}
            round={round}
            onResult={(r) => {
              setRun(r);
              setReviews({});
            }}
            next={() => go(4)}
          />
        )}
        {step === 4 && run && (
          <ReviewStep hypotheses={hypotheses} run={run} reviews={reviews} setReviews={setReviews} next={() => go(5)} />
        )}
        {step === 5 && run && <RevealStep hypotheses={hypotheses} run={run} reviews={reviews} gut={gut} ledger={ledger} round={round} next={() => go(6)} />}
        {step === 6 && run && (
          <DecideStep
            hypotheses={hypotheses}
            run={run}
            reviews={reviews}
            gut={gut}
            decisions={decisions}
            setDecisions={setDecisions}
            ledger={ledger}
            round={round}
            retired={retired}
            setRetired={setRetired}
            tested={tested}
            setTested={setTested}
            timings={liveTimings}
            history={history}
            onNextRound={startNextRound}
          />
        )}
        </div>
      </main>
    </div>
  );
}

/* ---------------- 1. Commit ---------------- */

function CommitStep(props: {
  hypotheses: Hypothesis[];
  setHypotheses: (h: Hypothesis[]) => void;
  locked: boolean;
  isDemo: boolean;
  loadDemo: () => void;
  total: number;
  round: number;
  carried: string[]; // ids carried from the previous round: their text and bar cannot change
  next: () => void;
}) {
  const { hypotheses, setHypotheses, locked, round, carried } = props;
  const update = (i: number, patch: Partial<Hypothesis>) =>
    setHypotheses(hypotheses.map((h, j) => (j === i ? { ...h, ...patch } : h)));
  const valid = hypotheses.every((h) => h.text.trim().length > 5 && h.killMin >= 1);

  return (
    <>
      <div className="eyebrow">Step 1 · Human checkpoint</div>
      <h1 style={{ marginTop: 8 }}>{round > 1 ? `Round ${round}: commit again` : "Commit before you look"}</h1>
      <p className="lead">
        {round > 1
          ? "Hypotheses you kept carry over with the same bar, so new interviews test them on the same terms. Patterns you chose to test are new hypotheses: set their bar now, before any new interview is read."
          : "Write what you believe and what evidence would make you drop it. Setting the bar now stops you from moving it once you see the data. These lock when the analysis runs."}
      </p>

      {!props.isDemo && !locked && round === 1 && (
        <div className="choice-grid">
          <button className="choice" onClick={props.loadDemo}>
            <span className="pill signal">5 minutes</span>
            <h3>Try the demo startup</h3>
            <p>{DEMO_STARTUP.name}: {DEMO_STARTUP.pitch} Eight synthetic interviews, three hypotheses.</p>
          </button>
          <div className="choice" style={{ cursor: "default" }}>
            <span className="pill">Your data</span>
            <h3>Use your own interviews</h3>
            <p>Write your hypotheses below, then upload your transcripts in the next step.</p>
          </div>
        </div>
      )}

      {locked && <div className="callout">Locked: the analysis has run, so your hypotheses and kill criteria can no longer change.</div>}

      {hypotheses.map((h, i) => {
        const fixed = locked || carried.includes(h.id);
        return (
        <div className="panel" key={h.id}>
          <div className="spread">
            <span className="row" style={{ gap: 8 }}>
              <span className="h-tag">{h.id}</span>
              {carried.includes(h.id) && <span className="pill">carried from round {round - 1} · bar locked</span>}
              {h.origin?.pattern && h.origin.round === round && <span className="pill signal">new · from pattern {h.origin.pattern}</span>}
            </span>
            {!fixed && hypotheses.length > 1 && (
              <button
                className="btn ghost small"
                onClick={() => setHypotheses(hypotheses.filter((_, j) => j !== i).map((x, j) => ({ ...x, id: `H${j + 1}` })))}
              >
                Remove
              </button>
            )}
          </div>
          <div className="field">
            <label>Hypothesis</label>
            <input
              className="input"
              value={h.text}
              disabled={fixed}
              placeholder="e.g. Freelance designers lose 3+ hours a week chasing late invoices."
              onChange={(e) => update(i, { text: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Kill criterion</label>
            <div className="row" style={{ fontSize: 15 }}>
              Drop {h.id} if fewer than
              <input
                className="input inline-num"
                type="number"
                min={1}
                max={20}
                value={h.killMin}
                disabled={fixed}
                onChange={(e) => update(i, { killMin: Math.max(1, Number(e.target.value) || 1) })}
              />
              interviews show strong evidence for it.
            </div>
            <input
              className="input"
              value={h.killText}
              disabled={fixed}
              placeholder="In your words: what exactly counts? e.g. people describing hours spent chasing in the last 3 months"
              onChange={(e) => update(i, { killText: e.target.value })}
            />
            <span className="hint">Strong evidence = something they did, a workaround they use, or money or time they spent. Not compliments or &ldquo;I would&rdquo;.</span>
          </div>
        </div>
        );
      })}

      <div className="actions">
        {!locked && hypotheses.length < 6 && (
          <button
            className="btn ghost"
            onClick={() => setHypotheses([...hypotheses, { ...blankHypothesis(Math.max(0, ...hypotheses.map((h) => Number(h.id.slice(1)))) + 1), origin: { round } }])}
          >
            + Add hypothesis
          </button>
        )}
        <button
          className="btn signal"
          disabled={!valid}
          onClick={() => {
            setHypotheses(hypotheses.map((h) => ({ ...h, killText: h.killText.trim() || `Drop ${h.id} if fewer than ${h.killMin} interviews show strong evidence.` })));
            props.next();
          }}
        >
          Continue →
        </button>
      </div>
    </>
  );
}

/* ---------------- 2. Interviews ---------------- */

function InterviewsStep(props: {
  transcripts: Transcript[];
  setTranscripts: (t: Transcript[]) => void;
  locked: boolean;
  isDemo: boolean;
  round: number;
  hypotheses: Hypothesis[];
  status: Status | null;
  next: () => void;
  back: () => void;
}) {
  const { transcripts, setTranscripts, locked, isDemo, round } = props;
  const [paste, setPaste] = useState("");
  const [view, setView] = useState<Transcript | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const add = (items: { name: string; text: string }[]) => {
    const all = [...transcripts, ...items].slice(0, 12);
    setTranscripts(all.map((t, i) => ({ id: `I${i + 1}`, name: t.name, text: t.text })));
  };

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    const items = await Promise.all(
      [...files].filter((f) => f.size < 200_000).map(async (f) => ({ name: f.name, text: await f.text() }))
    );
    add(items.filter((i) => i.text.trim().length > 20));
  };

  return (
    <>
      <div className="eyebrow">Step 2</div>
      <h1 style={{ marginTop: 8 }}>{round > 1 ? `Round ${round} interviews` : "Your interviews"}</h1>
      <p className="lead">
        One plain-text transcript per interview, with speaker labels such as &ldquo;Interviewer:&rdquo; and the person&rsquo;s name,
        or a recording you transcribe here. Names, emails, links and phone numbers are replaced with placeholders before any model
        sees them.
      </p>

      {!locked && <GuidePanel hypotheses={props.hypotheses} isDemo={isDemo} live={!!props.status?.live} />}

      {!locked && isDemo && round > 1 && !transcripts.length && (
        <div className="callout">
          The demo founder ran six new interviews using the Coach&rsquo;s questions.{" "}
          <button className="btn small" style={{ marginLeft: 8 }} onClick={() => setTranscripts(DEMO_R2_TRANSCRIPTS)}>
            Load the round {round} demo interviews
          </button>
        </div>
      )}

      {!locked && <AudioPanel live={!!props.status?.live} onAdd={(name, text) => add([{ name, text }])} />}

      {!locked && (
        <div className="panel">
          <div
            className="drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              onFiles(e.dataTransfer.files);
            }}
          >
            Drop .txt or .md files here, or{" "}
            <button className="src-btn" onClick={() => fileRef.current?.click()}>choose files</button>
            <input ref={fileRef} type="file" accept=".txt,.md,.vtt,text/plain" multiple hidden onChange={(e) => onFiles(e.target.files)} />
            <div className="note" style={{ marginTop: 6 }}>Up to 12 interviews.</div>
          </div>
          <div className="field">
            <label>Or paste a transcript</label>
            <textarea className="textarea" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"Interviewer: When did you last...\nAlex: Last week I..."} />
          </div>
          <div className="actions" style={{ marginTop: 12 }}>
            <button
              className="btn ghost small"
              disabled={paste.trim().length < 20}
              onClick={() => {
                add([{ name: `pasted_${transcripts.length + 1}.txt`, text: paste }]);
                setPaste("");
              }}
            >
              Add pasted transcript
            </button>
          </div>
        </div>
      )}

      <div className="panel">
        <div className="spread">
          <h3>{transcripts.length} interview{transcripts.length === 1 ? "" : "s"}</h3>
          {locked && <span className="pill">locked</span>}
        </div>
        <div className="file-list">
          {transcripts.map((t, i) => (
            <div className="file-item" key={t.id}>
              <span>
                <span className="h-tag" style={{ marginRight: 10 }}>{t.id}</span>
                {t.name} <span className="note">· {t.text.split("\n").length} lines</span>
              </span>
              <span className="row" style={{ gap: 8 }}>
                <button className="src-btn" onClick={() => setView(t)}>view</button>
                {!locked && (
                  <button
                    className="src-btn"
                    style={{ color: "var(--contra)" }}
                    onClick={() => setTranscripts(transcripts.filter((_, j) => j !== i).map((x, j) => ({ ...x, id: `I${j + 1}` })))}
                  >
                    remove
                  </button>
                )}
              </span>
            </div>
          ))}
          {!transcripts.length && <span className="note">No interviews yet.</span>}
        </div>
      </div>

      <div className="actions">
        <button className="btn ghost" onClick={props.back}>← Back</button>
        <button className="btn signal" disabled={!transcripts.length} onClick={props.next}>Continue →</button>
      </div>
      {view && <SourceModal title={`${view.id} · ${view.name}`} text={view.text} onClose={() => setView(null)} />}
    </>
  );
}

/* Interview guide (Guide agent) plus an instant code check of the founder's own questions. */
function GuidePanel({ hypotheses, isDemo, live }: { hypotheses: Hypothesis[]; isDemo: boolean; live: boolean }) {
  const [open, setOpen] = useState(false);
  const [guide, setGuide] = useState<(InterviewGuide & { fallback?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mine, setMine] = useState("");

  const make = async (sample: boolean) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sample, hypotheses }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not write the guide");
      setGuide(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    if (!guide) return;
    const md = [
      "# Interview guide (SignalCheck)",
      "",
      "Ask about what people did, not what they would do. Never pitch your idea during the interview.",
      "",
      ...guide.sections.flatMap((s) => {
        const h = hypotheses.find((x) => x.id === s.h);
        return [`## ${s.h}: ${h?.text ?? ""}`, "", ...s.questions.map((q) => `- ${q}`), "", "Counts as strong evidence:", ...s.strong.map((x) => `- ${x}`), "", "Counts against it:", ...s.kill.map((x) => `- ${x}`), ""];
      }),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    a.download = "signalcheck-interview-guide.md";
    a.click();
  };

  const checked = mine
    .split("\n")
    .map((q) => q.trim())
    .filter((q) => q.length > 3)
    .map((q) => ({ q, why: leadingReason(q) }));

  return (
    <div className="panel">
      <div className="spread">
        <div>
          <h3>Before you interview: a question guide</h3>
          <p className="note" style={{ marginTop: 4 }}>Open questions about past behaviour for each hypothesis, plus what to listen for. Every question passes the leading-question check.</p>
        </div>
        <button className="btn ghost small" onClick={() => setOpen(!open)}>{open ? "Hide" : "Open"}</button>
      </div>
      {open && (
        <div style={{ marginTop: 14 }}>
          {!guide && (
            <div className="actions" style={{ marginTop: 0 }}>
              {live && <button className="btn small" disabled={busy} onClick={() => make(false)}>{busy ? "Writing…" : "Write my guide"}</button>}
              {isDemo && <button className={`btn small ${live ? "ghost" : ""}`} disabled={busy} onClick={() => make(true)}>Use the saved demo guide</button>}
              {!live && !isDemo && <span className="note">Needs an API key on the server.</span>}
            </div>
          )}
          {error && <div className="callout err">{error}</div>}
          {guide && (
            <>
              {guide.fallback && <div className="callout warn">{guide.fallback}</div>}
              <div className="guide">
                {guide.sections.map((sec) => (
                  <div key={sec.h} className="guide-sec">
                    <div><span className="h-tag">{sec.h}</span> <b style={{ marginLeft: 6 }}>{hypotheses.find((h) => h.id === sec.h)?.text}</b></div>
                    <ol className="list">{sec.questions.map((q) => <li key={q}>{q}</li>)}</ol>
                    <div className="guide-cols">
                      <div><span className="note">Counts as strong evidence</span><ul className="list">{sec.strong.map((x) => <li key={x}>{x}</li>)}</ul></div>
                      <div><span className="note">Counts against it</span><ul className="list">{sec.kill.map((x) => <li key={x}>{x}</li>)}</ul></div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="note" style={{ marginTop: 10 }}>
                {guide.mode === "sample" ? "Saved guide for the demo startup. " : ""}
                {guide.rejected.length
                  ? `${guide.rejected.length} generated question${guide.rejected.length === 1 ? "" : "s"} failed the leading-question check and ${guide.rejected.length === 1 ? "was" : "were"} removed: ${guide.rejected.map((r) => `“${r.question}” (${r.reason})`).join("; ")}.`
                  : "No generated question failed the leading-question check."}
              </p>
              <div className="actions" style={{ marginTop: 10 }}>
                <button className="btn small" onClick={download}>Download guide (.md)</button>
              </div>
            </>
          )}
          <div className="field" style={{ marginTop: 18 }}>
            <label>Check your own questions (one per line, checked instantly by code, no AI)</label>
            <textarea className="textarea" value={mine} onChange={(e) => setMine(e.target.value)} placeholder={"Would you pay for an app that sends reminders?\nTell me about the last time a client paid late."} />
          </div>
          {checked.length > 0 && (
            <div className="qcheck">
              {checked.map(({ q, why }, i) => (
                <div key={i} className={why ? "bad" : "good"}>
                  <span>{why ? "✕" : "✓"}</span> {q} {why && <span className="note">· {why}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

type Segment = { start: number; end: number; text: string; who: "Interviewer" | "Interviewee" };

/* Audio upload: Whisper turns speech into timed segments; the founder confirms who said what before it becomes a transcript. */
function AudioPanel({ live, onAdd }: { live: boolean; onAdd: (name: string, text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [segs, setSegs] = useState<Segment[] | null>(null);
  const [name, setName] = useState("");
  const [meta, setMeta] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    form.append("file", f);
    form.append("consent", consent ? "yes" : "no");
    try {
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Transcription failed");
      // First guess only: questions and question openers are the interviewer. The founder confirms every line.
      const asks = (t: string) => t.trim().endsWith("?") || /^(tell me|walk me|talk me|what|how|when|why|where|who|which|can you|could you|do you|did you|have you)\b/i.test(t.trim());
      setSegs(data.segments.map((x: Omit<Segment, "who">) => ({ ...x, who: asks(x.text) ? "Interviewer" : "Interviewee" })));
      setName(f.name.replace(/\.[^.]+$/, "") + ".txt");
      setMeta(`${Math.round(data.duration)} s of audio transcribed in ${(data.ms / 1000).toFixed(1)} s by ${data.model}. The audio was not stored.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const toText = (list: Segment[]) => {
    const out: string[] = [];
    for (const sg of list) {
      const prev = out.length ? out[out.length - 1] : "";
      if (prev.startsWith(sg.who + ":")) out[out.length - 1] = `${prev} ${sg.text}`;
      else out.push(`${sg.who}: ${sg.text}`);
    }
    return out.join("\n");
  };

  const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

  return (
    <div className="panel">
      <div className="spread">
        <div>
          <h3>Have a recording instead?</h3>
          <p className="note" style={{ marginTop: 4 }}>Upload the audio, then confirm who said what. The transcript is added like any other.</p>
        </div>
        <button className="btn ghost small" onClick={() => setOpen(!open)}>{open ? "Hide" : "Open"}</button>
      </div>
      {open && (
        <div style={{ marginTop: 14 }}>
          {!live ? (
            <p className="note">Transcription needs an API key on the server.</p>
          ) : !segs ? (
            <>
              <label className="consent">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>The interviewee agreed to be recorded and to have the recording transcribed by an AI model.</span>
              </label>
              <div className="actions" style={{ marginTop: 12 }}>
                <button className="btn small" disabled={!consent || busy} onClick={() => fileRef.current?.click()}>
                  {busy ? "Transcribing…" : "Choose an audio file"}
                </button>
                <input ref={fileRef} type="file" accept="audio/*,.m4a,.mp3,.wav,.webm,.ogg" hidden onChange={(e) => upload(e.target.files?.[0])} />
                <span className="note">mp3, m4a, wav, webm · under 25 MB · sent to the speech-to-text model, never stored</span>
              </div>
            </>
          ) : (
            <>
              <p className="note">{meta} Click a speaker to switch it, and fix any word the model misheard.</p>
              <div className="segs">
                {segs.map((sg, i) => (
                  <div className="seg" key={i}>
                    <span className="note">{fmt(sg.start)}</span>
                    <button
                      className={`pill ${sg.who === "Interviewer" ? "leading" : "strong"}`}
                      onClick={() => setSegs(segs.map((x, j) => (j === i ? { ...x, who: x.who === "Interviewer" ? "Interviewee" : "Interviewer" } : x)))}
                    >
                      {sg.who}
                    </button>
                    <input className="input" value={sg.text} onChange={(e) => setSegs(segs.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
                  </div>
                ))}
              </div>
              <div className="actions" style={{ marginTop: 12 }}>
                <input className="input" style={{ maxWidth: 260 }} value={name} onChange={(e) => setName(e.target.value)} aria-label="Transcript name" />
                <button
                  className="btn small"
                  onClick={() => {
                    onAdd(name || "recording.txt", toText(segs));
                    setSegs(null);
                  }}
                >
                  Add as transcript
                </button>
                <button className="btn ghost small" onClick={() => setSegs(null)}>Discard</button>
              </div>
            </>
          )}
          {error && <div className="callout err">{error}</div>}
        </div>
      )}
    </div>
  );
}

/* ---------------- 3. Gut check ---------------- */

function GutStep(props: {
  hypotheses: Hypothesis[];
  gut: Record<string, number>;
  setGut: (g: Record<string, number>) => void;
  locked: boolean;
  isDemo: boolean;
  round: number;
  next: () => void;
}) {
  const { hypotheses, gut, setGut, locked } = props;
  useEffect(() => {
    if (Object.keys(gut).length === 0) {
      const demo = props.round > 1 ? DEMO_R2_GUT : DEMO_GUT;
      setGut(Object.fromEntries(hypotheses.map((h) => [h.id, props.isDemo ? demo[h.origin?.pattern ?? h.id] ?? 50 : 50])));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div className="eyebrow">Step 3 · Human checkpoint</div>
      <h1 style={{ marginTop: 8 }}>Gut check</h1>
      <p className="lead">
        Before you see any analysis: how sure are you that each hypothesis is true, based on the interviews you did? Deciding first
        is a proven way to avoid simply adopting the AI&rsquo;s view. It takes a minute.
      </p>
      {locked && <div className="callout">Locked. Your gut check was recorded before the analysis.</div>}
      <div className="panel">
        {hypotheses.map((h) => (
          <div className="slider-row" key={h.id}>
            <div>
              <span className="h-tag">{h.id}</span> <span style={{ marginLeft: 8 }}>{h.text}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={gut[h.id] ?? 50}
              disabled={locked}
              onChange={(e) => setGut({ ...gut, [h.id]: Number(e.target.value) })}
              aria-label={`Confidence in ${h.id}`}
            />
            <span className="pct">{gut[h.id] ?? 50}%</span>
          </div>
        ))}
      </div>
      <div className="actions">
        <button className="btn signal" onClick={props.next}>{locked ? "Continue →" : "Lock my gut check →"}</button>
      </div>
    </>
  );
}

/* ---------------- 4. Analyse ---------------- */

const PIPE: { stage: Stage; t: string; what: string; who: string; out: string }[] = [
  { stage: "scrub", t: "Scrub", what: "Names, emails, links and phone numbers → placeholders", who: "code", out: "clean text" },
  { stage: "sorter", t: "Sorter", what: "Extracts and labels statements in every interview", who: "fast", out: "statements" },
  { stage: "verify", t: "Quote check", what: "Drops any quote not found word for word, or from the wrong speaker", who: "code", out: "verified" },
  { stage: "skeptic", t: "Skeptic", what: "Builds the strongest case against each hypothesis", who: "smart", out: "" },
  { stage: "coach", t: "Coach", what: "Rewrites leading questions you asked", who: "fast", out: "" },
  { stage: "patterns", t: "Patterns", what: "Finds shared behaviour no hypothesis covers (untested leads)", who: "fast", out: "" },
];

type Prog = Partial<Record<Stage, { done: number; total: number; note?: string }>>;

function AnalyseStep(props: {
  status: Status | null;
  isDemo: boolean;
  hypotheses: Hypothesis[];
  transcripts: Transcript[];
  run: RunResult | null;
  round: number;
  onResult: (r: RunResult) => void;
  next: () => void;
}) {
  const { status, isDemo, run, round } = props;
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState<Prog>({});
  const [waitNote, setWaitNote] = useState("");
  const [error, setError] = useState("");
  const [passes, setPasses] = useState<1 | 3>(1);
  const [elapsed, setElapsed] = useState(0);

  const call = async (sample: boolean, onEvent: (e: ProgressEvent) => void) => {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sample, round, passes, hypotheses: props.hypotheses, transcripts: props.transcripts }),
    });
    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => ({}));
      throw Object.assign(new Error(data.error || "Analysis failed"), { busy: res.status === 429 || res.status >= 500 });
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let result: RunResult | null = null;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        const e = JSON.parse(line) as ProgressEvent;
        if (e.type === "result") result = e.data;
        else if (e.type === "error") throw Object.assign(new Error(e.error), { busy: e.busy });
        else onEvent(e);
      }
    }
    if (!result) throw Object.assign(new Error("The analysis stopped before finishing (connection closed)."), { busy: true });
    return result;
  };

  const replaySample = async (why?: string) => {
    // The saved run has no real progress to report, so its steps tick through quickly and say so.
    for (const p of PIPE) {
      setProg((x) => ({ ...x, [p.stage]: { done: 1, total: 1, note: "saved run" } }));
      await new Promise((r) => setTimeout(r, 300));
    }
    const r = await call(true, () => {});
    props.onResult(why ? { ...r, fallback: why } : r);
  };

  const start = async (sample: boolean) => {
    setBusy(true);
    setError("");
    setWaitNote("");
    setProg({});
    const t0 = Date.now();
    const tick = setInterval(() => setElapsed(Date.now() - t0), 500);
    try {
      if (sample) await replaySample();
      else {
        const r = await call(false, (e) => {
          if (e.type === "progress") {
            setProg((x) => ({ ...x, [e.stage]: { done: e.done, total: e.total, note: e.note } }));
            setWaitNote("");
          } else if (e.type === "wait") {
            setWaitNote(`Free-tier limit reached on ${e.model.split("/").pop()}: ${e.agent} waits ${e.seconds} s, then continues.`);
          }
        });
        props.onResult(r);
      }
    } catch (e) {
      const err = e as Error & { busy?: boolean };
      if (!sample && err.busy && isDemo && round <= 2) {
        // Busy-provider fallback: the demo still works end to end, and the founder is told exactly what happened.
        setProg({});
        await replaySample(`the free model provider was busy or unreachable (${err.message}), so the saved sample run was used`).catch((x) => setError((x as Error).message));
      } else {
        setError(err.busy ? `${err.message}. The free model provider is busy; wait about a minute and try again.` : err.message);
      }
    } finally {
      clearInterval(tick);
      setBusy(false);
    }
  };

  const tokens = run?.log.reduce((a, c) => a + c.promptTokens + c.completionTokens, 0) ?? 0;
  const strong = run?.cards.filter((c) => STRONG.includes(c.label)).length ?? 0;

  return (
    <>
      <div className="eyebrow">Step 4</div>
      <h1 style={{ marginTop: 8 }}>Agents read, code checks</h1>
      <p className="lead">
        The models only read and sort. Plain code removes personal data first, verifies every quote against your transcripts, and
        does all the counting.
      </p>

      {!run && !busy && (
        <div className="panel">
          {status?.live ? (
            <>
              <h3>Ready to analyse {props.transcripts.length} interviews</h3>
              <p className="note" style={{ marginTop: 6 }}>
                Uses {status.fast} and {status.smart} on {status.provider}. About{" "}
                {props.transcripts.length * passes + props.hypotheses.length + 2} model calls.
              </p>
              <label className="consent" style={{ marginTop: 12 }}>
                <input type="checkbox" checked={passes === 3} onChange={(e) => setPasses(e.target.checked ? 3 : 1)} />
                <span>
                  <b>Double-check labels with three readers.</b> Three different models read every interview; a statement is kept only if
                  at least two found it, and you see where they disagreed. About 3× the Sorter tokens and slower.
                </span>
              </label>
              <div className="actions" style={{ marginTop: 16 }}>
                <button className="btn signal" onClick={() => start(false)}>Run the agents →</button>
                {isDemo && <button className="btn ghost" onClick={() => start(true)}>Use the saved sample run</button>}
              </div>
            </>
          ) : isDemo ? (
            <>
              <h3>Sample mode</h3>
              <p className="note" style={{ marginTop: 6 }}>
                No API key is configured, so this replays a saved sample run of the demo startup through the same quote checker and
                counter. Add a key to run the agents live.
              </p>
              <div className="actions" style={{ marginTop: 16 }}>
                <button className="btn signal" onClick={() => start(true)}>Replay the sample run →</button>
              </div>
            </>
          ) : (
            <div className="callout warn">
              Live analysis needs an API key on the server (LLM_API_KEY). You can still try the demo startup in sample mode from step 1.
            </div>
          )}
        </div>
      )}

      {(busy || run) && (
        <div className="pipeline">
          <div className="pflow">
            {(() => {
              const node = (p: (typeof PIPE)[number]) => {
                const pr = prog[p.stage];
                const state = run || (pr && pr.done >= pr.total) ? "done" : pr ? "running" : "";
                return (
                  <div className={`pnode ${state}`} key={p.stage}>
                    <div className="pnode-head">
                      <span className="state">{state === "done" ? "✓" : ""}</span>
                      <b>{p.t}</b>
                    </div>
                    <span className="pinfo" tabIndex={0} aria-label={`What ${p.t} does`}>
                      <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                    <div className="ppop" role="tooltip">
                      {p.what}
                    </div>
                    {!run && pr && pr.total > 1 && (
                      <div className="pbar"><span style={{ width: `${(pr.done / pr.total) * 100}%` }} /><em>{pr.done}/{pr.total}</em></div>
                    )}
                  </div>
                );
              };
              const arrow = (label: string, k: string) => (
                <div className="parrow" key={k}><span>{label}</span><i /></div>
              );
              const line = PIPE.slice(0, 3);
              return (
                <>
                  {line.map((p) => [node(p), arrow(p.out, `a-${p.stage}`)])}
                  <div className="pfan">{PIPE.slice(3).map(node)}</div>
                </>
              );
            })()}
          </div>
          {busy && (
            <p className="note" style={{ marginTop: 8 }}>
              {(elapsed / 1000).toFixed(0)} s elapsed{waitNote ? ` · ${waitNote}` : ""}
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="callout err">
          {error}
          {isDemo && (
            <div style={{ marginTop: 10 }}>
              <button className="btn small" onClick={() => start(true)}>Use the saved sample run instead</button>
            </div>
          )}
        </div>
      )}

      {run && (
        <div className="panel">
          <div className="spread">
            <h3>Done{run.mode === "sample" ? " · saved sample run" : ""}</h3>
            {run.mode === "live" && <span className="note">{(run.ms / 1000).toFixed(1)} s</span>}
          </div>
          {run.fallback && <div className="callout warn" style={{ marginTop: 10 }}>Live analysis did not finish: {run.fallback}. Everything below is the saved run of the demo startup.</div>}
          <ul className="facts">
            <li>{run.cards.length} statements extracted and verified across {run.transcripts.length} interviews ({strong} strong evidence).</li>
            <li>{run.redactions} pieces of personal data replaced before analysis.</li>
            <li>
              <b>{run.dropped.length}</b> model statement{run.dropped.length === 1 ? "" : "s"} rejected by the code checks (quote not found word for word, wrong speaker{run.passes > 1 ? ", or found by only one reader" : ""}).
            </li>
            {run.mode === "live" && <li>{run.log.length} model calls · {tokens.toLocaleString()} tokens.</li>}
            {run.passes > 1 && (
              <li>
                Three readers: {run.cards.filter((c) => c.agreement && c.agreement.labelVotes === c.agreement.of).length} statements found and
                labelled the same by all three, {run.cards.filter((c) => c.agreement && c.agreement.labelVotes < c.agreement.found).length} where
                the readers disagreed on the label (shown first in the review).
              </li>
            )}
            {run.patterns.length > 0 && <li>{run.patterns.length} untested pattern{run.patterns.length === 1 ? "" : "s"} found for the next round.</li>}
          </ul>
          {run.dropped.length > 0 && (
            <div style={{ marginTop: 14 }}>
              {run.dropped.map((d, i) => (
                <div key={i} className="note" style={{ color: "var(--contra)" }}>
                  ✕ {d.interview}: &ldquo;{d.quote}&rdquo; · {d.reason}
                </div>
              ))}
            </div>
          )}
          <div className="actions">
            <button className="btn signal" onClick={props.next}>Review the evidence →</button>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------------- 5. Review ---------------- */

function ReviewStep(props: { hypotheses: Hypothesis[]; run: RunResult; reviews: Reviews; setReviews: (r: Reviews) => void; next: () => void }) {
  const { hypotheses, run, reviews, setReviews } = props;
  const [tab, setTab] = useState(hypotheses[0]?.id ?? "H1");
  const [source, setSource] = useState<EvidenceCard | null>(null);
  const n = run.transcripts.length;

  const setReview = (id: string, patch: Partial<Reviews[string]>) =>
    setReviews({ ...reviews, [id]: { ...(reviews[id] ?? { status: "pending" }), ...patch } });

  const linkedCards = run.cards.filter((c) => c.links.length > 0);
  const reviewed = linkedCards.filter((c) => reviews[c.id]?.status && reviews[c.id].status !== "pending").length;

  const h = hypotheses.find((x) => x.id === tab);
  const score = h ? scoreHypothesis(h, run.cards, reviews, n) : null;
  const sk = run.skeptic.find((s) => s.h === tab);

  // Disagreements between readers first, then strong evidence.
  const split = (c: EvidenceCard) => (c.agreement && c.agreement.labelVotes < c.agreement.found ? 0 : 1);
  const rank = (c: EvidenceCard) => split(c) * 2 + (STRONG.includes(effectiveLabel(c, reviews)) ? 0 : 1);
  const supports = h ? run.cards.filter((c) => c.links.some((l) => l.h === h.id && l.stance === "supports")).sort((a, b) => rank(a) - rank(b)) : [];
  const contra = h ? run.cards.filter((c) => c.links.some((l) => l.h === h.id && l.stance === "contradicts")).sort((a, b) => rank(a) - rank(b)) : [];
  const leading = run.cards.filter((c) => c.label === "leading_question");

  const card = (c: EvidenceCard) => {
    const r = reviews[c.id];
    const label = effectiveLabel(c, reviews);
    return (
      <div key={c.id} className={`ev-card ${r?.status ?? ""}`}>
        <div className="ev-meta">
          <span className={`pill ${labelClass(label)}`}>{LABEL_TEXT[label]}</span>
          {c.agreement && (
            <span
              className={`agree ${c.agreement.labelVotes < c.agreement.found ? "split" : ""}`}
              title={Object.entries(c.agreement.labels).map(([l, k]) => `${LABEL_TEXT[l as Label]}: ${k}`).join(" · ")}
            >
              {c.agreement.labelVotes < c.agreement.found
                ? `readers split: ${Object.entries(c.agreement.labels).map(([l, k]) => `${LABEL_TEXT[l as Label]} ${k}`).join(", ")}`
                : c.agreement.found < c.agreement.of
                  ? `found by ${c.agreement.found} of ${c.agreement.of} readers`
                  : `${c.agreement.of} of ${c.agreement.of} readers agree`}
            </span>
          )}
          <button className="src-btn" onClick={() => setSource(c)}>{c.interview} · line {c.line}</button>
        </div>
        <p className="q"><span className="mark">&ldquo;{c.quote}&rdquo;</span></p>
        <p className="why">Agent: {c.why}</p>
        <div className="ev-actions">
          <button className={`btn small ${r?.status === "accepted" ? "" : "ghost"}`} onClick={() => setReview(c.id, { status: r?.status === "accepted" ? "pending" : "accepted" })}>
            ✓ Accept
          </button>
          <button className={`btn small ${r?.status === "rejected" ? "" : "ghost"}`} onClick={() => setReview(c.id, { status: r?.status === "rejected" ? "pending" : "rejected" })}>
            ✕ Reject
          </button>
          <select
            className="select"
            value={label}
            onChange={(e) => {
              const v = e.target.value as Label;
              setReview(c.id, { label: v === c.label ? undefined : v });
            }}
            aria-label="Relabel"
          >
            {LABELS.map((l) => (
              <option key={l} value={l}>{LABEL_TEXT[l]}</option>
            ))}
          </select>
          {(r?.label || r?.status === "rejected") && <span className="overridden">you overrode the agent</span>}
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="eyebrow">Step 5 · Human checkpoint</div>
      <h1 style={{ marginTop: 8 }}>Review the evidence</h1>
      <p className="lead">
        Every label is a suggestion. Check each card against its source line, then accept, reject or relabel it. Reject anything that
        does not meet your own kill criterion. The counts update as you go.
      </p>

      <div className="tabs">
        {hypotheses.map((x) => (
          <button key={x.id} className={`tab ${tab === x.id ? "active" : ""}`} onClick={() => setTab(x.id)}>{x.id}</button>
        ))}
        <button className={`tab ${tab === "Q" ? "active" : ""}`} onClick={() => setTab("Q")}>Your questions ({leading.length})</button>
        <span className="note" style={{ marginLeft: "auto", alignSelf: "center" }}>{reviewed} of {linkedCards.length} cards reviewed</span>
      </div>

      {h && score && (
        <>
          <div className="panel">
            <div className="spread">
              <div>
                <span className="h-tag">{h.id}</span> <b style={{ marginLeft: 8 }}>{h.text}</b>
              </div>
              <span className={`pill ${score.meetsBar ? "strong" : "contra"}`}>
                strong evidence: {score.strongSupport.length} of {n} · your bar: {h.killMin}
              </span>
            </div>
            <p className="note" style={{ marginTop: 8 }}>Your kill criterion: {h.killText}</p>
            {h.origin?.pattern && h.origin.round === run.round && (
              <p className="note" style={{ marginTop: 4 }}>
                First test of pattern {h.origin.pattern}. The round {h.origin.round - 1} interviews that suggested it do not count towards it.
              </p>
            )}
          </div>

          {sk && (
            <div className="skeptic">
              <span className="pill signal">Skeptic agent · the case against {h.id}</span>
              <p>{sk.caseAgainst}</p>
              {sk.missing && <p><b>What would change its mind:</b> {sk.missing}</p>}
            </div>
          )}

          <div className="board-cols">
            <div>
              <div className="col-head">
                <h4>Supports {h.id}</h4>
                <span className="note">{supports.length} cards</span>
              </div>
              {supports.map(card)}
              {!supports.length && <p className="note">Nothing supports this hypothesis.</p>}
            </div>
            <div>
              <div className="col-head">
                <h4>Contradicts {h.id}</h4>
                <span className="note">{contra.length} cards</span>
              </div>
              {contra.map(card)}
              {!contra.length && <p className="note">Nothing contradicts this hypothesis.</p>}
            </div>
          </div>
        </>
      )}

      {tab === "Q" && (
        <div className="panel">
          <h3>Questions you asked that invite polite answers</h3>
          <p className="note" style={{ marginTop: 6 }}>Answers to these are weak evidence. Suggested rewrites are in the last step.</p>
          <div style={{ marginTop: 12 }}>{leading.map(card)}</div>
        </div>
      )}

      <div className="actions">
        <button className="btn signal" onClick={props.next}>See belief vs evidence →</button>
        <span className="note">Cards you have not reviewed count as the agent labelled them.</span>
      </div>

      {source && (
        <SourceModal
          title={`${source.interview} · line ${source.line}`}
          text={run.transcripts.find((t) => t.id === source.interview)?.text ?? ""}
          hit={source.line}
          onClose={() => setSource(null)}
        />
      )}
    </>
  );
}

/* ---------------- 6. Reveal ---------------- */

function RevealStep(props: {
  hypotheses: Hypothesis[];
  run: RunResult;
  reviews: Reviews;
  gut: Record<string, number>;
  ledger: LedgerRow[];
  round: number;
  next: () => void;
}) {
  const { hypotheses, run, reviews, gut, ledger, round } = props;
  const n = run.transcripts.length;
  const overrides = Object.values(reviews).filter((r) => r.status === "rejected" || r.label).length;

  return (
    <>
      <div className="eyebrow">Step 6</div>
      <h1 style={{ marginTop: 8 }}>Your gut vs the evidence</h1>
      <p className="lead">
        Evidence = share of interviews with strong evidence for the hypothesis, after your review. Counted by code from {n} interviews
        and your {overrides} override{overrides === 1 ? "" : "s"}.
      </p>
      <div className="reveal-grid">
        {hypotheses.map((h) => {
          const s = scoreHypothesis(h, run.cards, reviews, n);
          const g = gut[h.id] ?? 50;
          const gap = g - s.evidencePct;
          const weakShare = s.weakSupportCards.length + s.strongSupportCards.length;
          return (
            <div className="reveal" key={h.id}>
              <div>
                <span className="h-tag">{h.id}</span>
                <h3>{h.text}</h3>
                <p className="verdict">
                  You were <b>{g}%</b> sure. Strong evidence came from <b>{s.strongSupport.length} of {n}</b> interviews ({s.evidencePct}%).{" "}
                  {s.meetsBar ? (
                    <span style={{ color: "var(--support)" }}>That meets the bar you set ({h.killMin}).</span>
                  ) : (
                    <span style={{ color: "var(--contra)" }}>That is below the bar you set ({h.killMin}).</span>
                  )}
                </p>
                <ul className="facts">
                  {weakShare > 0 && (
                    <li>
                      {s.weakSupportCards.length} of the {weakShare} quotes that seem to support it are compliments, hypotheticals or opinions.
                    </li>
                  )}
                  <li>{s.contraCards.length} quotes from {new Set(s.contraCards.map((c) => c.interview)).size} interviews contradict it.</li>
                  {Math.abs(gap) >= 20 && (
                    <li style={{ color: "var(--ink)" }}>
                      {gap > 0 ? "Your confidence was well ahead of the evidence." : "The evidence is stronger than you expected."}
                    </li>
                  )}
                </ul>
              </div>
              <div className="gap-chart">
                <div className="gap-row"><span>Your gut</span><div className="bar"><span style={{ width: `${g}%`, background: "var(--signal)" }} /></div><b>{g}%</b></div>
                <div className="gap-row"><span>Evidence</span><div className="bar"><span style={{ width: `${s.evidencePct}%`, background: "var(--support)" }} /></div><b>{s.evidencePct}%</b></div>
                <div className="gap-row">
                  <span>Your bar</span>
                  <div className="bar"><span style={{ width: `${Math.min(100, Math.round((h.killMin / n) * 100))}%`, background: "var(--noise)" }} /></div>
                  <b>{Math.min(100, Math.round((h.killMin / n) * 100))}%</b>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <Ledger rows={ledger} round={round} />
      <div className="actions">
        <button className="btn signal" onClick={props.next}>Make your decisions →</button>
      </div>
    </>
  );
}

/* ---------------- 7. Decide ---------------- */

const CHOICES: { v: DecisionChoice; t: string }[] = [
  { v: "keep", t: "Keep going" },
  { v: "more", t: "Run more interviews" },
  { v: "change", t: "Change direction" },
];

function Collapsible({ title, sub, defaultOpen = false, children }: { title: string; sub?: React.ReactNode; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`panel coll ${open ? "open" : ""}`}>
      <button className="coll-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <h3>{title}</h3>
        <svg className="coll-chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="coll-body">
          {sub}
          {children}
        </div>
      )}
    </div>
  );
}

function DecideStep(props: {
  hypotheses: Hypothesis[];
  run: RunResult;
  reviews: Reviews;
  gut: Record<string, number>;
  decisions: Record<string, Decision>;
  setDecisions: (d: Record<string, Decision>) => void;
  ledger: LedgerRow[];
  round: number;
  retired: string[];
  setRetired: (r: string[]) => void;
  tested: string[];
  setTested: (t: string[]) => void;
  timings: Record<string, number>;
  history: CompletedRound[];
  onNextRound: () => void;
}) {
  const { hypotheses, run, reviews, gut, decisions, setDecisions, ledger, round, retired, setRetired, tested, setTested, timings } = props;
  const n = run.transcripts.length;
  const [confirmRetire, setConfirmRetire] = useState<string | null>(null);
  const [openQ, setOpenQ] = useState<string | null>(null);
  const all = hypotheses.every((h) => decisions[h.id]?.choice && decisions[h.id]?.reason.trim().length > 3);
  const tokens = run.log.reduce((a, c) => a + c.promptTokens + c.completionTokens, 0);
  const report = useMemo(
    () => buildReport({ hypotheses, gut, run, reviews, decisions, ledger, timings, retired }),
    [hypotheses, gut, run, reviews, decisions, ledger, timings, retired]
  );
  const untested = ledger.filter((r) => r.kind === "pattern" && r.status === "untested");
  const slots = 6 - hypotheses.filter((h) => !retired.includes(h.id)).length;
  const totalTime = Object.values(timings).reduce((a, b) => a + b, 0);

  const download = () => {
    const blob = new Blob([report], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `signalcheck-decisions-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <div className="eyebrow">Step 7 · Human checkpoint</div>
      <h1 style={{ marginTop: 8 }}>Your call</h1>
      <p className="lead">SignalCheck cannot make this decision. Choose for each hypothesis and write one line on why.</p>

      {hypotheses.map((h) => {
        const s = scoreHypothesis(h, run.cards, reviews, n);
        const d = decisions[h.id] ?? { reason: "" };
        const sk = run.skeptic.find((x) => x.h === h.id);
        return (
          <div className="panel" key={h.id}>
            <div className="spread">
              <div><span className="h-tag">{h.id}</span> <b style={{ marginLeft: 8 }}>{h.text}</b></div>
              <div className="row" style={{ gap: 8 }}>
                <span className={`pill ${s.meetsBar ? "strong" : "contra"}`}>{s.strongSupport.length} of {n} · bar {h.killMin}</span>
                {!retired.includes(h.id) && confirmRetire !== h.id && (
                  <button className="retire-btn" onClick={() => setConfirmRetire(h.id)}>
                    <svg viewBox="0 0 14 14" width="13" height="13" aria-hidden="true">
                      <path d="M2.5 4h9M5.5 4V2.8c0-.44.36-.8.8-.8h1.4c.44 0 .8.36.8.8V4m-6 0 .5 7.6c.03.5.45.9.95.9h4.2c.5 0 .92-.4.95-.9L11.5 4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M5.8 6.5v3.6M8.2 6.5v3.6" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
                    </svg>
                    Retire this hypothesis
                  </button>
                )}
              </div>
            </div>
            <div className="decide-opts">
              {CHOICES.map((c) => (
                <button key={c.v} className={`opt ${d.choice === c.v ? "on" : ""}`} onClick={() => setDecisions({ ...decisions, [h.id]: { ...d, choice: c.v } })}>
                  {c.t}
                </button>
              ))}
            </div>
            <div className="field">
              <input
                className="input"
                placeholder="Why? One line, in your words."
                value={d.reason}
                onChange={(e) => setDecisions({ ...decisions, [h.id]: { ...d, reason: e.target.value } })}
              />
            </div>
            {(retired.includes(h.id) || confirmRetire === h.id) && (
              <div className="row" style={{ marginTop: 10, gap: 10 }}>
                {retired.includes(h.id) ? (
                  <>
                    <span className="pill contra">Retired: not tested in the next round</span>
                    <button className="src-btn" onClick={() => setRetired(retired.filter((x) => x !== h.id))}>undo</button>
                  </>
                ) : (
                  <>
                    <span className="note">Retire {h.id}? It stops being tested; its record stays in the log.</span>
                    <button className="retire-btn solid" onClick={() => { setRetired([...retired, h.id]); setConfirmRetire(null); }}>Yes, retire it</button>
                    <button className="btn ghost small" onClick={() => setConfirmRetire(null)}>Cancel</button>
                  </>
                )}
              </div>
            )}
            {sk && sk.nextQuestions.length > 0 && (
              <div className={`qdrop ${openQ === h.id ? "open" : ""}`} style={{ marginTop: 16 }}>
                <button className="qdrop-btn" onClick={() => setOpenQ(openQ === h.id ? null : h.id)} aria-expanded={openQ === h.id}>
                  <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  Questions to ask next round
                </button>
                {openQ === h.id && <ul className="list">{sk.nextQuestions.map((q) => <li key={q}>{q}</li>)}</ul>}
              </div>
            )}
          </div>
        );
      })}

      <Collapsible
        title="Patterns to test next round"
        sub={
          <p className="note" style={{ marginTop: 6 }}>
            Found by the Pattern agent in interviews you already did, so they are untested: those interviews cannot confirm them. Pick the
            ones worth testing; they become hypotheses in round {round + 1} and only new interviews count.
          </p>
        }
      >
        {untested.length === 0 && <p className="note" style={{ marginTop: 10 }}>No untested patterns.</p>}
        {untested.map((r) => {
          const p: Pattern | undefined = [...props.history.flatMap((x) => x.run.patterns), ...run.patterns].find((x) => x.id === r.key);
          const on = tested.includes(r.key);
          return (
            <div key={r.key} className={`pattern ${on ? "on" : ""}`}>
              <label className="consent">
                <input
                  type="checkbox"
                  checked={on}
                  disabled={!on && tested.length >= slots}
                  onChange={(e) => setTested(e.target.checked ? [...tested, r.key] : tested.filter((x) => x !== r.key))}
                />
                <span>
                  <span className="pill">{r.key} · untested · 50%</span> <b style={{ marginLeft: 6 }}>{r.text}</b>
                  {p?.why && <span className="note" style={{ display: "block", marginTop: 4 }}>{p.why}</span>}
                </span>
              </label>
              {p && (
                <ul className="pattern-ev">
                  {p.evidence.map((e, i) => <li key={i}>&ldquo;{e.quote}&rdquo; <span className="note">{e.interview} · line {e.line}</span></li>)}
                </ul>
              )}
            </div>
          );
        })}
      </Collapsible>

      <Ledger rows={ledger} round={round} />

      {run.coach.length > 0 && (
        <Collapsible
          title="Interview coaching"
          sub={<p className="note" style={{ marginTop: 6 }}>Questions you asked that invite polite answers, and how to ask them next time.</p>}
        >
          <div style={{ marginTop: 10 }}>
            {run.coach.map((t, i) => (
              <div className="coach" key={i}>
                <span className="note mono">{t.interview}{t.line ? ` · line ${t.line}` : ""}</span>
                <span className="bad">&ldquo;{t.original}&rdquo;</span>
                <span className="good">→ &ldquo;{t.better}&rdquo;</span>
                <span className="note">{t.why}</span>
              </div>
            ))}
          </div>
        </Collapsible>
      )}

      <div className="panel">
        <h3>Your time in SignalCheck</h3>
        <p className="note" style={{ marginTop: 6 }}>
          Measured by the app while this tab was open: {fmtTime(totalTime)} in total
          {run.mode === "live" ? `, of which the agents took ${fmtTime(run.ms)}` : ""}.
        </p>
        <div className="time-row">
          {STEPS.map((st) => (
            <span key={st.t}><b>{fmtTime(timings[st.t] ?? 0)}</b> {st.t}</span>
          ))}
        </div>
      </div>

      <div className="panel">
        <h3>What this run used</h3>
        {run.mode === "sample" ? (
          <p className="note" style={{ marginTop: 6 }}>Saved sample run: no model calls were made.</p>
        ) : (
          <>
            <p className="note" style={{ marginTop: 6 }}>{run.log.length} calls · {tokens.toLocaleString()} tokens · free tier · {(run.ms / 1000).toFixed(1)} s</p>
            <table className="log-table">
              <thead><tr><th>Agent</th><th>Target</th><th>Model</th><th>Tokens in / out</th><th>Time</th><th>Retries</th></tr></thead>
              <tbody>
                {run.log.map((c, i) => (
                  <tr key={i}>
                    <td>{c.agent}</td><td>{c.target}</td><td className="mono">{c.model}</td>
                    <td>{c.promptTokens} / {c.completionTokens}</td><td>{(c.ms / 1000).toFixed(1)} s</td><td>{c.retries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>

      <div className="actions">
        <button className="btn signal" disabled={!all} onClick={download}>Download decision log (.md)</button>
        <button className="btn ghost" disabled={!all || hypotheses.every((h) => retired.includes(h.id)) && !tested.length} onClick={props.onNextRound}>
          Start round {round + 1} →
        </button>
        {!all && <span className="note">Choose and explain every decision to export or start the next round.</span>}
      </div>
    </>
  );
}

/* Confidence across rounds, computed by code (lib/rounds.ts). */
function Ledger({ rows, round }: { rows: LedgerRow[]; round: number }) {
  if (!rows.length) return null;
  return (
    <Collapsible
      title="Confidence across rounds"
      sub={
        <p className="note" style={{ marginTop: 6 }}>
          Counted by code, not by a model: (support + 1) / (support + contra + 2), where support and contra are interviews with strong
          evidence for or against, after your review. Everything starts at 50% and moves with each round. Patterns never count the
          interviews they were found in.
        </p>
      }
    >
      <table className="log-table ledger">
        <thead>
          <tr><th></th><th>Statement</th><th>Status</th>{Array.from({ length: round }, (_, i) => <th key={i}>Round {i + 1}</th>)}<th>Confidence</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const delta = r.previous !== undefined ? r.confidence - r.previous : 0;
            return (
              <tr key={r.key} className={r.status}>
                <td><span className="h-tag">{r.label}</span></td>
                <td>{r.text}</td>
                <td><span className={`pill ${r.status === "retired" ? "contra" : r.status === "untested" ? "" : "signal"}`}>{r.status}</span></td>
                {Array.from({ length: round }, (_, i) => {
                  const pr = r.perRound.find((p) => p.round === i + 1);
                  if (!pr) return <td key={i} className="note">{r.foundIn === i + 1 ? "found here" : "–"}</td>;
                  return (
                    <td key={i} className={pr.counted ? "" : "note"}>
                      +{pr.support} / −{pr.contra}{pr.counted ? "" : " (not counted)"}
                    </td>
                  );
                })}
                <td>
                  <div className="conf">
                    <div className="bar"><span style={{ width: pct(r.confidence) }} /></div>
                    <b>{pct(r.confidence)}</b>
                    {Math.abs(delta) >= 0.01 && <span className={delta > 0 ? "up" : "down"}>{delta > 0 ? "▲" : "▼"} {Math.round(Math.abs(delta) * 100)}</span>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Collapsible>
  );
}

/* ---------------- shared ---------------- */

function SourceModal({ title, text, hit, onClose }: { title: string; text: string; hit?: number; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector(".hit")?.scrollIntoView({ block: "center" });
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="spread" style={{ marginBottom: 12 }}>
          <b>{title}</b>
          <button className="btn ghost small" onClick={onClose}>Close</button>
        </div>
        {text.split("\n").map((l, i) => (
          <div key={i} className={`src-line ${hit === i + 1 ? "hit" : ""}`}>
            <span className="n">{i + 1}</span>
            <span>{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
