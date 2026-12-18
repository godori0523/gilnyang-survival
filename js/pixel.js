// Pixel Grove. Draw in integer texels, keeping all scenery RNG separate from the run.
(() => {
'use strict';
const G=window.GN, A=G.art;
const {floor:F,round:R,sin,cos}=Math;
function random(seed) {
  let n=seed>>>0;
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
function surface(w,h) {
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const c=cv.getContext('2d'); c.imageSmoothingEnabled=false;return c;
}
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(R(x),R(y),R(w),R(h));};
function oval(c,x,y,a,b,col) {
  for(let j=-b;j<=b;j++) {
    const u=R(a*Math.sqrt(1-j*j/(b+.4)**2));
    rect(c,x-u,y+j,2*u+1,1,col);
  }
}
const bark=['#17212a','#362c31','#584036','#855338','#b9814b','#e2b56e'];
const leaves=['#0f2027','#162f30','#244438','#385b3e','#59753e','#819445','#b7b85b','#e6d579'];
const gold=['#20232a','#37322a','#54442c','#805832','#ae7333','#d79d43','#f6cc70','#fff0a0'];
function bush(c,r,x,y,size,p=leaves,shade=0) {
  const a=R(size),b=R(.68*a);
  oval(c,x,y+2,a,b,p[0]);
  // Clumps build up from dark interior to sunlit tips.
  for(let k=0;k<26;k++) {
    const angle=r()*6.28,d=Math.sqrt(r()),dx=cos(angle)*d,dy=sin(angle)*d;
    const X=x+R(dx*a*.82),Y=y+R(dy*b*.88),s=R((.16+r()*.23)*a);
    const v=Math.min(5,Math.max(0,F(2.3-dy*1.9-dx+r()*1.2)-shade));
    oval(c,X,Y,s,R(s*.69),p[v]);
    for(let j=0;j<s*3;j++) {
      const u=R((r()*2-1)*s),w=R((r()*.95-.86)*s);
      if(u*u+w*w>s*s) continue;
      rect(c,X+u,Y+w,1+F(r()*3),1+F(r()*2),p[Math.max(0,v+(r()<.24?-1:w<0?1:0))]);
      if(r()<.22)rect(c,X+u-1,Y+w-1,2,1,p[v+2]);
    }
  }
}
function limb(c,x,y,X,Y,w,p=bark) {
  const n=Math.max(1,R(Math.hypot(X-x,Y-y)));
  for(let j=0;j<=n;j++){
    const t=j/n,a=x+(X-x)*t,b=y+(Y-y)*t,u=Math.max(1,R(w*(1-.64*t)));
    oval(c,a,b,u,u,p[0]);rect(c,a-u+1,b-u+1,u*1.5,u*1.6,p[2]);
    rect(c,a-u+1,b-u+1,Math.ceil(u*.45),u,p[j%9<6?3:4]);
  }
}
function tree(c,r,x,y,h,p=leaves,shade=0) {
  const s=h/95;
  oval(c,x+h*.14,y+1,R(h*.46),R(h*.105),'#0e20266b');
  for(let j=0;j<7;j++)limb(c,x,y-10*s,x+(r()-.5)*48*s,y+r()*7*s,4*s);
  limb(c,x,y,x-3*s,y-42*s,9*s);
  for(let j=0;j<36*s;j++) {
    const a=F(6*s-j/10);
    rect(c,x-a,y-j,Math.max(2,a+1),1,bark[j%11===0?2:3]);
    rect(c,x-a,y-j,1,1,bark[4]);
  }
  for(let j=-1;j<=1;j++) {
    limb(c,x-2*s,y-23*s,x+j*25*s,y-52*s,4*s);
    limb(c,x+j*22*s,y-48*s,x+j*28*s,y-67*s,2*s);
  }
  for(const [a,b,d,l] of [[0,51,28,2],[-26,49,17,1],[25,55,20,1],[-14,64,22,1],[8,66,25,0],[-4,80,17,0]])
    bush(c,r,x+a*s,y-b*s,d*s,p,l+shade);
}
function stone(c,x,y,s){
  oval(c,x,y,s,R(s*.54),'#18282c'); oval(c,x,y-2,s-1,R(s*.48),'#42504a');
  oval(c,x-1,y-3,s-2,R(s*.32),'#788064');rect(c,x-s+2,y-4,s-2,1,'#bbb588');
}
function grass(c,r,x,y,flower=false) {
  const p=flower?'#a5bb60':r()<.5?'#799346':'#49653d';
  for(let i=-2;i<=2;i++){
    const h=1+F(r()*4);
    rect(c,x+i,y-h,1,h,'#394f38');rect(c,x+i,y-h,1,h-1,p);
    if(h>2)rect(c,x+i+Math.sign(i),y-h-1,1,1,p);
  }
  if(flower){rect(c,x-1,y-6,3,2,r()<.42?'#f79a6e':'#fff2b4');rect(c,x,y-6,1,1,'#e4b849');}
}
function pond(c,r,x,y,w,h){
  const water=['#182b2c','#3c4f36','#523f2c','#293f41','#2b5059','#326570','#448391','#5c9ba2','#77b6b2'];
  for(let j=-h-4;j<=h+4;j++)for(let i=-w-5;i<=w+5;i++){
    const a=i/w,b=j/h,d=a*a+b*b+.053*sin(a*13+b*6)+.04*cos(b*15-a*3)+.023*r();
    if(d>1.03) continue;
    const v=d>.98?1:d>.94?2:d>.91?0:d>.84?3:Math.max(3,Math.min(8,F(6.9+b*1.9+a+sin(i*.055+j*.09)*.72+sin(i*.2-j*.24)*.22+r()*.23)));
    rect(c,x+i,y+j,1,1,water[v]);
  }
  for(let j=0;j<50;j++){
    const a=r()*6.28,d=r()*.78;
    rect(c,x+cos(a)*d*w,y+sin(a)*d*h,2+r()*5,1,'#b1e0cb63');
  }
  for(let j=0;j<9;j++){
    const a=r()*6.28,X=x+cos(a)*.65*w,Y=y+sin(a)*.64*h;
    oval(c,X,Y+1,4,2,'#224945');oval(c,X,Y,4,2,'#829b51');rect(c,X-2,Y-2,3,1,'#c7d582');
    if(j%3===0)rect(c,X-1,Y-3,2,2,'#ffc7ab');
  }
  for(let j=0;j<13;j++){
    const a=r()*6.28,X=x+cos(a)*w,Y=y+sin(a)*h;
    if(j%3)grass(c,r,X,Y);else stone(c,X,Y,4+F(6*r()));
  }
}
function glade(w,h,mobile){
  const c=surface(w,h),r=random(102);
  const x=R(w*(mobile ? .5 : .719)),y=R(h*(mobile ? .29 : .48)),s=Math.min(w*.38,h*.29);
  const p=['#142927','#203931','#304937','#425b39','#5b703f','#798a43','#959a50','#b1a75f'];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=(i-x)/s,b=(j-y)/s;
    const noise=cos(i*.04+j*.06)*.7+sin(j*.17+sin(i*.09))* .43+sin(i*.21-j*.11)*.24+r()*.24;
    const d=Math.hypot(a,b);
    let col=p[Math.max(0,Math.min(7,F(7.6-2.9*d+noise)))];
    const path=Math.abs(a+.66*sin(b*2.7)-.92);
    if(path<.16+noise*.05 && d<2.1)col=path<.1?'#987449':'#7d673f';
    rect(c,i,j,1,1,col);
  }
  for(let i=0;i<w*h/125;i++){
    const X=r()*w,Y=r()*h;
    if(r()<.34)grass(c,r,X,Y,r()<.21);else rect(c,X,Y,1+r()*3,1,r()<.5?'#f7d46b42':'#18272c55');
  }
  for(let j=0;j<3;j++)for(let i=-30;i<w+50;i+=32+F(r()*38))
    tree(c,r,i,y-s*(1.26-j*.27)+r()*21,70+r()*80,r()<.22?gold:leaves,2-j);
  pond(c,r,x,y,R(s*.99),R(s*.49));
  for(const [a,b,d] of [[-1.48,.34,1.35],[1.37,.14,1.5],[-1.08,-.35,1.18],[1.09,-.62,1.1],[-1.32,1.35,1.45],[1.47,1.19,1.18]])tree(c,r,x+s*a,y+s*b,d*s,a===-1.08?gold:leaves);
  for(let j=0;j<45;j++){
    const a=r()*6.28,d=.95+r()*.54,X=x+cos(a)*s*d,Y=y+sin(a)*s*d*.76;
    if(Math.abs(X-x)<.52*s && Y>y)continue;
    if(Y<y-s*.4)continue;
    if(j%4===0)stone(c,X,Y,6+F(r()*7));else if(j%3===0)bush(c,r,X,Y,7+r()*13);else grass(c,r,X,Y,true);
  }
  for(let j=0;j<3;j++)for(let i=-10;i<w+35;i+=20+F(r()*24)){
    const Y=h-(2-j)*h*.124+r()*23;
    if(Math.abs(i-x)>s*.99 || Y>y+s*.98)bush(c,r,i,Y,21+r()*28,r()<.1?gold:leaves,j);
  }
  for(let i=0;i<35;i++)grass(c,r,x+(r()-.5)*s*1.4,y+s*(.61+r()*.43),i%4===0);
  return {canvas:c.canvas,x,y,s};
}
let grove;
function title(c,W,H,t){
  const mobile=W<880,scale=Math.max(2,Math.ceil(H/430),Math.ceil(W/780)),w=Math.ceil(W/scale),h=Math.ceil(H/scale);
  if(!grove||grove.canvas.width!==w||grove.canvas.height!==h||grove.mobile!==mobile)
    grove={...glade(w,h,mobile),mobile};
  const {canvas,x,y,s}=grove;
  c.save(); c.setTransform(c.canvas.width/w,0,0,c.canvas.height/h,0,0);c.imageSmoothingEnabled=false;
  season(grove,t);
  c.drawImage(canvas,0,0);
  for(let i=0;i<18&&grove.stage<12;i++){
    const q=sin(t*2.2+i*23);
    if(q>.25)rect(c,x+sin(i*32)*s*.73,y+cos(i*17)*s*.2+q,1+q*4,1,'#c9f7eaae');
  }
  for(let i=0;i<38;i++){
    const X=F((i*157+sin(t*.6+i)*9+w)%w),Y=F((i*53+t*4)%h);
    if(sin(t*1.7+i)>.13){oval(c,X,Y,2,2,'#ffdb6e25');rect(c,X,Y,1,1,'#fff3a3');}
  }
  if(t%32>4&&t%32<26)for(let i=0;i<Math.min(400,(t%32-4)*48,(26-t%32)*66);i++){
    const X=(i*127.7+sin(t+i)*6+w)%w,Y=(i*31+t*(19+i%27))%h;
    rect(c,X,Y,i%4?1:2,i%4?1:2,i%3?'#e6fcffcc':'#c6d7e889');
  }
  if(!mobile){
    c.translate(x,R(y+s*.68));const k=Math.max(1,R(s/46));
    c.scale(k,k);oval(c,0,7,17,3,'#13242699');cat(c,G.CATS.cheese.look,t,false,{mood:'curious'});
  }
  c.restore();
}
// Four colour ramps per coat: top light, fur, markings, socks. Sprites face right.
const coats={
  cheese:'ffdb81 f59a42 c4562d fff2cb',tux:'65657b 393649 232233 fff6de',
  calico:'fffdf0 f9ead2 e58939 fff8ea',mackerel:'c7d0cd 939baa 4e5266 fff9e5',
  russian:'b7d5da 829db3 536079 9ab8ce',fatty:'ffecb1 e7b677 b8814c fff5dd',
  black:'514861 322e42 1b182b 4b4257',siam:'fff2d8 e2c39c 634239 f9e7c2',
  snow:'ffffff eeeff5 b4bed5 ffffff',sphynx:'ffcfc1 e69c90 a9696f f4b6a9',
  kit:'ffe8b8 d9aa79 945b40 fff7df',gold:'fffca0 ffcc30 d58821 fff6ad',
  persian:'ffffff f9f3ea b9adad fffdf6',scottish:'d2cdc3 a09999 675d69 fff7e3',
  bengal:'ffce77 cb7734 71382a ffd795',ragdoll:'fff9f0 efe0cf 786260 fff9eb',
  mainecoon:'deb58d 996543 4b3741 fddbac',abyssinian:'ffc38b cb6942 79352b f5aa6a',
  munchkin:'ffd489 ef9445 a85332 fffff6',tortie:'74575a 42303c da7537 d97b3c',
  silver:'ebebf1 c2cad0 77818c ffffff',cream:'fff4db fbd8ab d99868 fffff2',
  norwegian:'edd3b0 b38c74 654546 fff8dc',bombay:'535269 25263a 11182a 302c40'
};
const face=[
 '##..........##',
 '#f##......##f#',
 '#fpf######fpf#',
 '#fpphhfssfppf#',
 '#ffhfffsfffff#',
 '#ffffffffffff#',
 '#fffeffffffee#',
 '#ffeeffffffee#',
 '#ffeeffwwffee#',
 '#fpfffwnwwffp#',
 '#fwwwwwwwwwww#',
 '.#swwwwwwwww#.',
 '..##########..'
];
const byLook=new Map(),poses=new Map();
function cat(c,look,t=0,moving=false,o={}){
  const id=byLook.get(look)||'cheese',sleep=o.mood==='sleep',happy=o.mood==='happy';
  const phase=F(t*(moving?11:2))%4,blink=sleep||happy||o.hurt>.2||t%3.75>3.55;
  const key=[id,phase,moving,sleep,blink,!!o.attack,o.mood].join(':');
  let img=poses.get(key);
  if(!img){
    const b=surface(34,26),ink='#231d2a';
    const [h,f,s,w]=(coats[id]||coats.cheese).split(' ').map(a=>'#'+a);
    const color={'#':ink,h,f,s,w,p:'#f8877a',e:'#191827',n:'#99434b'};
    const bounce=moving?[0,-1,0,1][phase]:0;
    const sweep=[0,1,0,-1][phase];
    for(let j=0;j<11;j++){
      const X=10-j*.71+sweep*j*.15,Y=16+bounce-(sleep?0:j*.96);
      oval(b,X,Y,2,2,ink);
    }
    for(let j=0;j<11;j++)oval(b,10-j*.71+sweep*j*.15,16+bounce-(sleep?0:j*.96),1,1,j>8?w:j%4<2?s:f);
    const Y=15+bounce;
    oval(b,14,Y,9,6,ink);oval(b,14,Y-1,8,5,h);oval(b,14,Y,8,5,f);
    oval(b,16,Y+3,6,2,w);
    for(let j=0;j<3;j++)rect(b,9+3*j,Y-4,2,3-j%2,s);
    if(id==='calico'||id==='tortie')oval(b,10,Y-1,3,3,'#3c3340');
    for(const [x,d] of [[12,-1],[22,1],[8,1],[18,-1]]){
      const a=x+(moving?sweep*d*2:0),y=sleep?19:id==='munchkin'?20:21+(moving&&sweep*d>0?-2:0);
      rect(b,a-2,y-3,5,5,ink);rect(b,a-1,y-3,3,4,w);rect(b,a-1,y-3,3,2,f);
    }
    rect(b,13,Y+1,10,2,'#be4634');rect(b,18,Y+3,2,2,'#ffcc48');
    const y=sleep?8:4+bounce+(phase===2&&!moving?1:0)-(o.mood==='curious'?1:0),x=14;
    face.forEach((row,j)=>[...row].forEach((v,i)=>{
      if(v==='.'|| (id==='scottish'&&j<2))return;
      if(v==='f'||v==='h'||v==='s'){
        if(id==='calico'&&i<5&&j<7)v='s';
        if(id==='calico'&&i>8&&j<6)return rect(b,x+i,y+j,1,1,'#453744');
        if((id==='siam'||id==='ragdoll')&&(j<4||j>5&&i>3&&i<11))v='s';
        if(id==='tux'&&i>5&&i<9&&j>4)v='w';
      }
      if(v==='e'){
        if(blink&&j!==8)v='f';
        else if(!blink&&j===6)v='e';
        else if(!blink&&j===7&&i%2===1)v='w';
        else if(!blink&&['black','bombay'].includes(id))return rect(b,x+i,y+j,1,1,'#ffcf54');
      }
      rect(b,x+i,y+j,1,1,color[v]);
    }));
    rect(b,x+8,y+9,1,1,ink);
    if(o.attack){oval(b,28,15,4,3,ink);oval(b,28,15,3,2,w);rect(b,30,15,1,1,color.p);}
    img=b.canvas;poses.set(key,img);
  }
  const scale=id==='kit'?1.24:1.55;
  c.imageSmoothingEnabled=false;c.drawImage(img,-17*scale,-14*scale,34*scale*(id==='fatty'?1.14:1),26*scale);
}
// Bake legacy vector poses into limited-colour sprite grids once per animation frame.
function raster(src,w,h){
  const out=surface(w,h),ctx=src.getContext('2d'),a=ctx.getImageData(0,0,src.width,src.height).data;
  const im=out.createImageData(w,h),b=im.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(F((y+.5)*src.height/h)*src.width+F((x+.5)*src.width/w)),j=4*(y*w+x);
    if(a[i+3]<100)continue;
    for(let k=0;k<3;k++) b[j+k]=R(a[i+k]/22)*22+3;
    b[j+3]=255;
  }
  out.putImageData(im,0,0);
  return out.canvas;
}
function pixelArt(fn,dim,grid,animated){
  const cache=new Map();
  return (c,t=0)=>{
    const fr=animated?R(t*12/(Math.PI*2))%12:0;
    if(!cache.has(fr)){
      const b=surface(dim*3,dim*3);b.translate(dim*1.5,dim*1.5);b.scale(3,3);A.pen(b);
      fn(b,fr*Math.PI/6);cache.set(fr,raster(b.canvas,grid,grid));
    }
    c.imageSmoothingEnabled=false;c.drawImage(cache.get(fr),-dim/2,-dim/2,dim,dim);
  };
}
function pine(){
  const b=surface(72,92),r=random(774);
  oval(b,36,81,25,7,'#69849984');
  rect(b,32,54,8,30,'#42363b');rect(b,33,73,3,10,'#935946');
  for(let tier=0;tier<4;tier++){
    const w=30-tier*5,top=44-14*tier;
    for(let j=0;j<w;j++){
      const height=F(j*.95);
      rect(b,36-j,top+height,2*j+1,10,'#16364a');
      for(let x=-j;x<=j;x++) {
        const dy=R(2*sin(x*1.3)+r()*2);
        rect(b,36+x,top+height+dy,1,7,'#426776');
        rect(b,36+x,top+height+dy-1,1,4,'#8fb5c5');
        rect(b,36+x,top+height+dy-2,1,3,x<2?'#f5f8f0':'#c4dce1');
      }
    }
  }
  return b.canvas;
}
function frost(ice){
  const b=surface(130,86),r=random(616);
  for(let j=-39;j<=39;j++){
    const w=R(Math.sqrt(1-j*j/1522)*61+sin(j*.41)+r()*2);
    rect(b,65-w,43+j,2*w,1,ice?'#e6f6ef':'#8daabd');
    if(Math.abs(j)>36)continue;
    rect(b,68-w,43+j,2*w-6,1,ice?j<-19?'#467993':j<4?'#6093ad':'#78b1c6':j<27?'#e7eff4':'#bcd0de');
  }
  for(let i=0;i<50;i++){
    const a=6.28*r(),d=.8*r(),x=65+cos(a)*55*d,y=43+sin(a)*37*d;
    rect(b,x,y,3+r()*8,1,'#ffffff89');
    if(ice && i%6===0)for(let j=0;j<10;j++)rect(b,x-j,y+F(j*.6),3,1,'#bce6e7');
  }
  return b.canvas;
}
function install(){
  for(const [id,obj] of Object.entries(G.CATS))byLook.set(obj.look,id);
  A.drawCat=cat;
  G.room.portrait=portrait;
  const icon=A.icon,icons=new Map();
  A.icon=(c,id)=>{
    if(!icons.has(id))icons.set(id,pixelArt(b=>icon(b,id),40,24,false));
    icons.get(id)(c);
  };
  for(const [id,fn] of Object.entries(A.ART)){
    const large=G.ENEMIES[id]?.boss;
    A.ART[id]=pixelArt(fn,large?180:84,large?90:50,true);
  }
  for(const id of Object.keys(G.STAGES)) A.GROUND[id]=(c,x0,y0,x1,y1)=>ground(c,id,x0,y0,x1,y1);
  const obs=G.MAPS.OBS;
  for(const [id,fn] of Object.entries(obs)){
    const cache=new Map();
    obs[id]=(c,o)=>{
      const variant=id==='stall'?String(o.horiz)+Math.abs(R(o.x/97+o.y/5))%4:id==='dumpster'?F(Math.abs(o.x))%6:'default';
      const w=(o.w||o.r*2)+48,h=(o.h||o.r*2)+48;
      if(!cache.has(variant)){
        const b=surface(w*2,h*2);b.scale(2,2);b.translate(w/2,h/2);
        b.translate(-o.x,-o.y);fn(b,o);
        cache.set(variant,raster(b.canvas,R(w/1.8),R(h/1.8)));
      }
      c.drawImage(cache.get(variant),o.x-w/2,o.y-h/2,w,h);
    };
  }
  const fir=pine(),ice=frost(true),drift=frost(false);
  obs.pine=(c,o)=>c.drawImage(fir,o.x-41,o.y-82,82,105);
  obs.tree=(c,o)=>plant(c,o,false);
  obs.bush=(c,o)=>plant(c,o,true);
  const zone=G.MAPS.zone;
  G.MAPS.zone=(c,z,t)=>{
    if(z.z==='ice'||z.z==='drift'){
      c.drawImage(z.z==='ice'?ice:drift,z.x-z.rx*1.05,z.y-z.ry*1.08,z.rx*2.1,z.ry*2.16);
      return;
    }
    if(z.z!=='water')return zone(c,z,t);
    c.drawImage(lake,z.x-z.rx*1.1,z.y-z.ry*1.2,z.rx*2.2,z.ry*2.4);
  };
}
const tiles=new Map(),plants=[],pondCtx=surface(132,84),lake=pondCtx.canvas;
pond(pondCtx,random(3),66,42,59,34);
function plant(c,o,small){
  const k=F(Math.abs(o.x))%5+(small?5:0);
  if(!plants[k]){
    const b=surface(88,106),r=random(k*193);
    if(small)bush(b,r,44,86,14);else tree(b,r,44,85,79,k===3?gold:leaves);
    plants[k]=b.canvas;
  }
  c.drawImage(plants[k],o.x-64,o.y-104,128,154);
}
const terrain={
  alley:['#475158','#505958','#5b615b','#656960'],
  market:['#66504e','#765a52','#836453','#896c57'],
  roof:['#343855','#404766','#4d5471','#59627c'],
  subway:['#3c535b','#52656a','#63777a','#798784'],
  park:['#28453b','#415e3d','#58723e','#758645'],
  school:['#805d46','#966e4d','#a37b51','#b78b5d'],
  beach:['#a37555','#bf9364','#d1ab77','#dfc189'],
  snow:['#7088a3','#91a8be','#b8cbd6','#d7e4e4']
};
function tile(id,variant) {
  const b=surface(210,210),p=terrain[id],r=random(872*variant+39);
  const urban=['alley','market','roof','subway'].includes(id);
  const w={alley:21,market:15,roof:42,subway:21}[id]||21,h=id==='roof'?21:id==='subway'?21:14;
  rect(b,0,0,210,210,p[1]);
  if(urban) {
    for(let y=0;y<210;y+=h)for(let x=(y/h%2&&id!=='subway'?-F(w/2):0);x<210;x+=w){
      rect(b,x,y,w-1,h-1,p[r()<.83?2:r()<.5?3:1]);
      rect(b,x+1,y,w-3,1,'#fff6ce13');rect(b,x,y+h-2,w-1,1,'#1a20351a');
    }
    if(id==='alley'||id==='market'){
      rect(b,0,0,210,4,'#283938');
      for(let i=0;i<210;i+=14){
        rect(b,i,0,13,2,'#8e8872');rect(b,i,3,13,1,'#35333a');
        if(r()<.65){oval(b,i,8,11,4,'#41533e');grass(b,r,i,9,r()<.2);}
      }
      for(let i=0;i<3;i++)bush(b,r,18+r()*168,12,6+r()*7,leaves,1);
      rect(b,80,168,20,13,'#363c40');rect(b,80,181,20,1,'#83877c');
      for(let x=82;x<100;x+=3)rect(b,x,169,1,10,'#69716c');
    }
    if(id==='alley'){
      // Loose moss follows the edge of the stone path.
      for(let j=0;j<210;j++){
        const band=R(22+12*sin(j*.03)+5*sin(j*.151)+r()*4);
        rect(b,j,0,1,band,'#53613970');
        if(j%4===0)grass(b,r,j,band-r()*14,j%36===0);
      }
      for(let j=0;j<4;j++)bush(b,r,24+F(r()*158),17,6+r()*9,leaves);
      for(let i=0;i<110;i++){
        const x=r()*210,y=r()*210;
        rect(b,x,y,2+F(r()*7),2,r()<.45?'#bbb38529':'#22353535');
      }
    }
    if(id==='subway')for(let i=0;i<210;i+=7)rect(b,i,16,6,5,'#b28d49');
    if(id==='roof')for(let j=0;j<5;j++)rect(b,8,18+j*3,14,2,'#272e45');
  } else {
    // A periodic field keeps adjoining chunks continuous even with different seeds.
    const step=2*Math.PI/210;
    for(let j=0;j<210;j++)for(let i=0;i<210;i++){
      const x=i*step,y=j*step;
      const n=sin(2*x+y+sin(y*2))+.6*sin(3*y-2*x+sin(3*x))+.37*sin(7*y+5*x)+.23*cos(15*x+9*y)+r()*.31;
      const level=n<-1.56?0:n<-.65?1:n<1.21?2:3;
      if(level!==1)rect(b,i,j,1,1,p[level]);
    }
    if(id==='park'){
      for(let j=0;j<210;j++){
        const y=103+sin(j*Math.PI/105)*30;
        rect(b,j,y,1,19+r()*3,'#74653d');rect(b,j,y+3+r()*2,1,12,'#93804b');
      }
      for(let j=0;j<210;j++)grass(b,r,r()*210,r()*210,r()<.09);
    }
    if(id==='beach')for(let i=0;i<18&&grove.stage<12;i++){
      const x=r()*210,y=r()*210;rect(b,x,y,4,2,'#9c7856');rect(b,x,y-1,3,2,'#ffe3ad');
    }
    if(id==='snow')for(let i=0;i<30;i++){
      const x=r()*210,y=r()*210;rect(b,x,y,3,1,'#fff');rect(b,x+1,y-1,1,3,'#fff');
    }
  }
  for(let i=0;i<670;i++){
    const x=r()*210,y=r()*210;
    rect(b,x,y,r()*3+1,1,r()<.5?'#17192d24':'#fff7c925');
    if(i%19===0 && (id==='alley'||id==='park'||id==='market')){
      rect(b,x,y,3,2,'#22293866');rect(b,x,y-1,2,2,r()<.6?'#ada350':'#ab6a39');
    }
  }
  return b.canvas;
}
function ground(c,id,x0,y0,x1,y1){
  c.imageSmoothingEnabled=false;
  for(let j=F(y0/420);j<=F(y1/420);j++)for(let i=F(x0/420);i<=F(x1/420);i++){
    const v=(Math.imul(i,7)^Math.imul(j,13))&3,key=id+v;
    if(!tiles.has(key))tiles.set(key,tile(id,v));
    c.drawImage(tiles.get(key),420*i,420*j,420,420);
  }
}
// Each texel has a fixed snow threshold. Shallow water freezes before the centre.
function season(scene,t){
  const stage=R(24*Math.max(0,Math.min(1,(t%32-6)/9,(30-t%32)/7)));
  if(stage===scene.stage)return;
  const {canvas,x,y,s}=scene,b=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  if(!scene.base){
    scene.base=b.getImageData(0,0,w,h);scene.frame=b.createImageData(w,h);
    scene.stageAt=new Uint8Array(w*h);
    const r=random(15);
    for(let i=0;i<w*h;i++){
      const u=i%w,v=F(i/w),k=i*4,a=scene.base.data;
      const lake=a[k+2]>a[k+1] && a[k+1]>70 && Math.abs(u-x)<s && Math.abs(v-y)<s*.55;
      const depth=Math.hypot((u-x)/s,2*(v-y)/s);
      scene.stageAt[i]=lake?R(9+13*(1-Math.min(1,depth))+r()*2):
        a[k+1]<48 ? 255 : Math.max(1,R(12+(110-a[k+1])*.15+sin(u*.11+v*.08)*2+cos(v*.29)*2+7*r()));
    }
  }
  const a=scene.base.data,d=scene.frame.data;
  d.set(a);
  for(let i=0;i<w*h;i++)if(scene.stageAt[i]<=stage){
    const k=4*i,v=Math.min(238,95+F(a[k+1]*.93));
    d[k]=v-24;d[k+1]=v;d[k+2]=v+16;
  }
  scene.stage=stage;b.putImageData(scene.frame,0,0);
}
// Room coordinates match the furniture and interaction anchors in room.js.
function cabin(c,which){
  const r=random(52);
  c.save(); c.scale(2,2);
  if(which==='out'){
    rect(c,0,0,250,105,'#687d42');
    for(let j=0;j<300;j++)oval(c,r()*250,r()*105,2+F(8*r()),1+F(3*r()),r()<.5?'#7c904b':'#576e3d');
    for(let i=-8;i<275;i+=23)tree(c,r,i,43+r()*12,72+r()*29,r()<.23?gold:leaves);
    for(let i=0;i<250;i+=9){
      rect(c,i,36,7,17,'#754632');rect(c,i+1,36,5,16,'#ab7841');rect(c,i,36,7,2,'#edd68b');
    }
    rect(c,0,44,250,4,'#51392b');rect(c,0,44,250,2,'#bf8650');
    for(let i=0;i<100;i++)grass(c,r,r()*250,52+r()*53,i%5===0);
    c.restore();return;
  }
  rect(c,0,0,250,105,'#422932');
  for(let j=0;j<8;j++)for(let i=-24;i<250;i+=36){
    const x=i+(j%2?8:-12);
    rect(c,x,j*8,35,7,['#885037','#945740','#92503a'][F(r()*3)]);
    rect(c,x,j*8,35,1,'#bd7b4a');
  }
  for(let j=0;j<6;j++)for(let i=-54;i<250;i+=54){
    const x=i+j%3*17;
    rect(c,x,64+j*8,53,7,['#ab6a45','#9b593d','#ad7246'][F(r()*3)]);
    rect(c,x,64+j*8,53,1,'#d68b51');
    for(let k=0;k<5;k++)rect(c,x+r()*34,67+j*8+r()*3,3+r()*14,1,'#74393261');
  }
  rect(c,0,60,250,5,'#492e2c');rect(c,0,60,250,1,'#ffb469');
  for(const i of [5,91,211,242]){rect(c,i,0,6,64,'#48232b');rect(c,i+1,0,3,63,'#70432f');}
  rect(c,17,5,61,37,'#382531');rect(c,20,7,55,31,'#243553');
  oval(c,52,16,5,5,'#ffe6a0');
  for(let i=0;i<35;i++)rect(c,21+r()*51,8+r()*19,1,1,'#ffe0ac');
  for(let i=20;i<75;i+=5){
    const h=6+F(r()*8);rect(c,i,38-h,5,h,'#132135');rect(c,i+1,40-h,1,2,'#ffc872');
  }
  for(const i of [19,46,72])rect(c,i,7,3,32,'#633229');
  rect(c,15,39,65,3,'#e6aa60');
  for(const i of [18,70])for(let j=0;j<31;j++)rect(c,i,j+6,4+R(4*cos(j*.17)),1,'#b43e39');
  rect(c,105,37,46,4,'#3f2830');rect(c,105,37,46,1,'#ebad65');
  for(let i=0;i<4;i++)oval(c,124,30,27-i*5,26-i*5,'#ffb8331f');
  rect(c,118,23,11,14,'#392731');rect(c,119,25,9,10,'#ffac39');rect(c,121,26,5,7,'#fff1a1');
  rect(c,137,31,7,6,'#e79b69');bush(c,r,140,27,6);
  for(let i=0;i<5;i++)bush(c,r,167+i*8,2+i%2*5,8);
  for(let j=0;j<3;j++) {
    rect(c,72,71+j*6,18,5,'#754733');rect(c,73,71+j*6,16,4,'#dda461');
  }
  oval(c,125,88,55,13,'#4e2e32');oval(c,125,87,54,12,'#df9f59');
  oval(c,125,87,51,11,'#863e33');oval(c,125,87,44,9,'#b9573c');
  for(let a=0;a<6.28;a+=.17)rect(c,124+48*cos(a),87+10*sin(a),2,1,'#ffd87c');
  c.restore();
}
function portrait(c,w,h,breed,t,done){
  const b=surface(260,140);
  b.save(); b.translate(0,-5);b.scale(.52,.52);cabin(b,'out');b.restore();
  rect(b,0,48,260,92,'#55362d');
  for(let j=0;j<10;j++){
    rect(b,0,49+j*10,260,9,j%2?'#976346':'#af764c');
    rect(b,0,49+j*10,260,1,'#dfa160');
  }
  for(let i=0;i<2;i++){
    const x=i?198:62;
    rect(b,x,0,8,62,'#392635');rect(b,x+1,0,4,60,'#845036');
    rect(b,x-1,11,10,14,'#5a302b');rect(b,x,12,8,12,'#fbaf46');rect(b,x+2,14,4,8,'#fff2a5');
  }
  oval(b,132,102,76,18,'#593632');oval(b,130,100,76,18,'#e3b46d');oval(b,130,100,70,16,'#933d37');
  b.save();b.translate(129,78);b.scale(2,2);cat(b,G.CATS[breed].look,t,false,{mood:done?'happy':'curious'});b.restore();
  if(done)for(const x of [81,172]){
    const y=R(49+sin(t*3+x)*4);
    for(const d of [-3,3])oval(b,x+d,y,3,3,'#ff8382');
    for(let j=0;j<6;j++)rect(b,x-5+j,y+2+j,11-2*j,1,'#ff8382');
  }
  const k=h/140;
  c.save();c.imageSmoothingEnabled=false;
  c.beginPath();c.rect(0,0,w,h);c.clip();
  const scale=Math.max(k,w/260);
  c.drawImage(b.canvas,(w-260*scale)/2,(h-140*scale)/2,260*scale,140*scale);
  c.restore();
}
G.pixel={install,title,cabin};
})();
