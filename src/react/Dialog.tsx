import {
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  forwardRef,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { type FocusTarget, canReceiveFocus, focusElement, resolveFocusTarget } from '../core/focus';
import type { DismissReason } from '../core/stack';
import { LayerContext, type LayerContextValue, useStackContext } from './context';

export type DialogVariant = 'modal' | 'drawer';
export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom';

export interface DialogProps
  extends Omit<HTMLAttributes<HTMLDialogElement>, 'open' | 'onClose' | 'onCancel' | 'children'> {
  /** Whether the dialog is open. The component is fully controlled. */
  open: boolean;
  /**
   * Called when the user asks to close the dialog (Escape, backdrop click, `<DialogClose>`)
   * and the close policy allows it. Set `open` to `false` in response.
   */
  onClose: (reason: DismissReason) => void;
  /** Close on Escape while this dialog is the top layer. Default `true`. */
  closeOnEscape?: boolean;
  /** Close when the backdrop is clicked. Default `true`. */
  closeOnBackdrop?: boolean;
  /** Element to focus when the dialog opens. Defaults to the browser's `<dialog>` behaviour (`autofocus`, else first focusable). */
  initialFocus?: FocusTarget;
  /** Element to focus when the dialog closes. Defaults to the element that opened it. */
  returnFocus?: FocusTarget;
  /** Focused on close when the opener / `returnFocus` is gone (unmounted, disabled, hidden). */
  fallbackFocus?: FocusTarget;
  /** `modal` (centered) or `drawer` (edge-anchored). Only affects data attributes for styling. Default `modal`. */
  variant?: DialogVariant;
  /** Edge a drawer is anchored to. Default `right`. */
  placement?: DrawerPlacement;
  /** Stable layer id. Generated with `useId()` when omitted. */
  layerId?: string;
  children?: ReactNode;
}

/**
 * A modal layer backed by a native `<dialog>` opened with `showModal()`.
 *
 * Nest freely: render a `<Dialog>` inside another (or anywhere else) and the
 * stack keeps them in order. Only the top layer reacts to Escape and backdrop
 * clicks, and closing a layer returns focus to whatever opened it.
 */
export const Dialog = forwardRef<HTMLDialogElement, DialogProps>(function Dialog(
  {
    open,
    onClose,
    closeOnEscape = true,
    closeOnBackdrop = true,
    initialFocus,
    returnFocus,
    fallbackFocus,
    variant = 'modal',
    placement = 'right',
    layerId,
    children,
    onClick,
    onPointerDown,
    ...rest
  },
  forwardedRef,
) {
  const stack = useStackContext('Dialog');
  const reactId = useId();
  const id = layerId ?? `dialog-stack${reactId.replace(/:/g, '-')}`;
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOnBackdrop = useRef(false);
  const closingRef = useRef(false);

  // Keep the latest props reachable from stable callbacks.
  const latest = useRef({ onClose, closeOnEscape, closeOnBackdrop, returnFocus, fallbackFocus, initialFocus });
  latest.current = { onClose, closeOnEscape, closeOnBackdrop, returnFocus, fallbackFocus, initialFocus };

  const setRef = useCallback(
    (node: HTMLDialogElement | null) => {
      dialogRef.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );

  // Open: register the layer *before* showModal() moves focus, so the opener is captured.
  useLayoutEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    closingRef.current = false;

    stack.push({
      id,
      element: dialog,
      closePolicy: { escape: latest.current.closeOnEscape, backdrop: latest.current.closeOnBackdrop },
      returnFocus: () => resolveFocusTarget(latest.current.returnFocus),
      fallbackFocus: () => resolveFocusTarget(latest.current.fallbackFocus),
      onDismiss: (reason) => latest.current.onClose(reason),
    });

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }

    const target = resolveFocusTarget(latest.current.initialFocus);
    if (canReceiveFocus(target)) focusElement(target);

    return () => {
      closingRef.current = true;
      stack.remove(id);
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
  }, [open, id, stack]);

  // Keep the close policy in sync while open.
  useLayoutEffect(() => {
    if (!open) return;
    stack.update(id, { closePolicy: { escape: closeOnEscape, backdrop: closeOnBackdrop } });
  }, [open, id, stack, closeOnEscape, closeOnBackdrop]);

  // Native events: route close requests through the stack.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;

    // `cancel` fires for close requests the keydown handler did not see
    // (e.g. Android back gesture). Never let the browser close it on its own.
    const onCancel = (event: Event) => {
      event.preventDefault();
      if (stack.isTop(id)) stack.dismiss(id, 'escape');
    };

    // If the browser closed the dialog anyway (cancel is not always cancelable),
    // keep React state honest: report it, or re-open if the policy forbids it.
    const onNativeClose = () => {
      if (closingRef.current || dialog.open) return;
      if (!stack.dismiss(id, 'escape') && typeof dialog.showModal === 'function' && dialog.isConnected) {
        dialog.showModal();
      }
    };

    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('close', onNativeClose);
    return () => {
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('close', onNativeClose);
    };
  }, [open, id, stack]);

  const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    pressedOnBackdrop.current = event.target === event.currentTarget;
    onPointerDown?.(event);
  };

  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    onClick?.(event);
    // The dialog element itself is only hit on the ::backdrop, because content
    // lives in the inner wrapper. Require press *and* release there so a text
    // selection dragged out of the content does not close the dialog.
    const onBackdrop = event.target === event.currentTarget && pressedOnBackdrop.current;
    pressedOnBackdrop.current = false;
    if (!event.defaultPrevented && onBackdrop && stack.isTop(id)) stack.dismiss(id, 'backdrop');
  };

  const layer = useMemo<LayerContextValue>(
    () => ({ id, close: (reason = 'close-button') => latest.current.onClose(reason) }),
    [id],
  );

  if (!open) return null;

  return (
    <LayerContext.Provider value={layer}>
      <dialog
        {...rest}
        ref={setRef}
        data-dialog-stack=""
        data-variant={variant}
        data-placement={variant === 'drawer' ? placement : undefined}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
      >
        <div data-dialog-stack-content="">{children}</div>
      </dialog>
    </LayerContext.Provider>
  );
});

export interface DialogCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Reason passed to `onClose`. Default `close-button`. */
  reason?: DismissReason;
}

/** A button that closes the nearest enclosing `<Dialog>`. Always allowed, regardless of close policy. */
export const DialogClose = forwardRef<HTMLButtonElement, DialogCloseProps>(function DialogClose(
  { reason = 'close-button', onClick, type = 'button', ...rest },
  ref,
) {
  const layer = useContext(LayerContext);
  if (!layer) throw new Error('[dialog-stack] <DialogClose> must be rendered inside <Dialog>.');
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) layer.close(reason);
      }}
    />
  );
});
