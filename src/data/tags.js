// Faction / archetype tags. A unit can carry several; they are data-only
// markers (used for flavor, card display, and future synergy rules).
//
// Adding a new tag here is enough to use it on any unit/item/relic.

export const TAGS = {
  // creature / origin factions
  human:      'Human',
  beast:      'Beast',
  monster:    'Monster',
  undead:     'Undead',
  demon:      'Demon',
  ghost:      'Ghost',
  spirit:     'Spirit',
  // roles
  archer:     'Archer',
  performer:  'Performer',
  guardian:   'Guardian',
  mystic:     'Mystic',
  spearman:   'Spearman',
  rogue:      'Rogue',
  mage:       'Mage',
  apprentice: 'Apprentice',
  cleric:     'Cleric',
  knight:     'Knight',
  outlaw:     'Outlaw',
  summoner:   'Summoner',
  // item tags
  potion:     'Potion',
  food:       'Food',
  tool:       'Tool',
  weapon:     'Weapon',
  armor:      'Armor',
  charm:      'Charm',
  // relic shapes
  amulet:     'Amulet',
  ring:       'Ring',
  totem:      'Totem',
  banner:     'Banner',
  shard:      'Shard',
  idol:       'Idol',
  // relic affiliations
  blood:      'Blood',
  bone:       'Bone',
  fire:       'Fire',
  ice:        'Ice',
  shadow:     'Shadow',
  gold:       'Gold',
  iron:       'Iron',
  void:       'Void'
};

export const TAG_IDS = Object.keys(TAGS);

export function tagLabel(id) {
  return TAGS[id] || id;
}
