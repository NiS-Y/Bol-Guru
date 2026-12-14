import { useEffect, useRef, useState } from "react";
import { ChevronDown, Braces } from "lucide-react";
import type { Inspection } from "../worker/inspect";
import type { Branch, Expression, Program, Statement, Token } from "../lang";

type Node = Program | Statement | Expression | Branch;

function Tree({ node, label = "" }: { node: Node; label?: string }) {
  const token = node.token;
  const kind = "kind" in node ? node.kind : "Branch";
  const children = [];
  // Keep source spelling and location next to each node instead of repeating token objects.
  for (const [key, value] of Object.entries(node)) {
    if (Array.isArray(value)) {
      value.forEach((item, i) => children.push(<Tree key={key + i} node={item} label={key}/>));
    } else if (value && typeof value === "object" && "token" in value) {
      children.push(<Tree key={key} node={value} label={key}/>);
    }
  }
  let text = token.raw;
  if ("kind" in node) {
    if (node.kind === "Declare") text = node.name.raw;
    if (node.kind === "Assign") text += " " + node.operator.raw;
    if (node.kind === "Input") text += " " + JSON.stringify(node.prompt);
  }
  const title = <>{label && <span>{label} </span>}<b>{kind}</b> {text} <small>L{token.line}</small></>;
  return children.length ? <details open><summary>{title}</summary>{children}</details> : <div>{title}</div>;
}

function Tokens({ tokens }: { tokens: Token[] }) {
  return <table>
    <thead><tr><th>Token</th><th>Kind</th><th>Line</th><th>Column</th></tr></thead>
    <tbody>{tokens.map((token, i) => <tr key={i}>
      <td>{token.kind === "eof" ? "End of file" : token.raw}</td>
      <td>{token.kind}</td><td>{token.line}</td><td>{token.column}</td>
    </tr>)}</tbody>
  </table>;
}

function Inspector({ code }: { code: string }) {
  const [data, setData] = useState<Inspection>();
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState("Tokens");
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setData(undefined);
    setFailed(false);
    let worker: Worker | undefined;
    const timer = setTimeout(() => {
      worker = new Worker(new URL("../worker/inspect.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (event: MessageEvent<Inspection>) => setData(event.data);
      worker.onerror = () => setFailed(true);
      worker.postMessage(code);
    }, 150);
    return () => {
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [code]);

  return <>
    <div className="tabs" role="tablist" aria-label="Inspect code" ref={tabs}>
      {["Tokens", "AST"].map(name => <button key={name} role="tab" id={"tab-" + name}
        aria-controls="inspection" aria-selected={tab === name} tabIndex={tab === name ? 0 : -1}
        onKeyDown={event => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const first = event.key === "Home" || (event.key !== "End" && tab === "AST");
          setTab(first ? "Tokens" : "AST");
          tabs.current?.querySelectorAll("button")[first ? 0 : 1].focus();
        }}
        onClick={() => setTab(name)}>{name}</button>)}
    </div>
    <div role="tabpanel" id="inspection" aria-labelledby={"tab-" + tab} tabIndex={0} key={tab}>
      {failed ? <p>Could not inspect this program.</p> : !data ? <p>Reading code…</p> : <>
        {data.problem && <div className="problem" role="alert">
          <strong>Syntax error · Line {data.problem.line}, column {data.problem.column}</strong>
          <div>{data.problem.hinglish}</div><div>{data.problem.english}</div>
        </div>}
        {tab === "Tokens" && data.tokens.length > 0 && <Tokens tokens={data.tokens}/>}
        {tab === "AST" && data.tree && <div className="tree"><Tree node={data.tree}/></div>}
      </>}
    </div>
  </>;
}

export function Developer({ code }: { code: string }) {
  const [open, setOpen] = useState(false);
  return <div className="developer panel">
    <button className="drawer" aria-expanded={open} aria-controls="tools" onClick={() => setOpen(!open)}>
      <Braces/>Developer mode<ChevronDown/>
    </button>
    <div id="tools" hidden={!open}>{open && <Inspector code={code}/>}</div>
  </div>;
}
