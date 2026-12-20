// Beast companion: when a beast ally acts, it adds bonus damage to the
// same target — the pack howls and bites alongside.
export default {
  id: 'direwolf', name: 'Dire Wolf', emoji: '🐺', tier: 2, atk: 4, hp: 6,
  tags: ['beast'],
  tag: 'ALLY BEAST: ATK',
  desc: (l) => `Ally beast attacks: +${l} bonus dmg to the target.`
};
