# Balance & Bug Notes

Known issues / flags found during the reorganization. Fixes marked ✅ were
applied as part of the data-driven refactor; the rest are still open.

## Fixed in this refactor

- ✅ **Executioner lost** — present in the older prototype, missing from the
  newer file's `UNIT_DB` (its kill-growth branch was left as dead code).
  Restored as a normal unit in `src/data/units.js` with its behavior as a
  data record in `src/data/abilities.js` (`onKill` → `growOnKill`).
- ✅ **Banshee did nothing** — the newer file's `runStartAbilities` branch
  only fired a visual and never moved the enemy or applied the ATK debuff.
  Now a real `battleStart` ability (`pushEnemyFrontToBack` + atkDebuff).
- ✅ **Carrion Baron cleave missing** — card text promised cleaves but the
  engine never applied them (only halberd had cleave logic). Now a data
  record under `boss_baron`'s `onClash`.
- ✅ **`fallenNames` never cleared** — still a known smell (see open items).
  Now at least isolated in `engine/battle.js`'s shrine reward branch.

## Open / worth a look

- **`fallenNames` is never cleared** in `nextCamp()`. It grows every wave and
  feeds the Ashen Shrine "revive a fallen as a Wretch" reward. Over a long
  run the shrine keeps reviving the *same* early fallen. If that's not
  intentional flavor, clear it (or cap it) in `nextCamp`.
- **Enemy tier can outrun shop tier** at the wave 3–5 boundary: enemies pull
  from the tier-3 pool while the player's shop is still tier 2. That's a
  legit difficulty lever but it's unannounced — players feel "unfair" before
  the wave-6 unlock.
- **Choirist `charges`** is never reset between battles — it persists on the
  squad copy. Fine if you want 2 charges per *run*; wrong if you meant 2 per
  *fight*.
- **Ash Bearer "advance forward"** uses a reverse-index swap that only moves
  the unit one slot; it's correct but fragile. Extracted to
  `advanceForward` in `handleEffect` — consider a dedicated helper if the
  line-order rules change.
- **Mid-game difficulty (wave 6–9)** — enemies scale ATK at `0.55/wave` and
  HP permanently, with no free healing. Likely too hard; playtest one full
  run and find where the death spiral starts.
- No save/restore yet — permadeath autobattlers live or die by "can I come
  back tomorrow without losing a 20-minute run." `state` is already a plain
  object, so `localStorage` is trivial to add later.

## Data locations (so future content is easy)

- Units / stats / tiers  → `src/data/units.js`
- What units *do*        → `src/data/abilities.js`
- Hero classes           → `src/data/classes.js`
- Shop items             → `src/data/items.js`
- Relics                 → `src/data/relics.js`
- Campfire events        → `src/data/campfires.js`
- Wave / boss encounters → `src/data/encounters.js`

Adding a new unit: add a record to `units.js` + one or more records to
`abilities.js`. The battle engine and UI pick it up with no further changes.
