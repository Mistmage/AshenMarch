// Enemies: named army-definers. Each enemy is a leader + an army spec that
// the engine rolls from a tagged unit pool. Optionally the enemy carries a
// relic and/or a passive ability that makes its army stronger.
//
// `army` spec:
//   { count, minTier, tags?, excludeTags?, levelScale }
//   – engine picks `count` units whose `tags` intersect `spec.tags`
//     (when set), tier >= minTier, excluding ids in excludeTags.
//
// `relic` (optional): relic id granted to the enemy side for the fight.
// `ability` (optional): effect record the engine applies to the whole army
//                       at battle start (e.g. { type: 'armyAtkBonus', amount: 1 }).
//
// `reward`: { gold, healAll?, relic?, item? } – what the player gets on win.
// `skulls`: danger rating (display only).
//
// Power levels:
//   Each enemy has 1+ variants. The engine picks a variant based on the
//   current wave number: higher powerLevel = tougher stats. Within a
//   powerLevel, `waveScale` lets the army use the wave number as a
//   multiplier on its power budget (more units, +ATK, +HP).
//
//   { minWave, maxWave } constrains when a variant can be drawn.

export const ENEMIES = [
  {
    id: 'baron', name: 'The Carrion Baron',
    variants: [
      {
        minWave: 1, maxWave: 99,
        powerLevel: 1,
        leader: { id: 'boss_baron', level: 1 },
        army: { count: 2, minTier: 1, tags: ['undead'] },
        skulls: '☠☠☠',
        reward: { gold: 10, healAll: 3 },
        waveScale: 0.5, // +0.5 ATK/HP per wave above the minWave
      },
      {
        minWave: 5,
        powerLevel: 2,
        leader: { id: 'boss_baron', level: 2 },
        army: { count: 3, minTier: 2, tags: ['undead'] },
        skulls: '☠☠☠☠',
        reward: { gold: 14, healAll: 4 },
        waveScale: 0.6,
      },
    ],
    flavor: 'A lord of rot who commands the risen.'
  },
  {
    id: 'saint', name: 'Saint of Ash',
    variants: [
      {
        minWave: 3, maxWave: 99,
        powerLevel: 2,
        leader: { id: 'boss_saint', level: 1 },
        army: { count: 2, minTier: 3, tags: ['spirit'] },
        skulls: '☠☠☠☠',
        reward: { gold: 13, relic: true },
        waveScale: 0.4,
      },
      {
        minWave: 7,
        powerLevel: 3,
        leader: { id: 'boss_saint', level: 3 },
        army: { count: 4, minTier: 3, tags: ['spirit'] },
        skulls: '☠☠☠☠☠',
        reward: { gold: 18, relic: true },
        waveScale: 0.7,
      },
    ],
    flavor: 'The final flame. He burns all who resist.'
  },
  {
    id: 'tithe', name: 'The Bone Tithe',
    variants: [
      {
        minWave: 1, maxWave: 99,
        powerLevel: 1,
        leader: { id: 'cryptkeeper', level: 2 },
        army: { count: 3, minTier: 1, tags: ['undead', 'beast'] },
        skulls: '☠☠',
        reward: { gold: 9, item: 'relicbox' },
        waveScale: 0.3,
      },
      {
        minWave: 6,
        powerLevel: 2,
        leader: { id: 'cryptkeeper', level: 3 },
        army: { count: 4, minTier: 2, tags: ['undead', 'beast'] },
        skulls: '☠☠☠',
        reward: { gold: 13, item: 'relicbox' },
        waveScale: 0.5,
      },
    ],
    flavor: 'A harvest of the dead, kept by a crypt-keeper.'
  },
  {
    id: 'pack', name: 'The Ashen Pack',
    variants: [
      {
        minWave: 1, maxWave: 99,
        powerLevel: 1,
        leader: { id: 'direwolf', level: 2 },
        army: { count: 3, minTier: 1, tags: ['beast'] },
        skulls: '☠☠',
        reward: { gold: 8, item: 'unitbox' },
        waveScale: 0.3,
      },
      {
        minWave: 5,
        powerLevel: 2,
        leader: { id: 'direwolf', level: 3 },
        army: { count: 4, minTier: 2, tags: ['beast'] },
        skulls: '☠☠☠',
        reward: { gold: 12, item: 'unitbox', healAll: 2 },
        waveScale: 0.5,
      },
    ],
    flavor: 'Wolves of the pyre, howling as one.'
  },
  {
    id: 'heretic', name: 'The Heretic Circle',
    variants: [
      {
        minWave: 1, maxWave: 99,
        powerLevel: 1,
        leader: { id: 'hexmage', level: 1 },
        army: { count: 2, minTier: 2, tags: ['mystic'] },
        skulls: '☠☠☠',
        reward: { gold: 11, relic: true },
        waveScale: 0.4,
      },
      {
        minWave: 5,
        powerLevel: 2,
        leader: { id: 'hexmage', level: 2 },
        army: { count: 3, minTier: 2, tags: ['mystic'] },
        skulls: '☠☠☠☠',
        reward: { gold: 14, relic: true },
        waveScale: 0.6,
      },
    ],
    flavor: 'Mages who bargain with the void, hex in hand.'
  },
  {
    id: 'demon', name: 'The Hellgate',
    variants: [
      {
        minWave: 1, maxWave: 99,
        powerLevel: 1,
        leader: { id: 'hellspawn', level: 1 },
        army: { count: 2, minTier: 2, tags: ['demon'] },
        skulls: '☠☠☠',
        relic: 'mask',
        ability: { type: 'armyAtkBonus', amount: 1 },
        reward: { gold: 12, relic: true },
        waveScale: 0.5,
      },
      {
        minWave: 4,
        powerLevel: 2,
        leader: { id: 'hellspawn', level: 2 },
        army: { count: 3, minTier: 3, tags: ['demon'] },
        skulls: '☠☠☠☠',
        relic: 'mask',
        ability: { type: 'armyAtkBonus', amount: 2 },
        reward: { gold: 16, relic: true },
        waveScale: 0.7,
      },
    ],
    flavor: 'Demons pour through, cruel to friend and foe alike.'
  },
  {
    id: 'wraith', name: 'The Grave Whisper',
    variants: [
      {
        minWave: 1, maxWave: 99,
        powerLevel: 1,
        leader: { id: 'spectral', level: 2 },
        army: { count: 2, minTier: 2, tags: ['ghost', 'spirit'] },
        skulls: '☠☠',
        reward: { gold: 9, item: 'relicbox' },
        waveScale: 0.3,
      },
      {
        minWave: 6,
        powerLevel: 2,
        leader: { id: 'spectral', level: 3 },
        army: { count: 3, minTier: 3, tags: ['ghost', 'spirit'] },
        skulls: '☠☠☠',
        reward: { gold: 13, item: 'relicbox', healAll: 2 },
        waveScale: 0.5,
      },
    ],
    flavor: 'Whispers that steal strength from the fallen.'
  },
  {
    id: 'drums', name: 'The Ashen Drummers',
    variants: [
      {
        minWave: 1, maxWave: 99,
        powerLevel: 1,
        leader: { id: 'drummer', level: 2 },
        army: { count: 2, minTier: 2, tags: ['performer', 'beast'] },
        skulls: '☠☠',
        reward: { gold: 9, item: 'unitbox' },
        waveScale: 0.3,
      },
      {
        minWave: 5,
        powerLevel: 2,
        leader: { id: 'drummer', level: 3 },
        army: { count: 3, minTier: 3, tags: ['performer', 'beast'] },
        skulls: '☠☠☠',
        reward: { gold: 13, item: 'unitbox', healAll: 2 },
        waveScale: 0.5,
      },
    ],
    flavor: 'A war-band rhythm that keeps the enemy in step.'
  },
  {
    id: 'gorgon', name: 'The Gorgon Vessel',
    variants: [
      {
        minWave: 4, maxWave: 99,
        powerLevel: 2,
        leader: { id: 'boss_gorgon', level: 2 },
        army: { count: 3, minTier: 2, tags: ['monster'] },
        skulls: '☠☠☠☠',
        relic: 'stone',
        ability: { type: 'armyAtkBonus', amount: 1 },
        reward: { gold: 15, relic: true },
        waveScale: 0.6,
      },
      {
        minWave: 8,
        powerLevel: 3,
        leader: { id: 'boss_gorgon', level: 3 },
        army: { count: 4, minTier: 3, tags: ['monster'] },
        skulls: '☠☠☠☠☠',
        relic: 'stone',
        ability: { type: 'armyAtkBonus', amount: 2 },
        reward: { gold: 20, relic: true, healAll: 3 },
        waveScale: 0.8,
      },
    ],
    flavor: 'Its gaze is a door. Its body is the key. You do not want to open it.'
  },
];

export function enemyById(id) {
  return ENEMIES.find(e => e.id === id) || null;
}

export function allEnemies() {
  return ENEMIES;
}

/**
 * Pick a suitable variant of an enemy for the current wave.
 * Filters by minWave/maxWave, then picks the highest powerLevel that
 * is still reachable (wave >= minWave). Falls back to the lowest variant.
 */
export function pickVariant(enemy, wave) {
  const vs = (enemy.variants ?? [enemy]).filter(v => {
    const min = v.minWave ?? 1;
    const max = v.maxWave ?? 99;
    return wave >= min && wave <= max;
  });
  if (!vs.length) return enemy.variants?.[0] ?? enemy;
  // Prefer the highest powerLevel among reachable variants, but only if
  // the wave is at least 2/3 of the way to its minWave (soft gating).
  vs.sort((a, b) => (b.powerLevel ?? 0) - (a.powerLevel ?? 0));
  return vs[0];
}

/**
 * Apply wave scaling to a variant's stats.
 * Returns a "flattened" enemy record the engine can use directly:
 * leader stats are bumped by waveScale × (wave - minWave), army count grows.
 */
export function flattenVariant(enemy, variant, wave) {
  const minWave = variant.minWave ?? 1;
  const scale = variant.waveScale ?? 0.5;
  const waveBonus = Math.max(0, wave - minWave) * scale;
  const atkBonus = Math.floor(waveBonus);
  const hpBonus = Math.floor(waveBonus);
  // Scale army count: +1 unit every 4 waves of excess
  const extraUnits = Math.max(0, Math.floor((wave - minWave) / 4));
  const army = { ...variant.army, count: variant.army.count + extraUnits };
  return {
    ...enemy,
    ...variant,
    army,
    leader: { ...variant.leader, atkBonus, hpBonus },
  };
}
