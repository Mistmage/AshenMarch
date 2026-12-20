# Working Notes — Bug Investigation & Fixes

## Verification log

### Gold double-count — PERCEPTION, not a code bug
Traced `finishClash`:
```js
state.gold += p.reward.gold ?? 0;   // line 719
state.gold += 5;                    // line 740 (stipend)
```
Added exactly once each. `nextCamp` adds no gold. The victory modal displays
the breakdown which makes it *feel* like double. Fix: merge into one display
line and log one combat-log entry.

### Relic box — CONFIRMED BROKEN
`state.relicBoxPending = true` is set in `finishClash` but never consumed.
No UI exists for "pick 1 of 3 relics". Full flow must be built:
1. `finishClash` sets `relicBoxPending` + stores 3 rolled relic ids in
   `state.pendingRelicChoices`.
2. On camp entry (`nextCamp`), if `relicBoxPending`, show a modal with 3
   relic cards (emoji, name, desc, sideEffect).
3. Player clicks one → added to `state.relics`, flag cleared.

### Items in shop — LIKELY WORKING, but toast is wrong
`rollShop` produces 3 items from a 12-item pool. `renderCamp` renders them.
The real bug: `main.js` hardcodes the "Blood Vial" toast for ALL "all"-target
items. Also no test asserts item count. Will add both.

### Relic visibility — CONFIRMED WEAK
Relics are tiny HUD pills with `title` tooltips. No detail modal, no
prominent gain notification. Will add:
- Relic inventory modal (click "Relics" button)
- Relic gain card in victory modal (with side-effect warning)

### Speed — CONFIRMED INVERTED
Current: `ms / (1.3 - 0.15*(s-1))` — divides, making 1x *faster* than raw.
Correct: `ms * factor` where factor = {0.5: 1.15, 1: 1.30, 2: 0.40, 3: 0.25}.

### Log messages — CONFIRMED SPARSE
Only 5 units have custom log lines in `abilityLogLine`. Many `handleEffect`
cases (moveSelfToFront, armyAtkBonus, allyBeastAtkBonus, inheritStats, etc.)
emit no `onLog`. Will add descriptive logs to every case.

## Implementation order

1. Fix speed factor (battle.js) — quick, high impact
2. Add missing onLog emits (battle.js) — quick, high impact
3. Add per-ability sleep in main loop (battle.js) — medium
4. Relic box flow (state.js, events.js, render.js, main.js, index.html) — medium
5. Relic inventory modal (render.js, main.js, index.html) — medium
6. Fix gold display (battle.js, render.js) — quick
7. Fix Blood Vial toast (main.js) — quick
8. Add shop item test (test/smoke.mjs) — quick
9. Combat log readability (fx.js, styles.css) — medium
10. New content: enemies, relics, units, items, campfires — large
