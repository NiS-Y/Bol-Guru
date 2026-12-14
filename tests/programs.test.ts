import { expect, it } from "vitest";
import { session, type Response } from "../src/worker/session";
import { examples, guide, hello, sample } from "../src/ui/programs";

function check(title: string, code: string, output: string[], reply?: string) {
  it("runs " + title, () => {
    const events: Response[] = [];
    const receive = session(event => events.push(event));
    receive({ kind: "run", code });
    if (reply !== undefined) {
      expect(events.pop()?.kind).toBe("input");
      receive({ kind: "reply", text: reply });
    }
    expect(events).toEqual([...output.map(text => ({ kind: "output", text })), { kind: "done" }]);
  });
}

check("header", hello, ["Namaste, Duniya!"]);
check("playground", sample, ["roll number 1", "roll number 2", "roll number 4", "roll number 5", "shabash!"]);

const expected: Record<string, string[]> = {
  "Start & end": ["Namaste!"],
  Variables: ["80"],
  Print: ["Room 12 is open."],
  Input: ["Hello, Asha"],
  Operators: ["22", "sahi"],
  Conditions: ["B"],
  Loops: ["1", "2", "3"],
  "Personal greeting": ["Welcome, Asha!"],
  "Split a bill": ["Each pays 150"],
  "Even or odd": ["Odd"],
  Countdown: ["5", "4", "3", "2", "1", "Go!"],
  "Multiplication table": Array.from({ length: 10 }, (_, i) => "7 x " + (i + 1) + " = " + 7 * (i + 1)),
  "Sum of numbers": ["55"],
};
for (const { title, code } of [...guide, ...examples]) {
  const reply = title === "Even or odd" ? "7" : code.includes("poochho") ? "Asha" : undefined;
  check(title, code, expected[title], reply);
}
