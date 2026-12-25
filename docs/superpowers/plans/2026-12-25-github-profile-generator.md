# `ramanoxy` GitHub Profile README Generator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a lean, pure-Node.js SVG generator and daily GitHub Actions pipeline that renders a Monochrome Japanese Editorial / Clean Manga Minimalist GitHub Profile README for `ramanoxy`.

**Architecture:** A zero-framework Node.js ESM (`profile/src/`) CLI fetches public GitHub metrics via GraphQL (with local JSON snapshot fallback), derives stats/streak/language distributions, renders light and dark SVG tiles with embedded `.woff2` fonts and monochrome manga artwork, and assembles the root `README.md` from a template. GitHub Actions runs daily using the built-in `GITHUB_TOKEN` to refresh and commit updated cards.

**Tech Stack:** Node.js 24 LTS (ESM `.mjs`, native `fetch`, native `node:test`), GitHub GraphQL API, SVG + CSS `@keyframes`, Python 3 (one-time asset processing for monochrome Goku & Shenron Hero PNGs), GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-25-github-profile-design.md`

## Global Constraints

- Pure monochrome aesthetic: Light mode (`#F7F6F2` surface, `#FFFFFF` inner tile, `#111111` ink, `#4A4A48` secondary, `#7A7A76` muted, `#DCDAD3` inner divider, `#E5E3DC` track) and Dark mode (`#0F0F0F` surface, `#171717` inner tile, `#F5F4F0` ink, `#B5B4AE` secondary, `#7A7974` muted, `#2A2A28` inner divider, `#262624` track).
- Node.js LTS ESM (`.mjs`), zero or minimal npm dependencies.
- Every generated SVG must stay strictly under **150 KB** (`153600` bytes).
- Every clickable item must be its own SVG tile wrapped in `<a href>` in `README.md` (no reliance on `<a>` inside `<img>`-loaded SVGs, no `target="_blank"`).
- Public GitHub data only (`GITHUB_TOKEN` in CI, `GH_TOKEN` locally). No PAT required.
- Exact 5 sections: Hero (`Alif`, `Web & AI Engineer`, Goku & Shenron monochrome art), Profile Views monochrome badge, GitHub Stats (50%) + Activity/Streak (50%), Top Languages (100% with monochrome grayscale + SVG hatch/halftone patterns), and Socials strip.
- Japanese katakana micro-labels (`プロフィール`, `統計`, `活動`, `言語`) use lightweight system font fallback (`"Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif`)—never bundle a CJK `.woff2` font.

## Review Focus

1. **Zero-contribution / empty language data:** `derive.mjs` must never produce `NaN`, `Infinity`, or negative dimensions when contributions or repository language bytes are `0` (tested in Task 2).
2. **XML-unsafe characters in user copy (`&`, `<`, `>`, `"`, `'`):** Copy like `Web & AI Engineer` or taglines with `&` must be XML-escaped by `esc()` so every SVG is valid XML (tested in Task 3).
3. **SVG size budget enforcement (>150 KB):** `svgCard()` and `selfcheck.test.mjs` must fail loudly if any card (especially Hero with embedded manga PNG) exceeds `153600` bytes (tested in Task 3 and Task 5).
4. **Live API failure with snapshot fallback:** Running `index.mjs` when GitHub GraphQL fails must warn and render cleanly from `profile/data/stats.json` rather than crashing or emitting empty SVGs (tested in Task 5).
5. **Socials validation & variable tile counts (1–7 platforms, unknown platform key):** `validateProfile()` must reject unsupported social platform keys with a clear error, and `socials` rendering must compute valid equal widths summing to `<= 100%` (tested in Task 1 and Task 4).

---

### Task 1: Project Scaffold, `profile.json` & Schema Validator

**Files:**
- Create: `.gitignore`
- Create: `profile/package.json`
- Create: `profile/data/profile.json`
- Create: `profile/src/stats/validate.mjs`
- Test: `profile/test/validate.test.mjs`

**Interfaces:**
- Consumes: none (root foundation)
- Produces:
  - `SUPPORTED_SOCIALS`: `ReadonlySet<string>` (`github`, `linkedin`, `website`, `instagram`, `x`, `email`, `discord`)
  - `validateProfile(raw: unknown): ProfileConfig` — validates and returns normalized profile object (`username`, `name`, `role`, `tagline`, `status`, `pills`, `location`, `heroUrl`, `socials: Array<{ key, label, handle, url }>`); throws descriptive `Error` on missing required fields or unknown social keys.

- [ ] **Step 1: Initialize git repo and scaffold `profile/package.json` and `.gitignore`**

Initialize git in `d:\Project\ramanoxy` (if not already initialized). Create `.gitignore` ignoring `node_modules/`, `.DS_Store`, and temporary scratch files. Create `profile/package.json` with `"type": "module"`, scripts: `"build": "node src/index.mjs"`, `"offline": "node src/index.mjs --offline"`, `"test": "node --test test/*.test.mjs"`.

- [ ] **Step 2: Create `profile/data/profile.json` with Alif's defaults**

Populate with `username: "ramanoxy"`, `name: "Alif"`, `role: "Web & AI Engineer"`, `tagline: "Building crisp web apps & practical AI systems."`, `status: "OPEN TO COLLABORATION"`, `pills: ["Web Engineering", "AI Engineering"]`, `location: "Indonesia"`, `heroUrl: "https://github.com/ramanoxy"`, and `socials` containing live `github` (`https://github.com/ramanoxy`, `@ramanoxy`) plus editable placeholder entries for `linkedin`, `website`, `instagram`, and `email`.

- [ ] **Step 3: Write failing tests in `profile/test/validate.test.mjs`**

Test cases:
- `accepts valid profile.json from disk`: reads `profile/data/profile.json`, calls `validateProfile`, asserts `name === "Alif"` and `username === "ramanoxy"`.
- `rejects missing required fields`: missing `username` or `name` throws `Error` matching field name.
- `rejects unknown social platform key`: `{ key: "myspace", label: "MySpace", handle: "@x", url: "https://example.com" }` throws `Error` matching `/unsupported social/i`.
- `rejects empty socials array`: `socials: []` throws `Error`.

- [ ] **Step 4: Run test to verify it fails**

Run: `node --test profile/test/validate.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `validate.mjs`)

- [ ] **Step 5: Implement `validateProfile(raw)` and `SUPPORTED_SOCIALS` in `profile/src/stats/validate.mjs`**

Validate required non-empty strings (`username`, `name`, `role`, `tagline`, `status`), optional strings (`location`, `heroUrl` defaulting to `https://github.com/${username}`), optional `pills` string array, and non-empty `socials` array where every `key` is in `SUPPORTED_SOCIALS` and has non-empty `label`, `handle`, `url`.

- [ ] **Step 6: Run test to verify it passes**

Run: `node --test profile/test/validate.test.mjs`
Expected: PASS (4/4)

- [ ] **Step 7: Commit**

```bash
git add .gitignore profile/package.json profile/data/profile.json profile/src/stats/validate.mjs profile/test/validate.test.mjs docs/superpowers/
git commit -m "feat: scaffold profile generator and profile.json validator"
```

---

### Task 2: GitHub GraphQL Collector & Metrics Derivation

**Files:**
- Create: `profile/src/github/client.mjs`
- Create: `profile/src/github/queries.mjs`
- Create: `profile/src/github/collect.mjs`
- Create: `profile/src/stats/derive.mjs`
- Test: `profile/test/derive.test.mjs`

**Interfaces:**
- Consumes: `ProfileConfig` from Task 1
- Produces:
  - `graphql(query: string, variables: Record<string, unknown>, token?: string): Promise<any>` in `client.mjs`
  - `collect(profile: ProfileConfig, token?: string): Promise<RawSnapshot>` in `collect.mjs`
  - `derive(snapshot: RawSnapshot): DerivedStats` in `derive.mjs` returning:
    - `sinceYear: number`
    - `allTimeContributions: number`
    - `last12MonthsContributions: number`
    - `monthlyTotals: Array<{ label: string, count: number }>` (12 entries, `J F M A M J J A S O N D`)
    - `metrics: { commits, prs, reviews, issues, stars, followers }`
    - `longestStreak: number`
    - `currentStreak: number`
    - `activeDays: number`
    - `totalDays: number`
    - `activePct: number` (integer 0–100)
    - `personality: string` (derived from daily/weekday rhythm only: `Always Shipping`, `Steady Builder`, `Weekend Crafter`, `Sprint Mode`, or `Getting Started`)
    - `heatmapWeeks: number[][]` (up to 52 weeks × 7 days, intensity 0–3)
    - `weekdayTotals: Array<{ label: string, count: number }>` (7 entries, `Sun`–`Sat`)
    - `languages: Array<{ name: string, bytes: number, pct: number }>` (top 6, percentages summing cleanly to 100 when non-empty, `[]` when empty)

- [ ] **Step 1: Write failing unit tests in `profile/test/derive.test.mjs`**

Test cases:
- `computes streak, activePct, weekdayTotals, and monthlyTotals accurately` on a synthetic 365-day `RawSnapshot` fixture (verifies longest streak, active days %, weekday sum, and peak month).
- `computes top 6 languages with percentages summing to 100` (and merges tail or normalizes rounding).
- `handles zero-contribution and zero-language snapshot without NaN or Infinity` (Review Focus #1: asserts `activePct === 0`, `longestStreak === 0`, `languages.length === 0`, `personality === "Getting Started"`).
- `derives coding personality purely from daily/weekday rhythm` (e.g. high active % -> `Always Shipping`, weekend-heavy -> `Weekend Crafter`).

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test profile/test/derive.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `derive.mjs`)

- [ ] **Step 3: Implement `derive(snapshot)` in `profile/src/stats/derive.mjs`**

Pure deterministic transformation from `RawSnapshot` -> `DerivedStats`. Guard all divisions (`totalDays > 0`, `totalBytes > 0`) against zero. Compute 4-level grayscale intensity (0 = 0, 1–3 by quartile/max thresholds) for `heatmapWeeks`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test profile/test/derive.test.mjs`
Expected: PASS (4/4)

- [ ] **Step 5: Implement GitHub GraphQL client and collector (`client.mjs`, `queries.mjs`, `collect.mjs`)**

- `client.mjs`: uses native `fetch` against `https://api.github.com/graphql` with `Authorization: bearer ${token}` (reading `token ?? process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN`), throws clear error on missing token, HTTP error, or GraphQL `errors`.
- `queries.mjs`:
  - User overview + last-12-month `contributionsCollection` (calendar weeks, commits, PRs, reviews, issues) + `followers.totalCount` + `createdAt` + `contributionYears`.
  - Per-year contribution totals query (`from`/`to`) to sum `allTimeContributions` from `createdAt` year through current year.
  - Public owned non-fork repositories query (`repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC)`) with `stargazerCount` and `languages(first: 10, orderBy: {field: SIZE, direction: DESC})`.
- `collect.mjs`: calls `graphql` for user overview, loops over `contributionYears` for all-time totals, aggregates public stars and language byte counts, and returns a clean JSON-serializable `RawSnapshot` with `fetchedAt`.

- [ ] **Step 6: Commit**

```bash
git add profile/src/github/ profile/src/stats/derive.mjs profile/test/derive.test.mjs
git commit -m "feat: add GitHub GraphQL collector and stats derivation"
```

---

### Task 3: Monochrome Manga Theme, Fonts, Hero Art Assets & Base SVG Renderer

**Files:**
- Create: `profile/assets/fonts/` (`.woff2` files for Space Grotesk 700, Inter 400/600, JetBrains Mono 500/700 + OFL license files)
- Create: `profile/assets/hero-art-light.png` & `profile/assets/hero-art-dark.png` (processed from user's Goku & Shenron reference)
- Create: `profile/src/render/theme.mjs`
- Create: `profile/src/render/fonts.mjs`
- Create: `profile/src/render/svg.mjs`
- Test: `profile/test/render.test.mjs`

**Interfaces:**
- Consumes: none
- Produces:
  - `THEMES`: `{ light: ThemePalette, dark: ThemePalette }` with exact hex values from Global Constraints + `monoPatterns(t: ThemePalette): string` (SVG `<defs>` for halftone dots, diagonal hatch, crosshatch, dense dots).
  - `FONT_STACKS`: `{ display, body, mono, jp }`
  - `loadFonts(): Promise<string>` (returns `<style>` `@font-face` rules with base64 `.woff2`, cached in memory)
  - `loadHeroArt(): Promise<{ light: string, dark: string }>` (returns `data:image/png;base64,...` strings)
  - `esc(str: unknown): string` (escapes `&`, `<`, `>`, `"`, `'`)
  - `SIZE_BUDGET = 153600` (150 KB)
  - `svgCard({ w, h, title, theme, defs?, css?, body }): Promise<string>` — wraps body in a valid `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 w h">`, embeds fonts + monochrome frame + `<title>`, and throws if `Buffer.byteLength(svg, "utf8") > SIZE_BUDGET`.

- [ ] **Step 1: Vendor `.woff2` fonts and process Goku & Shenron monochrome Hero art**

- Download Latin-subset `.woff2` files for `Space Grotesk` (700), `Inter` (400, 600), and `JetBrains Mono` (500, 700) into `profile/assets/fonts/` (keeping total embedded font payload compact, ~35–55 KB combined so every card stays well below 150 KB).
- Use a one-off Python/Pillow script (or Node script) on `C:/Users/LENOVO/.gemini/antigravity/brain/f010a57a-7b9f-40d5-bafb-421eb9956452/.user_uploaded/media_1798198402330_b3a97938.jpg` to crop the dramatic Goku + Shenron composition, convert near-white pixels to alpha transparency, threshold/clean monochrome ink to `#111111` for `hero-art-light.png` and `#F5F4F0` for `hero-art-dark.png`, resize to crisp display dimensions (~340×310 px), and optimize PNG palette/compression so each PNG is ~25–55 KB.

- [ ] **Step 2: Write failing tests in `profile/test/render.test.mjs`**

Test cases:
- `esc escapes XML special characters` (`Web & AI <Engineer> "Alif" 'dev'` -> `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;`) (Review Focus #2).
- `THEMES defines exact monochrome light and dark palettes` (asserts `#F7F6F2`, `#111111`, `#0F0F0F`, `#F5F4F0`).
- `svgCard produces well-formed SVG with embedded fonts and title` (asserts `<svg`, `</svg>`, `@font-face`, `<title>`).
- `svgCard throws when output exceeds SIZE_BUDGET` (passes a 160 KB body string, expects rejection matching `/size budget/i`) (Review Focus #3).
- `loadHeroArt returns valid base64 PNG data URIs under 70 KB each`.

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test profile/test/render.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND`)

- [ ] **Step 4: Implement `theme.mjs`, `fonts.mjs`, and `svg.mjs`**

- `theme.mjs`: exports `THEMES`, `FONT_STACKS`, and `monoPatterns(t)` defining reusable SVG `<pattern>` IDs (`halftone`, `hatch-45`, `hatch-neg45`, `dots-dense`, `grid-fine`).
- `fonts.mjs`: reads `.woff2` files from `profile/assets/fonts/` once and caches `@font-face` CSS + `loadHeroArt()` for `hero-art-{light,dark}.png`.
- `svg.mjs`: exports `SIZE_BUDGET`, `esc`, and `svgCard`.

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test profile/test/render.test.mjs`
Expected: PASS (5/5)

- [ ] **Step 6: Commit**

```bash
git add profile/assets/ profile/src/render/ profile/test/render.test.mjs
git commit -m "feat: add monochrome manga theme, fonts, hero art assets, and SVG renderer"
```

---

### Task 4: Card Renderers (Hero, Stats, Activity, Languages, Socials)

**Files:**
- Create: `profile/src/cards/hero.mjs`
- Create: `profile/src/cards/stats.mjs`
- Create: `profile/src/cards/activity.mjs`
- Create: `profile/src/cards/languages.mjs`
- Create: `profile/src/cards/socials.mjs`
- Create: `profile/src/cards/index.mjs`
- Test: `profile/test/cards.test.mjs`

**Interfaces:**
- Consumes: `THEMES`, `FONT_STACKS`, `monoPatterns`, `esc`, `svgCard`, `loadHeroArt` (Task 3); `ProfileConfig` (Task 1); `DerivedStats` (Task 2).
- Produces:
  - `allTiles(ctx: { profile: ProfileConfig, stats: DerivedStats, heroArt: { light: string, dark: string } }): TileDef[]`
  - Each `TileDef` has: `{ key: string, group: string, w: number, h: number, href: string, alt: string, widthAttr: string, draw(theme: ThemePalette): { w, h, title, defs?, css?, body } }`.

- [ ] **Step 1: Write failing tests in `profile/test/cards.test.mjs`**

Test cases:
- `allTiles registers hero, stats, activity, languages, and one tile per configured social` (using fixture `profile` + `DerivedStats`).
- `every tile renders valid light and dark SVGs under 150 KB` (calls `svgCard` on every tile for both `THEMES.light` and `THEMES.dark`, checks `<svg`...`</svg>`, checks Hero embeds `heroArt`, checks `&` in `Web & AI Engineer` is escaped as `&amp;`).
- `languages card renders gracefully when languages array is empty` (shows fallback empty-state text, no `NaN`).
- `socials tiles compute valid equal width percentages for 1, 4, and 5 socials` (Review Focus #5: e.g. `100%`, `25%`, `20%`, never exceeding 100%).

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test profile/test/cards.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND`)

- [ ] **Step 3: Implement the 5 card modules and `cards/index.mjs`**

- `hero.mjs` (`880×320`, `widthAttr: "100%"`): `01 // PROFILE · プロフィール` + `GITHUB.COM/RAMANOXY`, pulsing status pill (`@keyframes pulse`), display name `Alif`, `Web & AI Engineer`, tagline, focus pills, subtle halftone panel frame on right with embedded monochrome Goku & Shenron `<image>`.
- `stats.mjs` (`432×420`, `widthAttr: "50%"`): `02 // STATS · 統計` · `GITHUB · SINCE YYYY`, all-time contributions hero number + 12-month delta, 12-month sparkline bars (`J`–`D`) with peak highlighted, 2×3 mini metric boxes (`Commits`, `Pull Requests`, `Code Reviews`, `Issues`, `Stars Earned`, `Followers`).
- `activity.mjs` (`432×420`, `widthAttr: "50%"`): `03 // ACTIVITY · 活動` · `STREAK · LAST 12 MONTHS`, longest streak hero number + circular SVG progress ring (`XX% DAYS ACTIVE`), coding personality pill + active days subtitle, 52-week monochrome dot heatmap, `Sun`–`Sat` bar chart with peak day highlighted.
- `languages.mjs` (`880×185`, `widthAttr: "100%"`): `04 // LANGUAGES · 言語` · `TOP LANGUAGE · PUBLIC REPOS`, primary language + %, segmented monochrome horizontal bar using distinct grayscale fills + `monoPatterns` (`solid`, `hatch-45`, `dots-dense`, `mid-gray`, `hatch-neg45`, `outline`), legend row.
- `socials.mjs` (equal width per enabled social, e.g. `176×84` viewBox, `widthAttr: "${Math.floor(100 / n)}%"`): clean hand-crafted monochrome SVG paths for `github`, `linkedin`, `website`, `instagram`, `x`, `email`, `discord`, platform label, handle, subtle editorial corner tick.
- `index.mjs`: exports `allTiles(ctx)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test profile/test/cards.test.mjs`
Expected: PASS (4/4)

- [ ] **Step 5: Commit**

```bash
git add profile/src/cards/ profile/test/cards.test.mjs
git commit -m "feat: implement monochrome manga SVG card renderers"
```

---

### Task 5: README Template Renderer, CLI Orchestrator & Self-Check Suite

**Files:**
- Create: `profile/templates/README.md`
- Create: `profile/src/readme.mjs`
- Create: `profile/src/index.mjs`
- Test: `profile/test/selfcheck.test.mjs`

**Interfaces:**
- Consumes: `validateProfile` (Task 1); `collect`, `derive` (Task 2); `THEMES`, `loadFonts`, `loadHeroArt`, `svgCard`, `SIZE_BUDGET` (Task 3); `allTiles` (Task 4).
- Produces:
  - `renderReadme(template: string, tiles: TileDef[], profile: ProfileConfig): string` in `readme.mjs` — replaces `<!-- tiles: <group> -->` and `<!-- views -->` slots with `<a href><picture><source media="(prefers-color-scheme: dark)" srcset="..."><img src="..." width="..." alt="..."></picture></a>`; throws if any registered tile is not placed in the template.
  - CLI `profile/src/index.mjs` supporting `--offline` and `--only=<prefix>`, fallback to `profile/data/stats.json` on fetch failure, writing `profile/dist/cards/<key>-{light,dark}.svg`, deleting stale SVGs, and writing root `README.md`.

- [ ] **Step 1: Create `profile/templates/README.md`**

Layout matching the 5 approved sections:
- `<!-- tiles: hero -->`
- `<!-- views -->` (monochrome `komarev.com/ghpvc` light/dark `<picture>` badge)
- `<!-- tiles: main -->` (`stats` 50% + `activity` 50% + `languages` 100%)
- `<!-- tiles: socials -->` (clickable social tiles strip)

- [ ] **Step 2: Write failing tests in `profile/test/selfcheck.test.mjs`**

Test cases:
- `renderReadme places every tile and throws on unplaced tiles` (verifies `<picture>`, `prefers-color-scheme: dark`, `<a href>`, no `target="_blank"`, and error when a tile group is missing from template).
- `CLI falls back to stats.json snapshot when live fetch fails` (Review Focus #4: runs `index.mjs` with an invalid/unset `GH_TOKEN` when `stats.json` exists, expects exit code `0`, warning on stderr, and valid generated SVGs + `README.md`).
- `generated dist/cards SVGs exist in light/dark pairs, are valid XML, and stay under 150 KB` (Review Focus #3).

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test profile/test/selfcheck.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND`)

- [ ] **Step 4: Implement `profile/src/readme.mjs` and `profile/src/index.mjs`**

- `readme.mjs`: expands `<!-- tiles: X -->` and `<!-- views -->` (using `profile.username` in monochrome `komarev.com` URLs), tracks placed tile keys, throws if any tile is unplaced, prepends `<!-- GENERATED by profile/src/readme.mjs from profile/templates/README.md. Edit the template, not README.md. -->`.
- `index.mjs`: parses `--offline` and `--only=`, validates `profile.json`, runs `collect()` unless `--offline` (catching errors and falling back to `profile/data/stats.json`), calls `derive()`, loads fonts + hero art, renders all tiles in light & dark themes, cleans up stale `.svg` files when `--only` is not set, and writes root `README.md`.

- [ ] **Step 5: Run live or offline build to generate initial `stats.json`, SVGs, and `README.md`, then run full test suite**

Run: `cd profile; npm test` (after generating initial `stats.json` via `gh auth token` if logged in, or public REST/GraphQL seed)
Expected: All tests PASS.

- [ ] **Step 6: Commit**

```bash
git add profile/templates/ profile/src/readme.mjs profile/src/index.mjs profile/test/selfcheck.test.mjs profile/data/stats.json profile/dist/ README.md
git commit -m "feat: add README generator CLI, snapshot fallback, and selfcheck tests"
```

---

### Task 6: GitHub Actions Daily Workflow & Final Verification

**Files:**
- Create: `.github/workflows/profile.yml`
- Create: `profile/README.md` (short usage guide: local `--offline` run, editing `profile.json`, regenerating)

**Interfaces:**
- Consumes: `profile/package.json` scripts (`build`, `test`) and `GITHUB_TOKEN` built-in secret.
- Produces: Automated daily GitHub Actions workflow (`schedule: cron: "0 0 * * *"` + `workflow_dispatch`).

- [ ] **Step 1: Create `.github/workflows/profile.yml`**

Configure:
- Triggers: `schedule` (`0 0 * * *`) and `workflow_dispatch`.
- Permissions: `contents: write`.
- Steps: `actions/checkout@v4`, `actions/setup-node@v4` (Node 22), `node src/index.mjs` with `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}`, `npm test`, and conditional `git commit` + `git push` only when `README.md`, `profile/data/stats.json`, or `profile/dist/cards/` changed.

- [ ] **Step 2: Create `profile/README.md`**

Concise local usage reference: how to edit `profile/data/profile.json`, run `npm run offline`, run `npm run build` with `GH_TOKEN`, and run `npm test`.

- [ ] **Step 3: Run full end-to-end verification**

Run: `cd profile; npm run offline; npm test`
Expected:
- Exit code 0.
- All generated SVGs in `profile/dist/cards/` exist in `-light.svg` and `-dark.svg` pairs, each < 150 KB.
- Root `README.md` references every generated tile cleanly.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/profile.yml profile/README.md
git commit -m "ci: add daily GitHub Actions profile refresh workflow"
```
