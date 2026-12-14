# Bol Guru

[Open the live playground](https://bol-guru.netlify.app/)

Bol Guru is a small Hinglish programming language and browser playground for beginners. Write a program, run it, or step through it to see how the variables and output change. Programs run locally in a Web Worker. The site needs no backend or account.

## First program

```text
class shuru
  maan lo naam = poochho "Naam? ";
  likho "Namaste, ", naam, "!";
chhutti
```

Enter `Riya` when prompted. The output is `Namaste, Riya!`.

## Syntax at a glance

| Purpose | Rule |
| --- | --- |
| Program | Start with `class shuru` and end with `chhutti`. Use `//` for a comment. |
| Statements | End simple statements with `;`. Use parentheses for conditions and braces for blocks. Leave off the semicolon after a block. |
| Values | Use numbers, double-quoted strings, `sahi`, `galat` and `absent`. Decimals need digits on both sides of the point. |
| Variables | Declare a name with `maan lo` and an initial value. Assign with `=`, `+=`, `-=`, `*=` or `/=`. Each block has its own scope. |
| Input and output | `poochho` takes a quoted prompt and returns a number or text. `likho` joins comma-separated values without adding spaces. |
| Maths | Use `+`, `-`, `*`, `/` and `%`. With a text operand, `+` joins text. |
| Logic | Compare with `==`, `!=`, `<`, `<=`, `>` or `>=`. Combine boolean expressions with `aur`, `ya` and `ulta`. |
| Branches | Use `agar`, optional `nahi toh agar` branches and an optional `warna`. |
| Loops | `ratta jab tak` repeats while the condition is true. Use `agla sawaal` to skip to the next round or `chup` to leave the loop. |

See [SPEC.md](SPEC.md) for the full rules and limits.

## Run locally

Use Node.js 22.12 or newer in the Node 22 series and npm. From the project folder, run

```sh
npm ci
npm run dev
```

Open the address Vite prints. Choose **Run** or press **Ctrl+Enter** (**Cmd+Enter** on macOS). Tab moves out of the editor. **Next step** pauses before the highlighted statement. **Developer mode** shows tokens and the syntax tree.

## Test and preview

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Vitest checks the language, worker and examples. The build type-checks TypeScript and writes the static site to `dist/`. The preview serves that build at [127.0.0.1:4173](http://127.0.0.1:4173/).

For browser checks, leave the preview running. In another terminal with Chrome installed, set `PLAYGROUND_URL` to the preview address. In PowerShell, run

```powershell
$env:PLAYGROUND_URL = 'http://127.0.0.1:4173/'
node tests/site.mjs
node tests/playground.mjs
node tests/stage5.mjs
node tests/reactions.mjs
```

## Deploy to Netlify

1. Push the project to a Git repository and import it into Netlify. Use the folder containing `package.json` as the base directory.
2. [netlify.toml](netlify.toml) sets the build command to `npm run build` and the publish directory to `dist`.
3. The build uses the Netlify `URL` environment variable for absolute social preview URLs. To override the origin, set `VITE_SITE_URL` to your public HTTPS origin and rebuild.
4. After deployment, open the public URL and run the sample. Check that `/social.png` and `/favicon.svg` load.

For a manual static deployment, set `VITE_SITE_URL` before building and upload the contents of `dist/`. Without a public origin, metadata uses root-relative paths for local previews.

## Contributing and license

See the [contributing guide](CONTRIBUTING.md) to report bugs, suggest syntax or open a pull request. Bol Guru is available under the [MIT License](LICENSE).

## Credits

Created by **Nishant Yadav**, inspired by **Bhailang**.
