import type { Token } from "./lexer";

// Each node keeps its source token for error messages and line highlighting.
export interface Program {
  kind: "Program";
  token: Token;
  body: Statement[];
}

export interface Branch {
  token: Token;
  condition: Expression;
  body: Statement[];
}

export type Statement =
  | { kind: "Declare"; token: Token; name: Token; value: Expression }
  | { kind: "Assign"; token: Token; operator: Token; value: Expression }
  | { kind: "Print"; token: Token; values: Expression[] }
  | { kind: "If"; token: Token; branches: Branch[]; otherwise?: Statement[] }
  | { kind: "Loop"; token: Token; condition: Expression; body: Statement[] }
  | { kind: "Break" | "Continue"; token: Token };

export type Expression =
  | { kind: "Literal"; token: Token; value: number | string | boolean | null }
  | { kind: "Name"; token: Token }
  | { kind: "Input"; token: Token; prompt: string }
  | { kind: "Group"; token: Token; expression: Expression }
  | { kind: "Unary"; token: Token; operand: Expression }
  | { kind: "Binary"; token: Token; left: Expression; right: Expression };
