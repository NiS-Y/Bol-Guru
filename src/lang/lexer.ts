export type TokenKind =
  | "keyword" | "name" | "number" | "string" | "operator" | "punctuation" | "eof";

export interface Token {
  kind: TokenKind;
  // Keep the original spelling for highlighting, including quotes and spacing.
  raw: string;
  value: string | number;
  line: number;
  column: number;
}

export class LexerError extends Error {
  constructor(
    public line: number,
    public column: number,
    public hinglish: string,
    public english: string,
  ) {
    super("Line " + line + ", column " + column + " — " + hinglish + " " + english);
    this.name = "LexerError";
  }
}

const phrases = new Map([
  ["class", "class shuru"],
  ["maan", "maan lo"],
  ["nahi", "nahi toh agar"],
  ["ratta", "ratta jab tak"],
  ["agla", "agla sawaal"],
]);

const keywords = new Set([
  "chhutti", "likho", "poochho", "agar", "warna", "chup", "sahi", "galat", "absent",
]);
const wordOperators = new Set(["ya", "aur", "ulta"]);
const operators = new Set([
  "=", "+=", "-=", "*=", "/=", "==", "!=", "<", ">", "<=", ">=", "+", "-", "*", "/", "%",
]);

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  let line = 1;
  let lineStart = 0;

  function column() {
    return index - lineStart + 1;
  }

  function readName() {
    const start = index;
    while (index < source.length && /[A-Za-z0-9_]/.test(source[index])) index++;
    return source.slice(start, index);
  }

  while (index < source.length) {
    const start = index;
    const startColumn = column();
    const char = source[index];

    function emit(kind: TokenKind, value?: string | number) {
      const raw = source.slice(start, index);
      tokens.push({ kind, raw, value: value ?? raw, line, column: startColumn });
    }

    if (char === "\n" || char === "\r") {
      index += source.startsWith("\r\n", index) ? 2 : 1;
      line++;
      lineStart = index;
    } else if (/\s/.test(char)) {
      index++;
    } else if (source.startsWith("//", index)) {
      while (index < source.length && !/[\r\n]/.test(source[index])) index++;
    } else if (/[A-Za-z_]/.test(char)) {
      const word = readName();
      const phrase = phrases.get(word);
      if (phrase) {
        // Match whole words so "maan local" cannot become "maan lo" and "cal".
        for (const expected of phrase.split(" ").slice(1)) {
          while (source[index] === " " || source[index] === "\t") index++;
          if (readName() !== expected) {
            throw new LexerError(line, startColumn,
              "Poora keyword likho, '" + phrase + "'.",
              "The reserved word '" + word + "' must start '" + phrase + "'.");
          }
        }
        emit("keyword", phrase);
      } else if (wordOperators.has(word)) {
        emit("operator");
      } else {
        emit(keywords.has(word) ? "keyword" : "name");
      }
    } else if (/[0-9]/.test(char)) {
      while (/[0-9]/.test(source[index])) index++;
      if (source[index] === ".") {
        index++;
        if (!/[0-9]/.test(source[index])) {
          throw new LexerError(line, column() - 1, "Point ke baad digit likho.",
            "A decimal point needs digits on both sides.");
        }
        while (/[0-9]/.test(source[index])) index++;
      }
      if (index < source.length && /[A-Za-z_]/.test(source[index])) {
        throw new LexerError(line, startColumn, "Naam digit se shuru nahi hota.",
          "A name cannot start with a digit. Separate numbers from names.");
      }
      emit("number", Number(source.slice(start, index)));
    } else if (char === '"') {
      index++;
      let value = "";
      while (index < source.length && source[index] !== '"' && !/[\r\n]/.test(source[index])) {
        if (source[index] === "\\") {
          const next = source[index + 1];
          if (next !== "n" && next !== '"') {
            throw new LexerError(line, column(), "Yeh escape kya hai?",
              'Only \\n and \\" are allowed in strings.');
          }
          value += next === "n" ? "\n" : '"';
          index += 2;
        } else {
          value += source[index++];
        }
      }
      if (source[index] !== '"') {
        throw new LexerError(line, startColumn, "Quotes band karna bhool gaye?",
          "Close the string with a double quote before the end of the line.");
      }
      index++;
      emit("string", value);
    } else if ("(){};,".includes(char)) {
      index++;
      emit("punctuation");
    } else if (index + 1 < source.length && operators.has(source.slice(index, index + 2))) {
      index += 2;
      emit("operator");
    } else if (operators.has(char)) {
      index++;
      emit("operator");
    } else {
      throw new LexerError(line, column(), "Yeh '" + char + "' kya hai?",
        "Unexpected character '" + char + "'.");
    }
  }

  tokens.push({ kind: "eof", raw: "", value: "", line, column: column() });
  return tokens;
}
