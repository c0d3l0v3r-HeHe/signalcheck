"use client";

import { useState } from "react";

const STEPS = [
  {
    t: "Commit before you look",
    body: "Write the hypotheses you are testing and, for each one, the evidence that would make you drop it. Deciding the bar first stops you moving it once you see the data.",
    who: "You",
  },
  {
    t: "Upload and gut-check",
    body: "Drop in your interview transcripts. Names, emails and phone numbers are swapped for placeholders before any model sees them. Then take 60 seconds to say how confident you are, before any analysis appears.",
    who: "You",
  },
  {
    t: "Agents read and sort",
    body: "A Sorter agent pulls every meaningful statement and labels it: something they did, a workaround, money or time spent, a compliment, a hypothetical, or a leading question you asked. A Skeptic agent then argues against each hypothesis. Plain code checks every quote word for word and counts the evidence.",
    who: "Agents + code",
  },
  {
    t: "You review the evidence",
    body: "Every card links to its line in the transcript. Accept it, reject it or relabel it. Your changes are logged, and the counts update instantly.",
    who: "You",
  },
  {
    t: "See the gap, then decide",
    body: "SignalCheck shows your confidence next to what the evidence supports. You choose to keep going, change direction or run more interviews, and write why. The agent cannot make that call.",
    who: "You",
  },
];

function Panel({ i }: { i: number }) {
  if (i === 0)
    return (
      <div>
        <div className="label">Hypothesis H1</div>
        <div className="mini-card" style={{ marginTop: 12 }}>
          Freelance designers lose <b>3+ hours a week</b> chasing late invoices.
        </div>
        <div className="label" style={{ marginTop: 22 }}>Kill criterion</div>
        <div className="mini-card" style={{ marginTop: 12 }}>
          Drop H1 if fewer than <b>3 of 8</b> people describe actually chasing a payment recently.
        </div>
        <p style={{ marginTop: 22, color: "var(--muted)", fontSize: 14 }}>Locked before any transcript is read.</p>
      </div>
    );
  if (i === 1)
    return (
      <div>
        <div className="mini-card">
          <div className="spread"><span>interview_03.txt</span><span className="pill strong">names removed</span></div>
        </div>
        <div className="mini-card">
          <div className="spread"><span>interview_04.txt</span><span className="pill strong">names removed</span></div>
        </div>
        <div className="label" style={{ marginTop: 26 }}>Gut check · before you see anything</div>
        <div className="mini-card" style={{ marginTop: 12 }}>
          <div className="spread"><span>How sure are you about H1?</span><b style={{ fontSize: 20 }}>80%</b></div>
          <div className="bar" style={{ marginTop: 10 }}><span style={{ width: "80%", background: "var(--ink)" }} /></div>
        </div>
      </div>
    );
  if (i === 2)
    return (
      <div>
        {[
          ["Sorter", "8 transcripts → 41 labelled statements", "gpt-oss-20b"],
          ["Quote checker", "41 checked · 2 not found, dropped", "code"],
          ["Counter", "Strong evidence per hypothesis", "code"],
          ["Skeptic", "Strongest case against H1, H2, H3", "gpt-oss-120b"],
          ["Coach", "6 leading questions rewritten", "gpt-oss-20b"],
        ].map(([a, b, c]) => (
          <div className="mini-card" key={a}>
            <div className="spread">
              <b>{a}</b>
              <span className="pill signal">{c}</span>
            </div>
            <div style={{ color: "var(--muted)", marginTop: 4 }}>{b}</div>
          </div>
        ))}
      </div>
    );
  if (i === 3)
    return (
      <div>
        <div className="mini-card">
          <div className="spread"><span className="pill weak">compliment</span><span style={{ fontSize: 12, color: "var(--muted)" }}>I2 · line 9</span></div>
          <p style={{ marginTop: 8 }}>&ldquo;Honestly that sounds really cool, I&rsquo;d love that.&rdquo;</p>
          <p style={{ marginTop: 6, color: "var(--muted)" }}>Rejected as support for H1</p>
        </div>
        <div className="mini-card">
          <div className="spread"><span className="pill strong">past behaviour</span><span style={{ fontSize: 12, color: "var(--muted)" }}>I5 · line 6</span></div>
          <p style={{ marginTop: 8 }}>&ldquo;Last month I sent four reminder emails for one invoice.&rdquo;</p>
          <p style={{ marginTop: 6, color: "var(--support)" }}>Accepted</p>
        </div>
      </div>
    );
  return (
    <div>
      <div className="mini-card">
        <b>H1 · invoice chasing</b>
        <div className="bars">
          <div className="bar-row"><span>Your gut</span><div className="bar"><span style={{ width: "80%", background: "var(--ink)" }} /></div><b>80%</b></div>
          <div className="bar-row"><span>Evidence</span><div className="bar"><span style={{ width: "25%", background: "var(--support)" }} /></div><b>25%</b></div>
        </div>
      </div>
      <div className="mini-card">
        <b>Your call</b>
        <div className="decide-opts">
          <span className="opt">Keep going</span>
          <span className="opt on">More interviews</span>
          <span className="opt">Change direction</span>
        </div>
      </div>
    </div>
  );
}

export function HowItWorks() {
  const [open, setOpen] = useState(0);
  return (
    <div className="how">
      <div>
        {STEPS.map((s, i) => (
          <div key={s.t} className={`acc-item ${open === i ? "open" : ""}`}>
            <button className="acc-btn" onClick={() => setOpen(i)} aria-expanded={open === i}>
              <span className="num">0{i + 1}</span>
              <span className="t">{s.t}</span>
              <span style={{ color: "var(--muted)" }}>{open === i ? "–" : "+"}</span>
            </button>
            {open === i && (
              <div className="acc-body">
                <p>{s.body}</p>
                <div className="acc-who">
                  <span className={`pill ${s.who === "You" ? "signal" : "weak"}`}>{s.who === "You" ? "Human checkpoint" : s.who}</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="how-panel">
        <Panel i={open} />
      </div>
    </div>
  );
}
