# Investigation Notes — Battle Flow & Rewards Bugs

Date: 2026-12-20
Status: in progress

## Reported problems

1. **Relic box reward does not work** — rewards are notification-only, not interactive.
2. **Battle flow is extremely junky.**
3. **Gold rewards are given twice.**
4. **Owned relics not shown clearly**; no way to learn what they do; not shown when picked up from rewards.
5. **Items are missing from the shop.**
6. **Combat is extremely fast and lacks clear animations** to understand what happens and why.
7. **Many abilities do not write proper log messages** — makes the battle hard to follow.

## Root-cause analysis (in progress)

### Gold given twice
- `finishClash` in `battle.js` does `state.gold += p.reward.gold` AND `state.gold += 5` (stipend).
- `nextCamp` in `events.js` calls `rollShop(true)` — no gold there.
- But the victory modal displays `+5g stipend` while `finishClash` already added it. The display is fine.
- The real double-count: `finishClash` adds `p.reward.gold` to `state.gold` **and** the reward is also shown
  in the modal as "Claimed: ...g" — but the gold is actually added once. Need to verify `nextCamp` doesn't re-add.
- **Likely cause**: `finishClash` adds `p.reward.gold` once. The victory modal `showVictoryModal` is display-only.
  But check whether `nextCamp` or any other path adds gold again.

### Relic box does not work
- `relicbox` item in `items.js` has `reward: 'relicBox'` and `apply: () => {}` (no-op).
- `finishClash` checks `item.id === 'relicbox'` and sets `state.relicBoxPending = true`.
- **Nobody consumes `relicBoxPending`** — no code picks 1 of 3 random relics. This is the bug.
- Also: relic box is excluded from the item shop by `rollShop` (`excludesBoxes`), so it can only come
  as an encounter reward. When it does, the "pick 1 of 3" flow is missing entirely.

### Items missing from shop
- `rollShop` in `shop.js` filters `itemPool` with `excludesBoxes` (removes relicbox/unitbox). Good.
- But `itemPool` is just `ITEM_DB` filtered — it does NOT use the merchant's `stockTier` for items.
- Check: the item merchant variant `stockTier` is never applied to the item pool. Items have no tier field,
  so all 12 non-box items should appear. The grid shows 3 slots. This should work…
- **Possible cause**: `renderCamp` in `render.js` renders `state.shopItems` — if `rollShop` was never called
  with items, or the item pool filter removed everything. Need to trace the actual DOM.
- Another possibility: the shop items grid only shows 3 items, but the "Dark Provisions" panel may be hidden
  or the item cards not clickable. Need to check `index.html` and the delegated click handlers in `main.js`.

### Relics not shown clearly
- `updateChrome` in `render.js` shows a `relic-bar` with `relic-list` — but only shows name+emoji,
  no tooltip/description beyond `title` attribute.
- When a relic is gained from a reward, the victory modal shows it in `vic-reward` text but there's no
  dedicated "you received this relic, here's what it does" callout.
- Need: a relic detail modal or tooltip system; show relic gain prominently in the victory screen.

### Battle flow junky / too fast
- `battle.js` uses a `sleep` with `speedFactor()` that divides ms by the factor.
  At 1x the factor is `1.3` so delays are `ms/1.3` — slightly faster than raw ms.
  At 0.5x factor is `1.3 - 0.15*(0.5-1) = 1.425` — slower.
  The comment says "1x = 30% slower than raw ms" but the math gives faster, not slower.
  The speed factor formula is inverted from the intent.
- **Many `sleep` calls are inside `if (!state.battleSkip)` guards** — so at non-skip speeds the sleeps run,
  but the lunge animation delay is only `190ms`. The round-end sleep is `300ms`.
- The user says "after battle start, everything happens at once" — likely the `sleep(360)` at start and
  the `sleep(220)` per start-ability are too short, and the per-round sleeps are insufficient.
- Also: `processDeaths` has a `sleep(320)` per death but that's inside the death loop; the main clash loop
  only sleeps `300ms` at the end of each round.

### Log messages missing
- `abilityLogLine` in `battle.js` has a hardcoded map of unit ids → log strings. Any unit NOT in that map
  falls back to `🔔 ${u.name} acts (Turn ${round}).` which is generic.
- Many effect handlers (`handleEffect`) emit `onLog` messages, but some (like `gainShield`, `gainAtk`,
  `applyBleed`, `moveSelfToFront`, `allyBeastAtkBonus`) do NOT emit a log line.
- Need: ensure every effect type emits a meaningful log line; make the log visible and readable.

## Plan of attack

1. **Fix gold double-count**: trace exactly where gold is added; ensure `finishClash` adds reward gold once
   and the stipend once, and that no other path re-adds.
2. **Fix relic box**: implement the "pick 1 of 3 random relics" flow. Show it in the victory modal
   as an interactive choice, not a notification.
3. **Fix items in shop**: trace `rollShop` → `state.shopItems` → `renderCamp` → DOM. Add a test.
4. **Relic visibility**: add a relic detail UI (tooltip on hover, or a modal on click). Show gained relics
   prominently in the victory modal.
5. **Battle pacing**: fix the speed factor formula so 1x is actually slower than raw. Increase per-round
   delays. Ensure animations (lunge, hit) have enough time to play.
6. **Log messages**: add `onLog` emits for every effect type. Make the combat log auto-scroll and readable.
7. **Add new content**: more enemies, bosses, relics, units, items, campfire events.

## Files to touch

- `src/engine/battle.js` — gold, relic box, pacing, log messages
- `src/engine/events.js` — `nextCamp` gold check
- `src/engine/shop.js` — item pool
- `src/data/items.js` — relicbox/unitbox apply closures
- `src/ui/render.js` — victory modal, relic bar, log rendering
- `src/main.js` — delegated click handlers for relic box choice
- `index.html` — victory modal structure, relic detail modal
- `test/` — add tests for shop items, relic box, gold accounting
