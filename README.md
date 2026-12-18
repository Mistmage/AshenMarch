# Ashen March

Grimdark permadeath autobattler. Single-page, no build step — open `index.html` or serve the folder.

## Layout

```
index.html            shell + layout only, loads everything as ES modules
src/
  data/               pure content — units, classes, abilities, items, relics, campfires, encounters
  engine/             state, battle, shop, events (data-driven, no per-unit if-chains)
  ui/                 render, fx, audio
  main.js             bootstrap + event wiring
docs/
  balance-notes.md    known issues / balance flags
```

## Data model

All gameplay content lives in `src/data/` as plain records. The battle engine
resolves effects by iterating `ABILITIES` / `RELICTIONS` rather than
hardcoding unit IDs, so adding a new unit = adding a record + ability entry,
never touching the engine loop.

## Running it

- **Local dev:** `node tools/serve.cjs` then open <http://localhost:8099>
  (no build step, no dependencies — ES modules served straight).
- **Tests:** `npm test` (4 suites: data smoke test, per-hero battle sim,
  full 10-wave march sim, DOM-shim boot of `main.js`).

## GitHub Pages

The repo is a static site. To publish: Settings → Pages → deploy from the
`main` branch, root `/`. No build step needed. (Optional: add
`tools/gh-pages.json` or just point Pages at the repo root.)
