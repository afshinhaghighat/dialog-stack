import { useLayoutEffect, useRef, useState } from 'react';
import { Dialog, DialogClose, type DrawerPlacement, useDialogLayer, useDialogStack } from '../src';

/* ------------------------------------------------------------------------ */
/* Shared bits                                                              */
/* ------------------------------------------------------------------------ */

function Header({ id, title, kicker }: { id: string; title: string; kicker?: string }) {
  return (
    <header className="sheet-header">
      <div>
        {kicker && <p className="kicker">{kicker}</p>}
        <h2 id={id}>{title}</h2>
      </div>
      <DialogClose className="icon-btn" aria-label={`Close ${title}`}>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </DialogClose>
    </header>
  );
}

export function LayerTag() {
  const { depth, isTop } = useDialogLayer();
  return (
    <p className="layer-tag" aria-hidden="true">
      <span className="layer-dots">
        {Array.from({ length: depth + 1 }, (_, i) => (
          <i key={i} className={i === depth ? 'on' : undefined} />
        ))}
      </span>
      layer {depth + 1}
      {isTop ? ' · on top' : ''}
    </p>
  );
}

/* ------------------------------------------------------------------------ */
/* 1. Drawer → confirmation                                                 */
/* ------------------------------------------------------------------------ */

export function NestedConfirmation() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [name, setName] = useState('Website redesign');
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="scenario-body">
      <ol className="steps" aria-label="Try this">
        <li><b>Edit project</b> opens a drawer</li>
        <li><b>Delete project…</b> opens a confirmation on top</li>
        <li><kbd>Esc</kbd> closes the confirmation only</li>
        <li><kbd>Esc</kbd> again closes the drawer</li>
      </ol>
      <div className="mini-project">
        <span className="swatch" />
        <div>
          <strong>{status ? 'No projects' : name}</strong>
          <small>{status ?? 'Updated 2 hours ago'}</small>
        </div>
        <button className="btn" data-testid="open-drawer" onClick={() => setDrawerOpen(true)}>
          Edit project
        </button>
      </div>
      {status && (
        <p className="toast" role="status">
          {status}{' '}
          <button className="link" onClick={() => setStatus(null)}>
            Undo
          </button>
        </p>
      )}

      <Dialog
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        variant="drawer"
        placement="right"
        aria-labelledby="drawer-title"
        data-testid="drawer"
      >
        <Header id="drawer-title" title="Edit project" kicker="Drawer" />
        <label className="field">
          Project name
          <input data-testid="project-name" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          Visibility
          <select defaultValue="team">
            <option value="private">Private</option>
            <option value="team">Team</option>
            <option value="public">Public</option>
          </select>
        </label>
        <div className="danger-zone">
          <p>
            <strong>Danger zone.</strong> Deleting removes the project for everyone.
          </p>
          <button className="btn danger" data-testid="delete-project" onClick={() => setConfirmOpen(true)}>
            Delete project…
          </button>
        </div>
        <LayerTag />

        <Dialog
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          role="alertdialog"
          aria-labelledby="confirm-title"
          aria-describedby="confirm-desc"
          data-testid="confirm"
        >
          <div className="alert-icon" aria-hidden="true">
            !
          </div>
          <h2 id="confirm-title">Delete “{name}”?</h2>
          <p id="confirm-desc" className="muted">
            This cannot be undone. Press <kbd>Esc</kbd> to step back into the drawer.
          </p>
          <div className="actions">
            <DialogClose className="btn" data-testid="confirm-cancel" autoFocus>
              Cancel
            </DialogClose>
            <button
              className="btn danger"
              data-testid="confirm-delete"
              onClick={() => {
                setConfirmOpen(false);
                setDrawerOpen(false);
                setStatus(`Deleted “${name}”.`);
              }}
            >
              Delete
            </button>
          </div>
          <LayerTag />
        </Dialog>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* 2. The trigger disappears                                                */
/* ------------------------------------------------------------------------ */

const INITIAL_MEMBERS = [
  { name: 'Ada Lovelace', role: 'Engineering', hue: 330 },
  { name: 'Grace Hopper', role: 'Compilers', hue: 170 },
  { name: 'Alan Turing', role: 'Research', hue: 215 },
  { name: 'Katherine Johnson', role: 'Trajectories', hue: 260 },
];

export function RemovedTrigger() {
  const [members, setMembers] = useState(INITIAL_MEMBERS);
  const [pending, setPending] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  return (
    <div className="scenario-body">
      <div className="list-head">
        <h3 ref={headingRef} tabIndex={-1} className="list-heading" data-testid="members-heading">
          Team members <span className="count">{members.length}</span>
        </h3>
        {members.length < INITIAL_MEMBERS.length && (
          <button className="link" onClick={() => setMembers(INITIAL_MEMBERS)}>
            Reset
          </button>
        )}
      </div>
      <ul className="people">
        {members.map((m) => (
          <li key={m.name}>
            <span className="avatar" style={{ ['--h' as string]: m.hue }}>
              {m.name
                .split(' ')
                .map((p) => p[0])
                .join('')}
            </span>
            <span className="person">
              {m.name}
              <small>{m.role}</small>
            </span>
            <button
              className="btn small"
              data-testid={`remove-${m.name.split(' ')[0]}`}
              onClick={() => setPending(m.name)}
            >
              Remove…
            </button>
          </li>
        ))}
        {members.length === 0 && <li className="muted">Everyone’s gone. Reset the list to try again.</li>}
      </ul>

      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        fallbackFocus={headingRef}
        role="alertdialog"
        aria-labelledby="remove-title"
        data-testid="remove-confirm"
      >
        <h2 id="remove-title">Remove {pending}?</h2>
        <p className="muted">
          The button that opened this dialog is about to disappear. Focus moves to the list heading, the designated{' '}
          <code>fallbackFocus</code>, instead of getting lost on <code>&lt;body&gt;</code>.
        </p>
        <div className="actions">
          <DialogClose className="btn">Keep</DialogClose>
          <button
            className="btn danger"
            data-testid="remove-confirm-yes"
            autoFocus
            onClick={() => {
              setMembers((list) => list.filter((m) => m.name !== pending));
              setPending(null);
            }}
          >
            Remove
          </button>
        </div>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* 3. Trigger disappears inside a drawer → parent-layer fallback            */
/* ------------------------------------------------------------------------ */

const INITIAL_TAGS = ['design', 'frontend', 'urgent', 'q4'];

export function RemovedTriggerInDrawer() {
  const [open, setOpen] = useState(false);
  const [tags, setTags] = useState(INITIAL_TAGS);
  const [pending, setPending] = useState<string | null>(null);

  return (
    <div className="scenario-body">
      <div className="chip-row" aria-label="Current tags">
        {tags.map((t) => (
          <span key={t} className="chip">
            #{t}
          </span>
        ))}
      </div>
      <button className="btn" data-testid="open-tags" onClick={() => setOpen(true)}>
        Manage tags
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        variant="drawer"
        placement="right"
        aria-labelledby="tags-title"
        data-testid="tags-drawer"
      >
        <header className="sheet-header">
          <div>
            <p className="kicker">Drawer</p>
            <h2 id="tags-title">Tags</h2>
          </div>
          <DialogClose className="icon-btn" aria-label="Close tags" data-testid="tags-close">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </DialogClose>
        </header>
        <p className="muted">
          No <code>fallbackFocus</code> here. When a tag’s button is removed, focus goes to the drawer underneath: its
          first focusable element.
        </p>
        <ul className="tag-list">
          {tags.map((t) => (
            <li key={t}>
              <span className="chip">#{t}</span>
              <button className="btn small" data-testid={`tag-remove-${t}`} onClick={() => setPending(t)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
        {tags.length < INITIAL_TAGS.length && (
          <button className="link" onClick={() => setTags(INITIAL_TAGS)}>
            Restore all tags
          </button>
        )}
        <LayerTag />
        <Dialog
          open={pending !== null}
          onClose={() => setPending(null)}
          aria-label="Confirm tag removal"
          data-testid="tag-confirm"
        >
          <h2>
            Remove <span className="chip">#{pending}</span>?
          </h2>
          <div className="actions">
            <DialogClose className="btn">Cancel</DialogClose>
            <button
              className="btn danger"
              data-testid="tag-confirm-yes"
              onClick={() => {
                setTags((list) => list.filter((t) => t !== pending));
                setPending(null);
              }}
            >
              Remove
            </button>
          </div>
          <LayerTag />
        </Dialog>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* 4. Dismissal policies                                                    */
/* ------------------------------------------------------------------------ */

export function DismissibleDrawer() {
  const [open, setOpen] = useState(false);
  const [escape, setEscape] = useState(true);
  const [backdrop, setBackdrop] = useState(true);
  const [draft, setDraft] = useState('');
  const [last, setLast] = useState<string | null>(null);
  const dirty = draft.length > 0;

  return (
    <div className="scenario-body">
      <div className="switches">
        <Switch checked={escape} onChange={setEscape} testId="toggle-escape" label="Close on Escape" />
        <Switch checked={backdrop} onChange={setBackdrop} testId="toggle-backdrop" label="Close on backdrop click" />
      </div>
      <div className="row">
        <button className="btn" data-testid="open-notes" onClick={() => setOpen(true)}>
          Open notes drawer
        </button>
        {last && (
          <span className="reason" data-testid="last-reason">
            closed by <code>{last}</code>
          </span>
        )}
      </div>

      <Dialog
        open={open}
        onClose={(reason) => {
          setLast(reason);
          setOpen(false);
        }}
        closeOnEscape={escape && !dirty}
        closeOnBackdrop={backdrop && !dirty}
        variant="drawer"
        placement="left"
        aria-labelledby="notes-title"
        data-testid="notes-drawer"
      >
        <Header id="notes-title" title="Notes" kicker="Drawer · left" />
        <label className="field">
          Draft
          <textarea
            rows={6}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type anything. While there are unsaved changes, Escape and backdrop clicks stop closing the drawer."
            data-testid="notes-draft"
          />
        </label>
        <dl className="policy">
          <div>
            <dt>Escape</dt>
            <dd className={escape && !dirty ? 'yes' : 'no'}>{escape && !dirty ? 'closes' : 'swallowed'}</dd>
          </div>
          <div>
            <dt>Backdrop</dt>
            <dd className={backdrop && !dirty ? 'yes' : 'no'}>{backdrop && !dirty ? 'closes' : 'ignored'}</dd>
          </div>
          <div>
            <dt>Close button</dt>
            <dd className="yes">always closes</dd>
          </div>
        </dl>
        <div className="actions">
          <button className="btn ghost" onClick={() => setDraft('')} disabled={!dirty}>
            Discard draft
          </button>
          <DialogClose className="btn primary">Done</DialogClose>
        </div>
      </Dialog>
    </div>
  );
}

function Switch({
  checked,
  onChange,
  label,
  testId,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  testId: string;
}) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} data-testid={testId} />
      <span className="track" aria-hidden="true">
        <span className="thumb" />
      </span>
      {label}
    </label>
  );
}

/* ------------------------------------------------------------------------ */
/* 5. Arbitrarily deep                                                      */
/* ------------------------------------------------------------------------ */

function Level({ level }: { level: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={level === 0 ? 'btn' : 'btn primary'} data-testid={`open-level-${level + 1}`} onClick={() => setOpen(true)}>
        Open level {level + 1}
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        aria-label={`Level ${level + 1}`}
        data-testid={`level-${level + 1}`}
        style={{ ['--tilt' as string]: `${((level % 3) - 1) * 0.6}deg` }}
        className="tilted"
      >
        <p className="kicker">Modal</p>
        <h2>Level {level + 1}</h2>
        <p className="muted">
          <kbd>Esc</kbd> closes only this layer, and focus goes back to the button that opened it.
        </p>
        <div className="actions">
          <DialogClose className="btn ghost">Close</DialogClose>
          <Level level={level + 1} />
        </div>
        <LayerTag />
      </Dialog>
    </>
  );
}

export function DeepStack() {
  return (
    <div className="scenario-body">
      <Level level={0} />
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* 6. Drawer placements                                                     */
/* ------------------------------------------------------------------------ */

const SIDES: DrawerPlacement[] = ['left', 'top', 'bottom', 'right'];

export function Placements() {
  const [side, setSide] = useState<DrawerPlacement | null>(null);
  const [shown, setShown] = useState<DrawerPlacement>('right');
  return (
    <div className="scenario-body">
      <div className="compass" role="group" aria-label="Open a drawer from">
        {SIDES.map((s) => (
          <button
            key={s}
            className={`btn small compass-${s}`}
            data-testid={`placement-${s}`}
            onClick={() => {
              setShown(s);
              setSide(s);
            }}
          >
            {s}
          </button>
        ))}
        <span className="compass-core" aria-hidden="true" />
      </div>
      <Dialog
        open={side !== null}
        onClose={() => setSide(null)}
        variant="drawer"
        placement={shown}
        aria-labelledby="placement-title"
        data-testid="placement-drawer"
      >
        <Header id="placement-title" title={`From the ${shown}`} kicker={`placement="${shown}"`} />
        <p className="muted">Same component, same focus rules. Only data attributes change, so styling is yours.</p>
        <LayerTag />
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* 7. Custom focus targets                                                  */
/* ------------------------------------------------------------------------ */

export function CustomTargets() {
  const [open, setOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const email = useRef<HTMLInputElement>(null);
  return (
    <div className="scenario-body">
      <label className="field compact">
        Search people
        <input ref={search} placeholder="Focus lands here after inviting" data-testid="search" />
      </label>
      <button className="btn" data-testid="open-invite" onClick={() => setOpen(true)}>
        Invite someone
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        initialFocus={email}
        returnFocus={search}
        aria-labelledby="invite-title"
        data-testid="invite"
      >
        <Header id="invite-title" title="Invite a teammate" kicker="initialFocus + returnFocus" />
        <label className="field">
          Name
          <input placeholder="Optional" />
        </label>
        <label className="field">
          Email
          <input ref={email} type="email" placeholder="ada@example.com" data-testid="invite-email" />
        </label>
        <div className="actions">
          <DialogClose className="btn primary">Send invite</DialogClose>
        </div>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Live views                                                               */
/* ------------------------------------------------------------------------ */

export interface RestoreEntry {
  n: number;
  source: string;
  label: string;
  element: HTMLElement | null;
}

/** Keep a manual popover in the browser top layer, above any open dialog. */
function useTopLayer(ref: React.RefObject<HTMLElement | null>, deps: unknown[]) {
  useLayoutEffect(() => {
    const el = ref.current as (HTMLElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
    if (!el?.showPopover) return;
    try {
      if (el.matches(':popover-open')) el.hidePopover?.();
      el.showPopover();
    } catch {
      /* popover unsupported: element stays in normal flow */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Live view of the stack, drawn as a little tower of sheets. */
export function StackInspector({ lastRestore }: { lastRestore: RestoreEntry | null }) {
  const { layers } = useDialogStack();
  const ref = useRef<HTMLDivElement>(null);
  useTopLayer(ref, [layers, lastRestore]);

  return (
    <aside ref={ref} popover="manual" className="inspector" data-testid="inspector" aria-label="Live dialog stack">
      <div className="inspector-title">
        <span>Live stack</span>
        <span className="pill">{layers.length} open</span>
      </div>
      <div className="tower" aria-hidden="true">
        <div className="sheet-mini base">page</div>
        {layers.map((l, i) => (
          <div
            key={l.id}
            className={`sheet-mini${i === layers.length - 1 ? ' top' : ''}`}
            style={{ ['--i' as string]: i + 1 }}
          >
            <b>{i + 1}</b> {describe(l.opener)}
          </div>
        ))}
      </div>
      <p className="inspector-line">
        {layers.length === 0 ? (
          'Open any demo. Each layer remembers its opener.'
        ) : (
          <>
            Top layer was opened by <code>{describe(layers[layers.length - 1].opener)}</code>
          </>
        )}
      </p>
      {lastRestore && (
        <p className="inspector-line restore" data-testid="last-restore" data-source={lastRestore.source}>
          Focus → <code>{lastRestore.label}</code> <span className="pill src">{lastRestore.source}</span>
        </p>
      )}
    </aside>
  );
}

/** A ring that glides to wherever focus was restored. Pure decoration. */
export function FocusTrail({ restore }: { restore: RestoreEntry | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const el = restore?.element;
    if (!el || !el.isConnected) return setBox(null);
    const r = el.getBoundingClientRect();
    setBox({ top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12 });
  }, [restore]);

  useTopLayer(ref, [box]);

  return (
    <div
      ref={ref}
      popover="manual"
      aria-hidden="true"
      className={box ? 'focus-trail show' : 'focus-trail'}
      key={restore?.n}
      style={box ?? undefined}
    >
      {restore && <span>{restore.source}</span>}
    </div>
  );
}

export function describe(el: Element | null): string {
  if (!el) return 'nothing';
  const text = el.textContent?.trim().replace(/\s+/g, ' ').slice(0, 22);
  return text ? `“${text}”` : `<${el.tagName.toLowerCase()}>`;
}
