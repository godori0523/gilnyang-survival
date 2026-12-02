// Smoke test: every weapon (Lv 8 and evolved), every map, and the title menus run without a script error.
// node tools/smoke.js      (exit code 1 on any error)
const { loadGame } = require('./page');
(async () => {
  const { page, errors, close } = await loadGame();
  const r = await page.evaluate(() => {
    const g = window.__gilnyang, GN = window.GN, out = { counts: {}, weapons: [], maps: [] }; g.save.mute = true;
    out.counts = { weapons: Object.keys(GN.WEAPONS).length, passives: Object.keys(GN.PASSIVES).length, cats: Object.keys(GN.CATS).length, stages: Object.keys(GN.STAGES).length, achievements: GN.ACHS.length };
    out.evoPairsUnique = new Set(Object.values(GN.WEAPONS).map(w => w.evo.needs)).size === Object.keys(GN.WEAPONS).length;
    out.catsOk = Object.values(GN.CATS).every(c => GN.WEAPONS[c.weapon]);
    for (const id of Object.keys(GN.WEAPONS)) for (const evo of [false, true]) {
      g.save.stage = 'alley'; g.start(); const G = g.run(); G.p.weapons.length = 0; G.p.weapons.push({ id, lv: 8, evo, t: 0.1, ang: 0, burst: 0, bt: 0, tt: 0, pets: [], S: null }); g.recalc(); G.t = 600; G.need = 1e12;
      for (let i = 0; i < 240; i++) { if (g.state() === 'levelup') g.pick(0); if (g.state() === 'box') document.querySelector('#btnBox').click(); g.step(1 / 60); G.p.hp = G.p.maxHp; }
      out.weapons.push(id + (evo ? '*' : '') + ':' + Math.round(G.dmgBy[id] || 0)); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
    }
    for (const st of Object.keys(GN.STAGES)) { const res = window.__bot({ stage: st, shop: 'half', maxT: 75, god: true }); out.maps.push(st + ':' + res.t + 's'); }
    return out;
  });
  await page.reload(); await page.waitForTimeout(300);
  for (const [open, back] of [['#btnPlay', '#btnPrepBack'], ['#btnShop', '#btnShopBack'], ['#btnBook', '#btnBookBack'], ['#btnAch', '#btnAchBack'], ['#btnHideout', '#btnHomeBack']]) { await page.click(open); await page.waitForTimeout(120); await page.click(back); await page.waitForTimeout(60); }
  console.log(JSON.stringify(r.counts), 'evo pairs unique:', r.evoPairsUnique, 'cats ok:', r.catsOk);
  console.log('weapons (damage in 4 s):', r.weapons.join(' '));
  console.log('maps:', r.maps.join(' '));
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no errors');
  process.exitCode = errors.length ? 1 : 0; await close();
})();
