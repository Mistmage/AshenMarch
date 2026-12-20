export default {
  id: 'flagellant', name: 'Flagellant', emoji: '🩸', tier: 1, atk: 2, hp: 6,
  tags: ['human', 'cleric'],
  tag: 'HURT', desc: (l) => `On hurt: gains +${l * 2} ATK.`
};
