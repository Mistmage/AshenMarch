// Camp-level events: campfire rolls + encounter generation + hero camp actions.

import { state } from './state.js';
import { makeUnit } from './state.js';
import { rollCampfire } from '../data/campfires.js';
import { generateEncounters } from '../data/encounters.js';
import { RELIC_DB, allRelics } from '../data/relics.js';
import { rollShop, buyUnit } from './shop.js';

export function pickRandomRelic() {
  const owned = new Set(state.relics.map(r => r.id));
  const avail = allRelics().filter(r => !owned.has(r.id));
  return avail.length ? avail[Math.floor(Math.random() * avail.length)] : null;
}

export function refreshCampfire() {
  const { rarity, choices } = rollCampfire(state);
  state.campfireRarity = rarity;
  state.campfireChoices = choices;
}

export function useCampfire(choiceId) {
  if (state.campfireUsed) return null;
  const c = state.campfireChoices.find(x => x.id === choiceId);
  if (!c) return null;
  const ctx = { makeWretch: () => makeUnit('wretch', { atk: 2, hp: 1, isUndead: true }) };
  const msg = c.apply(state, ctx);
  state.campfireUsed = true;
  return msg;
}

/** Generate the 3 encounter choices for the current wave (boss wave = 1). */
export function generatePaths() {
  state.paths = generateEncounters(state);
}

/**
 * Resolve the active hero's once-per-camp action.
 * Returns a toast message or null (for targeting actions that need a click).
 */
export function useHeroCampAction() {
  if (state.campActionUsed) return null;
  const h = state.hero;
  const a = h.campAction;
  state.campActionUsed = true;

  switch (a.type) {
    case 'healTarget':
    case 'fortifyTarget':
      state.campActionTargeting = true;
      return 'Select an ally in your warband.';
    case 'summonWretches': {
      let summoned = 0;
      for (let i = 0; i < 5 && summoned < a.count; i++) {
        if (!state.squad[i]) {
          state.squad[i] = makeUnit('wretch', { atk: 1, hp: 1, isUndead: true });
          summoned++;
        }
      }
      return summoned
        ? `💀 Raised ${summoned} Ash Wretch(es) (1/1 Undead)!`
        : 'No empty slots to summon Wretches!';
    }
    case 'reloadSquad': {
      let n = 0;
      state.squad.forEach(u => {
        if (u && u.maxAmmo > 0) { u.ammo = Math.min(u.maxAmmo, u.ammo + a.amount); n++; }
      });
      return n ? `🧨 Reloaded +${a.amount} Ammo to ${n} unit(s)!` : 'No units with Ammo in your warband!';
    }
    case 'marketDiscount':
      state.campDiscount = a.discount;
      return '⚖️ Market Discount active: all shop units & items -1g!';
    case 'rerollAndBounty':
      rollShop(false);
      state.bountyActive = true;
      return '🗡️ Shop rerolled for free & +3g Bounty marked!';
    case 'sparkVolley': {
      // Mage: next battle — all allies fire a 2 dmg spark at the enemy front
      // 4 times at the start (distinct from the passive which just hastens
      // cooldowns; this is an immediate burst of free damage).
      state.sparkVolleyActive = true;
      return '🔮 Conjure: Spark Volley armed! The next battle opens with 4×2 damage to the enemy front.';
    }
    case 'warCry': {
      // Warchief: +2g and +1 ATK to all allies
      state.gold += 2;
      state.squad.forEach(u => { if (u) u.atk += 1; });
      return '🏅 War Cry! +2 Gold and +1 ATK to the whole warband.';
    }
    default:
      return null;
  }
}

/** Apply a targeting camp action to the clicked squad slot. */
export function resolveTargetingCampAction(squadIdx) {
  const u = state.squad[squadIdx];
  if (!u || !state.campActionTargeting) return null;
  const h = state.hero;
  if (h.campAction.type === 'healTarget') {
    u.hp = Math.min(u.maxHp, u.hp + h.campAction.amount);
    state.campActionTargeting = false;
    return `✝️ Free Sanctuary healed ${u.name} for +${h.campAction.amount} HP!`;
  }
  if (h.campAction.type === 'fortifyTarget') {
    u.atk += 2; u.maxHp += 2; u.hp += 2;
    state.campActionTargeting = false;
    return `🛡️ Fortified ${u.name} (+2 ATK / +2 HP)!`;
  }
  return null;
}

/** Advance to the next camp after a won clash. */
export function nextCamp() {
  state.wave++;
  state.tier = state.wave >= 6 ? 3 : state.wave >= 3 ? 2 : 1;
  state.campActionUsed = false;
  state.campActionTargeting = false;
  state.campDiscount = 0;
  state.doubleSellUsed = false;
  state.overchargeActive = false;
  state.sparkVolleyActive = false;
  state.campfireUsed = false;
  refreshCampfire();
  state.phase = 'camp';
  rollShop(true);
}
