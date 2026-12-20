export default {
  id: 'apprentice', name: 'Mage Apprentice', emoji: '🧒', tier: 1, atk: 2, hp: 3,
  tags: ['mystic', 'mage', 'apprentice'],
  tag: 'MAGE • CD3 • SPARK',
  cooldown: 3,
  desc: (l) => `Every 3 rounds: casts a spark — ${Math.round(l * 2)} dmg to the front foe.`
};
