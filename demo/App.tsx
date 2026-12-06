import { type ReactNode, useState } from 'react';
import { Braces, Flag, Layers, Shield, SquareStack, Undo2, type LucideIcon } from 'lucide-react';
import { DialogStackProvider, useDialogStack } from '../src';
import {
  CustomTargets,
  DeepStack,
  DismissibleDrawer,
  FocusTrail,
  NestedConfirmation,
  Placements,
  RemovedTrigger,
  RemovedTriggerInDrawer,
  type RestoreEntry,
  StackInspector,
  describe,
} from './scenarios';
import { SNIPPETS } from './snippets';

const REPO = 'https://github.com/afshinhaghighat/dialog-stack';
const DOCS = `${REPO}/tree/main/docs`;
const NPM = 'https://www.npmjs.com/package/@afshinhaghighat/dialog-stack';
const INSTALL = 'npm install @afshinhaghighat/dialog-stack';

export function App() {
  const [lastRestore, setLastRestore] = useState<RestoreEntry | null>(null);

  return (
    <DialogStackProvider
      fallbackFocus="#main"
      onFocusRestored={({ element, source }) =>
        setLastRestore((prev) => ({ n: (prev?.n ?? 0) + 1, source, element, label: describe(element) }))
      }
    >
      <a className="skip" href="#main">
        Skip to the playground
      </a>

      <nav className="top-nav" aria-label="Site">
        <a className="brand" href="#top">
          <Logo />
          dialog-stack
        </a>
        <span className="spacer" />
        <a href="#playground">Playground</a>
        <a href={DOCS}>Docs</a>
        <a href="./storybook/">Storybook</a>
        <a href={NPM}>npm</a>
        <a className="gh" href={REPO}>
          <GitHubIcon /> GitHub
        </a>
      </nav>

      <Hero />

      <main id="main" tabIndex={-1}>
        <Features />

        <section id="playground" className="section" aria-labelledby="playground-title">
          <div className="section-head">
            <p className="eyebrow">Playground</p>
            <h2 id="playground-title">Every capability, live</h2>
            <p className="muted">
              Use the mouse or only the keyboard: <kbd>Tab</kbd> to a button, <kbd>Enter</kbd> to open, <kbd>Esc</kbd>{' '}
              to close. The panel in the corner shows the stack, and a ring marks where focus lands on every close.
            </p>
          </div>

          <div className="grid">
            <Scenario n={1} title="Drawer, then confirmation" code="nested" tags={['nesting', 'Escape']} wide
              text="Escape closes the confirmation only. Focus returns to “Delete project…” inside the drawer, then to “Edit project” on the page.">
              <NestedConfirmation />
            </Scenario>
            <Scenario n={2} title="The opener disappears" code="removed" tags={['fallbackFocus']}
              text="Removing a member also removes the button that opened the dialog. Focus moves to the list heading, the dialog’s fallbackFocus.">
              <RemovedTrigger />
            </Scenario>
            <Scenario n={3} title="Falls back to the parent layer" code="parent" tags={['parent layer']}
              text="Same situation inside a drawer, with no explicit fallback. Focus goes back into the drawer underneath.">
              <RemovedTriggerInDrawer />
            </Scenario>
            <Scenario n={4} title="Dismissal policies" code="policies" tags={['closeOnEscape', 'closeOnBackdrop']}
              text="Switch Escape and backdrop dismissal on or off. Typing a draft blocks both until it is discarded. A blocked Escape never leaks to the layer below.">
              <DismissibleDrawer />
            </Scenario>
            <Scenario n={5} title="Custom focus targets" code="targets" tags={['initialFocus', 'returnFocus']}
              text="Open with focus on the email field, and return it to the search box instead of the button.">
              <CustomTargets />
            </Scenario>
            <Scenario n={6} title="Four drawer edges" code="placements" tags={['variant', 'placement']}
              text="Drawers from any side. Placement is just a data attribute for your styles.">
              <Placements />
            </Scenario>
            <Scenario n={7} title="As deep as you need" code="deep" tags={['recursion']}
              text="Each level is a plain <Dialog> rendered inside the previous one. Unwind it one Escape at a time.">
              <DeepStack />
            </Scenario>
          </div>
        </section>

        <FallbackChain active={lastRestore?.source ?? null} />
        <Matrix />
        <Api />
      </main>

      <footer className="footer">
        <Logo />
        <p>
          MIT © <a href="https://afshin.dev">Afshin Haghighatnia</a> · <a href={REPO}>Source</a> · <a href={DOCS}>Docs</a> ·{' '}
          <a href={`${REPO}/blob/main/CHANGELOG.md`}>Changelog</a> · Icons by <a href="https://lucide.dev">Lucide</a>
        </p>
      </footer>

      <StackInspector lastRestore={lastRestore} />
      <FocusTrail restore={lastRestore} />
    </DialogStackProvider>
  );
}

/* ------------------------------------------------------------------------ */

function Hero() {
  const { depth } = useDialogStack();
  const [copied, setCopied] = useState(false);
  return (
    <header id="top" className="hero">
      <div className="hero-copy">
        <p className="eyebrow">React · native &lt;dialog&gt; · ~3 kB</p>
        <h1>
          Layers that close <em>one at a time.</em>
          <br />
          Focus that finds its way <em>home.</em>
        </h1>
        <p className="lede">
          dialog-stack handles nested modals and drawers on top of the browser’s own <code>&lt;dialog&gt;</code>. Open
          a drawer, then a confirmation, press Escape: only the confirmation closes, and focus lands back on the button
          that opened it. If that button is gone, focus goes to a fallback you choose.
        </p>
        <div className="hero-actions">
          <button
            className="install"
            onClick={() => {
              navigator.clipboard?.writeText(INSTALL).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              });
            }}
            aria-label="Copy install command"
          >
            <span className="prompt">$</span> <span className="cmd">{INSTALL}</span>
            <span className="copy">{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <a className="btn primary big" href="#playground">
            Try the playground
          </a>
        </div>
      </div>
      <div className="hero-art" aria-hidden="true" data-depth={Math.min(depth, 3)}>
        <div className="art-sheet s0">
          <span className="art-bar" />
          <span className="art-line" />
          <span className="art-line short" />
          <span className="art-btn">Edit project</span>
        </div>
        <div className="art-sheet s1">
          <span className="art-label">Drawer</span>
          <span className="art-line" />
          <span className="art-line" />
          <span className="art-btn danger">Delete…</span>
        </div>
        <div className="art-sheet s2">
          <span className="art-label">Confirm</span>
          <span className="art-line short" />
          <span className="art-keys">
            <kbd>Esc</kbd>
          </span>
        </div>
        <span className="art-ring" />
        <p className="art-caption">{depth === 0 ? 'Animation loops until you open a real layer' : `${depth} real layer${depth > 1 ? 's' : ''} open`}</p>
      </div>
    </header>
  );
}

const FEATURES: Array<{ icon: LucideIcon; title: string; text: string }> = [
  { icon: Layers, title: 'One Escape, one layer', text: 'Only the top layer hears Escape. A layer that refuses it swallows it.' },
  { icon: Undo2, title: 'Focus goes home', text: 'Each layer remembers its opener, even on Safari, and returns focus to it.' },
  { icon: Flag, title: 'Fallbacks that hold', text: 'Opener deleted, disabled or hidden? A documented chain picks the next best target.' },
  { icon: Shield, title: 'Policies per layer', text: 'Escape and backdrop dismissal per dialog, live, with the reason passed to onClose.' },
  { icon: SquareStack, title: 'Native <dialog>', text: 'showModal() gives you the top layer, inert background and focus trap for free.' },
  { icon: Braces, title: 'Framework-agnostic core', text: 'React components on top of a tiny store you can use from any framework.' },
];

function Features() {
  return (
    <section className="features" aria-label="Features">
      {FEATURES.map((f) => (
        <article key={f.title} className="feature">
          <span className="feature-icon" aria-hidden="true">
            <f.icon size={20} />
          </span>
          <h3>{f.title}</h3>
          <p>{f.text}</p>
        </article>
      ))}
    </section>
  );
}

function Scenario({
  n,
  title,
  text,
  code,
  tags,
  wide,
  children,
}: {
  n: number;
  title: string;
  text: string;
  code: string;
  tags: string[];
  wide?: boolean;
  children: ReactNode;
}) {
  const [showCode, setShowCode] = useState(false);
  return (
    <section className={`card${wide ? ' wide' : ''}`} aria-labelledby={`scenario-${n}`}>
      <div className="card-top">
        <span className="card-n">{String(n).padStart(2, '0')}</span>
        <div className="tags">
          {tags.map((t) => (
            <code key={t}>{t}</code>
          ))}
        </div>
        <button className="code-toggle" aria-pressed={showCode} onClick={() => setShowCode((v) => !v)}>
          {showCode ? 'Demo' : 'Code'}
        </button>
      </div>
      <h3 id={`scenario-${n}`}>{title}</h3>
      <p className="muted">{text}</p>
      {showCode ? (
        <pre className="code">
          <code>{SNIPPETS[code]}</code>
        </pre>
      ) : (
        children
      )}
    </section>
  );
}

const CHAIN: Array<{ id: string; title: string; text: string }> = [
  { id: 'return-focus', title: 'returnFocus', text: 'Explicit target on the closing dialog' },
  { id: 'opener', title: 'Opener', text: 'Element focused or pressed when it opened' },
  { id: 'layer-fallback', title: 'fallbackFocus', text: 'The closing dialog’s own fallback' },
  { id: 'inherited', title: 'Inherited', text: 'Openers of parents that closed underneath' },
  { id: 'parent-layer', title: 'Parent layer', text: 'Its fallback, first focusable, or itself' },
  { id: 'stack-fallback', title: 'Provider', text: 'The app-wide fallbackFocus' },
];

function FallbackChain({ active }: { active: string | null }) {
  return (
    <section className="section" aria-labelledby="chain-title">
      <div className="section-head">
        <p className="eyebrow">Focus lifecycle</p>
        <h2 id="chain-title">Where focus goes when a layer closes</h2>
        <p className="muted">
          The stack tries each step in order and uses the first element that can still take focus. The step used by the
          last close in the playground lights up.
        </p>
      </div>
      <ol className="chain">
        {CHAIN.map((s, i) => (
          <li key={s.id} className={active === s.id ? 'active' : undefined} data-step={s.id}>
            <span className="chain-n">{i + 1}</span>
            <strong>{s.title}</strong>
            <span>{s.text}</span>
          </li>
        ))}
      </ol>
      <p className="muted small">
        Full diagram in <a href={`${DOCS}/focus-lifecycle.md`}>docs/focus-lifecycle.md</a>.
      </p>
    </section>
  );
}

function Matrix() {
  const rows: Array<[string, string, string, string]> = [
    ['Esc key', 'top layer only', 'closeOnEscape', '“escape”'],
    ['Backdrop click', 'top layer only', 'closeOnBackdrop', '“backdrop”'],
    ['Android back / cancel', 'top layer only', 'closeOnEscape', '“escape”'],
    ['<DialogClose>', 'its own dialog', 'always closes', '“close-button”'],
    ['dismissTop()', 'top layer', 'policy for escape/backdrop', '“programmatic”'],
  ];
  return (
    <section className="section" aria-labelledby="matrix-title">
      <div className="section-head">
        <p className="eyebrow">Dismissal matrix</p>
        <h2 id="matrix-title">Who can close what</h2>
      </div>
      <div className="table-wrap">
        <table className="matrix">
          <thead>
            <tr>
              <th scope="col">Gesture</th>
              <th scope="col">Goes to</th>
              <th scope="col">Blocked by</th>
              <th scope="col">onClose reason</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                <th scope="row">{r[0]}</th>
                <td>{r[1]}</td>
                <td>
                  <code>{r[2]}</code>
                </td>
                <td>{r[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">
        Every case, including unmounts and same-tick reopen, in{' '}
        <a href={`${DOCS}/dismissal-matrix.md`}>docs/dismissal-matrix.md</a>.
      </p>
    </section>
  );
}

function Api() {
  return (
    <section className="section" aria-labelledby="api-title">
      <div className="section-head">
        <p className="eyebrow">API</p>
        <h2 id="api-title">Small surface, typed end to end</h2>
      </div>
      <div className="api-grid">
        <figure>
          <figcaption>Quick start</figcaption>
          <pre className="code">
            <code>{SNIPPETS.quickstart}</code>
          </pre>
        </figure>
        <div className="api-side">
          <figure>
            <figcaption>Hooks</figcaption>
            <pre className="code">
              <code>{SNIPPETS.hooks}</code>
            </pre>
          </figure>
          <figure>
            <figcaption>Core, no React</figcaption>
            <pre className="code">
              <code>{SNIPPETS.core}</code>
            </pre>
          </figure>
        </div>
      </div>
      <p className="center">
        <a className="btn big" href={`${DOCS}/api.md`}>
          Read the API reference
        </a>
      </p>
    </section>
  );
}

function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
      <rect x="3" y="11" width="18" height="16" rx="3.5" fill="var(--paper-3)" stroke="var(--ink)" strokeWidth="1.6" />
      <rect x="11" y="5" width="18" height="16" rx="3.5" fill="var(--accent)" stroke="var(--ink)" strokeWidth="1.6" />
      <circle cx="20" cy="13" r="2.4" fill="var(--paper)" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
