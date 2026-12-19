// All unit definitions — the single source of truth for what can exist in the
// game. No behavior logic here; behavior lives in abilities.js keyed by unit id.
//
// Merged from both prototype files:
//   • every unit present in either file is kept
//   • the Executioner (lost from the newer file) is restored here
//
// `desc` takes the unit's level and returns the flavor text shown on the card.
// `tags` are faction/role markers (see tags.js) — a unit may carry several.

export const UNIT_DB = {
  // ── Tier 1 ─────────────────────────────────────────────
  leper: {
    id: 'leper', name: 'Leper Footman', emoji: '🧟', tier: 1, atk: 2, hp: 6,
    tags: ['human', 'outlaw'],
    tag: 'FRONT', desc: (l) => `On hurt: gains +${l} Armor.`
  },
  hound: {
    id: 'hound', name: 'Grave Hound', emoji: '🐺', tier: 1, atk: 3, hp: 4,
    tags: ['beast'],
    tag: 'LEAP', desc: (l) => `Start: LEAPS to backline & bites foe backline for ${l * 3}.`
  },
  flagellant: {
    id: 'flagellant', name: 'Flagellant', emoji: '🩸', tier: 1, atk: 2, hp: 6,
    tags: ['human', 'cleric'],
    tag: 'HURT', desc: (l) => `On hurt: gains +${l * 2} ATK.`
  },
  acolyte: {
    id: 'acolyte', name: 'Lantern Acolyte', emoji: '🕯️', tier: 1, atk: 2, hp: 4,
    tags: ['human', 'cleric'],
    tag: 'HEAL', desc: (l) => `Start: heals ally ahead for +${l * 3} HP.`
  },
  crossbowman: {
    id: 'crossbowman', name: 'Crossbowman', emoji: '🎯', tier: 1, atk: 3, hp: 4,
    ammo: 3, maxAmmo: 3,
    tags: ['human', 'archer'],
    tag: 'AMMO • VOLLEY',
    desc: () => `Every clash (1 Ammo): fires at enemy front from any line (no counter-dmg).`
  },
  ashbearer: {
    id: 'ashbearer', name: 'Ash Bearer', emoji: '🪦', tier: 1, atk: 1, hp: 10,
    tags: ['human', 'guardian'],
    tag: 'ADVANCE', desc: (l) => `When an ally dies: moves forward 1 slot & gains +${l * 2} Armor.`
  },
  taxcollector: {
    id: 'taxcollector', name: 'Tax Collector', emoji: '💰', tier: 1, atk: 2, hp: 5,
    tags: ['human', 'outlaw'],
    tag: 'ON BUY: +1g', desc: (l) => `On buy: immediately refunds +${l} Gold.`
  },
  bellringer: {
    id: 'bellringer', name: 'Bell Ringer', emoji: '🔔', tier: 1, atk: 2, hp: 4,
    tags: ['human', 'performer'],
    tag: 'ALLY FRONT: ATK', desc: (l) => `Ally in front attacks: deals ${l} bonus bell dmg to target.`
  },
  choirist: {
    id: 'choirist', name: 'Ashen Choirist', emoji: '🎶', tier: 1, atk: 1, hp: 5,
    charges: 2,
    tags: ['human', 'performer', 'cleric'],
    tag: 'ALLY FRONT: HURT',
    desc: (l) => `Up to ${l} ${l === 1 ? 'ally' : 'allies'} ahead hurt: restores ${l + 1} HP (2x/fight).`
  },
  skeleton: {
    id: 'skeleton', name: 'Risen Skeleton', emoji: '🦴', tier: 1, atk: 3, hp: 2,
    isUndead: true, tags: ['undead'],
    tag: 'UNDEAD', desc: () => `Bound to serve in death.`
  },
  wretch: {
    id: 'wretch', name: 'Ash Wretch', emoji: '🫥', tier: 1, atk: 2, hp: 1,
    isUndead: true, tags: ['undead', 'spirit'],
    tag: 'UNDEAD', desc: () => `Dragged back from the pyre.`
  },

  // ── Tier 2 ─────────────────────────────────────────────
  plague: {
    id: 'plague', name: 'Plague Doctor', emoji: '🐦‍⬛', tier: 2, atk: 3, hp: 5,
    tags: ['human', 'cleric', 'rogue'],
    tag: 'BLEED', desc: (l) => `Attacks apply ${l * 2} Bleed dmg per clash.`
  },
  halberd: {
    id: 'halberd', name: 'Iron Halberdier', emoji: '🪓', tier: 2, atk: 5, hp: 6,
    tags: ['human', 'spearman', 'knight'],
    tag: 'CLEAVE', desc: () => `Attacks hit foe behind target for 50% cleave.`
  },
  hookman: {
    id: 'hookman', name: 'Chain Hookman', emoji: '⛓️', tier: 2, atk: 4, hp: 6,
    tags: ['human', 'rogue'],
    tag: 'PULL', desc: () => `Start: PULLS furthest enemy to the front!`
  },
  archer: {
    id: 'archer', name: 'Bone Archer', emoji: '🏹', tier: 2, atk: 4, hp: 4,
    ammo: 2, maxAmmo: 2,
    tags: ['undead', 'archer'],
    tag: 'AMMO • SNIPE', desc: (l) => `Start (1 Ammo): snipes lowest-HP foe for ${l * 5} dmg.`
  },
  fusilier: {
    id: 'fusilier', name: 'Iron Fusilier', emoji: '🛡️', tier: 2, atk: 3, hp: 6,
    ammo: 2, maxAmmo: 2,
    tags: ['human', 'guardian'],
    tag: 'AMMO • FORTIFY', desc: () => `Start (1 Ammo): gains Armor equal to Max Ammo.`
  },
  scavenger: {
    id: 'scavenger', name: 'Cartridge Scavenger', emoji: '🧰', tier: 2, atk: 3, hp: 5,
    tags: ['human', 'outlaw'],
    tag: 'DEATH: RELOAD', desc: () => `When anyone dies: refills +1 Ammo to a random ally that needs it.`
  },
  sapper: {
    id: 'sapper', name: 'Powder Sapper', emoji: '💣', tier: 2, atk: 3, hp: 5,
    ammo: 1, maxAmmo: 1,
    tags: ['human', 'rogue'],
    tag: 'AMMO • BLAST', desc: (l) => `Start (1 Ammo): blasts all foes for ${l * 3} dmg.`
  },
  tombrobber: {
    id: 'tombrobber', name: 'Tomb Robber', emoji: '🗝️', tier: 2, atk: 3, hp: 4,
    tags: ['human', 'rogue', 'outlaw'],
    tag: 'ON SELL: +2g', desc: (l) => `On sacrifice/sell: grants +${l * 2} bonus Gold.`
  },
  bonelantern: {
    id: 'bonelantern', name: 'Bone Lantern', emoji: '🏮', tier: 2, atk: 3, hp: 4,
    ammo: 2, maxAmmo: 2,
    tags: ['undead', 'mystic'],
    tag: 'AMMO • SPARK', desc: (l) => `Ally ahead attacks (1 Ammo): fires ${l * 4} dmg spark at backline.`
  },
  pikeman: {
    id: 'pikeman', name: 'Ash Pikeman', emoji: '🔱', tier: 2, atk: 4, hp: 5,
    tags: ['human', 'spearman', 'guardian'],
    tag: 'ALLY FRONT: ATK', desc: (l) => `Reach: strikes foe front for ${Math.round(l * 2)} dmg when ally ahead attacks.`
  },
  penitent: {
    id: 'penitent', name: 'Penitent Zealot', emoji: '🩹', tier: 2, atk: 2, hp: 6,
    tags: ['human', 'cleric'],
    tag: 'ALLY FRONT: HURT', desc: (l) => `Up to ${l} ${l === 1 ? 'ally' : 'allies'} ahead hurt: gains +${l * 2} ATK & +1 Armor.`
  },

  // ── Tier 3 ─────────────────────────────────────────────
  drummer: {
    id: 'drummer', name: 'Powder Drummer', emoji: '🥁', tier: 3, atk: 3, hp: 7,
    tags: ['human', 'performer'],
    tag: 'EVERY 3 TURNS',
    desc: () => `Turns 3, 6, 9...: triggers start-of-battle effect of all allied Ammo units.`
  },
  bloodknight: {
    id: 'bloodknight', name: 'Blood Knight', emoji: '🧛', tier: 3, atk: 6, hp: 9,
    tags: ['undead', 'knight'],
    tag: 'LEECH', desc: () => `Heals for 50% of damage dealt.`
  },
  banshee: {
    id: 'banshee', name: 'Banshee', emoji: '👻', tier: 3, atk: 4, hp: 7,
    tags: ['spirit', 'mystic', 'undead'],
    tag: 'PUSH', desc: (l) => `Start: KNOCKS enemy front to back & -${l * 2} ATK.`
  },
  cryptkeeper: {
    id: 'cryptkeeper', name: 'Crypt Keeper', emoji: '⚰️', tier: 3, atk: 4, hp: 8,
    tags: ['undead', 'summoner'],
    tag: 'SUMMON', desc: (l) => `On ally death: summons a ${l * 3}/${l * 2} Skeleton.`
  },
  executioner: {
    // Restored from the older prototype file — had been dropped during the
    // big content expansion. Behavior is now in abilities.js as an onKill effect.
    id: 'executioner', name: 'Executioner', emoji: '⚔️', tier: 3, atk: 7, hp: 9,
    tags: ['human', 'outlaw'],
    tag: 'KILL', desc: (l) => `On kill: gains +${l * 3}/+${l * 3} permanently.`
  },
  soulweaver: {
    id: 'soulweaver', name: 'Soul Weaver', emoji: '🕸️', tier: 3, atk: 4, hp: 6,
    tags: ['spirit', 'mystic', 'summoner'],
    tag: 'ALLY FRONT: DEATH',
    desc: () => `Ally in front dies: inherits half their ATK & +3 Armor.`
  },

  // ── MAGE PACKAGE ───────────────────────────────────────
  // Low stats, long cooldowns, devastating effects.
  // Cooldown = how many rounds between ability firings (onTurnMultiple.multiple).
  archmage: {
    id: 'archmage', name: 'Ashen Archmage', emoji: '🧙', tier: 2, atk: 2, hp: 5,
    tags: ['mystic', 'mage', 'undead'],
    tag: 'MAGE • CD4 • FREEZE',
    cooldown: 4,
    desc: (l) => `Every 4 rounds (1 CD): FREEZES all foes for 1 round (${Math.round(l * 2)} dmg on thaw).`
  },
  hexmage: {
    id: 'hexmage', name: 'Hexcaller', emoji: '🪄', tier: 2, atk: 2, hp: 4,
    tags: ['mystic', 'mage', 'spirit'],
    tag: 'MAGE • CD5 • HEX',
    cooldown: 5,
    desc: (l) => `Every 5 rounds: curses all foes — they lose ${Math.round(l * 1.5)} ATK for the fight.`
  },
  stormcaller: {
    id: 'stormcaller', name: 'Stormcaller', emoji: '⚡', tier: 3, atk: 3, hp: 6,
    tags: ['mystic', 'mage'],
    tag: 'MAGE • CD4 • STORM',
    cooldown: 4,
    desc: (l) => `Every 4 rounds: lightning strikes all foes for ${l * 4} dmg.`
  },
  voidweaver: {
    id: 'voidweaver', name: 'Void Weaver', emoji: '🌀', tier: 3, atk: 2, hp: 5,
    tags: ['mystic', 'mage', 'spirit'],
    tag: 'MAGE • CD5 • VOID',
    cooldown: 5,
    desc: (l) => `Every 5 rounds: tears the veil — deals ${l * 6} to the front foe & heals self for half.`
  },

  // ── Bosses ────────────────────────────────────────────
  boss_baron: {
    id: 'boss_baron', name: 'Carrion Baron', emoji: '👑', tier: 3, atk: 7, hp: 22,
    isBoss: true, tags: ['undead', 'knight'],
    tag: 'BOSS', desc: () => `Wave 5 Boss: Armor on hurt & heavy cleaves.`
  },
  boss_saint: {
    id: 'boss_saint', name: 'Saint of Ash', emoji: '🔥', tier: 3, atk: 10, hp: 32,
    isBoss: true, tags: ['spirit', 'mystic'],
    tag: 'BOSS', desc: () => `Wave 10 Boss: Burns all foes for 2 dmg at start.`
  }
};

export const UNIT_IDS = Object.keys(UNIT_DB);

/** Units that can be rolled from the shop or summoned by the player. */
export function shopPool(tier) {
  return UNIT_IDS
    .map(id => UNIT_DB[id])
    .filter(u => !u.isBoss && !u.isUndead && u.tier <= tier);
}

/** Units usable for enemy waves (bosses excluded — they get dedicated encounters). */
export function enemyPool(tier) {
  return UNIT_IDS
    .map(id => UNIT_DB[id])
    .filter(u => !u.isBoss && !u.isUndead && u.tier <= tier);
}
