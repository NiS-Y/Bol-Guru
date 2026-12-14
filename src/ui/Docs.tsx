import { useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Check, Copy, FileCode2, Terminal, User, Receipt, Binary, Timer, Table2, Sigma } from "lucide-react";
import { syntax, tokenStyle } from "./editor";
import { guide, examples, errors, hello } from "./programs";
import { Waves } from "./Art";

export function CopyButton({ getCode }: { getCode: () => string }) {
  const [label, setLabel] = useState("Copy");
  async function copy() {
    try {
      await navigator.clipboard.writeText(getCode());
      setLabel("Copied");
    } catch {
      setLabel("Copy failed");
    }
    setTimeout(() => setLabel("Copy"), 1600);
  }
  return <button className="copy" onClick={copy}>
    {label === "Copied" ? <Check/> : <Copy/>}<span aria-live="polite">{label}</span>
  </button>;
}

function Code({ code }: { code: string }) {
  return <pre><code>{code.split("\n").map((line, i) => {
    const parts = [];
    let start = 0;
    for (const match of line.matchAll(new RegExp(syntax))) {
      parts.push(line.slice(start, match.index));
      parts.push(<span key={match.index} className={tokenStyle(match[0])}>{match[0]}</span>);
      start = match.index + match[0].length;
    }
    return <span className="code-line" key={i} data-line={i + 1}>{parts}{line.slice(start)}</span>;
  })}</code></pre>;
}

export function Hero() {
  return <header className="hero" id="top">
    <Waves/>
    <div className="wrap intro">
      <div>
        <h1>Bol Guru<span>.</span></h1>
        <p>A Hinglish programming language for beginners.</p>
        <div className="actions">
          <a className="btn primary" href="#playground">Open playground <ArrowRight/></a>
          <a className="btn" href="#syntax"><BookOpen/>Read the docs</a>
        </div>
        <div className="creator">
          Created by{" "}
          <a href="https://www.linkedin.com/in/nishant-sy/" target="_blank" rel="noopener noreferrer"
            aria-label="Nishant Yadav on LinkedIn (opens in a new tab)">
            Nishant Yadav
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M3 1h18a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2ZM4.4 9h3.2v10.5H4.4ZM6 4a1.9 1.9 0 1 0 0 3.8A1.9 1.9 0 0 0 6 4Zm4 5h3.1v1.45c.6-1.05 1.75-1.72 3.2-1.72 3.25 0 3.9 2.12 3.9 4.95v5.82H17v-5.16c0-1.35-.05-2.85-1.8-2.85-1.8 0-2 1.4-2 2.75v5.26H10Z"/>
            </svg>
          </a>
        </div>
      </div>
      <div className="preview panel">
        <div className="bar"><FileCode2/>hello.bg<CopyButton getCode={() => hello}/></div>
        <Code code={hello}/>
        <div className="result"><Terminal/>Namaste, Duniya!</div>
      </div>
    </div>
  </header>;
}

const icons = [User, Receipt, Binary, Timer, Table2, Sigma];

export function Docs({ load }: { load: (code: string) => void }) {
  const [active, setActive] = useState(0);
  const lesson = guide[active];
  return <>
    <section id="syntax">
      <h2>Syntax guide</h2>
      <div className="topics" role="group" aria-label="Syntax topics">
        {guide.map(({ title }, i) => <button key={title} aria-pressed={active === i}
          onClick={() => setActive(i)}>{title}</button>)}
      </div>
      <article className="lesson panel">
        <div>
          <h3>{lesson.title}</h3>
          <p>{lesson.description}</p>
          <button className="primary" onClick={() => load(lesson.code)}>Try it <ArrowUpRight/></button>
        </div>
        <div className="snippet">
          <CopyButton key={active} getCode={() => lesson.code}/>
          <Code code={lesson.code}/>
        </div>
      </article>
    </section>
    <section id="examples">
      <h2>Examples</h2>
      <div className="examples">
        {examples.map(({ title, code, description }, i) => {
          const Icon = icons[i];
          return <article key={title} className="panel">
            <Icon/><h3>{title}</h3><p>{description}</p>
            <button className="try" aria-label={"Try it — " + title} onClick={() => load(code)}>Try it <ArrowUpRight/></button>
          </article>;
        })}
      </div>
    </section>
    <section id="errors">
      <h2>Errors</h2>
      <div className="errors panel">
        <div className="row labels"><span>Teacher message</span><span>Cause</span><span>How to fix it</span></div>
        {errors.map(([message, cause, fix]) => <div className="row" key={message}>
          <code>{message}</code><p>{cause}</p><p>{fix}</p>
        </div>)}
      </div>
    </section>
    <footer>
      <span>Made by <b>Nishant Yadav</b></span>
      <span>Inspired by <a href="https://bhailang.js.org/" target="_blank" rel="noopener noreferrer"
        aria-label="Bhailang (opens in a new tab)">Bhailang</a></span>
    </footer>
  </>;
}
