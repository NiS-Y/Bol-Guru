import { evaluate, parse, LexerError, ParserError, RuntimeError, type RunEvent } from "../lang";

export type Request = { kind: "run"; code: string; stepping?: boolean } | { kind: "reply"; text: string } | { kind: "next" };
export type Problem = { line: number; column: number; hinglish: string; english: string };
export type Response =
  | RunEvent
  | { kind: "error"; problem: Problem }
  | { kind: "done" };

export function session(send: (message: Response) => void, now = Date.now) {
  let execution: ReturnType<typeof evaluate> | undefined;
  let stepping = false;
  let waiting: "step" | "input" | undefined;
  let pausedAt = 0;
  let excluded = 0;
  return (request: Request) => {
    try {
      if (request.kind === "run") {
        stepping = !!request.stepping;
        excluded = 0;
        execution = evaluate(parse(request.code), () => now() - excluded);
      } else if (request.kind === "next") {
        if (waiting !== "step") return;
        // The evaluator already excludes input waits. Only subtract step waits here.
        excluded += now() - pausedAt;
      } else if (waiting !== "input") return;
      waiting = undefined;
      if (!execution) return;
      let next = execution.next(request.kind === "reply" ? request.text : undefined);
      while (!next.done) {
        const event = next.value;
        // Keep steps in the worker so a tight loop cannot flood the page.
        if (event.kind === "output") send(event);
        if (event.kind === "input" || (stepping && event.kind === "step")) {
          waiting = event.kind;
          if (waiting === "step") pausedAt = now();
          send(event);
          return;
        }
        next = execution.next();
      }
      execution = undefined;
      send({ kind: "done" });
    } catch (error) {
      execution = undefined;
      if (!(error instanceof LexerError || error instanceof ParserError || error instanceof RuntimeError)) {
        throw error;
      }
      const { line, column, hinglish, english } = error;
      send({ kind: "error", problem: { line, column, hinglish, english } });
    }
  };
}
