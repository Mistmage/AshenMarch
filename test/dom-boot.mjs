// Boots src/main.js in Node with a minimal DOM shim, to catch module-graph
// and top-level runtime errors without a browser. Run with: node test/dom-boot.mjs

// ── minimal DOM shim ──────────────────────────────────────────────────
class El {
  constructor(id) {
    this.id = id || '';
    this.children = [];
    this.style = new Proxy({}, { set: () => true, get: () => '' });
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    this.dataset = {};
    this._handlers = {};
    this.innerHTML = '';
    this.textContent = '';
    this.disabled = false;
    this.value = '';
    this.onclick = null;
    this.ondragstart = this.ondragover = this.ondrop = null;
    this.classListObj = this.classList;
    this.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
    this.addEventListener = (ev, fn) => { (this._handlers[ev] ||= []).push(fn); };
    this.remove = () => {};
    this.appendChild = (c) => this.children.push(c);
    // canvas shim
    this.width = 0; this.height = 0;
    this.getContext = () => ({
      clearRect() {}, beginPath() {}, arc() {}, fill() {},
      canvas: this
    });
  }
  setAttribute() {}
  get firstElementChild() { return this.children[0]; }
}

const elements = new Map();
function makeEl(id) {
  if (!elements.has(id)) elements.set(id, new El(id));
  return elements.get(id);
}

globalThis.document = {
  getElementById: (id) => makeEl(id),
  createElement: (tag) => new El(tag),
  addEventListener() {},
  body: new El('body'),
  querySelector: () => null,
  querySelectorAll: () => []
};
globalThis.window = {
  innerWidth: 1280, innerHeight: 800,
  addEventListener() {},
  AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; }
    createOscillator() { return { type:'', frequency:{ setValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){}, start(){}, stop(){} }; }
    createGain() { return { gain:{ setValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){} }; }
    get destination() { return {}; }
  },
  webkitAudioContext: undefined,
};
globalThis.requestAnimationFrame = () => 0;
globalThis.AudioContext = window.AudioContext;

// ── boot the real app entry ──────────────────────────────────────────
try {
  await import('../src/main.js');
  console.log('✓ src/main.js booted without throwing (hero-select screen rendered)');

  // now drive a real user flow: pick a hero, begin the march, venture forth,
  // and run a clash — all through the actual engine + state
  const { state } = await import('../src/engine/state.js');
  const { beginMarch } = await import('../src/engine/state.js');
  beginMarch('priest');
  state.battleSkip = true;
  const { rollShop } = await import('../src/engine/shop.js');
  rollShop(false);
  state.gold = 40;
  const { generatePaths, nextCamp } = await import('../src/engine/events.js');
  generatePaths();
  const { startClash } = await import('../src/engine/battle.js');
  const res = await startClash(state.paths[0]);
  console.log('✓ full clash driven through real state →', res === 'defeat' ? 'defeat' : 'victory');
  console.log('All DOM-shim boot checks passed.');
} catch (e) {
  console.log('✗ DOM-SHIM BOOT FAILED:', e.message);
  console.log(e.stack.split('\n').slice(0, 8).join('\n'));
  process.exitCode = 1;
}
