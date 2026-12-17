// Local-only progression tests. No account or production endpoints.
const {loadGame}=require('./page');
(async()=>{
  const {page,close,errors}=await loadGame({viewport:{width:390,height:844}});
  try {
    const checks=await page.evaluate(()=>{
      const g=window.__gilnyang,s=g.save,H=s.home;
      let count=0;
      const ok=(condition,name)=>{if(!condition) throw Error(name);count++};
      const click=id=>document.querySelector(id).click();
      const tick=(n=1)=>{while(n--)g.step(1/60)};
      const start=mode=>{
        click('[data-walk="'+mode+'"]');g.start();const G=g.run();
        G.need=1e9;G.pendingLv=0;return G;
      };
      const finish=G=>{G.t=299.999;tick();ok(g.state()==='over' && G.t===300 && G.won,'deadline')};
      s.mute=true;s.endless=true;s.unlockAll=true;
      let G=start('quick');
      ok(!G.endless && G.p.weapons.length===2 && G.revTotal>=1,'short kit');
      G.escortOffered=true;g.spawnRescue({breed:'tux',name:'별이',x:0,y:0,need:0.01});tick();
      ok(G.rescueCount===1,'rescue');
      for(const at of [90,180,255]){
        G.t=at;tick();ok(G.boss.phase===[90,180,255].indexOf(at)+1,'boss phase');
      }
      finish(G);
      ok(!s.stats.clears.alley && !s.stats.best.alley && s.shortBest.alley.won,'separate best');
      const cat=H.cats[0];
      ok(cat.memory.stage==='alley' && Number.isInteger(cat.mood),'new memory');
      g.openHome();click('#tabHC');click('.catStory button');click('.catStory button:nth-child(2)');
      ok(cat.bond===1 && cat.memory.plays===1,'interaction cap');
      H.companion=cat.uid;
      for(let i=0;i<6;i++){
        cat.mood=i;G=start('quick');
        ok(G.mood===i && G.squad[0].companion,'mood '+i);
      }
      G.kills=17; G.bossKills=2;finish(G);
      ok(cat.memory.trips===1 && cat.memory.kills===17 && cat.memory.bosses===2,'companionship');
      cat.bond=5;g.openHome();click('.acts .adopt');click('#btnAdoptOk');click('#btnAdoptOk');
      ok(H.adopted.length===1 && !H.companion && H.adopted[0].memory.trips===1,'adoption');
      G=start('quick');G.t=40;G.p.hp=20;G.p.inv=0;G.ebul.push({x:0,y:0,vx:0,vy:0,r:6,dmg:2,life:2});
      const old=Math.random; Math.random=()=>0.15;
      try{tick()}finally{Math.random=old}
      ok(G.guest?.name==='별이' && G.p.hp>20 && H.adopted[0].visits===1,'guest rescue');
      finish(G);ok(H.mail.length===1,'letter');
      g.openHome(); click('#tabHA');
      const reply=document.querySelector('#homeList .streetGuide button'),wallet=s.coins;
      reply.click();reply.click();ok(s.coins===wallet+20 && H.mail[0].read,'single reply');
      const history=JSON.stringify(H),runs=s.stats.runs;
      let first,points;
      for(let i=0;i<2;i++){
        s.shop=i?{might:5,maxhp:3,amount:1}:{};
        s.home.furn=i?{bowl:1,scratcher:1}:{};
        click('[data-walk=daily]');g.start();G=g.run();tick();
        const kit=JSON.stringify([G.p.might,G.p.maxHp,G.p.amount,G.catId,G.sk.id,G.p.weapons.map(w=>w.id),g.choices()]);
        if(!i) first=kit;else ok(first===kit,'fixed kit and seeded choices');
        while(g.state()==='levelup')g.pick(0);
        G.kills=i?1:100;finish(G);
        if(!i) points=s.dailyBest.points;
        ok(s.dailyBest.points===points && s.coins===wallet+120,'best and daily reward');
      }
      s.home.furn={};ok(JSON.stringify(H)===history && s.stats.runs===runs,'daily isolation');
      const date=Date.now;
      try{ Date.now=()=>Date.parse('2026-12-16T14:59:59Z'); const before=GN.WALK.daily();
        Date.now=()=>Date.parse('2026-12-16T15:00:00Z');ok(GN.WALK.daily().key===before.key+1,'KST rollover');
      }finally{Date.now=date}
      for (const id of Object.keys(GN.STAGES)){
        s.stage=id;G=start('quick');ok(G.stageId===id && G.nextBoss===90,id);
      }
      s.stage='alley';G=start('classic');ok(G.nextBoss===420 && G.endless && !G.short,'restore classic');
      g.write();return count;
    });
    await page.reload();
    await page.waitForFunction(()=>window.__gilnyang?.save.home.mail?.[0]?.read);
    await page.click('#btnHideout');await page.click('#tabHA');
    if(!await page.locator('#homeList').getByText(/답장을 보냈어요/).count()) throw Error('mail persisted');
    if(errors.length) throw Error(errors.join('\n'));
    console.log(checks+' checks + reload OK');
  }finally{await close()}
})().catch(e=>{console.error(e);process.exitCode=1});
