import { expect, it } from "vitest";
import { session, type Response } from "../src/worker/session";
import { inspect } from "../src/worker/inspect";

function trace(body: string, clock = () => 0) {
  const events: Response[] = [];
  const receive = session(message => events.push(message), clock);
  receive({ kind: "run", stepping: true, code: "class shuru\n" + body + "\nchhutti" });
  return {
    events,
    next: () => receive({ kind: "next" }),
    reply: (text: string) => receive({ kind: "reply", text }),
  };
}

it("reports the next statement and its visible variables before execution", () => {
  const { events, next } = trace("maan lo x = 1;\nagar (sahi) {\nmaan lo x = 2;\nlikho x;\n}\nlikho x;");
  for (let i = 0; i < 5; i++) next();
  expect(events).toMatchObject([
    { kind: "step", line: 2, variables: {} },
    { kind: "step", line: 3, variables: { x: 1 } },
    { kind: "step", line: 4, variables: { x: 1 } },
    { kind: "step", line: 5, variables: { x: 2 } },
    { kind: "output", text: "2" },
    { kind: "step", line: 7, variables: { x: 1 } },
    { kind: "output", text: "1" },
    { kind: "done" },
  ]);
});

it("revisits loop conditions, drops locals and respects continue and break", () => {
  const { events, next } = trace([
    "maan lo i = 0;", "ratta jab tak (sahi) {", "maan lo old = i;", "i += 1;",
    "agar (i == 1) { agla sawaal; }", "likho old;", "chup;", "}", "likho i;",
  ].join("\n"));
  for (let i = 0; i < 20; i++) next();
  expect(events.filter(e => e.kind === "step" && e.line === 3)).toEqual([
    { kind: "step", line: 3, column: 1, variables: { i: 0 } },
    { kind: "step", line: 3, column: 1, variables: { i: 1 } },
  ]);
  expect(events.filter(e => e.kind !== "step")).toEqual([
    { kind: "output", text: "1" }, { kind: "output", text: "2" }, { kind: "done" },
  ]);
});

it("excludes long pauses and input waits and ignores out-of-order commands", () => {
  let now = 0;
  const { events, next, reply } = trace('maan lo a = poochho "A" + poochho "B";\nlikho a;', () => now);
  reply("ignored");
  now += 60000;
  next();
  next();
  now += 60000;
  reply("3");
  now += 60000;
  reply("4");
  now += 60000;
  next();
  expect(events).toMatchObject([
    { kind: "step" }, { kind: "input", prompt: "A" }, { kind: "input", prompt: "B" },
    { kind: "step", variables: { a: 7 } }, { kind: "output", text: "7" }, { kind: "done" },
  ]);
});

it("still counts cumulative active time across step pauses", () => {
  let time = 0;
  const { events, next } = trace("ratta jab tak (sahi) {}", () => time += 100);
  for (let i = 0; i < 100; i++) {
    time += 30000;
    next();
  }
  expect(events.length).toBeGreaterThan(5);
  expect(events.at(-1)).toMatchObject({ kind: "error", problem: { english: expect.stringContaining("five-second") } });
});

it("keeps earlier output on failure and cannot resume after the error", () => {
  const { events, next } = trace("likho 5;\nlikho 1 / 0;");
  next();
  next();
  next();
  expect(events).toMatchObject([
    { kind: "step" }, { kind: "output", text: "5" }, { kind: "step" },
    { kind: "error", problem: { line: 3, column: 9 } },
  ]);
});

it("inspects code without requesting input or running it", () => {
  const data = inspect('class shuru\nlikho poochho "Name";\nchhutti');
  expect(data.tokens[2]).toMatchObject({ raw: "poochho", line: 2, column: 7 });
  expect(data.tree?.body).toMatchObject([{ kind: "Print", values: [{ kind: "Input" }] }]);
});

it("retains tokens for parser errors and reports lexical errors", () => {
  const data = inspect("class shuru\nlikho 1\nchhutti");
  expect(data.problem).toMatchObject({ line: 2, column: 8 });
  expect(data.tokens.length).toBeGreaterThan(0);
  expect(data.tree).toBeUndefined();
  expect(inspect("class shuru\n@").problem).toMatchObject({ line: 2, column: 1 });
});
