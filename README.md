<div align="center">

# dialog-stack

**Nested modals and drawers for React, built on native `<dialog>`.**
One Escape closes one layer, and focus always finds its way home.

[![CI](https://github.com/afshinhaghighat/dialog-stack/actions/workflows/ci.yml/badge.svg)](https://github.com/afshinhaghighat/dialog-stack/actions/workflows/ci.yml)
[![license](https://img.shields.io/github/license/afshinhaghighat/dialog-stack?color=6d28d9)](./LICENSE)
[![demo](https://img.shields.io/badge/demo-live-6d28d9)](https://afshinhaghighat.github.io/dialog-stack/)

[**Live demo**](https://afshinhaghighat.github.io/dialog-stack/) ·
[Storybook](https://afshinhaghighat.github.io/dialog-stack/storybook/) ·
[API reference](./docs/api.md) ·
[Focus lifecycle](./docs/focus-lifecycle.md) ·
[Dismissal matrix](./docs/dismissal-matrix.md)

<a href="https://afshinhaghighat.github.io/dialog-stack/"><img src="./docs/assets/demo-hero-v2.png" alt="dialog-stack demo page: 'Layers that close one at a time. Focus that finds its way home.'" width="860" /></a>

</div>

## What it is

Apps rarely stop at one modal. A settings drawer opens a confirmation; an editor opens a picker that opens a dialog. Getting that right by hand is fiddly:

- Escape should close **only the top layer**, not every dialog at once.
- When a layer closes, focus should go back to **the button that opened it**, even when that button sits inside another dialog.
- When that button **no longer exists** (you just deleted the row it lived in), focus should land somewhere sensible instead of on `<body>`.

`dialog-stack` does exactly this and nothing more. It is a ~3 kB (min+gzip) React layer over the browser's own `<dialog>` element, with a framework-agnostic core.

## Why use it

| | |
| --- | --- |
| **One Escape, one layer** | A single document-level handler gives Escape to the top layer only. A layer that forbids Escape swallows it, so it never leaks to the layer below. |
| **Focus goes home** | Each layer records its opener when it opens, including on Safari, where buttons don't take focus on click. |
| **Fallbacks that hold** | Opener deleted, disabled or hidden? A documented chain picks the next target: your `fallbackFocus`, the parent layer, or an app-wide fallback. |
| **Policies per layer** | `closeOnEscape` and `closeOnBackdrop` per dialog, live, with the reason passed to `onClose`. |
| **Native `<dialog>`** | `showModal()` gives you the top layer, an inert background, the focus trap and `::backdrop`, with no portals and no z-index wars. |
| **Unstyled, typed, tiny** | Data attributes for styling, an optional stylesheet, strict TypeScript types, zero dependencies. |

## Install

```bash
npm install @afshinhaghighat/dialog-stack
# or
pnpm add @afshinhaghighat/dialog-stack
yarn add @afshinhaghighat/dialog-stack
```

Peer dependencies: `react` and `react-dom` 18 or newer. Works in every browser with `<dialog>` support (all evergreen browsers since 2022).

## Quick start

```tsx
import { useState } from 'react';
import { DialogStackProvider, Dialog, DialogClose } from '@afshinhaghighat/dialog-stack';
import '@afshinhaghighat/dialog-stack/styles.css'; // optional default look

export function App() {
  return (
    <DialogStackProvider fallbackFocus="#main">
      <main id="main" tabIndex={-1}>
        <ProjectSettings />
      </main>
    </DialogStackProvider>
  );
}

function ProjectSettings() {
  const [drawer, setDrawer] = useState(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <button onClick={() => setDrawer(true)}>Edit project</button>

      <Dialog open={drawer} onClose={() => setDrawer(false)} variant="drawer" aria-label="Edit project">
        <button onClick={() => setConfirm(true)}>Delete project…</button>

        {/* Just nest it. */}
        <Dialog open={confirm} onClose={() => setConfirm(false)} role="alertdialog" aria-label="Confirm delete">
          <p>Delete this project?</p>
          <DialogClose autoFocus>Cancel</DialogClose>
          <button onClick={() => { setConfirm(false); setDrawer(false); }}>Delete</button>
        </Dialog>
      </Dialog>
    </>
  );
}
```

### What happens

1. Click **Edit project**. The drawer opens and the stack records "Edit project" as its opener.
2. Click **Delete project…**. The confirmation opens on top, and its opener is "Delete project…".
3. Press <kbd>Esc</kbd>. Only the confirmation closes, and focus lands on **Delete project…** inside the drawer.
4. Press <kbd>Esc</kbd> again. The drawer closes, and focus lands on **Edit project**.

<img src="./docs/assets/demo-nested-v2.png" alt="A confirmation dialog on top of an edit drawer, with the live stack panel showing two layers and their openers" width="860" />

## When the opener disappears

Deleting a row usually deletes the button that opened the confirmation. Give the dialog a `fallbackFocus` and focus goes there instead of being lost:

```tsx
const heading = useRef<HTMLHeadingElement>(null);

<h2 ref={heading} tabIndex={-1}>Team members</h2>
{members.map((m) => (
  <button key={m.id} onClick={() => setPending(m)}>Remove…</button>
))}

<Dialog open={!!pending} onClose={() => setPending(null)} fallbackFocus={heading}>
  <button onClick={() => { remove(pending); setPending(null); }}>Remove</button>
</Dialog>
```

Without a `fallbackFocus`, the stack falls back to the layer underneath (if any), then to the provider's `fallbackFocus`. The full order is:

```
returnFocus → opener → fallbackFocus → inherited openers → parent layer → provider fallbackFocus
```

Each step is explained, with diagrams, in [docs/focus-lifecycle.md](./docs/focus-lifecycle.md).

## Dismissal policies

```tsx
<Dialog
  open={open}
  onClose={(reason) => setOpen(false)}  // 'escape' | 'backdrop' | 'close-button' | 'programmatic'
  closeOnEscape={!dirty}                // a refused Escape is swallowed
  closeOnBackdrop={!dirty}              // press *and* release must be on the backdrop
>
  <DialogClose>Done</DialogClose>       {/* always closes */}
</Dialog>
```

See every gesture and combination in [docs/dismissal-matrix.md](./docs/dismissal-matrix.md).

## API at a glance

| Export | What it does |
| --- | --- |
| `<DialogStackProvider>` | Owns the stack. Props: `fallbackFocus`, `lockScroll`, `onFocusRestored`, `stack`. |
| `<Dialog>` | A native `<dialog>` layer. Props: `open`, `onClose`, `closeOnEscape`, `closeOnBackdrop`, `initialFocus`, `returnFocus`, `fallbackFocus`, `variant`, `placement`, `layerId`, and any `<dialog>` attribute. |
| `<DialogClose>` | A button that closes its dialog. |
| `useDialogStack()` | `{ layers, depth, top, dismissTop }` |
| `useDialogLayer()` | `{ id, depth, isTop, close }` inside a dialog |
| `createDialogStack()` | The framework-agnostic core (also at `@afshinhaghighat/dialog-stack/core`). |

Focus targets accept an element, a ref, a CSS selector or a function, resolved when focus moves. Full reference: [docs/api.md](./docs/api.md).

### Without React

```ts
import { createDialogStack } from '@afshinhaghighat/dialog-stack/core';

const stack = createDialogStack({ fallbackFocus: '#main' });

openButton.addEventListener('click', () => {
  const layer = stack.push({ element: dialog, onDismiss: close }); // captures the opener
  dialog.showModal();
  function close() {
    dialog.close();
    stack.remove(layer.id); // focus goes back to openButton
  }
});
```

## Styling

Nothing is required. Import `@afshinhaghighat/dialog-stack/styles.css` for a clean default, or style the data attributes yourself:

```css
[data-dialog-stack]::backdrop { background: rgb(0 0 0 / 0.5); }
[data-dialog-stack-content] { background: white; border-radius: 16px; }
[data-dialog-stack][data-variant='drawer'][data-placement='left'] { inset: 0 auto 0 0; }
```

The default stylesheet is themable with custom properties (`--ds-surface`, `--ds-backdrop`, `--ds-radius`, `--ds-drawer-size`…) and respects `prefers-reduced-motion`.

## Examples

- **Live demo**, with seven scenarios and a live stack inspector: <https://afshinhaghighat.github.io/dialog-stack/> (source in [`demo/`](./demo))
- **Storybook**, with stories for nested confirmation, removed triggers and dismissible drawers: <https://afshinhaghighat.github.io/dialog-stack/storybook/>
- **Minimal Vite app**: [`examples/basic`](./examples/basic)

```bash
git clone https://github.com/afshinhaghighat/dialog-stack.git
cd dialog-stack
npm install
npm run build
cd examples/basic && npm install && npm run dev
# → http://localhost:5173: open the drawer, open the confirmation, press Esc twice
```

## Development

```bash
npm install
npm run demo:dev       # demo at http://localhost:5173/dialog-stack/
npm run storybook      # Storybook at http://localhost:6006
npm test               # unit tests (Vitest + jsdom)
npx playwright install chromium   # once
npm run test:e2e       # browser tests against the built demo
npm run build          # ESM + CJS + .d.ts into dist/
npm run smoke          # pack, install into a clean consumer, type-check and import (run after build)
```

Expected output of `npm run smoke`:

```
▶ Type-checking consumer (strict, NodeNext)
  ok
▶ ESM import + server render
  rendered: <p>hello</p> | layers: 0
▶ CommonJS require
  exports: Dialog, DialogClose, DialogStackProvider, canReceiveFocus, createDialogStack, firstFocusable, resolveFocusTarget, useDialogLayer, useDialogStack
  styles.css resolves
✔ Smoke test passed
```

### Reproducing the acceptance checks

| Check | How to verify |
| --- | --- |
| Closing a confirmation returns focus to its opener inside the underlying modal | `npm run test:e2e -- -g "Escape closes only the top layer"`, or demo scenario 01 |
| When the opener disappears, dismissing focuses the designated fallback | `npm run test:e2e -- -g "designated fallback"` and `-g "parent layer"`, or demo scenarios 02 and 03 |
| Quickstart works from a clean checkout | The commands under [Examples](#examples), plus `npm run smoke` |

Set `ALL_BROWSERS=1` to also run the browser tests in Firefox and WebKit (`npx playwright install` first).

## Known limitations

- **Modal only.** Layers use `showModal()`. Non-modal dialogs (`show()`) and popovers are out of scope.
- **Escape inside widgets.** The stack listens for Escape on `document` in the bubble phase and skips events that were already `preventDefault()`-ed. A widget inside a dialog that uses Escape itself (a combobox closing its list) should call `event.preventDefault()`. Calling only `stopPropagation()` is not enough: the browser then sends its own close request, which the dialog treats as Escape.
- **Focus restoration is asynchronous** (one microtask) so that it sees the final DOM after a render. Tests should `await` before asserting focus.
- **Scroll lock** sets `overflow: hidden` on `<html>`. It does not compensate for scrollbar width; add `scrollbar-gutter: stable` to `html` if layout shift matters.
- **Close animations** are not built in: a dialog leaves the DOM as soon as `open` is `false`.
- **Shadow DOM**: openers inside shadow roots are captured via `document.activeElement`, which points to the host element.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md). Changes are recorded in [CHANGELOG.md](./CHANGELOG.md).

## Changelog and versions

Every merged change is logged in [CHANGELOG.md](CHANGELOG.md), and each version is tagged with a [GitHub release](https://github.com/afshinhaghighat/dialog-stack/releases). Fixes are patch releases and new features are minor releases; while the version is 0.x, a breaking change is a minor release marked **Breaking:** in the changelog. Each pull request adds a changeset (`npx changeset`); see [RELEASING.md](RELEASING.md).

## License

[MIT](./LICENSE) © [Afshin Haghighatnia](https://afshin.dev)
