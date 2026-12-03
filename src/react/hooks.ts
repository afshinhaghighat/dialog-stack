import { useCallback, useContext, useSyncExternalStore } from 'react';
import type { DismissReason, LayerSnapshot } from '../core/stack';
import { LayerContext, useStackContext } from './context';

const EMPTY: readonly LayerSnapshot[] = Object.freeze([]);

export interface DialogStackState {
  /** Open layers, bottom first. */
  layers: readonly LayerSnapshot[];
  /** Number of open layers. */
  depth: number;
  /** The top layer, if any. */
  top: LayerSnapshot | undefined;
  /** Ask the top layer to close (honours its close policy). */
  dismissTop: (reason?: DismissReason) => boolean;
}

/** Subscribe to the whole stack. Re-renders when layers open or close. */
export function useDialogStack(): DialogStackState {
  const stack = useStackContext('useDialogStack');
  const layers = useSyncExternalStore(stack.subscribe, stack.layers, () => EMPTY);
  const dismissTop = useCallback((reason: DismissReason = 'programmatic') => stack.dismissTop(reason), [stack]);
  return { layers, depth: layers.length, top: layers[layers.length - 1], dismissTop };
}

export interface DialogLayerState {
  /** This layer's id. */
  id: string;
  /** 0 for the bottom layer. -1 while the layer is not registered yet. */
  depth: number;
  /** Whether this layer is currently on top. */
  isTop: boolean;
  /** Close this layer (calls the dialog's `onClose`). */
  close: (reason?: DismissReason) => void;
}

/** Information about the enclosing `<Dialog>`. Must be used inside one. */
export function useDialogLayer(): DialogLayerState {
  const layer = useContext(LayerContext);
  if (!layer) throw new Error('[dialog-stack] useDialogLayer() must be called inside <Dialog>.');
  const { layers } = useDialogStack();
  const depth = layers.findIndex((l) => l.id === layer.id);
  return { id: layer.id, depth, isTop: depth !== -1 && depth === layers.length - 1, close: layer.close };
}
