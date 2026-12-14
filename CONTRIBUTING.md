# Contributing to Bol Guru

First-time contributors are welcome.

## Report a bug

Search the existing GitHub issues. If you find the same problem, add any new details there. Otherwise, choose **Issues → New issue → Bug report**.

Include the smallest complete program that shows the problem, any replies to `poochho`, and whether you used Run or step-through. Describe what you expected, what happened, and which browser and device you used. Remove personal information from examples and screenshots.

## Suggest syntax

Check [SPEC.md](SPEC.md) for the current rules. Choose **Issues → New issue → Feature request** and describe what a beginner is trying to do. Show a small program using your proposed syntax, its expected output and how the proposal fits with existing keywords. Discuss the idea before changing the grammar.

## Run locally

Fork the repository on GitHub, clone your fork and open the folder containing `package.json`. Use Node.js 22.12 or newer in the Node 22 series and npm.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The language lives in `src/lang/`, the worker in `src/worker/` and the playground in `src/ui/`.

## Test your changes

Add or update a test in `tests/` for the behaviour you changed. For a bug fix, check that the test reproduces the bug before applying the fix. Run both checks from the project folder.

```sh
npm test
npm run build
```

For browser checks, follow [Test and preview](README.md#test-and-preview).

## Open a pull request

1. Create a branch in your fork for one focused change.
2. Review your changes, commit the relevant files and push the branch to your fork.
3. On GitHub, open a pull request from your branch to the original repository’s default branch.
4. Fill out the template. Explain why the change helps, link any related issue and report which checks passed. For visual changes, include a screenshot if possible.
5. Check the CI results and respond to review comments. Ask for help if a check or comment is unclear.
