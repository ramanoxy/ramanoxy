# Design: `ramanoxy` GitHub Profile README Generator

**Date:** 2026-12-25
**Owner:** Alif Fathi Athallah Ramadhan Sya'roni (`ramanoxy`)
**Status:** Draft (pending user approval)

---

## 1. Intent & Why

Build a custom, automated GitHub Profile README for `github.com/ramanoxy` that immediately communicates Alif's identity as a **Web & AI Engineer** and leaves a memorable first impression: *"wow, this person is cool, sharp, and thoughtful."*

Instead of a generic markdown bio or mismatched third-party stats widgets, the profile uses a cohesive **Monochrome Japanese Editorial / Clean Manga Minimalist** bento grid rendered as crisp, lightweight SVGs—distinct from the loud, colorful Spotify Wrapped style of `ilramdhan/ilramdhan`, while adopting its proven architecture (static SVG cards generated daily by GitHub Actions).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Distinct visual identity:** Pure monochrome (black, white, grayscale) Japanese editorial / clean manga minimalist aesthetic with hairline borders, subtle screentone/halftone textures, small index + katakana micro-labels (e.g. `01 // PROFILE`), and a clean monochrome anime line-art illustration in the Hero card.
- **Automatic Light & Dark Mode:** Every SVG card adapts cleanly to GitHub's light and dark themes via `<picture><source media="(prefers-color-scheme: dark)">` (light = crisp manga paper + sumi ink; dark = inverted deep sumi charcoal + off-white ink).
- **Focused 5-section bento layout:** Only high-signal sections—Hero, Profile Views pill, GitHub Stats (50%) + Activity/Streak (50%), Top Languages (100%), and clickable Socials strip.
- **Zero third-party stats dependency:** All GitHub metrics are fetched directly from GitHub's GraphQL API and rendered locally/in CI, avoiding external widget downtime and rate-limit failures.
- **Easy maintenance:** All personal details, tagline, status badge, and social links live in a single editable `profile/data/profile.json` file; `README.md` is generated from a template.

### Non-Goals
- Replicating `ilramdhan/ilramdhan`'s 15+ card types (no WakaTime, blog posts, certifications, experience/LinkedIn cards, OSS PRs, yearly history chart, featured projects list, or recent repos list).
- Hosting a live backend server or dynamic SVG endpoint (e.g., Vercel/Cloudflare Workers). Everything is pre-rendered and committed by GitHub Actions.
- Heavy frontend build pipelines (no React/Tailwind/Puppeteer/headless browser screenshot rendering).

### Anti-Goals (what would make this a failure even if it works)
- **Visual clutter / "weeb sticker dump":** Overloading cards with colors, busy anime backgrounds, or inconsistent icons breaks the minimalist editorial vibe.
- **Broken or stale profile on API hiccup:** If GitHub GraphQL fails during a scheduled Action run, the profile must never break or wipe out stats—it must fall back cleanly to the cached `profile/data/stats.json` snapshot.
- **Slow or oversized SVGs:** Bloated SVGs (especially from embedded raster artwork or unsubsetted fonts) that load slowly on GitHub or exceed GitHub's Camo proxy limits.
- **Unclickable socials:** Putting `<a href>` inside an `<img>`-loaded SVG does nothing on GitHub; every clickable social item must be its own SVG tile wrapped in `<a href>` in `README.md`.

---

## 3. Constraints

- **GitHub Markdown & SVG sandbox:**
  - SVGs rendered via `<img>` / `<picture>` cannot execute JavaScript and cannot handle internal `<a>` clicks. All links must wrap each tile in `README.md`.
  - GitHub strips `target="_blank"` from links; do not fight this.
  - Pure CSS `@keyframes` animations inside `<style>` tags work in GitHub-rendered SVGs (used sparingly for subtle polish, e.g., pulsing status dot, gentle reveal/cursor blink).
- **SVG size budget:** Keep each generated SVG under **150 KB** (Hero may use an optimized monochrome vector SVG or small embedded monochrome PNG/WebP data URI if needed, staying comfortably under 150 KB).
- **Font consistency:** Embed `.woff2` fonts as base64 `@font-face` inside SVGs (or subsetted fonts) so typography renders identically across macOS, Windows, Linux, and mobile.
- **Account context (`ramanoxy`):** Account created June 2025 (26 public repos). Stats and activity cards should present metrics gracefully for a ~1–2 year account without awkward empty multi-year timelines.
- **Node.js runtime:** Standard Node.js LTS (20+ / 22+) ESM (`.mjs`), zero or minimal npm dependencies.

---

## 4. Approaches Considered

1. **Approach 1: Clean-slate Node.js SVG Generator + GitHub Actions *(Selected)***
   - Build a streamlined Node.js (`.mjs`) generator specifically for `ramanoxy`'s 5 sections: fetch GitHub GraphQL → derive metrics → render light/dark SVG tiles → generate `README.md` from a template → run daily via GitHub Actions.
   - *Trade-off:* Slightly more initial setup than external widgets, in exchange for 100% visual cohesion, zero third-party outage risk, full control over the monochrome manga aesthetic, and a clean codebase with no dead code.
2. **Approach 2: Fork & Trim `ilramdhan/ilramdhan`**
   - Clone `ilramdhan`, delete 10+ unused cards (WakaTime, blog, certs, OSS, projects, etc.), and reskin `theme.mjs`.
   - *Trade-off:* Faster day-one start, but inherits unused abstractions (`loud` vs `calm` dual-theme system, sitemap parser, WakaTime collector) and layout structure built for a different visual style.
3. **Approach 3: Custom Hero SVG + Third-Party Widgets (`github-readme-stats`, `streak-stats`)**
   - Hand-craft only Hero and Socials; rely on external widget URLs styled in black/white for Stats, Streak, and Languages.
   - *Trade-off:* Minimal code and no Actions needed for stats, but typography, borders, and alignment will never match across services, and third-party widgets frequently hit rate limits or lag.

**Why Approach 1:** The user specifically wants a distinctive, cohesive Monochrome Japanese Editorial / Manga Minimalist identity across all 5 sections. Building a lean generator from scratch gives total design control while keeping the codebase tiny and maintainable.

---

## 5. Visual & Theme System *(User's direction + Designer's proposals)*

### Palette (Pure Monochrome — Light & Dark)
*Proposal (for user confirmation):*
- **Light Mode (Manga Paper):**
  - Surface / Card bg: `#F7F6F2` (warm off-white manga paper)
  - Inner tile / elevated box: `#FFFFFF`
  - Primary ink (headings, main numbers): `#111111` (sumi ink)
  - Secondary text: `#4A4A48`
  - Muted / micro-labels: `#7A7A76`
  - Hairline stroke / borders: `#111111` (crisp 1.5px editorial frame) and `#DCDAD3` (subtle inner dividers)
  - Track / empty bars: `#E5E3DC`
- **Dark Mode (Inverted Sumi Ink):**
  - Surface / Card bg: `#0F0F0F`
  - Inner tile / elevated box: `#171717`
  - Primary ink: `#F5F4F0`
  - Secondary text: `#B5B4AE`
  - Muted / micro-labels: `#7A7974`
  - Hairline stroke / borders: `#F5F4F0` (subtle 1px–1.5px or `#2E2E2C` frame with crisp contrast) and `#2A2A28` (inner dividers)
  - Track / empty bars: `#262624`

### Manga Editorial Motifs
- **Card headers *(Assistant's call)*:** Primary English index label (`01 // PROFILE`, `02 // STATS`, `03 // ACTIVITY`, `04 // LANGUAGES`) paired with a subtle katakana subtitle (`プロフィール`, `統計`, `活動`, `言語`) rendered via lightweight system CJK fallback (`"Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif`) so SVGs stay tiny with zero CJK font bundling. The Socials strip stays a compact single row of clickable tiles with no separate header banner.
- **Subtle halftone / screentone SVG `<pattern>`:** Used sparingly as a corner accent or background texture behind the Hero panel and chart highlights—never obstructing text legibility.
- **Crisp geometry:** Sharp or subtly rounded corners (`rx="8"` or `rx="6"`), clean editorial divider rules, high-contrast black-on-white pill badges (inverted in dark mode).
- **Typography *(Assistant's call)*:**
  - Display / Headings: `Bricolage Grotesque` or `Space Grotesk` (bold geometric editorial)
  - Body: `Inter`
  - Technical / Labels / Numbers: `JetBrains Mono`

### Hero Anime Line-Art Illustration *(User's reference)*
- Based on the user-supplied monochrome manga ink reference (Goku & Shenron black-and-white manga line-art, saved from session reference into `profile/assets/` during implementation).
- Processed into two lightweight, transparent-background monochrome PNG/WebP assets (black ink for light mode, inverted crisp white ink for dark mode), cropped to frame Goku + Shenron dramatically in the right panel of the Hero card.
- Embedded as a compact base64 `<image>` inside `hero-light.svg` and `hero-dark.svg`, compressed so each Hero SVG stays comfortably under the **150 KB** budget.

---

## 6. Content & Card Specifications

The generated `README.md` assembles 5 sections in a centered container (`width="100%"` for full-width cards, two `width="50%"` side-by-side cards for Stats + Activity):

1. **Hero Card (`hero-{light,dark}.svg`, 100% width, e.g. `880×320`)**
   - Top bar: `01 // PROFILE` · `プロフィール` + `GITHUB.COM/RAMANOXY` on left; pulsing status pill (`● OPEN TO COLLABORATION`, editable in `profile.json`) on right.
   - Main identity: Display name **`Alif`** (`@ramanoxy`), role **`Web & AI Engineer`**, 1-line tagline (default proposal: `Building crisp web apps & practical AI systems.`, editable in `profile.json`), and compact focus pills (`Web Engineering`, `AI Engineering`).
   - Right panel: Processed monochrome manga ink artwork (Goku & Shenron reference) framed cleanly in a subtle manga panel/halftone backdrop.
   - Clicking Hero links to portfolio/website if set in `profile.json`, falling back to `https://github.com/ramanoxy`.

2. **Profile Views Badge (centered below Hero)**
   - Monochrome `komarev.com/ghpvc/?username=ramanoxy&label=PROFILE%20VIEWS&color=111111&labelColor=F7F6F2&style=flat-square` (with `<picture>` light/dark variant so it looks crisp in both themes).

3. **GitHub Stats (`stats-{light,dark}.svg`, 50% width, e.g. `432×420`)**
   - Header: `02 // STATS` · `統計` · `GITHUB · SINCE 2025`
   - Hero number: All-time public contributions + `+N in the last 12 months`
   - 12-month bar sparkline (`J F M A M J J A S O N D`) with the peak month highlighted in solid ink (and subtle halftone pattern).
   - 2×3 mini metric grid: `Commits`, `Pull Requests`, `Code Reviews`, `Issues`, `Stars Earned`, `Followers`.

4. **Activity / Streak (`activity-{light,dark}.svg`, 50% width, e.g. `432×420`)**
   - Header: `03 // ACTIVITY` · `活動` · `STREAK · LAST 12 MONTHS`
   - Hero number: Longest streak (`N days in a row.`) + circular progress ring (`XX% DAYS ACTIVE`).
   - Coding personality pill *(Assistant's call: derived purely from `contributionCalendar` daily/weekday rhythm—e.g. `Always Shipping`, `Steady Builder`, `Weekend Crafter`, `Sprint Mode`—avoiding extra hourly commit-timestamp queries)* + subtitle (`active on X of the last 365 days`).
   - Compact 52-week monochrome dot heatmap (4 grayscale intensity levels).
   - Day-of-week bar chart (`Sun`–`Sat`) with peak day highlighted in solid ink.

5. **Top Languages (`languages-{light,dark}.svg`, 100% width, e.g. `880×185`)**
   - Header: `04 // LANGUAGES` · `言語` · `TOP LANGUAGE · PUBLIC REPOS`
   - Primary language callout (e.g. `Vue 42%`) with large editorial typography.
   - Segmented horizontal bar in distinct monochrome shades + SVG hatch/dot patterns (solid ink, 70% gray, diagonal hatch, halftone dots, 35% gray, hairline outline) so each language segment is visually distinguishable even in pure monochrome!
   - Legend row with matching mini swatches + language name + percentage (top 6 languages).

6. **Socials Strip (`social-<key>-{light,dark}.svg`, horizontal row of equal-width clickable tiles)**
   - Built-in monochrome SVG icon support for `github`, `linkedin`, `website`, `instagram`, `x`, `email`, and `discord`.
   - `profile/data/profile.json` ships pre-filled with `github` (`https://github.com/ramanoxy`) plus clearly marked editable entries for `linkedin`, `website`, `instagram`, and `email` so Alif can paste his real handles/URLs or toggle entries on/off in seconds.
   - Each tile shows a clean monochrome icon + platform label + handle/CTA, wrapped in `<a href="...">` in `README.md`.
   - Grid auto-adjusts tile width based on the number of enabled socials (e.g., 4 tiles = `25%` each, 5 tiles = `20%` each).

---

## 7. Data, Generator & Automation Architecture

### Proposed Directory Structure
```text
ramanoxy/
├── .github/
│   └── workflows/
│       └── profile.yml          # Daily cron (00:00 UTC) + workflow_dispatch
├── README.md                    # Generated output (do not edit manually)
├── profile/
│   ├── package.json             # ESM ("type": "module"), scripts: build, offline, test
│   ├── data/
│   │   ├── profile.json         # Editable personal info, tagline, status, socials
│   │   └── stats.json           # Cached GitHub GraphQL snapshot (fallback)
│   ├── assets/
│   │   ├── fonts/               # Local .woff2 font files
│   │   ├── hero-art-light.png   # Transparent black-ink manga art (from user reference)
│   │   └── hero-art-dark.png    # Transparent inverted white-ink manga art
│   ├── templates/
│   │   └── README.md            # Layout template with <!-- tiles: ... --> slots
│   ├── src/
│   │   ├── index.mjs            # CLI entry (--offline, --only=<prefix>)
│   │   ├── readme.mjs           # Template -> root README.md renderer
│   │   ├── github/
│   │   │   ├── client.mjs       # GitHub GraphQL fetch client (uses GH_TOKEN)
│   │   │   ├── queries.mjs      # Queries for user profile, contributions, repos/languages
│   │   │   └── collect.mjs      # Orchestrates fetch + snapshot assembly
│   │   ├── stats/
│   │   │   ├── derive.mjs       # Computes streak, active days, weekday histogram, top languages
│   │   │   └── validate.mjs     # Validates profile.json schema
│   │   ├── render/
│   │   │   ├── theme.mjs        # Monochrome light & dark palettes + halftone/hatch patterns
│   │   │   ├── fonts.mjs        # Base64 .woff2 loader
│   │   │   └── svg.mjs          # Base SVG card wrapper, escaping, size budget check
│   │   └── cards/
│   │       ├── index.mjs        # Registry of all tiles
│   │       ├── hero.mjs
│   │       ├── stats.mjs
│   │       ├── activity.mjs
│   │       ├── languages.mjs
│   │       └── socials.mjs
│   ├── dist/
│   │   └── cards/               # Generated SVG files (committed)
│   └── test/
│       └── selfcheck.test.mjs   # Node built-in test runner: validates SVGs, size budget, README slots
```

### Data Collection & Fallback Rules
- **Public-only scope *(Decided by user)*:** Uses GitHub Actions' built-in `GITHUB_TOKEN` (`GH_TOKEN` locally via `gh auth token` or env var)—no Personal Access Token or extra secret setup needed. All stats, activity, and language metrics reflect public GitHub data.
- On live run: fetches GitHub GraphQL data → writes `profile/data/stats.json` → derives metrics → renders all light & dark SVGs → removes stale `.svg` files from `profile/dist/cards/` → renders root `README.md`.
- On API failure: logs a clear warning and renders from the last-good `profile/data/stats.json` snapshot (never fails silently with blank cards).
- Local development: `node src/index.mjs --offline` renders immediately from `stats.json` without hitting GitHub API; `--only=hero` re-renders a single card prefix for fast visual iteration.

### Verification / Self-Check
- `npm test` (using Node's native `node:test`) checks:
  - Every generated SVG is well-formed XML, non-empty, and under the 150 KB size budget.
  - Every tile registered in `cards/index.mjs` is placed in `README.md` (no orphan tiles).
  - Both light and dark variants exist for every themed tile.
  - `derive.mjs` unit tests for streak calculation, active days percentage, and language percentages summing cleanly.

---

## 8. Decisions Made vs. Left to the Builder

### Decided by User
- Audience & goal: Visitors to `github.com/ramanoxy`; first impression *"wow, this person is cool as a Web & AI Engineer"*.
- Theme: Monochrome Japanese Editorial / Clean Manga Minimalist (light + dark mode).
- Scope: 5 sections matching the uploaded reference—Hero, Profile Views, GitHub Stats (50%) + Activity/Streak (50%), Top Languages (100%), and Socials strip.
- Display name: **`Alif`**.
- Hero anime artwork: User-supplied Goku & Shenron monochrome manga ink reference (`media_1798198402330_b3a97938.jpg`), processed into transparent light/dark monochrome assets embedded in Hero.
- Metrics scope: **Public only** (using built-in `GITHUB_TOKEN`, zero PAT setup).
- Implementation approach: Approach 1 (custom lean Node.js SVG generator + GitHub Actions).

### Assistant's Calls (check while reading)
- **Monochrome palettes:** `#F7F6F2` / `#111111` (light) and `#0F0F0F` / `#F5F4F0` (dark).
- **Card headers & Japanese labels:** English primary (`01 // PROFILE`) + subtle katakana subtitle (`プロフィール`) via lightweight system font fallback (no CJK font bloat); Socials stays a compact row without a separate header card.
- **Coding personality pill:** Derived purely from daily/weekday rhythm in `contributionCalendar` (no extra hourly commit-timestamp queries).
- **Top Languages monochrome bar:** Differentiated using grayscale shades + SVG manga hatch/halftone patterns.
- **Editable defaults in `profile.json`:** Default Hero tagline (`Building crisp web apps & practical AI systems.`), status pill (`OPEN TO COLLABORATION`), and built-in monochrome icons for GitHub, LinkedIn, Website, Instagram, X, Email, and Discord (pre-populated with `github.com/ramanoxy` + editable placeholders for other socials).

### Left to the Builder
- Exact SVG layout coordinates, spacing, CSS `@keyframes` timings, and halftone pattern dot density.
- Exact GraphQL pagination/query structure for multi-year contribution totals (2025–present) and language weighting.
- Internal helper decomposition inside `profile/src/`.
