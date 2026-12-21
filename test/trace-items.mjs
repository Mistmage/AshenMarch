// Trace the item shop rendering to find why items aren't showing.
class El {
  constructor(id) {
    this.id = id || '';
    this.children = [];
    this.style = { setProperty() {}, };
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    this.dataset = {};
    this.innerHTML = '';
    this.textContent = '';
    this.disabled = false;
    this.value = '';
    this.onclick = null;
    this._handlers = {};
    this.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
    this.addEventListener = (e, f) => { (this._handlers[e] ||= []).push(f); };
    this.remove = () => {};
    this.appendChild = (c) => this.children.push(c);
    this.width = 0; this.height = 0;
    this.getContext = () => ({ clearRect() {}, beginPath() {}, arc() {}, fill() {}, canvas: this });
    this.setAttribute = () => {};
    this.firstElementChild = this.children[0];
  }
}
const els = new Map();
function makeEl(id) { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); }
globalThis.document = {
  getElementById: (id) => makeEl(id),
  createElement: (tag) => new El(tag),
  addEventListener() {}, body: new El('body'),
  querySelector: () => null, querySelectorAll: () => []
};
globalThis.window = {
  innerWidth: 1280, innerHeight: 800, addEventListener() {},
  AudioContext: class {
    constructor() { this.state = 'running'; this.currentTime = 0; }
    createOscillator() { return { type: '', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    get destination() { return {}; }
  }
};
globalThis.requestAnimationFrame = () => 0;
globalThis.AudioContext = globalThis.window.AudioContext;

const { state, beginMarch } = await import('../src/engine/state.js');
const { rollShop } = await import('../src/engine/shop.js');
const { renderCamp } = await import('../src/ui/render.js');

beginMarch('priest');
state.gold = 50;
rollShop(false);
console.log('--- state.shopItems:', state.shopItems.map(s => `${s.item?.name}${s.sold ? ' (SOLD)' : ''}`).join(', '));
console.log('--- state.shopItems.length:', state.shopItems.length);

renderCamp();

const itemsGrid = els.get('shop-units-grid');
const unitsGrid = els.get('shop-items-grid');
console.log('--- shop-units-grid children:', itemsGrid.children.length);
console.log('--- shop-items-grid children:', unitsGrid.children.length);

// Print the innerHTML of the items grid to see what actually got rendered
unitsGrid.children.forEach((c, i) => {
  const html = c.innerHTML ? c.innerHTML.substring(0, 300).replace(/\n/g, ' ') : '(empty)';
  console.log(`  items child ${i}: ${html}`);
});
