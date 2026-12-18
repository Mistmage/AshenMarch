// Effect & trigger vocabulary shared by abilities.js, relics.js, and classes.js.
//
// Every gameplay effect in the game is one of these typed records.
// The battle engine (engine/battle.js) resolves them generically —
// adding a new unit or ability never requires touching the loop.
//
// TRIGGERS (when an ability fires):
//   'battleStart'  – once at the start of a clash, per surviving unit
//   'onClash'      – every combat exchange round
//   'onHurt'       – after this unit takes damage (and survives the hit)
//   'onKill'       – when a specific enemy dies as a result of this unit's attack
//   'onAllyDeath'  – when an ally unit dies
//   'onAnyDeath'   – when any unit (ally or enemy) dies
//   'campAction'   – the hero's once-per-camp action
//
// EFFECTS (what an ability does when it fires):
//   { type: 'heal', target, amount }            target: 'allyAhead' | 'lowestAlly' | 'all'
//   { type: 'damage', target, amount }          target: 'enemyFront' | 'enemyBack' | 'lowestHpFoe' | 'allFoes'
//   { type: 'moveSelfToFront' } | { type: 'moveSelfToBack' }
//   { type: 'pullEnemyFront' } | { type: 'pushEnemyFrontToBack' }
//   { type: 'gainShield', amount }
//   { type: 'gainAtk', amount } | { type: 'gainMaxHpAndHp', amount }
//   { type: 'applyBleed', amount }
//   { type: 'leech', fraction }
//   { type: 'cleave', fraction, target }       target: 'foeBehind'
//   { type: 'reloadAmmo', amount }             on 'onAllyDeath' / 'onAnyDeath'
//   { type: 'gainOnMove', atk, shield }        applied when this unit moves in line
//   { type: 'summon', unitId, atk, hp, once }  summon a unit on ally death
//   { type: 'inheritStats', from, fraction, shield }
//   { type: 'spendAmmo', effect }               consume 1 ammo to fire sub-effect
//   { type: 'growOnKill', atk, maxHp, hp }     executioner-style
//   { type: 'bossBurnAll', amount }            boss battleStart
//
// `amount` may be a number or a function of the unit: (u, ctx) => n.

export const TRIGGERS = [
  'battleStart', 'onClash', 'onHurt', 'onKill', 'onAllyDeath', 'onAnyDeath', 'campAction'
];
