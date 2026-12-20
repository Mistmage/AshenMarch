export default {
  id: 'choirist', name: 'Ashen Choirist', emoji: '🎶', tier: 1, atk: 1, hp: 5,
  charges: 2,
  tags: ['human', 'performer', 'cleric'],
  tag: 'ALLY FRONT: HURT',
  desc: (l) => `Up to ${l} ${l === 1 ? 'ally' : 'allies'} ahead hurt: restores ${l + 1} HP (2x/fight).`
};
