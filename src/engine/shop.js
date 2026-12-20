// Shop: rolling, buying, freezing, merging. Pure state mutations — the UI
// layer re-renders after calling these.
//
// Stock comes from the active merchant (merchants.js). The unit merchant
// excludes demon/undead/monster tags from the base pool. The item merchant
// excludes random-box items (relicbox / unitbox) from the base pool.

import { state, makeUnit, sellUnitState } from './state.js';
import { UNIT_DB, UNIT_IDS } from '../data/units.js';
import { ITEM_DB } from '../data/items.js';
import { activeMerchantFor } from '../data/merchants.js';
import { abilitiesFor } from '../data/abilities.js';

export function unitCost() {
  const m = activeMerchantFor(state, 'units');
  const discount = m.variant?.unitDiscount ?? 0;
  return Math.max(1, 3 - state.campDiscount - discount);
}

export function itemCost(item) {
  const m = activeMerchantFor(state, 'items');
  const discount = m.variant?.itemDiscount ?? 0;
  return Math.max(1, item.cost - state.campDiscount - discount);
}

/** Base unit pool: all non-boss units up to the shop tier. */
export function baseUnitPool() {
  return UNIT_IDS
    .map(id => UNIT_DB[id])
    .filter(u => !u.isBoss && u.tier <= state.tier);
}

/** Excluded tags: demon, undead, monster units don't appear in the base shop. */
const EXCLUDED_TAGS = new Set(['demon', 'undead', 'monster']);

export function filterExcludedTags(pool) {
  return pool.filter(u => !(u.tags?.some(t => EXCLUDED_TAGS.has(t))));
}

export function rollShop(keepFrozen = true) {
  const m = activeMerchantFor(state, 'units');
  let pool = baseUnitPool();
  if (m.variant?.excludesExotic ?? true) {
    pool = filterExcludedTags(pool);
  }
  const stockTier = m.variant?.stockTier ?? state.tier;
  pool = pool.filter(u => u.tier <= stockTier);

  const newUnits = [];
  for (let i = 0; i < 4; i++) {
    if (keepFrozen && state.shopUnits[i]?.frozen && !state.shopUnits[i]?.sold) {
      newUnits.push(state.shopUnits[i]);
    } else {
      const def = pool[Math.floor(Math.random() * pool.length)];
      newUnits.push({ unit: makeUnit(def.id), frozen: false, sold: false });
    }
  }
  state.shopUnits = newUnits;

  // Item shop: roll from the item merchant's stock
  const im = activeMerchantFor(state, 'items');
  let itemPool = ITEM_DB;
  if (im.variant?.excludesBoxes ?? true) {
    itemPool = ITEM_DB.filter(i => i.id !== 'relicbox' && i.id !== 'unitbox');
  }

  const newItems = [];
  for (let i = 0; i < 3; i++) {
    if (keepFrozen && state.shopItems[i]?.frozen && !state.shopItems[i]?.sold) {
      newItems.push(state.shopItems[i]);
    } else {
      const item = itemPool[Math.floor(Math.random() * itemPool.length)];
      newItems.push({ item, frozen: false, sold: false });
    }
  }
  state.shopItems = newItems;
  state.selectedItemIdx = null;
}

export function toggleFreezeUnit(i) {
  state.shopUnits[i].frozen = !state.shopUnits[i].frozen;
}
export function toggleFreezeItem(i) {
  state.shopItems[i].frozen = !state.shopItems[i].frozen;
}

export function mergeUnits(dst, src) {
  if (dst.level >= 3) return false;
  dst.maxHp += 1;
  dst.hp = Math.min(dst.maxHp, dst.hp + 1);
  dst.atk += 1;
  dst.xp += 1;
  if (dst.xp >= 2) {
    dst.xp = 0; dst.level += 1;
    return { leveled: true, unit: dst };
  }
  return { leveled: false, unit: dst };
}

export function swapOrMerge(a, b) {
  const ua = state.squad[a], ub = state.squad[b];
  let msg;
  if (ua && ub && ua.id === ub.id && ub.level < 3) {
    const res = mergeUnits(ub, ua);
    state.squad[a] = null;
    msg = res.leveled ? `${ub.name} ascended to Level ${ub.level}!` : `${ub.name} merged (+1/+1, +1 XP).`;
  } else {
    state.squad[b] = ua;
    state.squad[a] = ub;
    msg = null;
  }
  state.selectedSquadIdx = null;
  return msg;
}

export function buyUnit(idx) {
  const slot = state.shopUnits[idx];
  const cost = unitCost();
  if (!slot || slot.sold || state.gold < cost) return { ok: false, reason: 'cannot-afford' };

  const empty = state.squad.findLastIndex(u => u === null);
  const mergeIdx = state.squad.findIndex(u => u && u.id === slot.unit.id && u.level < 3);

  if (empty !== -1) {
    // gunner passive: +1 max ammo on purchase of an ammo unit
    if (state.hero?.passiveType === 'buyAmmoBonus' && slot.unit.maxAmmo > 0) {
      slot.unit.maxAmmo += 1;
      slot.unit.ammo += 1;
    }
    state.gold -= cost;
    state.squad[empty] = slot.unit;
    slot.sold = true;
    // onBuy ability (tax collector refund)
    for (const ab of abilitiesFor(slot.unit.id, 'onBuy')) {
      state.gold += ab.effect(slot.unit).amount;
    }
    return { ok: true };
  }

  if (mergeIdx !== -1) {
    state.gold -= cost;
    mergeUnits(state.squad[mergeIdx], slot.unit);
    slot.sold = true;
    for (const ab of abilitiesFor(slot.unit.id, 'onBuy')) {
      state.gold += ab.effect(slot.unit).amount;
    }
    return { ok: true };
  }

  return { ok: false, reason: 'squad-full' };
}

export function pickItem(idx) {
  const slot = state.shopItems[idx];
  const cost = itemCost(slot.item);
  if (!slot || slot.sold || state.gold < cost) return { ok: false };

  if (slot.item.target === 'all') {
    state.gold -= cost;
    if (slot.item.applyAll) slot.item.applyAll(state.squad);
    slot.sold = true;
    return { ok: true };
  }
  // single-target: arm the picker, apply happens when the user clicks a squad slot
  state.selectedItemIdx = state.selectedItemIdx === idx ? null : idx;
  return { ok: true, targeting: state.selectedItemIdx !== null };
}

export function applySelectedItemTo(squadIdx) {
  if (state.selectedItemIdx === null) return null;
  const u = state.squad[squadIdx];
  if (!u) return null;
  const slot = state.shopItems[state.selectedItemIdx];
  state.gold -= itemCost(slot.item);
  slot.sold = true;
  if (slot.item.apply) slot.item.apply(u);
  state.selectedItemIdx = null;
  return slot.item;
}

export function sellUnit(idx) {
  return sellUnitState(idx);
}

export function sellGoldValue(u) {
  let gold = u.level;
  for (const ab of abilitiesFor(u.id, 'onSell')) gold += ab.effect(u).amount;
  if (state.hero?.passiveType === 'doubleSell' && !state.doubleSellUsed) gold *= 2;
  // Mage Scry & Trade: the next sell this camp refunds the gold cost.
  // The refund equals the unit's level (its "cost" in the warband), so the
  // net sell value is 2× the normal sell value.
  if (state.scryTradeActive && !state.scryTradeUsed) {
    gold += u.level;
    state.scryTradeUsed = true;
  }
  return gold;
}
