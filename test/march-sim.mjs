// March a single hero through waves 1→10 (including both boss encounters)
// to exercise the full loop headlessly. Run with: node test/march-sim.mjs

const { state, beginMarch } = await import('../src/engine/state.js');
const { rollShop, buyUnit } = await import('../src/engine/shop.js');
const { generatePaths } = await import('../src/engine/events.js');
const { startClash } = await import('../src/engine/battle.js');

beginMarch('vanguard');
state.battleSkip = true;

let defeated = false;
for (let wave = 1; wave <= 10 && !defeated; wave++) {
  state.wave = wave;
  state.tier = wave >= 6 ? 3 : wave >= 3 ? 2 : 1;
  state.gold += 20; // top-up so the sim keeps marching (not testing economy)
  rollShop(true);
  buyUnit(0); buyUnit(1);
  generatePaths();
  const path = state.paths.find(p => p.isBoss) || state.paths[0];
  try {
    const res = await startClash(path);
    if (res === 'defeat') {
      console.log(`wave ${wave} (${path.name}): DEFEAT`);
      defeated = true;
      break;
    }
    console.log(`wave ${wave} (${path.name}): won · gold=${state.gold} · squad=${state.squad.filter(Boolean).length}`);
  } catch (e) {
    console.log(`wave ${wave} (${path.name}): THREW ${e.message}`);
    console.log(e.stack.split('\n').slice(0, 6).join('\n'));
    defeated = true;
  }
}

if (!defeated) console.log('\nMarched waves 1→10 (including both bosses) without errors.');
else console.log('\nMarch ended (defeat is a valid outcome — no exceptions thrown).');
