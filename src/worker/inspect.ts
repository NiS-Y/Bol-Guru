import { parse, tokenize, LexerError, ParserError, type Program, type Token } from "../lang";
import type { Problem } from "./session";

export type Inspection = { tokens: Token[]; tree?: Program; problem?: Problem };

export function inspect(code: string): Inspection {
  let tokens: Token[] = [];
  try {
    tokens = tokenize(code);
    return { tokens, tree: parse(code) };
  } catch (error) {
    if (!(error instanceof LexerError || error instanceof ParserError)) throw error;
    const { line, column, hinglish, english } = error;
    return { tokens, problem: { line, column, hinglish, english } };
  }
}
