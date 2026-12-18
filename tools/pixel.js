// Visual layer invariants: all sprites draw, every map renders and winter thaws.
const assert=require('node:assert/strict');
const {loadGame}=require('./page');
(async()=>{
  const {page,close,errors}=await loadGame({viewport:{width:390,height:844}});
  try {
    const report=await page.evaluate(async()=>{
      await document.fonts.ready;
      const g=window.__gilnyang, b=document.createElement('canvas');
      b.width=390;b.height=844;
      const c=b.getContext('2d'),frames=[];
      for(const t of [0,18,32]){
        GN.pixel.title(c,390,844,t);
        frames.push(c.getImageData(0,0,390,844).data);
      }
      const sprites=new Set();
      for(const cat of Object.values(GN.CATS)){
        c.clearRect(0,0,390,844);c.save();c.translate(100,100);c.scale(3,3);
        GN.art.drawCat(c,cat.look,1,false);c.restore();sprites.add(b.toDataURL());
      }
      for(const e of Object.keys(GN.ENEMIES)){
        c.save();c.translate(195,422);
        GN.art.ART[GN.ENEMIES[e].art||e](c,.2);c.restore();
      }
      g.save.mute=true;g.save.unlockAll=true;
      for(const stage of Object.keys(GN.STAGES)){
        g.save.stage=stage;g.start();
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      }
      // Ripples and fireflies keep moving after the snow melts.
      const change=frame=>frame.reduce((n,v,i)=>n+(v!==frames[0][i]),0)/frame.length;
      return {unique:sprites.size,winter:change(frames[1])>.25,thaws:change(frames[2])<.02,
        cats:Object.keys(GN.CATS).length,enemies:Object.keys(GN.ENEMIES).length};
    });
    assert.equal(report.unique,report.cats);assert(report.winter&&report.thaws);
    assert.deepEqual(errors,[]);console.log(report);
  } finally {await close()}
})().catch(e=>{console.error(e);process.exitCode=1});
