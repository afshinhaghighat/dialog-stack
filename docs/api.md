# API reference

```ts
import {
  DialogStackProvider,
  Dialog,
  DialogClose,
  useDialogStack,
  useDialogLayer,
  createDialogStack, // framework-agnostic core, also at '@afshinhaghighat/dialog-stack/core'
} from '@afshinhaghighat/dialog-stack';
import '@afshinhaghighat/dialog-stack/styles.css'; // optional
```

- [`<DialogStackProvider>`](#dialogstackprovider)
- [`<Dialog>`](#dialog)
- [`<DialogClose>`](#dialogclose)
- [`useDialogStack()`](#usedialogstack)
- [`useDialogLayer()`](#usedialoglayer)
- [`FocusTarget`](#focustarget)
- [`createDialogStack()`](#createdialogstack-core) (core)
- [Styling](#styling)

---

## `<DialogStackProvider>`

Owns one stack for everything rendered below it. Put it once near the root of your app.

```tsx
<DialogStackProvider fallbackFocus="#main" onFocusRestored={(info) => console.log(info)}>
  <App />
</DialogStackProvider>
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `fallbackFocus` | [`FocusTarget`](#focustarget) | none | Last-resort target when nothing else in the [fallback chain](./focus-lifecycle.md#the-fallback-chain) can take focus. A `<main tabIndex={-1}>` is a good choice. |
| `lockScroll` | `boolean` | `true` | Sets `overflow: hidden` on `<html>` while at least one layer is open, and restores the previous value afterwards. |
| `onFocusRestored` | `(info: { layerId: string; element: HTMLElement \| null; source: FocusRestoreSource }) => void` | none | Called after a layer closed and focus was placed. `source` tells you which step of the chain was used. Handy for tests and analytics. |
| `stack` | `DialogStack` | created for you | Pass a stack you created with `createDialogStack()` to share it with non-React code. |

`FocusRestoreSource` is `'return-focus' | 'opener' | 'layer-fallback' | 'inherited' | 'parent-layer' | 'stack-fallback' | 'none'`.

## `<Dialog>`

A modal layer rendered as a native `<dialog>` and opened with `showModal()`. It is fully controlled.

```tsx
<Dialog
  open={open}
  onClose={(reason) => setOpen(false)}
  aria-labelledby="title"
>
  <h2 id="title">Settings</h2>
  …
</Dialog>
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | required | Whether the dialog is open. While `false`, nothing is rendered. |
| `onClose` | `(reason: DismissReason) => void` | required | The user asked to close the dialog and the close policy allows it. Set `open` to `false`. |
| `closeOnEscape` | `boolean` | `true` | Close on <kbd>Esc</kbd> while this is the top layer. When `false`, Escape is swallowed and does **not** reach the layer below. |
| `closeOnBackdrop` | `boolean` | `true` | Close on a click on the backdrop. Press and release must both happen on the backdrop. |
| `initialFocus` | [`FocusTarget`](#focustarget) | browser default | Element to focus on open. Without it, the browser's `<dialog>` rules apply: the first `autoFocus` element, else the first focusable element. |
| `returnFocus` | [`FocusTarget`](#focustarget) | the opener | Element to focus on close instead of the detected opener. Still checked for focusability. |
| `fallbackFocus` | [`FocusTarget`](#focustarget) | none | Focused on close when the opener (or `returnFocus`) is gone, disabled or hidden. Also used by layers above this one as their [parent-layer fallback](./focus-lifecycle.md#the-fallback-chain). |
| `variant` | `'modal' \| 'drawer'` | `'modal'` | Sets `data-variant` for styling. |
| `placement` | `'left' \| 'right' \| 'top' \| 'bottom'` | `'right'` | Drawer edge; sets `data-placement`. |
| `layerId` | `string` | generated | Stable id for the layer (shows up in `useDialogStack().layers`). |
| `...rest` | `HTMLAttributes<HTMLDialogElement>` | | Spread onto the `<dialog>`: `aria-*`, `role="alertdialog"`, `className`, `data-*`… |

`ref` is forwarded to the `<dialog>` element.

`DismissReason` is `'escape' | 'backdrop' | 'close-button' | 'programmatic'`.

The rendered DOM is:

```html
<dialog data-dialog-stack data-variant="modal" open>
  <div data-dialog-stack-content>…children…</div>
</dialog>
```

The inner wrapper is what makes backdrop detection reliable: a click whose target is the `<dialog>` itself can only be a click on `::backdrop`.

## `<DialogClose>`

A `<button type="button">` that closes the nearest enclosing `<Dialog>` by calling its `onClose`. It ignores the close policy: an explicit close button always works.

```tsx
<DialogClose aria-label="Close">✕</DialogClose>
<DialogClose reason="programmatic">Done</DialogClose>
```

| Prop | Type | Default |
| --- | --- | --- |
| `reason` | `DismissReason` | `'close-button'` |
| `...rest` | `ButtonHTMLAttributes<HTMLButtonElement>` | |

Calling `event.preventDefault()` in your own `onClick` cancels the close.

## `useDialogStack()`

Subscribe to the whole stack from anywhere under the provider.

```ts
const { layers, depth, top, dismissTop } = useDialogStack();
```

| Field | Type | Description |
| --- | --- | --- |
| `layers` | `readonly LayerSnapshot[]` | Open layers, bottom first. Each has `id`, `depth`, `opener` and `closePolicy`. |
| `depth` | `number` | `layers.length`. |
| `top` | `LayerSnapshot \| undefined` | The top layer. |
| `dismissTop` | `(reason?: DismissReason) => boolean` | Ask the top layer to close (default reason `'programmatic'`). Returns `false` if the layer's policy refused, which only applies to `'escape'` and `'backdrop'`. |

## `useDialogLayer()`

Information about the enclosing `<Dialog>`. Throws outside one.

```ts
const { id, depth, isTop, close } = useDialogLayer();
```

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Layer id. |
| `depth` | `number` | 0 for the bottom layer. |
| `isTop` | `boolean` | Whether this layer is on top right now. |
| `close` | `(reason?: DismissReason) => void` | Calls the dialog's `onClose` (default reason `'close-button'`). |

## `FocusTarget`

Anywhere the API takes a focus target, you can pass:

| Form | Example | Resolved |
| --- | --- | --- |
| Element | `buttonEl` | as is |
| Ref object | `useRef<HTMLElement>(null)` | `ref.current` at focus time |
| Selector | `'#main'` | `document.querySelector` at focus time |
| Function | `() => listRef.current?.querySelector('li')` | called at focus time |
| `null` / `undefined` | | "not set" |

Targets are resolved lazily, when focus actually moves, so refs to elements that render later work. A resolved element is only used if it [can receive focus](./focus-lifecycle.md#what-counts-as-gone): connected, not disabled, not inside `inert` or `hidden`, and visible.

## `createDialogStack()` (core)

The React components are a thin layer over a framework-agnostic store. Use it directly for Vue, Svelte, web components or vanilla code.

```ts
import { createDialogStack } from '@afshinhaghighat/dialog-stack/core';

const stack = createDialogStack({ fallbackFocus: '#main' });

openButton.addEventListener('click', () => {
  const layer = stack.push({            // captures the opener now
    element: dialog,
    closePolicy: { escape: true, backdrop: false },
    onDismiss: () => close(),
  });
  dialog.showModal();

  function close() {
    dialog.close();
    stack.remove(layer.id);             // restores focus in a microtask
  }
});
```

| Method | Description |
| --- | --- |
| `push(options?)` | Add a layer on top and capture the opener. Call it **before** moving focus into the dialog. Returns a `LayerSnapshot`. |
| `update(id, options)` | Change `element`, `closePolicy`, `returnFocus`, `fallbackFocus` or `onDismiss` of an open layer. |
| `remove(id)` | Remove a layer. If it was on top, focus is restored after a microtask. |
| `dismiss(id, reason)` | Ask a layer to close: calls its `onDismiss` if the policy allows. Returns whether it was accepted. |
| `dismissTop(reason)` | `dismiss` on the top layer. |
| `top()`, `isTop(id)`, `layers()` | Read the stack. `layers()` returns a frozen array that only changes identity when the stack changes, so it works with `useSyncExternalStore`. |
| `subscribe(listener)` | Called after every change. Returns an unsubscribe function. |
| `connect()` | Re-attach the document listeners (attached on creation). Returns a detach function. |
| `destroy()` | Detach listeners and clear the stack without restoring focus. |

`LayerOptions`: `id`, `element`, `closePolicy`, `returnFocus`, `fallbackFocus`, `onDismiss`.
`DialogStackOptions`: `fallbackFocus`, `lockScroll`, `onFocusRestored`, `document`.

## Styling

The package ships no required CSS. `styles.css` is an optional starting point driven by data attributes and custom properties:

```css
:root {
  --ds-backdrop: rgb(15 23 42 / 0.45);
  --ds-surface: #fff;
  --ds-radius: 14px;
  --ds-shadow: 0 24px 64px -12px rgb(15 23 42 / 0.35);
  --ds-padding: 1.5rem;
  --ds-modal-width: min(32rem, calc(100vw - 2rem));
  --ds-drawer-size: min(26rem, 100vw);
  --ds-duration: 180ms;
}
```

| Selector | Matches |
| --- | --- |
| `[data-dialog-stack]` | every dialog |
| `[data-dialog-stack]::backdrop` | its backdrop |
| `[data-dialog-stack-content]` | the content wrapper |
| `[data-variant="drawer"][data-placement="left"]` | a left drawer |

Animations respect `prefers-reduced-motion`.
