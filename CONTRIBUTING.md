# Contributing to Tatimer

Round timer for combat-sport gyms, shown on a TV through a Fire TV Stick, driven
by the remote, fully offline. React + TypeScript + Vite + MUI, packaged as an
Android APK with Capacitor.

- How branding works: `brand/README.md`.

## Rules

- **No gym-specific references in the repository.** Name, logo, color and
  presets come only from the git-ignored `brand/brand.json` via `src/brand.ts`.
  Never commit logos or files generated from them (Android icons, splash,
  banner: they are git-ignored too).
- **Everything in the repo is in English** (code, comments, docs, tests, error
  messages, commit messages). The only exception is UI text.
- **UI text lives only in the translation files** (`src/i18n/it.ts` defines the
  keys, `en.ts` must match; Italian is the default). Never inline UI strings in
  components, including button labels and key hints.
- **Icons come from `@mui/icons-material`, TwoTone variant only** (e.g.
  `PlayArrowTwoTone`), sized with the stage unit. Never use unicode glyphs as
  icons.
- **File names are kebab-case** (`timer-screen.tsx`, `use-timer.ts`). Keep few
  files: small helpers and sub-components live next to their only user. Screens
  live in `src/screens/<screen>/`, shared components in `src/ui/`.
- **Comment the why, not the what.** No comments that restate the code.
- **Prefer established libraries** over hand-written implementations; check npm
  first.
- **Styles live in the theme** (`src/ui/theme.ts`): colors, button looks (via
  `data-tone` and `aria-pressed`), the stage unit. Components keep only layout.
- **Colors must work in both themes**: use `COLORS` (CSS variables switched by
  the dark and light palettes) or the MUI palette, never hard-coded values.
- **Sizes use the stage unit**: `u(n)` (1% of the stage height) for sizes and
  fonts, plain numbers for spacing (`p: 2` = `u(2)` through theme spacing).
  Never `px`, `vh` or `vw`.
- **Large landscape screens only**: everything lives on a 16:9 stage
  (letterboxed elsewhere). No phone, portrait or touch layouts; every screen
  shows its remote key legend.
- **Timer logic stays pure** in `src/core/engine.ts`: time comes from the
  caller, elapsed time is computed from timestamps. Cover changes with tests in
  `src/core/*.test.ts`.
- **Focus and OK** are handled by `@noriginmedia/norigin-spatial-navigation`
  through `TvButton`. Screen-level keys (play/pause, seek, menu, back) go
  through `useRemote` in `src/remote.ts`.
- Phase colors are fixed (`src/ui/theme.ts`) and never depend on the brand.

## Commands

- `npm run dev` · `npm test` · `npm run lint` · `npm run format` ·
  `npm run build`
- Run `npm run lint` before committing: ESLint, markdownlint
  (`.markdownlint-cli2.jsonc`) and Prettier (`prettier.config.js`) must all
  pass.
- `npm run android:apk` builds the debug APK. Gradle 8.14 needs a JDK ≤ 24 in
  `JAVA_HOME` (Android Studio bundles 25).
