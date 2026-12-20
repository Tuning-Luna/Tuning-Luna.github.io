# AGENTS.md

Guidance for AI coding agents working in this repository (Claude Code, Codex, Cursor, …).

## Project

Tuning-Luna's personal homepage — a static single-page site served from GitHub Pages at <https://tuning-luna.github.io/>. Built with **React 19 + Vite 8 + TypeScript 6**, styled with **Material Design 3** design tokens plus **Glassmorphism** surfaces, and bilingual (Chinese & English). There is no runtime backend; all content is static data + i18n.

## Commands

```sh
npm run dev          # Vite dev server
npm run build        # typecheck (tsc -b) then production build to dist/
npm run typecheck    # TypeScript only
npm run lint         # ESLint
npm run check:i18n   # en/zh locale key parity + project description key check
npm run stats:fetch  # regenerate stats.ts + contributions.ts + repoStats.ts (needs gh auth)
npm run preview      # serve the built dist/
npm run theme:gen    # regenerate src/theme/colors.css from a seed color (default #18F741; override: SEED_COLOR=#hex)
```

- There are **no tests**. Verification is `lint` + `typecheck` (part of `build`) + `check:i18n` + a manual visual check in the dev server.
- CI (`.github/workflows/deploy.yml`) runs `lint`, `check:i18n`, and `build`, then deploys `dist/` to GitHub Pages. `dist/` is gitignored (build artifact). **Every run — push to `main`, weekly schedule (Sunday 16:23 UTC), or manual dispatch — first refreshes the stats snapshots** via `npm run stats:fetch` (workflow `GITHUB_TOKEN`, no secrets needed) and pushes them back to `main` as `github-actions[bot]` with `[skip ci]` when they changed; a rejected push is non-fatal (build uses the refreshed working tree). Pushes made with `GITHUB_TOKEN` don't re-trigger workflows, so there is no loop.

## Architecture

### i18n-first content
All user-facing text lives in `src/i18n/locales/en.ts` and `src/i18n/locales/zh.ts` as nested TS objects with **mirrored keys**. Components never hardcode display strings. `src/data/projects.ts` stores only structured facts; each project's description lives under `projects.items.<id>` in the locale files. Adding a label or project means adding keys to **both** locales — `check:i18n` (run in CI) fails on any mismatch. On a first visit the browser language picks the locale (any `zh*` tag → Chinese, otherwise English); a saved `tuning-luna-lang` choice always wins, and English is the fallback.

### Static data snapshots
Two kinds, kept apart on purpose. **Generated** — rewritten in place by `npm run stats:fetch` (scripts/fetch-stats.mts), never edit by hand: `src/data/stats.ts` (account stats), `src/data/contributions.ts` (12-month contribution calendar) and `src/data/repoStats.ts` (per-repository stars/forks/language/archived). **Hand-maintained**: `src/data/profile.ts` for URLs/bio, and `src/data/projects.ts`, which only chooses *which* repositories are listed and joins them with `repoStats.ts` — so the numbers on the project cards come from the API instead of a hand-typed copy that drifts. That join is type-checked (`projects.ts` keeps each `name` a literal via `as const satisfies`), so curating a repository the snapshot does not contain is a `tsc -b` failure rather than a card that renders without stats. Intentionally not live — the site has no runtime backend. Forks are excluded everywhere; `repoStats.ts` additionally filters out private repositories, because it is committed to a public repo. The footer's snapshot note interpolates `snapshotDate` from `stats.ts`, so regenerating needs no locale edits.

### Design system (M3 tokens)
- `src/theme/tokens.css` — static M3 spec tokens: type scale, shape, elevation, spacing, motion, plus the glassmorphism tokens (`--md-glass-*`: blur, saturate, opacity, border, highlight).
- `src/theme/colors.css` — **auto-generated** M3 color roles (light + dark) from a seed color by `scripts/gen-theme.mjs` (via `@material/material-color-utilities`). Do not edit by hand — change the seed and run `npm run theme:gen`, then commit.
- `src/theme/base.css` — reset, base styles, fixed blurred `.site-bg`, scrollbar.
- `src/theme/layout.css` — the split layout and its sticky rails.
- `src/theme/utilities.css` — `.container`, `.visually-hidden`, `.spotlight`, and the shared `.glass-card` frosted-surface recipe.
- Components read everything from these CSS variables — no hard-coded colors or dimensions in component styles.
- `design-system/` (gitignored, local-only) is a portable snapshot of this design system — theme CSS, the M3 primitives, shared hooks and docs. **Any change to `src/theme/`, the M3 primitives in `src/components/`, or a hook mirrored in `design-system/hooks/` must be synced to its `design-system/` counterpart (plus the relevant `AGENT-GUIDE.md` / `docs/` sections) in the same task**; append a dated line to the sync log in `design-system/AGENT-GUIDE.md` §17.

### Theme & language persistence
`src/hooks/useTheme.ts` cycles system → light → dark (default **dark**), persists to localStorage key `tuning-luna-theme`, and reflects the active mode via `data-theme` on `<html>` plus the `<meta name="theme-color">`. `src/i18n/index.ts` persists the choice to `tuning-luna-lang`; on a first visit `detectLanguage()` follows the browser language (`zh*` → Chinese, else English). The inline `<script>` in `index.html` applies the saved theme and the initial language (saved choice, else `navigator.language`) **before first paint** — if you rename those localStorage keys or change the language rule, update both the inline script and `detectLanguage()`.

### Layout
`src/App.tsx` composes: fixed `.site-bg` → `AppBar` → a split layout. Above 1200px there are two sticky frosted-glass asides (360px each): `aside.layout__hero` (Hero) on the left and `aside.layout__widgets` (PageViews / NowPlaying / MiniPlayer) on the right, with the scrolling content column between them; below 1200px it falls back to a single column (hero → widgets → content). Grids inside `.layout__content` size themselves with **container queries** (`container-type: inline-size`), not viewport media queries. Scroll-reveal is the `useScrollReveal` hook (`src/hooks/useScrollReveal.ts`) toggling `.pre-reveal` on `.m3-section` elements. All sections on disk (`About`, `TechStack`, `Projects`, `Activity`, `Contact`) are rendered in `App.tsx`.

### Sections & components
Sections live in `src/sections/` and are individually imported in `App.tsx`; section-specific widgets (`MiniPlayer`, `ProjectCard`, `ProjectRow`, `TechChip`, `ContributionHeatmap`) live there too, beside their consumers, while all static data — including the `techIcons.ts` glyph table the tech chips are typed against — lives in `src/data/`. `MiniPlayer` itself is purely presentational — its audio engine (load states, track-switch fades, volume persistence, mute glides) lives in the headless `src/hooks/useAudioPlayer.ts`. `src/components/` holds the reusable M3 primitives (Button, Card, Chip, Icon, IconButton, Section, Slider, SmartImage, Stat) plus the app chrome (AppBar, Footer, LanguageToggle, ThemeToggle), all with **colocated CSS** (a `.css` beside each `.tsx`). `Section.tsx` is the shared wrapper (eyebrow + title + subtitle) and is what marks an element `.m3-section` for the scroll-reveal. Remote or slow-loading images (GitHub avatar, third-party cards/covers) go through `SmartImage` (`src/components/SmartImage.tsx`) — skeleton while loading, tonal fallback on error — instead of a bare `<img>`. The cursor halo on "personal" cards is `handleSpotlight` (`src/hooks/useSpotlight.ts`) writing `--spot-x` / `--spot-y`, consumed by the `.spotlight` CSS.

## Conventions

- TypeScript config uses `verbatimModuleSyntax` — use `import type` for type-only imports; `noUnusedLocals` and `noUnusedParameters` are on.
- Fonts are loaded from CDNs in `index.html` (jsDelivr for Manrope/Inter, ZeoSeven for Maple Mono NF CN). **Do not add Google Fonts** — they are blocked in mainland China. CJK text intentionally falls back to system fonts.
- `base: '/'` in `vite.config.ts` is correct because this is a GitHub Pages *user* site (`<username>.github.io`); a project site would need `/<repo-name>/`.
