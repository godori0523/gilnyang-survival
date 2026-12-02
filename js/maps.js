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
  dumpster: GN.storybookWorld.dumpster,
  bollard: GN.storybookWorld.bollard,
  crate(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 3, '#a78367'); A.thin(c, '#6d544e', 1.6, () => { A.line(c, x + 3, y + o.h / 2, x + o.w - 3, y + o.h / 2); }); for (let i = 0; i < 4; i++) A.ell(c, x + 8 + i * 9, y + 6, 4.5, 4.5, i % 2 ? '#cd9467' : '#bd766b'); },
  tree(c, o) { A.ell(c, o.x, o.y + 6, o.r * 0.35, o.r * 0.25, '#786357'); for (const [dx, dy, s, col] of [[0, -6, 1, '#41665b'], [-o.r * 0.45, 0, 0.7, '#577a64'], [o.r * 0.45, 0, 0.7, '#577a64'], [0, -o.r * 0.45, 0.65, '#6d8a70']]) A.ell(c, o.x + dx, o.y + dy - 4, o.r * s, o.r * s * 0.9, col); A.dot(c, o.x - o.r * 0.3, o.y - o.r * 0.5, 3, '#a3aa82'); },
  bush(c, o) { for (const [dx, s] of [[-o.r * 0.5, 0.7], [o.r * 0.5, 0.7], [0, 0.9]]) A.ell(c, o.x + dx, o.y, o.r * s, o.r * s * 0.8, '#577a64'); },
  aircon(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 4, '#a8b1c7'); A.ell(c, o.x - 6, o.y, 14, 14, '#818ca8'); A.thin(c, '#586483', 1.6, () => { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; A.line(c, o.x - 6, o.y, o.x - 6 + Math.cos(a) * 11, o.y + Math.sin(a) * 11); } for (let i = 0; i < 3; i++) A.line(c, x + o.w - 16, y + 10 + i * 9, x + o.w - 6, y + 10 + i * 9); }); },
  tank(c, o) { A.ell(c, o.x, o.y, o.r, o.r, '#768baa'); A.ell(c, o.x, o.y, o.r * 0.7, o.r * 0.7, '#93a8c5'); A.dot(c, o.x - o.r * 0.3, o.y - o.r * 0.3, 4, '#ecdfcd'); },
  goal(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 2, 'rgba(255,255,255,.35)'); A.thin(c, '#ecdfcd', 1, () => { for (let i = 1; i < 6; i++) A.line(c, x, y + i * o.h / 6, x + o.w, y + i * o.h / 6); }); A.thin(c, INK, 5, () => { A.line(c, x, y, x + o.w, y); A.line(c, x, y + o.h, x + o.w, y + o.h); A.line(c, o.x < 0 ? x + o.w : x, y, o.x < 0 ? x + o.w : x, y + o.h); }); A.thin(c, '#ecdfcd', 3, () => { A.line(c, x, y, x + o.w, y); A.line(c, x, y + o.h, x + o.w, y + o.h); A.line(c, o.x < 0 ? x + o.w : x, y, o.x < 0 ? x + o.w : x, y + o.h); }); },
  cone(c, o) { c.beginPath(); c.moveTo(o.x, o.y - o.r * 1.4); c.lineTo(o.x + o.r, o.y + o.r * 0.7); c.lineTo(o.x - o.r, o.y + o.r * 0.7); c.closePath(); c.fillStyle = '#cd9467'; c.fill(); c.stroke(); A.thin(c, '#ecdfcd', 2, () => A.line(c, o.x - o.r * 0.45, o.y, o.x + o.r * 0.45, o.y)); },
  parasol(c, o) { for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(o.x, o.y); c.arc(o.x, o.y, o.r, i / 8 * TAU, (i + 1) / 8 * TAU); c.closePath(); c.fillStyle = i % 2 ? '#ecdfcd' : '#be7f78'; c.fill(); } c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.stroke(); A.dot(c, o.x, o.y, 3, INK); },
  rock(c, o) { A.ell(c, o.x, o.y, o.r, o.r * 0.8, '#818ca8'); A.ell(c, o.x - o.r * 0.25, o.y - o.r * 0.2, o.r * 0.45, o.r * 0.3, '#b9c0cf'); },
  castle(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y + 8, o.w, o.h - 8, 2, '#b7a183'); for (let i = 0; i < 3; i++) A.box(c, x + 2 + i * 13, y, 9, 12, 1.5, '#c5ae8d'); },
  stall(c, o) {
    const width = o.horiz ? o.w : o.h, depth = o.horiz ? o.h : o.w;
    const shade = ['#a8666d', '#6c919f', '#719384', '#bd9769'][Math.abs(Math.round(o.x / 97 + o.y / 53)) % 4];
    c.save(); c.translate(o.x, o.y);
    if (!o.horiz) c.rotate(Math.PI / 2);
    const x = -width / 2, y = -depth / 2;
    A.box(c, x, y, width, depth, 5, '#685365');
    A.box(c, x + 3, y + 28, width - 6, depth - 33, 3, '#967865');
    c.fillStyle = '#ad8a72'; c.fillRect(x + 5, y + depth - 11, width - 10, 2);
    c.beginPath(); c.rect(x + 3, y + 1, width - 6, 36); c.clip();
    for (let i = 0; i < width / 23; i++) {
      const edge = x + 3 + i * 23;
      c.beginPath(); c.moveTo(edge, y + 2); c.lineTo(edge + 23, y + 2);
      c.lineTo(edge + 21, y + 30); c.quadraticCurveTo(edge + 11, y + 37, edge, y + 31);
      c.closePath(); c.fillStyle = i % 2 ? '#d8c6aa' : shade; c.fill();
      A.thin(c, i % 2 ? '#b6a28f' : '#534759', 1, () => A.line(c, edge + 2, y + 5, edge + 2, y + 29));
    }
    c.restore();

    c.save(); c.translate(o.x, o.y);
    if (!o.horiz) c.rotate(Math.PI / 2);
    const fruit = ['#b9686d', '#d69567', '#c7aa70', '#81977c', '#9e81a1'];
    for (let i = 0; i < width / 44 - 1; i++) {
      const cx = x + 10 + 46 * i, cy = y + depth - 39;
      A.box(c, cx, cy, 35, 23, 2, '#765c59');
      A.box(c, cx + 3, cy + 3, 29, 15, 2, '#57444f');
      for (let j = 0; j < 5; j++) {
        const fx = cx + 7 + (j % 3) * 10, fy = cy + 8 + (j < 3 ? 0 : 5);
        A.ell(c, fx, fy, 4, 3.4, fruit[(i + (j === 2 ? 1 : 0)) % fruit.length]);
        A.dot(c, fx - 0.9, fy - 1.2, 0.7, '#ddbd98');
      }
      c.fillStyle = '#af8b71'; c.fillRect(cx + 3, cy + 18, 29, 1);
    }
    c.restore();
  },
  pillar(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 3, '#a4b2ad'); A.thin(c, '#788f8e', 1.4, () => { for (let i = 1; i < 3; i++) { A.line(c, x + i * o.w / 3, y + 2, x + i * o.w / 3, y + o.h - 2); A.line(c, x + 2, y + i * o.h / 3, x + o.w - 2, y + i * o.h / 3); } }); c.fillStyle = '#d6b273'; c.fillRect(x + 3, y + o.h / 2 - 3, o.w - 6, 6); },
  bench(c, o) { const x = o.x - o.w / 2, y = o.y - o.h / 2; A.box(c, x, y, o.w, o.h, 3, '#a78367'); A.thin(c, '#6d544e', 1.4, () => A.line(c, x + 3, o.y, x + o.w - 3, o.y)); },
  pine(c, o) { A.ell(c, o.x, o.y + 6, o.r * 0.3, o.r * 0.2, '#786357'); for (const [dy, s] of [[4, 1], [-8, 0.75], [-19, 0.5]]) { c.beginPath(); c.moveTo(o.x, o.y + dy - o.r * s * 1.1); c.lineTo(o.x + o.r * s, o.y + dy + o.r * s * 0.3); c.lineTo(o.x - o.r * s, o.y + dy + o.r * s * 0.3); c.closePath(); c.fillStyle = '#536f6e'; c.fill(); c.stroke(); } A.thin(c, '#ecdfcd', 2.4, () => { A.line(c, o.x - o.r * 0.4, o.y - 2, o.x + o.r * 0.2, o.y - 4); A.line(c, o.x - o.r * 0.2, o.y - 15, o.x + o.r * 0.25, o.y - 16); }); },
  snowman(c, o) { A.ell(c, o.x, o.y + 4, o.r, o.r * 0.9, '#e5e6e1'); A.ell(c, o.x, o.y - o.r * 0.7, o.r * 0.65, o.r * 0.6, '#ecdfcd'); A.dot(c, o.x - 3, o.y - o.r * 0.8, 1.5, INK); A.dot(c, o.x + 3, o.y - o.r * 0.8, 1.5, INK); c.beginPath(); c.moveTo(o.x, o.y - o.r * 0.62); c.lineTo(o.x + 7, o.y - o.r * 0.55); c.lineTo(o.x, o.y - o.r * 0.48); c.closePath(); c.fillStyle = '#cd9467'; c.fill(); },
};

/* ───────── drawing: ground patches and the parts of a map beyond its edges ───────── */
function zone(c, z, t) {
  const { x, y, rx, ry, seed } = z;
  const ring = (sx, sy, color, width) => {
    c.beginPath();
    c.ellipse(x, y, rx * sx, ry * sy, 0, 0, TAU);
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  };
  c.save();
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = { water: '#405d72', ice: '#7296b4', drift: '#c9d1dc' }[z.z];
  c.fill();
  if (z.z === 'water') {
    ring(1, 1, '#748d8d', 3);
    ring(0.95, 0.9, '#536e7c', 1.5);
    for (let i = 0; i < 2; i++) {
      const age = (t * 0.32 + i / 2 + seed) % 1;
      const scale = 0.16 + age * 0.78;
      ring(scale, scale, `rgba(173,206,202,${0.5 * (1 - age)})`, 1.15);
    }
  } else if (z.z === 'ice') {
    ring(1, 1, '#bed7e1', 2.5);
    c.strokeStyle = '#bccedc'; c.lineWidth = 1.4; c.lineCap = 'round';
    for (const [i, j, len] of [[-0.48, 0.13, 16], [-0.38, 0.25, 21], [0, -0.1, 34], [.43, 0.15, 18]]) {
      A.line(c, x + rx * i - len / 2, y + ry * j + 5, x + rx * i + len / 2, y + ry * j - 5);
    }
    c.beginPath();
    c.moveTo(x + rx * .22, y - ry * .8); c.lineTo(x + rx * .1, y - ry * .54);
    c.lineTo(x + rx * .25, y - ry * .48); c.lineTo(x + rx * .18, y - ry * .35);
    c.strokeStyle = '#567b9d'; c.stroke();
  } else {
    ring(1, 1, '#a1b0c4', 2);
    c.beginPath(); c.ellipse(x - rx * .12, y + ry * .13, rx * .68, ry * .48, -0.06, .25, Math.PI - .3);
    c.strokeStyle = '#9daec2'; c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.ellipse(x + rx * .12, y - ry * .1, rx * .55, ry * .32, -0.1, Math.PI + .4, TAU - .4);
    c.strokeStyle = '#e0e3e6'; c.lineWidth = 2; c.stroke();
  }
  c.restore();
}
function parapet(c, x0, y0, x1, y1, bx0, bx1, by0, by1) {
  if (x0 > bx0 && x1 < bx1 && y0 > by0 && y1 < by1) return;
  c.save();
  c.beginPath();
  c.rect(x0, y0, x1 - x0, y1 - y0);
  c.rect(bx0, by0, bx1 - bx0, by1 - by0);
  c.clip('evenodd');
  c.fillStyle = '#323549'; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const cell = 134;
  for (let cx = Math.floor(x0 / cell); cx <= x1 / cell; cx++) {
    for (let cy = Math.floor(y0 / cell); cy <= y1 / cell; cy++) {
      const seed = hash('roof', cx, cy);
      if (seed % 5 === 0) continue;
      const x = cx * cell + 8 + seed % 17, y = cy * cell + 9 + (seed >>> 7) % 21;
      const w = 72 + (seed >>> 14) % 24, h = 57 + (seed >>> 20) % 30;
      c.fillStyle = '#272a3d'; c.fillRect(x + 6, y + 8, w + 2, h + 3);
      c.fillStyle = '#3a3d55'; c.fillRect(x, y, w, h);
      c.fillStyle = '#454762'; c.fillRect(x + 3, y + 2, w - 6, 2);
      c.fillStyle = '#2f3349'; c.fillRect(x + 13, y + 14, w * .43, h * .45);
      c.fillStyle = '#826c68';
      for (let j = 0; j < 4; j++) if ((seed >>> j) & 1) c.fillRect(x + 7 + j * 15, y + h - 5, 8, 2);
    }
  }
  c.restore();
  c.lineWidth = 16; c.strokeStyle = '#39374d';
  c.strokeRect(bx0 - 8, by0 - 8, bx1 - bx0 + 16, by1 - by0 + 16);
  c.lineWidth = 9; c.strokeStyle = '#989ab0';
  c.strokeRect(bx0 - 8, by0 - 8, bx1 - bx0 + 16, by1 - by0 + 16);
}
function track(c) {   // the lines belong to the same oval as the run-speed zone
  for (const [color, width] of [[INK, 78], ['#a26b60', 72]]) {
    c.lineWidth = width; c.strokeStyle = color;
    c.beginPath(); c.ellipse(0, 0, 560, 360, 0, 0, TAU); c.stroke();
  }
  for (const offset of [-0.07, -0.023, 0.023, 0.07]) {
    c.lineWidth = 1.6; c.strokeStyle = 'rgba(240,214,179,.69)';
    c.beginPath(); c.ellipse(0, 0, 560 * (1 + offset), 360 * (1 + offset), 0, 0, TAU); c.stroke();
  }
}
function sea(c, x0, x1, y0, shore, t) {
  if (y0 > shore + 130) return;
  const bottom = Math.min(y0, shore);
  c.fillStyle = '#385566'; c.fillRect(x0, bottom, x1 - x0, shore - bottom);
  const wet = c.createLinearGradient(0, shore, 0, shore + 120);
  wet.addColorStop(0, '#698487'); wet.addColorStop(.55, 'rgba(116,146,149,.62)'); wet.addColorStop(1, 'rgba(116,146,149,0)');
  c.fillStyle = wet; c.fillRect(x0, shore, x1 - x0, 120);
  for (const [offset, phase, alpha, width] of [[0, 2, .88, 2.6], [31, -1.6, .42, 1.6], [77, 1.2, .21, 1.3]]) {
    c.beginPath();
    for (let x = Math.floor(x0 / 16) * 16; x <= x1 + 16; x += 16) c.lineTo(x, shore + offset + Math.sin(x / 56 + t * phase) * (offset ? 6 : 3));
    c.strokeStyle = `rgba(223,234,212,${alpha})`; c.lineWidth = width; c.stroke();
  }
  c.strokeStyle = 'rgba(192,219,213,.23)'; c.lineWidth = 1.1;
  c.beginPath();
  for (let x = Math.floor(x0 / 86) * 86; x <= x1 + 86; x += 86) {
    const y = shore - 40 - 13 * Math.sin(x / 100 + t);
    c.moveTo(x, y); c.quadraticCurveTo(x + 16, y - 2, x + 32, y + 1);
  }
  c.stroke();
}
function rails(c, x0, x1, edge, dir, far) {
  if (dir * (far - edge) < 1) return;
  const a = Math.min(edge, far), b = Math.max(edge, far);
  c.fillStyle = '#303843'; c.fillRect(x0, a, x1 - x0, b - a);
  c.fillStyle = '#414651'; c.fillRect(x0, dir < 0 ? edge - 24 : edge, x1 - x0, 24);
  c.fillStyle = '#655557';
  for (let x = Math.floor(x0 / 41) * 41; x < x1; x += 41) c.fillRect(x, edge + dir * 43, 12, dir * 114);
  for (const [offset, color, weight] of [[60, '#8e9d9e', 4], [140, '#8e9d9e', 4], [62, '#bfd0ca', 1], [142, '#bfd0ca', 1]]) {
    const y = edge + dir * offset;
    c.strokeStyle = color; c.lineWidth = weight;
    c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
  }
  const strip = dir < 0 ? edge : edge - 14;
  c.fillStyle = '#b69564'; c.fillRect(x0, strip, x1 - x0, 14);
  c.fillStyle = '#806a55';
  for (let x = Math.floor(x0 / 12) * 12; x < x1; x += 12) {
    c.fillRect(x, strip + 2, 2.5, 4); c.fillRect(x + 6, strip + 8, 2.5, 4);
  }
}

GN.MAPS = { M: MAPS, CH, INF, chunk, OBS, zone };
})();
