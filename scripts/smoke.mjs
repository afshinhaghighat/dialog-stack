#!/usr/bin/env node
/**
 * Install smoke test: pack the library, install the tarball into a brand-new
 * consumer project outside this repo, then
 *   1. type-check a TSX file that uses the public API (strict mode),
 *   2. import it from ESM and CommonJS and server-render a dialog stack,
 *   3. check that the optional stylesheet resolves.
 * Run with: npm run build && npm run smoke
 */
import { execSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
const step = (msg) => console.log(`\n▶ ${msg}`);

step('Packing');
const tarball = join(root, run('npm pack --silent', root).split('\n').pop());
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
console.log(`  ${tarball}`);

const dir = mkdtempSync(join(tmpdir(), 'dialog-stack-consumer-'));
step(`Creating clean consumer in ${dir}`);
writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'consumer', private: true, type: 'module' }, null, 2));
run(`npm install --no-audit --no-fund --silent ${tarball} react@19 react-dom@19 typescript@5 @types/react@19 @types/react-dom@19`, dir);

writeFileSync(
  join(dir, 'tsconfig.json'),
  JSON.stringify({
    compilerOptions: { strict: true, jsx: 'react-jsx', module: 'NodeNext', moduleResolution: 'NodeNext', target: 'ES2022', noEmit: true, skipLibCheck: false, lib: ['ES2022', 'DOM'] },
    include: ['app.tsx'],
  }),
);
writeFileSync(
  join(dir, 'app.tsx'),
  `import { useRef, useState } from 'react';
import { DialogStackProvider, Dialog, DialogClose, useDialogStack, useDialogLayer, type DismissReason, type FocusTarget } from '${pkg.name}';
import { createDialogStack, type DialogStack } from '${pkg.name}/core';

export function App() {
  const [open, setOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const fallback: FocusTarget = heading;
  const stack: DialogStack = createDialogStack();
  const { depth } = useDialogStack();
  return (
    <DialogStackProvider stack={stack} fallbackFocus="#main" onFocusRestored={(i) => console.log(i.source)}>
      <h1 ref={heading} tabIndex={-1}>{depth}</h1>
      <Dialog open={open} onClose={(r: DismissReason) => setOpen(r === 'programmatic')} fallbackFocus={fallback} variant="drawer" placement="left">
        <Inner />
        <DialogClose>Close</DialogClose>
      </Dialog>
    </DialogStackProvider>
  );
}
function Inner() {
  const { isTop, close } = useDialogLayer();
  return <button onClick={() => close()}>{String(isTop)}</button>;
}
`,
);

step('Type-checking consumer (strict, NodeNext)');
run('npx tsc -p .', dir);
console.log('  ok');

step('ESM import + server render');
writeFileSync(
  join(dir, 'esm.mjs'),
  `import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { DialogStackProvider, Dialog, createDialogStack } from '${pkg.name}';
import * as core from '${pkg.name}/core';
if (typeof core.createDialogStack !== 'function') throw new Error('core export missing');
const html = renderToString(h(DialogStackProvider, null, h('p', null, 'hello'), h(Dialog, { open: false, onClose() {} })));
if (!html.includes('hello')) throw new Error('render failed: ' + html);
const s = createDialogStack({ document: undefined });
console.log('  rendered:', html, '| layers:', s.layers().length);
`,
);
console.log(run('node esm.mjs', dir));

step('CommonJS require');
writeFileSync(
  join(dir, 'cjs.cjs'),
  `const lib = require('${pkg.name}');
const core = require('${pkg.name}/core');
for (const k of ['DialogStackProvider', 'Dialog', 'DialogClose', 'useDialogStack', 'useDialogLayer', 'createDialogStack']) {
  if (!lib[k]) throw new Error('missing export ' + k);
}
if (!core.createDialogStack) throw new Error('missing core export');
console.log('  exports:', Object.keys(lib).sort().join(', '));
require.resolve('${pkg.name}/styles.css');
console.log('  styles.css resolves');
`,
);
console.log(run('node cjs.cjs', dir));

rmSync(dir, { recursive: true, force: true });
rmSync(tarball, { force: true });
console.log('\n✔ Smoke test passed');
