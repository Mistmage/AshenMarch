// Path / encounter definitions. An "encounter" is one of the 3 choices the
// player picks each wave. Each encounter lists:
//   • enemy – the named army-definer (from enemies.js) with a chosen variant
//   • army  – the rolled army (leader + units) with their live stats
//   • danger – skulls + a short modifier line
//   • enemyAbilities – the leader's/relic's passive effects for the fight
//   • reward – gold (≈10g), optional healing, optional item/relic/relicBox
//
// `generateEncounters(state)` composes 3 encounters for the current wave.
//
// Power-level system:
//   Each enemy has 1+ variants with a `powerLevel`. The engine picks a
//   variant suitable for the current wave (higher powerLevel = tougher).
//   Within a variant, `waveScale` lets stats grow with the wave number.

import { UNIT_DB, UNIT_IDS } from './units.js';
import { ENEMIES, allEnemies, pickVariant, flattenVariant } from './enemies.js';
import { RELIC_DB, allRelics } from './relics.js';
import { ITEM_DB, itemById } from './items.js';

/**
 * Roll an army for a flattened enemy variant: leader + N tagged units.
 * Stats are scaled by the wave number using the variant's waveScale.
 */
export function rollArmy(enemy, state) {
  const leaderDef = UNIT_DB[enemy.leader.id];
  if (!leaderDef) throw new Error(`rollArmy: unknown leader "${enemy.leader.id}"`);

  // Wave-based scaling on the power budget
  const minWave = enemy.minWave ?? 1;
  const scale = enemy.waveScale ?? 0.4;
  const waveBonus = Math.max(0, state.wave - minWave) * scale;
  const atkB = Math.floor(waveBonus);
  const hpB = Math.floor(waveBonus);

  const leaderUnit = {
    id: leaderDef.id,
    atk: leaderDef.atk + (enemy.leader?.atkBonus ?? 0) + atkB,
    hp: leaderDef.hp + (enemy.leader?.hpBonus ?? 0) + hpB,
    level: enemy.leader?.level ?? 1
  };

  const spec = enemy.army;
  const minTier = spec.minTier ?? 1;
  const tierCap = minTier + 1;
  const pool = UNIT_IDS
    .map(id => UNIT_DB[id])
    .filter(u =>
      u.tier >= minTier && u.tier <= tierCap &&
      !u.isBoss && !u.isUndead &&
      !(spec.excludeTags || []).some(t => u.tags?.includes(t)) &&
      (!spec.tags || !spec.tags.length || u.tags?.some(t => spec.tags.includes(t)))
    );

  const count = spec.count ?? 2;
  const army = [];
  for (let i = 0; i < count; i++) {
    const d = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    if (!d) continue;
    army.push({
      id: d.id,
      atk: d.atk + atkB,
      hp: d.hp + hpB,
      level: 1
    });
  }

  return { leader: leaderUnit, army, enemy };
}

/** Compose 3 encounters for a wave. Boss waves (5, 10) are fixed. */
export function generateEncounters(state) {
  const wave = state.wave;

  if (wave === 5 || wave === 10) {
    const bossId = wave === 5 ? 'baron' : 'saint';
    const bossDef = ENEMIES.find(e => e.id === bossId);
    const variant = pickVariant(bossDef, wave);
    const flat = flattenVariant(bossDef, variant, wave);
    const { leader, army, enemy } = rollArmy(flat, state);
    const relic = pickRelicForWave(state);
    return [{
      enemy, leader, army,
      danger: enemy.skulls,
      modifier: enemy.flavor,
      reward: {
        gold: enemy.reward?.gold ?? 10,
        healAll: enemy.reward?.healAll,
        relic: relic,
        item: enemy.reward?.item ? itemById(enemy.reward.item) : null
      },
      boss: true,
      rewardLabel: buildRewardLabel(enemy, relic)
    }];
  }

  // standard waves: 3 random enemy encounters, each with a wave-appropriate variant
  const enemies = shuffle(allEnemies()).slice(0, 3);
  return enemies.map(e => {
    const variant = pickVariant(e, wave);
    const flat = flattenVariant(e, variant, wave);
    const { leader, army, enemy } = rollArmy(flat, state);
    const relic = enemy.relic ? RELIC_DB[enemy.relic] : null;
    const ability = enemy.ability ? enemy.ability : null;
    const reward = {
      gold: enemy.reward?.gold ?? 10,
      healAll: enemy.reward?.healAll,
      relic,
      item: enemy.reward?.item ? itemById(enemy.reward.item) : null
    };
    return {
      enemy, leader, army,
      danger: enemy.skulls,
      modifier: ability ? `${ability.type} on the army` : (relic ? `Enemy carries: ${relic.name}` : 'Standard army'),
      reward,
      boss: false,
      rewardLabel: buildRewardLabel(enemy, relic)
    };
  });
}

function pickRelicForWave(state) {
  const owned = new Set(state.relics.map(r => r.id));
  const avail = allRelics().filter(r => !owned.has(r.id));
  return avail.length ? avail[Math.floor(Math.random() * avail.length)] : null;
}

function buildRewardLabel(enemy, relic) {
  const parts = [`${enemy.reward?.gold ?? 10}g`];
  if (enemy.reward?.healAll) parts.push(`+${enemy.reward.healAll} HP All`);
  if (relic) parts.push(`Relic: ${relic.name}`);
  if (enemy.reward?.item) parts.push(`Item: ${itemById(enemy.reward.item)?.name ?? enemy.reward.item}`);
  return parts.join(' & ');
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
