# Bol Guru specification (version 1)

## 1. Language

```
class shuru
  maan lo i = 0;
  ratta jab tak (i < 10) {
    i += 1;
    agar (i == 3) {
      agla sawaal;
    } nahi toh agar (i == 6) {
      chup;
    } warna {
      likho "roll number ", i;
    }
  }
  likho "shabash!";
chhutti
```

Output: `roll number 1`, `2`, `4`, `5` (each as `roll number N` on its own line), then `shabash!`.

### Rules
- A program starts with `class shuru` and ends with `chhutti`. Only blank space and comments may appear outside.
- Comments start with `//`.
- Simple statements end with `;`. Blocks use `{ }`. Conditions use `( )`.
- `maan lo` must have a starting value.
- `likho` needs at least one value.
- `poochho` takes exactly one quoted text.
- Braces are always required. Empty blocks are allowed.
- No semicolon after a closing brace.
- Ungrouped comparison chains are errors, including `1 < 2 < 3`, `a == b == c` and `a < b == c`. Explicit grouping such as `(a < b) == sahi` is allowed.
- Decimals require digits on both sides of the point, as in `0.5`.
- Separate the words in a multi-word keyword with one or more spaces or tabs on the same line.
- Multi-word keywords are single tokens: `class shuru`, `maan lo`, `nahi toh agar`, `ratta jab tak`, `agla sawaal`. Their first words cannot be variable names, and neither can any one-word keyword.
- Names may contain ASCII letters, ASCII digits and `_`. They cannot start with a digit.

| Purpose | Syntax |
|---|---|
| Declare | `maan lo x = 5;` |
| Assign | `=` `+=` `-=` `*=` `/=` |
| Print | `likho a, b;` (joined with nothing between, one line) |
| Input (an expression) | `poochho "Naam? "` |
| Conditions | `agar` / `nahi toh agar` / `warna` |
| Loop | `ratta jab tak (cond) { }` |
| Break / continue | `chup;` / `agla sawaal;` (only inside a loop) |
| Literals | numbers (including decimals), `"text"` with `\n` and `\"`, `sahi`, `galat`, `absent` |

### Operators, lowest priority first
1. `ya`
2. `aur`
3. `==` `!=`
4. `<` `>` `<=` `>=`
5. `+` `-`
6. `*` `/` `%`
7. unary `-`, `ulta` (not)

Use `( )` to group. `aur` and `ya` short-circuit.

### Behaviour
- `+` adds two numbers, or joins if either side is text. Other maths and `<` `>` need numbers.
- Conditions, `aur`, `ya` and `ulta` need `sahi` or `galat`.
- `==` never converts types.
- Each block has its own scope. Declaring a name twice in one scope is an error.
- Assigning to an undeclared variable is an error.
- An inner block may reuse an outer name. Inside that block, the inner name is used.
- Each loop round gets a fresh scope.
- `likho` and text joining show true, false and null as `sahi`, `galat` and `absent`.
- Printed decimals are rounded to at most 10 decimal places, so `0.1 + 0.2` shows `0.3`.
- A numeric result too large to be a finite number is an error.
- `poochho` returns a number if the reply looks like one, otherwise text.

## 2. Errors

Every error shows line, column, a teacher-style Hinglish message and a plain English explanation. Output printed before an error stays on screen.

| Case | Hinglish message |
|---|---|
| Missing `;` | Dhyan kahan hai? Line N mein ';' bhool gaye. |
| Unknown name | Yeh 'x' kaun hai? Pehle maan lo. |
| Divide or `%` by zero | Zero se divide? Murga bano! |
| Endless loop | Kab tak ratta maaroge? Loop ruk hi nahi raha. |

Suggest the closest name for a likely typo. For a missing `;`, report the line of the unfinished statement.

## 3. Running programs
- Write the evaluator as a generator, so it can pause for input and step line by line.
- Run it in a Web Worker. Input is requested by message and answered from the page.
- Stop button terminates the worker. Also stop at 1,000,000 steps, 1,000 output lines, or 5 seconds of running (waiting for input does not count).

## 4. Interface
Use an original professional developer tool design with sticky navigation on a single page.
- Set text in Inter and code in JetBrains Mono. Use accent `#4353E0`.
- Dark theme uses background `#0F1115`, panels `#171A21`, borders `#2A2F3A` and text `#E8EAF0`.
- Light theme uses background `#F7F8FA`, white panels and text `#161922`.
- Use an accessible sun/moon button to switch themes. Apply the device setting before first paint unless a choice is saved in localStorage. Remember explicit choices across visits.
- Support phones, keyboard use and reduced motion. Document implemented features only. Test every displayed snippet as a complete, runnable program. Ask before replacing edited code.

Page order
1. Header with the name, a one-line description, Open playground and Read the docs buttons, and a short code sample.
2. Playground with CodeMirror, plain-text output, Run, Stop, Clear, Copy, input prompts, syntax colouring and error line highlighting.
3. Syntax guide covering start/end, variables, print, input, operators, conditions and loops. Include an explanation, code, Copy and Try it for each.
4. Six small example programs with Try it.
5. Common teacher error messages with causes and fixes.
6. Footer crediting Nishant Yadav as creator and Bhailang as inspiration.

### Teacher reaction
- In the output panel, show one CSS stamp at the end of Run or step-through. Use green “Shabash!” on success. On error, place the red stamp above the real message, explanation, line and column. Preserve earlier output.
- Cycle through “Kar di na galti!”, “Dekha aapne laparwahi ka nateeja?”, “Dhyan kidhar hai, beta?”, “Copy check ho gayi, gadbad mil gayi!” and “Itni jaldi kya thi?” in order.
- When the same error message occurs twice in a row, use “Phir wahi galti!” instead, without advancing the cycle. Success or Stop breaks the repeat streak.
- Hide the stamp when starting, waiting for input, stopping or clearing. Announce it once to screen readers. Use no images or sounds. Animate once unless reduced motion is requested. Support both themes and phone screens.

Developer mode opens a drawer with Tokens and AST tabs for the current code and shows syntax errors. It starts closed.
“Dekho kaise chalta hai” uses the worker to step through the program with Next step, Auto play, Pause and Stop. Highlight the current line and show visible variables and output. Exclude time paused between steps from the running limit. Editing while stepping stops and resets the session.

## 5. Stages
1. Project setup, lexer and tests.
2. Parser and tests.
3. Evaluator, errors and tests, including the sample above, every operator, scoping, each error case and the run limits.
4. Web Worker and playground (editor, output, Run, Stop, input).
5. Examples, keyword guide, developer drawer, step-through.
6. Phone and accessibility check, `netlify.toml` (build `npm run build`, publish `dist`), README.

## Not in version 1
Functions, lists, fixed-count loops, random numbers, objects, files, imports.
