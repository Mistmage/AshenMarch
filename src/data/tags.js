// Faction / archetype tags. A unit can carry several; they are data-only
// markers (used for flavor, card display, and future synergy rules).
//
// Usage:
//   units.js  →  each unit def gets `tags: ['beast', 'undead']`
//   items.js  →  each item gets `tags: ['potion', 'tool']`
//
// Adding a new tag here is enough to use it on any unit/item.

export const TAGS = {
  // creature / origin factions
  human:     'Human',
  beast:     'Beast',
  undead:    'Undead',
  spirit:    'Spirit',
  // roles
  archer:    'Archer',
  performer: 'Performer',
  guardian:  'Guardian',
  mystic:    'Mystic',
  spearman:  'Spearman',
  rogue:     'Rogue',
  mage:      'Mage',
  cleric:    'Cleric',
  knight:    'Knight',
  outlaw:    'Outlaw',
  summoner:  'Summoner',
  // item tags
  potion:    'Potion',
  food:      'Food',
  tool:      'Tool',
  weapon:    'Weapon',
  armor:     'Armor',
  charm:     'Charm'
};

export const TAG_IDS = Object.keys(TAGS);

export function tagLabel(id) {
  return TAGS[id] || id;
}
