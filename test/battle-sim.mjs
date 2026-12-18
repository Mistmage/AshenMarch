// Headless battle simulation: drive a full clash through the data-driven
// engine without a DOM to confirm it runs to completion without throwing.
// Run with: node test/battle-sim.mjs

// Each hero gets a fresh state via beginMarch (which resets the singleton).
const mod = await import('../src/engine/state.js');
const { state, beginMarch } = mod;
const { rollShop, buyUnit } = await import('../src/engine/shop.js');
const { generatePaths } = await import('../src/engine/events.js');
const { startClash } = await import('../src/engine/battle.js');

let failures = 0;
for (const heroId of ['priest', 'necro', 'vanguard', 'stalker', 'gunner', 'broker']) {
  beginMarch(heroId);
  state.battleSkip = true;      // suppress all sleep() in the engine
  state.gold = 50;
  rollShop(false);
  for (let i = 0; i < 4; i++) buyUnit(i); // may be no-ops if squad fills
  state.wave = 1; state.tier = 1;
  generatePaths();
  try {
    const result = await startClash(state.paths[0]);
    const survivors = state.squad.filter(Boolean).length;
    console.log(`✓ ${heroId.padEnd(8)} → ${result === 'defeat' ? 'defeat' : `victory (${survivors} survivors)`}`);
  } catch (e) {
    failures++;
    console.log(`✗ ${heroId.padEnd(8)} → THREW: ${e.message}`);
    console.log(e.stack.split('\n').slice(0, 6).join('\n'));
  }
}
console.log(failures ? `\n${failures} hero(es) threw` : '\nAll 6 heroes simulated a full clash without errors.');
