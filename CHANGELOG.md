# Changelog

## 4.0.0

### Added

- `package-lock.json` — dependency versions are now pinned/reproducible
  (`npm ci` installs exactly what was tested).
- `npm run check` / `npm test` health check (`scripts/check.js`):
  syntax-checks every JS file, validates `config.json`, detects duplicate
  command names/aliases, and verifies every `require()` has a matching
  dependency.
- CI is now a real check instead of a bot run: `.github/workflows/main.yml`
  uses Node 22 + `actions/checkout@v4` / `actions/setup-node@v4`, installs
  with `npm ci`, and runs the health check. The bot is no longer started in
  CI (it needs real Facebook cookies, which must never be committed).
- `.nvmrc` (Node 22), `appstate.example.json` template, and this changelog.

### Changed

- Version bumped `3.0.0` → `4.0.0` (`package.json` + `config.json`;
  the startup banner in `Sahu.js` reads the version from `package.json`).
- `sahu-fca` pinned to `13.0.0` (was the floating `"latest"` tag).
- Runtime/state files are no longer tracked in git and are regenerated
  automatically: `appstate.json`, `includes/data.sqlite`, and
  `Script/commands/cache/*` (see `.gitignore`).
- README rewritten for the v4 setup flow.

### Removed

- Broken `npm run login` script (it pointed to a non-existent `login`
  file). Use the appstate setup in the README, then `npm start`.
- Unused dependencies `yt-search` and `ytdl-core` (verified: no usage
  anywhere in readable code or in `Main.js`; the dead `require("ytdl-core")`
  in `utils/index.js` was removed).

### Known issues (intentionally unchanged in 4.0.0)

- `Main.js` and `Script/commands/cpt.js` are obfuscated; they were not
  modified.
- The deprecated `request` package is still used by 10 files
  (Admin, Help, Helpall, Owner, boypp, emojimix, girlpp, noti, notice,
  profile). Migrating those to `axios`/`fetch` is planned for a later
  release; it needs per-command runtime testing against Facebook.
