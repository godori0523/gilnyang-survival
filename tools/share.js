// Browser share API is mocked. No external recipient or account.
const assert=require('node:assert/strict');
const {loadGame}=require('./page');
(async()=>{
  const {page:p,close,errors}=await loadGame({viewport:{width:390,height:844}});
  const click=s=>p.click(s), base='https://gilnyang-survival.pages.dev/';
  p.setDefaultTimeout(5000);
  async function check(s,suffix='',height=1350) {
    await click(s);
    await p.waitForFunction(h=>sharePreview.complete && sharePreview.naturalWidth===1080 &&
      sharePreview.naturalHeight===h && !shareSave.disabled, height);
    assert.equal(await p.inputValue('#shareLink'),base+suffix);
    assert(await p.evaluate(()=>shareDialog.scrollWidth<=shareDialog.clientWidth));
    if(process.env.SHARE_PREVIEWS) {
      const [dl]=await Promise.all([p.waitForEvent('download'),click('#shareSave')]);
      await dl.saveAs(process.env.SHARE_PREVIEWS+'/'+s.replace(/\W/g,'')+suffix+'.png');
    }
  }
  const dismiss=()=>click('#shareClose');
  try {
    await p.evaluate(()=>{
      Object.defineProperties(navigator,{
        share:{configurable:true,value:undefined},
        clipboard:{value:{writeText:async()=>{throw Error('denied')}}}
      });
    });
    await check('#btnInvite');
    assert(await p.isHidden('#shareSend'));
    await click('#shareCopy');assert(await p.isVisible('#shareLink'));
    await dismiss();
    await p.evaluate(()=>{
      navigator.clipboard.writeText=async url=>{window.copied=url};
      Object.defineProperties(navigator,{
        share:{value:async({files,text,url})=>{window.sent=[files?.[0]?.type,text,url]}},
        canShare:{value:()=>!window.linkOnly}
      });
    });
    await click('#btnPlay');
    const start=async mode=>{
      await click('[data-walk="'+mode+'"]');
      await p.evaluate(()=>{
        const g=__gilnyang;g.save.mute=true;g.start();
        const run=g.run();run.pendingLv=0;run.need=1e9;run.escortOffered=true;
        g.spawnRescue({breed:'tux',name:'별이',x:0,y:0,need:0.01});g.step(1/60);
      });
      await p.waitForTimeout(250);
    };
    const win=()=>p.evaluate(()=>{__gilnyang.run().t=299.999;__gilnyang.step(1/60)});
    await start('quick');await click('#btnPause');
    await check('#btnScene','#quick');
    await check('[data-story=yes]','#quick',1920);
    await click('#shareSend');
    const [type,text,url]=await p.evaluate(()=>sent);
    assert.equal(type,'image/png');assert(text.includes('모험 중'));assert.equal(url,base+'#quick');
    await p.keyboard.press('Escape');
    assert.equal(await p.evaluate(()=>__gilnyang.state()),'pause');
    await click('#btnResume');await win();
    await check('#btnRecord','#quick');await dismiss();
    await p.evaluate(()=>{const g=__gilnyang;g.save.home.cats[0].bond=5;g.openHome()});
    await click('#tabHC');
    await check('#btnRoomShare');await dismiss();
    await check('.catStory .share');await dismiss();
    await click('.acts .adopt');assert(await p.isHidden('#btnAdoptShare'));
    await click('#btnAdoptOk');await check('#btnAdoptShare');await dismiss();
    await click('#btnAdoptOk');await check('.catcell .share');await dismiss();
    await click('#btnHomeBack');await p.setViewportSize({width:1280,height:760});
    await click('#btnPlay');await start('daily');await win();
    await p.evaluate(()=>{window.linkOnly=true});
    await check('#btnRecord','#daily');await click('#shareCopy');await click('#shareSend');
    assert(await p.evaluate(()=>!sent[0] && sent[1].includes('점') && sent[2]===copied && copied.endsWith('#daily')));
    await dismiss();
    for (const mode of ['daily','quick']) {
      await p.evaluate(m=>location.hash=m,mode);await p.reload();
      await p.waitForSelector('#ovPrep:not([hidden])');
      assert.equal(await p.getAttribute('[data-walk="'+mode+'"]','aria-pressed'),'true');
    }
    assert.deepEqual(errors,[]);
    console.log('Share cards, file/link handoff, fallback, adoption, pause and deep links OK');
  } finally {await close()}
})().catch(e=>{console.error(e);process.exitCode=1});
