// Loads the game from this repository into headless Chromium (every script inlined, so no server is needed)
// and adds window.__bot, a simple player used by the balance tools.
const fs = require('fs'), os = require('os'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');

async function loadGame(opts = {}) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
    .replace(/<link rel="preload" href="assets\/fonts\/[^>]+>/g, '')
    .replace(/url\("(assets\/fonts\/[\w-]+\.woff2)"\)/g,
      (_, asset) => 'url("data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, asset)).toString('base64') + '")')
    .replace(/src="(assets\/(?:cheese|cat|motion)-sprites\.webp)(?:\?v=\w+)?"/g,
      (_, asset) => 'src="data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, asset)).toString('base64') + '"')
    .replace(/<script src="js\/([\w-]+)\.js(?:\?v=\w+)?"><\/script>/g,
    (m, n) => '<script>' + fs.readFileSync(path.join(ROOT, 'js', n + '.js'), 'utf8').replace(/<\/script/g, '<\\/script') + '</script>');
  const file = path.join(os.tmpdir(), `gilnyang-test-${process.pid}-${Math.random().toString(36).slice(2)}.html`); fs.writeFileSync(file, html);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: opts.viewport || { width: 1280, height: 760 }, deviceScaleFactor: opts.scale || 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/api\/ping|Failed to load resource|file:\/\/\/api/.test(m.text())) errors.push(m.text()); });
  await page.goto('file://' + file); await page.waitForTimeout(300);
  await page.evaluate(BOT);
  return { browser, page, errors, close: async () => { await browser.close(); try { fs.unlinkSync(file); } catch (e) { /* gone */ } } };
}

/* The bot: picks weapons over passives and upgrades over new things, walks toward gems, away from crowds, bullets and
   walls, and uses its skill when surrounded. It does not path around obstacles, so maze-like maps read harder than they are.
   window.__bot({ stage, shop: 'none'|'half'|'full', cat, maxT, god }) plays one run and returns a summary. */
const BOT = `window.__bot = (o = {}) => {
  const g = window.__gilnyang, GN = window.GN, s = g.save;
  s.mute = true; s.unlockAll = true; s.stage = o.stage || 'alley'; s.cat = o.cat || 'cheese'; s.home.furn = {}; s.home.companion = null; s.endless = false;
  s.shop = {}; if (o.shop && o.shop !== 'none') for (const id in GN.SHOP) s.shop[id] = o.shop === 'full' ? GN.SHOP[id].max : Math.ceil(GN.SHOP[id].max / 2);
  g.start(); const G = g.run(), maxT = o.maxT || 1400; let i = 0, ang = Math.random() * 6;
  if (o.god) G.dev = { god: true, mobs: true, shop: true, hits: 0, taken: 0, start: 0, killT: 0, bossBy: {} };
  while (g.state() !== 'over' && G.t < maxT) {
    const st = g.state();
    if (st === 'levelup') { const ch = g.choices(); let bi = 0, bs = -1; ch.forEach((c, k) => { const own = c.kind === 'w' ? G.p.weapons.find(x => x.id === c.id) : c.kind === 'p' ? G.p.passives.find(x => x.id === c.id) : null; const pair = c.kind === 'p' && G.p.weapons.some(w => GN.WEAPONS[w.id].evo.needs === c.id); const sc = (c.kind === 'limit' ? 3.5 : c.kind === 'stat' ? 2.5 : c.kind === 'w' ? 2 : c.kind === 'p' ? 1 : 0.5) + (own ? 1.5 : 0) + (pair ? 2.2 : 0) + Math.random(); if (sc > bs) { bs = sc; bi = k; } }); g.pick(bi); continue; }
    if (st === 'box') { document.querySelector('#btnBox').click(); continue; }
    if (st !== 'play') break;
    const p = G.p;
    if (i % 4 === 0) {
      let fx = 0, fy = 0, crowd = 0, ne = null, nd = 1e9;
      for (const e of G.enemies) { if (e.T.prop) continue; const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) + 1; if (d < nd && !e.T.dash) { nd = d; ne = e; } const R = e.T.boss ? 150 : e.T.dash ? 120 : 46; if (d < R + e.r) { const w = (e.T.boss || e.T.dash ? 5 : 1); fx += dx / d * w; fy += dy / d * w; crowd++; } }
      for (const e of G.ebul) { const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) + 1; if (d < 70) { fx += dx / d * 2; fy += dy / d * 2; } }
      let best = null, bd = 300 * 300; for (const k of G.picks) { const d = (k.x - p.x) ** 2 + (k.y - p.y) ** 2 - (k.type !== 'xp' ? 20000 : 0); if (d < bd) { bd = d; best = k; } }
      const low = p.hp < p.maxHp * 0.45;
      if (crowd === 0 || !low) { if (best && (nd > 110 || crowd === 0)) { const d = Math.hypot(best.x - p.x, best.y - p.y) + 1; fx += (best.x - p.x) / d * 1.2; fy += (best.y - p.y) / d * 1.2; } else if (ne && nd > 60) { fx += (ne.x - p.x) / nd * 0.8; fy += (ne.y - p.y) / nd * 0.8; } }
      const B = G.map.B, edge = 140; if (p.x - B.x0 < edge) fx += 1.5; if (B.x1 - p.x < edge) fx -= 1.5; if (p.y - B.y0 < edge) fy += 1.5; if (B.y1 - p.y < edge) fy -= 1.5;
      ang += 0.012; fx += Math.cos(ang) * 0.15; fy += Math.sin(ang) * 0.15; const m = Math.hypot(fx, fy) || 1; g.move(fx / m, fy / m);
      if (G.sk.cd <= 0 && crowd > 6) g.skill();
    }
    i++; g.step(1 / 60);
  }
  g.move(0, 0);
  const res = { stage: s.stage, shop: o.shop || 'none', t: Math.round(G.t), lv: G.level, won: !!G.won, killer: G.log.killer, kills: G.kills, evo: G.p.weapons.filter(w => w.evo).length, lb: G.p.weapons.reduce((s, w) => s + (w.lb || 0), 0),
    weapons: G.p.weapons.map(w => w.id + w.lv + (w.evo ? '*' : '') + (w.lb ? '+' + w.lb : '')).join(' '), taken: G.dev ? Math.round(G.dev.taken) : undefined };
  if (g.state() !== 'over') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
  return res;
};`;

module.exports = { loadGame, ROOT };
