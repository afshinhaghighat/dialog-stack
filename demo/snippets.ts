export const SNIPPETS: Record<string, string> = {
  quickstart: `import { DialogStackProvider, Dialog, DialogClose } from '@afshinhaghighat/dialog-stack';
import '@afshinhaghighat/dialog-stack/styles.css';

function App() {
  return (
    <DialogStackProvider fallbackFocus="#main">
      <Settings />
    </DialogStackProvider>
  );
}

function Settings() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Settings</button>
      <Dialog open={open} onClose={() => setOpen(false)} aria-label="Settings">
        …
        <DialogClose>Done</DialogClose>
      </Dialog>
    </>
  );
}`,

  nested: `<Dialog open={drawer} onClose={() => setDrawer(false)}
        variant="drawer" placement="right">
  <button onClick={() => setConfirm(true)}>Delete project…</button>

  {/* Just nest it. Escape closes this one only, and focus
      goes back to “Delete project…” when it closes. */}
  <Dialog open={confirm} onClose={() => setConfirm(false)}
          role="alertdialog">
    <DialogClose autoFocus>Cancel</DialogClose>
    <button onClick={deleteAndCloseBoth}>Delete</button>
  </Dialog>
</Dialog>`,

  removed: `const heading = useRef<HTMLHeadingElement>(null);

<h3 ref={heading} tabIndex={-1}>Team members</h3>
{members.map((m) => (
  <button onClick={() => setPending(m)}>Remove…</button>
))}

<Dialog
  open={pending !== null}
  onClose={() => setPending(null)}
  fallbackFocus={heading}   // used when the opener is gone
>
  <button onClick={() => { remove(pending); setPending(null); }}>
    Remove
  </button>
</Dialog>`,

  parent: `<Dialog open={open} onClose={close} variant="drawer">
  {tags.map((t) => (
    <button onClick={() => setPending(t)}>Remove</button>
  ))}

  {/* No fallbackFocus: when the tag's button disappears,
      focus goes to the drawer underneath (its first
      focusable element, or its own fallbackFocus). */}
  <Dialog open={pending !== null} onClose={() => setPending(null)}>
    …
  </Dialog>
</Dialog>`,

  policies: `const dirty = draft.length > 0;

<Dialog
  open={open}
  onClose={(reason) => { log(reason); setOpen(false); }}
  closeOnEscape={escape && !dirty}     // swallowed, never falls through
  closeOnBackdrop={backdrop && !dirty} // press + release on backdrop
  variant="drawer"
  placement="left"
>
  <textarea value={draft} onChange={…} />
  <DialogClose>Done</DialogClose>  {/* always allowed */}
</Dialog>`,

  deep: `function Level({ n }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open level {n + 1}</button>
      <Dialog open={open} onClose={() => setOpen(false)}>
        <Level n={n + 1} />
      </Dialog>
    </>
  );
}`,

  placements: `<Dialog open={open} onClose={close}
        variant="drawer"
        placement="left" />   // 'left' | 'right' | 'top' | 'bottom'`,

  targets: `const search = useRef<HTMLInputElement>(null);
const email = useRef<HTMLInputElement>(null);

<Dialog
  open={open}
  onClose={close}
  initialFocus={email}    // instead of the first field
  returnFocus={search}    // instead of the opener
>`,

  hooks: `function Breadcrumbs() {
  const { layers, depth, dismissTop } = useDialogStack();
  …
}

function DialogFooter() {
  const { depth, isTop, close } = useDialogLayer();
  return <button onClick={() => close()}>Close layer {depth + 1}</button>;
}`,

  core: `import { createDialogStack } from '@afshinhaghighat/dialog-stack/core';

const stack = createDialogStack({ fallbackFocus: '#main' });

open.onclick = () => {
  const layer = stack.push({ element: dialog, onDismiss: close });
  dialog.showModal();
  function close() {
    dialog.close();
    stack.remove(layer.id); // focus goes home
  }
};`,
};
