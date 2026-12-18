// Visual effects: ash canvas, floating damage text, particle bursts, beams,
// screen shake. All DOM-side; the battle engine just emits events and these
// subscribe to `battleFX`.

import { onBattleFX } from '../engine/battle.js';
import { state } from '../engine/state.js';

export function initAshCanvas() {
  const canvas = document.getElementById('ash-canvas');
  const ctx = canvas.getContext('2d');
  let w, h;
  const particles = [];
  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  for (let i = 0; i < 42; i++) {
    particles.push({
      x: Math.random() * w, y: Math.random() * h,
      r: 1 + Math.random() * 2.2,
      vx: -0.25 + Math.random() * 0.5,
      vy: -0.35 - Math.random() * 0.65,
      ember: Math.random() < 0.35,
      alpha: 0.15 + Math.random() * 0.45
    });
  }
  function tick() {
    ctx.clearRect(0, 0, w, h);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.ember ? `rgba(224,109,36,${p.alpha})` : `rgba(200,190,185,${p.alpha * 0.5})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  tick();
}

export function floatText(el, text, color = '#f0c260', size = '1.15rem') {
  if (!el || state.battleSkip) return;
  const r = el.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'floating-text';
  d.textContent = text;
  d.style.left = `${r.left + r.width / 2}px`;
  d.style.top = `${r.top + r.height * 0.2}px`;
  d.style.color = color;
  d.style.fontSize = size;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 980);
}

export function burst(el, color = '#e03c4b', count = 9) {
  if (!el || state.battleSkip) return;
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const dist = 24 + Math.random() * 44;
    p.style.left = `${cx}px`; p.style.top = `${cy}px`;
    p.style.background = color;
    p.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 560);
  }
}

export function drawLineFX(fromEl, toEl, type = 'beam', color = '#f0c260') {
  if (!fromEl || !toEl || state.battleSkip) return;
  const r1 = fromEl.getBoundingClientRect(), r2 = toEl.getBoundingClientRect();
  const x1 = r1.left + r1.width / 2, y1 = r1.top + r1.height / 2;
  const x2 = r2.left + r2.width / 2, y2 = r2.top + r2.height / 2;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ang = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);
  const div = document.createElement('div');
  div.className = type === 'trail' ? 'fx-trail' : 'fx-beam';
  div.style.left = `${x1}px`;
  div.style.top = `${y1}px`;
  div.style.width = `${len}px`;
  div.style.transform = `rotate(${ang}deg)`;
  if (type === 'trail') div.style.borderTopColor = color;
  else div.style.background = `linear-gradient(90deg, ${color}, #fff6dc, ${color})`;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 520);
}

export function triggerAnim(el, cls, ms = 480) {
  if (!el || state.battleSkip) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

const getEl = (uid) => document.querySelector(`[data-uid="${uid}"]`);

// UI registers a render callback; the engine's 'onRender' event calls it.
// This avoids a hard fx.js → render.js import cycle.
let renderCallback = null;
export function setArenaRenderer(fn) { renderCallback = fn; }

/** Hook up all battle-FX subscriptions to the real DOM + AudioFX. */
export function wireBattleFX() {
  // Re-render the arena after every engine step so HP bars, deaths, summons
  // and position changes are visible as the fight plays out.
  onBattleFX('onRender', () => {
    if (renderCallback) renderCallback();
  });

  onBattleFX('onFloat', (u, text, color, size) => {
    const el = getEl(u.uid);
    if (el) floatText(el, text, color, size);
  });
  onBattleFX('onBurst', (u, color, count) => {
    const el = getEl(u.uid);
    if (el) burst(el, color, count);
  });
  onBattleFX('onShake', () => {
    if (state.battleSkip) return;
    const sh = document.getElementById('battle-shell');
    sh.classList.add('anim-shake');
    setTimeout(() => sh.classList.remove('anim-shake'), 280);
  });
  onBattleFX('onHitAnim', (u) => {
    const el = getEl(u.uid);
    if (el && !state.battleSkip) {
      el.classList.add('anim-hit');
      setTimeout(() => el.classList.remove('anim-hit'), 320);
    }
  });
  onBattleFX('onLunge', (p, e) => {
    if (state.battleSkip) return;
    const pe = getEl(p.uid), ee = getEl(e.uid);
    if (pe) {
      pe.classList.add('anim-lunge-right');
      setTimeout(() => pe.classList.remove('anim-lunge-right'), 340);
    }
    if (ee) {
      ee.classList.add('anim-lunge-left');
      setTimeout(() => ee.classList.remove('anim-lunge-left'), 340);
    }
  });
  onBattleFX('onFaintAnim', (u) => {
    const el = getEl(u.uid);
    if (el && !state.battleSkip) {
      el.classList.add('anim-faint');
    }
  });
  onBattleFX('onLog', (msg, cls = 'text-stone-300') => {
    state.log.unshift({ msg, cls });
    if (state.log.length > 70) state.log.pop();
    const box = document.getElementById('combat-log');
    if (box) box.innerHTML = state.log.map(l => `<div class="${l.cls}">• ${l.msg}</div>`).join('');
  });
  onBattleFX('onClashBegin', () => {
    document.getElementById('combat-log').innerHTML = '';
    state.log = [];
  });
}
