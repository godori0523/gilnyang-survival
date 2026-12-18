/* 길냥이 서바이벌 — the hideout room: furniture, where each cat sits, and the adoption portrait.
   Everything is drawn in a fixed 500 x 210 space that the caller scales to the canvas. */
(() => {
'use strict';
const GN = window.GN, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const VW = 500, VH = 210, FLOOR = 128, INK = '#3c2830';
const CREAM = '#fff0d2', AMBER = '#f6bc68', WOOD = '#9c6651';
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');

function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function fillInk(c, fill, lw = 1.3) { c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
function poly(c, fill, ...p) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); fillInk(c, fill); }
function oval(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); fillInk(c, fill); }
function seg(c, col, w, ...p) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
function wash(c, x, y, r, color) {
  const light = c.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color); light.addColorStop(1, 'rgba(255,188,104,0)');
  c.fillStyle = light; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function dots(c, x, y, w, h, count, color) {
  c.fillStyle = color;
  for (let i = 0; i < count; i++) c.fillRect(x + (i * 193.27) % w, y + (i * 73.61) % h, i % 3 === 0 ? 1.4 : 0.75, 0.75);
}
function paw(c, x, y, s, color) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = color;
  for (const [px, py, rx, ry] of [[0, 2, 3.1, 2.4], [-3.5, -1.5, 1, 1.3], [-1.3, -3.1, 1.1, 1.4], [1.3, -3.1, 1.1, 1.4], [3.5, -1.5, 1, 1.3]]) {
    c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, TAU); c.fill();
  }
  c.restore();
}
function lantern(c, x, y, scale = 1) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.beginPath(); c.arc(0, -12, 4.5, Math.PI, 0); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke();
  rr(c, -8, -11, 16, 22, 5); fillInk(c, AMBER, 1.2);
  rr(c, -4.5, -8, 9, 16, 3); c.fillStyle = CREAM; c.fill();
  seg(c, '#a75d3f', 1, -3, -10, -4, -3, -4, 5, -3, 10);
  seg(c, '#a75d3f', 1, 3, -10, 4, -3, 4, 5, 3, 10);
  rr(c, -9, 9, 18, 3.5, 1); fillInk(c, '#70504a', 1);
  c.restore();
}
function blanket(c, x, y, scale = 1) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.beginPath();
  c.moveTo(-36, 2); c.quadraticCurveTo(-25, -16, 0, -13);
  c.quadraticCurveTo(24, -17, 36, 1); c.lineTo(29, 10);
  c.quadraticCurveTo(-4, 16, -34, 10); c.closePath();
  fillInk(c, '#ca9568', 1.1);
  c.save(); c.clip();
  poly(c, '#918e98', -40, -16, -12, -17, -15, -1, -36, -1);
  poly(c, '#e8ba7c', -12, -17, 12, -17, 10, -2, -15, -1);
  poly(c, '#b97c76', 12, -17, 37, -16, 34, -2, 10, -2);
  poly(c, '#b97c76', -36, -1, -15, -1, -12, 13, -40, 12);
  poly(c, '#dca987', -15, -1, 10, -2, 15, 13, -12, 13);
  poly(c, '#82938e', 10, -2, 36, -2, 38, 14, 15, 13);
  c.setLineDash([1.1, 2.7]);
  seg(c, '#f2d3a4', 0.9, -36, 2, -15, 2, 10, 1, 35, 1);
  seg(c, '#f2d3a4', 0.9, -12, -15, -14, -2, -10, 14);
  seg(c, '#f2d3a4', 0.9, 12, -14, 11, -2, 16, 14);
  c.restore();
  c.restore();
}

/* ───────── room shell ───────── */
function shell(c) {
  const plaster = c.createLinearGradient(0, 0, VW, 120);
  plaster.addColorStop(0, '#7d6260'); plaster.addColorStop(0.5, '#b37e66'); plaster.addColorStop(1, '#6b5157');
  c.fillStyle = plaster; c.fillRect(0, 0, VW, FLOOR);
  dots(c, 0, 0, VW, FLOOR, 650, '#f4d7a321');
  dots(c, 0, 0, VW, FLOOR, 210, '#583b4729');
  for (let y = 15; y < 124; y += 15) {
    seg(c, '#583d4329', 1, 0, y, VW, y);
    for (let x = y % 30 ? 24 : 0; x < VW; x += 48) seg(c, '#583d431f', 1, x, y - 15, x, y);
  }
  c.fillStyle = WOOD; c.fillRect(0, FLOOR, VW, VH - FLOOR);
  for (let y = FLOOR, row = 0; y < VH; y += 16, row++) {
    c.fillStyle = row % 2 === 0 ? '#e4ad7c19' : '#5f3b4829'; c.fillRect(0, y, VW, 16);
    seg(c, '#603c4380', 1, 0, y, VW, y);
    for (let x = row % 2 ? 28 : 84; x < VW; x += 123) seg(c, '#653b3d86', 1, x, y, x, y + 16);
  }
  dots(c, 0, FLOOR, VW, VH - FLOOR, 390, '#f3c68b2e');
  rr(c, -3, FLOOR - 6, VW + 6, 9, 2); fillInk(c, '#805650', 1);
  wash(c, 248, 82, 156, '#ffbb6a69');
  wash(c, 270, 152, 142, '#ffbb6a33');

  rr(c, 54, 12, 114, 77, 4); fillInk(c, '#aa7860');
  c.save(); rr(c, 60, 19, 102, 65, 3); c.clip();
  const sky = c.createLinearGradient(0, 19, 0, 84);
  sky.addColorStop(0, '#28324b'); sky.addColorStop(1, '#635b71');
  c.fillStyle = sky; c.fillRect(60, 19, 102, 65);
  oval(c, 127, 35, 9, 9, '#f8dba3');
  dots(c, 60, 21, 102, 37, 19, '#ffe4adab');
  poly(c, '#43425a', 55, 65, 84, 52, 113, 65, 113, 84, 55, 84);
  poly(c, '#4f4a60', 113, 69, 141, 55, 168, 69, 168, 84, 113, 84);
  for (const [x, y] of [[72, 68], [95, 67], [139, 66], [150, 68]]) {
    c.fillStyle = '#eeb26c'; c.fillRect(x, y, 5, 6);
  }
  seg(c, '#a5755e', 2.5, 112, 19, 112, 84);
  c.restore();
  rr(c, 49, 86, 125, 9, 2); fillInk(c, '#b27d5f');
  poly(c, '#a55f61', 54, 15, 74, 15, 69, 47, 60, 65, 52, 61);
  poly(c, '#a55f61', 148, 15, 167, 15, 169, 60, 157, 64, 151, 51);
  seg(c, '#e8ae90', 1, 62, 19, 60, 47, 56, 58);
  seg(c, '#e8ae90', 1, 159, 19, 161, 47, 164, 58);

  // The reused rescue carton and quilt make a resting place even before furniture is bought.
  oval(c, 242, 176, 108, 24, '#aa695e');
  c.save(); c.setLineDash([2, 3]);
  c.beginPath(); c.ellipse(242, 176, 100, 19, 0, 0, TAU); c.strokeStyle = '#e9ac86'; c.lineWidth = 1; c.stroke();
  c.restore();
  poly(c, '#b68059', 168, 130, 199, 127, 214, 139, 181, 142);
  poly(c, '#d7a16a', 168, 130, 181, 142, 181, 162, 168, 155);
  poly(c, '#c08a61', 181, 142, 214, 139, 213, 160, 181, 162);
  seg(c, '#e6bf85', 4, 179, 131, 191, 140);
  paw(c, 198, 150, 1, '#98624e');
  blanket(c, 244, 173);
  rr(c, 221, 91, 58, 8, 3); fillInk(c, '#82584e');
  lantern(c, 237, 76, 1.04);
  oval(c, 260, 87, 6.5, 3.2, '#d59885');
  seg(c, '#736b54', 1.5, 260, 84, 260, 76, 254, 71);
  seg(c, '#9c9463', 2, 260, 78, 265, 72);
  rr(c, 325, 42, 35, 29, 3); fillInk(c, '#9c6755');
  rr(c, 329, 46, 27, 21, 2); fillInk(c, '#d5a480', 1);
  paw(c, 342, 56, 1.65, '#995c58');
}

/* ───────── furniture: each draws itself at its fixed place ───────── */
const FURN_DRAW = {
  plant(c, t) {
    rr(c, 138, 74, 24, 16, 3); fillInk(c, '#c28261');
    for (let i = 0; i < 7; i++) { const x = 141 + i * 3, sw = sin(t * 1.4 + i) * 1.6; seg(c, i % 2 ? '#6e8d73' : '#93a077', 2.2, x, 74, x - 3 + sw + (i - 3) * 1.4, 56 + (i % 3) * 3); }
  },
  tower(c) {
    rr(c, 404, 186, 82, 12, 4); fillInk(c, '#ae8370');
    rr(c, 438, 50, 12, 138, 3); fillInk(c, '#d7af86');
    c.strokeStyle = '#ad8065'; c.lineWidth = 1; c.beginPath(); for (let y = 56; y < 186; y += 6) { c.moveTo(438.5, y); c.lineTo(449.5, y + 3); } c.stroke();
    rr(c, 412, 96, 66, 9, 4); fillInk(c, '#ae8370'); rr(c, 418, 48, 54, 9, 4); fillInk(c, '#ae8370');
    seg(c, INK, 1, 470, 57, 470, 74); oval(c, 470, 77, 4, 4, '#d47d72');
  },
  house(c) {
    poly(c, '#d0a377', 300, 150, 364, 150, 364, 196, 300, 196); poly(c, '#aa765b', 294, 152, 332, 124, 370, 152);
    c.beginPath(); c.arc(332, 176, 12, Math.PI, 0); c.lineTo(344, 196); c.lineTo(320, 196); c.closePath(); fillInk(c, '#4f3640');
    seg(c, '#9d6957', 1, 306, 160, 324, 160); seg(c, '#9d6957', 1, 342, 166, 358, 166);
  },
  scratcher(c) {
    poly(c, '#d0a377', 78, 196, 146, 196, 136, 172, 88, 172);
    c.strokeStyle = '#9d6957'; c.lineWidth = 1; c.beginPath(); for (let x = 92; x < 140; x += 5) { c.moveTo(x, 174); c.lineTo(x - 4 + (x - 112) * 0.2, 194); } c.stroke();
  },
  toy(c, t) {
    rr(c, 20, 176, 26, 22, 4); fillInk(c, '#88a9a7');
    seg(c, INK, 3.4, 30, 178, 56, 104); seg(c, '#eac27b', 2, 30, 178, 56, 104);
    const sx = 66 + sin(t * 2.2) * 8, sy = 148;
    seg(c, INK, 0.8, 56, 104, sx, sy); c.save(); c.translate(sx, sy); c.rotate(sin(t * 2.2) * 0.4);
    c.beginPath(); c.ellipse(0, 6, 4, 9, 0, 0, TAU); fillInk(c, '#cc8986'); seg(c, INK, 0.8, 0, -2, 0, 14); c.restore();
  },
  cushion(c) { c.beginPath(); c.ellipse(250, 178, 40, 12, 0, 0, TAU); fillInk(c, '#938494'); c.beginPath(); c.ellipse(250, 175, 30, 7, 0, 0, TAU); c.fillStyle = '#b8a3a9'; c.fill(); },
  bowl(c) {
    c.beginPath(); c.moveTo(366, 186); c.bezierCurveTo(368, 200, 396, 200, 398, 186); c.closePath(); fillInk(c, '#88a9a7');
    c.beginPath(); c.ellipse(382, 186, 16, 4.5, 0, 0, TAU); fillInk(c, '#bb885e');
    c.fillStyle = '#a47155'; for (const [x, y] of [[376, 185], [382, 187], [388, 185], [379, 184]]) { c.beginPath(); c.arc(x, y, 1.4, 0, TAU); c.fill(); }
  },
};
const BACK_TO_FRONT = ['plant', 'tower', 'house', 'scratcher', 'toy', 'cushion', 'bowl'];

/* ───────── the yard: second space for the hideout ───────── */
function yardShell(c) {
  const g = c.createLinearGradient(0, 0, 0, 108);
  g.addColorStop(0, '#29344d'); g.addColorStop(1, '#737081');
  c.fillStyle = g; c.fillRect(0, 0, VW, 108);
  dots(c, 0, 3, VW, 70, 125, '#dfd7c34f');
  wash(c, 442, 33, 43, '#ffc57a38');
  oval(c, 442, 33, 13, 13, '#f3dba9');
  for (let i = 0; i < 8; i++) {
    const x = i * 71 - 12, y = 58 + (i * 5 % 19);
    const roof = i % 2 ? '#58576b' : '#4b4a60';
    poly(c, roof, x - 3, y, x + 22, y - 16, x + 59, y, x + 58, 107, x, 107);
    seg(c, '#7e7481', 1, x - 2, y, x + 22, y - 16, x + 59, y);
    for (let k = 0; k < 2; k++) {
      c.fillStyle = (i + k) % 3 === 0 ? '#d69561' : '#786c76';
      c.fillRect(x + 14 + k * 24, y + 6, 7, 9);
    }
  }
  // Raised brick wall and stone path under the lanterns.
  c.fillStyle = '#815d62'; c.fillRect(0, 83, VW, 25);
  for (let y = 86; y < 106; y += 9) {
    seg(c, '#a7837a', 0.9, 0, y, VW, y);
    for (let x = y % 2 ? 13 : 3; x < VW; x += 22) seg(c, '#a7837a', 0.75, x, y, x, y + 8);
  }
  rr(c, -2, 81, VW + 4, 5, 1); fillInk(c, '#97716c', 1);
  c.fillStyle = '#536355'; c.fillRect(0, 108, VW, VH - 108);
  for (let i = 0; i < 52; i++) {
    const x = (i * 97.3) % VW, y = 114 + (i * 53.7) % 93;
    seg(c, i % 2 ? '#6e7c60' : '#47584f', 1, x - 3, y, x, y + 2, x + 2, y - 1);
  }
  c.beginPath(); c.moveTo(260, 106); c.bezierCurveTo(147, 134, 357, 160, 213, 210);
  c.lineTo(319, 210); c.bezierCurveTo(407, 165, 228, 137, 303, 106); c.closePath();
  fillInk(c, '#91827d', 0.9);
  for (const [x, y, rx] of [[278, 114, 8], [262, 126, 9], [282, 142, 13], [316, 161, 11], [302, 178, 14], [282, 194, 16], [260, 207, 14]]) {
    oval(c, x, y, rx, 3, '#ac9487');
  }
  dots(c, 0, 110, VW, 100, 520, '#b1af8f29');
  c.beginPath(); c.moveTo(-12, 36); c.quadraticCurveTo(210, 96, 507, 32);
  c.strokeStyle = '#433347'; c.lineWidth = 1.4; c.stroke();
  for (const [x, y] of [[36, 47], [93, 57], [152, 63], [215, 65], [280, 64], [345, 59], [410, 50], [469, 42]]) {
    wash(c, x, y + 7, 21, '#ffb76b66'); lantern(c, x, y + 8, 0.42);
  }
}
const YARD_DRAW = {
  hammock(c, t) {
    rr(c, 22, 60, 12, 128, 3); fillInk(c, '#845e56'); rr(c, 160, 60, 12, 128, 3); fillInk(c, '#845e56');
    c.beginPath(); c.ellipse(28, 54, 30, 22, 0, 0, TAU); fillInk(c, '#738568'); c.beginPath(); c.ellipse(166, 54, 30, 22, 0, 0, TAU); fillInk(c, '#738568');
    const sw = sin(t * 1.2) * 3; c.beginPath(); c.moveTo(34, 104); c.quadraticCurveTo(97, 150 + sw, 160, 104); c.quadraticCurveTo(97, 132 + sw, 34, 104); fillInk(c, '#c5876e');
  },
  cabin(c) {
    poly(c, '#845e56', 328, 128, 372, 96, 416, 128); rr(c, 334, 126, 76, 60, 2); fillInk(c, '#b88a69');
    c.strokeStyle = '#a47155'; c.lineWidth = 1; c.beginPath(); for (let y = 138; y < 186; y += 12) { c.moveTo(334, y); c.lineTo(410, y); } c.stroke();
    c.beginPath(); c.arc(372, 170, 13, Math.PI, 0); c.lineTo(385, 186); c.lineTo(359, 186); c.closePath(); fillInk(c, '#4f3640');
  },
  fountain(c, t) {
    c.beginPath(); c.ellipse(250, 150, 40, 12, 0, 0, TAU); fillInk(c, '#a6a4a3'); c.beginPath(); c.ellipse(250, 148, 32, 8, 0, 0, TAU); c.fillStyle = '#8ea9ae'; c.fill();
    rr(c, 246, 116, 8, 32, 2); fillInk(c, '#a6a4a3');
    c.strokeStyle = '#88a9a7'; c.lineWidth = 2; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(250, 116); c.quadraticCurveTo(250 + k * 18, 96 + sin(t * 4) * 2, 250 + k * 26, 146); c.stroke(); }
  },
  feeder(c) { rr(c, 440, 140, 24, 30, 4); fillInk(c, '#a8c1b9'); c.beginPath(); c.arc(452, 152, 7, 0, TAU); c.fillStyle = '#c39866'; c.fill(); rr(c, 432, 168, 40, 14, 4); fillInk(c, '#88a9a7'); },
  tunnel(c) { c.beginPath(); c.ellipse(120, 186, 46, 16, 0, 0, TAU); fillInk(c, '#938494'); c.beginPath(); c.ellipse(80, 186, 9, 14, 0, 0, TAU); fillInk(c, '#574855'); c.strokeStyle = '#75657b'; c.lineWidth = 1.2; for (const x of [100, 120, 140]) { c.beginPath(); c.ellipse(x, 186, 3, 15, 0, -1.5, 1.5); c.stroke(); } },
  flowerbed(c, t) {
    rr(c, 190, 112, 120, 18, 4); fillInk(c, '#a47155');
    for (let i = 0; i < 9; i++) { const x = 200 + i * 13, col = ['#d59996', '#eac27b', '#fbebcd'][i % 3], sw = sin(t * 2 + i) * 1.4; seg(c, '#8f9c71', 1.6, x, 114, x + sw, 100); for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + sw + cos(k * 1.257) * 3, 98 + sin(k * 1.257) * 3, 2.4, 0, TAU); c.fillStyle = col; c.fill(); } }
  },
  parasol(c) {
    seg(c, INK, 2.6, 400, 70, 404, 150); c.beginPath(); c.moveTo(358, 78); c.quadraticCurveTo(402, 36, 446, 78); c.closePath(); fillInk(c, '#d47d72');
    c.save(); c.clip(); c.fillStyle = '#fbebcd'; c.fillRect(384, 30, 10, 50); c.fillRect(410, 30, 10, 50); c.restore();
    rr(c, 372, 148, 60, 10, 3); fillInk(c, '#dabb96');
  },
};
const YARD_ORDER = ['hammock', 'cabin', 'flowerbed', 'fountain', 'parasol', 'feeder', 'tunnel'];
const SPOTS_OUT = [
  { need: 'hammock', x: 96, y: 118, sleep: true }, { need: 'cabin', x: 372, y: 200 }, { need: 'parasol', x: 400, y: 136 }, { need: 'fountain', x: 214, y: 150 },
  { need: null, x: 60, y: 160 }, { need: null, x: 150, y: 150 }, { need: null, x: 290, y: 168 }, { need: null, x: 470, y: 120 },
  { need: null, x: 196, y: 196 }, { need: null, x: 318, y: 200 }, { need: null, x: 34, y: 200 }, { need: null, x: 470, y: 200 },
  { need: null, x: 250, y: 124 }, { need: null, x: 120, y: 120 }, { need: null, x: 330, y: 140 },
];

/* ───────── where cats sit ───────── */
const SPOTS = [
  { need: 'tower', x: 445, y: 38 }, { need: 'tower', x: 445, y: 86 }, { need: 'cushion', x: 250, y: 168, sleep: true },
  { unless: 'cushion', x: 244, y: 165, sleep: true }, { need: null, x: 86, y: 78 }, { need: 'house', x: 336, y: 194 },
  { need: null, x: 186, y: 182 }, { need: null, x: 204, y: 112 }, { need: null, x: 290, y: 194 }, { need: null, x: 394, y: 160 },
  { need: null, x: 66, y: 160 }, { need: null, x: 128, y: 200 }, { need: null, x: 232, y: 200 }, { need: null, x: 352, y: 146 },
  { need: null, x: 154, y: 148 }, { need: null, x: 476, y: 178 }, { need: null, x: 34, y: 196 }, { need: null, x: 280, y: 148 },
];
function layout(cats, furn, which) {
  const open = (which === 'out' ? SPOTS_OUT : SPOTS).filter(spot => (!spot.need || furn[spot.need]) && (!spot.unless || !furn[spot.unless]));
  return cats.map((cat, i) => ({ cat, spot: open[i % open.length], face: (cat.uid * 7) % 3 ? 1 : -1 }));
}
const pops = [];
function pop(uid,play=false) { pops.push({ uid,play,t:0 }); }

const roomBackdrops = new Map();
function drawBackdrop(c, which) {
  if (!roomBackdrops.has(which)) {
    const canvas = document.createElement('canvas');
    canvas.width = VW * 2; canvas.height = VH * 2;
    const backdrop = canvas.getContext('2d');
    backdrop.scale(2, 2);
    GN.pixel.cabin(backdrop,which);
    roomBackdrops.set(which, canvas);
  }
  c.imageSmoothingEnabled=false;
  c.drawImage(roomBackdrops.get(which), 0, 0, VW, VH);
}

function drawCatResting(c, cat, spot, face, t, selected) {
  const look = GN.CATS[cat.breed].look, seed = (cat.uid * 0.37) % 1, s = 0.95;
  const phase = (t + seed * 11) % 11;
  let mood;
  if (spot.sleep) mood = phase < 8 ? 'sleep' : 'knead';
  else if (selected) mood = 'curious';
  else mood = phase > 8 ? 'groom' : 'happy';
  c.save();
  c.fillStyle = '#35263245'; c.beginPath();
  c.ellipse(spot.x, spot.y + 11, 14, 3.8, 0, 0, TAU); c.fill();
  c.translate(spot.x, spot.y); c.scale(face * s, s);
  GN.art.drawCat(c, look, t + seed * 9, false, { mood });
  c.restore();
  if (mood !== 'sleep' || REDUCED_MOTION.matches) return;
  c.save();
  c.font = '11px GalmuriTitle, sans-serif'; c.fillStyle = '#f3d8ba'; c.textAlign = 'center';
  for (let i = 0; i < 2; i++) {
    const q = (t * 0.36 + i * 0.5) % 1;
    c.globalAlpha = 1 - q;
    c.fillText('z', spot.x + face * (17 + q * 8), spot.y - 14 - q * 15);
  }
  c.restore();
}

function draw(c, cats, furn, t, sel, dt, which = 'in') {
  if (REDUCED_MOTION.matches) t = 0;
  drawBackdrop(c, which);
  if (which === 'out') { for (const id of YARD_ORDER) if (furn[id]) YARD_DRAW[id](c, t); }
  else { for (const id of BACK_TO_FRONT) if (furn[id]) FURN_DRAW[id](c, t); }
  const L = layout(cats, furn, which).sort((a, b) => a.spot.y - b.spot.y);
  for (const { cat, spot, face } of L) {
    drawCatResting(c, cat, spot, face, t, cat.uid === sel);
    if (cat.uid === sel) {
      c.font = '13px GalmuriTitle, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(cat.name).width + 14, by = Math.max(12, spot.y - 34);
      rr(c, spot.x - w / 2, by - 9, w, 18, 8); fillInk(c, CREAM, 1.2); c.fillStyle = INK; c.fillText(cat.name, spot.x, by + 0.5); c.textBaseline = 'alphabetic';
    }
  }
  for (const p of pops) {
    p.t += dt || 0.016; const at = L.find(l => l.cat.uid === p.uid); if (!at) { p.t = 9; continue; }
    const q = p.t / 1.1, travel = REDUCED_MOTION.matches ? 0 : q;
    c.globalAlpha = Math.max(0, 1 - q);
    if (p.play) {
      const x=at.spot.x+Math.cos(travel*10)*24, y=at.spot.y+7-18*Math.abs(Math.sin(travel*10));
      c.save(); c.translate(x,y); c.rotate(travel*12); c.scale(0.55,0.55); GN.art.icon(c,'yarn'); c.restore();
    } else heart(c, at.spot.x + 4, at.spot.y - 30 - travel * 26, 6 + travel * 3);
    c.globalAlpha = 1;
  }
  for (let i = pops.length - 1; i >= 0; i--) if (pops[i].t > 1.1) pops.splice(i, 1);
}
function heart(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.8, y - r * 0.2, x - r * 0.8, y - r * 1.6, x, y - r * 0.5); c.bezierCurveTo(x + r * 0.8, y - r * 1.6, x + r * 1.8, y - r * 0.2, x, y + r); fillInk(c, '#f29486', 1.1); }
function hit(cats, furn, x, y, which = 'in') {
  let best = null, bd = 26 * 26;
  for (const { cat, spot } of layout(cats, furn, which)) { const d = (spot.x + 4 - x) ** 2 + (spot.y - 4 - y) ** 2; if (d < bd) { bd = d; best = cat.uid; } }
  return best;
}

/* the adoption card: a warm doorway, the cat, and floating hearts */
function portrait(c, w, h, breed, t, done) {
  const scale = h / VH;
  const width = w / scale, middle = width / 2;
  if (REDUCED_MOTION.matches) t = 0;
  c.save(); c.scale(scale, scale);
  const wall = c.createLinearGradient(0, 0, width, VH);
  wall.addColorStop(0, '#6a515a'); wall.addColorStop(0.55, '#987060'); wall.addColorStop(1, '#665361');
  c.fillStyle = wall; c.fillRect(0, 0, width, VH);
  dots(c, 0, 0, width, VH, 310, '#f3ce9b31');
  for (let y = 11; y < 175; y += 16) {
    seg(c, '#583e455e', 0.9, 0, y, width, y);
    for (let x = y % 32 > 15 ? 22 : 0; x < width; x += 44) seg(c, '#583e455e', 0.9, x, y - 16, x, y);
  }
  wash(c, middle + 63, 60, 82, '#ffc57c7a');
  c.beginPath(); c.moveTo(middle - 63, 177); c.lineTo(middle - 63, 85);
  c.bezierCurveTo(middle - 63, 11, middle + 63, 11, middle + 63, 85);
  c.lineTo(middle + 63, 177); c.closePath();
  fillInk(c, done ? '#f8c987' : '#75565c', 2);
  seg(c, done ? '#edac66' : '#aa7664', 4, middle - 57, 123, middle - 57, 169);
  seg(c, done ? '#edac66' : '#aa7664', 4, middle + 57, 123, middle + 57, 169);
  if (done) {
    wash(c, middle, 126, 76, '#fff0acb8');
    seg(c, '#b77b58', 1, middle - 49, 138, middle + 49, 138);
    for (const x of [-38, -15, 13, 38]) seg(c, '#bc8557', 1, middle + x * 0.4, 139, middle + x, 174);
  } else {
    rr(c, middle - 42, 73, 84, 56, 18); fillInk(c, '#966860', 1);
    paw(c, middle, 100, 3.3, '#f0b67d');
  }
  lantern(c, middle + 80, 63, 1.1);
  c.fillStyle = '#a47a69'; c.fillRect(0, 177, width, 33);
  seg(c, '#644653', 1.5, 0, 177, width, 177);
  seg(c, '#825e59', 1.1, 0, 196, width, 196);
  seg(c, '#825e59', 1.1, middle + 82, 177, middle + 95, 195);
  seg(c, '#825e59', 1.1, middle - 79, 177, middle - 95, 195);
  oval(c, middle, 177, 66, 13, '#b47d67');
  blanket(c, middle, 177, 1.48);
  if (done) {
    for (let i = 0; i < 4; i++) paw(c, middle - 77 + i * 11, 200 - i * 4, 0.84 - i * 0.1, '#684b53');
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.28 + i / 3) % 1;
      c.globalAlpha = 1 - q;
      heart(c, middle - 37 + i * 37 + sin(t * 2 + i) * 5, 126 - q * 72, 5.1);
    }
    c.globalAlpha = 1;
  }
  c.translate(middle - 3, 143); c.scale(2.55, 2.55);
  GN.art.drawCat(c, GN.CATS[breed].look, t, false, { mood: done ? 'happy' : 'curious' });
  c.restore();
}

GN.room = { VW, VH, draw, hit, pop, portrait };
})();
