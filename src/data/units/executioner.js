export default {
  // Restored from the older prototype file — had been dropped during the
  // big content expansion. Behavior is in abilities.js as an onKill effect.
  id: 'executioner', name: 'Executioner', emoji: '⚔️', tier: 3, atk: 7, hp: 9,
  tags: ['human', 'outlaw'],
  tag: 'KILL', desc: (l) => `On kill: gains +${l * 3}/+${l * 3} permanently.`
};
