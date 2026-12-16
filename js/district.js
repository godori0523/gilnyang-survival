/* Data and geometry for the second neighbourhood update. All positions in world units. */
(() => {
'use strict';
const GN = window.GN;
GN.BRANCHES = {
  claw: { name:'솜방망이 핵펀치', desc:'가까운 적을 향해 긴 부채꼴로 강타한다. 뒤쪽은 비어요.', set:{dmg:104,cd:0.82,area:1.85} },
  yarn: { name:'거대 털실 공', desc:'커다란 공 두 개가 안팎을 오가며 적을 밀쳐낸다.', set:{dmg:32,amount:2,area:1.65,speed:1.25} },
  tuna: { name:'참치캔 기관포', desc:'가까운 적을 향해 부채꼴로 관통 캔을 연사한다. 동전은 추가로 나오지 않아요.', set:{dmg:65,cd:0.34,area:1.3} },
  purr: { name:'하악 공포 오라', desc:'회복 대신 주기적으로 일반 적을 밀치고 잠시 멈춘다.', set:{dmg:15,area:2.15} }
};
GN.PLACES = [
  {at:110, name:'생선가게', ico:'fishbone', effect:'30초마다 체력 4% 회복'},
  {at:505, name:'상자 창고', ico:'skhide', effect:'피해 1회 방어 · 소모 후 55초에 충전'},
  {at:945, name:'냥이 쉼터', ico:'kitten', effect:'구조 속도 +40% · 동료 피해 +20%'}
];

// Telegraph and impact use the very same circles and finite strips.
const styles = {
  vacuum:['먼지 폭풍','ring'], kingcrab:['집게 협공','pinch'],
  goosebig:['거위 행진','lane'], owlking:['급강하','dive'],
  dodgeball:['튕기는 피구공','bounce'], kraken:['문어발 덮치기','tentacles'],
  turnstile:['승강장 봉쇄','rails'], bigsnowman:['고드름 소나기','ice']
};
const TAU = 2*Math.PI;
function warning(b, p, second) {
  const [name,style] = styles[b.type], areas = [];
  const aim = Math.atan2(p.y-b.y,p.x-b.x) + (second ? Math.PI/2 : 0);
  const circle = (x,y,r,inner=0) => areas.push({x,y,r,inner});
  const offset = (angle,d,r) => circle(p.x+Math.cos(angle)*d,p.y+Math.sin(angle)*d,r);
  const lane = (angle,width,shift=0) => areas.push({angle,width,len:310,
    x:p.x-Math.sin(angle)*shift,y:p.y+Math.cos(angle)*shift});
  switch (style) {
    case 'ring': circle(p.x,p.y,second?135:92,second?68:0); break;
    case 'pinch': offset(aim,60,82); offset(aim,-60,82); break;
    case 'lane': lane(aim,55); if (second) lane(aim+Math.PI/2,35); break;
    case 'dive': circle(p.x,p.y,108); break;
    case 'bounce': for (let i=-1;i<=1;i++) offset(aim,i*133,68); break;
    case 'tentacles': for (let i=0;i<3;i++) offset(aim+i*TAU/3,65,77); break;
    case 'rails': lane(second?Math.PI/2:0,42); lane(second?Math.PI/2:0,36,140); break;
    case 'ice': circle(p.x,p.y,60); for(let i=0;i<4;i++) offset(aim+i*TAU/4,133,45); break;
  }
  const duration = second ? 1.25 : 1.55;
  return {name,style,areas,second,duration,left:duration};
}
function inside(a,p) {
  const x=p.x-a.x, y=p.y-a.y;
  if (a.r) { const d=Math.hypot(x,y); return d>=a.inner && d<=a.r; }
  const c=Math.cos(a.angle), s=Math.sin(a.angle);
  return Math.abs(c*x+s*y)<=a.len && Math.abs(c*y-s*x)<=a.width;
}
function draw(c,w) {
  const progress=1-w.left/w.duration;
  c.save(); c.lineWidth=3;
  for (const a of w.areas) {
    c.save(); c.translate(a.x,a.y); c.beginPath();
    if (a.r) {
      c.arc(0,0,a.r,0,TAU);
      if (a.inner) { c.moveTo(a.inner,0); c.arc(0,0,a.inner,0,TAU,true); }
    } else { c.rotate(a.angle); c.rect(-a.len,-a.width,a.len*2,a.width*2); }
    c.fillStyle='rgba(244,76,57,'+(0.14+progress*0.20)+')'; c.fill('evenodd');
    c.strokeStyle='#742839'; c.lineWidth=6; c.stroke();
    c.strokeStyle='#ffab85'; c.lineWidth=3; c.stroke();
    c.beginPath(); c.strokeStyle='#fff3cb';
    if (a.r) c.arc(0,0,a.r,-Math.PI/2,-Math.PI/2+progress*TAU);
    else { const x=a.len*progress; for(const y of [-a.width,a.width]) { c.moveTo(-x,y); c.lineTo(x,y); } }
    c.stroke(); c.restore();
  }
  c.restore();
}
GN.PATTERNS = {warning,inside,draw};
})();
