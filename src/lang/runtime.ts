import type { Token } from "./lexer";

export type Value = number | string | boolean | null;

export class RuntimeError extends Error {
  line: number;
  column: number;

  constructor(token: Token, public hinglish: string, public english: string) {
    super("Line " + token.line + ", column " + token.column + " — " + hinglish + " " + english);
    this.name = "RuntimeError";
    this.line = token.line;
    this.column = token.column;
  }
}

export function display(value: Value): string {
  if (value === null) return "absent";
  if (typeof value === "boolean") return value ? "sahi" : "galat";
  if (typeof value === "string") return value;
  // Round only for display. Remove trailing zeros and avoid printing negative zero.
  const rounded = value.toFixed(10);
  if (rounded.includes("e")) return rounded;
  if (Number(rounded) === 0) return "0";
  return rounded.replace(/\.?0+$/, "");
}

export function finite(value: number, token: Token): number {
  if (!Number.isFinite(value)) {
    throw new RuntimeError(token, "Itna bada number sambhal nahi paaya!",
      "This number is outside the finite numeric range.");
  }
  return value;
}

export function numeric(value: Value, token: Token): number {
  if (typeof value !== "number") {
    throw new RuntimeError(token, "Yahan number chahiye!", "This operation requires numbers.");
  }
  return value;
}

export function boolean(value: Value, token: Token): boolean {
  if (typeof value !== "boolean") {
    throw new RuntimeError(token, "Sahi ya galat batao!", "Expected a boolean (sahi or galat).");
  }
  return value;
}

export function binary(token: Token, left: Value, right: Value): Value {
  const op = token.raw;
  if (op === "==") return left === right;
  if (op === "!=") return left !== right;
  if (op === "+" && (typeof left === "string" || typeof right === "string")) {
    return display(left) + display(right);
  }
  const a = numeric(left, token);
  const b = numeric(right, token);
  if ((op === "/" || op === "%") && b === 0) {
    throw new RuntimeError(token, "Zero se divide? Murga bano!",
      "Cannot divide by zero or take a remainder with zero.");
  }
  switch (op) {
    case "+": return finite(a + b, token);
    case "-": return finite(a - b, token);
    case "*": return finite(a * b, token);
    case "/": return finite(a / b, token);
    case "%": return finite(a % b, token);
    case "<": return a < b;
    case ">": return a > b;
    case "<=": return a <= b;
    case ">=": return a >= b;
    default: throw new RuntimeError(token, "Yeh kaisa operator hai?", "Unknown binary operator.");
  }
}

// Count single-character edits using only the previous row of distances.
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1;
      next.push(Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + change));
    }
    row = next;
  }
  return row[b.length];
}

export class Scope {
  private names = new Map<string, Value>();
  constructor(private parent?: Scope) {}

  checkDeclaration(token: Token) {
    if (this.names.has(token.raw)) {
      throw new RuntimeError(token, "'" + token.raw + "' toh pehle hi maan liya!",
        "This name was already declared in this block.");
    }
  }

  set(token: Token, value: Value) {
    this.names.set(token.raw, value);
  }

  owner(token: Token): Scope {
    for (let scope: Scope | undefined = this; scope; scope = scope.parent) {
      if (scope.names.has(token.raw)) return scope;
    }
    const name = token.raw;
    let best = name.length >= 5 ? 2 : 1;
    let hint = "";
    for (const candidate of Object.keys(this.snapshot())) {
      if (Math.abs(candidate.length - name.length) > best) continue;
      const edits = distance(name, candidate);
      if (edits <= best) {
        hint = " Did you mean '" + candidate + "'?";
        best = edits - 1;
      }
    }
    throw new RuntimeError(token, "Yeh '" + name + "' kaun hai? Pehle maan lo.",
      "Declare '" + name + "' before using it." + hint);
  }

  read(token: Token): Value {
    return this.owner(token).names.get(token.raw)!;
  }

  snapshot(): Record<string, Value> {
    return { ...this.parent?.snapshot(), ...Object.fromEntries(this.names) };
  }
}
