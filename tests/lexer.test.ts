import { expect, it } from "vitest";
import { LexerError, tokenize } from "../src/lang/lexer";

it("reads the sample program in order", () => {
  const source = [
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
    "chhutti",
  ].join("\n");
  expect(tokenize(source).map(t => t.value)).toEqual([
    "class shuru", "maan lo", "i", "=", 0, ";",
    "ratta jab tak", "(", "i", "<", 10, ")", "{",
    "i", "+=", 1, ";", "agar", "(", "i", "==", 3, ")", "{",
    "agla sawaal", ";", "}", "nahi toh agar", "(", "i", "==", 6, ")", "{",
    "chup", ";", "}", "warna", "{", "likho", "roll number ", ",", "i", ";",
    "}", "}", "likho", "shabash!", ";", "chhutti", "",
  ]);
});

it("preserves the source spelling of multi-word keywords", () => {
  expect(tokenize("  nahi \ttoh  agar")[0]).toEqual({
    kind: "keyword", raw: "nahi \ttoh  agar", value: "nahi toh agar", line: 1, column: 3,
  });
});

it("recognises reserved words only at whole name boundaries", () => {
  const words = "chhutti likho poochho agar warna chup sahi galat absent";
  for (const word of words.split(" ")) {
    expect(tokenize(word)[0].kind).toBe("keyword");
  }
  for (const name of "_ A2_b maan2 className likho_ shuru lo toh jab tak sawaal yaad".split(" ")) {
    expect(tokenize(name)[0].kind).toBe("name");
  }
});

it("reads every operator and picks the longest match", () => {
  const ops = "= += -= *= /= == != < > <= >= + - * / % ya aur ulta".split(" ");
  for (const op of ops) {
    expect(tokenize(op)).toMatchObject([
      { kind: "operator", value: op }, { kind: "eof", column: op.length + 1 },
    ]);
  }
  expect(tokenize("x+=-0.5").map(t => t.value)).toEqual(["x", "+=", "-", 0.5, ""]);
});

it("reads punctuation", () => {
  expect(tokenize("(){};,").slice(0, -1)).toEqual(
    Array.from("(){};,", raw => expect.objectContaining({ kind: "punctuation", raw })),
  );
});

it("decodes escapes and leaves comment markers inside text alone", () => {
  expect(tokenize('"" "a//b\\n\\"c\\"" // ignored')).toMatchObject([
    { kind: "string", value: "" }, { kind: "string", value: 'a//b\n"c"' }, { kind: "eof" },
  ]);
});

it.each(["\r\n", "\n", "\r"])("tracks lines and columns across %j", newline => {
  expect(tokenize(["// comment", "", "\tlikho 12.50; // x"].join(newline))).toMatchObject([
    { line: 3, column: 2 }, { kind: "number", line: 3, column: 8, value: 12.5 },
    { column: 13 }, { kind: "eof", line: 3, column: 19 },
  ]);
});

it.each([
  ["class", 1], ["maan local", 1], ["nahi toh agar2", 1], ["ratta\njab tak", 1],
  ["agla //comment\nsawaal", 1], ["9naam", 1], ["é", 1], [".5", 1], ["5.", 2],
  ["1.2.3", 4], ["!", 1], ['"oops', 1], ['"a\nb"', 1], ['"a\\t"', 3],
] as const)("reports the location and both messages for %j", (source, column) => {
  let error: unknown;
  try {
    tokenize("// comment\r\n" + source);
  } catch (caught) {
    error = caught;
  }
  expect(error).toBeInstanceOf(LexerError);
  expect(error).toMatchObject({
    line: 2, column, hinglish: expect.stringMatching(/\S/), english: expect.stringMatching(/\S/),
  });
});
