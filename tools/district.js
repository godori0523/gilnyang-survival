// Phase-specific attacks, territory capture, evolution choices. Run with node tools/district.js.
const { loadGame } = require('./page');
(async () => {
  const {page,errors,close}=await loadGame({viewport:{width:390,height:844}});
  try {
    const count=await page.evaluate(()=>{
      const g=window.__gilnyang, GN=window.GN;
      g.save.mute=true; g.save.unlockAll=true;
      let n=0;
      function check(ok,msg){ if (!ok) throw Error(msg); n++; }
      function start(stage='alley') {
        g.save.stage=stage; g.start();
        const G=g.run(); G.need=1e9; G.nextBoss=G.nextRescue=G.street.next=1e9;
        return G;
      }
      function tick(frames=1) { for(let i=0;i<frames;i++) g.step(1/60); }
      for(const stage of Object.keys(GN.STAGES)) {
        const G=start(stage);
        G.p.inv=1e6; G.p.weapons=[]; // Avoid random drops such as time stop while testing the shield.
        for (const [i,d] of GN.PLACES.entries()) {
          G.t=d.at; tick(); const q=G.street.places[i];
          check(q && !q.owned,stage+' discovery '+i);
          G.p.x=q.x; G.p.y=q.y; tick(180);
          check(!q.owned,stage+' too early '+i); tick(64);
          check(q.owned && G.street.stats.places===i+1,stage+' capture '+i);
        }
        check(G.rescueSpd===1.4,stage+' shelter');
        G.p.hp=50; G.street.nextMeal=G.t; tick();
        check(G.p.hp>=54,stage+' meal');
        G.enemies.length=0; G.p.inv=0;
        G.ebul.push({x:G.p.x,y:G.p.y,vx:0,vy:0,r:7,life:1,dmg:10});
        tick(); check(G.street.shieldReady>G.t && !G.log.hits,stage+' shield');
        for(const phase of [1,2,3]) {
          const R=start(stage); R.dev={mobs:false,god:true,hits:0,taken:0,bossBy:{}};
          R.p.weapons=[]; R.bossN=phase;
          const b=R.boss=g.spawn(R.stage.boss,{x:200,y:0});
          tick(80);
          check(b.phase===phase && !!b.warning===(phase>1),stage+' phase '+phase);
          if (phase===1) continue;
          check(b.warning.areas.some(a=>GN.PATTERNS.inside(a,R.p)),stage+' acquired');
          const c=document.createElement('canvas').getContext('2d');
          GN.PATTERNS.draw(c,b.warning);
          tick(94); check(R.dev.hits===1,stage+' impact');
          check(!!b.warning===(phase===3),stage+' second cast');
          if(phase===3){tick(80);check(!b.warning,stage+' second resolved');}
          b.mode='chase'; b.mt=0; b.normalNext=false; tick();
          R.p.x=600; R.p.y=600; tick(94);
          if(phase===3){ R.p.x=0; R.p.y=0; tick(77); }
          check(b.mode==='rest',stage+' safe dodge '+phase);
        }
      }
      for(const id of Object.keys(GN.BRANCHES)) for(const alt of [true,false]){
        const G=start(), w=G.p.weapons[0];
        w.id=id; w.lv=8; G.p.passives=[{id:GN.WEAPONS[id].evo.needs,lv:1}]; g.recalc();
        G.picks.push({type:'box',x:0,y:0}); tick();
        const btns=document.querySelectorAll('.branch button');
        check(g.state()==='box' && btns.length===2,id+' options');
        btns[1].click(); if(!alt) btns[0].click();
        document.querySelector('#btnBox').click();
        check(w.alt===alt && g.state()==='play' && w.evo,id+' selected');
        const d=w.S.dmg; g.recalc(); tick(90);
        check(d===w.S.dmg && Number.isFinite(d),id+' recalc');
      }
      return n;
    });
    await page.waitForTimeout(160);
    if(errors.length) throw Error(errors.join('\n'));
    console.log(count+' checks OK');
  } finally { await close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
