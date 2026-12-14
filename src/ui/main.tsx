import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Footprints, StepForward, Pause, Code2, Eraser, Menu, Moon, Play, Send, Square, Sun, Terminal, X } from "lucide-react";
import type { EditorView } from "@codemirror/view";
import type { Problem, Response } from "../worker/session";
import { Developer } from "./Developer";
import { display } from "../lang/runtime";
import type { RunEvent } from "../lang";
import { makeEditor, readOnly, highlight } from "./editor";
import { Logo } from "./Art";
import { Hero, Docs, CopyButton } from "./Docs";
import { sample } from "./programs";
import { initialReaction, onError, onStop, onSuccess } from "./reactions";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./style.css";
import "./tools.css";

function ThemeButton() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === "dark");
  const label = dark ? "Switch to light theme" : "Switch to dark theme";
  function toggle() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try {
      localStorage.setItem("bol-guru-theme", theme);
    } catch { /* The theme still works when storage is disabled. */ }
  }
  return <button className="theme" aria-label={label} title={label} onClick={toggle}>
    {dark ? <Sun/> : <Moon/>}
  </button>;
}

function Navigation() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  return <nav aria-label="Main" onKeyDown={event => {
    if (event.key === "Escape" && open) {
      setOpen(false);
      menu.current?.focus();
    }
  }} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <div className="wrap nav">
      <a className="brand" href="#top" onClick={() => setOpen(false)}><Logo/>Bol Guru</a>
      <button ref={menu} className="menu" aria-label="Navigation menu" aria-expanded={open}
        aria-controls="links" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
      <div id="links" className={open ? "links open" : "links"} onClick={() => setOpen(false)}>
        <a href="#playground">Playground</a><a href="#syntax">Syntax guide</a>
        <a href="#examples">Examples</a><a href="#errors">Errors</a>
      </div>
      <ThemeButton/>
    </div>
  </nav>;
}

function Playground() {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView | null>(null);
  const worker = useRef<Worker | null>(null);
  const output = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState("Ln 1, Col 1");
  const [status, setStatus] = useState("Ready");
  const [lines, setLines] = useState<string[]>([]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [reaction, setReaction] = useState(initialReaction);
  const [prompt, setPrompt] = useState<string | null>(null);
  const original = useRef(sample);
  const [code, setCode] = useState(sample);
  const [frame, setFrame] = useState<Extract<RunEvent, { kind: "step" }> | null>(null);
  const [auto, setAuto] = useState(false);
  const stepping = useRef(false);
  const busy = status === "Running" || status === "Waiting" || status === "Paused";
  const canStep = !busy || status === "Paused";

  function edited(text: string) {
    setCode(text);
    if (!stepping.current) return;
    // CodeMirror clears the line decoration in this same edit transaction.
    // Do not dispatch another editor update from inside that transaction.
    worker.current?.terminate();
    worker.current = null;
    stepping.current = false;
    setFrame(null);
    setAuto(false);
    setPrompt(null);
    setLines([]);
    setProblem(null);
    setReaction(onStop);
    setStatus("Ready");
  }

  function advance() {
    if (!worker.current) run(true);
    else if (status === "Paused") {
      setStatus("Running");
      worker.current.postMessage({ kind: "next" });
    }
  }

  useEffect(() => {
    if (!auto || status !== "Paused") return;
    const current = worker.current;
    const id = setTimeout(() => {
      if (current && current === worker.current) advance();
    }, 850);
    return () => clearTimeout(id);
  }, [auto, status, frame]);

  useEffect(() => {
    editor.current = makeEditor(host.current!, sample, (line, col) => setPosition("Ln " + line + ", Col " + col), edited);
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        run();
      }
    }
    // Handle Run before CodeMirror can interpret the shortcut as a line break.
    window.addEventListener("keydown", shortcut, true);
    return () => {
      window.removeEventListener("keydown", shortcut, true);
      worker.current?.terminate();
      editor.current?.destroy();
    };
  }, []);

  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [lines, problem, status]);

  function finish(state: "Stopped" | "Finished" | "Error", error?: Problem) {
    worker.current?.terminate();
    worker.current = null;
    stepping.current = false;
    setAuto(false);
    setFrame(null);
    highlight(editor.current!, error?.line);
    if (error) {
      setProblem(error);
      setReaction(previous => onError(previous, error.hinglish));
    } else {
      setReaction(state === "Finished" ? onSuccess : onStop);
    }
    readOnly(editor.current!, false);
    setPrompt(null);
    setStatus(state);
  }

  function clear() {
    setLines([]);
    setProblem(null);
    if (!stepping.current) highlight(editor.current!);
    if (!worker.current) setStatus("Ready");
  }

  function run(stepMode = false) {
    if (worker.current) return;
    const view = editor.current!;
    clear();
    setStatus("Running");
    stepping.current = stepMode;
    readOnly(view, !stepMode);
    function failed() {
      finish("Error", { line: 1, column: 1, hinglish: "Program chal nahi paaya.",
        english: "The runner failed. Reload the page and try again." });
    }
    try {
      const current = new Worker(new URL("../worker/run.worker.ts", import.meta.url), { type: "module" });
      worker.current = current;
      current.onerror = () => { if (current === worker.current) failed(); };
      current.onmessage = ({ data }: MessageEvent<Response>) => {
        if (worker.current !== current) return;
        switch (data.kind) {
          case "step":
            setFrame(data);
            setStatus("Paused");
            highlight(view, data.line, "current-line");
            break;
          case "output":
            setLines(previous => [...previous, data.text]);
            break;
          case "input":
            setPrompt(data.prompt);
            setStatus("Waiting");
            break;
          case "error":
            finish("Error", data.problem);
            break;
          case "done":
            finish("Finished");
        }
      };
      current.postMessage({ kind: "run", code: view.state.doc.toString(), stepping: stepMode });
    } catch {
      failed();
    }
  }

  function load(code: string) {
    const view = editor.current!;
    const current = view.state.doc.toString();
    const changed = current !== original.current && current !== code;
    const question = changed ? "Replace your edited code in the playground?" : "Stop the current run and load this program?";
    if ((changed || worker.current) && !window.confirm(question)) return;
    if (worker.current) finish("Stopped");
    clear();
    original.current = code;
    view.dispatch({ changes: { from: 0, to: current.length, insert: code }, selection: { anchor: 0 }, scrollIntoView: true });
    view.focus();
    document.getElementById("playground")!.scrollIntoView();
  }

  return <>
    <Navigation/>
    <Hero/>
    <main className="wrap">
      <section id="playground">
      <div className="toolbar">
        <h2>Playground</h2>
        <div className="controls">
          <button className="run primary" disabled={busy} onClick={() => run()} aria-keyshortcuts="Control+Enter Meta+Enter">
            <Play size={17} fill="currentColor"/> Run <kbd>{/Mac/.test(navigator.platform) ? "⌘" : "Ctrl"} ↵</kbd>
          </button>
          <button className="stop" disabled={!busy} onClick={() => finish("Stopped")}>
            <Square size={14} fill="currentColor"/> Stop
          </button>
          <button onClick={clear}><Eraser size={18}/> Clear</button>
        </div>
      </div>
      <div className="trace">
        <h3><Footprints/>Dekho kaise chalta hai</h3>
        <div>
          <button className="next" disabled={auto || status === "Waiting" || (busy && !stepping.current)}
            aria-disabled={!canStep || auto} onClick={advance}><StepForward/>Next step</button>
          <button className="auto" disabled={!auto && !canStep && !stepping.current}
            onClick={() => {
              setAuto(!auto);
              if (!auto && canStep) advance();
            }}>
            {auto ? <><Pause/>Pause</> : <><Play/>Auto play</>}
          </button>
        </div>
      </div>
      <div className={"workspace" + (frame ? " tracing" : "")}>
        <section className="source" aria-label="Code editor">
          <div className="bar"><Code2/>Editor<CopyButton getCode={() => editor.current!.state.doc.toString()}/></div>
          <div className="editor" ref={host}/>
          <div className="position">{position}</div>
        </section>
        <section className="console" aria-label="Program output">
          <div className="bar"><Terminal/>Output
            <span role="status" className="status" data-state={status}>{auto && status === "Paused" ? "Playing" : status}</span>
          </div>
          {frame && <div className="variables" aria-live="polite">
            <div><b>Variables</b><span>Line {frame.line}</span></div>
            <dl>{Object.entries(frame.variables).map(([name, value]) =>
              <div key={name}><dt>{name}</dt><dd>{typeof value === "string" ? JSON.stringify(value) : display(value)}</dd></div>
            )}</dl>
            {!Object.keys(frame.variables).length && <p>No variables in scope yet.</p>}
          </div>}
          <div className="output" ref={output} tabIndex={0} aria-label="Output" role="region">
            {!lines.length && status === "Ready" && <div className="empty">
              <Terminal/>
              <p>Run your code to see output here.</p>
            </div>}
            <div role="log" aria-label="Printed lines">
              {lines.map((text, i) => <div className="printed" key={i}>{text}</div>)}
            </div>
            <div className="reaction" aria-live="polite" aria-atomic="true">
              {(status === "Finished" || status === "Error") && <>
                <div className={problem ? "stamp mistake" : "stamp success"}>{reaction.stamp}</div>
                {problem && <div className="problem">
                  <strong>Line {problem.line}, column {problem.column}</strong>
                  <div>{problem.hinglish}</div><div>{problem.english}</div>
                </div>}
              </>}
            </div>
          </div>
          {prompt !== null && <form onSubmit={event => {
            event.preventDefault();
            const text = new FormData(event.currentTarget).get("answer");
            worker.current?.postMessage({ kind: "reply", text });
            setPrompt(null);
            setStatus("Running");
          }}>
            <label htmlFor="answer">{prompt || "Enter a value"}</label>
            <div><input id="answer" name="answer" autoComplete="off" autoFocus/>
              <button type="submit" aria-label="Send answer"><Send size={19}/></button></div>
          </form>}

        </section>
      </div>
      <Developer code={code}/>
      </section>
      <Docs load={load}/>
    </main>
  </>;
}

createRoot(document.getElementById("root")!).render(<Playground/>);
