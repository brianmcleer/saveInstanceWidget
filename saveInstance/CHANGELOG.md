# Changelog

Newest first. Every release bumps `manifest.json` and `package.json` together.

## 2.1.5 (2026-12-04)

- Esri check (Maps SDK for JavaScript 5.2, Experience Builder 1.22). Loading a saved view now follows Esri's guidance on cancelling map navigation: `goTo` gets an `AbortSignal`, a second load cancels the first, and closing the widget cancels whatever is still moving the map. A cancelled or interrupted `goTo` (`AbortError`, `view:goto-interrupted`) no longer shows "could not be fully loaded" or sends an error to telemetry, and the cancelled load no longer clears the newer load's spinner.
- Reduced motion: when the person has reduced motion turned on, `goTo` runs with `animate: false`. The SDK already reduces this in 2D maps; this covers 3D scenes too.
- No more hard-coded English where the person reads it: the Download all file name, the import prompt that lists several existing names (now joined the way the app's language joins a list, with a new `replaceConfirmMany` string), and the action reference rows (five new `legend*` strings instead of "Load “…” onto the map"). The 8 new strings fall back to English in the other locales until the translation kit is run.
- New `src/runtime/navigation.ts` and `src/runtime/list-names.ts` (pure helpers), `tests/navigation.cjs` (8 checks) and `tests/strings.cjs` (4 checks, including that every key `widget.tsx` asks for exists). Run with `node tests/navigation.cjs` and `node tests/strings.cjs`.
- New `docs/esri-guidance.md`: Esri's guidance point by point, what the widget does, and how it was checked.
- `package-lock.json` version brought in line with `manifest.json` and `package.json` (it still said 2.0.0).

## 2.1.4 (2026-09-18)

- Settings: a **Show help guide** option. Turn it off and the question-mark button and the first-run hint both disappear; the guide itself is untouched. Undefined means on, so apps configured before this release keep their help button.

## 2.1.3 (2026-09-18)

- Security: the beacon's session id now falls back to `crypto.getRandomValues` and then to a clock value instead of `Math.random`, which CodeQL flags as insecure randomness (shared beacon 1.1.1). The id only groups one page load's events; it is never a secret or a credential.
- Build: `tsconfig.json` is `jsx: react-jsx` with `jsxImportSource: @emotion/react`, matching the Experience Builder client. ts-loader reads the widget tsconfig, and the previous classic `jsx: react` setting made the settings panel and runtime fail with "Cannot convert undefined or null to object" after a full rebuild. No functional change.

## 2.1.2 (2026-09-18)

- Added: anonymous usage and error telemetry (shared beacon module; off unless the portal publishes an exb-beacon-sink table; telemetry: false in config disables it).

## 2.1.1 (2026-09-17)

- Packaging: the Visual Studio editor shims are no longer in the release zip. `publish.ps1` strips them from a staging copy (`$ReleaseOnlyExclude`) and refuses to zip if any ambient `declare module` of react, jimu or esri survives. The shims stay in the GitHub repo; clone users delete them before building.

## Earlier releases

See the GitHub releases page and the changelog section of the README, if any.
