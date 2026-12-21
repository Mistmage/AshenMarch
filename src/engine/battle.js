// Data-driven battle engine.
//
// No per-unit `if (id === ...)` chains. Every effect is looked up from
// ABILITIES / RELIC_DB by source+trigger and resolved by a generic handler
// (handleEffect). Adding a unit = add records in data/, never touch this file.

import { state, hasRelic, makeUnit } from './state.js';
import { abilitiesFor } from '../data/abilities.js';
import { UNIT_DB } from '../data/units.js';
import { allRelics } from '../data/relics.js';

// Speed: delay multiplier applied to raw ms values.
// factor > 1 = slower, factor < 1 = faster.
//   0.5x → 15% slower  (×1.15)
//   1x   → 30% slower  (×1.30)
//   2x   → 60% faster  (×0.40)
//   3x   → 75% faster  (×0.25)
const SPEED_DELAY = { 0.5: 1.15, 1: 1.30, 2: 0.40, 3: 0.25 };
const sleep = (ms) => new Promise(r => {
  const f = SPEED_DELAY[state.battleSpeed] ?? 1.3;
  setTimeout(r, state.battleSkip ? 8 : ms * f);
});

// ── tiny event bus for UI fx (kept minimal, so engine stays testable) ──
// The bus is a plain Map of topic → handler array. Unknown topics are no-ops
// so the engine is fully drivable headlessly (tests never register handlers).
//
// Topics:
//   onRender      – fired after every step that mutates the battle arrays;
//                   the UI subscribes to this to re-render the arena
//   onFloat/onBurst/onShake/onHitAnim/onLunge/onFaintAnim – visual effect cues
//   onLog/onClashBegin – combat log
const fxListeners = new Map();
export function onBattleFX(topic, fn) {
  if (!fxListeners.has(topic)) fxListeners.set(topic, []);
  fxListeners.get(topic).push(fn);
}
function emit(topic, ...args) {
  const fns = fxListeners.get(topic);
  if (fns) for (const fn of fns) fn(...args);
}
export const battleFX = { on: onBattleFX, emit };

// ── targeting helpers ─────────────────────────────────────────────────
function idxOf(list, uid) { return list.findIndex(x => x.uid === uid); }
function frontOf(list) { return list[list.length - 1]; }
function backOf(list) { return list[0]; }
function lowestHp(list) { return [...list].sort((a, b) => a.hp - b.hp)[0]; }

/**
 * Resolve a generic effect record (see effect-types.js) against live state.
 * `ctx` = { source, target, round } where source/target may be undefined.
 */
async function handleEffect(effect, ctx = {}) {
  const { source, target, round } = ctx;
  const P = state.battlePlayer, E = state.battleEnemy;
  const relicOf = (id) => state.relics.find(r => r.id === id);

  switch (effect.type) {
    case 'heal': {
      let amt = effect.amount;
      if (effect.target === 'allyAhead') {
        if (!source) break;
        const i = idxOf(P, source.uid);
        const a = P[i + 1];
        if (a) { a.hp = Math.min(a.maxHp, a.hp + amt); emit('onLog', `🕯️ ${source.name} heals ${a.name} +${amt} HP.`, 'text-emerald-300'); }
      } else if (effect.target === 'lowestAlly' && P.length) {
        const a = lowestHp(P);
        a.hp = Math.min(a.maxHp, a.hp + amt);
        emit('onLog', `✝️ Healed ${a.name} +${amt} HP.`, 'text-emerald-300');
      }
      break;
    }
    case 'allyHurtHeal': {
      // choirist: when an ally in front (within maxRange) is hurt, heal it
      if (!target || !source) break;
      const tIdx = idxOf(P, target.uid);
      const sIdx = idxOf(P, source.uid);
      if (tIdx < 0 || sIdx < 0 || source.charges <= 0) break;
      const dist = tIdx - sIdx;
      if (dist < 0 || dist > (effect.maxRange ?? 1)) break;
      source.charges--;
      target.hp = Math.min(target.maxHp, target.hp + effect.healAmount);
      emit('onLog', `🎶 ${source.name} restores +${effect.healAmount} HP to ${target.name}!`, 'text-emerald-300');
      break;
    }
    case 'allyHurtBuffs': {
      if (!target || !source) break;
      const tIdx = idxOf(P, target.uid);
      const sIdx = idxOf(P, source.uid);
      if (tIdx < 0 || sIdx < 0) break;
      const dist = tIdx - sIdx;
      if (dist < 0 || dist > (effect.maxRange ?? 1)) break;
      source.atk += effect.gainAtk;
      source.shield += effect.gainShield;
      emit('onLog', `🩹 ${source.name} witnesses the blow (+${effect.gainAtk} ATK, +${effect.gainShield} Armor)!`, 'text-amber-300');
      break;
    }
    case 'damage': {
      let targets = [];
      if (effect.target === 'enemyFront') targets = [E[0]];
      else if (effect.target === 'enemyBack') targets = [backOf(E)];
      else if (effect.target === 'lowestHpFoe') targets = [lowestHp(E)];
      else if (effect.target === 'allFoes') targets = [...E];
      else if (effect.target === 'allAllies') targets = [...P];
      for (const t of targets) {
        if (t && t.hp > 0) await dealDmg(t, effect.amount, source, effect.target === 'allAllies');
      }
      break;
    }
    case 'gainShield': if (source) { source.shield += effect.amount; emit('onLog', `🛡️ ${source.name} gains +${effect.amount} Armor.`, 'text-sky-300'); } break;
    case 'gainAtk': if (source) { source.atk += effect.amount; emit('onLog', `⚔️ ${source.name} gains +${effect.amount} ATK.`, 'text-amber-300'); } break;
    case 'applyBleed': if (target) { target.bleed += effect.amount; emit('onLog', `🩸 ${target.name} is bleeding (+${effect.amount} dmg/round).`, 'text-red-300'); } break;
    case 'leech': {
      if (source && target && target.hp >= 0 && source.hp > 0) {
        const heal = Math.ceil((effect.amount ?? target.hp) * effect.fraction);
        source.hp = Math.min(source.maxHp, source.hp + heal);
        emit('onLog', `🧛 ${source.name} leeches ${heal} HP from ${target.name}.`, 'text-red-300');
      }
      break;
    }
    case 'cleave': {
      const tIdx = idxOf(E, target?.uid);
      if (tIdx > -1 && E.length > 1) {
        const behind = E[tIdx + 1] ?? E[tIdx - 1];
        if (behind) await dealDmg(behind, Math.ceil((ctx.dealt ?? 0) * effect.fraction), source, false);
      }
      break;
    }
    case 'reloadAmmo': {
      if (effect.target === 'randomAllyNeedingIt') {
        const need = P.filter(x => x.maxAmmo > 0 && x.ammo < x.maxAmmo);
        if (need.length) {
          const pick = need[Math.floor(Math.random() * need.length)];
          pick.ammo += 1;
          emit('onLog', `🧰 Cartridge Scavenger refills +1 Ammo to ${pick.name}!`, 'text-orange-300');
        }
      }
      break;
    }
    case 'advanceForward': {
      // swap source one slot toward the front (index +1)
      const i = idxOf(P, source.uid);
      if (i > -1 && i < P.length - 1) {
        [P[i], P[i + 1]] = [P[i + 1], P[i]];
        source.shield += (effect.gainShield ?? 0);
        applyMoveBonus(source);
        emit('onLog', `🪦 ${source.name} advances forward.`, 'text-amber-300');
      }
      break;
    }
    case 'pullEnemyFront': {
      if (E.length > 1) {
        const pulled = E.pop();
        E.unshift(pulled);
        emit('onLog', `⛓️ Chain Hookman PULLS ${pulled.name} to the front!`, 'text-amber-300');
      }
      break;
    }
    case 'pushEnemyFrontToBack': {
      if (E.length > 1) {
        const pushed = E.shift();
        pushed.atk = Math.max(1, pushed.atk - effect.atkDebuff);
        E.push(pushed);
        emit('onLog', `👻 Banshee KNOCKS ${pushed.name} back (-${effect.atkDebuff} ATK)!`, 'text-sky-300');
      }
      break;
    }
    case 'leapAndBite': {
      if (!source) break;
      const i = idxOf(P, source.uid);
      if (i > -1 && P.length > 1) [P[0], P[i]] = [P[i], P[0]];
      applyMoveBonus(source);
      if (E.length) await dealDmg(backOf(E), effect.biteAmount, source, false);
      break;
    }
    case 'spendAmmo': {
      if (!source || source.ammo <= 0) break;
      source.ammo--;
      if (effect.subEffect) {
        await handleEffect(effect.subEffect, { ...ctx, source });
      }
      break;
    }
    case 'drumBeat': {
      // re-trigger the battleStart effect of every allied ammo unit that still has ammo
      for (const u of [...P]) {
        if (u.maxAmmo > 0 && u.ammo > 0) {
          for (const ab of abilitiesFor(u.id, 'battleStart')) {
            if (ab.effect({ ...u }).type === 'spendAmmo' || u.id === 'drummer') continue;
            await handleEffect(ab.effect(u), { source: u });
          }
        }
      }
      break;
    }
    case 'summon': {
      if (P.length < 5) {
        P.push(makeUnit(effect.unitId, { atk: effect.atk, hp: effect.hp }));
        emit('onLog', `⚰️ Crypt Keeper summons a Risen Skeleton!`, 'text-emerald-300');
      }
      break;
    }
    case 'inheritStats': {
      if (target && source) {
        const atkGain = Math.max(1, Math.floor(target.atk * effect.fraction));
        source.atk += atkGain;
        source.shield += effect.shield;
        emit('onLog', `🕸️ ${source.name} absorbs ${target.name}'s essence (+${atkGain} ATK, +${effect.shield} Armor).`, 'text-purple-300');
      }
      break;
    }
    case 'growOnKill': {
      if (source && source.hp > 0) {
        source.atk += effect.atk;
        source.maxHp += effect.maxHp;
        source.hp += effect.hp;
        emit('onLog', `⚔️ Executioner grows stronger (+${effect.atk}/+${effect.maxHp})!`, 'text-amber-300');
      }
      break;
    }
    case 'bossBurnAll': {
      for (const a of P) await dealDmg(a, effect.amount, source, true);
      break;
    }
    // ── mage package effects ─────────────────────────────────────────
    case 'freezeAll': {
      for (const e of E) {
        e.frozen = (e.frozen ?? 0) + effect.rounds;
        // Frozen Fang / Grave Bell: your units are frozen 1 round longer (side effect)
        const fang = state.relics.find(r => r.id === 'fang' || r.effect?.type === 'frozenDamageBonus');
        if (fang?.sideEffect?.type === 'frozenDurationPlus' && !isPlayerTarget) e.frozen += fang.sideEffect.amount;
        emit('onFloat', e, '❄', '#5bc0de', '1.2rem');
      }
      emit('onLog', `🧙 ${source.name} FREEZES all foes for ${effect.rounds} round!`, 'text-sky-300 font-bold');
      break;
    }
    case 'hexAll': {
      for (const e of E) {
        e.atkDebuff = (e.atkDebuff ?? 0) + effect.atkDebuff;
      }
      emit('onLog', `🪄 ${source.name} hexes all foes (-${effect.atkDebuff} ATK)!`, 'text-purple-300 font-bold');
      break;
    }
    case 'voidRift': {
      const front = E[0];
      if (front) {
        await dealDmg(front, effect.amount, source, false);
        const heal = Math.ceil(effect.amount / 2);
        source.hp = Math.min(source.maxHp, source.hp + heal);
        emit('onLog', `🌀 ${source.name} tears the veil (${effect.amount} dmg, +${heal} self-heal)!`, 'text-purple-300');
      }
      break;
    }
    // ── demon / ghost / beast effects ──────────────────────────────────
    case 'buffAllFoes': {
      // imp: on any death, all foes gain ATK
      for (const e of E) e.atk += effect.atk;
      emit('onLog', `👿 ${source.name} cackles — all foes gain +${effect.atk} ATK!`, 'text-red-300 font-bold');
      break;
    }
    case 'moveSelfToFront': {
      if (source) {
        const i = idxOf(E, source.uid);
        if (i > -1 && i < E.length - 1) {
          [E[i], E[E.length - 1]] = [E[E.length - 1], E[i]];
          source.taunting = !!effect.taunt;
          emit('onLog', `🗿 ${source.name} charges to the front!`, 'text-red-300');
        }
      }
      break;
    }
    case 'stealAtkFromFoe': {
      // ghost: steal ATK from a dead foe
      if (source && target) {
        source.atk += effect.amount;
        emit('onFloat', source, `+${effect.amount} ATK`, '#c084fc', '1rem');
        emit('onLog', `👻 ${source.name} siphons ${effect.amount} ATK from the corpse.`, 'text-purple-300');
      }
      break;
    }
    case 'allyBeastAtkBonus': {
      // beast pack: when a beast ally attacks, add bonus dmg
      // (handled at the clash exchange by the engine; here just a marker)
      break;
    }
    case 'beastPackHowl': {
      // when an ally beast dies, all beast allies gain ATK & Armor
      if (source) {
        P.forEach(a => {
          if (a && a.id !== source.id && a.tags?.includes('beast')) {
            a.atk += effect.atk; a.shield += effect.shield;
            emit('onFloat', a, `+${effect.atk} ATK`, '#f0c260', '0.9rem');
          }
        });
        emit('onLog', `🦴 The pack howls — beast allies gain +${effect.atk} ATK & +${effect.shield} Armor!`, 'text-amber-300');
      }
      break;
    }
    case 'armyAtkBonus': {
      // enemy passive: buff the whole enemy army at battle start
      for (const e of E) e.atk += effect.amount;
      emit('onLog', `☠ Enemy army surges: all foes gain +${effect.amount} ATK.`, 'text-red-300 font-bold');
      break;
    }
    case 'refundGold': {
      state.gold += effect.amount;
      emit('onLog', `💰 Tax Collector refunded +${effect.amount}g!`, 'text-amber-300');
      break;
    }
    case 'bonusGold': {
      state.gold += effect.amount;
      break;
    }
    default:
      break;
  }
}

// ── enemy relic / ability application ─────────────────────────────────
// Enemy encounters can carry a relic and/or an army passive. These are
// applied at battle start to the enemy side (not the player's relics).
function applyEnemyPassives() {
  const path = state.currentPath;
  if (!path) return;
  if (path.relic) {
    state.enemyRelic = path.relic;
    emit('onLog', `☠ Enemy carries: ${path.relic.name} — ${path.relic.desc}`, 'text-red-300 font-bold');
  }
  if (path.enemyAbility) {
    handleEffect(path.enemyAbility, { round: 0 });
  }
}

/** Hero passive + relic move-bonuses that apply whenever a unit moves. */
function applyMoveBonus(u) {
  if (state.hero?.passiveType === 'moveBuff') u.atk += state.hero.passiveAtk;
  const boots = state.relics.find(r => r.id === 'boots');
  if (boots) u.shield += boots.effect.amount;
}

// ── damage core (relic hooks live here, keyed by relic effect type) ───
async function dealDmg(target, dmg, source, isPlayerTarget) {
  if (!target || target.hp <= 0 || dmg <= 0) return 0;
  let amt = dmg;

  // Executioner's Bell
  const bell = state.relics.find(r => r.id === 'bell');
  if (bell && !isPlayerTarget && target.hp <= target.maxHp * bell.effect.threshold) amt += bell.effect.amount;

  // Frozen Fang / Grave Bell: bonus damage when hitting a frozen foe
  if (!isPlayerTarget && target.frozen > 0) {
    for (const r of state.relics) {
      if (r.effect?.type === 'frozenDamageBonus') amt += r.effect.amount;
    }
  }

  if (target.shield > 0) {
    const blk = Math.min(target.shield, amt);
    target.shield -= blk;
    amt -= blk;
    emit('onFloat', target, `🛡-${blk}`, '#5bc0de', '1rem');
  }
  if (amt > 0) {
    target.hp = Math.max(0, target.hp - amt);
    emit('onFloat', target, `-${amt}`, '#ff5c6a', '1.25rem');
    emit('onBurst', target, '#d92638', 8);
    if (amt >= 7) emit('onShake');
  }
  emit('onHitAnim', target);

  // onHurt triggers (leper armor, flagellant atk, boss armor, relics, ally-front helpers)
  if (amt > 0 && target.hp > 0) {
    for (const ab of abilitiesFor(target.id, 'onHurt')) {
      await handleEffect(ab.effect(target), { source: target, target });
    }
    // Iron Maiden reflect
    const maiden = state.relics.find(r => r.id === 'maiden');
    if (maiden && isPlayerTarget && source && source.hp > 0) {
      await dealDmg(source, maiden.effect.amount, null, false);
    }
  }
  return amt;
}

// ── death handling ─────────────────────────────────────────────────────
async function processDeaths() {
  let dirty = true;
  while (dirty) {
    dirty = false;
    const P = state.battlePlayer, E = state.battleEnemy;

    for (let i = P.length - 1; i >= 0; i--) {
      const u = P[i];
      if (!u || u.hp > 0) continue;
      dirty = true;
      emit('onFaintAnim', u);
      await sleep(320);

      // Necromancer: raise once as undead
      if (state.hero?.passiveType === 'raiseDead' && !u.isUndead && !u.raisedOnce) {
        u.raisedOnce = true;
        u.isUndead = true;
        u.hp = Math.max(1, Math.floor(u.maxHp / 2));
        u.atk += 2;
        u.shield = 0;
        emit('onLog', `💀 Bone Necromancer raises ${u.name} as an [UNDEAD]!`, 'text-emerald-400 font-semibold');
        continue; // stays in the roster, no splice
      }

      // soulweaver + onAllyDeath abilities
      if (i > 0 && P[i - 1]) {
        for (const ab of abilitiesFor(P[i - 1].id, 'onAllyDeath')) {
          await handleEffect(ab.effect(P[i - 1]), { source: P[i - 1], target: u, round: 0 });
        }
      }

      if (!u.isUndead) {
        state.graveyard.unshift({
          name: u.name, emoji: u.emoji, tier: u.tier, tag: u.tag,
          wave: state.wave, kills: u.kills || 0, risen: u.raisedOnce
        });
        state.fallenNames.push(u.name);
        // Ghoul Lantern relic
        const lantern = state.relics.find(r => r.id === 'lantern');
        if (lantern && !state.ghoulLanternUsed && P.length < 5) {
          state.ghoulLanternUsed = true;
          P.push(makeUnit(lantern.effect.unitId));
          emit('onLog', `🏮 Ghoul Lantern summons a 3/2 Skeleton!`, 'text-emerald-300');
        }
      }
      for (const ab of abilitiesFor(u.id, 'onAllyDeath')) {
        await handleEffect(ab.effect(u), { source: u, target: u, round: 0 });
      }
      emit('onLog', `☠ ${u.name} fell${u.isUndead ? ' back to dust.' : ' permanently.'}`, u.isUndead ? 'text-stone-400' : 'text-red-400 font-bold');
      P.splice(i, 1);
    }

    for (let i = E.length - 1; i >= 0; i--) {
      const e = E[i];
      if (!e || e.hp > 0) continue;
      dirty = true;
      state.stats.kills++;
      for (const sc of P) {
        if (sc && sc.id === 'scavenger') {
          handleEffect({ type: 'reloadAmmo', amount: 1, target: 'randomAllyNeedingIt' }, { source: sc, round: 0 });
        }
      }
      const rosary = state.relics.find(r => r.id === 'rosary');
      if (e.isBoss && rosary) {
        P.forEach(a => { if (a) a.hp = Math.min(a.maxHp, a.hp + rosary.effect.amount); });
        emit('onLog', `📿 Blood Rosary heals all allies +${rosary.effect.amount} HP on Boss kill!`, 'text-emerald-300');
      }
      emit('onLog', `⚔ Slain ${e.name}.`, 'text-emerald-300');
      E.splice(i, 1);
    }
  }
}

// ── start-of-battle resolution ─────────────────────────────────────────
async function runStartAbilities() {
  // hero passives that act at battle start
  const hero = state.hero;
  if (hero?.passiveType === 'battleStartShield' && state.battlePlayer.length) {
    const f = frontOf(state.battlePlayer);
    f.shield += hero.passiveAmount;
    emit('onLog', `🛡️ Shield Wall grants ${f.name} +${hero.passiveAmount} Armor.`, 'text-sky-300');
  }

  for (const u of [...state.battlePlayer]) {
    for (const ab of abilitiesFor(u.id, 'battleStart')) {
      await handleEffect(ab.effect(u), { source: u, round: 0 });
    }
    await sleep(220);
  }

  for (const e of state.battleEnemy) {
    for (const ab of abilitiesFor(e.id, 'battleStart')) {
      await handleEffect(ab.effect(e), { source: e, round: 0 });
    }
    await processDeaths();
  }
}

/** A short combat-log line for a firing on-turn ability.
 *  Uses the ability's own desc if available; falls back to a generic line. */
function abilityLogLine(u, ab, round) {
  // Try to use the ability record's desc function for a proper message.
  if (ab?.desc) {
    try {
      const txt = ab.desc(u.level ?? 1, u);
      if (txt) return `🔔 ${txt}`;
    } catch { /* fall through */ }
  }
  // Special mages get flavor lines
  const flavor = {
    drummer: `🥁 ${u.name} beats the war drum (Turn ${round})!`,
    archmage: `🧙 ${u.name} freezes the line (Turn ${round})!`,
    hexmage: `🪄 ${u.name} hexes the foe (Turn ${round})!`,
    stormcaller: `⚡ ${u.name} calls the storm (Turn ${round})!`,
    voidweaver: `🌀 ${u.name} tears the veil (Turn ${round})!`,
    apprentice: `🧒 ${u.name} casts a spark (Turn ${round})!`
  }[u.id];
  return flavor || `🔔 ${u.name} acts (Turn ${round}).`;
}

// ── main clash loop ────────────────────────────────────────────────────
export async function startClash(path) {
  state.currentPath = path;
  state.phase = 'clash';
  state.battleSkip = false;
  state.ghoulLanternUsed = false;
  state.log = [];
  state.nextEnemyAtkBonus = 0;

  // Build the enemy roster from the encounter's leader + army spec.
  // New encounters carry { leader, army, enemy, relic, enemyAbility }.
  const rawEnemies = (path.enemies ?? [
    path.leader,
    ...(path.army || [])
  ]).map(e => e ? makeUnit(e.id, { atk: e.atk, hp: e.hp, level: e.level ?? 1 }) : null).filter(Boolean);
  state.battlePlayer = state.squad.filter(Boolean).map(u => ({ ...u, bleed: 0, frozen: 0, atkDebuff: 0, charges: u.charges ?? 2 }));
  state.battleEnemy = rawEnemies;

  // Apply the enemy's relic / passive army ability (enemy-side, not the player's).
  if (path.enemyAbility || path.relic) applyEnemyPassives();

  // Mage Scry & Trade: mark as used so the sell refund applies once
  if (state.scryTradeActive && !state.scryTradeUsed) {
    state.scryTradeUsed = true;
  }

  emit('onClashBegin', path);
  emit('onRender');
  await sleep(360);
  await runStartAbilities();
  emit('onRender');

  let round = 0;
  const P = state.battlePlayer, E = state.battleEnemy;
  while (P.length > 0 && E.length > 0 && round < 100) {
    round++;

    // On-turn abilities (drummer, mages, any onTurnMultiple source) with
    // per-unit cooldown tracking + Mage class haste.
    {
      const haste = (state.hero?.passiveType === 'cooldownHaste' ? state.hero.passiveAmount : 0);
      let firedAny = false;
      for (const u of [...P]) {
        if (!u) continue;
        for (const ab of abilitiesFor(u.id, 'onTurnMultiple')) {
          const cycle = Math.max(1, ab.multiple - haste);
          if (round % cycle === 0) {
            firedAny = true;
            emit('onLog', abilityLogLine(u, ab, round), 'text-amber-300 font-bold');
            await handleEffect(ab.effect(u), { source: u, round });
            // Let the player see each ability fire before the next one.
            await sleep(280);
          }
        }
      }
      if (firedAny) {
        await processDeaths();
        emit('onRender');
        if (!P.length || !E.length) break;
      }
    }

    // onClash abilities (crossbowman volley, bellringer toll, bonelantern spark,
    // pikeman reach, plague bleed, halberd cleave, bloodknight leech, boss cleave)
    for (const u of [...P]) {
      if (!u || !E.length) break;
      for (const ab of abilitiesFor(u.id, 'onClash')) {
        await handleEffect(ab.effect(u), { source: u, target: E[0], round });
        if (!E.length) break;
        // Brief pause so each ability's effect is visible before the next.
        await sleep(120);
      }
    }
    for (const e of [...E]) {
      if (!e || !P.length) break;
      for (const ab of abilitiesFor(e.id, 'onClash')) {
        await handleEffect(ab.effect(e), { source: e, target: P[P.length - 1], round });
        if (!P.length) break;
        await sleep(120);
      }
    }
    await processDeaths();
    emit('onRender');
    if (!P.length || !E.length) break;

    // frontline exchange
    const pNow = frontOf(P), eNow = E[0];
    // Frozen units skip their clash round; thaw at round end
    const pFrozen = pNow.frozen > 0;
    const eFrozen = eNow.frozen > 0;
    if (!pFrozen && pNow.bleed > 0) { await dealDmg(pNow, pNow.bleed, null, true); }
    if (!eFrozen && eNow.bleed > 0) { await dealDmg(eNow, eNow.bleed, null, false); }
    await processDeaths();
    emit('onRender');
    if (!P.length || !E.length) break;

    const pNow2 = frontOf(P), eNow2 = E[0];
    if (!state.battleSkip) {
      emit('onLunge', pNow2, eNow2);
      await sleep(240);
    }

    const chalice = state.relics.find(r => r.id === 'chalice');
    const pDmg = pNow2.frozen ? 0 : pNow2.atk + (chalice && pNow2.hp < pNow2.maxHp ? chalice.effect.amount : 0);
    const eDmg = eNow2.frozen ? 0 : Math.max(0, (eNow2.atk ?? 0) - (eNow2.atkDebuff ?? 0));

    if (pFrozen || eFrozen) {
      if (pFrozen) emit('onFloat', pNow2, '❄', '#5bc0de', '1rem');
      if (eFrozen) emit('onFloat', eNow2, '❄', '#5bc0de', '1rem');
    }
    await Promise.all([dealDmg(eNow2, pDmg, pNow2, false), dealDmg(pNow2, eDmg, eNow2, true)]);

    // tick frozen + thaw damage
    if (pNow2.frozen > 0) pNow2.frozen -= 1;
    if (eNow2.frozen > 0) eNow2.frozen -= 1;

    if (eNow2.hp <= 0) pNow2.kills = (pNow2.kills || 0) + 1;
    for (const ab of abilitiesFor(pNow2.id, 'onKill')) {
      if (eNow2.hp <= 0) await handleEffect(ab.effect(pNow2), { source: pNow2, target: eNow2, dealt: pDmg, round });
    }
    await processDeaths();
    emit('onRender');
    await sleep(420);
  }

  const result = finishClash(E.length === 0);
  emit('onRender');
  return result;
}

// ── post-clash: write survivors back to the persistent squad ──────────
// `enemyWiped` = true when the enemy roster was fully destroyed.
// A mutual kill (draw) counts as a victory: the player held the field.
export function finishClash(enemyWiped = false) {
  const survivors = state.battlePlayer.filter(u => u && u.hp > 0);

  // The squad is nominally 5 slots, but battles can produce more survivors
  // (summons, etc.). Keep them all — the victory screen lets the player
  // sell the overflow to trim back to 5.
  const nextSquad = new Array(Math.max(5, survivors.length)).fill(null);
  survivors.forEach((u, i) => {
    const nextAmmo = u.maxAmmo > 0 ? Math.min(u.maxAmmo, u.ammo + 1) : 0;
    nextSquad[i] = { ...u, shield: 0, bleed: 0, ammo: nextAmmo };
  });
  state.squad = nextSquad;

  // Defeat only if we lost everyone AND the enemy is still standing.
  // If both sides died (mutual kill / draw), the enemy is gone → victory.
  if (survivors.length === 0) {
    if (!enemyWiped) return 'defeat';
    // Mutual kill: grant reward + stipend so the march still advances.
    const p = state.currentPath;
    if (p?.reward) {
      state.gold += p.reward.gold ?? 0;
      if (p.reward.relic) state.relics.push(p.reward.relic);
    }
    state.gold += 5;
    emit('onLog', '☠ Mutual kill — the field is silent. The march goes on.', 'text-stone-400 font-bold');
    return { victory: true, passiveNote: '☠ Mutual kill: all fell, but so did the foe.', reward: p };
  }
  let passiveNote = '';
  const hero = state.hero;

  // Warchief passive: every survivor earns +1 XP
  if (hero?.passiveType === 'winXp') {
    state.squad.forEach(u => {
      if (u && u.level < 3) {
        u.xp += hero.passiveAmount;
        if (u.xp >= 2) {
          u.xp = 0; u.level += 1; u.atk += 1; u.maxHp += 1; u.hp = Math.min(u.maxHp, u.hp + 1);
        }
      }
    });
    passiveNote += `🏅 ${hero.name}: +${hero.passiveAmount} XP to all survivors.`;
  }
  if (hero?.passiveType === 'winHealLowest') {
    const injured = state.squad.filter(Boolean).sort((a, b) => a.hp - b.hp)[0];
    if (injured) {
      injured.hp = Math.min(injured.maxHp, injured.hp + hero.passiveAmount);
      passiveNote = `✝️ ${hero.name} healed ${injured.name} +${hero.passiveAmount} HP.`;
    }
  }
  if (state.bountyActive) {
    state.gold += 3; state.bountyActive = false;
    passiveNote += ' 🎯 Bounty claimed: +3 Gold.';
  }

  const p = state.currentPath;
  // New encounter rewards
  if (p.reward) {
    state.gold += p.reward.gold ?? 0;
    if (p.reward.healAll) {
      state.squad.forEach(u => { if (u) u.hp = Math.min(u.maxHp, u.hp + p.reward.healAll); });
    }
    if (p.reward.relic) state.relics.push(p.reward.relic);
    if (p.reward.item) {
      const item = p.reward.item;
      if (item.id === 'relicbox') {
        // Roll 3 distinct relic choices the player will pick from at camp.
        const owned = new Set(state.relics.map(r => r.id));
        const avail = allRelics().filter(r => !owned.has(r.id));
        const picks = [];
        const pool = [...avail];
        while (picks.length < 3 && pool.length) {
          const i = Math.floor(Math.random() * pool.length);
          picks.push(pool.splice(i, 1)[0]);
        }
        // If fewer than 3 unowned relics, allow repeats to fill.
        while (picks.length < 3 && avail.length) picks.push(avail[Math.floor(Math.random() * avail.length)]);
        // If literally zero unowned relics, fall back to the full list.
        while (picks.length < 3) picks.push(allRelics()[picks.length % allRelics().length]);
        state.pendingRelicChoices = picks.slice(0, 3);
        state.relicBoxPending = true;
      } else if (item.id === 'unitbox') {
        // grant a random shop-tier unit
        const pool = UNIT_DB && Object.values(UNIT_DB).filter(u => !u.isBoss && !u.isUndead && u.tier <= state.tier);
        if (pool.length) {
          const pick = pool[Math.floor(Math.random() * pool.length)];
          const empty = state.squad.findIndex(u => u === null);
          if (empty !== -1) state.squad[empty] = makeUnit(pick.id);
          else state.gold += 3;
        }
      }
    }
  }
  state.gold += 5; // wave stipend

  // One transparent reward line in the combat log.
  const p2 = state.currentPath;
  const rewardGold = p2.reward?.gold ?? 0;
  emit('onLog', `⚔️ Battle rewards: +${rewardGold}g (encounter) +5g (stipend)`, 'text-amber-300 font-bold');
  if (p2.reward?.healAll) emit('onLog', `💚 Entire warband healed +${p2.reward.healAll} HP.`, 'text-emerald-300');
  if (p2.reward?.relic) emit('onLog', `🏺 Relic acquired: ${p2.reward.relic.emoji} ${p2.reward.relic.name}`, 'text-purple-300');
  if (p2.reward?.item?.id === 'relicbox') emit('onLog', `🎁 Relic Box opened — choose 1 of 3 relics at camp.`, 'text-purple-300');
  if (p2.reward?.item?.id === 'unitbox') emit('onLog', `📦 Unit Box opened — a stranger joins your warband.`, 'text-sky-300');

  return { victory: true, passiveNote, reward: p };
}
