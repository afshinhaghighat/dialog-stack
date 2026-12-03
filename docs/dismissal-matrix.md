# Dismissal matrix

Every way a layer can be asked to close, what decides whether it closes, and what happens to the layers below.

## Gestures

| Gesture | `reason` | Who receives it | Respects policy? | Can be blocked by |
| --- | --- | --- | --- | --- |
| <kbd>Esc</kbd> key | `'escape'` | top layer only | yes | `closeOnEscape={false}` |
| Android back / other close request (`cancel` event) | `'escape'` | top layer only | yes | `closeOnEscape={false}` |
| Click on `::backdrop` (press **and** release) | `'backdrop'` | top layer only (lower layers are inert) | yes | `closeOnBackdrop={false}` |
| `<DialogClose>` click | `'close-button'` (configurable) | its enclosing dialog | **no**, always closes | `event.preventDefault()` in your `onClick` |
| `useDialogLayer().close()` | `'close-button'` (configurable) | its enclosing dialog | **no** | n/a |
| `useDialogStack().dismissTop()` | `'programmatic'` (configurable) | top layer | only for `'escape'` / `'backdrop'` reasons | policy, if you pass those reasons |
| Your state sets `open={false}` | none (no `onClose` call) | that dialog | n/a | n/a |
| The `<Dialog>` unmounts | none | that dialog | n/a | n/a |

"Respects policy" means the stack checks `closeOnEscape` / `closeOnBackdrop` before calling `onClose`. When a gesture is blocked, it is still **consumed**: an Escape refused by the top layer never reaches the layer below.

## Policy combinations

| `closeOnEscape` | `closeOnBackdrop` | Esc | Backdrop | Close button | Typical use |
| --- | --- | --- | --- | --- | --- |
| `true` | `true` | closes | closes | closes | Default. Menus, previews, simple drawers. |
| `true` | `false` | closes | ignored | closes | Forms, where a stray click should not lose input. |
| `false` | `true` | swallowed | closes | closes | Rare. Use when Escape has another meaning inside the dialog. |
| `false` | `false` | swallowed | ignored | closes | Unsaved changes, required decisions, destructive confirmations. |

Policies are live. Change the props while the dialog is open and the next gesture uses the new values. The demo's notes drawer turns both off while a draft is non-empty.

## Effect on other layers

| Situation | Layers below | Focus |
| --- | --- | --- |
| Top layer closes | unchanged, the next one becomes top | restored via the [fallback chain](./focus-lifecycle.md#the-fallback-chain) |
| Non-top layer closes (e.g. state change) | layers above stay open | untouched; the layer above inherits the closed layer's opener |
| Parent and nested child unmount together | both removed | goes to the parent's opener (via `inherited`) |
| Top layer closes and a new one opens in the same tick | new layer is top | owned by the new layer; restoration skipped |

## `onClose` reasons in practice

```tsx
<Dialog
  open={open}
  onClose={(reason) => {
    if (reason === 'backdrop' && form.dirty) return; // keep it open
    setOpen(false);
  }}
>
```

Because the component is controlled, `onClose` is a request. Ignoring it keeps the dialog open. Prefer `closeOnBackdrop={!form.dirty}` when the rule is that simple, so the intent is visible in the markup.
