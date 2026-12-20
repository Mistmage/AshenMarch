export default {
  id: 'penitent', name: 'Penitent Zealot', emoji: '🩹', tier: 2, atk: 2, hp: 6,
  tags: ['human', 'cleric'],
  tag: 'ALLY FRONT: HURT', desc: (l) => `Up to ${l} ${l === 1 ? 'ally' : 'allies'} ahead hurt: gains +${l * 2} ATK & +1 Armor.`
};
