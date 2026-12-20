// Ghost: steals stats from the dead. A wraith that feeds on the corpses it
// witnesses — each enemy death makes it permanently stronger.
export default {
  id: 'spectral', name: 'Spectral Wraith', emoji: '👤', tier: 2, atk: 3, hp: 5,
  tags: ['ghost', 'spirit'],
  tag: 'GHOST • STEAL',
  desc: (l) => `On any enemy death: steals +${l} ATK from the corpse permanently.`
};
