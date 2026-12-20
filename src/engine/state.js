// Central game state + the `makeUnit` factory.
// Pure data — no DOM, no side effects beyond the uid counter.

import { UNIT_DB } from '../data/units.js';
import { heroById } from '../data/classes.js';
import { abilitiesFor } from '../data/abilities.js';

let uidCounter = 1;

export function resetUids() { uidCounter = 1; }

/** Instantiate a live unit object from a unit id + optional stat overrides. */
export function makeUnit(defId, opts = {}) {
  const def = UNIT_DB[defId];
  if (!def) throw new Error(`makeUnit: unknown unit "${defId}"`);
  const maxHp = opts.hp ?? def.hp;
  const tags = opts.tags ?? def.tags ?? [];
  return {
    uid: uidCounter++,
    id: def.id,
    name: def.name,
    emoji: def.emoji,
    tier: def.tier,
    tag: opts.tag ?? def.tag,
    tags,
    isBoss: !!def.isBoss,
    isUndead: opts.isUndead ?? !!def.isUndead,
    atk: opts.atk ?? def.atk,
    hp: opts.currentHp ?? maxHp,
    maxHp,
    shield: opts.shield ?? 0,
    bleed: 0,
    frozen: 0,
    atkDebuff: 0,
    level: opts.level ?? (def.level ?? 1),
    xp: opts.xp ?? 0,
    raisedOnce: opts.raisedOnce ?? false,
    kills: opts.kills ?? 0,
    charges: opts.charges ?? (def.charges ?? 2),
    ammo: opts.ammo ?? (def.ammo ?? 0),
    maxAmmo: opts.maxAmmo ?? (def.maxAmmo ?? 0)
  };
}

/** Sell a unit, adding gold to the state. Returns the gold gained.
 *  Broker: first sell of the camp is doubled.
 *  Tax Collector: onSell refunds.
 */
export function sellUnitState(idx) {
  const u = state.squad[idx];
  if (!u) return 0;
  let gold = u.level;
  for (const ab of abilitiesFor(u.id, 'onSell')) {
    gold += ab.effect(u).amount;
  }
  if (state.hero?.passiveType === 'doubleSell' && !state.doubleSellUsed) {
    gold *= 2;
    state.doubleSellUsed = true;
  }
  state.gold += gold;
  state.squad[idx] = null;
  state.selectedSquadIdx = null;
  return gold;
}

/** A fresh run of the game (hero select screen). */
export function freshState() {
  return {
    phase: 'hero', // 'hero' | 'camp' | 'path' | 'clash'
    hero: null,
    campActionUsed: false,
    campActionTargeting: false,
    campDiscount: 0,
    doubleSellUsed: false,   // broker: first sell of the camp is doubled
    scryTradeActive: false,  // mage: Scry & Trade — next sell refunds cost
    scryTradeUsed: false,
    campfireUsed: false,
    campfireRarity: 'Common',
    campfireChoices: [],
    bountyActive: false,
    wave: 1,
    tier: 1,
    gold: 10,
    endless: false,
    relics: [],
    graveyard: [],
    fallenNames: [],
    stats: { kills: 0, wavesCleared: 0 },
    // squad: index 0 = deepest backline … index 4 = frontline
    squad: [null, null, null, null, null],
    shopUnits: [],
    shopItems: [],
    selectedSquadIdx: null,
    selectedItemIdx: null,
    dragIdx: null,
    paths: [],
    currentPath: null,
    nextEnemyAtkBonus: 0,
    relicBoxPending: false,
    pendingRelicChoices: [],
    // battle
    battleSpeed: 1,
    battleSkip: false,
    battlePlayer: [],
    battleEnemy: [],
    ghoulLanternUsed: false,
    log: []
  };
}

export const state = freshState();

export function hasRelic(id) {
  return state.relics.some(r => r.id === id);
}

/** Start a new run for the chosen hero. */
export function beginMarch(heroId) {
  const hero = heroById(heroId);
  Object.assign(state, freshState());
  state.hero = hero;
  state.phase = 'camp';
  const pair = hero.startUnits;
  state.squad = [null, null, null, makeUnit(pair[0]), makeUnit(pair[1])];
}
