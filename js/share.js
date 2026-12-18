// 공유 카드는 기기에서만 만들고 전송은 시스템 공유창에 맡긴다.
(() => {
'use strict';
const base = 'https://gilnyang-survival.pages.dev/';
const $ = id => document.getElementById(id);
const modal = $('shareDialog'), preview = $('sharePreview'), status = $('shareStatus');
const send = $('shareSend'), download = $('shareSave'), link = $('shareLink');
// Precomputed QR rows for base + suffix (node-qrcode, version 4, ECC Q).
const codes = {
  '': [8554541695,4370891841,6251344221,6247554909,6265358685,4390934593,8545195391,16059904,4275934769,1668102765,3214625044,7835954908,80038683,1127552843,3049252290,8505686732,2806822329,4727026285,6937155062,6634655870,8543264440,4991896133,5045146774,4468329676,5704274418,20576533,8552405846,4391202589,6269520378,6267836309,6270643308,4386323612,8528492322],
  '#daily': [8544118399,4373890881,6268810077,6258488413,6246429533,4382730561,8545195391,22792448,2951157997,8193104355,5192185335,1119312667,1579899754,7934792791,1816669178,33806658,5347495258,827673514,474580359,7267146594,4806330496,2045045195,7782722677,3547888906,5218332144,30455577,8546784606,4392635667,6256340473,6263390802,6248009757,4380121984,8533506330],
  '#quick': [8540387967,4366893121,6254624093,6253188957,6271520605,4382283841,8545195391,1576448,4263810609,5953829485,8027654420,6604926684,6545295131,1082169163,917087682,7686666956,6965720505,3795958381,6266723830,7274667134,4804118200,6200822341,4535080086,6179597517,4375605745,19493141,8540576598,4385337117,6265374202,6265156501,6269377644,4385320092,8529205026],
};
function qr(c, suffix, y) {
  const rows = codes[suffix];
  c.fillStyle = 'white'; c.beginPath(); c.roundRect(780,y,205,205,19); c.fill();
  c.fillStyle = '#251c23';
  rows.forEach((bits,j) => {
    for (let i=0;i<rows.length;i++) if (Math.floor(bits / 2**i)%2) c.fillRect(800+5*(32-i),y+20+j*5,5,5);
  });
}
// Use the menu's computed typography and palette for exported pixels too.
function theme() {
  const style=getComputedStyle(modal);
  const value=name=>style.getPropertyValue('--'+name).trim();
  return {value,display:getComputedStyle($('shareHeading')).fontFamily,body:getComputedStyle(status).fontFamily};
}
// CSS font failures are sticky. Retry the same local file on a later attempt.
const pendingFonts=new Map();
function loadFamily(stack) {
  const name=stack.split(',')[0].trim().replace(/["']/g,'');
  if(pendingFonts.has(name)) return pendingFonts.get(name);
  const load=async()=>{
    const faces=Array.from(document.fonts).filter(f=>f.family.replace(/["']/g,'')===name);
    if(!faces.length) throw Error('Missing menu font');
    if(faces.some(f=>f.status==='loaded')) return;
    if(faces.some(f=>f.status!=='error')) {
      const loaded=await document.fonts.load('40px '+stack,'길냥이 서바이벌');
      if(!loaded.length) throw Error('Missing menu font');
      return;
    }
    const url=document.querySelector('link[as=font][data-family="'+name+'"]').href;
    const response=await fetch(url,{cache:'reload'});
    if(!response.ok) throw Error('Font unavailable');
    const face=new FontFace(name,await response.arrayBuffer());
    document.fonts.add(await face.load());
  };
  const promise=load().finally(()=>pendingFonts.delete(name));
  pendingFonts.set(name,promise);
  return promise;
}
async function loadFonts({display,body}) {
  // Canvas won't repaint when a web font arrives after toBlob().
  let timer;
  try {
    await Promise.race([
      Promise.all([display,body].map(loadFamily)),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Font timeout')),8000);})
    ]);
  } finally { clearTimeout(timer); }
}
function card(data, story, {value,display,body}) {
  const canvas=document.createElement('canvas'), h=story?1920:1350;
  canvas.width=1080; canvas.height=h;
  const c=canvas.getContext('2d'), ink=value('ink'), muted=value('muted');
  function box(x,y,w,height,r,color,stroke=0) {
    c.fillStyle=color; c.beginPath(); c.roundRect(x,y,w,height,r); c.fill();
    if(stroke){c.lineWidth=stroke;c.strokeStyle=ink;c.stroke();}
  }
  function label(text,x,y,size,width,color=ink,family=display) {
    const font='px '+family;
    c.font=size+font;
    if(c.measureText(text).width>width) c.font=Math.floor(size*width/c.measureText(text).width)+font;
    c.fillStyle=color; c.textBaseline='middle'; c.textAlign='center'; c.fillText(text,x,y);
  }
  const top=story?150:0, bottom=h-(story?200:0);
  const panel=c.createLinearGradient(0,0,1080,h);
  panel.addColorStop(0,value('panel-start')); panel.addColorStop(.48,value('paper')); panel.addColorStop(1,value('panel-end'));
  box(0,0,1080,h,0,value('road'));
  box(29,45,1022,h-68,55,value('panel-shadow'));
  box(29,26,1022,h-68,55,panel,7);
  c.lineWidth=11;c.strokeStyle='#fff8e765';c.beginPath();c.roundRect(39,36,1002,h-88,45);c.stroke();
  for(const [x,id] of [[171,'yarn'],[909,'fishbone']]) {
    c.save(); c.translate(x,top+110); c.scale(2.3,2.3); GN.art.icon(c,id); c.restore();
  }
  label('길냥이 서바이벌',540,top+120,86,615,value('title-shadow'));
  label('길냥이 서바이벌',540,top+114,86,615,value('title-ink'));
  label(data.tag,540,top+203,41,900,muted,body);
  const y=top+268, available=bottom-593-y;
  const height=data.roomPhoto ? Math.round(936*data.photo.height/data.photo.width) : available;
  const start=y+Math.round((available-height)/2);
  c.save();
  box(72,start,936,height,44,value('paper-2')); c.clip();
  if(data.photo) {
    const p=data.photo, scale=Math.max(936/p.width,height/p.height);
    c.drawImage(p,540-p.width*scale/2,start+(height-p.height*scale)/2,p.width*scale,p.height*scale);
  } else {
    c.translate(72,start); GN.room.portrait(c,936,height,data.breed,1.5,!!data.family);
  }
  c.restore();
  c.beginPath(); c.roundRect(72,start,936,height,44); c.lineWidth=9;c.strokeStyle=ink;c.stroke();
  label(data.title,540,bottom-511,77,921);
  label(data.note,540,bottom-427,43,912,muted,body);
  const details=data.facts || [data.detail], w=(936-18*(details.length-1))/details.length;
  details.forEach((text,i)=>{
    const x=72+i*(w+18);
    box(x,bottom-371,w,99,30,value('paper-2'),6);
    label(text,x+w/2,bottom-317,46,w-32);
  });
  const button=c.createLinearGradient(0,bottom-236,0,bottom-126);
  button.addColorStop(0,value('button-start')); button.addColorStop(1,value('butter'));
  box(72,bottom-227,660,110,30,value('button-shadow'));
  box(72,bottom-236,660,110,30,button,6);
  label(data.call,402,bottom-177,55,618);
  label('gilnyang-survival.pages.dev',402,bottom-88,36,644,muted,body);
  qr(c,data.suffix,bottom-263);
  return canvas;
}
let current, imageURL, revision=0, payload;
function reset() {
  revision++; payload=null;
  send.disabled=download.disabled=true;
  preview.removeAttribute('src');
  if(imageURL) URL.revokeObjectURL(imageURL);
  imageURL=null;
}
function supports(p) {
  try { return !!navigator.canShare?.(p); } catch { return false; }
}
async function prepare(story) {
  reset();
  const id=revision, data=current;
  for(const b of modal.querySelectorAll('[data-story]')) b.setAttribute('aria-pressed',String((b.dataset.story==='yes')===story));
  status.textContent='사진을 만들고 있어요…';
  const message={title:'길냥이 서바이벌',text:[data.tag,data.title,data.note,data.detail,data.call].join('\n'),url:link.value};
  let file, fontsReady=false;
  try {
    const ui=theme();
    await loadFonts(ui);
    if(id!==revision || !modal.open) return;
    fontsReady=true;
    if(data.roomPhoto && !data.photo) data.photo=data.roomPhoto();
    const canvas=card(data,story,ui);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(id!==revision) return;
    imageURL=URL.createObjectURL(blob); preview.src=imageURL;
    download.disabled=false;
    file=new File([blob],story?'gilnyang-story.png':'gilnyang.png',{type:'image/png'});
  } catch { /* 링크만 공유할 수 있는 브라우저 */ }
  if(id!==revision || !modal.open) return;
  const files=[file];
  payload=file && supports({files}) ? (supports({...message,files}) ? {...message,files} : {files}) : message;
  send.textContent=payload.files?'사진 공유하기':'링크 공유하기';
  send.disabled=false;
  if(!fontsReady) {
    status.textContent='글꼴을 불러오지 못했어요. 연결 후 비율을 다시 누르거나 링크를 보내 주세요.';
    return;
  }
  status.textContent=imageURL?'인스타그램에는 사진을 저장한 뒤 올려 주세요.':'사진을 만들 수 없어요. 링크를 보내 주세요.';
}
GN.share = data => {
  current={suffix:'',call:'같이 한 판 할래?',...data};
  link.value=base+current.suffix; link.hidden=true;
  send.hidden=typeof navigator.share!=='function';
  modal.showModal(); prepare(false);
};
for(const b of modal.querySelectorAll('[data-story]')) b.onclick=()=>prepare(b.dataset.story==='yes');
$('shareClose').onclick=()=>modal.close();
modal.onclose=()=>{ reset(); current=null; };
send.onclick=async()=>{
  const id=revision;
  send.disabled=true;
  try { await navigator.share(payload); }
  catch(e) { if(id===revision && e.name!=='AbortError') status.textContent='공유창을 열 수 없어요. 사진 저장이나 링크 복사를 이용해 주세요.'; }
  finally { if(id===revision) send.disabled=false; }
};
download.onclick=()=>{
  const a=document.createElement('a'); a.href=imageURL; a.download='gilnyang-'+Date.now()+'.png'; a.click();
  status.textContent='저장이 안 되면 사진을 길게 눌러 주세요.';
};
$('shareCopy').onclick=async()=>{
  const id=revision;
  try {
    await navigator.clipboard.writeText(link.value);
    if(id===revision) status.textContent='게임 링크를 복사했어요!';
  } catch {
    if(id!==revision) return;
    link.hidden=false; link.focus(); link.select(); status.textContent='선택된 링크를 복사해 주세요.';
  }
};
})();
