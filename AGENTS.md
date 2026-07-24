# AGENTS.md

## Project overview

This repository contains **SITE 81**, a mobile-first Traditional Chinese Sudoku PWA for a design-conscious audience. It uses a quiet editorial visual system inspired by luxury hospitality restraint without copying another brand's protected assets.

- Production URL: `https://shu-sudoku-mickey8396.netlify.app`
- Netlify site name: `shu-sudoku-mickey8396`
- Architecture: fully static Next.js export
- Static output: `out/`
- Required entry file: `out/index.html`

Read `PROJECT_PRINCIPLES.md` before changing product behavior, visual design, game rules, storage, or navigation.

## Required Codex skills

- `sites:sites-building` is required for substantial changes to the app UI, responsive behavior, navigation, or accessibility. Follow its website-quality workflow while retaining the Netlify architecture.
- `imagegen` is required only when generating or editing raster artwork, app icons, textures, or the social sharing image.
- Do not use `sites:sites-hosting`. This project intentionally deploys with Netlify CLI and intentionally has no `.openai/hosting.json`.

## Source map

- `app/page.tsx`: SITE 81 screens, game state, daily/free records, theme preference, calendar, localStorage, and PWA registration.
- `app/sudoku.ts`: three difficulty definitions, seeded daily generation, randomized free-play generation, unique-solution checks, scoring, and time formatting.
- `app/ui-icons.tsx`: inline functional SVG icons. Do not replace with emoji.
- `app/globals.css`: the complete light/dark monthly visual system and 320–480px behavior.
- `app/layout.tsx`: SITE 81 metadata, fonts, social metadata, and viewport.
- `app/manifest.ts`: installable Web App identity.
- `public/icons/site81/`: 1024px master plus 512px, 192px, and 180px SITE 81 App Icon exports.
- `public/sw.js`: same-origin offline runtime cache.
- `tests/sudoku.test.ts`: uniqueness, daily determinism, history, hint limits, and timer formatting.
- `tests/rendered-html.test.mjs`: static product shell, metadata, manifest, and offline checks.
- `PROJECT_PRINCIPLES.md`: authoritative product and design rules.
- `netlify.toml`: static Netlify build configuration.
- `netlify_deploy.bat`: ASCII-only Windows production deployment helper.

`app/stages.ts`, old stage art, and old stage icon exports are legacy files. They may remain for history but must not be restored to the active product without owner approval.

## Runtime and storage boundaries

This is a static browser-only product. Do not add server-only Next.js behavior, request headers, cookies, Server Actions, SSR-only logic, or the default image optimizer.

Current versioned localStorage keys:

- `site81-daily-records-v1`: per-date, per-difficulty best time and completion count.
- `site81-free-records-v1`: per-difficulty free-play best time and completion count.
- `site81-settings-v1`: light/dark/system preference.
- `site81-puzzle-history-v1`: up to 1,000 recent free-play signatures.
- `site81-active-game-v1`: current unfinished board, notes, time, hints, mistakes, and context.

Never reinterpret an existing key after a schema change. Add a new version or safe migration.

Do not claim accounts, cloud backup, cross-device synchronization, or authoritative leaderboards. Those require an explicit backend/authentication architecture.

## Product invariants

- Brand: `SITE 81`; line: `81 格，不接受差不多。`; credit: `YCL@2026`.
- Active modes are Daily Challenge and Free Play. There is no chapter journey.
- Difficulty IDs and labels are exactly:
  - `relaxed`: 輕鬆 / RELAXED
  - `focused`: 專注 / FOCUSED
  - `intense`: 極限 / INTENSE
- A Sudoku board is exactly 9×9 and contains 81 cells.
- Every generated puzzle has exactly one solution.
- Daily puzzles use `site81-daily-v1:{date}:{difficulty}` and must be deterministic across devices.
- Past daily dates can be replayed without a game limit. Future dates stay disabled.
- Any completed difficulty marks participation; all three mark an all-clear day.
- Free play remains randomized and avoids the latest 1,000 local signatures.
- Hint limits are 5, 3, and 1 from relaxed through intense.
- Timer counts upward and is shown as a circular stopwatch.
- Light/dark/system themes and deterministic monthly palettes remain available.
- Data and unfinished games remain device-local and usable offline after the first successful load.
- Controls use SVG icons, not emoji.
- User-facing copy remains Traditional Chinese unless the owner requests another locale.
- Preserve keyboard access, visible focus, safe areas, reduced motion, and comfortable 320–480px operation.

## Development commands

On Windows PowerShell, use `.cmd` executables when execution policy blocks `.ps1` wrappers.

```powershell
npm.cmd install
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd test
npm.cmd run build:netlify
```

After the build, confirm:

- `out/index.html`
- `out/404.html`
- `out/manifest.webmanifest`
- `out/sw.js`
- `out/icons/site81/site81-icon-180.png`
- `out/icons/site81/site81-icon-192.png`
- `out/icons/site81/site81-icon-512.png`
- `out/og.png`

## Verification requirements

For game or storage changes:

1. Run TypeScript checking.
2. Run lint.
3. Run the full test suite.
4. Confirm all three levels generate valid unique puzzles.
5. Confirm identical daily seeds generate identical puzzles.

For UI changes:

1. Run all checks above.
2. Run `npm.cmd run build:netlify`.
3. Confirm `out/index.html`.
4. Check the mobile layout and core interactions when browser QA is available or requested.

## Netlify deployment

Deployment is a production action. The owner must explicitly request it. Preferred workflow:

```bat
netlify_deploy.bat
```

Safe check:

```bat
netlify_deploy.bat --check
```

Expected production flow:

1. Confirm Netlify authentication.
2. Link site `shu-sudoku-mickey8396` if required.
3. Build the static export.
4. Require `out/index.html`.
5. Run `netlify deploy --prod --no-build`.

Keep `.netlify/`, `out/`, `.next/`, and dependency folders uncommitted. Keep `netlify_deploy.bat` ASCII-only.

## Change discipline

- Preserve user work and avoid unrelated refactors.
- Keep the static, local-first architecture dependency-light.
- Update `README.md`, `PROJECT_PRINCIPLES.md`, tests, and this file when product or deployment decisions change.
- Never expose Netlify tokens, GitHub credentials, local account details, or machine-specific paths.
