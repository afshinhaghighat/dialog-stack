import {
  type FocusTarget,
  canReceiveFocus,
  closestFocusable,
  detectOpener,
  firstFocusable,
  focusElement,
  resolveFocusTarget,
} from './focus';

/** Why a layer was asked to close. */
export type DismissReason = 'escape' | 'backdrop' | 'close-button' | 'programmatic';

/** Which dismissal gestures a layer accepts. Programmatic closes are always allowed. */
export interface ClosePolicy {
  /** Close when Escape is pressed while this layer is on top. Default `true`. */
  escape: boolean;
  /** Close when the backdrop of this layer is clicked. Default `true`. */
  backdrop: boolean;
}

/** Where focus went when a layer closed. Useful for tests and analytics. */
export type FocusRestoreSource =
  | 'return-focus'
  | 'opener'
  | 'layer-fallback'
  | 'inherited'
  | 'parent-layer'
  | 'stack-fallback'
  | 'none';

export interface LayerOptions {
  /** Stable id. Generated when omitted. */
  id?: string;
  /** The layer's container (usually the `<dialog>` element). Used for the parent-layer fallback. */
  element?: HTMLElement | null;
  /** Dismissal policy. Missing keys default to `true`. */
  closePolicy?: Partial<ClosePolicy>;
  /**
   * Explicit element to return focus to on close, overriding the detected opener.
   * Still checked for focusability; if it cannot take focus the fallback chain runs.
   */
  returnFocus?: FocusTarget;
  /** Focused when the opener (or `returnFocus`) can no longer receive focus. */
  fallbackFocus?: FocusTarget;
  /** Called when the user asks this layer to close (Escape / backdrop / close button). */
  onDismiss?: (reason: DismissReason) => void;
}

/** Public, read-only view of a layer. */
export interface LayerSnapshot {
  readonly id: string;
  readonly depth: number;
  readonly opener: HTMLElement | null;
  readonly closePolicy: Readonly<ClosePolicy>;
}

export interface DialogStackOptions {
  /** Last-resort focus target when neither opener nor any layer fallback can take focus. */
  fallbackFocus?: FocusTarget;
  /** Lock `<html>` scrolling while at least one layer is open. Default `true`. */
  lockScroll?: boolean;
  /** Called after focus has been restored for a closed layer. */
  onFocusRestored?: (info: { layerId: string; element: HTMLElement | null; source: FocusRestoreSource }) => void;
  /** Document to operate on. Defaults to the global `document`. */
  document?: Document;
}

interface Layer {
  id: string;
  element: HTMLElement | null;
  opener: HTMLElement | null;
  returnFocus: FocusTarget;
  fallbackFocus: FocusTarget;
  closePolicy: ClosePolicy;
  onDismiss?: (reason: DismissReason) => void;
  /** Return targets inherited from layers below that closed while this one was still open. */
  inherited: FocusTarget[];
}

export interface DialogStack {
  /** Push a new layer on top. Captures the opener *now*, so call it before moving focus. */
  push(options?: LayerOptions): LayerSnapshot;
  /** Update a layer's options in place (element, policy, callbacks…). */
  update(id: string, options: Omit<LayerOptions, 'id'>): void;
  /**
   * Remove a layer. If it was the top layer, focus is restored (in a microtask,
   * so the DOM has settled — e.g. a React commit that also unmounted the opener).
   */
  remove(id: string): void;
  /** Ask a layer to close, honouring its close policy. Returns whether the request was accepted. */
  dismiss(id: string, reason: DismissReason): boolean;
  /** Ask the top layer to close. Returns whether a layer accepted the request. */
  dismissTop(reason: DismissReason): boolean;
  /** Current top layer, or `undefined`. */
  top(): LayerSnapshot | undefined;
  /** Whether the layer with `id` is the top layer. */
  isTop(id: string): boolean;
  /** All layers, bottom first. */
  layers(): readonly LayerSnapshot[];
  /** Subscribe to stack changes. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
  /**
   * (Re)attach the document listeners (Escape + pointer tracking). The stack is
   * connected on creation; this exists for frameworks that mount/unmount twice
   * (React StrictMode). Returns a function that detaches them again.
   */
  connect(): () => void;
  /** Detach document listeners and clear the stack (does not restore focus). */
  destroy(): void;
}

let idCounter = 0;
const nextId = () => `dialog-layer-${++idCounter}`;

const DEFAULT_POLICY: ClosePolicy = { escape: true, backdrop: true };

/**
 * Create a framework-agnostic dialog stack.
 *
 * The stack owns three things:
 * 1. **Order** — which layer is on top. Only the top layer reacts to Escape.
 * 2. **Openers** — the element focused (or pressed) when each layer opened.
 * 3. **Focus restoration** — on close, focus returns to the opener, or walks the
 *    documented fallback chain when the opener is gone:
 *    `returnFocus` → opener → layer `fallbackFocus` → inherited openers → parent layer → stack `fallbackFocus` → none.
 */
export function createDialogStack(options: DialogStackOptions = {}): DialogStack {
  const doc = options.document ?? (typeof document === 'undefined' ? undefined : document);
  const lockScroll = options.lockScroll ?? true;
  const stack: Layer[] = [];
  const listeners = new Set<() => void>();
  let lastPressed: HTMLElement | null = null;
  let snapshotCache: readonly LayerSnapshot[] | null = null;
  let previousOverflow: string | null = null;
  let attached = false;

  const onPointerDown = (event: Event) => {
    lastPressed = closestFocusable(event.target);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || stack.length === 0) return;
    if (event.isComposing) return;
    // Own every Escape while a layer is open: this stops the browser's native
    // <dialog> close request so only our top layer decides what happens.
    event.preventDefault();
    event.stopPropagation();
    dismissTop('escape');
  };

  function attach() {
    if (attached || !doc) return;
    doc.addEventListener('pointerdown', onPointerDown, true);
    // Bubble phase on purpose: widgets inside a dialog (comboboxes, menus) see
    // Escape first and can claim it with preventDefault().
    doc.addEventListener('keydown', onKeyDown);
    attached = true;
  }

  function detach() {
    if (!attached || !doc) return;
    doc.removeEventListener('pointerdown', onPointerDown, true);
    doc.removeEventListener('keydown', onKeyDown);
    attached = false;
  }

  // Track presses from the start so the very first opener is known on Safari.
  attach();

  function emit() {
    snapshotCache = null;
    syncScrollLock();
    for (const l of Array.from(listeners)) l();
  }

  function syncScrollLock() {
    if (!lockScroll || !doc) return;
    const root = doc.documentElement;
    if (stack.length > 0 && previousOverflow === null) {
      previousOverflow = root.style.overflow;
      root.style.overflow = 'hidden';
    } else if (stack.length === 0 && previousOverflow !== null) {
      root.style.overflow = previousOverflow;
      previousOverflow = null;
    }
  }

  function snapshot(layer: Layer, depth: number): LayerSnapshot {
    return { id: layer.id, depth, opener: layer.opener, closePolicy: { ...layer.closePolicy } };
  }

  function layers(): readonly LayerSnapshot[] {
    if (!snapshotCache) snapshotCache = Object.freeze(stack.map((l, i) => snapshot(l, i)));
    return snapshotCache;
  }

  function push(opts: LayerOptions = {}): LayerSnapshot {
    const id = opts.id ?? nextId();
    if (stack.some((l) => l.id === id)) {
      throw new Error(`[dialog-stack] A layer with id "${id}" is already open.`);
    }
    const layer: Layer = {
      id,
      element: opts.element ?? null,
      opener: doc ? detectOpener(doc, lastPressed) : null,
      returnFocus: opts.returnFocus,
      fallbackFocus: opts.fallbackFocus,
      closePolicy: { ...DEFAULT_POLICY, ...opts.closePolicy },
      onDismiss: opts.onDismiss,
      inherited: [],
    };
    lastPressed = null;
    stack.push(layer);
    emit();
    return snapshot(layer, stack.length - 1);
  }

  function update(id: string, opts: Omit<LayerOptions, 'id'>) {
    const layer = stack.find((l) => l.id === id);
    if (!layer) return;
    if ('element' in opts) layer.element = opts.element ?? null;
    if ('returnFocus' in opts) layer.returnFocus = opts.returnFocus;
    if ('fallbackFocus' in opts) layer.fallbackFocus = opts.fallbackFocus;
    if ('onDismiss' in opts) layer.onDismiss = opts.onDismiss;
    if (opts.closePolicy) {
      layer.closePolicy = { ...DEFAULT_POLICY, ...opts.closePolicy };
      emit();
    }
  }

  function remove(id: string) {
    const index = stack.findIndex((l) => l.id === id);
    if (index === -1) return;
    const wasTop = index === stack.length - 1;
    const [layer] = stack.splice(index, 1);
    if (!wasTop) {
      // A layer closed underneath another one (e.g. a parent dialog unmounting
      // with its child). The layer that sat on it inherits its return targets, so
      // when that one closes and its own opener is gone, focus can still go back
      // to where the whole branch started.
      stack[index].inherited.push(...layer.inherited, layer.returnFocus, layer.opener);
    }
    emit();
    if (!wasTop || !doc) return;
    // Defer so that a framework commit which removes the dialog *and* the opener
    // has fully applied before we decide where focus goes.
    const parent = stack[stack.length - 1];
    queueMicrotask(() => restoreFocus(layer, parent));
  }

  function restoreFocus(layer: Layer, parent: Layer | undefined) {
    // If a new layer opened in the meantime, it owns focus now.
    if (parent ? stack[stack.length - 1] !== parent : stack.length > 0) return;

    const steps: Array<[FocusRestoreSource, () => HTMLElement | null]> = [
      ['return-focus', () => resolveFocusTarget(layer.returnFocus, doc)],
      ['opener', () => layer.opener],
      ['layer-fallback', () => resolveFocusTarget(layer.fallbackFocus, doc)],
      [
        'inherited',
        () => {
          for (let i = layer.inherited.length - 1; i >= 0; i--) {
            const el = resolveFocusTarget(layer.inherited[i], doc);
            if (canReceiveFocus(el)) return el;
          }
          return null;
        },
      ],
      [
        'parent-layer',
        () => {
          if (!parent) return null;
          const explicit = resolveFocusTarget(parent.fallbackFocus, doc);
          if (canReceiveFocus(explicit)) return explicit;
          const el = parent.element;
          if (!el) return null;
          return firstFocusable(el) ?? el;
        },
      ],
      ['stack-fallback', () => resolveFocusTarget(options.fallbackFocus, doc)],
    ];

    for (const [source, get] of steps) {
      const el = get();
      if (!el) continue;
      if (source === 'parent-layer' && el === parent?.element && !el.hasAttribute('tabindex')) {
        el.setAttribute('tabindex', '-1');
      }
      if (canReceiveFocus(el) && focusElement(el)) {
        options.onFocusRestored?.({ layerId: layer.id, element: el, source });
        return;
      }
    }
    // Nothing usable: blur whatever might still hold focus (e.g. a removed node).
    (doc!.activeElement as HTMLElement | null)?.blur?.();
    options.onFocusRestored?.({ layerId: layer.id, element: null, source: 'none' });
  }

  function dismiss(id: string, reason: DismissReason): boolean {
    const layer = stack.find((l) => l.id === id);
    if (!layer) return false;
    if (reason === 'escape' && !layer.closePolicy.escape) return false;
    if (reason === 'backdrop' && !layer.closePolicy.backdrop) return false;
    layer.onDismiss?.(reason);
    return true;
  }

  function dismissTop(reason: DismissReason): boolean {
    const layer = stack[stack.length - 1];
    return layer ? dismiss(layer.id, reason) : false;
  }

  return {
    push,
    update,
    remove,
    dismiss,
    dismissTop,
    top: () => layers()[stack.length - 1],
    isTop: (id) => stack.length > 0 && stack[stack.length - 1].id === id,
    layers,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    connect() {
      attach();
      return detach;
    },
    destroy() {
      detach();
      stack.length = 0;
      emit();
      listeners.clear();
    },
  };
}
