// Abilities: one record per unit (or per hero/relic) describing what it does and
// when. The battle engine looks up abilities by `source` + `trigger` and resolves
// them generically — no per-unit branching in engine/battle.js.
//
// `source` is a unit id, or a `hero:<id>` / `relic:<id>` key for passive support.
// `trigger` uses the vocabulary in effect-types.js.

import { UNIT_DB } from './units.js';

export const ABILITIES = [
  // ── Tier 1 ────────────────────────────────────────────
  {
    source: 'leper', trigger: 'onHurt',
    effect: (u) => ({ type: 'gainShield', amount: u.level }),
    desc: (l) => `On hurt: gains +${l} Armor.`
  },
  {
    source: 'hound', trigger: 'battleStart',
    effect: (u) => ({
      type: 'leapAndBite',
      biteAmount: u.level * 3
    }),
    desc: (l) => `Start: LEAPS to backline & bites foe backline for ${l * 3}.`
  },
  {
    source: 'flagellant', trigger: 'onHurt',
    effect: (u) => ({ type: 'gainAtk', amount: u.level * 2 }),
    desc: (l) => `On hurt: gains +${l * 2} ATK.`
  },
  {
    source: 'acolyte', trigger: 'battleStart',
    effect: (u) => ({ type: 'heal', target: 'allyAhead', amount: u.level * 3 }),
    desc: (l) => `Start: heals ally ahead for +${l * 3} HP.`
  },
  {
    source: 'crossbowman', trigger: 'onClash',
    effect: (u) => ({
      type: 'spendAmmo',
      subEffect: { type: 'damage', target: 'enemyFront', amount: u.atk, noCounter: true }
    }),
    desc: () => `Every clash (1 Ammo): fires at enemy front from any line (no counter-dmg).`
  },
  {
    source: 'ashbearer', trigger: 'onAllyDeath',
    effect: (u) => ({ type: 'advanceForward', gainShield: u.level * 2 }),
    desc: (l) => `When an ally dies: moves forward 1 slot & gains +${l * 2} Armor.`
  },
  {
    source: 'taxcollector', trigger: 'onBuy',
    effect: (u) => ({ type: 'refundGold', amount: u.level }),
    desc: (l) => `On buy: immediately refunds +${l} Gold.`
  },
  {
    source: 'bellringer', trigger: 'onClash',
    effect: (u) => ({ type: 'damage', target: 'enemyFront', amount: u.level, sourceLabel: 'TOLL!' }),
    desc: (l) => `Ally in front attacks: deals ${l} bonus bell dmg to target.`
  },
  {
    source: 'choirist', trigger: 'onHurt',
    // heals up to `level` allies ahead when one of them takes damage; max 2x per fight
    effect: (u) => ({ type: 'allyHurtHeal', healAmount: u.level + 1, maxRange: u.level, charges: u.charges ?? 2 }),
    desc: (l) => `Up to ${l} ${l === 1 ? 'ally' : 'allies'} ahead hurt: restores ${l + 1} HP (2x/fight).`
  },
  {
    source: 'penitent', trigger: 'onHurt',
    effect: (u) => ({ type: 'allyHurtBuffs', gainAtk: u.level * 2, gainShield: 1, maxRange: u.level }),
    desc: (l) => `Up to ${l} ${l === 1 ? 'ally' : 'allies'} ahead hurt: gains +${l * 2} ATK & +1 Armor.`
  },

  // ── Tier 2 ────────────────────────────────────────────
  {
    source: 'plague', trigger: 'onClash',
    effect: (u) => ({ type: 'applyBleed', amount: u.level * 2 }),
    desc: (l) => `Attacks apply ${l * 2} Bleed dmg per clash.`
  },
  {
    source: 'halberd', trigger: 'onClash',
    effect: (u) => ({ type: 'cleave', fraction: 0.5, target: 'foeBehind' }),
    desc: () => `Attacks hit foe behind target for 50% cleave.`
  },
  {
    source: 'hookman', trigger: 'battleStart',
    effect: () => ({ type: 'pullEnemyFront' }),
    desc: () => `Start: PULLS furthest enemy to the front!`
  },
  {
    source: 'archer', trigger: 'battleStart',
    effect: (u) => ({
      type: 'spendAmmo',
      subEffect: { type: 'damage', target: 'lowestHpFoe', amount: u.level * 5 }
    }),
    desc: (l) => `Start (1 Ammo): snipes lowest-HP foe for ${l * 5} dmg.`
  },
  {
    source: 'fusilier', trigger: 'battleStart',
    effect: (u) => ({ type: 'spendAmmo', subEffect: { type: 'gainShield', amount: u.maxAmmo } }),
    desc: () => `Start (1 Ammo): gains Armor equal to Max Ammo.`
  },
  {
    source: 'scavenger', trigger: 'onAnyDeath',
    effect: () => ({ type: 'reloadAmmo', amount: 1, target: 'randomAllyNeedingIt' }),
    desc: () => `When anyone dies: refills +1 Ammo to a random ally that needs it.`
  },
  {
    source: 'sapper', trigger: 'battleStart',
    effect: (u) => ({ type: 'spendAmmo', subEffect: { type: 'damage', target: 'allFoes', amount: u.level * 3 } }),
    desc: (l) => `Start (1 Ammo): blasts all foes for ${l * 3} dmg.`
  },
  {
    source: 'tombrobber', trigger: 'onSell',
    effect: (u) => ({ type: 'bonusGold', amount: u.level * 2 }),
    desc: (l) => `On sacrifice/sell: grants +${l * 2} bonus Gold.`
  },
  {
    source: 'bonelantern', trigger: 'onClash',
    effect: (u) => ({
      type: 'spendAmmo',
      subEffect: { type: 'damage', target: 'enemyBack', amount: u.level * 4 }
    }),
    desc: (l) => `Ally ahead attacks (1 Ammo): fires ${l * 4} dmg spark at backline.`
  },
  {
    source: 'pikeman', trigger: 'onClash',
    // only fires for the unit immediately behind the frontline (distance 1)
    effect: (u) => ({ type: 'damage', target: 'enemyFront', amount: u.level * 2, maxRange: 1 }),
    desc: (l) => `Reach: strikes foe front for ${Math.round(l * 2)} dmg when ally ahead attacks.`
  },

  // ── Tier 3 ────────────────────────────────────────────
  {
    source: 'drummer', trigger: 'onTurnMultiple', multiple: 3,
    effect: () => ({ type: 'drumBeat' }),
    desc: () => `Turns 3, 6, 9...: triggers start-of-battle effect of all allied Ammo units.`
  },
  {
    source: 'bloodknight', trigger: 'onClash',
    effect: () => ({ type: 'leech', fraction: 0.5 }),
    desc: () => `Heals for 50% of damage dealt.`
  },
  {
    source: 'banshee', trigger: 'battleStart',
    // Fixed: the newer prototype's branch only fired a visual and did nothing.
    // This restores the real behavior (present in the older file): move the
    // enemy's front unit to the backline and reduce its ATK.
    effect: (u) => ({ type: 'pushEnemyFrontToBack', atkDebuff: u.level * 2 }),
    desc: (l) => `Start: KNOCKS enemy front to back & -${l * 2} ATK.`
  },
  {
    source: 'cryptkeeper', trigger: 'onAllyDeath',
    effect: (u) => ({ type: 'summon', unitId: 'skeleton', atk: u.level * 3, hp: u.level * 2 }),
    desc: (l) => `On ally death: summons a ${l * 3}/${l * 2} Skeleton.`
  },
  {
    source: 'executioner', trigger: 'onKill',
    // Restored from the older prototype file where this unit existed with
    // matching behavior; the newer file kept the branch but lost the unit def.
    effect: (u) => ({ type: 'growOnKill', atk: u.level * 3, maxHp: u.level * 3, hp: u.level * 3 }),
    desc: (l) => `On kill: gains +${l * 3}/+${l * 3} permanently.`
  },
  {
    source: 'soulweaver', trigger: 'onAllyDeath',
    effect: () => ({ type: 'inheritStats', fraction: 0.5, shield: 3 }),
    desc: () => `Ally in front dies: inherits half their ATK & +3 Armor.`
  },

  // ── MAGE PACKAGE ───────────────────────────────────────
  // Long cooldowns (onTurnMultiple.multiple), huge effects.
  {
    source: 'apprentice', trigger: 'onTurnMultiple', multiple: 3,
    effect: (u) => ({ type: 'damage', target: 'enemyFront', amount: Math.round(u.level * 2) }),
    desc: (l) => `Every 3 rounds: casts a spark — ${Math.round(l * 2)} dmg to the front foe.`
  },
  {
    source: 'archmage', trigger: 'onTurnMultiple', multiple: 4,
    effect: (u) => ({ type: 'freezeAll', rounds: 1 }),
    desc: (l) => `Every 4 rounds: FREEZES all foes for 1 round.`
  },
  {
    source: 'hexmage', trigger: 'onTurnMultiple', multiple: 5,
    effect: (u) => ({ type: 'hexAll', atkDebuff: Math.round(u.level * 1.5) }),
    desc: (l) => `Every 5 rounds: curses all foes — they lose ${Math.round(l * 1.5)} ATK.`
  },
  {
    source: 'stormcaller', trigger: 'onTurnMultiple', multiple: 4,
    effect: (u) => ({ type: 'damage', target: 'allFoes', amount: u.level * 4 }),
    desc: (l) => `Every 4 rounds: lightning strikes all foes for ${l * 4} dmg.`
  },
  {
    source: 'voidweaver', trigger: 'onTurnMultiple', multiple: 5,
    effect: (u) => ({ type: 'voidRift', amount: u.level * 6 }),
    desc: (l) => `Every 5 rounds: tears the veil — ${l * 6} to the front foe, heals self for half.`
  },

  // ── DEMONS ─────────────────────────────────────────────
  // Cruel: they buff the enemy side (and hurt their "allies").
  {
    source: 'imp', trigger: 'onAnyDeath',
    effect: () => ({ type: 'buffAllFoes', atk: 1 }),
    desc: () => `On any death: laughs — all foes gain +1 ATK. A cruel little thing.`
  },
  {
    source: 'gargoyle', trigger: 'battleStart',
    effect: () => ({ type: 'moveSelfToFront', taunt: true }),
    desc: () => `Start: forces itself to the front; foes target it first.`
  },
  {
    source: 'hellspawn', trigger: 'onKill',
    effect: (u) => ({ type: 'damage', target: 'allFoes', amount: u.level }),
    desc: (l) => `On kill: its hellfire scatters — all remaining foes take ${l} dmg.`
  },

  // ── BEASTS (pack synergy) ──────────────────────────────
  {
    source: 'direwolf', trigger: 'onClash',
    // when a beast ally acts this round, add bonus damage to the target
    effect: (u) => ({ type: 'allyBeastAtkBonus', amount: u.level }),
    desc: (l) => `Ally beast attacks: +${l} bonus dmg to the target.`
  },
  {
    source: 'beastpack', trigger: 'onAllyDeath',
    // only fires when the dead ally has the 'beast' tag
    effect: (u) => ({ type: 'beastPackHowl', atk: u.level, shield: u.level }),
    desc: (l) => `When an ally beast dies: the pack howls — all beast allies gain +${l} ATK & +${l} Armor.`
  },
  {
    source: 'packleader', trigger: 'battleStart',
    effect: (u) => ({ type: 'beastPackHowl', atk: u.level, shield: u.level }),
    desc: (l) => `Start: all beast allies gain +${l} ATK & +${l} Armor.`
  },

  // ── GHOSTS ─────────────────────────────────────────────
  {
    source: 'spectral', trigger: 'onFoeDeath',
    effect: (u) => ({ type: 'stealAtkFromFoe', amount: u.level }),
    desc: (l) => `On any enemy death: steals +${l} ATK from the corpse permanently.`
  },
  {
    source: 'gravehowl', trigger: 'onAnyDeath',
    effect: (u) => ({ type: 'stealMaxHpFromCorpse', amount: u.level }),
    desc: (l) => `On any death: steals +${l} Max HP from the corpse permanently.`
  },

  // ── Boss behaviors (enemy-side) ──────────────────────
  {
    source: 'boss_baron', trigger: 'onHurt',
    effect: (u) => ({ type: 'gainShield', amount: u.level }),
    desc: () => `Armor on hurt & heavy cleaves.`
  },
  {
    source: 'boss_baron', trigger: 'onClash',
    // Fixes the flagged bug: the boss card promised cleaves but the engine
    // never applied them — only halberd had cleave logic. Now it's data.
    effect: () => ({ type: 'cleave', fraction: 0.4, target: 'foeBehind' }),
    desc: () => `Heavy cleave into the line behind its target.`
  },
  {
    source: 'boss_saint', trigger: 'battleStart',
    effect: () => ({ type: 'damage', target: 'allAllies', amount: 2 }),
    desc: () => `Burns all foes for 2 dmg at start.`
  }
];

/**
 * Look up all abilities for a given source id at a given trigger.
 * `source` may be a unit id, `hero:<id>`, or `relic:<id>`.
 */
export function abilitiesFor(source, trigger) {
  if (typeof source !== 'string') return [];
  return ABILITIES.filter(a => a.source === source && a.trigger === trigger);
}

/** Human-readable ability description for a unit at a level (card tooltip). */
export function unitDescription(unitId, level) {
  const def = UNIT_DB[unitId];
  if (!def) return '';
  return def.desc ? def.desc(level) : def.tag || '';
}
