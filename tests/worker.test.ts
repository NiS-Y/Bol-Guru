import { expect, it } from "vitest";
import { session, type Response } from "../src/worker/session";

function start(body: string) {
  const messages: Response[] = [];
  const receive = session(message => messages.push(message));
  receive({ kind: "run", code: "class shuru\n" + body + "\nchhutti" });
  return { messages, receive };
}

it("pauses for each answer without sending internal steps", () => {
  const { messages, receive } = start('likho poochho "A", poochho "B";');
  expect(messages).toEqual([{ kind: "input", prompt: "A" }]);
  receive({ kind: "reply", text: "a" });
  expect(messages[1]).toEqual({ kind: "input", prompt: "B" });
  receive({ kind: "reply", text: "b" });
  expect(messages.slice(2)).toEqual([{ kind: "output", text: "ab" }, { kind: "done" }]);
});

it("sends earlier output and a located error without a success message", () => {
  expect(start('likho "<b>hello</b>"; likho 1/0;').messages).toMatchObject([
    { kind: "output", text: "<b>hello</b>" },
    { kind: "error", problem: { line: 2, hinglish: "Zero se divide? Murga bano!" } },
  ]);
});

it.each(["likho @;", "likho 4"])("reports invalid code %s", code => {
  expect(start(code).messages).toMatchObject([{ kind: "error", problem: { line: 2 } }]);
});
