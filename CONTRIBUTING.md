# Contributing

Thanks for helping. Bug reports, docs fixes and pull requests are all welcome.

## Setup

```bash
git clone https://github.com/afshinhaghighat/dialog-stack.git
cd dialog-stack
npm install
npx playwright install chromium
```

## Everyday commands

| Command | What it does |
| --- | --- |
| `npm run demo:dev` | Demo site with hot reload |
| `npm run storybook` | Storybook on port 6006 |
| `npm test` | Unit tests for the core stack (Vitest + jsdom) |
| `npm run test:e2e` | Browser tests against the built demo (Playwright) |
| `npm run typecheck` | TypeScript, strict |
| `npm run check` | Typecheck, unit tests, build and the install smoke test |

## Guidelines

- Keep the library dependency-free and small. Check the size with
  `npx esbuild src/index.ts --bundle --minify --format=esm --external:react --external:react-dom --external:react/jsx-runtime | gzip | wc -c`.
- Behaviour changes need a test: unit tests in `tests/unit` for the core, Playwright tests in `tests/e2e` for anything that depends on real focus or `<dialog>` behaviour.
- Any change to focus or dismissal rules must update `docs/focus-lifecycle.md` or `docs/dismissal-matrix.md`.
- Add a changeset with `npx changeset`: `patch` for fixes, docs and demo changes, `minor` for new features. Write one line for the changelog.

## Releasing (maintainers)

Merging to `main` keeps a **Version packages** pull request up to date; merging that pull request tags the version and publishes the GitHub Release. See [RELEASING.md](./RELEASING.md).
