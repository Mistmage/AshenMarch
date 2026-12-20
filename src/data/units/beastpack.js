// Beast support: when an ally beast dies, the pack howls and every beast
// ally gains ATK & Armor.
export default {
  id: 'beastpack', name: 'Beast Warden', emoji: '🦴', tier: 3, atk: 3, hp: 7,
  tags: ['beast', 'summoner', 'guardian'],
  tag: 'ALLY BEAST: DEATH',
  desc: (l) => `When an ally beast dies: the pack howls — all beast allies gain +${l} ATK & +${l} Armor.`
};
