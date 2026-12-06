# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Demo: refreshed color palette and typography (violet and lilac with DM Sans).
- Demo: icons now come from Lucide.

## [0.1.0] - 2026-12-03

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

[Unreleased]: https://github.com/afshinhaghighat/dialog-stack/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/afshinhaghighat/dialog-stack/releases/tag/v0.1.0
