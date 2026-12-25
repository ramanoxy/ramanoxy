# Profile Generator

Monochrome SVG card & `README.md` generator for `@ramanoxy`. Zero external npm dependencies (Node.js 22+).

## Configuration

Edit [`profile/data/profile.json`](./data/profile.json) to customize profile copy and links:

- `username`, `name`, `role`, `tagline`, `status`, `location`, `heroUrl`
- `pills`: array of short role/focus badges shown on the hero card
- `socials`: ordered list of `{ key, label, handle, url, enabled? }` entries rendered as social cards. Set `"enabled": false` to hide an unconfigured social card, and toggle `"enabled": true` after filling in your real handle and URL (at least one social must remain enabled).

## Usage

Run all commands from `profile/`:

```bash
cd profile
```

### Offline Preview

Re-renders all light/dark SVG cards and root `README.md` using the cached snapshot in `profile/data/stats.json` (no network calls):

```bash
npm run offline
```

### Live Refresh

Fetches fresh public GitHub GraphQL stats, updates `profile/data/stats.json`, and regenerates all cards and `README.md`:

- **Bash / zsh:**
  ```bash
  GH_TOKEN=$(gh auth token) npm run build
  ```
- **Windows PowerShell:**
  ```powershell
  $env:GH_TOKEN = gh auth token; npm run build
  ```

(`GITHUB_TOKEN` is also accepted; if the live fetch fails, `src/index.mjs` falls back to `profile/data/stats.json`.)

### Single-Card Re-render

Filter rendered cards by tile key prefix (`hero`, `stats`, `activity`, `languages`, `social-`):

```bash
node src/index.mjs --only=hero
```

Add `--offline` to skip the GitHub API fetch while iterating on a single card. Note that `--only` only updates matching SVGs in `profile/dist/cards/` and leaves root `README.md` untouched.

### Tests

```bash
npm test
```

## Automation

Root [`README.md`](../README.md) is generated from [`profile/templates/README.md`](./templates/README.md) — do not edit root `README.md` directly.

[`.github/workflows/profile.yml`](../.github/workflows/profile.yml) runs daily at `00:00 UTC` (and on manual `workflow_dispatch`), refreshes stats and SVGs using `secrets.GITHUB_TOKEN`, runs `npm test`, and commits changes only when `README.md`, `profile/data/stats.json`, or `profile/dist/cards/` actually change.
