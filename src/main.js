// Bootstrap: wires state + engine + UI together, and attaches all button
// handlers. This is the only place that knows the whole app shape.

import { state, makeUnit, beginMarch, hasRelic } from './engine/state.js';
import { startClash, finishClash, battleFX } from './engine/battle.js';
import { rollShop, toggleFreezeUnit, toggleFreezeItem, buyUnit, pickItem, applySelectedItemTo, sellUnit, swapOrMerge, itemCost } from './engine/shop.js';
import { generatePaths, useCampfire, useHeroCampAction, resolveTargetingCampAction, nextCamp, refreshCampfire } from './engine/events.js';
import {
  renderHeroSelect, renderCamp, renderPaths, renderArena, renderGraveyard,
  updateChrome, showToast, showVictoryModal, showGameOver, pickHeroPull
} from './ui/render.js';
import { initAshCanvas, wireBattleFX, triggerAnim, drawLineFX, setArenaRenderer } from './ui/fx.js';
import AudioFX from './ui/audio.js';
import { RELIC_DB } from './data/relics.js';

initAshCanvas();
wireBattleFX();
setArenaRenderer(() => renderArena());

// ── hero select (class pull: 8 random when >8 classes exist) ──────────
let pickedHeroId = null;
let heroPull = pickHeroPull();

function renderHero() {
  renderHeroSelect(heroPull, pickedHeroId, (id) => {
    pickedHeroId = id;
    document.getElementById('btn-begin-march').disabled = false;
    AudioFX.click();
    renderHero();
  });
}

// ── squad click / drop / targeting ───────────────────────────────────
window.__onSquadClick = (idx) => {
  const u = state.squad[idx];
  if (state.campActionTargeting && u) {
    const msg = resolveTargetingCampAction(idx);
    if (msg) showToast(msg, 'good');
    updateChrome(); renderCamp();
    return;
  }
  if (state.selectedItemIdx !== null && u) {
    const item = applySelectedItemTo(idx);
    if (item) {
      if (item.id === 'ammopouch') {
        const wasAmmo = u.maxAmmo > 0;
        showToast(wasAmmo ? `🎒 ${u.name} gains +1 Max Ammo & reloads!` : `${u.name} uses no Ammo—gained +1 ATK instead.`, wasAmmo ? 'good' : 'info');
      }
      AudioFX.click();
    }
    updateChrome(); renderCamp();
    return;
  }
  if (state.selectedSquadIdx === null) {
    if (u) { state.selectedSquadIdx = idx; AudioFX.click(); renderCamp(); }
  } else if (state.selectedSquadIdx === idx) {
    state.selectedSquadIdx = null; renderCamp();
  } else {
    const msg = swapOrMerge(state.selectedSquadIdx, idx);
    if (msg) showToast(msg, 'good');
    AudioFX.click();
    renderCamp();
  }
};

window.__onSquadDrop = (idx) => {
  const msg = swapOrMerge(state.dragIdx, idx);
  if (msg) showToast(msg, 'good');
  AudioFX.click();
  renderCamp();
};

window.__onCampfirePick = (id) => {
  const msg = useCampfire(id);
  if (msg) {
    showToast(msg, 'good');
    AudioFX.heal();
  }
  updateChrome(); renderCamp();
};

window.__onMarch = (i) => {
  const path = state.paths[i];
  AudioFX.horn();
  const enemyName = path.enemy?.name ?? path.name ?? 'Unknown';
  document.getElementById('battle-title').textContent = `Wave ${state.wave}: ${enemyName}`;
  const rewardParts = [];
  if (path.reward?.gold) rewardParts.push(`+${path.reward.gold}g`);
  if (path.reward?.healAll) rewardParts.push(`+${path.reward.healAll} HP All`);
  if (path.reward?.relic) rewardParts.push(path.reward.relic.name);
  if (path.reward?.item) rewardParts.push(path.reward.item.name);
  document.getElementById('battle-reward-badge').textContent = rewardParts.join(' · ') || path.rewardLabel || '';
  state.phase = 'clash';
  updateChrome();
  renderArena();
  startClash(path).then((result) => {
    if (!result || result === 'defeat') {
      showGameOver();
      AudioFX.bell();
    } else {
      showVictoryModal({ reward: result.reward, passiveNote: result.passiveNote });
      AudioFX.heal();
    }
  });
};

// ── top-level button handlers ────────────────────────────────────────
function wireEvents() {
  document.getElementById('btn-begin-march').onclick = () => {
    beginMarch(pickedHeroId);
    refreshCampfire();
    rollShop(false);
    updateChrome();
    renderCamp();
    AudioFX.horn();
  };

  document.getElementById('btn-hero-action').onclick = () => {
    const msg = useHeroCampAction();
    if (msg) showToast(msg, state.campActionTargeting ? 'info' : 'good');
    AudioFX.click();
    updateChrome(); renderCamp();
  };

  document.getElementById('btn-reroll').onclick = () => {
    if (state.gold < 1) return;
    state.gold -= 1;
    rollShop(true);
    AudioFX.click();
    updateChrome(); renderCamp();
  };

  document.getElementById('btn-sell-unit').onclick = () => {
    if (state.selectedSquadIdx === null) return;
    const gold = sellUnit(state.selectedSquadIdx);
    showToast(`Sacrificed for ${gold} Gold.`, 'good');
    AudioFX.coin();
    updateChrome(); renderCamp();
  };

  document.getElementById('btn-venture-forth').onclick = () => {
    if (!state.squad.filter(Boolean).length) {
      showToast('You cannot march with zero units.', 'warn');
      return;
    }
    state.phase = 'path';
    generatePaths();
    updateChrome(); renderPaths();
    AudioFX.click();
  };

  document.getElementById('btn-back-camp').onclick = () => {
    state.phase = 'camp';
    updateChrome(); renderCamp();
  };

  document.getElementById('btn-spd-05').onclick = () => { state.battleSpeed = 0.5; };
  document.getElementById('btn-spd-1').onclick = () => { state.battleSpeed = 1; };
  document.getElementById('btn-spd-2').onclick = () => { state.battleSpeed = 2; };
  document.getElementById('btn-spd-3').onclick = () => { state.battleSpeed = 3; };
  document.getElementById('btn-spd-skip').onclick = () => { state.battleSkip = true; };
  document.getElementById('btn-toggle-log').onclick = () => {
    document.getElementById('combat-log-wrap').classList.toggle('hidden');
  };

  document.getElementById('btn-open-graveyard').onclick = () => {
    renderGraveyard();
    const m = document.getElementById('modal-graveyard');
    m.classList.remove('hidden'); m.classList.add('flex');
  };
  document.getElementById('btn-close-graveyard').onclick = () => {
    const m = document.getElementById('modal-graveyard');
    m.classList.add('hidden'); m.classList.remove('flex');
  };

  document.getElementById('btn-vic-continue').onclick = () => {
    AudioFX.click();
    closeVictoryModal();
    if (state.relicBoxPending && state.pendingRelicChoices?.length) {
      // Show the relic box choice modal before entering camp.
      openRelicBoxModal();
    } else {
      nextCamp();
      updateChrome(); renderCamp();
    }
  };
  document.getElementById('btn-vic-endless').onclick = () => {
    state.endless = true;
    AudioFX.horn();
    closeVictoryModal();
    nextCamp();
    updateChrome(); renderCamp();
  };

  document.getElementById('btn-restart').onclick = () => {
    const m = document.getElementById('modal-gameover');
    m.classList.add('hidden'); m.classList.remove('flex');
    pickedHeroId = null;
    document.getElementById('btn-begin-march').disabled = true;
    state.phase = 'hero';
    state.hero = null;
    state.endless = false;
    renderHero();
    updateChrome();
  };

  document.getElementById('btn-mute').onclick = () => {
    document.getElementById('btn-mute').textContent = AudioFX.toggleMute() ? '🔇' : '🔊';
  };

  // delegated click handlers for dynamically-rendered shop / path buttons
  document.addEventListener('click', (e) => {
    const buyBtn = e.target.closest('[data-buy-unit]');
    if (buyBtn) {
      const idx = Number(buyBtn.dataset.buyUnit);
      const slot = state.shopUnits[idx];
      const cost = unitCost();
      if (!slot || slot.sold) return;
      if (state.gold < cost) {
        showToast(`Not enough gold for ${slot.unit.name} (${cost}g).`, 'warn');
        AudioFX.click();
        return;
      }
      const res = buyUnit(idx);
      if (res.ok) {
        AudioFX.coin();
        const unit = state.squad.filter(Boolean).at(-1);
        if (unit?.id === 'taxcollector') showToast(`💰 Tax Collector refunded +${unit.level}g!`, 'good');
        updateChrome(); renderCamp();
      } else if (res.reason === 'squad-full') {
        showToast('Warband full! Sacrifice or merge a unit first.', 'warn');
      }
      return;
    }
    const pickBtn = e.target.closest('[data-pick-item]');
    if (pickBtn) {
      const idx = Number(pickBtn.dataset.pickItem);
      const slot = state.shopItems[idx];
      if (!slot || slot.sold) return;
      const cost = itemCost(slot.item);
      if (state.gold < cost) {
        showToast(`Not enough gold for ${slot.item.name} (${cost}g).`, 'warn');
        AudioFX.click();
        return;
      }
      const res = pickItem(idx);
      if (res.ok && res.targeting) {
        showToast(`🔮 ${slot.item.name} — click an ally to apply.`, 'info');
      } else if (res.ok) {
        AudioFX.heal();
        showToast(`${slot.item.emoji} ${slot.item.name} used!`, 'good');
      }
      updateChrome(); renderCamp();
      return;
    }
    const fu = e.target.closest('[data-freeze-unit]');
    if (fu) { toggleFreezeUnit(Number(fu.dataset.freezeUnit)); AudioFX.click(); renderCamp(); return; }
    const fi = e.target.closest('[data-freeze-item]');
    if (fi) { toggleFreezeItem(Number(fi.dataset.freezeItem)); AudioFX.click(); renderCamp(); return; }
    // Victory modal: sell units beyond the 5-slot cap
    const vicSell = e.target.closest('[data-vic-sell]');
    if (vicSell) {
      const idx = Number(vicSell.dataset.vicSell);
      const u = state.squad[idx];
      if (u) {
        const gold = sellUnit(idx);
        showToast(`Sacrificed ${u.name} for ${gold} Gold.`, 'good');
        AudioFX.coin();
        // Re-render the victory modal survivors
        showVictoryModal({ reward: state.currentPath, passiveNote: '' });
      }
      return;
    }
    const march = e.target.closest('[data-march]');
    if (march) { window.__onMarch(Number(march.dataset.march)); return; }
    // Relic box: pick one of the 3 relics
    const pick = e.target.closest('[data-relicbox-pick]');
    if (pick) {
      const idx = Number(pick.dataset.relicboxPick);
      const relic = state.pendingRelicChoices[idx];
      if (relic && !state.relics.some(r => r.id === relic.id)) {
        state.relics.push(relic);
        showToast(`🏺 ${relic.emoji} ${relic.name} acquired.`, 'good');
        AudioFX.coin();
      }
      state.pendingRelicChoices = [];
      state.relicBoxPending = false;
      closeRelicBoxModal();
      nextCamp();
      updateChrome(); renderCamp();
      return;
    }
  });

  // Relic box: skip
  document.getElementById('btn-relicbox-skip').onclick = () => {
    state.pendingRelicChoices = [];
    state.relicBoxPending = false;
    closeRelicBoxModal();
    nextCamp();
    updateChrome(); renderCamp();
  };

  // Relic inventory
  document.getElementById('btn-relics').onclick = () => {
    openRelicInventory();
    AudioFX.click();
  };
  document.getElementById('btn-relics-close').onclick = () => {
    const m = document.getElementById('modal-relics');
    m.classList.add('hidden'); m.classList.remove('flex');
    AudioFX.click();
  };
}

function closeVictoryModal() {
  const m = document.getElementById('modal-victory');
  m.classList.add('hidden'); m.classList.remove('flex');
}

function openRelicBoxModal() {
  const choices = state.pendingRelicChoices || [];
  const container = document.getElementById('relicbox-choices');
  container.innerHTML = choices.map((r, i) => `
    <button class="relicbox-card bg-black/40 border border-purple-500/30 rounded-lg p-3 text-left hover:border-purple-400/70 transition-colors" data-relicbox-pick="${i}">
      <div class="text-3xl mb-1 text-center">${r.emoji}</div>
      <div class="font-grim text-sm font-bold text-purple-200 text-center mb-1">${r.name}</div>
      <div class="text-[11px] text-stone-300/80 leading-snug">${r.desc}</div>
      ${r.tags?.length ? `<div class="text-[9px] text-stone-500 mt-1">${r.tags.join(' · ')}</div>` : ''}
      ${r.sideEffect ? `<div class="text-[10px] text-amber-400/80 mt-1.5">⚠️ ${r.sideEffect}</div>` : ''}
    </button>`).join('');
  const m = document.getElementById('modal-relicbox');
  m.classList.remove('hidden'); m.classList.add('flex');
}

function closeRelicBoxModal() {
  const m = document.getElementById('modal-relicbox');
  m.classList.add('hidden'); m.classList.remove('flex');
}

function openRelicInventory() {
  const list = document.getElementById('relics-list');
  if (!state.relics.length) {
    list.innerHTML = '<p class="text-stone-500 text-xs text-center py-3">No relics held. The box is empty.</p>';
  } else {
    list.innerHTML = state.relics.map(r => `
      <div class="bg-black/40 border border-emerald-500/25 rounded-lg p-3">
        <div class="flex items-start gap-3">
          <div class="text-2xl">${r.emoji}</div>
          <div class="min-w-0">
            <div class="font-grim text-sm font-bold text-emerald-200">${r.name}
              ${r.tags?.length ? `<span class="text-[9px] text-stone-500 font-normal ml-1">${r.tags.join(' · ')}</span>` : ''}
            </div>
            <div class="text-[11px] text-stone-300/80 leading-snug mt-0.5">${r.desc}</div>
            ${r.sideEffect ? `<div class="text-[10px] text-amber-400/80 mt-1">⚠️ ${r.sideEffect}</div>` : ''}
          </div>
        </div>
      </div>`).join('');
  }
  const m = document.getElementById('modal-relics');
  m.classList.remove('hidden'); m.classList.add('flex');
}

wireEvents();
renderHero();
updateChrome();
