import { tokenize, type Token } from "./lexer";
import type { Program, Statement, Branch, Expression } from "./ast";

export class ParserError extends Error {
  constructor(
    public line: number,
    public column: number,
    public hinglish: string,
    public english: string,
  ) {
    super("Line " + line + ", column " + column + " — " + hinglish + " " + english);
    this.name = "ParserError";
  }
}

const assignments = ["=", "+=", "-=", "*=", "/="];
const comparisons = ["==", "!=", "<", ">", "<=", ">="];
// Only one comparison is allowed per group, so equality and ordering can
// share a level. A parenthesised expression starts again at the lowest level.
const levels = [["ya"], ["aur"], comparisons, ["+", "-"], ["*", "/", "%"]];

export function parse(source: string): Program {
  const tokens = tokenize(source);
  let index = 0;
  let loopDepth = 0;

  function current(): Token {
    return tokens[index];
  }

  function take(): Token {
    return tokens[index++];
  }

  // Quoted strings such as "}" must never act as syntax.
  function at(text: string): boolean {
    return current().kind !== "string" && current().value === text;
  }

  function match(text: string): boolean {
    if (!at(text)) return false;
    take();
    return true;
  }

  function fail(hinglish: string, english: string): never {
    throw new ParserError(current().line, current().column, hinglish, english);
  }

  function expect(text: string): Token {
    if (!at(text)) fail("Yahan '" + text + "' likho.", "Expected '" + text + "' here.");
    return take();
  }

  function finishStatement() {
    if (match(";")) return;
    const last = tokens[index - 1];
    throw new ParserError(last.line, last.column + last.raw.length,
      "Dhyan kahan hai? Line " + last.line + " mein ';' bhool gaye.",
      "Add a semicolon at the end of the statement.");
  }

  function expression(level = 0): Expression {
    if (level === levels.length) return unary();
    const operators = levels[level];
    let left = expression(level + 1);
    let usedComparison = false;
    while (current().kind === "operator" && operators.includes(current().raw)) {
      if (usedComparison) {
        fail("Ek baar mein ek comparison karo.",
          "Use parentheses or join separate comparisons with 'aur' or 'ya'.");
      }
      const token = take();
      const right = expression(level + 1);
      left = { kind: "Binary", token, left, right };
      usedComparison = operators === comparisons;
    }
    return left;
  }

  function unary(): Expression {
    const token = current();
    if (match("-") || match("ulta")) {
      return { kind: "Unary", token, operand: unary() };
    }
    if (match("(")) {
      const inner = expression();
      expect(")");
      return { kind: "Group", token, expression: inner };
    }
    if (match("poochho")) {
      if (current().kind !== "string") {
        fail("Sawaal quotes mein likho.", "Expected one quoted prompt after 'poochho'.");
      }
      return { kind: "Input", token, prompt: String(take().value) };
    }
    if (token.kind === "name") return { kind: "Name", token: take() };
    if (token.kind === "number" || token.kind === "string") {
      return { kind: "Literal", token: take(), value: token.value };
    }
    if (match("sahi")) return { kind: "Literal", token, value: true };
    if (match("galat")) return { kind: "Literal", token, value: false };
    if (match("absent")) return { kind: "Literal", token, value: null };
    fail("Yahan koi value likho.", "Expected a value or expression here.");
  }

  function condition(): Expression {
    expect("(");
    const test = expression();
    expect(")");
    return test;
  }

  function block(): Statement[] {
    expect("{");
    const body = statementsUntil("}");
    if (at(";")) fail("Block ke baad ';' hatao.", "Remove the semicolon after '}'.");
    return body;
  }

  function statement(): Statement {
    const token = current();
    if (match("agar")) {
      const branches: Branch[] = [{ token, condition: condition(), body: block() }];
      while (at("nahi toh agar")) {
        branches.push({ token: take(), condition: condition(), body: block() });
      }
      const otherwise = match("warna") ? block() : undefined;
      return { kind: "If", token, branches, otherwise };
    }
    if (match("ratta jab tak")) {
      const test = condition();
      loopDepth++;
      const body = block();
      loopDepth--;
      return { kind: "Loop", token, condition: test, body };
    }

    let result: Statement;
    if (match("maan lo")) {
      if (current().kind !== "name") {
        fail("Variable ka naam likho.", "Expected a variable name after 'maan lo'.");
      }
      const name = take();
      expect("=");
      result = { kind: "Declare", token, name, value: expression() };
    } else if (token.kind === "name") {
      take();
      if (!assignments.some(at)) {
        fail("Value kaise badloge?", "Expected an assignment operator after the name.");
      }
      result = { kind: "Assign", token, operator: take(), value: expression() };
    } else if (match("likho")) {
      const values = [expression()];
      while (match(",")) values.push(expression());
      result = { kind: "Print", token, values };
    } else if (at("chup") || at("agla sawaal")) {
      if (loopDepth === 0) {
        fail("Yeh sirf loop mein chalega.", "Use '" + token.value + "' only inside a loop.");
      }
      take();
      result = { kind: token.value === "chup" ? "Break" : "Continue", token };
    } else {
      fail("Yahan statement likho.", "Expected a statement here.");
    }
    finishStatement();
    return result;
  }

  function statementsUntil(end: string): Statement[] {
    const body: Statement[] = [];
    while (!at(end) && !at("chhutti") && current().kind !== "eof") {
      body.push(statement());
    }
    expect(end);
    return body;
  }

  const token = expect("class shuru");
  const body = statementsUntil("chhutti");
  if (current().kind !== "eof") {
    fail("Chhutti ho gayi!", "Only whitespace and comments may follow 'chhutti'.");
  }
  return { kind: "Program", token, body };
}
