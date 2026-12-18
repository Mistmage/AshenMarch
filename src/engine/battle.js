// Data-driven battle engine.
//
// No per-unit `if (id === ...)` chains. Every effect is looked up from
// ABILITIES / RELIC_DB by source+trigger and resolved by a generic handler
// (handleEffect). Adding a unit = add records in data/, never touch this file.

import { state, hasRelic, makeUnit } from './state.js';
import { abilitiesFor } from '../data/abilities.js';

const sleep = (ms) => new Promise(r => setTimeout(r, state.battleSkip ? 8 : ms / state.battleSpeed));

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
    case 'gainShield': if (source) { source.shield += effect.amount; } break;
    case 'gainAtk': if (source) { source.atk += effect.amount; } break;
    case 'applyBleed': if (target) { target.bleed += effect.amount; } break;
    case 'leech': {
      if (source && target && target.hp >= 0 && source.hp > 0) {
        source.hp = Math.min(source.maxHp, source.hp + Math.ceil((effect.amount ?? target.hp) * effect.fraction));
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
      const i = idxOf(P, source.uid);
      if (P.length > 1) [P[0], P[i]] = [P[i], P[0]];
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
        source.atk += Math.max(1, Math.floor(target.atk * effect.fraction));
        source.shield += effect.shield;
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

// ── main clash loop ────────────────────────────────────────────────────
export async function startClash(path) {
  state.currentPath = path;
  state.phase = 'clash';
  state.battleSkip = false;
  state.ghoulLanternUsed = false;
  state.log = [];
  state.nextEnemyAtkBonus = 0;

  state.battlePlayer = state.squad.filter(Boolean).map(u => ({ ...u, bleed: 0 }));
  state.battleEnemy = path.enemies.map(e => makeUnit(e.id, { atk: e.atk, hp: e.hp, level: e.level ?? 1 }));

  emit('onClashBegin', path);
  emit('onRender');
  await sleep(360);
  await runStartAbilities();
  emit('onRender');

  let round = 0;
  const P = state.battlePlayer, E = state.battleEnemy;
  while (P.length > 0 && E.length > 0 && round < 100) {
    round++;

    // drummer: every 3rd round re-triggers ammo units' start effects
    if (round % 3 === 0 && P.some(u => u && u.id === 'drummer')) {
      for (const u of [...P]) {
        if (!u) continue;
        for (const ab of abilitiesFor(u.id, 'onTurnMultiple')) {
          if (round % ab.multiple === 0) {
            emit('onLog', `🥁 Powder Drummer beats the war drum (Turn ${round})!`, 'text-amber-300 font-bold');
            await handleEffect(ab.effect(u), { source: u, round });
          }
        }
      }
      await processDeaths();
      emit('onRender');
      if (!P.length || !E.length) break;
    }

    // onClash abilities (crossbowman volley, bellringer toll, bonelantern spark,
    // pikeman reach, plague bleed, halberd cleave, bloodknight leech, boss cleave)
    for (const u of [...P]) {
      if (!u || !E.length) break;
      for (const ab of abilitiesFor(u.id, 'onClash')) {
        await handleEffect(ab.effect(u), { source: u, target: E[0], round });
        if (!E.length) break;
      }
    }
    for (const e of [...E]) {
      if (!e || !P.length) break;
      for (const ab of abilitiesFor(e.id, 'onClash')) {
        await handleEffect(ab.effect(e), { source: e, target: P[P.length - 1], round });
        if (!P.length) break;
      }
    }
    await processDeaths();
    emit('onRender');
    if (!P.length || !E.length) break;

    // frontline exchange
    const pNow = frontOf(P), eNow = E[0];
    if (pNow.bleed > 0) { await dealDmg(pNow, pNow.bleed, null, true); }
    if (eNow.bleed > 0) { await dealDmg(eNow, eNow.bleed, null, false); }
    await processDeaths();
    emit('onRender');
    if (!P.length || !E.length) break;

    const pNow2 = frontOf(P), eNow2 = E[0];
    if (!state.battleSkip) {
      emit('onLunge', pNow2, eNow2);
      await sleep(190);
    }

    const chalice = state.relics.find(r => r.id === 'chalice');
    const pDmg = pNow2.atk + (chalice && pNow2.hp < pNow2.maxHp ? chalice.effect.amount : 0);
    const eDmg = eNow2.atk;

    await Promise.all([dealDmg(eNow2, pDmg, pNow2, false), dealDmg(pNow2, eDmg, eNow2, true)]);

    if (eNow2.hp <= 0) pNow2.kills = (pNow2.kills || 0) + 1;
    for (const ab of abilitiesFor(pNow2.id, 'onKill')) {
      if (eNow2.hp <= 0) await handleEffect(ab.effect(pNow2), { source: pNow2, target: eNow2, dealt: pDmg, round });
    }
    await processDeaths();
    emit('onRender');
    await sleep(300);
  }

  const result = finishClash();
  emit('onRender');
  return result;
}

// ── post-clash: write survivors back to the persistent squad ──────────
export function finishClash() {
  const survivors = state.battlePlayer.filter(u => u && u.hp > 0);
  const nextSquad = [null, null, null, null, null];
  survivors.forEach((u, i) => {
    const nextAmmo = u.maxAmmo > 0 ? Math.min(u.maxAmmo, u.ammo + 1) : 0;
    nextSquad[5 - survivors.length + i] = { ...u, shield: 0, bleed: 0, ammo: nextAmmo };
  });
  state.squad = nextSquad;

  if (survivors.length === 0) return 'defeat';

  state.stats.wavesCleared++;
  let passiveNote = '';
  const hero = state.hero;
  if (hero?.passiveType === 'winHealLowest') {
    const injured = state.squad.filter(Boolean).sort((a, b) => a.hp - b.hp)[0];
    if (injured) {
      injured.hp = Math.min(injured.maxHp, injured.hp + hero.passiveAmount);
      passiveNote = `✝️ ${hero.name} healed ${injured.name} +${hero.passiveAmount} HP.`;
    }
  }
  if (hero?.passiveType === 'buyDiscount') {
    state.gold += 2;
    passiveNote += ` ⚖️ ${hero.name} dividend: +2 Gold.`;
  }
  if (state.bountyActive) {
    state.gold += 3; state.bountyActive = false;
    passiveNote += ' 🎯 Bounty claimed: +3 Gold.';
  }

  const p = state.currentPath;
  if (p.rewardType === 'relic' && p.relic) state.relics.push(p.relic);
  else if (p.rewardType === 'boss') {
    state.gold += 10;
    if (p.relic) state.relics.push(p.relic);
  } else if (p.rewardType === 'shrine') {
    state.squad.forEach(u => { if (u) u.hp = Math.min(u.maxHp, u.hp + 5); });
    const empty = state.squad.findIndex(u => u === null);
    if (empty !== -1 && state.fallenNames.length > 0) {
      state.squad[empty] = makeUnit('wretch');
      state.fallenNames.pop();
    }
  } else if (p.rewardType === 'bargain') {
    state.gold += 8;
    state.nextEnemyAtkBonus = 1;
  } else {
    state.gold += 6;
    const alive = state.squad.filter(Boolean);
    if (alive.length) {
      const pick = alive[Math.floor(Math.random() * alive.length)];
      pick.atk += 3; pick.maxHp += 3; pick.hp += 3;
    }
  }
  state.gold += 5; // wave stipend

  return { victory: true, passiveNote, reward: p };
}
