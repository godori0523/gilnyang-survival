// Weapon strength: each weapon alone at Lv 8 and evolved, 40 s inside a real crowd at a chosen minute.
// Prints damage per second and kills (3 runs averaged).   node tools/weapons.js [minute=7] [ids=all]
// Early minutes saturate (every weapon kills everything that comes), so compare at 25 for real differences.
const { loadGame } = require('./page');
(async () => {
  const { page, errors, close } = await loadGame();
  const minute = +(process.argv[2] || 7), ids = process.argv[3] ? process.argv[3].split(',') : await page.evaluate(() => Object.keys(window.GN.WEAPONS));
  const out = await page.evaluate(([minute, ids]) => {
    const g = window.__gilnyang, res = [];
    for (const id of ids) { const row = { id };
      for (const evo of [false, true]) { let k = 0, d = 0;
        for (let rep = 0; rep < 3; rep++) { g.save.mute = true; g.save.shop = {}; g.save.stage = 'alley'; g.save.home.furn = {}; g.save.home.companion = null; g.start(); const G = g.run();
          G.p.weapons.length = 0; G.p.weapons.push({ id, lv: 8, evo, t: 0.2, ang: 0, burst: 0, bt: 0, tt: 0, pets: [], S: null }); g.recalc(); G.t = minute * 60; G.need = 1e12; G.nextRescue = 1e9; G.dmgBy = {};
          for (let i = 0; i < 2400; i++) { if (g.state() === 'levelup') g.pick(0); if (g.state() === 'box') document.querySelector('#btnBox').click(); if (i % 4 === 0) g.move(Math.cos(i / 90) * 0.5, Math.sin(i / 90) * 0.5); g.step(1 / 60); G.p.hp = G.p.maxHp; }
          g.move(0, 0); k += G.kills; d += G.dmgBy[id] || 0; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); }
        row[evo ? 'evoDps' : 'dps'] = Math.round(d / 3 / 40); row[evo ? 'evoKills' : 'kills'] = Math.round(k / 3); }
      res.push(row); }
    return res; }, [minute, ids]);
  console.log(`minute ${minute}`); console.log('id'.padEnd(11), 'dps'.padStart(6), 'kills'.padStart(6), 'evoDps'.padStart(7), 'evoKills'.padStart(9));
  for (const r of out) console.log(r.id.padEnd(11), String(r.dps).padStart(6), String(r.kills).padStart(6), String(r.evoDps).padStart(7), String(r.evoKills).padStart(9));
  if (errors.length) console.log('ERRORS:', errors.join(' | '));
  await close();
})();
