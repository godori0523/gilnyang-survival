// One full run played by the bot.   node tools/sim.js [stage=alley] [shop=none|half|full]
const { loadGame } = require('./page');
(async () => {
  const { page, errors, close } = await loadGame();
  const r = await page.evaluate(([stage, shop]) => window.__bot({ stage, shop }), [process.argv[2] || 'alley', process.argv[3] || 'none']);
  console.log(JSON.stringify(r)); console.log(errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no errors'); process.exitCode = errors.length ? 1 : 0; await close();
})();
