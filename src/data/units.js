// All unit definitions — the single source of truth for what can exist in the
// game. No behavior logic here; behavior lives in abilities.js keyed by unit id.
//
// Merged from both prototype files:
//   • every unit present in either file is kept
//   • the Executioner (lost from the newer file) is restored here
//
// `desc` takes the unit's level and returns the flavor text shown on the card.

export const UNIT_DB = {
  // ── Tier 1 ─────────────────────────────────────────────
  leper: {
    id: 'leper', name: 'Leper Footman', emoji: '🧟', tier: 1, atk: 2, hp: 6,
    tag: 'FRONT', desc: (l) => `On hurt: gains +${l} Armor.`
  },
  hound: {
    id: 'hound', name: 'Grave Hound', emoji: '🐺', tier: 1, atk: 3, hp: 4,
    tag: 'LEAP', desc: (l) => `Start: LEAPS to backline & bites foe backline for ${l * 3}.`
  },
  flagellant: {
    id: 'flagellant', name: 'Flagellant', emoji: '🩸', tier: 1, atk: 2, hp: 6,
    tag: 'HURT', desc: (l) => `On hurt: gains +${l * 2} ATK.`
  },
  acolyte: {
    id: 'acolyte', name: 'Lantern Acolyte', emoji: '🕯️', tier: 1, atk: 2, hp: 4,
    tag: 'HEAL', desc: (l) => `Start: heals ally ahead for +${l * 3} HP.`
  },
  crossbowman: {
    id: 'crossbowman', name: 'Crossbowman', emoji: '🎯', tier: 1, atk: 3, hp: 4,
    ammo: 3, maxAmmo: 3,
    tag: 'AMMO • VOLLEY',
    desc: () => `Every clash (1 Ammo): fires at enemy front from any line (no counter-dmg).`
  },
  ashbearer: {
    id: 'ashbearer', name: 'Ash Bearer', emoji: '🪦', tier: 1, atk: 1, hp: 10,
    tag: 'ADVANCE', desc: (l) => `When an ally dies: moves forward 1 slot & gains +${l * 2} Armor.`
  },
  taxcollector: {
    id: 'taxcollector', name: 'Tax Collector', emoji: '💰', tier: 1, atk: 2, hp: 5,
    tag: 'ON BUY: +1g', desc: (l) => `On buy: immediately refunds +${l} Gold.`
  },
  bellringer: {
    id: 'bellringer', name: 'Bell Ringer', emoji: '🔔', tier: 1, atk: 2, hp: 4,
    tag: 'ALLY FRONT: ATK', desc: (l) => `Ally in front attacks: deals ${l} bonus bell dmg to target.`
  },
  choirist: {
    id: 'choirist', name: 'Ashen Choirist', emoji: '🎶', tier: 1, atk: 1, hp: 5,
    charges: 2,
    tag: 'ALLY FRONT: HURT',
    desc: (l) => `Up to ${l} ${l === 1 ? 'ally' : 'allies'} ahead hurt: restores ${l + 1} HP (2x/fight).`
  },
  skeleton: {
    id: 'skeleton', name: 'Risen Skeleton', emoji: '🦴', tier: 1, atk: 3, hp: 2,
    isUndead: true, tag: 'UNDEAD', desc: () => `Bound to serve in death.`
  },
  wretch: {
    id: 'wretch', name: 'Ash Wretch', emoji: '🫥', tier: 1, atk: 2, hp: 1,
    isUndead: true, tag: 'UNDEAD', desc: () => `Dragged back from the pyre.`
  },

  // ── Tier 2 ─────────────────────────────────────────────
  plague: {
    id: 'plague', name: 'Plague Doctor', emoji: '🐦‍⬛', tier: 2, atk: 3, hp: 5,
    tag: 'BLEED', desc: (l) => `Attacks apply ${l * 2} Bleed dmg per clash.`
  },
  halberd: {
    id: 'halberd', name: 'Iron Halberdier', emoji: '🪓', tier: 2, atk: 5, hp: 6,
    tag: 'CLEAVE', desc: () => `Attacks hit foe behind target for 50% cleave.`
  },
  hookman: {
    id: 'hookman', name: 'Chain Hookman', emoji: '⛓️', tier: 2, atk: 4, hp: 6,
    tag: 'PULL', desc: () => `Start: PULLS furthest enemy to the front!`
  },
  archer: {
    id: 'archer', name: 'Bone Archer', emoji: '🏹', tier: 2, atk: 4, hp: 4,
    ammo: 2, maxAmmo: 2,
    tag: 'AMMO • SNIPE', desc: (l) => `Start (1 Ammo): snipes lowest-HP foe for ${l * 5} dmg.`
  },
  fusilier: {
    id: 'fusilier', name: 'Iron Fusilier', emoji: '🛡️', tier: 2, atk: 3, hp: 6,
    ammo: 2, maxAmmo: 2,
    tag: 'AMMO • FORTIFY', desc: () => `Start (1 Ammo): gains Armor equal to Max Ammo.`
  },
  scavenger: {
    id: 'scavenger', name: 'Cartridge Scavenger', emoji: '🧰', tier: 2, atk: 3, hp: 5,
    tag: 'DEATH: RELOAD', desc: () => `When anyone dies: refills +1 Ammo to a random ally that needs it.`
  },
  sapper: {
    id: 'sapper', name: 'Powder Sapper', emoji: '💣', tier: 2, atk: 3, hp: 5,
    ammo: 1, maxAmmo: 1,
    tag: 'AMMO • BLAST', desc: (l) => `Start (1 Ammo): blasts all foes for ${l * 3} dmg.`
  },
  tombrobber: {
    id: 'tombrobber', name: 'Tomb Robber', emoji: '🗝️', tier: 2, atk: 3, hp: 4,
    tag: 'ON SELL: +2g', desc: (l) => `On sacrifice/sell: grants +${l * 2} bonus Gold.`
  },
  bonelantern: {
    id: 'bonelantern', name: 'Bone Lantern', emoji: '🏮', tier: 2, atk: 3, hp: 4,
    ammo: 2, maxAmmo: 2,
    tag: 'AMMO • SPARK', desc: (l) => `Ally ahead attacks (1 Ammo): fires ${l * 4} dmg spark at backline.`
  },
  pikeman: {
    id: 'pikeman', name: 'Ash Pikeman', emoji: '🔱', tier: 2, atk: 4, hp: 5,
    tag: 'ALLY FRONT: ATK', desc: (l) => `Reach: strikes foe front for ${Math.round(l * 2)} dmg when ally ahead attacks.`
  },
  penitent: {
    id: 'penitent', name: 'Penitent Zealot', emoji: '🩹', tier: 2, atk: 2, hp: 6,
    tag: 'ALLY FRONT: HURT', desc: (l) => `Up to ${l} ${l === 1 ? 'ally' : 'allies'} ahead hurt: gains +${l * 2} ATK & +1 Armor.`
  },

  // ── Tier 3 ─────────────────────────────────────────────
  drummer: {
    id: 'drummer', name: 'Powder Drummer', emoji: '🥁', tier: 3, atk: 3, hp: 7,
    tag: 'EVERY 3 TURNS',
    desc: () => `Turns 3, 6, 9...: triggers start-of-battle effect of all allied Ammo units.`
  },
  bloodknight: {
    id: 'bloodknight', name: 'Blood Knight', emoji: '🧛', tier: 3, atk: 6, hp: 9,
    tag: 'LEECH', desc: () => `Heals for 50% of damage dealt.`
  },
  banshee: {
    id: 'banshee', name: 'Banshee', emoji: '👻', tier: 3, atk: 4, hp: 7,
    tag: 'PUSH', desc: (l) => `Start: KNOCKS enemy front to back & -${l * 2} ATK.`
  },
  cryptkeeper: {
    id: 'cryptkeeper', name: 'Crypt Keeper', emoji: '⚰️', tier: 3, atk: 4, hp: 8,
    tag: 'SUMMON', desc: (l) => `On ally death: summons a ${l * 3}/${l * 2} Skeleton.`
  },
  executioner: {
    // Restored from the older prototype file — had been dropped during the
    // big content expansion. Behavior is now in abilities.js as an onKill effect.
    id: 'executioner', name: 'Executioner', emoji: '⚔️', tier: 3, atk: 7, hp: 9,
    tag: 'KILL', desc: (l) => `On kill: gains +${l * 3}/+${l * 3} permanently.`
  },
  soulweaver: {
    id: 'soulweaver', name: 'Soul Weaver', emoji: '🕸️', tier: 3, atk: 4, hp: 6,
    tag: 'ALLY FRONT: DEATH',
    desc: () => `Ally in front dies: inherits half their ATK & +3 Armor.`
  },

  // ── Bosses ────────────────────────────────────────────
  boss_baron: {
    id: 'boss_baron', name: 'Carrion Baron', emoji: '👑', tier: 3, atk: 7, hp: 22,
    isBoss: true, tag: 'BOSS', desc: () => `Wave 5 Boss: Armor on hurt & heavy cleaves.`
  },
  boss_saint: {
    id: 'boss_saint', name: 'Saint of Ash', emoji: '🔥', tier: 3, atk: 10, hp: 32,
    isBoss: true, tag: 'BOSS', desc: () => `Wave 10 Boss: Burns all foes for 2 dmg at start.`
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
