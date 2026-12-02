// Difficulty sweep: the bot plays full runs per map and upgrade level, and prints minutes survived (W = cleared).
// node tools/difficulty.js [stages=all] [shops=none,half,full] [runs=2]
// Slow: a full run takes about 20-40 s. Run several in parallel with different stage lists to use more cores.
const { loadGame } = require('./page');
(async () => {
  const { page, errors, close } = await loadGame();
  const all = await page.evaluate(() => Object.keys(window.GN.STAGES));
  const stages = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : all, shops = (process.argv[3] || 'none,half,full').split(','), N = +(process.argv[4] || 2);
  const rows = [];
  for (const shop of shops) for (const stage of stages) for (let k = 0; k < N; k++) { const r = await page.evaluate(([stage, shop]) => window.__bot({ stage, shop }), [stage, shop]); rows.push(r); console.error(JSON.stringify(r)); }
  for (const shop of shops) console.log(shop.padEnd(5), stages.map(st => { const v = rows.filter(r => r.shop === shop && r.stage === st); return `${st}:${v.map(r => (r.t / 60).toFixed(1)).join('/')}${'W'.repeat(v.filter(r => r.won).length)}`; }).join('  '));
  console.log('deaths:', rows.filter(r => !r.won).map(r => `${r.stage}/${r.shop} ${(r.t / 60).toFixed(1)}m ${r.killer}`).join(', '));
  if (errors.length) console.log('ERRORS:', errors.join(' | '));
  await close();
})();
