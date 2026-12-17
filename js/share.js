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
  c.fillStyle = 'white'; c.fillRect(780,y,205,205);
  c.fillStyle = '#251c23';
  rows.forEach((bits,j) => {
    for (let i=0;i<rows.length;i++) if (Math.floor(bits / 2**i)%2) c.fillRect(800+5*(32-i),y+20+j*5,5,5);
  });
}
function card(data, story) {
  const canvas = document.createElement('canvas'), h = story ? 1920 : 1350;
  canvas.width=1080; canvas.height=h;
  const c=canvas.getContext('2d'), ink='#392831', paper='#fff3dc';
  const box=(x,y,w,height,r,color)=>{
    c.fillStyle=color; c.beginPath(); c.roundRect(x,y,w,height,r); c.fill();
  };
  function label(text,x,y,size,width,color=ink,align='center') {
    const font='px Jua, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    c.font=size+font;
    if(c.measureText(text).width>width) c.font=Math.floor(size*width/c.measureText(text).width)+font;
    c.fillStyle=color; c.textBaseline='middle'; c.textAlign=align; c.fillText(text,x,y);
  }
  box(0,0,1080,h,0,'#f7ba68');
  for(let y=0;y<h;y+=54) for(let x=0;x<1080;x+=54) box(x,y,12,12,6,'#ffda92');
  box(31,39,1018,h-68,52,ink); box(38,38,1004,h-80,47,paper);
  const top=story?160:0, bottom=h-(story?210:0);
  box(75,top+76,394,80,40,ink);
  label('길냥이 서바이벌',272,top+119,48,354,paper);
  label(data.tag,1000,top+119,42,505,'#8c4638','right');
  label(data.title,540,top+241,85,920);
  const y=top+325, available=bottom-535-y;
  const height=data.room ? Math.min(available,Math.round(936*data.photo.height/data.photo.width)) : available;
  const start=y+Math.round((available-height)/2);
  box(65,start-7,950,height+14,40,ink); c.save();
  box(72,start,936,height,34,'#efd5af'); c.clip();
  if(data.photo) {
    const p=data.photo, scale=Math.max(936/p.width,height/p.height);
    c.drawImage(p,540-p.width*scale/2,start+(height-p.height*scale)/2,p.width*scale,p.height*scale);
  } else {
    c.translate(72,start); GN.room.portrait(c,936,height,data.breed,1.5,!!data.family);
  }
  c.restore();
  label(data.note,540,bottom-457,46,914);
  box(72,bottom-403,936,101,32,'#9de1cf');
  label(data.detail,540,bottom-349,47,885);
  qr(c,data.suffix,bottom-278);
  label(data.call,97,bottom-205,51,645,ink,'left');
  label('gilnyang-survival.pages.dev',97,bottom-126,38,635,'#805545','left');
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
  let file;
  try {
    const canvas=card(data,story);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(id!==revision) return;
    imageURL=URL.createObjectURL(blob); preview.src=imageURL;
    download.disabled=false;
    file=new File([blob],story?'gilnyang-story.png':'gilnyang.png',{type:'image/png'});
  } catch { /* 링크만 공유할 수 있는 브라우저 */ }
  const files=[file];
  payload=file && supports({files}) ? (supports({...message,files}) ? {...message,files} : {files}) : message;
  send.textContent=payload.files?'사진 공유하기':'링크 공유하기';
  send.disabled=false;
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
