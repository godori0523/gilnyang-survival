/* Short walks and the daily challenge. The day rolls over at midnight in Korea. */
(() => {
  const GN=window.GN;
  const day=()=>Math.floor((Date.now()+9*3600000)/86400000);
  function daily(key=day()) {
    const cat=['cheese','calico','tux','mackerel','black','siam','russian'][key%7];
    const skill=['jump','hiss','purr','frenzy'][key%4];
    const weapon=['yarn','tuna','newspaper','ball','purr'].filter(id=>id!==GN.CATS[cat].weapon);
    return {key,date:new Date(key*86400000).toISOString().slice(0,10),cat,skill,
      extra:weapon[key%weapon.length],goal:key%3};
  }
  const missions=['구조 3마리','영역 2곳 확보','동네 사건 2회 성공'];
  function score(g) {
    const s=g.street.stats;
    const met=[g.rescueCount>=3,s.places>=2,s.completed>=2][g.daily.goal];
    return {met,points:g.kills+500*g.bossKills+100*g.rescueCount+200*s.places+(met?1000:0)+(g.won?2000:0)};
  }
  // A dedicated stream keeps level choices independent of frame rate and cosmetic particles.
  function stream(key) {
    let x=key>>>0;
    return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
  }
  GN.WALK={daily,score,stream,missions,places:[26,127,226],
    training:{might:3,armor:2,maxhp:3,move:2,cooldown:3,growth:2,magnet:2,reroll:2,revival:1}};
})();
