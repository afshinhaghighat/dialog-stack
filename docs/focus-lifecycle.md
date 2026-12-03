# Focus lifecycle

This page explains exactly where focus goes when a layer opens and closes, and why.

## Overview

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant P as Page button<br/>"Edit project"
    participant D as Drawer (layer 0)
    participant C as Confirm (layer 1)
    participant S as Stack

    U->>P: click / Enter
    P->>S: push(drawer) captures opener = "Edit project"
    S->>D: showModal() and focus moves into the drawer
    U->>D: click "Delete project…"
    D->>S: push(confirm) captures opener = "Delete project…"
    S->>C: showModal() and focus moves to "Cancel"
    U->>S: Escape (document keydown)
    S->>C: top layer only: onClose("escape")
    C-->>S: remove(confirm)
    S->>D: microtask: focus "Delete project…"
    U->>S: Escape
    S->>D: onClose("escape")
    D-->>S: remove(drawer)
    S->>P: microtask: focus "Edit project"
```

## Opening

1. `<Dialog open>` renders a `<dialog>` element.
2. In a layout effect, **before** anything moves focus, the dialog calls `stack.push()`. The stack records the opener:
   - `document.activeElement`, if it is something other than `<body>`;
   - otherwise the last focusable element the user pressed (`pointerdown`, tracked at the document level). This covers Safari, which does not focus buttons on click.
3. `dialog.showModal()` puts the dialog in the browser's top layer and makes everything else `inert`. That gives you the focus trap and `aria-modal` semantics for free.
4. If `initialFocus` is set and can take focus, it is focused. Otherwise the browser's rule applies: the first `autoFocus` descendant, else the first focusable one.

## While open

- **Escape** is handled by a single `keydown` listener on `document` (bubble phase, so widgets inside the dialog can claim Escape first with `preventDefault()`). While any layer is open it calls `preventDefault()` (so the browser never closes a `<dialog>` on its own) and gives the event to the **top layer only**. If that layer has `closeOnEscape={false}`, the Escape is consumed and nothing else happens. It never falls through to the layer below.
- **Backdrop clicks**: the `<dialog>` has no padding and wraps its children in `[data-dialog-stack-content]`, so a click whose target is the `<dialog>` itself is a click on `::backdrop`. Both `pointerdown` and `click` must land there, so dragging a text selection out of the dialog does not close it. Lower layers are inert, so only the top layer can receive these clicks.
- **Other close requests** (for example the Android back gesture) arrive as a `cancel` event. The dialog cancels it and routes it through the stack as `'escape'`. If the browser closes the dialog anyway (`cancel` is not always cancelable), the `close` event is reported through `onClose`, or the dialog re-opens if the policy forbids closing.

## Closing

Closing happens when your state sets `open={false}`, or when the `<Dialog>` unmounts. The layout effect cleanup:

1. calls `stack.remove(id)`;
2. calls `dialog.close()`.

If the removed layer was the **top** layer, the stack restores focus in a **microtask**. The delay matters: in a single React commit you might close the dialog *and* delete the row whose button opened it. By the time the microtask runs, the DOM reflects the whole commit, so the stack can tell whether the opener still exists.

If a new layer was opened before the microtask ran, restoration is skipped. The new layer owns focus.

If the removed layer was **not** on top (a parent closed underneath its child), focus is not touched. The layer directly above it **inherits** its return targets (see `inherited` below).

## The fallback chain

The stack tries each step in order and uses the first element that [can receive focus](#what-counts-as-gone):

```mermaid
flowchart TD
    A([Layer closed while on top]) --> B{returnFocus set<br/>and focusable?}
    B -- yes --> Z([focus it])
    B -- no --> C{opener still<br/>focusable?}
    C -- yes --> Z
    C -- no --> D{layer fallbackFocus<br/>focusable?}
    D -- yes --> Z
    D -- no --> E{an inherited opener<br/>focusable?}
    E -- yes --> Z
    E -- no --> F{parent layer exists?}
    F -- yes --> G[parent's fallbackFocus,<br/>else its first focusable,<br/>else the dialog itself]
    G --> Z
    F -- no --> H{provider fallbackFocus<br/>focusable?}
    H -- yes --> Z
    H -- no --> I([blur: nothing focused])
```

| # | Source (`onFocusRestored().source`) | Where it comes from |
| - | --- | --- |
| 1 | `return-focus` | `returnFocus` prop of the closing dialog |
| 2 | `opener` | element captured when the layer opened |
| 3 | `layer-fallback` | `fallbackFocus` prop of the closing dialog |
| 4 | `inherited` | openers of layers that closed *underneath* this one, newest first |
| 5 | `parent-layer` | the layer now on top: its `fallbackFocus`, else its first focusable element, else the `<dialog>` itself (given `tabindex="-1"`) |
| 6 | `stack-fallback` | `fallbackFocus` of `<DialogStackProvider>` |
| 7 | `none` | nothing worked; the active element is blurred |

### Why "inherited"?

When a parent dialog unmounts together with its child (both rendered in the same subtree), React tears the parent down first. At that moment the child is still on top, so the parent's removal does not restore focus. Instead, the child inherits the parent's opener. A moment later the child is removed. Its own opener lived inside the parent and is gone, so the inherited opener, the button on the page that opened the parent, is used. Focus ends up where the user started.

## What counts as "gone"

An element can receive focus when all of these hold:

- it is still connected to the document (`isConnected`);
- it is not `disabled`;
- it is not inside an `[inert]` or `[hidden]` subtree;
- it is visible (`checkVisibility()`, or computed `display`/`visibility` where that API is missing).

So an opener that was removed, disabled, hidden with `display: none`, or moved under an `inert` region is skipped.

## Scroll lock

While at least one layer is open, `<html>` gets `overflow: hidden` (opt out with `lockScroll={false}`). The previous inline value is restored when the last layer closes.
