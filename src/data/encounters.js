// Path / encounter definitions. `genEnemies` + the fixed boss waves are all
// data here; `engine/events.js` just composes a wave into playable path cards.

import { UNIT_DB, enemyPool } from './units.js';

/** Base enemy count + scaling curves per wave. */
export function genEnemies(wave, hard = false, nextEnemyAtkBonus = 0) {
  const tier = wave >= 6 ? 3 : wave >= 3 ? 2 : 1;
  const pool = enemyPool(tier);
  const count = Math.min(5, 2 + Math.floor(wave / 2) + (hard ? 1 : 0));
  const out = [];
  for (let i = 0; i < count; i++) {
    const d = pool[Math.floor(Math.random() * pool.length)];
    out.push({
      id: d.id,
      atk: d.atk + Math.floor((wave - 1) * 0.55) + (hard ? 1 : 0) + nextEnemyAtkBonus,
      hp: d.hp + Math.floor((wave - 1) * 0.85) + (hard ? 2 : 0)
    });
  }
  return out;
}

/** Fixed boss waves. */
export const BOSS_WAVES = {
  5: {
    name: 'The Carrion Baron',
    skulls: '☠☠☠☠',
    isBoss: true,
    mod: 'BOSS • Cleave & Armor',
    enemies: [{ id: 'boss_baron', atk: 7, hp: 22 }, { id: 'hookman', level: 1 }, { id: 'plague', level: 1 }],
    rewardType: 'boss',
    rewardLabel(relic) {
      return relic
        ? `Relic: ${relic.name} + 10 Gold`
        : '+12 Gold & +4 HP All';
    }
  },
  10: {
    name: 'Saint of Ash',
    skulls: '☠☠☠☠☠',
    isBoss: true,
    mod: 'FINAL BOSS • Burns All',
    enemies: [{ id: 'boss_saint', atk: 10, hp: 32 }, { id: 'banshee', level: 1 }, { id: 'bloodknight', level: 1 }],
    rewardType: 'boss',
    rewardLabel: () => 'Victory Trophy + Endless March!'
  }
};

/** Standard (non-boss) path cards for a wave. */
export function standardPaths(wave, { hardRelic, nextEnemyAtkBonus = 0 }) {
  const relic = hardRelic;
  const paths = [];

  paths.push(relic ? {
    name: 'Relic Catacomb',
    skulls: '☠☠☠',
    isBoss: false,
    mod: 'Elite Guard',
    enemies: genEnemies(wave, true, nextEnemyAtkBonus),
    rewardType: 'relic',
    relic,
    rewardLabel: `Relic: ${relic.emoji} ${relic.name} (${relic.desc})`
  } : {
    name: 'Veteran Graveyard',
    skulls: '☠☠',
    isBoss: false,
    mod: 'Mercenary Loot',
    enemies: genEnemies(wave, false, nextEnemyAtkBonus),
    rewardType: 'loot',
    rewardLabel: 'Corpse Loot: +3/+3 to random surviving ally & +6g'
  });

  paths.push({
    name: 'Ashen Shrine',
    skulls: '☠☠',
    isBoss: false,
    mod: 'Sanctuary Guard',
    enemies: genEnemies(wave, false, nextEnemyAtkBonus),
    rewardType: 'shrine',
    rewardLabel: 'Sanctuary: Heal ALL +5 HP & revive 1 fallen as 1 HP Wretch'
  });

  paths.push({
    name: 'Cursed Crossroads',
    skulls: '☠☠☠',
    isBoss: false,
    mod: 'Risk / Reward',
    enemies: genEnemies(wave, false, nextEnemyAtkBonus),
    rewardType: 'bargain',
    rewardLabel: 'Cursed Bargain: +8 Gold, but foes gain +1 ATK next fight'
  });

  return paths;
}

/** Build the full path list for a wave (boss waves override the standard 3). */
export function pathsForWave(wave, opts) {
  if (BOSS_WAVES[wave]) {
    const b = BOSS_WAVES[wave];
    return [{
      name: b.name, skulls: b.skulls, isBoss: true, mod: b.mod,
      enemies: b.enemies, rewardType: b.rewardType, relic: opts.relic,
      rewardLabel: b.rewardLabel(opts.relic)
    }];
  }
  return standardPaths(wave, { ...opts });
}
