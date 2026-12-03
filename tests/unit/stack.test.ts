import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDialogStack, type DialogStack } from '../../src/core';

const flush = () => new Promise<void>((r) => queueMicrotask(r));

function button(label: string, parent: HTMLElement = document.body) {
  const b = document.createElement('button');
  b.textContent = label;
  parent.appendChild(b);
  return b;
}

function dialogEl(...children: HTMLElement[]) {
  const d = document.createElement('div');
  d.setAttribute('role', 'dialog');
  children.forEach((c) => d.appendChild(c));
  document.body.appendChild(d);
  return d;
}

function pressEscape() {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  document.dispatchEvent(event);
  return event;
}

let stack: DialogStack;
let restored: Array<{ source: string; element: HTMLElement | null }>;

beforeEach(() => {
  document.body.innerHTML = '';
  restored = [];
  stack = createDialogStack({ onFocusRestored: ({ source, element }) => restored.push({ source, element }) });
});
afterEach(() => stack.destroy());

describe('ordering', () => {
  it('tracks layers bottom-first and reports the top', () => {
    stack.push({ id: 'a' });
    stack.push({ id: 'b' });
    expect(stack.layers().map((l) => l.id)).toEqual(['a', 'b']);
    expect(stack.top()?.id).toBe('b');
    expect(stack.isTop('a')).toBe(false);
    expect(stack.isTop('b')).toBe(true);
  });

  it('rejects duplicate ids', () => {
    stack.push({ id: 'a' });
    expect(() => stack.push({ id: 'a' })).toThrow(/already open/);
  });

  it('notifies subscribers and keeps snapshots referentially stable between changes', () => {
    const listener = vi.fn();
    stack.subscribe(listener);
    stack.push({ id: 'a' });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(stack.layers()).toBe(stack.layers());
  });
});

describe('dismissal', () => {
  it('only the top layer handles Escape', () => {
    const a = vi.fn();
    const b = vi.fn();
    stack.push({ id: 'a', onDismiss: a });
    stack.push({ id: 'b', onDismiss: b });
    const event = pressEscape();
    expect(b).toHaveBeenCalledWith('escape');
    expect(a).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
  });

  it('swallows Escape when the top layer forbids it, without falling through', () => {
    const a = vi.fn();
    const b = vi.fn();
    stack.push({ id: 'a', onDismiss: a });
    stack.push({ id: 'b', onDismiss: b, closePolicy: { escape: false } });
    expect(pressEscape().defaultPrevented).toBe(true);
    expect(a).not.toHaveBeenCalled();
    expect(b).not.toHaveBeenCalled();
  });

  it('leaves Escape alone when a widget inside the dialog already claimed it', () => {
    const onDismiss = vi.fn();
    stack.push({ id: 'a', onDismiss });
    const input = button('combobox', dialogEl());
    input.addEventListener('keydown', (e) => e.preventDefault());
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('ignores Escape when the stack is empty', () => {
    expect(pressEscape().defaultPrevented).toBe(false);
  });

  it('honours the backdrop policy but always allows programmatic closes', () => {
    const onDismiss = vi.fn();
    stack.push({ id: 'a', onDismiss, closePolicy: { backdrop: false } });
    expect(stack.dismiss('a', 'backdrop')).toBe(false);
    expect(stack.dismiss('a', 'programmatic')).toBe(true);
    expect(stack.dismiss('a', 'close-button')).toBe(true);
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });
});

describe('focus restoration', () => {
  it('returns focus to the opener captured at push time', async () => {
    const opener = button('open');
    opener.focus();
    const inner = button('inside', dialogEl());
    stack.push({ id: 'a' });
    inner.focus();
    stack.remove('a');
    await flush();
    expect(document.activeElement).toBe(opener);
    expect(restored[0].source).toBe('opener');
  });

  it('nested: closing the confirmation returns focus inside the underlying modal', async () => {
    const pageButton = button('open drawer');
    pageButton.focus();
    stack.push({ id: 'drawer' });
    const deleteBtn = button('delete');
    dialogEl(deleteBtn);
    deleteBtn.focus();
    stack.push({ id: 'confirm' });
    button('cancel', dialogEl()).focus();

    stack.remove('confirm');
    await flush();
    expect(document.activeElement).toBe(deleteBtn);

    stack.remove('drawer');
    await flush();
    expect(document.activeElement).toBe(pageButton);
  });

  it('uses the layer fallback when the opener was removed', async () => {
    const opener = button('row action');
    const fallback = button('table heading');
    opener.focus();
    stack.push({ id: 'a', fallbackFocus: fallback });
    opener.remove();
    stack.remove('a');
    await flush();
    expect(document.activeElement).toBe(fallback);
    expect(restored[0].source).toBe('layer-fallback');
  });

  it('treats disabled and hidden openers as gone', async () => {
    const fallback = button('fallback');
    const opener = button('opener');
    opener.focus();
    stack.push({ id: 'a', fallbackFocus: () => fallback });
    opener.disabled = true;
    stack.remove('a');
    await flush();
    expect(document.activeElement).toBe(fallback);
  });

  it('falls back to the parent layer when no layer fallback is given', async () => {
    button('page').focus();
    const first = button('first in drawer');
    const drawer = dialogEl(first, button('second'));
    stack.push({ id: 'drawer', element: drawer });
    const opener = button('opener in drawer', drawer);
    opener.focus();
    stack.push({ id: 'confirm' });
    opener.remove();
    stack.remove('confirm');
    await flush();
    expect(document.activeElement).toBe(first);
    expect(restored[0].source).toBe('parent-layer');
  });

  it('prefers the parent layer fallbackFocus over its first focusable', async () => {
    const preferred = button('preferred');
    const drawer = dialogEl(button('first'), preferred);
    stack.push({ id: 'drawer', element: drawer, fallbackFocus: preferred });
    const opener = button('opener', drawer);
    opener.focus();
    stack.push({ id: 'confirm' });
    opener.remove();
    stack.remove('confirm');
    await flush();
    expect(document.activeElement).toBe(preferred);
  });

  it('uses the stack fallback as a last resort', async () => {
    const main = document.createElement('main');
    main.tabIndex = -1;
    document.body.appendChild(main);
    const s = createDialogStack({ fallbackFocus: 'main' });
    const opener = button('x');
    opener.focus();
    s.push({ id: 'a' });
    opener.remove();
    s.remove('a');
    await flush();
    expect(document.activeElement).toBe(main);
    s.destroy();
  });

  it('explicit returnFocus wins over the opener', async () => {
    const target = button('target');
    button('opener').focus();
    stack.push({ id: 'a', returnFocus: target });
    stack.remove('a');
    await flush();
    expect(document.activeElement).toBe(target);
    expect(restored[0].source).toBe('return-focus');
  });

  it('does not move focus when a non-top layer closes', async () => {
    button('page').focus();
    stack.push({ id: 'a' });
    const inTop = button('in top', dialogEl());
    stack.push({ id: 'b' });
    inTop.focus();
    stack.remove('a');
    await flush();
    expect(document.activeElement).toBe(inTop);
    expect(restored).toHaveLength(0);
  });

  it('inherits openers from a parent that closed first (parent unmounted with its child)', async () => {
    const pageButton = button('open');
    pageButton.focus();
    const parentDialog = dialogEl();
    stack.push({ id: 'parent', element: parentDialog });
    const inner = button('inner', parentDialog);
    inner.focus();
    stack.push({ id: 'child' });
    // React-style teardown: parent removed first, then the child; whole subtree gone.
    stack.remove('parent');
    parentDialog.remove();
    stack.remove('child');
    await flush();
    expect(document.activeElement).toBe(pageButton);
    expect(restored[0].source).toBe('inherited');
  });

  it('skips restoration if another layer opened before the microtask ran', async () => {
    const opener = button('opener');
    opener.focus();
    stack.push({ id: 'a' });
    const other = button('other');
    stack.remove('a');
    other.focus();
    stack.push({ id: 'b' });
    await flush();
    expect(document.activeElement).toBe(other);
  });

  it('uses the last pressed element when activeElement is body (Safari)', async () => {
    const opener = button('safari');
    opener.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    (document.activeElement as HTMLElement | null)?.blur();
    const snap = stack.push({ id: 'a' });
    expect(snap.opener).toBe(opener);
  });
});

describe('scroll lock', () => {
  it('locks <html> overflow while layers are open and restores it after', () => {
    document.documentElement.style.overflow = 'scroll';
    stack.push({ id: 'a' });
    stack.push({ id: 'b' });
    expect(document.documentElement.style.overflow).toBe('hidden');
    stack.remove('b');
    expect(document.documentElement.style.overflow).toBe('hidden');
    stack.remove('a');
    expect(document.documentElement.style.overflow).toBe('scroll');
  });
});
