import { createContext, useContext } from 'react';
import type { DialogStack } from '../core/stack';

export const StackContext = createContext<DialogStack | null>(null);

export interface LayerContextValue {
  id: string;
  close: (reason?: import('../core/stack').DismissReason) => void;
}

export const LayerContext = createContext<LayerContextValue | null>(null);

export function useStackContext(component: string): DialogStack {
  const stack = useContext(StackContext);
  if (!stack) {
    throw new Error(`[dialog-stack] <${component}> must be rendered inside <DialogStackProvider>.`);
  }
  return stack;
}
