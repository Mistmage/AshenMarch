// The six Oathbearer classes. Passive + camp action are described as data;
// resolution logic lives in engine (hero passive) / ui (camp action button).

export const HERO_DB = [
  {
    id: 'priest', name: 'Grave Priest', title: 'Cleric', emoji: '✝️',
    startUnits: ['acolyte', 'bellringer'],
    passive: 'After winning a battle, heals your lowest-HP surviving ally for +2 HP.',
    passiveType: 'winHealLowest', passiveAmount: 2,
    campLabel: 'Free Sanctuary (+6 HP)',
    campDesc: 'Once per camp, freely heal 1 selected ally for +6 HP.',
    campAction: { type: 'healTarget', amount: 6, requiresTarget: true }
  },
  {
    id: 'necro', name: 'Bone Necromancer', title: 'Occultist', emoji: '💀',
    startUnits: ['bellringer', 'leper'],
    passive: 'The first time each living ally dies, it rises ONCE as an [UNDEAD] (half Max HP, +2 ATK).',
    passiveType: 'raiseDead',
    campLabel: 'Raise Two Wretches (1/1)',
    campDesc: 'Once per camp, summon two 1/1 [UNDEAD] Ash Wretches into empty warband slots.',
    campAction: { type: 'summonWretches', count: 2 }
  },
  {
    id: 'vanguard', name: 'Vanguard Captain', title: 'Knight', emoji: '🛡️',
    startUnits: ['pikeman', 'leper'],
    passive: 'Frontmost ally starts every battle with +4 Armor (Shield).',
    passiveType: 'battleStartShield', passiveAmount: 4,
    campLabel: 'Fortify Vanguard (+2/+2)',
    campDesc: 'Once per camp, grant 1 selected ally +2 ATK / +2 HP.',
    campAction: { type: 'fortifyTarget', amount: 2, requiresTarget: true }
  },
  {
    id: 'stalker', name: 'Shadow Stalker', title: 'Rogue', emoji: '🗡️',
    startUnits: ['bellringer', 'hound'],
    passive: 'Whenever an ally moves/swaps position during battle, it gains +2 ATK.',
    passiveType: 'moveBuff', passiveAtk: 2,
    campLabel: 'Free Reroll + Bounty (+3g)',
    campDesc: 'Once per camp, reroll the shop for free and mark a +3g bounty on next win.',
    campAction: { type: 'rerollAndBounty', bountyGold: 3 }
  },
  {
    id: 'gunner', name: 'Master Gunner', title: 'Artillerist', emoji: '🧨',
    startUnits: ['crossbowman', 'leper'],
    passive: 'Allied units with Ammo start with +1 Max Ammo.',
    passiveType: 'buyAmmoBonus', passiveAmount: 1,
    campLabel: 'Reload Squad (+2 Ammo)',
    campDesc: 'Once per camp, restore +2 Ammo to all allies that use Ammo.',
    campAction: { type: 'reloadSquad', amount: 2 }
  },
  {
    id: 'broker', name: 'Gilded Broker', title: 'Financier', emoji: '⚖️',
    startUnits: ['taxcollector', 'leper'],
    passive: 'First mercenary recruited each camp costs 1 less Gold.',
    passiveType: 'buyDiscount', passiveDiscount: 1,
    campLabel: 'Market Discount (-1g All)',
    campDesc: 'Once per camp, discount all current shop units & items by 1 Gold (min 1g).',
    campAction: { type: 'marketDiscount', discount: 1 }
  }
];

export function heroById(id) {
  return HERO_DB.find(h => h.id === id) || null;
}
