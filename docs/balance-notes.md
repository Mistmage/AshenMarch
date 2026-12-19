# Balance & Bug Notes

Known issues / flags found during the reorganization. Fixes marked ✅ were
applied as part of the data-driven refactor; the rest are still open.

## Added in the content-expansion pass

- ✅ **Campfire pool expanded** — 7 Common / 6 Rare / 6 Epic events
  (was 4 / 3 / 3). Pools: Salvage, Ashen Stories, Scarecrow Eyes (Common);
  Omen, Ember Grub Feast, Midnight Duel (Rare); War Horn, Soul Trade,
  Dice of Fates (Epic).
- ✅ **Two new classes (total 8)** — `Mage` (passive: all ally on-turn
  abilities fire 1 round earlier; active: Overcharge) and `Blood Warchief`
  (passive: +1 XP to every survivor after each win; active: War Cry).
- ✅ **8-class pull cap** — when >8 classes exist, the hero select screen
  shows 8 random ones (`pickHeroPull` in `ui/render.js`, cap = 8).
- ✅ **Broker passive changed** — no longer a buy discount; now
  "first unit sold each camp sells for double price" (`doubleSellUsed`
  flag resets each camp).
- ✅ **Unit tags** — every unit carries a `tags: []` (origin: human /
  beast / undead / spirit; role: archer / performer / guardian / mystic /
  spearman / rogue / mage / cleric / knight / outlaw / summoner). One unit
  can hold several — they are added in packages.
- ✅ **Mage unit package** — 4 new units (`archmage`, `hexmage`,
  `stormcaller`, `voidweaver`): low base stats, long on-turn cooldowns
  (4–5 rounds), devastating effects. Introduced the `frozen` battle status
  (frozen units skip their clash round) and `atkDebuff` (hex).
- ✅ **All 6 original items restored + 6 new** (12 total): Stew, Grim
  Tobacco, Ash Dagger, Grave Rope, Worn Talisman, Bone Torch. Items now
  carry tags too (potion / food / tool / weapon / armor / charm).
- ✅ **Battle speed 0.5x added; 1x slowed 30%** — speed map is now
  `{0.5: 0.5, 1: 0.7, 2: 2, 3: 3}` so 1x plays 30% slower than the raw
  timings, and 0.5x is half of that. New `btn-spd-05` in the HUD.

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
- ✅ **Campfire showed 4 options** — the `Common` pool had 4 entries and the
  picker rendered the whole pool. `rollCampfire` now rolls exactly 3 random
  choices from the rarity pool (Fisher–Yates); `mourn` only enters the pool
  once the graveyard is non-empty.
- ✅ **Battle arena froze / looked bugged mid-clash** — the engine mutated
  the battle arrays but nothing re-rendered the cards after the initial
  paint, so HP changes, deaths and summons were invisible and it read as
  "clash bugged, animations missing". The engine now emits an `onRender`
  event after every mutation step; `ui/fx.js` re-renders the arena on it
  (via `setArenaRenderer`). Lunge animations also now remove themselves
  after the keyframe instead of leaving cards stuck mid-lunge.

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
