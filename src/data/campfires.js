// Campfire events. Each record is a rarity-gated choice; the picker in
// engine/events.js just rolls a rarity and renders whatever pool comes back.
// Nothing here knows what "Tend Wounds" means — only its `apply` closure does.

export const CAMPFIRE_POOLS = {
  Common: [
    {
      id: 'tend', emoji: '🩹', title: 'Tend Wounds',
      desc: 'Heal your most injured ally for +5 HP.',
      apply(state) {
        const injured = state.squad.filter(Boolean)
          .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
        if (!injured) return 'No allies to heal.';
        injured.hp = Math.min(injured.maxHp, injured.hp + 5);
        return `Tend Wounds healed ${injured.name} for +5 HP.`;
      }
    },
    {
      id: 'sharpen', emoji: '🗡️', title: 'Sharpen Steel',
      desc: 'Grant your frontmost ally permanent +1 ATK.',
      apply(state) {
        const front = state.squad.filter(Boolean).pop();
        if (!front) return 'No allies present.';
        front.atk += 1;
        return `Sharpen Steel granted ${front.name} +1 ATK.`;
      }
    },
    {
      // Swaps with Dark Vigil when the graveyard is empty
      id: 'mourn', emoji: '🕯️', title: 'Mourn the Fallen', dynamic: true,
      desc: (state) => `Honor a dead ally (${state.graveyard.length} in Graveyard) for +2 Gold & +1 HP to all.`,
      apply(state) {
        state.gold += 2;
        state.squad.forEach(u => { if (u) u.hp = Math.min(u.maxHp, u.hp + 1); });
        return 'Mourned the fallen: +2 Gold & +1 HP to warband.';
      }
    },
    {
      id: 'vigil', emoji: '🌑', title: 'Dark Vigil',
      desc: 'Gain +3 Gold, frontmost ally loses 1 HP.',
      apply(state) {
        state.gold += 3;
        const front = state.squad.filter(Boolean).pop();
        if (front && front.hp > 1) front.hp -= 1;
        return 'Dark Vigil granted +3 Gold.';
      }
    }
  ],
  Rare: [
    {
      id: 'surgery', emoji: '🩺', title: 'Field Surgery',
      desc: 'Heal ALL allies for +4 HP.',
      apply(state) {
        state.squad.forEach(u => { if (u) u.hp = Math.min(u.maxHp, u.hp + 4); });
        return 'Field Surgery healed entire warband for +4 HP.';
      }
    },
    {
      id: 'powder', emoji: '🧨', title: 'Powder Stash',
      desc: 'Restore +2 Ammo to all allied Ammo units (or +2g if none).',
      apply(state) {
        let n = 0;
        state.squad.forEach(u => {
          if (u && u.maxAmmo > 0) { u.ammo = Math.min(u.maxAmmo, u.ammo + 2); n++; }
        });
        if (!n) state.gold += 2;
        return n ? `Restored +2 Ammo to ${n} unit(s).` : 'No Ammo units—salvaged +2 Gold.';
      }
    },
    {
      id: 'bloodpact', emoji: '🩸', title: 'Blood Pact',
      desc: 'Gain +5 Gold, frontmost ally loses 2 HP.',
      apply(state) {
        state.gold += 5;
        const f = state.squad.filter(Boolean).pop();
        if (f && f.hp > 2) f.hp -= 2;
        return 'Blood Pact yielded +5 Gold.';
      }
    }
  ],
  Epic: [
    {
      id: 'forge', emoji: '⚒️', title: 'Ancient Forge',
      desc: 'Grant ALL allies permanent +2/+2.',
      apply(state) {
        state.squad.forEach(u => { if (u) { u.atk += 2; u.maxHp += 2; u.hp += 2; } });
        return 'Ancient Forge tempered the entire warband (+2/+2)!';
      }
    },
    {
      id: 'market', emoji: '💰', title: 'Black Market',
      desc: 'Gain +8 Gold immediately.',
      apply(state) {
        state.gold += 8;
        return 'Black Market deal yielded +8 Gold!';
      }
    },
    {
      id: 'sanctuary', emoji: '✨', title: 'Sanctuary Fire',
      desc: 'Full heal ALL allies & +1 Max Ammo to all Ammo units.',
      apply(state) {
        state.squad.forEach(u => {
          if (u) {
            u.hp = u.maxHp;
            if (u.maxAmmo > 0) { u.maxAmmo += 1; u.ammo = u.maxAmmo; }
          }
        });
        return 'Sanctuary Fire restored all HP & expanded Max Ammo!';
      }
    }
  ]
};

/**
 * Roll a campfire event set for the current wave.
 * Every rarity offers exactly 3 random choices drawn from that rarity's pool
 * (no duplicates). Mourn the Fallen only enters the Common pool once the
 * graveyard is non-empty.
 * @param {object} state game state (needs .wave, .graveyard)
 * @returns {{ rarity: string, choices: Array }}
 */
export function rollCampfire(state) {
  const r = Math.random();
  let rarity = 'Common';
  if (state.wave >= 6 && r < 0.35) rarity = 'Epic';
  else if (state.wave >= 3 && r < 0.65) rarity = 'Rare';

  let pool = [...CAMPFIRE_POOLS[rarity]];
  if (rarity === 'Common' && state.graveyard.length === 0) {
    pool = pool.filter(c => c.id !== 'mourn');
  }

  // Fisher–Yates partial shuffle → first 3 are the rolled choices
  const n = Math.min(3, pool.length);
  const choices = [];
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
    choices.push(pool[i]);
  }
  return { rarity, choices };
}
