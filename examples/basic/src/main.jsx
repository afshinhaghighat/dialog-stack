import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DialogStackProvider, Dialog, DialogClose } from '@afshinhaghighat/dialog-stack';
import '@afshinhaghighat/dialog-stack/styles.css';

function Example() {
  const [drawer, setDrawer] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [items, setItems] = useState(['Invoice #1042', 'Invoice #1043', 'Invoice #1044']);
  const [pending, setPending] = useState(null);
  const heading = useRef(null);

  return (
    <main id="main" tabIndex={-1} style={{ fontFamily: 'system-ui', padding: 32, maxWidth: 560 }}>
      <h1>dialog-stack: basic example</h1>

      <h2>Nested drawer and confirmation</h2>
      <button onClick={() => setDrawer(true)}>Open settings drawer</button>
      <Dialog open={drawer} onClose={() => setDrawer(false)} variant="drawer" placement="right" aria-label="Settings">
        <h2>Settings</h2>
        <button onClick={() => setConfirm(true)}>Reset everything…</button>
        <Dialog open={confirm} onClose={() => setConfirm(false)} role="alertdialog" aria-label="Confirm reset">
          <p>Reset all settings? Press Escape to go back to the drawer.</p>
          <DialogClose autoFocus>Cancel</DialogClose>{' '}
          <button onClick={() => { setConfirm(false); setDrawer(false); }}>Reset</button>
        </Dialog>
        <p><DialogClose>Close drawer</DialogClose></p>
      </Dialog>

      <h2 ref={heading} tabIndex={-1}>Invoices ({items.length})</h2>
      <ul>
        {items.map((item) => (
          <li key={item}>
            {item} <button onClick={() => setPending(item)}>Delete…</button>
          </li>
        ))}
      </ul>
      <Dialog open={pending !== null} onClose={() => setPending(null)} fallbackFocus={heading} aria-label="Confirm delete">
        <p>Delete {pending}? Its button disappears, so focus moves to the “Invoices” heading.</p>
        <DialogClose>Keep</DialogClose>{' '}
        <button autoFocus onClick={() => { setItems((l) => l.filter((i) => i !== pending)); setPending(null); }}>Delete</button>
      </Dialog>
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DialogStackProvider fallbackFocus="#main">
      <Example />
    </DialogStackProvider>
  </StrictMode>,
);
