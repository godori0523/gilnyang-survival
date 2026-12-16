// Run from the repo with node tools/street.js
const { loadGame } = require('./page');
(async () => {
  const { page, errors, close } = await loadGame({viewport:{width:390,height:844}});
  try {
    const report = await page.evaluate(() => {
      const g = window.__gilnyang, tests = [];
      function check(ok, msg) { if (!ok) throw Error(msg); tests.push(msg); }
      g.save.mute = true; g.save.unlockAll = true;
      const start = () => { g.move(0,0); g.start(); const G = g.run(); G.need = 1e9; return G; };
      const tick = (n=1) => { for (let i=0; i<n; i++) g.step(1/60); };
      let G = start();
      G.escortOffered = true;
      for (const breed of ['cheese','calico','tux','black','russian','snow']) {
        g.spawnRescue({breed,x:0,y:0,need:0.01}); tick();
      }
      check(['rush','shot','guard','mix','family'].every(id=>G.street.team[id]), 'five synergies');
      g.scare(); check(!G.street.team.family && !G.street.team.guard,'member lost');
      const r = G.rescues.find(r=>r.scared);
      r.x = r.y = 0; tick(75); check(G.street.team.family,'rejoin');
      G = start(); G.escortOffered = true; G.p.hp = 50;
      for (const breed of ['snow','gold']) {g.spawnRescue({breed,x:0,y:0,need:0.01}); tick();}
      tick(); check(G.street.team.care && G.p.hp > 50,'healing');
      for (const mode of ['moving','stationary','hit','inv']) {
        G = start(); G.p.inv = mode === 'inv' ? 2 : 0;
        if (mode !== 'stationary') g.move(1,0);
        G.ebul.push({x:-5,y:mode === 'hit' ? 0 : 23,vx:-150,vy:0,r:7,life:2,dmg:1});
        tick(12); check(G.street.stats.dashes === +(mode === 'moving'), 'graze '+mode);
        if (mode === 'moving') {
          G.ebul.push({x:G.p.x,y:G.p.y+23,vx:-150,vy:0,r:7,life:2,dmg:1});
          tick(12); check(G.street.stats.dashes === 1 && G.p.x > 65, 'cooldown and speed');
        }
      }
      for (const stage of Object.keys(window.GN.STAGES)) {
        g.save.stage = stage; G = start(); const s = G.street, ids = new Set();
        for (let i=0; i<4; i++) {
          s.next = 0; tick(); const e = s.event; ids.add(e.id);
          for (let j=0; j<200 && s.event; j++) {
            G.enemies.length = 0; Object.assign(G.p,e.points[0]); tick();
          }
          check(!s.event, stage+' event '+e.id);
        }
        check(s.stats.completed === 4 && ids.size === 4, stage+' deck');
        s.next = 0; tick(); s.event.until = G.t; tick();
        check(!s.event && s.stats.completed === 4,stage+' expiry');
      }
      g.save.stage='alley'; G=start(); G.pendingLv=1; tick();
      check(g.state()==='levelup','manual regular level');
      g.pick(0);
      for (const auto of [false,true]) {
        G=start(); g.save.autoLimit=auto;
        G.p.weapons[0].lv=8;
        for (const id of [...Object.keys(GN.WEAPONS),...Object.keys(GN.PASSIVES)]) G.banned[id]=true;
        G.pendingLv=4; tick();
        if (auto) check(g.state()==='play' && G.p.weapons[0].lb===4 && !G.pendingLv,'four auto levels');
        else check(g.state()==='levelup' && g.choices().some(c=>c.kind==='limit'),'manual limit');
      }
      G=start(); G.street.next=0; tick();
      return tests.length;
    });
    await page.waitForTimeout(150);
    await page.click('#btnPause');
    if (await page.locator('.streetGuide .ds').first().evaluate(el=>el.clientWidth<220)) throw Error('narrow guide');
    await page.click('#btnLimit');
    if (await page.evaluate(()=>window.__gilnyang.save.autoLimit)) throw Error('toggle');
    await page.click('#btnResume');
    await page.reload();
    await page.waitForFunction(()=>window.__gilnyang.state()==="title" && !window.__gilnyang.save.autoLimit, null, {timeout:3000});
    if (await page.evaluate(()=>window.__gilnyang.save.autoLimit)) throw Error('saved option');
    if (errors.length) throw Error(errors.join('\n'));
    console.log(report+' checks, mobile pause toggle and reload OK');
  } finally { await close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
