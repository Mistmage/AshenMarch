// One unit per file. This file is the ONLY place that aggregates the unit
// pool — it just re-exports every unit record, so `UNIT_DB` stays a single
// map keyed by id while the definitions live in individual files.
//
// To add a unit: create `src/data/units/<id>.js` exporting one record, then
// add one line to the imports + the UNIT_DB map below.

import leper from './units/leper.js';
import hound from './units/hound.js';
import flagellant from './units/flagellant.js';
import acolyte from './units/acolyte.js';
import crossbowman from './units/crossbowman.js';
import ashbearer from './units/ashbearer.js';
import taxcollector from './units/taxcollector.js';
import bellringer from './units/bellringer.js';
import choirist from './units/choirist.js';
import skeleton from './units/skeleton.js';
import wretch from './units/wretch.js';
import plague from './units/plague.js';
import halberd from './units/halberd.js';
import hookman from './units/hookman.js';
import archer from './units/archer.js';
import fusilier from './units/fusilier.js';
import scavenger from './units/scavenger.js';
import sapper from './units/sapper.js';
import tombrobber from './units/tombrobber.js';
import bonelantern from './units/bonelantern.js';
import pikeman from './units/pikeman.js';
import penitent from './units/penitent.js';
import drummer from './units/drummer.js';
import bloodknight from './units/bloodknight.js';
import banshee from './units/banshee.js';
import cryptkeeper from './units/cryptkeeper.js';
import executioner from './units/executioner.js';
import soulweaver from './units/soulweaver.js';
// mages
import apprentice from './units/apprentice.js';
import archmage from './units/archmage.js';
import hexmage from './units/hexmage.js';
import stormcaller from './units/stormcaller.js';
import voidweaver from './units/voidweaver.js';
// demons
import imp from './units/imp.js';
import gargoyle from './units/gargoyle.js';
import hellspawn from './units/hellspawn.js';
// beasts
import direwolf from './units/direwolf.js';
import beastpack from './units/beastpack.js';
import packleader from './units/packleader.js';
// monsters
import ashbeast from './units/ashbeast.js';
// ghosts
import spectral from './units/spectral.js';
import gravehowl from './units/gravehowl.js';
// bosses
import boss_baron from './units/boss_baron.js';
import boss_saint from './units/boss_saint.js';
import boss_gorgon from './units/boss_gorgon.js';

const ALL = [
  leper, hound, flagellant, acolyte, crossbowman, ashbearer, taxcollector,
  bellringer, choirist, skeleton, wretch,
  plague, halberd, hookman, archer, fusilier, scavenger, sapper, tombrobber,
  bonelantern, pikeman, penitent,
  drummer, bloodknight, banshee, cryptkeeper, executioner, soulweaver,
  apprentice, archmage, hexmage, stormcaller, voidweaver,
  imp, gargoyle, hellspawn,
  spectral, gravehowl,
  direwolf, beastpack, packleader,
  ashbeast,
  boss_baron, boss_saint, boss_gorgon
];

export const UNIT_DB = Object.fromEntries(ALL.map(u => [u.id, u]));
export const UNIT_IDS = ALL.map(u => u.id);

/** Units that can be rolled from the shop or summoned by the player. */
export function shopPool(tier) {
  return ALL.filter(u => !u.isBoss && !u.isUndead && u.tier <= tier);
}

/** Units usable for enemy waves (bosses excluded — they get dedicated encounters). */
export function enemyPool(tier) {
  return ALL.filter(u => !u.isBoss && !u.isUndead && u.tier <= tier);
}
