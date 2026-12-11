# Changelog

All notable changes to this project are recorded here, one entry per release. Versions follow [Semantic Versioning](https://semver.org): fixes are patch releases and new features are minor releases. While the version is 0.x, breaking changes bump the minor version and are marked **Breaking:**. How releases are made is described in [RELEASING.md](RELEASING.md).

## [0.1.1](https://github.com/afshinhaghighat/dialog-stack/releases/tag/v0.1.1) - 2026-12-11

### Fixes and improvements

- Demo: refreshed color palette and typography (violet and lilac with DM Sans). ([#12](https://github.com/afshinhaghighat/dialog-stack/pull/12))

## [0.1.0](https://github.com/afshinhaghighat/dialog-stack/releases/tag/v0.1.0) - 2026-12-03

### Added

- `<DialogStackProvider>`, `<Dialog>` and `<DialogClose>` built on native `<dialog>` and `showModal()`.
- `useDialogStack()` and `useDialogLayer()` hooks.
- Framework-agnostic core, `createDialogStack()`, exported from the package root and from `/core`.
- Opener capture, including the last pressed element on Safari, where buttons don't take focus on click.
- Focus restoration chain: `returnFocus` → opener → `fallbackFocus` → inherited openers → parent layer → provider `fallbackFocus`.
- Per-layer `closeOnEscape` and `closeOnBackdrop` policies; a refused Escape is swallowed instead of reaching lower layers.
- `onClose(reason)` with `'escape' | 'backdrop' | 'close-button' | 'programmatic'`.
- `initialFocus` and `returnFocus` props, and `onFocusRestored` for tests and analytics.
- Scroll lock while layers are open (`lockScroll`).
- Drawer variant with `left`, `right`, `top` and `bottom` placements.
- Optional `styles.css` themed with custom properties.
- Docs: API reference, focus lifecycle, dismissal matrix. Demo site, Storybook and a minimal example app.
