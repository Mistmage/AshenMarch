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

export const ENEMIES = [
  {
    id: 'baron', name: 'The Carrion Baron',
    leader: { id: 'boss_baron', level: 1 },
    army: { count: 2, minTier: 1, tags: ['undead'], excludeTags: [] },
    skulls: '☠☠☠☠',
    reward: { gold: 12, healAll: 4 },
    flavor: 'A lord of rot who commands the risen.'
  },
  {
    id: 'saint', name: 'Saint of Ash',
    leader: { id: 'boss_saint', level: 1 },
    army: { count: 2, minTier: 3, tags: ['spirit'], excludeTags: [] },
    skulls: '☠☠☠☠☠',
    reward: { gold: 15, relic: true },
    flavor: 'The final flame. He burns all who resist.'
  },
  {
    id: 'tithe', name: 'The Bone Tithe',
    leader: { id: 'cryptkeeper', level: 2 },
    army: { count: 3, minTier: 1, tags: ['undead', 'beast'], excludeTags: [] },
    skulls: '☠☠',
    reward: { gold: 8, item: 'relicbox' },
    flavor: 'A harvest of the dead, kept by a crypt-keeper.'
  },
  {
    id: 'pack', name: 'The Ashen Pack',
    leader: { id: 'direwolf', level: 2 },
    army: { count: 3, minTier: 1, tags: ['beast'], excludeTags: [] },
    skulls: '☠☠',
    reward: { gold: 8, item: 'unitbox' },
    flavor: 'Wolves of the pyre, howling as one.'
  },
  {
    id: 'heretic', name: 'The Heretic Circle',
    leader: { id: 'hexmage', level: 1 },
    army: { count: 2, minTier: 2, tags: ['mystic'], excludeTags: [] },
    skulls: '☠☠☠',
    reward: { gold: 10, relic: true },
    flavor: 'Mages who bargain with the void, hex in hand.'
  },
  {
    id: 'demon', name: 'The Hellgate',
    leader: { id: 'hellspawn', level: 1 },
    army: { count: 2, minTier: 2, tags: ['demon'], excludeTags: [] },
    skulls: '☠☠☠',
    relic: 'mask',
    ability: { type: 'armyAtkBonus', amount: 1 },
    reward: { gold: 12, relic: true },
    flavor: 'Demons pour through, cruel to friend and foe alike.'
  },
  {
    id: 'wraith', name: 'The Grave Whisper',
    leader: { id: 'spectral', level: 2 },
    army: { count: 2, minTier: 2, tags: ['ghost', 'spirit'], excludeTags: [] },
    skulls: '☠☠',
    reward: { gold: 8, item: 'relicbox' },
    flavor: 'Whispers that steal strength from the fallen.'
  },
  {
    id: 'drums', name: 'The Ashen Drummers',
    leader: { id: 'drummer', level: 2 },
    army: { count: 2, minTier: 2, tags: ['performer', 'beast'], excludeTags: [] },
    skulls: '☠☠',
    reward: { gold: 8, item: 'unitbox' },
    flavor: 'A war-band rhythm that keeps the enemy in step.'
  }
];

export function enemyById(id) {
  return ENEMIES.find(e => e.id === id) || null;
}

export function allEnemies() {
  return ENEMIES;
}
