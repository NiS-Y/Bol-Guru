<p align="center">
  <a href="https://bol-guru.netlify.app/">
    <img src="public/social.png" width="800" alt="Bol Guru — A Hinglish programming language for beginners">
  </a>
</p>

<p align="center">
  <strong><a href="https://bol-guru.netlify.app/#playground">Open playground</a></strong> &nbsp;·&nbsp;
  <a href="https://bol-guru.netlify.app/#syntax">Syntax guide</a> &nbsp;·&nbsp;
  <a href="https://bol-guru.netlify.app/#examples">Examples</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contribute</a> &nbsp;·&nbsp;
  <a href="LICENSE">MIT License</a>
</p>

# Bol Guru

Bol Guru is a programming language for beginners who speak Hindi and English. Write `maan lo` to name a value, `agar` to make a decision and `likho` to print the result. Run your program in the browser and watch each variable change as you step through the code.

**No installation or account required.** Your program runs locally in a Web Worker.

## Try your first program

Open the [playground](https://bol-guru.netlify.app/#playground), paste the program below and select **Run**. Enter `Riya` when prompted.

```text
class shuru
  maan lo naam = poochho "Naam? ";
  likho "Namaste, ", naam, "!";
chhutti
```

**Output**

```text
Namaste, Riya!
```

> [!TIP]
> Choose **Next step** and enter a different name. When the highlight reaches `likho`, look at the value of `naam` in **Variables**. Can you predict what the next step will print?

## Explore the playground

| To learn how to… | Try this |
| --- | --- |
| Follow a program line by line | Use **Next step** or **Auto play** under **Dekho kaise chalta hai**. Pause to inspect the variables in scope. |
| Understand a mistake | Follow the highlighted line to the [error explanation](https://bol-guru.netlify.app/#errors). Each error includes a Hinglish message, an English explanation and a line and column number. |
| See how the language reads code | Open **Developer mode**. **Tokens** shows the individual words and symbols. **AST** shows how they fit together in a syntax tree. |
| Practise with a working program | Pick one of [six examples](https://bol-guru.netlify.app/#examples), select **Try it** and change one value at a time. |

**Keyboard shortcuts** &nbsp; <kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs the program. On macOS, use <kbd>⌘</kbd> + <kbd>Enter</kbd>. Press <kbd>Tab</kbd> to leave the editor.

## Syntax at a glance

| Concept | Bol Guru | Meaning |
| --- | --- | --- |
| Program | `class shuru` … `chhutti` | Start and end the program. |
| Variables | `maan lo` · `=` · `+=` · `-=` · `*=` · `/=` | Declare a name with a starting value, then update it. |
| Input | `poochho` | Ask a question in double quotes. Numeric replies become numbers. |
| Output | `likho` | Print comma-separated values on one line. Include spaces in the text where needed. |
| Values | `42` · `0.5` · `"text"` · `sahi` · `galat` · `absent` | Numbers, text, true, false and null. |
| Arithmetic | `+` · `-` · `*` · `/` · `%` | Calculate with numbers. The `+` operator joins text if either value is text. |
| Comparisons | `==` · `!=` · `<` · `<=` · `>` · `>=` | Compare two values. Equality preserves types. |
| Logic | `aur` · `ya` · `ulta` | AND, OR and NOT. |
| Conditions | `agar` · `nahi toh agar` · `warna` | Choose which block to run. |
| Loops | `ratta jab tak` · `agla sawaal` · `chup` | Repeat while a condition is true, skip a round or exit the loop. |

End simple statements with `;`. Put conditions in parentheses and blocks in braces. Use `//` for comments.

[Read the full language specification](SPEC.md) for scope, operator precedence, error messages and execution limits.

## Run locally

Use Node.js 22.12 or later in the Node 22 series, with npm. From the folder containing [package.json](package.json), run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite.

### Project structure

| Location | Responsibility |
| --- | --- |
| [`src/lang/`](src/lang/) | TypeScript lexer, parser, syntax tree, evaluator and runtime errors |
| [`src/worker/`](src/worker/) | Program execution, input, stepping and code inspection |
| [`src/ui/`](src/ui/) | React interface, CodeMirror editor, examples and themes |
| [`tests/`](tests/) | Vitest tests and browser checks |
| [`public/`](public/) | Favicon and social preview image |

## Test and preview

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

The build checks TypeScript and writes the static site to `dist/`. Open the [production preview](http://127.0.0.1:4173/) to test the built site.

<details>
<summary><strong>Run the browser checks with Chrome and PowerShell</strong></summary>

Keep the preview running. Open a second PowerShell terminal in the project folder with Chrome installed on your machine.

```powershell
$env:PLAYGROUND_URL = 'http://127.0.0.1:4173/'
node tests/site.mjs
node tests/playground.mjs
node tests/stage5.mjs
node tests/reactions.mjs
```

These checks cover keyboard navigation, responsive layouts, themes, program execution, stepping, developer mode and teacher reactions.

</details>

The [CI workflow](.github/workflows/ci.yml) installs dependencies, runs the tests and builds the site on every push and pull request.

## Deploy to Netlify

Import your Git repository into Netlify and select the folder containing `package.json` as the base directory. [`netlify.toml`](netlify.toml) supplies the build settings.

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Publish directory | `dist` |

The build uses Netlify’s `URL` for social previews. To use a custom origin, set `VITE_SITE_URL` to your public HTTPS origin before building. For a manual deployment, upload the contents of `dist/`.

After deployment, run the sample program and check that `/social.png` and `/favicon.svg` load.

## Contributing

Found a bug, have a syntax idea or want to make your first pull request? Start with the [contributing guide](CONTRIBUTING.md).

---

<p align="center">
  Created by <strong><a href="https://www.linkedin.com/in/nishant-sy/">Nishant Yadav</a></strong>
  &nbsp;·&nbsp; Inspired by <a href="https://bhailang.js.org/">Bhailang</a>
  &nbsp;·&nbsp; <a href="LICENSE">MIT License</a>
</p>
