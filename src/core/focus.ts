/**
 * Something that can be resolved to an element to focus.
 *
 * - an `HTMLElement`
 * - a React-style ref object (`{ current: HTMLElement | null }`)
 * - a CSS selector string, resolved with `document.querySelector`
 * - a function returning an element (called lazily, at focus time)
 * - `null` / `undefined` meaning "not specified"
 */
export type FocusTarget =
  | HTMLElement
  | { readonly current: HTMLElement | null }
  | string
  | (() => HTMLElement | null | undefined)
  | null
  | undefined;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/** Resolve a {@link FocusTarget} to an element, or `null`. Never throws. */
export function resolveFocusTarget(
  target: FocusTarget,
  doc: Document | undefined = typeof document === 'undefined' ? undefined : document,
): HTMLElement | null {
  if (target == null) return null;
  try {
    if (typeof target === 'string') {
      return (doc?.querySelector<HTMLElement>(target) ?? null) as HTMLElement | null;
    }
    if (typeof target === 'function') return target() ?? null;
    if ('current' in target && !(isElement(target))) return target.current ?? null;
    return isElement(target) ? target : null;
  } catch {
    return null;
  }
}

function isElement(value: unknown): value is HTMLElement {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as Node).nodeType === 1 &&
    typeof (value as HTMLElement).focus === 'function'
  );
}

/**
 * Can focus be moved to this element right now?
 *
 * An element qualifies when it is still in the document, is not disabled,
 * is not inside an `inert` subtree, and is not hidden (`display: none`,
 * `visibility: hidden`, `hidden` attribute).
 */
export function canReceiveFocus(el: HTMLElement | null | undefined): el is HTMLElement {
  if (!el || !el.isConnected) return false;
  if ((el as HTMLButtonElement).disabled) return false;
  if (el.closest('[inert]')) return false;
  if (el.closest('[hidden]')) return false;
  const view = el.ownerDocument.defaultView;
  if (typeof el.checkVisibility === 'function') {
    // checkVisibility handles display:none on ancestors and content-visibility.
    if (!el.checkVisibility({ visibilityProperty: true } as CheckVisibilityOptions)) {
      // jsdom has no layout; only trust a negative answer when a layout engine exists.
      if (!isJsdom(view)) return false;
    }
  } else if (view) {
    const style = view.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
  }
  return true;
}

function isJsdom(view: (Window & typeof globalThis) | null): boolean {
  return !!view && /jsdom/i.test(view.navigator?.userAgent ?? '');
}

/** First keyboard-focusable descendant of `root`, if any. */
export function firstFocusable(root: ParentNode | null | undefined): HTMLElement | null {
  if (!root) return null;
  const candidates = root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
  for (const el of Array.from(candidates)) {
    if (canReceiveFocus(el)) return el;
  }
  return null;
}

/** Focus `el` without scrolling the page. Returns whether focus actually moved there. */
export function focusElement(el: HTMLElement): boolean {
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
  return el.ownerDocument.activeElement === el;
}

/**
 * Element that should be considered the "opener" of a dialog that is about to open.
 *
 * Prefers `document.activeElement`. Safari does not focus buttons on click, so
 * when the active element is `<body>` we fall back to the last element the
 * user pressed (tracked by the stack via `pointerdown`).
 */
export function detectOpener(doc: Document, lastPressed: HTMLElement | null): HTMLElement | null {
  const active = doc.activeElement as HTMLElement | null;
  if (active && active !== doc.body && active !== doc.documentElement) return active;
  if (lastPressed && lastPressed.isConnected) return lastPressed;
  return null;
}

/** Closest focusable ancestor-or-self of an event target (used for pointer tracking). */
export function closestFocusable(target: EventTarget | null): HTMLElement | null {
  if (!target || (target as Node).nodeType !== 1) return null;
  return (target as Element).closest<HTMLElement>(FOCUSABLE_SELECTOR);
}
