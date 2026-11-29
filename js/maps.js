/* 길냥이 서바이벌 - what makes each map different: its shape, obstacles, ground that changes how you move, and timed events.

   A map may have:
     bounds(t)   the walkable area {x0, x1, y0, y1} (open sides are Infinity); it can move with time (the beach tide)
     spawn(p, dist, ang, B)  where a new enemy appears, so corridors fill from their open ends
     gen(R, x0, y0, S, ch)   obstacles and ground patches for one chunk of the world, from a seeded random R
     fixed       obstacles that are always there (the school goals)
     zoneAt(x, y, t)  ground that covers the whole map (the running track, the surf)
     event       a timed event (the blizzard)
     under(c, x0, y0, x1, y1, t)  drawn over the ground: walls beyond the bounds, the track, the sea
   Obstacles are circles {k, x, y, r} or rectangles {k, x, y, w, h} (centred). Ground patches are {z, x, y, rx, ry}:
   water and drift slow everyone, ice makes the cat slide, track and surf come from zoneAt. */
(() => {
const GN = window.GN, A = GN.art, INK = A.INK || '#3b3442', TAU = Math.PI * 2, CH = 420;
const INF = { x0: -Infinity, x1: Infinity, y0: -Infinity, y1: Infinity };

function hash(s, a, b) { let h = 2166136261; for (const ch of s + ':' + a + ':' + b) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const between = (R, a, b) => a + R() * (b - a);

/* scatter n obstacles of one kind over a chunk, keeping a margin so they stay inside it */
function scatter(R, x0, y0, n, make) { for (let i = 0; i < n; i++) make(between(R, x0 + 50, x0 + CH - 50), between(R, y0 + 50, y0 + CH - 50)); }

const MAPS = {
  alley: {   // the first street: open, with a few dumpsters and bollards to learn walking around things
    gen(R, x0, y0, S, ch) {
      if (R() < 0.55) scatter(R, x0, y0, 1, (x, y) => ch.obs.push({ k: 'dumpster', x, y, w: 70, h: 34 }));
      if (R() < 0.5) scatter(R, x0, y0, 1, (x, y) => { for (let i = 0; i < 3; i++) ch.obs.push({ k: 'bollard', x: x + i * 30, y, r: 9 }); });
    },
  },
  market: {   // a maze of stall blocks: narrow lanes between the counters, so a crowd can corner you
    gen(R, x0, y0, S, ch) {
      // one block of stalls per chunk, offset so the lanes between blocks line up across the market
      const horiz = ((x0 / CH) + (y0 / CH)) % 2 === 0, w = horiz ? 250 : 90, h = horiz ? 90 : 250;
      ch.obs.push({ k: 'stall', x: x0 + CH / 2 + between(R, -30, 30), y: y0 + CH / 2 + between(R, -30, 30), w, h, horiz });
      if (R() < 0.5) scatter(R, x0, y0, 1, (x, y) => ch.obs.push({ k: 'crate', x, y, w: 42, h: 32 }));
    },
  },
  park: {   // trees everywhere and ponds that slow everyone down
    gen(R, x0, y0, S, ch) {
      scatter(R, x0, y0, 2 + (R() < 0.5 ? 1 : 0), (x, y) => ch.obs.push({ k: 'tree', x, y, r: 28 }));
      if (R() < 0.6) scatter(R, x0, y0, 1, (x, y) => ch.obs.push({ k: 'bush', x, y, r: 17 }));
      if (R() < 0.45) { const rx = between(R, 70, 110), ry = rx * 0.62; ch.zones.push({ z: 'water', x: between(R, x0 + rx + 10, x0 + CH - rx - 10), y: between(R, y0 + ry + 10, y0 + CH - ry - 10), rx, ry, seed: R() * 9 }); }
    },
  },
  roof: {   // a closed rooftop: nowhere to run, with air conditioners and water tanks in the way
    bounds: () => ({ x0: -1080, x1: 1080, y0: -780, y1: 780 }),
    spawn(p, dist, ang, B) {
      let x = p.x + Math.cos(ang) * dist, y = p.y + Math.sin(ang) * dist;
      x = Math.max(B.x0 + 24, Math.min(B.x1 - 24, x)); y = Math.max(B.y0 + 24, Math.min(B.y1 - 24, y));
      if (Math.hypot(x - p.x, y - p.y) < 300) { x = p.x < 0 ? B.x1 - 30 : B.x0 + 30; y = B.y0 + 30 + Math.random() * (B.y1 - B.y0 - 60); }   // the far side
      return [x, y];
    },
    gen(R, x0, y0, S, ch) {
      if (R() < 0.6) scatter(R, x0, y0, 1, (x, y) => ch.obs.push({ k: 'aircon', x, y, w: 56, h: 44 }));
      if (R() < 0.3) scatter(R, x0, y0, 1, (x, y) => ch.obs.push({ k: 'tank', x, y, r: 30 }));
    },
    under(c, x0, y0, x1, y1) { parapet(c, x0, y0, x1, y1, -1080, 1080, -780, 780); },
  },
  school: {   // a sports field: run on the track to go faster; goals and cones in the way
    fixed: [{ k: 'goal', x: -780, y: 0, w: 30, h: 110 }, { k: 'goal', x: 780, y: 0, w: 30, h: 110 }],
    zoneAt(x, y) { const q = Math.hypot(x / 560, y / 360), d = Math.abs(q - 1) * 450; return d < 36 ? 'track' : null; },
    gen(R, x0, y0, S, ch) { if (R() < 0.5) scatter(R, x0, y0, 1, (x, y) => { if (Math.abs(Math.hypot(x / 560, y / 360) - 1) * 450 > 70) for (let i = 0; i < 2; i++) ch.obs.push({ k: 'cone', x: x + i * 26, y: y + i * 10, r: 9 }); }); },
    under(c, x0, y0, x1, y1) { track(c); },
  },
  beach: {   // the sea to the north comes in and goes out; the surf slows everyone
    sea: t => -330 + 120 * Math.sin(t / 50 * TAU),
    bounds(t) { return { x0: -Infinity, x1: Infinity, y0: this.sea(t), y1: Infinity }; },
    spawn(p, dist, ang, B) { let x = p.x + Math.cos(ang) * dist, y = p.y + Math.sin(ang) * dist; if (y < B.y0 + 40) y = p.y + Math.abs(y - p.y); return [x, y]; },
    zoneAt(x, y, t) { const s = this.sea(t); return y < s + 120 ? 'surf' : null; },
    gen(R, x0, y0, S, ch) {
      if (R() < 0.55) scatter(R, x0, y0, 1, (x, y) => ch.obs.push({ k: 'parasol', x, y, r: 22 }));
      if (R() < 0.45) scatter(R, x0, y0, 1, (x, y) => ch.obs.push({ k: 'rock', x, y, r: 20 }));
      if (R() < 0.25) scatter(R, x0, y0, 1, (x, y) => ch.obs.push({ k: 'castle', x, y, w: 38, h: 30 }));
    },
    under(c, x0, y0, x1, y1, t) { sea(c, x0, x1, y0, this.sea(t), t); },
  },
  subway: {   // a long platform between the tracks above and below, broken up by rows of pillars
    bounds: () => ({ x0: -Infinity, x1: Infinity, y0: -300, y1: 300 }),
    spawn: (p, dist, ang, B) => [p.x + (Math.cos(ang) >= 0 ? 1 : -1) * dist, B.y0 + 24 + Math.random() * (B.y1 - B.y0 - 48)],
    gen(R, x0, y0, S, ch) {
      if (y0 + CH < -300 || y0 > 300) return;
      for (let x = Math.ceil(x0 / 300) * 300; x < x0 + CH; x += 300) for (const y of [-140, 140]) if (y >= y0 && y < y0 + CH && Math.abs(x) > 150) ch.obs.push({ k: 'pillar', x, y, w: 46, h: 46 });
      for (let x = Math.ceil((x0 - 150) / 300) * 300 + 150; x < x0 + CH; x += 300) if (0 >= y0 && 0 < y0 + CH && Math.abs(x) > 200 && R() < 0.5) ch.obs.push({ k: 'bench', x, y: 0, w: 70, h: 20 });
    },
    under(c, x0, y0, x1, y1) { rails(c, x0, x1, -300, -1, y0); rails(c, x0, x1, 300, 1, y1); },
  },
  snow: {   // slippery ice, deep drifts, snowmen, and a blizzard now and then that hides everything far away
    event: { first: 70, every: 100, dur: 18, name: '눈보라가 몰아친다! 멀리 보이지 않아요' },
    gen(R, x0, y0, S, ch) {
      if (R() < 0.55) scatter(R, x0, y0, 1, (x, y) => ch.obs.push({ k: 'pine', x, y, r: 24 }));
      if (R() < 0.4) scatter(R, x0, y0, 1, (x, y) => ch.obs.push({ k: 'snowman', x, y, r: 18 }));
      const patch = z => { const rx = between(R, 70, 120), ry = rx * 0.6; ch.zones.push({ z, x: between(R, x0 + rx + 10, x0 + CH - rx - 10), y: between(R, y0 + ry + 10, y0 + CH - ry - 10), rx, ry, seed: R() * 9 }); };
      if (R() < 0.5) patch('ice'); if (R() < 0.35) patch('drift');
    },
  },
};

/* chunks of the world are generated once per run and kept */
function chunk(stage, cache, cx, cy) {
  const key = cx + ',' + cy; let ch = cache.get(key); if (ch) return ch;
  ch = { obs: [], zones: [] }; const M = MAPS[stage];
  if (M && M.gen) {
    M.gen(rng(hash(stage, cx, cy)), cx * CH, cy * CH, stage, ch);
    const B = M.bounds ? M.bounds(0) : INF;   // nothing on top of the start, nothing outside fixed walls
    ch.obs = ch.obs.filter(o => Math.hypot(o.x, o.y) > 170 && o.x > B.x0 + 30 && o.x < B.x1 - 30 && (stage === 'beach' || (o.y > B.y0 + 30 && o.y < B.y1 - 30)));
    ch.zones = ch.zones.filter(z => Math.hypot(z.x, z.y) > 120 + z.rx);
  }
  cache.set(key, ch); return ch;
}

/* ───────── drawing: obstacles ───────── */
const OBS = {
  dumpster(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 4, '#4f8a6b'); A.box(c, x - 2, y - 6, o.w + 4, 10, 3, '#3f7358'); A.thin(c, '#2f5a45', 2, () => { for (let i = 1; i < 4; i++) A.line(c, x + i * o.w / 4, y + 8, x + i * o.w / 4, y + o.h - 4); }); },
  bollard(c, o) { A.ell(c, o.x, o.y, o.r, o.r, '#ffd84d'); A.thin(c, INK, 2.4, () => A.line(c, o.x - o.r + 2, o.y, o.x + o.r - 2, o.y)); },
  crate(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 3, '#c08a55'); A.thin(c, '#8a5a32', 1.6, () => { A.line(c, x + 3, y + o.h / 2, x + o.w - 3, y + o.h / 2); }); for (let i = 0; i < 4; i++) A.ell(c, x + 8 + i * 9, y + 6, 4.5, 4.5, i % 2 ? '#ff8a3a' : '#e5484d'); },
  tree(c, o) { A.ell(c, o.x, o.y + 6, o.r * 0.35, o.r * 0.25, '#8a6a4a'); for (const [dx, dy, s, col] of [[0, -6, 1, '#4f9a56'], [-o.r * 0.45, 0, 0.7, '#5aad61'], [o.r * 0.45, 0, 0.7, '#5aad61'], [0, -o.r * 0.45, 0.65, '#6cc26f']]) A.ell(c, o.x + dx, o.y + dy - 4, o.r * s, o.r * s * 0.9, col); A.dot(c, o.x - o.r * 0.3, o.y - o.r * 0.5, 3, '#9be39c'); },
  bush(c, o) { for (const [dx, s] of [[-o.r * 0.5, 0.7], [o.r * 0.5, 0.7], [0, 0.9]]) A.ell(c, o.x + dx, o.y, o.r * s, o.r * s * 0.8, '#5aad61'); },
  aircon(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 4, '#c3c9d6'); A.ell(c, o.x - 6, o.y, 14, 14, '#9aa3b8'); A.thin(c, '#6b7389', 1.6, () => { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; A.line(c, o.x - 6, o.y, o.x - 6 + Math.cos(a) * 11, o.y + Math.sin(a) * 11); } for (let i = 0; i < 3; i++) A.line(c, x + o.w - 16, y + 10 + i * 9, x + o.w - 6, y + 10 + i * 9); }); },
  tank(c, o) { A.ell(c, o.x, o.y, o.r, o.r, '#8fb8d8'); A.ell(c, o.x, o.y, o.r * 0.7, o.r * 0.7, '#a9cbe6'); A.dot(c, o.x - o.r * 0.3, o.y - o.r * 0.3, 4, '#ffffff'); },
  goal(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 2, 'rgba(255,255,255,.35)'); A.thin(c, '#ffffff', 1, () => { for (let i = 1; i < 6; i++) A.line(c, x, y + i * o.h / 6, x + o.w, y + i * o.h / 6); }); A.thin(c, INK, 5, () => { A.line(c, x, y, x + o.w, y); A.line(c, x, y + o.h, x + o.w, y + o.h); A.line(c, o.x < 0 ? x + o.w : x, y, o.x < 0 ? x + o.w : x, y + o.h); }); A.thin(c, '#ffffff', 3, () => { A.line(c, x, y, x + o.w, y); A.line(c, x, y + o.h, x + o.w, y + o.h); A.line(c, o.x < 0 ? x + o.w : x, y, o.x < 0 ? x + o.w : x, y + o.h); }); },
  cone(c, o) { c.beginPath(); c.moveTo(o.x, o.y - o.r * 1.4); c.lineTo(o.x + o.r, o.y + o.r * 0.7); c.lineTo(o.x - o.r, o.y + o.r * 0.7); c.closePath(); c.fillStyle = '#ff8a3a'; c.fill(); c.stroke(); A.thin(c, '#ffffff', 2, () => A.line(c, o.x - o.r * 0.45, o.y, o.x + o.r * 0.45, o.y)); },
  parasol(c, o) { for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(o.x, o.y); c.arc(o.x, o.y, o.r, i / 8 * TAU, (i + 1) / 8 * TAU); c.closePath(); c.fillStyle = i % 2 ? '#ffffff' : '#ff6b6b'; c.fill(); } c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.stroke(); A.dot(c, o.x, o.y, 3, INK); },
  rock(c, o) { A.ell(c, o.x, o.y, o.r, o.r * 0.8, '#9aa3b8'); A.ell(c, o.x - o.r * 0.25, o.y - o.r * 0.2, o.r * 0.45, o.r * 0.3, '#b9c0cf'); },
  castle(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y + 8, o.w, o.h - 8, 2, '#e9cf95'); for (let i = 0; i < 3; i++) A.box(c, x + 2 + i * 13, y, 9, 12, 1.5, '#f2dca8'); },
  stall(c, o) {   // a market stall block: wooden counter, striped awning along its long side, produce on top
    const x = o.x - o.w / 2, y = o.y - o.h / 2, pal = ['#ff6b6b', '#5fb3e6', '#5fd3b3', '#ffb44a'][Math.abs(Math.round(o.x / 97 + o.y / 53)) % 4];
    A.box(c, x, y, o.w, o.h, 5, '#b98458');
    if (o.horiz) { for (let i = 0; i < Math.floor(o.w / 25); i++) { c.fillStyle = i % 2 ? '#ffffff' : pal; c.fillRect(x + 2 + i * 25, y + 2, 25, 18); } c.lineWidth = 1.3; c.strokeStyle = INK; c.strokeRect(x + 2, y + 2, Math.floor(o.w / 25) * 25, 18); for (let i = 0; i < Math.floor(o.w / 26); i++) A.ell(c, x + 16 + i * 26, y + o.h - 26, 7, 7, ['#e5484d', '#ff8a3a', '#ffd84d', '#8fe08a', '#c58ae0'][(i + 2) % 5]); }
    else { for (let i = 0; i < Math.floor(o.h / 25); i++) { c.fillStyle = i % 2 ? '#ffffff' : pal; c.fillRect(x + 2, y + 2 + i * 25, 18, 25); } c.lineWidth = 1.3; c.strokeStyle = INK; c.strokeRect(x + 2, y + 2, 18, Math.floor(o.h / 25) * 25); for (let i = 0; i < Math.floor(o.h / 26); i++) A.ell(c, x + o.w - 26, y + 16 + i * 26, 7, 7, ['#e5484d', '#ff8a3a', '#ffd84d', '#8fe08a', '#c58ae0'][(i + 1) % 5]); }
  },
  pillar(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 3, '#c9d3e6'); A.thin(c, '#9fb0cf', 1.4, () => { for (let i = 1; i < 3; i++) { A.line(c, x + i * o.w / 3, y + 2, x + i * o.w / 3, y + o.h - 2); A.line(c, x + 2, y + i * o.h / 3, x + o.w - 2, y + i * o.h / 3); } }); c.fillStyle = '#ffd84d'; c.fillRect(x + 3, y + o.h / 2 - 3, o.w - 6, 6); },
  bench(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 3, '#c08a55'); A.thin(c, '#8a5a32', 1.4, () => A.line(c, x + 3, o.y, x + o.w - 3, o.y)); },
  pine(c, o) { A.ell(c, o.x, o.y + 6, o.r * 0.3, o.r * 0.2, '#8a6a4a'); for (const [dy, s] of [[4, 1], [-8, 0.75], [-19, 0.5]]) { c.beginPath(); c.moveTo(o.x, o.y + dy - o.r * s * 1.1); c.lineTo(o.x + o.r * s, o.y + dy + o.r * s * 0.3); c.lineTo(o.x - o.r * s, o.y + dy + o.r * s * 0.3); c.closePath(); c.fillStyle = '#3f8a5a'; c.fill(); c.stroke(); } A.thin(c, '#ffffff', 2.4, () => { A.line(c, o.x - o.r * 0.4, o.y - 2, o.x + o.r * 0.2, o.y - 4); A.line(c, o.x - o.r * 0.2, o.y - 15, o.x + o.r * 0.25, o.y - 16); }); },
  snowman(c, o) { A.ell(c, o.x, o.y + 4, o.r, o.r * 0.9, '#f8fbff'); A.ell(c, o.x, o.y - o.r * 0.7, o.r * 0.65, o.r * 0.6, '#ffffff'); A.dot(c, o.x - 3, o.y - o.r * 0.8, 1.5, INK); A.dot(c, o.x + 3, o.y - o.r * 0.8, 1.5, INK); c.beginPath(); c.moveTo(o.x, o.y - o.r * 0.62); c.lineTo(o.x + 7, o.y - o.r * 0.55); c.lineTo(o.x, o.y - o.r * 0.48); c.closePath(); c.fillStyle = '#ff8a3a'; c.fill(); },
};

/* ───────── drawing: ground patches and the parts of a map beyond its edges ───────── */
function zone(c, z, t) {
  const blob = (sc, fill, a) => { c.globalAlpha = a; c.beginPath(); for (let i = 0; i <= 12; i++) { const an = i / 12 * TAU, w = 1 + 0.08 * Math.sin(an * 3 + z.seed); c.lineTo(z.x + Math.cos(an) * z.rx * sc * w, z.y + Math.sin(an) * z.ry * sc * w); } c.closePath(); c.fillStyle = fill; c.fill(); };
  if (z.z === 'water') { blob(1.06, '#5f8f6a', 0.5); blob(1, '#7fb6e6', 0.9); c.globalAlpha = 0.6; c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i / 2 + z.seed) % 1; c.globalAlpha = 0.6 * (1 - k); c.beginPath(); c.ellipse(z.x, z.y, z.rx * k * 0.8, z.ry * k * 0.8, 0, 0, TAU); c.stroke(); } }
  else if (z.z === 'ice') { blob(1, '#cfeaff', 0.85); c.globalAlpha = 0.9; c.strokeStyle = '#ffffff'; c.lineWidth = 2; for (let i = -1; i <= 1; i++) A.line(c, z.x + i * z.rx * 0.35 - 10, z.y - 6 + i * 4, z.x + i * z.rx * 0.35 + 12, z.y - 12 + i * 4); }
  else if (z.z === 'drift') { blob(1, '#f4f8ff', 0.95); blob(0.7, '#ffffff', 1); c.globalAlpha = 0.5; c.strokeStyle = '#c9d6ea'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(z.x, z.y + z.ry * 0.3, z.rx * 0.6, z.ry * 0.25, 0, 0.2, Math.PI - 0.2); c.stroke(); }
  c.globalAlpha = 1;
}
function parapet(c, x0, y0, x1, y1, bx0, bx1, by0, by1) {   // the night sky past the roof edge, and a low wall around it
  c.fillStyle = '#2a2840';
  if (y0 < by0) c.fillRect(x0, y0, x1 - x0, by0 - y0); if (y1 > by1) c.fillRect(x0, by1, x1 - x0, y1 - by1);
  if (x0 < bx0) c.fillRect(x0, y0, bx0 - x0, y1 - y0); if (x1 > bx1) c.fillRect(bx1, y0, x1 - bx1, y1 - y0);
  c.fillStyle = '#ffe9a8'; for (let i = 0; i < 160; i++) { const h = Math.sin(i * 12.9898) * 43758.5453, fx = h - Math.floor(h), g = Math.sin(i * 78.233) * 12345.678, fy = g - Math.floor(g), x = bx0 - 600 + fx * (bx1 - bx0 + 1200), y = by0 - 600 + fy * (by1 - by0 + 1200); if (x < bx0 - 30 || x > bx1 + 30 || y < by0 - 30 || y > by1 + 30) c.fillRect(x, y, 3, 3); }
  c.lineWidth = 16; c.strokeStyle = INK; c.strokeRect(bx0 - 8, by0 - 8, bx1 - bx0 + 16, by1 - by0 + 16); c.lineWidth = 11; c.strokeStyle = '#b9c0cf'; c.strokeRect(bx0 - 8, by0 - 8, bx1 - bx0 + 16, by1 - by0 + 16);
}
function track(c) {   // a red running track around the field
  for (const [k, col, w] of [[1, INK, 78], [1, '#c96a4a', 72]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.ellipse(0, 0, 560 * k, 360 * k, 0, 0, TAU); c.stroke(); }
  c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.85)'; for (const d of [-24, 0, 24]) { c.beginPath(); c.ellipse(0, 0, 560 + d, 360 + d, 0, 0, TAU); c.stroke(); }
}
function sea(c, x0, x1, y0, s, t) {   // deep water past the tide line, with foam that follows the waves
  if (y0 > s + 130) return;
  c.fillStyle = '#4f93c9'; c.fillRect(x0, Math.min(y0, s - 2000), x1 - x0, s - Math.min(y0, s - 2000));
  const g = c.createLinearGradient(0, s, 0, s + 120); g.addColorStop(0, 'rgba(120,190,235,.75)'); g.addColorStop(1, 'rgba(120,190,235,0)'); c.fillStyle = g; c.fillRect(x0, s, x1 - x0, 120);
  c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); for (let x = Math.floor(x0 / 20) * 20; x <= x1 + 20; x += 20) c.lineTo(x, s + Math.sin(x / 60 + t * 2) * 5); c.stroke();
  c.globalAlpha = 0.5; c.lineWidth = 2; c.beginPath(); for (let x = Math.floor(x0 / 20) * 20; x <= x1 + 20; x += 20) c.lineTo(x, s + 40 + Math.sin(x / 45 - t * 1.6) * 6); c.stroke(); c.globalAlpha = 1;
}
function rails(c, x0, x1, edge, dir, far) {   // the track pit beside the platform, with a yellow safety strip on the edge
  const a = Math.min(edge, far), b = Math.max(edge, far); if (b - a < 1) return;
  c.fillStyle = '#34343f'; c.fillRect(x0, a, x1 - x0, b - a);
  c.fillStyle = '#5a4a3a'; for (let x = Math.floor(x0 / 40) * 40; x < x1; x += 40) c.fillRect(x, edge + dir * 40, 10, dir * 120);
  c.strokeStyle = '#a9b0c2'; c.lineWidth = 4; for (const off of [60, 140]) { const y = edge + dir * off; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
  c.fillStyle = '#ffd84d'; c.fillRect(x0, dir < 0 ? edge - 14 : edge, x1 - x0, 14); c.fillStyle = 'rgba(59,52,66,.35)'; for (let x = Math.floor(x0 / 16) * 16; x < x1; x += 16) c.fillRect(x, dir < 0 ? edge - 12 : edge + 2, 3, 10);
}

GN.MAPS = { M: MAPS, CH, INF, chunk, OBS, zone };
})();
