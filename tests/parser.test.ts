import { expect, it } from "vitest";
import { parse, ParserError } from "../src/lang";

function body(code: string) {
  return parse("class shuru\n" + code + "\nchhutti").body;
}

it("parses the spec example, including loop control inside branches", () => {
  const program = parse([
    "// before",
    "class shuru",
    "  maan lo i = 0;",
    "  ratta jab tak (i < 10) {",
    "    i += 1;",
    "    agar (i == 3) {",
    "      agla sawaal;",
    "    } nahi toh agar (i == 6) {",
    "      chup;",
    "    } warna {",
    '      likho "roll number ", i;',
    "    }",
    "  }",
    '  likho "shabash!";',
    "chhutti // after",
  ].join("\n"));
  expect(program).toMatchObject({
    kind: "Program",
    body: [
      { kind: "Declare", name: { raw: "i" }, value: { value: 0 } },
      { kind: "Loop", condition: { token: { raw: "<" } }, body: [
        { kind: "Assign", operator: { raw: "+=" } },
        { kind: "If", branches: [
          { body: [{ kind: "Continue" }] },
          { body: [{ kind: "Break" }] },
        ], otherwise: [{ kind: "Print", values: [{ value: "roll number " }, { kind: "Name" }] }] },
      ] },
      { kind: "Print", values: [{ value: "shabash!" }] },
    ],
  });
});

it("parses a quoted prompt as one expression, leaving commas for likho", () => {
  expect(body('maan lo x = poochho "Naam? "; likho poochho "Age?" + 1, x;')).toMatchObject([
    { kind: "Declare", value: { kind: "Input", prompt: "Naam? " } },
    { kind: "Print", values: [
      { kind: "Binary", left: { kind: "Input", prompt: "Age?" }, right: { value: 1 } },
      { kind: "Name", token: { raw: "x" } },
    ] },
  ]);
});

it("keeps strings distinct from keywords, operators and punctuation", () => {
  expect(body('likho "}", "chhutti", "-", "sahi", ";", "", sahi, galat, absent, 0.5;'))
    .toMatchObject([{ values: ["}", "chhutti", "-", "sahi", ";", "", true, false, null, 0.5]
      .map(value => ({ kind: "Literal", value })) }]);
});

it("respects precedence and left associativity", () => {
  expect(body("likho a ya b aur ulta c == -2 + 3 * 4, 9 - 4 - 1;")).toMatchObject([{
    values: [
      { token: { raw: "ya" }, right: {
        token: { raw: "aur" }, right: {
          token: { raw: "==" }, left: { kind: "Unary", token: { raw: "ulta" } },
          right: { token: { raw: "+" }, left: { kind: "Unary", operand: { value: 2 } },
            right: { token: { raw: "*" }, left: { value: 3 }, right: { value: 4 } } },
        },
      } },
      { token: { raw: "-" }, left: { token: { raw: "-" }, right: { value: 4 } }, right: { value: 1 } },
    ],
  }]);
});

it("allows empty blocks and repeated conditional branches", () => {
  expect(body("agar (sahi) {} nahi toh agar (a) {} nahi toh agar (b) {} warna {} ratta jab tak (galat) {}"))
    .toMatchObject([{ branches: [{ body: [] }, { body: [] }, { body: [] }], otherwise: [] }, { body: [] }]);
});

it.each(["=", "+=", "-=", "*=", "/="])("accepts assignment %s", op => {
  expect(body("x " + op + " 6;")).toMatchObject([{ kind: "Assign", operator: { raw: op } }]);
});

it.each([
  "likho (1 < 2) == sahi;", "likho a == (b != c);", "likho 1 < x aur x <= 3 ya x >= 9;",
  "likho (10 - 4) / 2 % 3 > 0;", "ratta jab tak (sahi) { ratta jab tak (sahi) {} chup; }",
])("accepts %s", code => {
  expect(body(code)).toHaveLength(1);
});

it.each([
  "maan lo x;", "maan lo x = ;", "maan lo x += 2;", "maan lo sahi = 1;",
  "likho;", "likho , 1;", "likho 1,;", "likho 1 2;", "likho 1 + ;",
  "likho poochho;", "likho poochho x;", "likho poochho 5;", 'likho poochho ("A");',
  'maan lo x = poochho "A" "B";', 'maan lo x = poochho "A", "B";',
  "agar (sahi) likho 1;", "agar (sahi) {} warna likho 2;", "agar (sahi) {} nahi toh agar (b) chup;",
  "ratta jab tak (sahi) chup;", "agar sahi {}", "agar () {}", "agar (x) {",
  "agar (x) {};", "agar (x) {} warna {};", "ratta jab tak (x) {};",
  "warna {}", "nahi toh agar (x) {}", "chup;", "agla sawaal;", "ratta jab tak (x) {} chup;",
  "likho 1 < 2 < 3;", "likho a == b == c;", "likho a < b == c;", "likho a != b >= c;",
  "likho a <= b + 1 > c;", "likho (a < b < c);", "x == 4;", "x = ;", "likho (1 + 2;",
])("rejects %s", code => {
  expect(() => body(code)).toThrow(ParserError);
});

it.each(["", "likho 1; class shuru chhutti", "class shuru", "class shuru chhutti likho 1;"])
  ("requires one complete program for %j", source => {
    expect(() => parse(source)).toThrow(ParserError);
  });

it("reports the second comparison at its own column", () => {
  expect(() => body("likho a < b == c;")).toThrow(expect.objectContaining({
    line: 2, column: 13, hinglish: expect.stringMatching(/\S/), english: expect.stringMatching(/\S/),
  }));
});

it("points to the unfinished line even when comments intervene", () => {
  expect(() => body('likho "hi" // comment\n\nlikho 2;')).toThrow(expect.objectContaining({
    line: 2, column: 11, hinglish: "Dhyan kahan hai? Line 2 mein ';' bhool gaye.",
    english: expect.stringMatching(/semicolon/),
  }));
});
