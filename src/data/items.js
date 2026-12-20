// Shop items. Behavior is a small `apply(unit)` / `applyAll(squad)` closure so
// new items never require touching the buy flow.
//
// Each item carries `tags` (potion / food / tool / weapon / armor / charm) and
// may define `excludedFrom: ['baseMerchant']` to keep it out of the standard
// item stock (e.g. tagged random boxes).

export const ITEM_DB = [
  // ── original six (restored) ─────────────────────────────
  {
    id: 'bandage', name: 'Bandages', emoji: '🩹', cost: 2, target: 'single',
    tags: ['potion', 'tool'],
    desc: 'Heal 1 unit +5 HP.',
    apply: (u) => { u.hp = Math.min(u.maxHp, u.hp + 5); }
  },
  {
    id: 'bloodvial', name: 'Blood Vial', emoji: '🧪', cost: 3, target: 'all',
    tags: ['potion'],
    desc: 'Heal entire squad +2 HP.',
    applyAll: (squad) => { squad.forEach(u => { if (u) u.hp = Math.min(u.maxHp, u.hp + 2); }); }
  },
  {
    id: 'whetstone', name: 'Whetstone', emoji: '🪨', cost: 3, target: 'single',
    tags: ['tool'],
    desc: 'Grant 1 unit +2 ATK permanently.',
    apply: (u) => { u.atk += 2; }
  },
  {
    id: 'bonecharm', name: 'Bone Charm', emoji: '🦴', cost: 3, target: 'single',
    tags: ['charm'],
    desc: 'Grant 1 unit +2 Max HP & +2 HP.',
    apply: (u) => { u.maxHp += 2; u.hp += 2; }
  },
  {
    id: 'buckler', name: 'Iron Buckler', emoji: '🛡️', cost: 2, target: 'single',
    tags: ['armor'],
    desc: 'Grant 1 unit +4 Armor.',
    apply: (u) => { u.shield += 4; }
  },
  {
    id: 'ammopouch', name: 'Ammo Pouch', emoji: '🎒', cost: 2, target: 'single',
    tags: ['tool'],
    desc: 'Grant 1 Ammo unit +1 Max Ammo & restore full Ammo.',
    apply: (u) => {
      if (u.maxAmmo > 0) { u.maxAmmo += 1; u.ammo = u.maxAmmo; return 'ammo'; }
      u.atk += 1; return 'atk';
    }
  },

  // ── new items ────────────────────────────────────────────
  {
    id: 'stew', name: 'Ashen Stew', emoji: '🍲', cost: 2, target: 'all',
    tags: ['food'],
    desc: 'Feed the warband: +1 HP & +1 Armor to all.',
    applyAll: (squad) => { squad.forEach(u => { if (u) { u.hp = Math.min(u.maxHp, u.hp + 1); u.shield += 1; } }); }
  },
  {
    id: 'tobacco', name: 'Grim Tobacco', emoji: '🪙', cost: 1, target: 'single',
    tags: ['food', 'charm'],
    desc: '1 ally gains +1 ATK this march (until next camp).',
    apply: (u) => { u.atk += 1; }
  },
  {
    id: 'dagger', name: 'Ash Dagger', emoji: '🗡️', cost: 3, target: 'single',
    tags: ['weapon'],
    desc: 'Grant 1 unit +1 ATK & +1 Armor & +1 Max Ammo (ammo units only gain ammo).',
    apply: (u) => {
      u.atk += 1;
      u.shield += 1;
      if (u.maxAmmo > 0) { u.maxAmmo += 1; u.ammo += 1; }
    }
  },
  {
    id: 'rope', name: 'Grave Rope', emoji: '🪢', cost: 2, target: 'single',
    tags: ['tool'],
    desc: 'Grant 1 ally +1 Armor & +1 Max HP.',
    apply: (u) => { u.shield += 1; u.maxHp += 1; u.hp += 1; }
  },
  {
    id: 'talisman', name: 'Worn Talisman', emoji: '🧿', cost: 3, target: 'single',
    tags: ['charm'],
    desc: 'Grant 1 ally +3 Armor & +1 XP.',
    apply: (u) => {
      u.shield += 3;
      if (u.level < 3) {
        u.xp += 1;
        if (u.xp >= 2) { u.xp = 0; u.level += 1; u.atk += 1; u.maxHp += 1; }
      }
    }
  },
  {
    id: 'torch', name: 'Bone Torch', emoji: '🔦', cost: 2, target: 'all',
    tags: ['tool', 'charm'],
    desc: 'Light the path: all allies +1 Armor & +1 HP.',
    applyAll: (squad) => { squad.forEach(u => { if (u) { u.shield += 1; u.hp = Math.min(u.maxHp, u.hp + 1); } }); }
  },
  {
    // Relic box: after a battle, choose 1 of 3 random relics.
    id: 'relicbox', name: 'Relic Box', emoji: '🎁', cost: 4, target: 'single',
    tags: ['charm'],
    reward: 'relicBox',
    desc: 'Opens after the next battle: choose 1 of 3 random relics.',
    apply: () => {}
  },
  {
    // Random tagged box: grants a random unit of a given tag.
    id: 'unitbox', name: 'Grave Box', emoji: '📦', cost: 3, target: 'single',
    tags: ['charm'],
    reward: 'unitBox',
    desc: 'Random: a unit of your lowest-tier pack appears (or +3g).',
    apply: () => {}
  }
];

export function itemById(id) {
  return ITEM_DB.find(i => i.id === id) || null;
}

/** Items available in the base item merchant. */
export function itemShopPool(tier) {
  return ITEM_DB.filter(i => !i.excludedFrom?.includes('baseMerchant'));
}
