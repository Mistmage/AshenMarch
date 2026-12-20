// Bootstrap: wires state + engine + UI together, and attaches all button
// handlers. This is the only place that knows the whole app shape.

import { state, makeUnit, beginMarch, hasRelic } from './engine/state.js';
import { startClash, finishClash, battleFX } from './engine/battle.js';
import { rollShop, toggleFreezeUnit, toggleFreezeItem, buyUnit, pickItem, applySelectedItemTo, sellUnit, swapOrMerge } from './engine/shop.js';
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
    nextCamp();
    updateChrome(); renderCamp();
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
      const res = pickItem(idx);
      if (res.ok && res.targeting) showToast(`Select an ally to apply the item.`, 'info');
      if (res.ok && !res.targeting) { AudioFX.heal(); showToast('🧪 Blood Vial healed entire warband +2 HP.', 'good'); }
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
  });
}

function closeVictoryModal() {
  const m = document.getElementById('modal-victory');
  m.classList.add('hidden'); m.classList.remove('flex');
}

wireEvents();
renderHero();
updateChrome();
