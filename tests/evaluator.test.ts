import { expect, it } from "vitest";
import { evaluate, parse, RuntimeError } from "../src/lang";

function program(code: string) {
  return parse("class shuru\n" + code + "\nchhutti");
}

function run(code: string, replies: string[] = [], output: string[] = []) {
  const execution = evaluate(program(code));
  let result = execution.next();
  while (!result.done) {
    const event = result.value;
    if (event.kind === "output") output.push(event.text);
    result = event.kind === "input" ? execution.next(replies.shift()) : execution.next();
  }
  return output;
}

it("runs the sample from SPEC.md", () => {
  expect(run([
    "maan lo i = 0;",
    "ratta jab tak (i < 10) {",
    "  i += 1;",
    "  agar (i == 3) { agla sawaal; }",
    "  nahi toh agar (i == 6) { chup; }",
    '  warna { likho "roll number ", i; }',
    "}",
    'likho "shabash!";',
  ].join("\n"))).toEqual([
    "roll number 1", "roll number 2", "roll number 4", "roll number 5", "shabash!",
  ]);
});

it("uses arithmetic precedence, grouping, negation, remainder and every assignment", () => {
  expect(run("maan lo x = -2; x = (x + 5) * 4; x += 3; x -= 1; x *= 3; x /= 2; likho x; likho x % 4 + 6 / 2;"))
    .toEqual(["21", "4"]);
});

it("checks ordering and strict equality without conversions", () => {
  expect(run('likho 1 < 2, 1 <= 1, 2 > 1, 3 >= 3; likho 1 == "1", 0 != galat, absent == absent, sahi == 1;'))
    .toEqual(["sahisahisahisahi", "galatsahisahigalat"]);
});

it("short-circuits errors and prompts and evaluates required operands", () => {
  expect(run('likho galat aur unknown, sahi ya (1 / 0), sahi ya poochho "?"; likho sahi aur galat, galat ya ulta galat;'))
    .toEqual(["galatsahisahi", "galatsahi"]);
});

it("prints and joins values consistently without rounding arithmetic", () => {
  expect(run([
    'likho sahi, galat, absent;',
    'maan lo text = ""; text += sahi; likho text + galat + absent, absent + "!";',
    'likho 0.1 + 0.2, " ", 1 / 3, " ", 2 / 3;',
    'likho "x" + (0.1 + 0.2), " ", (1 / 3) * 3, " ", -0.00000000001;',
    'likho 100, " ", 1000000000000000000000000000000;',
  ].join("\n"))).toEqual(["sahigalatabsent", "sahigalatabsentabsent!", "0.3 0.3333333333 0.6666666667", "x0.3 1 0", "100 1e+30"]);
});

it("steps before statements with a stable snapshot of visible names", () => {
  const events = [...evaluate(program("maan lo x = 1;\nagar (sahi) {\nmaan lo x = 2;\nx += 1;\n}\nlikho x;"))];
  expect(events).toMatchObject([
    { kind: "step", line: 2, variables: {} },
    { kind: "step", line: 3, variables: { x: 1 } },
    { kind: "step", line: 4, variables: { x: 1 } },
    { kind: "step", line: 5, variables: { x: 2 } },
    { kind: "step", line: 7, variables: { x: 1 } },
    { kind: "output", text: "1" },
  ]);
});

it("starts a fresh scope each round, updates outer names and hides inner declarations", () => {
  expect(run("maan lo i = 0; ratta jab tak (i < 3) { maan lo n = i; i += 1; agar (sahi) { maan lo n = 9; likho n; } likho n; } likho i;"))
    .toEqual(["9", "0", "9", "1", "9", "2", "3"]);
  expect(() => run("agar (galat) {} warna { maan lo x = 2; } likho x;")).toThrow(RuntimeError);
});

it("breaks only the innermost loop and skips unselected branches", () => {
  expect(run("maan lo i = 0; ratta jab tak (i < 2) { i += 1; ratta jab tak (sahi) { chup; } agar (sahi) { likho i; } nahi toh agar (missing) {} }"))
    .toEqual(["1", "2"]);
});

it("requests input in order and recognises signed decimal replies, leaving other text intact", () => {
  const execution = evaluate(program('likho poochho "Naam? ", poochho "Age? " + 1;'));
  expect(execution.next().value).toMatchObject({ kind: "step" });
  expect(execution.next().value).toEqual({ kind: "input", prompt: "Naam? " });
  expect(execution.next("Ria ").value).toEqual({ kind: "input", prompt: "Age? " });
  expect(execution.next("12").value).toEqual({ kind: "output", text: "Ria 13" });
  expect(execution.next().done).toBe(true);
  expect(run('likho poochho "a" * 2, poochho "b", poochho "c" + 1;', [" -2.25 ", "  ok ", ""]))
    .toEqual(["-4.5  ok 1"]);
});

it("suggests the closest visible name and preserves earlier output", () => {
  const output: string[] = [];
  expect(() => run('maan lo mark = 2; maan lo marks = 3; likho marks;\n  markss += 1;', [], output))
    .toThrow(expect.objectContaining({
      line: 3, column: 3, hinglish: "Yeh 'markss' kaun hai? Pehle maan lo.",
      english: expect.stringContaining("Did you mean 'marks'?"),
    }));
  expect(output).toEqual(["3"]);
});

it.each(["likho 1 / 0;", "likho 1 % 0;", "maan lo x = 2; x /= 0;"])("rejects zero in %s", code => {
  expect(() => run(code)).toThrow(expect.objectContaining({
    hinglish: "Zero se divide? Murga bano!", english: expect.stringMatching(/zero/),
  }));
});

it.each([
  "x = 1;", "x += 1;", "likho x;", "maan lo a = 1; maan lo a = 2;",
  "agar (1) {}", "ratta jab tak (absent) {}", "likho ulta 1;", "likho sahi aur 1;",
  "likho galat ya absent;", "likho 0 aur sahi;", "likho 1 ya galat;",
  "likho sahi + 1;", "likho -galat;", 'likho "5" - 1;', 'likho 1 < "2";',
  "likho absent >= 1;", "likho galat * 3;", "likho 1 / galat;", "likho 1 % absent;",
])("reports a located bilingual runtime error for %s", code => {
  expect(() => run(code)).toThrow(expect.objectContaining({
    name: "RuntimeError", line: 2, column: expect.any(Number),
    hinglish: expect.stringMatching(/\S/), english: expect.stringMatching(/\S/),
  }));
});

it("rejects overflow in literals, input and arithmetic, including compound assignments", () => {
  const huge = "9".repeat(200);
  for (const code of [
    "likho " + huge + huge + ";", "likho " + huge + " * " + huge + ";",
    "maan lo a = " + huge + "; a *= a;", 'likho poochho "?";',
  ]) {
    expect(() => run(code, [huge + huge])).toThrow(/finite numeric range/);
  }
});

it("allows 1,000 output lines and stops before the next, including embedded newlines", () => {
  const lines = 'likho "' + "x\\n".repeat(999) + 'x";';
  expect(run(lines)).toHaveLength(1000);
  const output: string[] = [];
  expect(() => run(lines + " likho 1;", [], output)).toThrow(/1,000 output lines/);
  expect(output).toHaveLength(1000);
});

it("counts even empty loop rounds and stops after exactly one million steps", () => {
  const execution = evaluate(program("ratta jab tak (sahi) {}"), () => 0);
  let count = 0;
  expect(() => {
    for (const event of execution) if (event.kind === "step") count++;
  }).toThrow(expect.objectContaining({
    hinglish: "Kab tak ratta maaroge? Loop ruk hi nahi raha.",
    english: expect.stringContaining("million"),
  }));
  expect(count).toBe(1_000_000);
});

it("excludes input waits but keeps the time spent before each prompt", () => {
  let time = 0;
  const execution = evaluate(program('likho poochho "A", poochho "B"; likho 2;'), () => time);
  execution.next();
  time = 4999;
  expect(execution.next().value).toMatchObject({ kind: "input" });
  time += 60_000;
  expect(execution.next("A").value).toMatchObject({ kind: "input" });
  time += 30_000;
  expect(execution.next("B").value).toEqual({ kind: "output", text: "AB" });
  time++;
  expect(() => execution.next()).toThrow(/five-second/);
});
