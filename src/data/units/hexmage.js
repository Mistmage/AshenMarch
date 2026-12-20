export default {
  id: 'hexmage', name: 'Hexcaller', emoji: '🪄', tier: 3, atk: 2, hp: 4,
  tags: ['mystic', 'mage', 'spirit'],
  tag: 'MAGE • CD5 • HEX',
  cooldown: 5,
  desc: (l) => `Every 5 rounds: curses all foes — they lose ${Math.round(l * 1.5)} ATK for the fight.`
};
