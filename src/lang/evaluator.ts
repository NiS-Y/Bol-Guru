import type { Program, Statement, Expression } from "./ast";
import type { Token } from "./lexer";
import { binary, boolean, display, finite, numeric, RuntimeError, Scope, type Value } from "./runtime";

export type RunEvent =
  | { kind: "step"; line: number; column: number; variables: Record<string, Value> }
  | { kind: "input"; prompt: string }
  | { kind: "output"; text: string };

type Flow = "Break" | "Continue" | undefined;
type Execution<T> = Generator<RunEvent, T, string | undefined>;

// Pass the result of parse() here. Resume an input event with next(reply).
export function* evaluate(program: Program, now = Date.now): Execution<void> {
  let steps = 0;
  let lines = 0;
  let deadline = now() + 5000;

  function checkTime(token: Token) {
    if (now() >= deadline) {
      throw new RuntimeError(token, "Kab tak ratta maaroge? Loop ruk hi nahi raha.",
        "The program reached the five-second running time limit.");
    }
  }

  function* step(token: Token, scope: Scope): Execution<void> {
    checkTime(token);
    if (++steps > 1_000_000) {
      throw new RuntimeError(token, "Kab tak ratta maaroge? Loop ruk hi nahi raha.",
        "The program exceeded one million execution steps.");
    }
    yield { kind: "step", line: token.line, column: token.column, variables: scope.snapshot() };
    checkTime(token);
  }

  function* expression(node: Expression, scope: Scope): Execution<Value> {
    const token = node.token;
    switch (node.kind) {
      case "Literal":
        return typeof node.value === "number" ? finite(node.value, token) : node.value;
      case "Name":
        return scope.read(token);
      case "Group":
        return yield* expression(node.expression, scope);
      case "Input": {
        checkTime(token);
        const paused = now();
        const reply = yield { kind: "input", prompt: node.prompt };
        deadline += now() - paused;
        if (typeof reply !== "string") {
          throw new RuntimeError(token, "Jawaab toh do!", "Resume input with a text reply.");
        }
        return /^[+-]?\d+(\.\d+)?$/.test(reply.trim()) ? finite(Number(reply), token) : reply;
      }
      case "Unary": {
        const value = yield* expression(node.operand, scope);
        return token.raw === "-" ? -numeric(value, token) : !boolean(value, token);
      }
      case "Binary": {
        const left = yield* expression(node.left, scope);
        // Skip the entire right side, including any prompts, when the result is known.
        if (token.raw === "aur" || token.raw === "ya") {
          const first = boolean(left, token);
          if (first === (token.raw === "ya")) return first;
          return boolean(yield* expression(node.right, scope), token);
        }
        return binary(token, left, yield* expression(node.right, scope));
      }
    }
  }

  function* block(body: Statement[], scope: Scope): Execution<Flow> {
    for (const statement of body) {
      const token = statement.token;
      // Loops and branches step whenever their condition is tested.
      if (statement.kind !== "Loop" && statement.kind !== "If") yield* step(token, scope);
      switch (statement.kind) {
        case "Declare":
          scope.checkDeclaration(statement.name);
          scope.set(statement.name, yield* expression(statement.value, scope));
          break;
        case "Assign": {
          const target = scope.owner(token);
          const op = statement.operator;
          const value = yield* expression(statement.value, scope);
          // Compound assignments use the same rules as ordinary arithmetic.
          target.set(token, op.raw === "=" ? value :
            binary({ ...op, raw: op.raw[0] }, target.read(token), value));
          break;
        }
        case "Print": {
          let text = "";
          for (const value of statement.values) text += display(yield* expression(value, scope));
          checkTime(token);
          for (const line of text.split(/\r\n?|\n/)) {
            if (++lines > 1000) {
              throw new RuntimeError(token, "Bas karo, board bhar gaya!",
                "The program exceeded 1,000 output lines.");
            }
            yield { kind: "output", text: line };
          }
          break;
        }
        case "If": {
          let selected = statement.otherwise;
          for (const branch of statement.branches) {
            yield* step(branch.token, scope);
            if (boolean(yield* expression(branch.condition, scope), branch.condition.token)) {
              selected = branch.body;
              break;
            }
          }
          if (selected) {
            const flow = yield* block(selected, new Scope(scope));
            if (flow) return flow;
          }
          break;
        }
        case "Loop":
          while (true) {
            yield* step(token, scope);
            if (!boolean(yield* expression(statement.condition, scope), statement.condition.token)) break;
            const flow = yield* block(statement.body, new Scope(scope));
            if (flow === "Break") break;
            // Continue and a normal end both return to the condition in the outer scope.
          }
          break;
        case "Break":
        case "Continue":
          return statement.kind;
      }
    }
    return undefined;
  }

  yield* block(program.body, new Scope());
}
