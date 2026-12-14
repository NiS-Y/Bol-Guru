# Bol Guru

Bol Guru is a Hinglish, school-themed toy language for beginners, with a web playground.

## Stack
- TypeScript (strict), React, Vite, CodeMirror 6, Web Worker, Vitest
- No backend, database, login or analytics. Deployed as a static site on Netlify.

## Layout
- `src/lang/`: lexer, parser, evaluator, errors. No React or browser APIs here.
- `src/worker/`: runs programs off the main thread.
- `src/ui/`: React components and styles.
- `tests/`: Vitest tests.
