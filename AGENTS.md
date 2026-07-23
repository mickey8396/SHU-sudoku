# AGENTS.md

## Project overview

This repository contains **序日** (`xuri-sudoku`), a mobile-first Traditional Chinese Sudoku web app for a design-conscious audience. The product uses a quiet editorial visual language: low-saturation cream, earth, terracotta, and sage colors; restrained motion; and serif-led typography.

The production site is a fully static Next.js export deployed to Netlify with the Netlify CLI. Do not assume GitHub-based deployment.

- Production URL: `https://shu-sudoku-mickey8396.netlify.app`
- Netlify site name: `shu-sudoku-mickey8396`
- Static output: `out/`
- Required entry file after build: `out/index.html`

Read `PROJECT_PRINCIPLES.md` before making product, visual, scoring, or interaction changes.

## Required Codex skills and plugins

The required capability must be installed and available before changing its area. Do not silently substitute another workflow when a required skill is missing.

- `sites:sites-building` from the Sites plugin: required for substantial changes to `app/page.tsx`, `app/layout.tsx`, `app/manifest.ts`, `app/globals.css`, responsive behavior, navigation, or accessibility. Read its complete `SKILL.md` before editing. This project follows its website-quality workflow but retains the Netlify architecture below.
- `imagegen`: required when generating or editing raster chapter art, avatars, textures, or the social sharing image. Keep semantic edits in image generation and use deterministic resizing only for the 192px/384px runtime exports. Do not regenerate existing artwork merely because the skill is available.
- Official Netlify Database skill from [netlify.ai](https://netlify.ai/): install only if the owner chooses the Netlify-native backend path and actual database implementation begins.

If either of the first two skills is unavailable, install or enable the corresponding Codex skill/plugin before doing that class of work. Skill installation is an environment prerequisite, not a reason to add runtime dependencies to this app.

Do **not** install or invoke `sites:sites-hosting` for publication. Hosting is intentionally Netlify CLI, and `.openai/hosting.json` is intentionally absent because it would misroute future agents to OpenAI Sites hosting.

## Source map

- `app/page.tsx`: client-side application UI, game state, profile, statistics, controls, modals, and localStorage integration.
- `app/sudoku.ts`: five difficulty definitions, randomized solved-board generation, clue removal, unique-solution checks, time formatting, and score calculation.
- `app/stages.ts`: five chapter definitions, progression normalization, win tracking, and sequential unlock rules.
- `app/ui-icons.tsx`: resolution-independent inline SVG controls and navigation icons. Do not replace these with emoji.
- `app/globals.css`: complete mobile-first visual system and responsive behavior.
- `app/layout.tsx`: fonts, static metadata, Open Graph metadata, and viewport settings.
- `app/manifest.ts`: installable Web App identity. `name` and `short_name` must remain `序日`; the app icon must use `/icons/stages/stage-01-morning-mist-192.webp` unless the owner explicitly changes it.
- `public/og.png`: social sharing card. Its displayed Sudoku board must be exactly 9x9.
- `assets/stage-icons/source/`: high-resolution generated PNG sources for future controlled icon exports. This folder is not published.
- `public/icons/stages/`: 192px and 384px WebP runtime exports used by responsive `srcset`.
- `tests/sudoku.test.ts`: generator validity, unique-solution, hint-limit, progression, and repeat-avoidance checks.
- `tests/rendered-html.test.mjs`: Netlify static-export shell and metadata checks against `out/index.html`.
- `PROJECT_PRINCIPLES.md`: authoritative product and design principles.
- `netlify.toml`: static Netlify build configuration.
- `netlify_deploy.bat`: Windows production deployment helper; this file must remain ASCII-only.

## Runtime and data boundaries

This is a static, browser-only V1. Do not add server-only Next.js features unless the owner explicitly changes the architecture.

- `next.config.ts` uses `output: "export"`.
- Do not use request headers, cookies, Server Actions, dynamic route handlers, SSR-only logic, or the default Next.js image optimizer; these are incompatible with the current static export.
- Profile and score data are device-local and non-authoritative.
- Current localStorage keys:
  - `xuri-sudoku-profile-v1`: display name and avatar.
  - `xuri-sudoku-stats-v1`: total score, completed games, perfect games, streak, last-played date, and best times.
  - `xuri-sudoku-puzzle-history-v1`: up to 1,000 recent puzzle signatures used to prevent replay repetition on this device.
  - `xuri-sudoku-progression-v1`: highest unlocked chapter and per-chapter completion counts.
- The active puzzle, timer, notes, undo stack, and in-progress game are not persisted. A reload returns to the chapter-selection screen.
- Do not claim cross-device sync, accounts, cloud saves, or leaderboard integrity without adding an explicit backend and authentication design.
- If a stored schema changes, create a versioned key or a safe migration. Never silently reinterpret existing user data.

### Cross-device architecture rule

Switching devices never transfers `localStorage`. Any request for cross-device continuity changes this from a browser-only V1 into an authenticated backend product and must include user identity, a backend database, authorization rules, first-sync migration, conflict handling, and account/data deletion.

Recommended default for the smallest implementation surface:

1. Keep the static Next.js export and Netlify CLI hosting.
2. Use Supabase Auth plus Supabase Postgres.
3. Enable Row Level Security on every exposed table and scope rows with `auth.uid() = user_id`.
4. Treat `localStorage` as an offline cache after login; the database becomes authoritative.
5. Route score writes through a validated server/RPC path if scores will be competitive or public.

Netlify-native alternative: Netlify Identity + Netlify Functions + Netlify Database. Use this only when the owner prefers a single-vendor stack and accepts the current credit-based-plan requirement. Do not use Netlify Blobs as the primary progression database; its last-write-wins model and lack of concurrency control are unsuitable for authoritative game state.

Never expose a Supabase service-role key, Postgres connection string, Netlify access token, or database administrator credential in browser code or `NEXT_PUBLIC_*` variables.

## Product invariants

- A Sudoku board is always 9 columns by 9 rows, containing 81 cells.
- Generated puzzles must have exactly one solution.
- Keep all five difficulty levels working: starter, easy, focus, hard, and master.
- Starting a game must preserve the order: select an unlocked chapter, select a difficulty, then show the Sudoku board.
- Chapter progression is sequential. Clearing the current highest unlocked chapter at any difficulty unlocks exactly the next chapter.
- Clearing a chapter never disables it. Every unlocked/completed chapter remains replayable, each clear increments its completion count, and replay must generate a fresh puzzle rather than reuse a chapter-bound board.
- Hint allowances are difficulty-specific and currently fixed at 5, 4, 3, 2, and 1 from starter through master.
- Avoid puzzle repetition using randomized solution transforms, randomized clue removal, digit remapping, and the latest 1,000 device-local signatures. Do not reduce this history limit without explicit owner approval.
- Scoring must remain explainable. Completion feedback should show the score breakdown.
- User-facing application copy should remain Traditional Chinese unless the owner requests another locale.
- Preserve comfortable operation from 320px to 480px widths and account for mobile safe areas.
- Preserve keyboard access, visible focus states, touch usability, and `prefers-reduced-motion` behavior.
- Keep the board visually dominant. Avoid neon colors, excessive gamification, ornamental clutter, and disruptive animation.
- Product graphics and controls must not use emoji. Use the generated stage artwork for chapters/avatars and inline SVG for UI controls.
- The installable Web App name is exactly `序日`, and its manifest/browser icon is the 192px Morning Mist WebP.

## Image and grid accuracy

Do not trust an image-generation prompt to count Sudoku lines correctly. Any social image containing a complete board must be inspected at full size before use.

For a correct 9x9 board, verify all of the following:

- Exactly 10 vertical lines, including both outer borders.
- Exactly 10 horizontal lines, including both outer borders.
- Heavier separators after columns 3 and 6.
- Heavier separators after rows 3 and 6.
- The board is fully visible and not hidden by decoration.

Do not replace `public/og.png` if any count is uncertain.

Stage artwork resolution policy:

- Keep the generated 1254px source PNG under `assets/stage-icons/source/` for future controlled exports.
- Runtime UI must use the 192px/384px WebP files with responsive `srcset`.
- Do not move source PNG files into `public/` or load them in normal application UI.
- Do not enlarge a small raster export beyond its intended display size; use SVG for functional icons.

## Development commands

On Windows PowerShell, prefer the `.cmd` executables if script execution policy blocks `.ps1` wrappers.

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run lint
npx.cmd tsc --noEmit
npm.cmd test
npm.cmd run build:netlify
```

After `npm.cmd run build:netlify`, confirm that `out/index.html`, `out/404.html`, `out/manifest.webmanifest`, `out/og.png`, and the configured 192px app icon exist.

## Verification requirements

For game-logic changes:

1. Run `npx.cmd tsc --noEmit`.
2. Run `npm.cmd run lint`.
3. Run `npm.cmd test`.
4. Confirm all five levels still generate valid uniquely solvable puzzles.

For UI changes:

1. Run type checking, lint, and tests.
2. Run `npm.cmd run build:netlify`.
3. Confirm `out/index.html` exists.
4. Check mobile layout and interaction behavior when browser QA is requested or available.

For metadata, manifest, icon, or social-image changes, also confirm that the production URL, `/manifest.webmanifest`, the Morning Mist app icon, and `/og.png` references are correct.

## Netlify deployment

Deployment is an external production action. Do not deploy unless the user explicitly requests it.

The preferred Windows workflow is:

```bat
netlify_deploy.bat
```

Safe environment check without a build or deployment:

```bat
netlify_deploy.bat --check
```

The batch file must remain English ASCII only to avoid Windows command-shell encoding failures. Its expected workflow is:

1. Check required tools.
2. Detect Netlify authentication with `netlify api getCurrentUser`.
3. Open browser login with `netlify login --new` when no login exists.
4. Link an unlinked computer with `netlify link --name shu-sudoku-mickey8396`.
5. Build the static export.
6. Require `out/index.html` before production deployment.
7. Deploy with `netlify deploy --prod --no-build`.

`.netlify/`, `out/`, `.next/`, and dependency folders are generated or machine-local and must not be committed.

## Change discipline

- Preserve existing user work and avoid unrelated refactors.
- Prefer small, testable changes to the current architecture.
- Keep dependencies minimal; the device-local V1 does not need a backend or state-management library. Cross-device support is a separate authorized architecture change and must follow the backend rule above.
- Update `README.md`, `PROJECT_PRINCIPLES.md`, tests, and this file when an architectural or deployment decision changes.
- Never expose Netlify tokens, local account details, or machine-specific paths in committed files.
