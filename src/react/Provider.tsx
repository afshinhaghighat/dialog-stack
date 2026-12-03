import { type ReactNode, useEffect, useRef, useState } from 'react';
import { createDialogStack, type DialogStack, type DialogStackOptions } from '../core/stack';
import { StackContext } from './context';
import { resolveFocusTarget } from '../core/focus';

export interface DialogStackProviderProps extends Omit<DialogStackOptions, 'document'> {
  children?: ReactNode;
  /** Bring your own stack (e.g. one shared with non-React code). */
  stack?: DialogStack;
}

/**
 * Owns one dialog stack for everything rendered below it.
 * Usually placed once near the root of your app.
 */
export function DialogStackProvider({ children, stack: external, ...options }: DialogStackProviderProps) {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const [stack] = useState<DialogStack>(
    () =>
      external ??
      createDialogStack({
        lockScroll: options.lockScroll,
        // Read through the ref so the latest props are used without recreating the stack.
        fallbackFocus: () => resolveFocusTarget(optionsRef.current.fallbackFocus),
        onFocusRestored: (info) => optionsRef.current.onFocusRestored?.(info),
      }),
  );

  useEffect(() => stack.connect(), [stack]);

  return <StackContext.Provider value={stack}>{children}</StackContext.Provider>;
}
