// Shop: rolling, buying, freezing, merging. Pure state mutations — the UI
// layer re-renders after calling these.

import { state, makeUnit, hasRelic } from './state.js';
import { UNIT_DB, shopPool } from '../data/units.js';
import { ITEM_DB } from '../data/items.js';
import { abilitiesFor } from '../data/abilities.js';

export function unitCost() {
  const brokerSave = (state.hero?.passiveType === 'buyDiscount' && !state.brokerUsed) ? 1 : 0;
  return Math.max(1, 3 - state.campDiscount - brokerSave);
}

export function itemCost(item) {
  return Math.max(1, item.cost - state.campDiscount);
}

export function rollShop(keepFrozen = true) {
  const unitPool = shopPool(state.tier);
  const newUnits = [];
  for (let i = 0; i < 4; i++) {
    if (keepFrozen && state.shopUnits[i]?.frozen && !state.shopUnits[i]?.sold) {
      newUnits.push(state.shopUnits[i]);
    } else {
      const def = unitPool[Math.floor(Math.random() * unitPool.length)];
      newUnits.push({ unit: makeUnit(def.id), frozen: false, sold: false });
    }
  }
  state.shopUnits = newUnits;

  const newItems = [];
  for (let i = 0; i < 3; i++) {
    if (keepFrozen && state.shopItems[i]?.frozen && !state.shopItems[i]?.sold) {
      newItems.push(state.shopItems[i]);
    } else {
      const item = ITEM_DB[Math.floor(Math.random() * ITEM_DB.length)];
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
    if (state.hero?.passiveType === 'buyDiscount') state.brokerUsed = true;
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
    if (state.hero?.passiveType === 'buyDiscount') state.brokerUsed = true;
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
  const su = state.squad[idx];
  if (!su) return 0;
  let gold = su.level;
  for (const ab of abilitiesFor(su.id, 'onSell')) {
    gold += ab.effect(su).amount;
  }
  state.gold += gold;
  state.squad[idx] = null;
  state.selectedSquadIdx = null;
  return gold;
}

export function sellGoldValue(u) {
  let gold = u.level;
  for (const ab of abilitiesFor(u.id, 'onSell')) gold += ab.effect(u).amount;
  return gold;
}
