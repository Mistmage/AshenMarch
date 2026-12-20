export default {
  id: 'sapper', name: 'Powder Sapper', emoji: '💣', tier: 2, atk: 3, hp: 5,
  ammo: 1, maxAmmo: 1,
  tags: ['human', 'rogue'],
  tag: 'AMMO • BLAST', desc: (l) => `Start (1 Ammo): blasts all foes for ${l * 3} dmg.`
};
