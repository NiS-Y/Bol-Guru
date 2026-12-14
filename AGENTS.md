# Bol Guru: rules for the coding agent

Bol Guru is a Hinglish, school-themed toy language for beginners, with a web playground.
`SPEC.md` is the source of truth. Do not invent, rename or add syntax. If the spec is unclear or contradicts itself, ask.

## Stack
- TypeScript (strict), React, Vite, CodeMirror 6, Web Worker, Vitest
- No backend, database, login or analytics. Deployed as a static site on Netlify.

## Layout
- `src/lang/`: lexer, parser, evaluator, errors. No React or browser APIs here.
- `src/worker/`: runs programs off the main thread.
- `src/ui/`: React components and styles.
- `tests/`: Vitest tests.

## Working rules
- Build one stage from SPEC.md at a time, then stop and report.
- Write tests with each language feature. `npm test` and `npm run build` must pass before a stage is done.
- Never use `eval`, `new Function` or `dangerouslySetInnerHTML`.
- The owner knows HTML, CSS, JavaScript and Python, and is new to TypeScript and React. Keep code simple, avoid advanced types, comment the non-obvious parts, and explain each stage in plain English.
