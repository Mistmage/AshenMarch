// All DOM rendering: hero select, camp, paths, arena, modals.
// Each function re-renders one section from `state` — no state mutation here.

import { state, hasRelic, makeUnit } from '../engine/state.js';
import { abilitiesFor, unitDescription } from '../data/abilities.js';
import { UNIT_DB } from '../data/units.js';
import { HERO_DB } from '../data/classes.js';
import { ITEM_DB } from '../data/items.js';
import { tagLabel } from '../data/tags.js';
import { unitCost, itemCost, sellGoldValue } from '../engine/shop.js';

// ── unit card ─────────────────────────────────────────────────────────
export function cardHTML(u, opts = {}) {
  const def = UNIT_DB[u.id];
  const desc = def ? unitDescription(u.id, u.level) : (u.tag || '');
  const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
  const hpColor = hpPct > 55 ? 'bg-emerald-500' : hpPct > 28 ? 'bg-amber-500' : 'bg-red-600';
  const cls = [
    'unit-card',
    u.isBoss ? 'is-boss' : u.isUndead ? 'is-undead' : `tier-${u.tier}`,
    opts.selected ? 'selected' : '',
    opts.targetable ? 'targetable' : '',
    opts.frozen ? 'frozen' : '',
    opts.compact ? 'p-2 w-[108px] sm:w-[116px]' : 'p-2.5'
  ].join(' ');
  const xpPips = u.level >= 3 ? '<span class="text-[9px] font-bold text-amber-300">MAX</span>'
    : `<div class="flex gap-0.5">${[0, 1].map(i => `<span class="w-1.5 h-1.5 rounded-full border border-stone-500 ${i < u.xp ? 'bg-amber-400' : 'bg-black/40'}"></span>`).join('')}</div>`;
  const chaliceBonus = hasRelic('chalice') && u.hp < u.maxHp ? 2 : 0;
  const atkDisplay = u.atk + chaliceBonus;
  const tagChips = (u.tags?.length && !opts.compact)
    ? `<div class="flex flex-wrap gap-0.5 justify-center mt-1">${u.tags.slice(0, 3).map(t => `<span class="text-[8px] uppercase tracking-wide px-1 py-px rounded bg-black/40 border border-amber-500/25 text-amber-200/70">${tagLabel(t)}</span>`).join('')}</div>`
    : '';

  return `
    <div class="${cls}" data-uid="${u.uid}" title="${u.name}: ${desc}">
      <div class="flex items-center justify-between gap-1 mb-0.5">
        <span class="text-[8.5px] font-bold uppercase px-1.5 py-0.5 rounded truncate max-w-[82%] ${u.isBoss ? 'bg-red-800 text-amber-200' : u.isUndead ? 'bg-emerald-900 text-emerald-300' : u.tag.startsWith('ALLY FRONT') ? 'bg-amber-950 border border-amber-500/40 text-amber-200' : 'bg-black/50 text-amber-200/90'}">
          ${u.isUndead ? 'UNDEAD' : u.tag}
        </span>
        <div class="flex items-center gap-1">
          <span class="text-[10px] font-bold text-stone-300">L${u.level}</span>
          ${!opts.compact ? xpPips : ''}
        </div>
      </div>
      <div class="text-center ${opts.compact ? 'text-3xl my-0.5' : 'text-4xl my-1'} leading-none">${u.emoji}</div>
      <div class="font-grim text-center font-bold ${opts.compact ? 'text-[10px]' : 'text-xs'} truncate">${u.name}</div>
      ${tagChips}
      ${!opts.compact ? `<div class="text-[10px] text-stone-300/80 text-center leading-tight mt-1 min-h-[28px] line-clamp-2">${desc}</div>` : ''}
      ${u.bleed > 0 ? `<div class="text-[9px] text-center text-red-400 font-bold mt-0.5">🩸 Bleed ${u.bleed}</div>` : ''}
      ${u.frozen > 0 ? `<div class="text-[9px] text-center text-sky-300 font-bold mt-0.5">❄ Frozen ${u.frozen}</div>` : ''}
      ${u.atkDebuff > 0 ? `<div class="text-[9px] text-center text-purple-400 font-bold mt-0.5">Hexed -${u.atkDebuff} ATK</div>` : ''}
      <div class="w-full h-1.5 bg-black/50 rounded-full overflow-hidden mt-1.5 border border-white/10">
        <div class="${hpColor} h-full transition-all duration-200" style="width:${hpPct}%"></div>
      </div>
      <div class="flex items-center justify-between mt-1.5">
        <span class="stat-orb bg-amber-600 text-white ${opts.compact ? 'w-6 h-6 text-[11px]' : 'w-7 h-7 text-xs'}">${atkDisplay}</span>
        ${u.maxAmmo > 0 ? `<span class="stat-orb bg-orange-700 text-white px-1.5 h-5 text-[10px]" title="Ammo">💣${u.ammo}/${u.maxAmmo}</span>` : ''}
        ${u.shield > 0 ? `<span class="stat-orb bg-sky-700 text-white px-1.5 h-5 text-[10px]">🛡${u.shield}</span>` : ''}
        <span class="stat-orb bg-red-800 text-white ${opts.compact ? 'px-1.5 h-6 text-[10px]' : 'px-2 h-7 text-xs'}">${u.hp}/${u.maxHp}</span>
      </div>
    </div>
  `;
}

// ── hero select ───────────────────────────────────────────────────────
// When more than `cap` classes exist, show only `cap` random ones
// (the "class pull"). Re-pick a new random set each time this runs.
export const HERO_PULL_CAP = 8;
export function pickHeroPull() {
  const heroes = [...HERO_DB];
  if (heroes.length <= HERO_PULL_CAP) return heroes;
  for (let i = heroes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [heroes[i], heroes[j]] = [heroes[j], heroes[i]];
  }
  return heroes.slice(0, HERO_PULL_CAP);
}

export function renderHeroSelect(heroPull, selectedHeroId, onPick) {
  const grid = document.getElementById('hero-grid');
  grid.innerHTML = '';
  const pull = Array.isArray(heroPull) ? heroPull : HERO_DB;
  if (HERO_DB.length > HERO_PULL_CAP) {
    const note = document.createElement('div');
    note.className = 'text-[11px] text-stone-400 w-full text-center';
    note.textContent = `Showing ${pull.length} of ${HERO_DB.length} Oathbearers.`;
    grid.appendChild(note);
  }
  pull.forEach(h => {
    const div = document.createElement('div');
    div.className = `hero-card p-4 flex flex-col justify-between gap-3 ${selectedHeroId === h.id ? 'selected-hero' : ''}`;
    div.innerHTML = `
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-4xl">${h.emoji}</span>
          <span class="text-[10px] font-grim uppercase tracking-wider px-2 py-0.5 rounded bg-black/50 border border-amber-500/30 text-amber-300">${h.title}</span>
        </div>
        <h3 class="font-grim text-lg font-bold text-amber-100">${h.name}</h3>
        <div class="mt-2 text-xs text-stone-300 leading-relaxed">
          <span class="text-amber-300 font-bold">Passive:</span> ${h.passive}
        </div>
        <div class="mt-2 text-xs text-emerald-300/90 leading-relaxed">
          <span class="font-bold">Camp Action:</span> ${h.campDesc}
        </div>
      </div>
    `;
    div.onclick = () => onPick(h.id);
    grid.appendChild(div);
  });
}

// ── camp ─────────────────────────────────────────────────────────────
export function renderCamp() {
  const hero = state.hero;
  document.getElementById('camp-hero-icon').textContent = hero.emoji;
  document.getElementById('camp-hero-name').textContent = hero.name;
  document.getElementById('camp-hero-desc').textContent = hero.campDesc;

  const chargeEl = document.getElementById('camp-hero-charge');
  chargeEl.textContent = state.campActionUsed ? 'Spent' : '1 Charge Ready';
  chargeEl.className = state.campActionUsed
    ? 'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-900 border border-stone-600 text-stone-400'
    : 'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/50 text-emerald-300';

  const heroBtn = document.getElementById('btn-hero-action');
  heroBtn.textContent = state.campActionTargeting ? 'Cancel Targeting' : hero.campLabel;
  heroBtn.disabled = state.campActionUsed;

  document.getElementById('bounty-pill').classList.toggle('hidden', !state.bountyActive);
  renderCampfire();

  // squad grid
  const sqGrid = document.getElementById('camp-squad-grid');
  sqGrid.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const u = state.squad[i];
    const wrap = document.createElement('div');
    if (!u) {
      wrap.innerHTML = `<div class="slot-empty h-full min-h-[188px] flex flex-col items-center justify-center text-stone-500 text-xs font-grim">
        <span class="text-xl mb-1">${i === 4 ? '🛡' : '＋'}</span>${i === 4 ? 'Frontline' : `Slot ${i + 1}`}
      </div>`;
      wrap.onclick = () => window.__onSquadClick(i);
    } else {
      const targetable = state.selectedItemIdx !== null || state.campActionTargeting;
      wrap.innerHTML = cardHTML(u, { selected: state.selectedSquadIdx === i, targetable });
      const el = wrap.firstElementChild;
      el.draggable = true;
      el.ondragstart = () => { state.dragIdx = i; };
      el.ondragover = (e) => e.preventDefault();
      el.ondrop = (e) => {
        e.preventDefault();
        if (state.dragIdx !== null && state.dragIdx !== i) window.__onSquadDrop(i);
        state.dragIdx = null;
      };
      el.onclick = () => window.__onSquadClick(i);
    }
    sqGrid.appendChild(wrap);
  }

  const sellBtn = document.getElementById('btn-sell-unit');
  if (state.selectedSquadIdx !== null && state.squad[state.selectedSquadIdx]) {
    document.getElementById('sell-gold-val').textContent = sellGoldValue(state.squad[state.selectedSquadIdx]);
    sellBtn.classList.remove('hidden');
  } else sellBtn.classList.add('hidden');

  // shop units
  const uGrid = document.getElementById('shop-units-grid');
  uGrid.innerHTML = '';
  state.shopUnits.forEach((slot, idx) => {
    const d = document.createElement('div');
    d.className = 'flex flex-col gap-1';
    const cost = unitCost();
    if (slot.sold) {
      d.innerHTML = `<div class="slot-empty min-h-[185px] flex items-center justify-center text-xs text-stone-600 font-grim">TAKEN</div>`;
    } else {
      d.innerHTML = `
        ${cardHTML(slot.unit, { frozen: slot.frozen })}
        <div class="flex gap-1">
          <button class="btn-grim btn-gold flex-1 py-1 text-[11px]" data-buy-unit="${idx}">Recruit (${cost}g)</button>
          <button class="btn-grim btn-iron px-2 py-1 text-[11px]" data-freeze-unit="${idx}">❄</button>
        </div>`;
    }
    uGrid.appendChild(d);
  });

  // shop items
  const iGrid = document.getElementById('shop-items-grid');
  iGrid.innerHTML = '';
  state.shopItems.forEach((slot, idx) => {
    const d = document.createElement('div');
    d.className = 'flex flex-col gap-1';
    const itemCost = itemCost(slot.item);
    if (slot.sold) {
      d.innerHTML = `<div class="slot-empty min-h-[185px] flex items-center justify-center text-xs text-stone-600 font-grim">USED</div>`;
    } else {
      d.innerHTML = `
        <div class="unit-card p-2.5 flex flex-col justify-between min-h-[154px] cursor-pointer ${slot.frozen ? 'frozen' : ''} ${state.selectedItemIdx === idx ? 'selected' : ''}" data-pick-item="${idx}">
          <span class="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-black/50 text-emerald-300 self-start">${slot.item.target === 'all' ? 'WARBAND' : '1 ALLY'}</span>
          <div class="text-4xl text-center">${slot.item.emoji}</div>
          <div class="font-grim text-xs font-bold text-center">${slot.item.name}</div>
          ${slot.item.tags?.length ? `<div class="flex flex-wrap gap-0.5 justify-center mt-0.5">${slot.item.tags.slice(0, 3).map(t => `<span class="text-[8px] uppercase tracking-wide px-1 py-px rounded bg-black/40 border border-emerald-500/25 text-emerald-200/70">${tagLabel(t)}</span>`).join('')}</div>` : ''}
          <div class="text-[10px] text-stone-300/80 text-center">${slot.item.desc}</div>
        </div>
        <div class="flex gap-1">
          <button class="btn-grim btn-necro flex-1 py-1 text-[11px]" data-pick-item="${idx}">${slot.item.target === 'all' ? 'Use' : 'Select'} (${itemCost}g)</button>
          <button class="btn-grim btn-iron px-2 py-1 text-[11px]" data-freeze-item="${idx}">❄</button>
        </div>`;
    }
    iGrid.appendChild(d);
  });

  document.getElementById('btn-reroll').disabled = state.gold < 1;
}

export function renderCampfire() {
  const box = document.getElementById('campfire-choices');
  const status = document.getElementById('campfire-status');
  const rColor = state.campfireRarity === 'Epic' ? 'text-purple-300 border-purple-500/60 bg-purple-950'
    : state.campfireRarity === 'Rare' ? 'text-sky-300 border-sky-500/60 bg-sky-950'
    : 'text-orange-300 border-orange-500/50 bg-orange-950';
  status.textContent = state.campfireUsed ? 'Resolved' : `${state.campfireRarity} • 1 Free Choice`;
  status.className = state.campfireUsed
    ? 'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-900 border border-stone-600 text-stone-400'
    : `text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${rColor}`;

  box.innerHTML = '';
  state.campfireChoices.forEach(c => {
    const btn = document.createElement('button');
    btn.disabled = state.campfireUsed;
    btn.className = `text-left rounded-xl p-3 border transition-all ${state.campfireUsed
      ? 'bg-black/30 border-white/5 opacity-45 cursor-not-allowed'
      : 'bg-black/45 border-amber-500/35 hover:border-amber-300 hover:bg-amber-950/30 cursor-pointer'}`;
    const desc = typeof c.desc === 'function' ? c.desc(state) : c.desc;
    btn.innerHTML = `
      <div class="flex items-center gap-2 mb-1">
        <span class="text-xl">${c.emoji}</span>
        <span class="font-grim text-xs sm:text-sm font-bold text-amber-200">${c.title}</span>
      </div>
      <div class="text-[11px] text-stone-300/85 leading-snug">${desc}</div>
    `;
    btn.onclick = () => window.__onCampfirePick(c.id);
    box.appendChild(btn);
  });
}

// ── paths ─────────────────────────────────────────────────────────────
export function renderPaths() {
  document.getElementById('path-title').textContent =
    state.wave === 5 ? '⚠️ Wave 5 Boss Encounter'
      : state.wave === 10 ? '🔥 Wave 10 Final Boss'
        : `Wave ${state.wave} — Choose Your Path`;
  const grid = document.getElementById('path-cards-grid');
  grid.className = state.paths.length === 1
    ? 'grid grid-cols-1 max-w-xl mx-auto gap-4'
    : 'grid grid-cols-1 md:grid-cols-3 gap-4';
  grid.innerHTML = '';
  state.paths.forEach((p, i) => {
    const el = document.createElement('div');
    el.className = `encounter-card p-4 flex flex-col justify-between gap-3 ${p.boss ? 'boss-enc' : ''}`;

    // Build the enemy preview from the new encounter shape: leader + army
    const enemyList = [p.leader, ...(p.army || [])].filter(Boolean);
    const enemyPreviews = enemyList.map(e => {
      const def = UNIT_DB[e.id];
      if (!def) return '';
      return `<div class="bg-black/45 border border-white/10 rounded-lg px-2 py-1 text-center min-w-[54px]">
        <div class="text-xl leading-none">${def.emoji}</div>
        <div class="text-[10px] font-bold mt-0.5">${e.atk}/${e.hp}</div>
      </div>`;
    }).join('');

    // Reward breakdown
    const rewardParts = [];
    if (p.reward?.gold) rewardParts.push(`💰 +${p.reward.gold}g`);
    if (p.reward?.healAll) rewardParts.push(`❤️ +${p.reward.healAll} HP All`);
    if (p.reward?.relic) rewardParts.push(`${p.reward.relic.emoji} ${p.reward.relic.name}`);
    if (p.reward?.item) rewardParts.push(`${p.reward.item.emoji} ${p.reward.item.name}`);

    el.innerHTML = `
      <div>
        <div class="flex justify-between items-center mb-1.5">
          <span class="text-xs font-bold text-red-400">${p.danger}</span>
          <span class="text-[10px] font-grim uppercase px-2 py-0.5 rounded bg-black/50 text-amber-200">${p.modifier}</span>
        </div>
        <h3 class="font-grim text-xl font-bold text-amber-100 mb-3">${p.enemy.name}</h3>
        <div class="flex flex-wrap gap-1.5 mb-2">${enemyPreviews}</div>
        ${p.enemy.flavor ? `<div class="text-[11px] text-stone-400 italic mb-2">${p.enemy.flavor}</div>` : ''}
      </div>
      <div>
        <div class="bg-black/45 border border-amber-500/35 rounded-lg p-2.5 mb-3">
          <div class="text-[10px] font-grim uppercase text-amber-300/80">Reward</div>
          <div class="text-xs font-semibold text-emerald-300 mt-0.5">${rewardParts.join(' · ') || 'None'}</div>
        </div>
        <button class="btn-grim ${p.boss ? 'btn-blood' : 'btn-gold'} w-full py-2 text-xs" data-march="${i}">March Into Battle</button>
      </div>`;
    el.onclick = () => window.__onMarch(i);
    grid.appendChild(el);
  });
}

// ── arena ─────────────────────────────────────────────────────────────
export function renderArena() {
  document.getElementById('battle-player-row').innerHTML =
    state.battlePlayer.map(u => cardHTML(u, { compact: true })).join('')
    || '<div class="text-xs text-red-400 font-grim">Wiped Out</div>';
  document.getElementById('battle-enemy-row').innerHTML =
    state.battleEnemy.map(u => cardHTML(u, { compact: true })).join('')
    || '<div class="text-xs text-emerald-400 font-grim">Defeated</div>';
}

// ── graveyard ─────────────────────────────────────────────────────────
export function renderGraveyard() {
  const list = document.getElementById('graveyard-list');
  if (!state.graveyard.length) {
    list.innerHTML = '<div class="col-span-full text-center text-sm text-stone-400 py-8 font-grim">The graveyard is empty. None have fallen yet.</div>';
    return;
  }
  list.innerHTML = state.graveyard.map(g => `
    <div class="bg-black/45 border border-white/10 rounded-xl p-3 flex items-center gap-3">
      <div class="w-11 h-11 rounded-lg bg-stone-950 border border-stone-700 flex items-center justify-center text-2xl shrink-0">${g.emoji}</div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center justify-between gap-2">
          <span class="font-grim text-sm font-bold text-amber-100 truncate">${g.name}</span>
          <span class="text-[10px] font-bold text-stone-400">Tier ${g.tier}</span>
        </div>
        <div class="text-[11px] text-stone-300/80">${g.tag}</div>
        <div class="flex flex-wrap items-center gap-2 mt-1 text-[10px]">
          <span class="text-red-300 font-semibold">Fell Wave ${g.wave}</span>
          <span class="text-amber-300 font-semibold">Kills: ${g.kills}</span>
          ${g.risen ? '<span class="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/50 text-emerald-300 font-bold">Risen Undead</span>' : ''}
        </div>
      </div>
    </div>`).join('');
}

// ── chrome (HUD + phase visibility) ───────────────────────────────────
export function updateChrome() {
  document.getElementById('top-hud').classList.toggle('hidden', state.phase === 'hero');
  document.getElementById('phase-hero').classList.toggle('hidden', state.phase !== 'hero');
  document.getElementById('phase-camp').classList.toggle('hidden', state.phase !== 'camp');
  document.getElementById('phase-path').classList.toggle('hidden', state.phase !== 'path');
  document.getElementById('phase-clash').classList.toggle('hidden', state.phase !== 'clash');

  if (state.hero) {
    document.getElementById('hud-hero-label').textContent = `${state.hero.emoji} ${state.hero.name}`;
  }
  document.getElementById('hud-wave').textContent = state.wave;
  document.getElementById('hud-tier').textContent = state.tier;
  document.getElementById('hud-gold').textContent = state.gold;
  document.getElementById('hud-grave-count').textContent = state.graveyard.length;

  ['camp', 'path', 'clash'].forEach(p => {
    const el = document.getElementById(`step-${p}`);
    el.className = state.phase === p
      ? 'px-2.5 py-0.5 rounded-full bg-amber-600/90 text-amber-50 font-bold shadow'
      : 'px-2.5 py-0.5 rounded-full text-stone-400';
  });

  const relicBar = document.getElementById('relic-bar');
  if (state.relics.length > 0 && state.phase !== 'hero') {
    relicBar.classList.remove('hidden');
    document.getElementById('relic-list').innerHTML = state.relics.map(r =>
      `<span class="bg-black/55 border border-amber-500/40 rounded px-2 py-0.5 text-amber-200" title="${r.desc}">${r.emoji} ${r.name}</span>`
    ).join('');
  } else {
    relicBar.classList.add('hidden');
  }
}

export function showToast(msg, tone = 'info') {
  const el = document.getElementById('toast-banner');
  el.textContent = msg;
  el.className = 'rounded-lg px-4 py-2 text-center font-semibold text-xs sm:text-sm border shadow-lg ';
  if (tone === 'info') el.className += 'bg-slate-900/90 border-sky-500/50 text-sky-200';
  if (tone === 'good') el.className += 'bg-emerald-950/90 border-emerald-500/60 text-emerald-200';
  if (tone === 'warn') el.className += 'bg-amber-950/90 border-amber-500/60 text-amber-200';
  if (tone === 'bad') el.className += 'bg-red-950/90 border-red-500/60 text-red-200';
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 2800);
}

export function showVictoryModal(info) {
  const isFinal = state.wave === 10 && !state.endless;
  document.getElementById('vic-title').textContent = isFinal ? '👑 Bearer of the Final Flame' : `Wave ${state.wave} Survived`;

  // Build a clear reward breakdown from the new encounter shape
  const reward = info.reward;
  const parts = [];
  if (reward?.reward) {
    const r = reward.reward;
    if (r.gold) parts.push(`💰 +${r.gold} Gold`);
    if (r.healAll) parts.push(`❤️ +${r.healAll} HP All`);
    if (r.relic) parts.push(`${r.relic.emoji} Relic: ${r.relic.name}`);
    if (r.item) parts.push(`${r.item.emoji} Item: ${r.item.name}`);
    const ra = document.getElementById('vic-relic-acquired');
    if (r.relic) {
      ra.classList.remove('hidden');
      ra.innerHTML = `
        <div class="bg-purple-950/60 border border-purple-400/40 rounded-lg p-3">
          <div class="text-[10px] uppercase tracking-widest text-purple-300/80 mb-1">Relic Acquired</div>
          <div class="text-2xl mb-0.5">${r.relic.emoji}</div>
          <div class="font-grim text-sm font-bold text-purple-200">${r.relic.name}</div>
          <div class="text-[11px] text-purple-100/70 mt-1">${r.relic.desc}</div>
          ${r.relic.sideEffect ? `<div class="text-[10px] text-amber-400/80 mt-1.5">⚠️ ${r.relic.sideEffect}</div>` : ''}
        </div>`;
    } else {
      ra.classList.add('hidden');
    }
  } else {
    document.getElementById('vic-relic-acquired').classList.add('hidden');
  }
  if (state.relicBoxPending && state.pendingRelicChoices?.length) {
    parts.push('🎁 Relic Box — choose 1 of 3 at camp');
  }
  parts.push(`+5g stipend`);
  document.getElementById('vic-reward').textContent = `Claimed: ${parts.join(' · ')}`;
  document.getElementById('vic-passive').textContent = info.passiveNote || '';

  // Survivors: show compact cards, and flag units beyond the 5-slot cap
  // as "sellable" so the player knows they can trim the warband.
  const survivors = state.squad.filter(Boolean);
  const overCap = survivors.length > 5;
  document.getElementById('vic-survivors').innerHTML =
    survivors.map((u, i) => {
      const sellable = overCap && i >= 5;
      return cardHTML(u, { compact: true, sellable });
    }).join('');

  // Show sell buttons for units beyond the 5-slot cap
  if (overCap) {
    const sellDiv = document.getElementById('vic-sell-extra');
    sellDiv.classList.remove('hidden');
    sellDiv.innerHTML = survivors.slice(5).map((u, i) => {
      const idx = i + 5;
      return `<button class="btn-grim btn-blood px-3 py-1 text-[11px]" data-vic-sell="${idx}">
        Sacrifice ${u.name} (${sellGoldValue(u)}g)
      </button>`;
    }).join(' ');
  }

  document.getElementById('btn-vic-endless').classList.toggle('hidden', !isFinal);
  const m = document.getElementById('modal-victory');
  m.classList.remove('hidden'); m.classList.add('flex');
}

export function showGameOver() {
  document.getElementById('go-wave').textContent = state.wave;
  document.getElementById('go-kills').textContent = state.stats.kills;
  document.getElementById('go-class').textContent = state.hero.name;
  document.getElementById('go-relics').textContent = state.relics.length;
  const m = document.getElementById('modal-gameover');
  m.classList.remove('hidden'); m.classList.add('flex');
}
