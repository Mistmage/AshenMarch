// Campfire events. Each record is a rarity-gated choice; the picker in
// engine/events.js just rolls a rarity and renders whatever pool comes back.
// Nothing here knows what "Tend Wounds" means — only its `apply` closure does.
//
// `apply(state, ctx)` receives the live game state plus a small context
// object that the engine injects (e.g. `ctx.makeWretch`).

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
    },
    {
      id: 'salvage', emoji: '🪤', title: 'Scavenge the Ashes',
      desc: 'Gain +1 Gold per 2 bodies in the Graveyard (max +4g).',
      apply(state) {
        const g = Math.min(4, Math.floor(state.graveyard.length / 2));
        state.gold += g;
        return g ? `Salvaged the ashes: +${g} Gold.` : 'Nothing left to scavenge — the ashes are cold.';
      }
    },
    {
      id: 'stories', emoji: '📖', title: 'Ashen Stories',
      desc: 'Grant a random ally +1 XP (may level up).',
      apply(state) {
        const alive = state.squad.filter(Boolean);
        if (!alive.length) return 'No one is left to listen.';
        const pick = alive[Math.floor(Math.random() * alive.length)];
        if (pick.level < 3) {
          pick.xp += 1;
          let msg = `${pick.name} hears a story (+1 XP).`;
          if (pick.xp >= 2) {
            pick.xp = 0; pick.level += 1; pick.atk += 1; pick.maxHp += 1;
            pick.hp = Math.min(pick.maxHp, pick.hp + 1);
            msg += ` They ascend to Level ${pick.level}!`;
          }
          return msg;
        }
        pick.atk += 1;
        return `${pick.name} is beyond such lessons — gains +1 ATK instead.`;
      }
    },
    {
      id: 'scarecrow', emoji: '🎃', title: 'Eyes of the Scarecrow',
      desc: 'Frontmost ally gains +3 Armor this march; backline ally +1 ATK.',
      apply(state) {
        const alive = state.squad.filter(Boolean);
        if (alive.length < 2) {
          if (alive.length) alive[0].shield += 3;
          return 'Only one stands — the scarecrow eyes arm them (+3 Armor).';
        }
        alive[0].shield += 3;
        const back = alive[alive.length - 1];
        back.atk += 1;
        return `The scarecrow eyes open: +3 Armor to the front, +1 ATK to ${back.name}.`;
      }
    },
    {
      id: 'whetstone', emoji: '🪨', title: 'Ashen Whetstone',
      desc: 'Your two weakest allies gain +1 ATK each; your strongest gains +1 Max HP.',
      apply(state) {
        const alive = state.squad.filter(Boolean);
        if (!alive.length) return 'No one to sharpen.';
        const sorted = [...alive].sort((a, b) => a.atk - b.atk);
        const weak = sorted.slice(0, 2);
        weak.forEach(u => { u.atk += 1; });
        const strong = sorted[sorted.length - 1];
        if (strong && strong !== weak[0] && strong !== weak[1]) {
          strong.maxHp += 1; strong.hp += 1;
        }
        return `Whetstone: +1 ATK to the weakest, +1 Max HP to ${strong?.name}.`;
      }
    },
    {
      id: 'boneflute', emoji: '🦴', title: 'Bone Flute Lullaby',
      desc: 'A random alive ally is put to sleep for 1 battle: they gain +2 Armor but cannot use abilities.',
      apply(state) {
        const alive = state.squad.filter(Boolean);
        if (!alive.length) return 'No one to soothe.';
        const pick = alive[Math.floor(Math.random() * alive.length)];
        pick.sleep = 1;
        pick.shield += 2;
        return `${pick.name} drifts to sleep (+2 Armor, no abilities next battle).`;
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
    },
    {
      id: 'omen', emoji: '👁️', title: 'Read the Omen',
      desc: 'Reveal the next fight: +1 Tier to the enemy pool for this wave, and +6g now.',
      apply(state) {
        state.gold += 6;
        state.tier = Math.min(3, state.tier + 1);
        return `The omen burns: the road ahead is stronger, but +6 Gold is yours.`;
      }
    },
    {
      id: 'grub', emoji: '🍖', title: 'Ember Grub Feast',
      desc: 'Heal all allies +3 HP; every Ammo unit +1 Ammo.',
      apply(state) {
        state.squad.forEach(u => {
          if (u) {
            u.hp = Math.min(u.maxHp, u.hp + 3);
            if (u.maxAmmo > 0) u.ammo = Math.min(u.maxAmmo, u.ammo + 1);
          }
        });
        return 'The warband feeds on ember grubs (+3 HP, +1 Ammo to gunners).';
      }
    },
    {
      id: 'duel', emoji: '⚔️', title: 'Midnight Duel',
      desc: 'A random ally duels the dark: +2/+2 permanent on a win, -1 max HP on a loss.',
      apply(state) {
        const alive = state.squad.filter(Boolean);
        if (!alive.length) return 'No one left to duel.';
        const pick = alive[Math.floor(Math.random() * alive.length)];
        if (Math.random() < 0.5) {
          pick.atk += 2; pick.maxHp += 2; pick.hp += 2;
          return `${pick.name} bests the shadow. +2/+2 permanent.`;
        }
        pick.maxHp = Math.max(1, pick.maxHp - 1);
        pick.hp = Math.min(pick.hp, pick.maxHp);
        return `${pick.name} bleeds the dark but is wounded. -1 Max HP.`;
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
    },
    {
      id: 'warhorn', emoji: '📯', title: 'Ashen War Horn',
      desc: 'ALL allies gain +2 ATK & +2 HP permanently. The dead hear it too: +1 Gold.',
      apply(state) {
        state.squad.forEach(u => { if (u) { u.atk += 2; u.maxHp += 2; u.hp += 2; } });
        state.gold += 1;
        return 'The war horn echoes: +2/+2 to the whole warband!';
      }
    },
    {
      id: 'soultrade', emoji: '⚖️', title: 'Soul Trade',
      desc: 'Sell your weakest ally for double value, then revive them as a 1 HP Wretch. (Needs ≥2 allies)',
      apply(state, ctx) {
        const alive = state.squad.filter(Boolean).slice();
        if (alive.length < 2) return 'Not enough allies to trade.';
        const victim = alive.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
        let gold = victim.level * 2;
        const idx = state.squad.indexOf(victim);
        state.squad[idx] = ctx.makeWretch();
        state.gold += gold;
        state.fallenNames.push(victim.name);
        return `Sold ${victim.name} for ${gold}g; a Wretch drags that slot back to life.`;
      }
    },
    {
      id: 'fates', emoji: '🎲', title: 'Dice of Fates',
      desc: 'Roll: 1-2: -3 HP to all (+4g), 3-4: +1 level to a random ally, 5-6: full heal all.',
      apply(state) {
        const roll = 1 + Math.floor(Math.random() * 6);
        const alive = state.squad.filter(Boolean);
        if (roll <= 2) {
          state.squad.forEach(u => { if (u) u.hp = Math.max(1, u.hp - 3); });
          state.gold += 4;
          return `Fates: ${roll} — the dice curse the warband (-3 HP) but pay +4 Gold.`;
        } else if (roll <= 4) {
          if (alive.length) {
            const pick = alive[Math.floor(Math.random() * alive.length)];
            if (pick.level < 3) {
              pick.level += 1; pick.atk += 1; pick.maxHp += 1;
              pick.hp = Math.min(pick.maxHp, pick.hp + 1);
              return `Fates: ${roll} — ${pick.name} ascends to Level ${pick.level}!`;
            }
            pick.atk += 1;
            return `Fates: ${roll} — ${pick.name} is already max; gains +1 ATK instead.`;
          }
          return 'Fates: no allies to empower.';
        } else {
          state.squad.forEach(u => { if (u) u.hp = u.maxHp; });
          return 'Fates: 6 — a perfect throw! Full heal to the whole warband.';
        }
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
