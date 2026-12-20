// Relics: passive, global (squad-level) modifiers.
// `apply` describes the passive; the battle engine consults `RELIC_DB` via
// `hasRelic(id)` for the ones that hook into damage/death events.
//
// Each relic now carries:
//   • `tags`  – what kind it is (shape: amulet/ring/totem/banner/shard/idol)
//                and what it's affiliated with (blood/bone/fire/ice/shadow/
//                gold/iron/void). One relic can hold several.
//   • `sideEffect` (optional) – the negative cost of a strong relic.
//
// Stronger, more bizarre relics come with a side effect.

export const RELIC_DB = {
  // ── original six (kept) ─────────────────────────────────
  chalice: {
    id: 'chalice', name: 'Cursed Chalice', emoji: '🏆',
    tags: ['amulet', 'blood'],
    desc: '+2 ATK to injured units.',
    effect: { type: 'injuredAtkBonus', amount: 2 }
  },
  maiden: {
    id: 'maiden', name: 'Iron Maiden Shard', emoji: '🩸',
    tags: ['shard', 'iron'],
    desc: 'Reflect 2 dmg when hit.',
    effect: { type: 'reflectDamage', amount: 2 }
  },
  lantern: {
    id: 'lantern', name: 'Ghoul Lantern', emoji: '🏮',
    tags: ['charm', 'bone'],
    desc: 'Summon 3/2 Skeleton on first ally death.',
    effect: { type: 'summonOnFirstAllyDeath', unitId: 'skeleton', once: true }
  },
  boots: {
    id: 'boots', name: 'Boots of the Hanged', emoji: '🥾',
    tags: ['charm', 'iron'],
    desc: 'Units moving gain +3 Armor.',
    effect: { type: 'moveShieldBonus', amount: 3 }
  },
  bell: {
    id: 'bell', name: "Executioner's Bell", emoji: '🔔',
    tags: ['charm', 'blood'],
    desc: '+3 dmg to foes under 50% HP.',
    effect: { type: 'executeBelowThreshold', threshold: 0.5, amount: 3 }
  },
  rosary: {
    id: 'rosary', name: 'Blood Rosary', emoji: '📿',
    tags: ['charm', 'blood'],
    desc: 'Heal all allies +2 HP on Boss kill.',
    effect: { type: 'healAllOnBossKill', amount: 2 }
  },

  // ── new bizarre relics (many with side effects) ────────
  teeth: {
    id: 'teeth', name: 'Grinning Jaw', emoji: '🦷',
    tags: ['totem', 'bone'],
    desc: 'Your units bite back: +1 ATK to all. Side effect: -1 Max HP to all.',
    effect: { type: 'allAtkBonus', amount: 1 },
    sideEffect: { type: 'allMaxHpDebuff', amount: 1 }
  },
  coin: {
    id: 'coin', name: 'Stolen Crown', emoji: '👑',
    tags: ['amulet', 'gold'],
    desc: '+4 Gold on every win. Side effect: -1 Gold on every loss.',
    effect: { type: 'winGoldBonus', amount: 4 },
    sideEffect: { type: 'lossGoldPenalty', amount: 1 }
  },
  ember: {
    id: 'ember', name: 'Smoldering Idol', emoji: '🗿',
    tags: ['idol', 'fire'],
    desc: 'Allies auto-attack for +2 on odd rounds. Side effect: -1 HP to all allies each round.',
    effect: { type: 'oddRoundDmg', amount: 2 },
    sideEffect: { type: 'roundHpDrain', amount: 1 }
  },
  shadow: {
    id: 'shadow', name: 'Pooled Shadow', emoji: '🌫️',
    tags: ['totem', 'shadow'],
    desc: 'Foes start each battle -1 ATK. Side effect: your front unit takes +1 dmg from the first hit.',
    effect: { type: 'foeStartAtkDebuff', amount: 1 },
    sideEffect: { type: 'firstHitExtra', amount: 1 }
  },
  heart: {
    id: 'heart', name: 'Hollow Heart', emoji: '🫀',
    tags: ['amulet', 'blood'],
    desc: 'When an ally would die at 0 HP, they survive at 1 HP once. Side effect: allies heal 1 less from any source.',
    effect: { type: 'secondChance', once: true },
    sideEffect: { type: 'healReduction', amount: 1 }
  },
  bone: {
    id: 'bone', name: 'Cursed Spine', emoji: '🦴',
    tags: ['totem', 'bone', 'void'],
    desc: 'Each ally death summons a 2/1 Skeleton. Side effect: no healing for all allies.',
    effect: { type: 'deathSummon', unitId: 'skeleton', atk: 2, hp: 1 },
    sideEffect: { type: 'noHeal' }
  },
  mask: {
    id: 'mask', name: 'Weeping Mask', emoji: '🎭',
    tags: ['charm', 'shadow'],
    desc: 'Foes that kill an ally gain +1 ATK (cursed). Side effect: your units -1 ATK while a foe has the curse.',
    effect: { type: 'foeKillBuff', amount: 1 },
    sideEffect: { type: 'yourAtkDebuffWhenCursed', amount: 1 }
  },
  ring: {
    id: 'ring', name: 'Serpent Ring', emoji: '🐍',
    tags: ['ring', 'void'],
    desc: 'On every kill, the next ally attack deals +3 bonus. Side effect: enemies gain +1 max HP on every kill they make.',
    effect: { type: 'killChainBonus', amount: 3 },
    sideEffect: { type: 'foeKillHpGain', amount: 1 }
  },
  totem: {
    id: 'totem', name: 'Blood Totem', emoji: '🪬',
    tags: ['totem', 'blood'],
    desc: 'Your frontline gains +4 Armor. Side effect: your backline -1 HP each round.',
    effect: { type: 'frontArmor', amount: 4 },
    sideEffect: { type: 'backlineHpDrain', amount: 1 }
  },
  banner: {
    id: 'banner', name: 'Ashen Banner', emoji: '🚩',
    tags: ['banner', 'fire'],
    desc: 'All ally damage +10%. Side effect: enemy damage to you also +10%.',
    effect: { type: 'dmgPctBonus', amount: 0.1 },
    sideEffect: { type: 'incomingDmgPct', amount: 0.1 }
  },

  // ── more bizarre relics ──────────────────────────────────
  fang: {
    id: 'fang', name: 'Frozen Fang', emoji: '🦴',
    tags: ['shard', 'ice'],
    desc: '+3 dmg when hitting a frozen foe. Side effect: your units are frozen 1 round longer.',
    effect: { type: 'frozenDamageBonus', amount: 3 },
    sideEffect: { type: 'frozenDurationPlus', amount: 1 }
  },
  eye: {
    id: 'eye', name: 'Weeping Eye', emoji: '👁️',
    tags: ['idol', 'shadow'],
    desc: 'Your front unit reflects 1 ATK from the enemy front. Side effect: all allies -1 ATK.',
    effect: { type: 'reflectFrontAtk', amount: 1 },
    sideEffect: { type: 'allAtkDebuff', amount: 1 }
  },
  chain: {
    id: 'chain', name: 'Soul Chain', emoji: '⛓️',
    tags: ['ring', 'bone'],
    desc: 'On any ally death, all surviving allies gain +1 ATK. Side effect: no selling for 1 camp.',
    effect: { type: 'deathAtkBuff', amount: 1 },
    sideEffect: { type: 'noSellOneCamp' }
  },
  skull: {
    id: 'skull', name: 'Hollow Skull', emoji: '💀',
    tags: ['amulet', 'bone', 'void'],
    desc: 'Your squad starts each battle with +2 Armor on all units. Side effect: -2 Max HP on all.',
    effect: { type: 'startArmorAll', amount: 2 },
    sideEffect: { type: 'allMaxHpDebuff', amount: 2 }
  },
  candle: {
    id: 'candle', name: 'Mourning Candle', emoji: '🕯️',
    tags: ['totem', 'iron'],
    desc: 'Heal 1 ally +3 HP at the start of each round. Side effect: the enemy front also heals +1.',
    effect: { type: 'roundHealLowest', amount: 3 },
    sideEffect: { type: 'foeFrontHeal', amount: 1 }
  },
  bell2: {
    id: 'bell2', name: 'Grave Bell', emoji: '🔕',
    tags: ['charm', 'bone'],
    desc: 'Frozen foes take +2 dmg from all sources. Side effect: your units take +1 dmg when frozen.',
    effect: { type: 'frozenDamageBonus', amount: 2 },
    sideEffect: { type: 'frozenDamageTaken', amount: 1 }
  },
  tooth: {
    id: 'tooth', name: 'Biter\'s Tooth', emoji: '🦷',
    tags: ['shard', 'blood'],
    desc: 'All your units deal 1 splash damage to the foe behind the target. Side effect: -1 Max HP to all.',
    effect: { type: 'allSplashDamage', amount: 1 },
    sideEffect: { type: 'allMaxHpDebuff', amount: 1 }
  },
  mask2: {
    id: 'mask2', name: 'Grinning Mask', emoji: '😈',
    tags: ['charm', 'shadow', 'void'],
    desc: 'When a foe dies, all surviving enemies lose 1 ATK. Side effect: your units lose 1 ATK on any ally death.',
    effect: { type: 'foeDeathAtkDebuff', amount: 1 },
    sideEffect: { type: 'allyDeathAtkDebuff', amount: 1 }
  },
  stone: {
    id: 'stone', name: 'Cursed Stone', emoji: '🪨',
    tags: ['idol', 'iron'],
    desc: 'Your front unit gains +3 Armor each time it is hit. Side effect: your backline takes +1 dmg from all sources.',
    effect: { type: 'frontArmorOnHit', amount: 3 },
    sideEffect: { type: 'backlineExtraDmg', amount: 1 }
  },
  coin2: {
    id: 'coin2', name: 'Blood Coin', emoji: '🪙',
    tags: ['ring', 'gold', 'blood'],
    desc: 'Selling a unit gives +2 Gold. Side effect: buying a unit costs +1 Gold.',
    effect: { type: 'sellBonus', amount: 2 },
    sideEffect: { type: 'buyPenalty', amount: 1 }
  },
  // ── wave-3 relics: stranger, more twisted ────────────────
  hourglass: {
    id: 'hourglass', name: 'Cracked Hourglass', emoji: '⏳',
    tags: ['charm', 'void'],
    desc: 'First round of each battle: all ally abilities fire twice as fast (cycle 1). Side effect: the enemy front also acts twice in round 1.',
    effect: { type: 'firstRoundHaste', amount: 1 },
    sideEffect: { type: 'foeFirstRoundDouble', amount: 1 }
  },
  lullaby: {
    id: 'lullaby', name: 'Grave Lullaby', emoji: '🎵',
    tags: ['totem', 'bone'],
    desc: 'Foes that are frozen take +4 dmg from all sources next round. Side effect: your units cannot use abilities on the round after using one.',
    effect: { type: 'frozenAftermath', amount: 4 },
    sideEffect: { type: 'abilityCooldownPlus', amount: 1 }
  },
  sigil: {
    id: 'sigil', name: 'Broken Sigil', emoji: '✴️',
    tags: ['shard', 'iron', 'void'],
    desc: 'Your lowest-HP ally gains +3 Armor and +1 ATK. Side effect: that ally also takes +1 dmg from bleed.',
    effect: { type: 'injuredBuff', atk: 1, armor: 3 },
    sideEffect: { type: 'injuredBleedVuln', amount: 1 }
  },
  moaning: {
    id: 'moaning', name: 'Moaning Idol', emoji: '🗿',
    tags: ['idol', 'shadow'],
    desc: 'Each ally kill grants +1 Gold at the end of the battle. Side effect: each ally death costs 2 Gold.',
    effect: { type: 'killGold', amount: 1 },
    sideEffect: { type: 'deathGold', amount: 2 }
  },
  mirror: {
    id: 'mirror', name: 'Shattered Mirror', emoji: '🪞',
    tags: ['shard', 'void'],
    desc: 'Reflect 50% of all incoming damage back at the attacker. Side effect: you take +1 dmg from your own reflected attacks.',
    effect: { type: 'reflectPct', fraction: 0.5 },
    sideEffect: { type: 'selfReflectDmg', amount: 1 }
  }
};

export function relicById(id) {
  return RELIC_DB[id] || null;
}

export function allRelics() {
  return Object.values(RELIC_DB);
}
