// Relics: passive, global (squad-level) modifiers.
// `apply` describes the passive; the battle engine consults `RELIC_DB` via
// `hasRelic(id)` for the ones that hook into damage/death events, and
// `relicOnBuy` / `relicOnSell` flags for economy hooks.

export const RELIC_DB = {
  chalice: {
    id: 'chalice', name: 'Cursed Chalice', emoji: '🏆',
    desc: '+2 ATK to injured units.',
    effect: { type: 'injuredAtkBonus', amount: 2 }
  },
  maiden: {
    id: 'maiden', name: 'Iron Maiden Shard', emoji: '🩸',
    desc: 'Reflect 2 dmg when hit.',
    effect: { type: 'reflectDamage', amount: 2 }
  },
  lantern: {
    id: 'lantern', name: 'Ghoul Lantern', emoji: '🏮',
    desc: 'Summon 3/2 Skeleton on first ally death.',
    effect: { type: 'summonOnFirstAllyDeath', unitId: 'skeleton', once: true }
  },
  boots: {
    id: 'boots', name: 'Boots of the Hanged', emoji: '🥾',
    desc: 'Units moving gain +3 Armor.',
    effect: { type: 'moveShieldBonus', amount: 3 }
  },
  bell: {
    id: 'bell', name: "Executioner's Bell", emoji: '🔔',
    desc: '+3 dmg to foes under 50% HP.',
    effect: { type: 'executeBelowThreshold', threshold: 0.5, amount: 3 }
  },
  rosary: {
    id: 'rosary', name: 'Blood Rosary', emoji: '📿',
    desc: 'Heal all allies +2 HP on Boss kill.',
    effect: { type: 'healAllOnBossKill', amount: 2 }
  }
};

export function relicById(id) {
  return RELIC_DB[id] || null;
}
