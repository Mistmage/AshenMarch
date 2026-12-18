// Shop items. Behavior is a small `apply(unit, ctx)` closure so new items
// never require touching the buy flow.

export const ITEM_DB = [
  {
    id: 'bandage', name: 'Bandages', emoji: '🩹', cost: 2, target: 'single',
    desc: 'Heal 1 unit +5 HP.',
    apply: (u) => { u.hp = Math.min(u.maxHp, u.hp + 5); }
  },
  {
    id: 'bloodvial', name: 'Blood Vial', emoji: '🧪', cost: 3, target: 'all',
    desc: 'Heal entire squad +2 HP.',
    applyAll: (squad) => { squad.forEach(u => { if (u) u.hp = Math.min(u.maxHp, u.hp + 2); }); }
  },
  {
    id: 'whetstone', name: 'Whetstone', emoji: '🪨', cost: 3, target: 'single',
    desc: 'Grant 1 unit +2 ATK permanently.',
    apply: (u) => { u.atk += 2; }
  },
  {
    id: 'bonecharm', name: 'Bone Charm', emoji: '🦴', cost: 3, target: 'single',
    desc: 'Grant 1 unit +2 Max HP & +2 HP.',
    apply: (u) => { u.maxHp += 2; u.hp += 2; }
  },
  {
    id: 'buckler', name: 'Iron Buckler', emoji: '🛡️', cost: 2, target: 'single',
    desc: 'Grant 1 unit +4 Armor.',
    apply: (u) => { u.shield += 4; }
  },
  {
    id: 'ammopouch', name: 'Ammo Pouch', emoji: '🎒', cost: 2, target: 'single',
    desc: 'Grant 1 Ammo unit +1 Max Ammo & restore full Ammo.',
    apply: (u) => {
      if (u.maxAmmo > 0) { u.maxAmmo += 1; u.ammo = u.maxAmmo; return 'ammo'; }
      u.atk += 1; return 'atk';
    }
  }
];

export function itemById(id) {
  return ITEM_DB.find(i => i.id === id) || null;
}
