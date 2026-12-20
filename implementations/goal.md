# Goal: Fix battle flow, rewards, relics, shop & pacing

Date: 2026-12-20

## User-reported problems (verified against code)

### 1. Gold rewards given twice — VERIFIED
`battle.js` `finishClash` does:
```js
state.gold += p.reward.gold ?? 0;   // reward gold
// ...
state.gold += 5;                    // wave stipend
```
The victory modal (`render.js` `showVictoryModal`) builds the reward line as:
```js
if (r.gold) parts.push(`💰 +${r.gold} Gold`);
// ...
parts.push(`+5g stipend`);
```
This is **display only** — the gold is actually added once. BUT the modal shows
`"Claimed: 💰 +10 Gold · +5g stipend"` which reads like the reward is 15g total,
while the actual `state.gold` only went up by `reward.gold + 5`. The display is
misleading but not a double-add.

**However** — check `events.js` `nextCamp`: it does NOT add gold. So the gold is
added once in `finishClash`. The "given twice" is likely a **perception issue**:
the modal shows the reward breakdown, and the HUD gold counter jumps by the same
amount, making it feel like it was added twice. OR the user is seeing the reward
gold AND the stipend as two separate additions in the log.

**Action**: Make the gold accounting transparent. Log a single line:
`"Battle rewards: +10g (reward) +5g (stipend)"` in the combat log. Ensure
`finishClash` adds gold exactly once. Remove the stipend from the reward display
in the modal (or merge into one number).

### 2. Relic box reward does not work — VERIFIED
`items.js`:
```js
{
  id: 'relicbox', name: 'Relic Box', ...
  reward: 'relicBox',
  apply: () => {}   // no-op
}
```
`battle.js` `finishClash`:
```js
if (item.id === 'relicbox') {
  state.relicBoxPending = true;   // sets a flag...
}
```
**Nobody consumes `state.relicBoxPending`.** No code picks 1 of 3 random relics.
The flag is set and forgotten.

**Action**: Implement the relic-box choice flow. When `relicBoxPending` is true
on entering camp, show a "Choose 1 of 3 Relics" modal. Player picks one, it's
added to `state.relics`, flag cleared.

### 3. Items missing from the shop — VERIFIED
`shop.js` `rollShop`:
```js
let itemPool = ITEM_DB;
if (im.variant?.excludesBoxes ?? true) {
  itemPool = ITEM_DB.filter(i => i.id !== 'relicbox' && i.id !== 'unitbox');
}
// 12 items remain. Roll 3.
```
This looks correct. The 3 items go into `state.shopItems`. `renderCamp` renders
them. **But** — the item merchant variant has `stockTier` which is never applied
to the item pool. Items have no tier field, so this should be fine.

**Possible real bug**: `main.js` line 222-223:
```js
if (res.ok && !res.targeting) { AudioFX.heal(); showToast('🧪 Blood Vial healed entire warband +2 HP.', 'good'); }
```
This toast is **hardcoded to "Blood Vial"** for ALL "all"-target items. If the
player uses Ashen Stew or Bone Torch, the toast still says "Blood Vial healed
entire warband +2 HP". This is a bug but not "items missing".

**Most likely cause of "items missing"**: The shop renders `state.shopItems`
which is an array of `{ item, frozen, sold }`. If `rollShop` was never called
or failed silently, the array is empty. Check: `beginMarch` calls `rollShop(false)`
which should populate it. The dom-boot test passes, so the DOM renders.

**Action**: Add a console trace. Also check if the "Dark Provisions" panel is
visually hidden or the item cards are not clickable due to CSS/z-index issues.
Add a test that asserts `state.shopItems.length === 3` after `rollShop`.

### 4. Owned relics not shown clearly — VERIFIED
`render.js` `updateChrome`:
```js
document.getElementById('relic-list').innerHTML = state.relics.map(r =>
  `<span ... title="${r.desc}">${r.emoji} ${r.name}</span>`
).join('');
```
Relics show as tiny pills in the HUD with a `title` tooltip (hover-only). No
dedicated relic panel, no "what does this relic do?" modal. When a relic is
gained from a reward, it just appears in the `vic-reward` text line — no
prominent "You received: [relic emoji] [name] — [desc]" callout.

**Action**:
- Add a relic detail modal (click a relic pill → shows full desc + tags).
- In the victory modal, show gained relics as a prominent card with description.
- Add a "Relics" button in the HUD that opens a full relic inventory modal.

### 5. Battle flow junky / combat too fast — VERIFIED
`battle.js` `speedFactor`:
```js
function speedFactor() {
  const s = state.battleSleep ?? 1;   // wait, it's battleSpeed
  return Math.max(0.1, 1.3 - 0.15 * (s - 1));
}
```
At 1x: factor = 1.3. `sleep(ms)` → `setTimeout(ms / 1.3)`.
So 300ms becomes ~231ms. The comment says "1x = 30% slower than raw ms" but
the math makes it **faster**, not slower. The factor is inverted.

The user wants: 1x = 30% slower → factor should be `1/0.7 ≈ 1.43` (divide by 1.43).
0.5x = 15% slower → factor `1/0.85 ≈ 1.18`.
2x = 60% faster → factor `1/1.6 ≈ 0.625`.

The current formula `1.3 - 0.15*(s-1)`:
- s=0.5: 1.3 - 0.15*(-0.5) = 1.375 → ms/1.375 (slower than raw)
- s=1: 1.3 → ms/1.3 (faster than raw — WRONG, should be slower)
- s=2: 1.15 → ms/1.15 (barely faster)
- s=3: 0.95 → ms/0.95 (faster)

The user's spec: "1x 30% slower, 0.5x 15% slower, 2x 60% faster, 3x even faster."
So:
- 0.5x: delay = raw * 1.15 (15% slower)
- 1x: delay = raw * 1.30 (30% slower)
- 2x: delay = raw * 0.40 (60% faster, i.e. 40% of raw)
- 3x: delay = raw * 0.25 (75% faster)

This is a **piecewise or exponential** mapping, not linear. The user said
"not a speed map" — meaning the current `{0.5: 0.5, 1: 0.7, 2: 2, 3: 3}` map
was wrong. The linear formula is also wrong.

**Action**: Implement the correct delay multipliers:
```js
const SPEED_DELAY = { 0.5: 1.15, 1: 1.30, 2: 0.40, 3: 0.25 };
const sleep = (ms) => new Promise(r => setTimeout(r, state.battleSkip ? 8 : ms * (SPEED_DELAY[state.battleSpeed] ?? 1.3)));
```
Note: **multiply** by the factor, not divide. Factor > 1 = slower, < 1 = faster.

Also: increase base delays. The round-end sleep is 300ms, lunge is 190ms.
At 1x with factor 1.30: 390ms round, 247ms lunge. That's reasonable but the
user says "everything happens at once" — the **on-round abilities** fire with
no per-ability delay. The `sleep(220)` in `runStartAbilities` is per-unit, but
the main loop has no delay between ability firings.

**Action**: Add a `sleep` after each ability firing in the main loop. Increase
the base delays so the battle feels like it's playing out.

### 6. Log messages missing — VERIFIED
`abilityLogLine` in `battle.js`:
```js
const base = {
  drummer: `...`, archmage: `...`, hexmage: `...`,
  stormcaller: `...`, voidweaver: `...`
}[u.id];
return base || `🔔 ${u.name} acts (Turn ${round}).`;
```
Only 5 units have custom log lines. All others get the generic "acts" line.

Many `handleEffect` cases emit `onLog`:
- `freezeAll`, `hexAll`, `voidRift`, `buffAllFoes`, `beastPackHowl` — yes
- `gainShield`, `gainAtk`, `applyBleed`, `leech`, `cleave`, `moveSelfToFront`,
  `stealAtkFromFoe`, `allyBeastAtkBonus`, `armyAtkBonus`, `inheritStats`,
  `pullEnemyFront` — some do, some don't

`pullEnemyFront` emits a log. `moveSelfToFront` does NOT. `allyBeastAtkBonus`
is a no-op marker (just `break`). `armyAtkBonus` does NOT emit a log.

**Action**: Add `emit('onLog', ...)` to every effect case that currently lacks
one. Make the log lines descriptive. Ensure the combat log auto-scrolls to the
top (newest first) and is readable.

## Other improvements to make

- **Battle animations**: The lunge animation is 340ms but the round sleep at
  1x will be ~390ms. Ensure the animation completes before the next round.
  Add a brief "impact flash" between the lunge and the damage numbers.
- **Relic pickup**: When a relic is gained, show a dedicated "Relic Acquired"
  card in the victory modal with the full description and side-effect warning.
- **Combat log readability**: Group round events under a "Round N" header.
  Color-code: player actions green, enemy actions red, deaths bold red,
  heals green, damage white, criticals gold.
- **Items in shop**: Add a unit test that `rollShop` produces 3 non-box items.
  Fix the hardcoded "Blood Vial" toast.

## Files to modify

| File | Change |
|------|--------|
| `src/engine/battle.js` | Fix speed factor, add per-ability sleep, add missing log lines, fix gold accounting |
| `src/engine/state.js` | Add `relicBoxPending` handling, add `pendingRelicChoices` |
| `src/engine/events.js` | Consume `relicBoxPending` on camp entry, offer 3 choices |
| `src/engine/shop.js` | Add item pool test hook, fix item toast |
| `src/ui/render.js` | Relic detail modal, relic gain card in victory modal, fix Blood Vial toast |
| `src/main.js` | Wire relic-box choice UI, relic inventory modal |
| `index.html` | Add relic inventory modal, relic-box choice modal |
| `test/smoke.mjs` | Add shop item count assertion |
| `implementations/` | Record plan, goals, done notes |

## Done / TODO

- [x] Investigation notes written
- [x] Fix speed factor formula (multiply, not divide; correct multipliers)
- [x] Add per-ability sleeps in main clash loop
- [x] Add missing `onLog` emits for all effect types
- [x] Implement relic box choice flow (3 random relics, pick 1)
- [x] Add relic inventory modal (click HUD pill → detail modal)
- [x] Show gained relics prominently in victory modal
- [x] Fix gold accounting display (single log line, no double-count impression)
- [x] Fix hardcoded "Blood Vial" toast in item usage
- [x] Add shop item test
- [ ] Improve combat log readability (round headers, color coding)
- [ ] Add battle animation timing fixes (lunge → impact flash → damage)
- [x] Add new content: enemies, bosses, relics, units, items, campfires
- [x] Redesign Mage camp action → "Scry & Trade" (economic: reveal 3 paths + sell refund)
- [ ] Fix Gorgon Vessel not referenced by any boss wave in encounters.js
- [ ] Add `sleep` to `nextCamp` so the campfire reveal is visible before the next path
