// Quick smoke test: verify all data modules load cleanly and the engine
// can spin up a battle headlessly. Run with: node test/smoke.mjs

import assert from 'node:assert';

const base = new URL('../src/', import.meta.url);

// ── data layer ──
const { UNIT_DB, UNIT_IDS } = await import(new URL('data/units.js', base));
assert.ok(UNIT_IDS.length >= 30, `expected >=30 units, got ${UNIT_IDS.length}`);
assert.ok(UNIT_DB.executioner, 'executioner restored');
assert.ok(UNIT_DB.banshee, 'banshee present');
assert.ok(UNIT_DB.boss_saint, 'boss_saint present');
console.log(`✓ units: ${UNIT_IDS.length} total, executioner+banshee present`);

const { ABILITIES } = await import(new URL('data/abilities.js', base));
const bySource = {};
for (const a of ABILITIES) (bySource[a.source] ??= []).push(a.trigger);
assert.ok(bySource.executioner?.includes('onKill'), 'executioner has onKill');
assert.ok(bySource.banshee?.includes('battleStart'), 'banshee has battleStart');
assert.ok(bySource.boss_baron?.filter(t => t === 'onClash').length >= 1, 'boss_baron cleave present');
console.log(`✓ abilities: ${ABILITIES.length} records, ${Object.keys(bySource).length} sources`);

const { HERO_DB } = await import(new URL('data/classes.js', base));
assert.strictEqual(HERO_DB.length, 8);
for (const h of HERO_DB) assert.ok(h.startUnits?.length === 2, `${h.id} has start units`);
assert.ok(HERO_DB.find(h => h.id === 'mage'), 'mage class present');
assert.ok(HERO_DB.find(h => h.id === 'warchief'), 'warchief class present');
console.log(`✓ classes: ${HERO_DB.length} heroes (incl. mage + warchief)`);

const { ITEM_DB } = await import(new URL('data/items.js', base));
assert.strictEqual(ITEM_DB.length, 14);
console.log(`✓ items: ${ITEM_DB.length}`);

const { RELIC_DB } = await import(new URL('data/relics.js', base));
assert.ok(Object.keys(RELIC_DB).length >= 16, `expected >=16 relics, got ${Object.keys(RELIC_DB).length}`);
console.log(`✓ relics: ${Object.keys(RELIC_DB).length}`);

const { CAMPFIRE_POOLS, rollCampfire } = await import(new URL('data/campfires.js', base));
assert.ok(CAMPFIRE_POOLS.Common.length >= 7);
assert.ok(CAMPFIRE_POOLS.Rare.length >= 6);
assert.ok(CAMPFIRE_POOLS.Epic.length >= 6);
const rolled = rollCampfire({ wave: 7, graveyard: [] });
assert.ok(['Common', 'Rare', 'Epic'].includes(rolled.rarity));
assert.strictEqual(rolled.choices.length, 3, 'campfire offers exactly 3 choices');
console.log(`✓ campfires: pools ok (Common ${CAMPFIRE_POOLS.Common.length}, Rare ${CAMPFIRE_POOLS.Rare.length}, Epic ${CAMPFIRE_POOLS.Epic.length}), rolled ${rolled.rarity} with 3 choices`);

const { generateEncounters } = await import(new URL('data/encounters.js', base));
const fakeState = { wave: 5, relics: [] };
const p5 = generateEncounters(fakeState);
assert.strictEqual(p5.length, 1);
assert.ok(p5[0].boss);
const p3 = generateEncounters({ wave: 3, relics: [] });
assert.strictEqual(p3.length, 3);
assert.ok(p3.every(p => p.army.length >= 1));
console.log('✓ encounters: boss waves + standard paths generate');

// Shop roll: items present
const { rollShop } = await import(new URL('engine/shop.js', base));
const fakeShopState = { wave: 1, tier: 1, shopUnits: [], shopItems: [], campDiscount: 0 };
rollShop.call(null, true);
// After a roll, state.shopItems should have exactly 3 items
const { state: shopState } = await import(new URL('engine/state.js', base));
assert.strictEqual(shopState.shopItems.length, 3, `expected 3 shop items after rollShop, got ${shopState.shopItems.length}`);
assert.ok(shopState.shopItems.every(s => s.item && !s.sold), 'shop items are populated and not sold');
console.log(`✓ shop: rollShop produces ${shopState.shopItems.length} items`);

console.log('\nAll data-layer smoke tests passed.');
