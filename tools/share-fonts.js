// Run against the real index and WOFF2 files. Do not contact any live service.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch();
  try {
    for(const initial of ['slow','broken']) {
      const page=await browser.newPage({viewport:{width:375,height:812}});
      page.setDefaultTimeout(5500);
      let phase=initial, release;
      const gate=new Promise(resolve=>{release=resolve});
      await page.route('**/*',async r=>{
        const {origin,pathname}=new URL(r.request().url());
        if(origin!=='http://localhost'||pathname.startsWith('/api/')) return r.abort();
        if(pathname.endsWith('.woff2')) {
          if(phase==='slow') await gate;
          if(phase==='broken') return r.abort();
        }
        return r.fulfill({path:path.join(__dirname,'..',pathname==='/'?'index.html':pathname)});
      });
      await page.goto('http://localhost/',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__gilnyang);
      await page.click('#btnInvite');
      if(initial==='slow'){
        await page.click('[data-story=yes]');
        await page.waitForTimeout(180);
      }else{
        await page.waitForFunction(()=>shareStatus.textContent.includes('글꼴'));
      }
      assert(await page.evaluate(()=>shareSave.disabled&&!sharePreview.hasAttribute('src')&&!shareCopy.disabled));
      phase='online';release();
      if(initial==='broken') await page.click('[data-story=yes]');
      await page.waitForFunction(()=>sharePreview.naturalHeight===1920&&!shareSave.disabled);
      await page.context().setOffline(true);
      await page.click('[data-story=no]');
      await page.waitForFunction(()=>sharePreview.naturalHeight===1350&&!shareSave.disabled);
      assert(await page.evaluate(()=>{
        const style=id=>getComputedStyle(document.querySelector(id));
        return style('#shareHeading').font===style('#ovEnd h2').font &&
          style('#shareStatus').font===style('#endSub').font &&
          style('#shareDialog').boxShadow===style('#ovEnd .panel').boxShadow &&
          ['GalmuriTitle','GalmuriBody'].every(name=>Array.from(document.fonts).some(f=>f.family.includes(name)&&f.status==='loaded'));
      }));
      console.log(initial,'fonts recovered, offline export and menu style checks OK');
      await page.close();
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
