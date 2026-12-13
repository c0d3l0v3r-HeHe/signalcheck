import Link from "next/link";
import { Brand } from "@/components/Brand";
import { HowItWorks } from "@/components/HowItWorks";
import { Motion } from "@/components/Motion";

const RESEARCH = [
  { t: "The Mom Test", s: "Fitzpatrick · interview method" },
  { t: "AI sycophancy", s: "Science · 2026" },
  { t: "GenAI & critical thinking", s: "CHI · 2025" },
  { t: "Cognitive forcing", s: "CSCW · 2021" },
];

export default function Landing() {
  return (
    <main>
      <Motion />
      <header className="wrap nav">
        <div className="nav-inner">
          <Brand />
          <nav className="nav-links">
            <a href="#problem">Why</a>
            <a href="#how">How it works</a>
            <a href="#checkpoints">You decide</a>
            <a href="#faq">FAQ</a>
          </nav>
          <Link href="/app" className="btn small">Open the app</Link>
        </div>
      </header>

      <section className="wrap hero">
        <span className="hero-kicker">For founders running customer interviews</span>
        <h1>Hear what customers did, not what they said to be nice</h1>
        <p className="hero-sub">
          SignalCheck reads your interview transcripts, separates real evidence from polite noise, and shows where your gut
          and the evidence disagree. It does the reading. You do the thinking.
        </p>
        <div className="hero-cta">
          <Link href="/app?demo=1" className="btn">Try the demo startup</Link>
          <Link href="/app" className="btn ghost">Analyse your interviews</Link>
        </div>
        <p className="hero-note">Free open-weight models · no sign-up · every decision stays yours</p>

        <div className="hero-cards">
          <div className="hcard sky">
            <h3>Sort the signal</h3>
            <p className="sub">Every statement labelled by what it really is.</p>
            <div className="transcript">
              <div className="transcript-head"><span>interview_05.txt</span><span className="pill strong">Names removed</span></div>
              <div className="t-line"><span className="n">04</span><div><span className="who">You</span>Wouldn&rsquo;t it be great if invoices chased themselves?<div className="tag"><span className="pill leading">Leading question</span></div></div></div>
              <div className="t-line"><span className="n">05</span><div><span className="who">Them</span>Oh, totally, I&rsquo;d use that.<div className="tag"><span className="pill weak">Hypothetical</span></div></div></div>
              <div className="t-line"><span className="n">06</span><div><span className="who">Them</span>Last month I sent four reminder emails for one invoice.<div className="tag"><span className="pill strong">Past behaviour</span></div></div></div>
            </div>
          </div>

          <div className="hcard grey">
            <h3>Check every claim</h3>
            <p className="sub">Agents read. Plain code verifies and counts.</p>
            <div className="flow">
              <div className="flow-node"><b>Sorter agent</b><span className="muted">41 statements</span></div>
              <div className="flow-link" />
              <div className="flow-node"><b>Quote checker</b><span style={{ color: "var(--support)" }}>✓ word for word</span></div>
              <div className="flow-link" />
              <div className="flow-node"><b>Skeptic agent</b><span className="muted">case against H1</span></div>
              <div className="flow-link" />
              <div className="flow-node"><b>You</b><span className="pill strong">Accept · Reject</span></div>
            </div>
          </div>

          <div className="hcard rose">
            <h3>Then you decide</h3>
            <p className="sub">Your gut, locked in first, next to the evidence.</p>
            <div className="mini-card">
              <b>H1 · invoice chasing</b>
              <div className="bars">
                <div className="bar-row"><span>Your gut</span><div className="bar"><span style={{ width: "80%", background: "var(--ink)" }} /></div><b>80%</b></div>
                <div className="bar-row"><span>Evidence</span><div className="bar"><span style={{ width: "25%", background: "var(--support)" }} /></div><b>25%</b></div>
              </div>
            </div>
            <div className="mini-card">
              <div className="decide-opts" style={{ marginTop: 0 }}>
                <span className="opt">Keep going</span>
                <span className="opt on">More interviews</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap strip" data-fx="up">
        <div className="strip-title">Built on research and methods from</div>
        <div className="strip-inner">
          {RESEARCH.map((r) => (
            <span className="strip-item" key={r.t}>{r.t}<small>{r.s}</small></span>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="wrap section-head center" style={{ marginBottom: 0 }} data-fx="up">
          <h2>
            SignalCheck counts what people actually did,{" "}
            <span className="quiet">and argues back when your evidence is thin.</span>
          </h2>
        </div>
      </section>

      <section className="section" id="problem">
        <div className="wrap">
          <div className="section-head" data-fx="up">
            <h2>Everyone is being nice to you. Including your AI.</h2>
            <p>
              Founders are told to talk to customers. Then they spend hours re-reading notes, and count every
              &ldquo;sounds cool!&rdquo; as validation. Ask a chatbot whether the idea is good and it will usually agree too.
            </p>
          </div>
          <div className="problem" data-fx="stagger">
            <div className="stat-card">
              <div className="big">49%</div>
              <p>more often than people, leading AI models affirmed what users were already doing, across 11 models tested.</p>
              <div className="src"><a href="https://wtop.com/lifestyle/2026/03/ai-is-giving-bad-advice-to-flatter-its-users-says-new-study-on-dangers-of-overly-agreeable-chatbots/" target="_blank" rel="noreferrer">Cheng et al., Science, 2026</a></div>
            </div>
            <div className="stat-card">
              <div className="big">30–45<span style={{ fontSize: 28 }}> min</span></div>
              <p>to hand-code one interview transcript. Eight interviews is an afternoon gone, before any thinking happens.</p>
              <div className="src"><a href="https://www.typeform.com/blog/how-to-analyze-interview-data-manual-vs-ai-assisted" target="_blank" rel="noreferrer">Typeform research guide</a></div>
            </div>
            <div className="stat-card">
              <div className="big">↓</div>
              <p>The more people trusted generative AI, the less critical thinking they reported doing, in a survey of 319 knowledge workers.</p>
              <div className="src"><a href="https://techcrunch.com/2025/02/10/is-ai-making-us-dumb" target="_blank" rel="noreferrer">Microsoft Research &amp; CMU, CHI 2025</a></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head" data-fx="up">
            <h2>Less reading. Better thinking.</h2>
          </div>
          <div className="rows">
            <div className="frow" data-fx="up">
              <div>
                <h3>Signal, sorted from politeness</h3>
                <p>Every statement is labelled with the Mom Test: what people did and paid for counts. Compliments and &ldquo;I would&rdquo; don&rsquo;t.</p>
              </div>
              <div className="art mint">
                <div className="mini-card"><span className="pill strong">Money spent</span><p style={{ marginTop: 6 }}>&ldquo;I pay a virtual assistant 120 euros a month, partly to send reminders.&rdquo;</p></div>
                <div className="mini-card"><span className="pill weak">Hypothetical</span><p style={{ marginTop: 6, color: "var(--muted)" }}>&ldquo;I&rsquo;d probably switch, yes.&rdquo;</p></div>
              </div>
            </div>
            <div className="frow" data-fx="up">
              <div>
                <h3>Every quote checked</h3>
                <p>Each card links to its exact line. A quote that isn&rsquo;t word for word in your transcript never reaches you.</p>
              </div>
              <div className="art sky">
                <div className="mini-card">
                  <div className="spread"><b>Quote checker</b><span className="pill signal">Code, not AI</span></div>
                  <p style={{ marginTop: 8, color: "var(--support)" }}>✓ 44 quotes found word for word</p>
                  <p style={{ color: "var(--contra)" }}>✕ 1 not in any transcript, removed</p>
                </div>
              </div>
            </div>
            <div className="frow" data-fx="up">
              <div>
                <h3>An agent that argues back</h3>
                <p>Instead of agreeing with you, a Skeptic agent builds the strongest case against each hypothesis, citing the interviews.</p>
              </div>
              <div className="art peach">
                <div className="mini-card">
                  <b>Skeptic agent on H1</b>
                  <p style={{ marginTop: 6, color: "var(--ink-2)" }}>Most people describe minutes, not hours. Two of the supporting stories are from before your 3-month window.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="wrap">
          <div className="section-head" data-fx="up">
            <h2>Five steps. <span className="quiet">Four of them are yours.</span></h2>
          </div>
          <div data-fx="up"><HowItWorks /></div>
        </div>
      </section>

      <section className="section" id="checkpoints">
        <div className="wrap">
          <div className="section-head center" data-fx="up">
            <h2>Decisions only you can make</h2>
            <p>The agent never marks a hypothesis as validated. These checkpoints are built in, not bolted on.</p>
          </div>
          <div className="checkpoints" data-fx="stagger">
            <div className="cp c1">
              <span className="when">Before the data</span>
              <h3>Commit</h3>
              <p>Set your kill criteria first, so the goalposts can&rsquo;t move later.</p>
              <div className="example">&ldquo;Drop H1 if fewer than 3 of 8 describe chasing a payment.&rdquo;</div>
            </div>
            <div className="cp c2">
              <span className="when">Before the analysis</span>
              <h3>Gut check</h3>
              <p>Say how sure you are before the agent speaks. Then see the gap. Deciding first is a proven way to cut over-reliance on AI.</p>
              <div className="example">You: 80% sure · Evidence: 25%</div>
            </div>
            <div className="cp c3">
              <span className="when">After the review</span>
              <h3>Decide</h3>
              <p>Keep going, change direction or interview more, with a one-line reason. The agent can&rsquo;t choose for you.</p>
              <div className="example">&ldquo;More interviews: target designers without deposits.&rdquo;</div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap numbers" data-fx="stagger">
          <div><div className="big">4</div><p>human checkpoints in every run</p></div>
          <div><div className="big">0</div><p>quotes shown that aren&rsquo;t word for word in your transcripts</p></div>
          <div><div className="big">€0</div><p>to run: free open-weight models (gpt-oss)</p></div>
          <div><div className="big">100%</div><p>local if you want: run it with Ollama, data never leaves your laptop</p></div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head" data-fx="up">
            <h2>Built on evidence, like your decisions should be</h2>
          </div>
          <div className="research" data-fx="stagger">
            <div className="research-card">
              <span className="why">Why a Skeptic agent</span>
              <blockquote>Chatbots affirm users far more than people do, and people prefer the ones that flatter them.</blockquote>
              <a className="src" href="https://the-decoder.com/ai-sycophancy-makes-people-less-likely-to-apologize-and-more-likely-to-double-down-study-finds/" target="_blank" rel="noreferrer">Cheng et al. · Science, March 2026</a>
            </div>
            <div className="research-card">
              <span className="why">Why the gut check</span>
              <blockquote>Asking people to decide before seeing the AI&rsquo;s answer significantly reduced over-reliance on wrong advice.</blockquote>
              <a className="src" href="https://arxiv.org/abs/2102.09692" target="_blank" rel="noreferrer">Buçinca, Malaya &amp; Gajos · CSCW 2021</a>
            </div>
            <div className="research-card">
              <span className="why">Why the labels</span>
              <blockquote>Compliments and promises about the future are not data. Past behaviour and money spent are.</blockquote>
              <a className="src" href="https://www.momtestbook.com/" target="_blank" rel="noreferrer">Rob Fitzpatrick · The Mom Test</a>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="wrap">
          <div className="section-head center" data-fx="up">
            <h2>Good questions</h2>
          </div>
          <div className="faq" data-fx="up">
            <details>
              <summary>Does SignalCheck tell me whether my idea is good?</summary>
              <p>No, on purpose. It shows what your own interviews support, how strongly, and where that differs from what you believed. The verdict is yours.</p>
            </details>
            <details>
              <summary>Which AI models does it use, and what does it cost?</summary>
              <p>Free open-weight models: gpt-oss-20b for sorting and gpt-oss-120b for the Skeptic, served on Groq&rsquo;s free tier. Each run shows its model calls and token count.</p>
            </details>
            <details>
              <summary>What happens to my interview data?</summary>
              <p>Emails, phone numbers, links and speaker names are replaced with placeholders before any model call. Nothing is stored on our server. For full privacy, run it locally with Ollama.</p>
            </details>
            <details>
              <summary>What if the AI gets a label wrong?</summary>
              <p>It will sometimes. That is why every card links to its source line and you accept, reject or relabel it. Counts are recomputed by code from your reviewed cards, not by the model. For a second opinion, turn on three readers: three different models label every interview and you see where they disagree.</p>
            </details>
            <details>
              <summary>What should I upload?</summary>
              <p>Plain-text or Markdown transcripts, one per interview, with speaker labels such as &ldquo;Interviewer:&rdquo; and &ldquo;Interviewee:&rdquo;, or an audio recording (with the interviewee&rsquo;s consent) that you transcribe in the app and check line by line. Up to 12 interviews per run.</p>
            </details>
            <details>
              <summary>What happens after the first round?</summary>
              <p>Keep, retire or change each hypothesis, and choose which new patterns to test. Round two keeps the same bar for what you kept, and a confidence score counted by code goes up or down with each round. Patterns found in old interviews start untested: only new interviews can confirm them.</p>
            </details>
            <details>
              <summary>Can it help before I interview?</summary>
              <p>Yes. It writes a question guide for your hypotheses that asks about past behaviour, and checks your own questions for ones that invite polite answers, such as &ldquo;Would you pay for&hellip;&rdquo;.</p>
            </details>
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="cta-band" data-fx="up">
          <h2>Give yourself back the time to think</h2>
          <p>Run SignalCheck on a demo startup with eight interviews. It takes about five minutes, including your checkpoints.</p>
          <div className="hero-cta">
            <Link href="/app?demo=1" className="btn">Try the demo startup</Link>
          </div>
        </section>
      </div>

      <footer className="wrap footer">
        <span>SignalCheck · built for the AI Agents for Founders Challenge, HETIC 2026</span>
        <span>Demo data is synthetic. Free, open-weight models only.</span>
      </footer>
    </main>
  );
}
