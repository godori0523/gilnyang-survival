/* 밤골목 그림책 — paper and paving swatches, painted once per variant and anchored to the world. */
(() => {
const GN = window.GN;
const SIZE = 336, VARIANTS = 5, TAU = Math.PI * 2;
const INK = '#332a34';
const PAL = {
  alley:  { base: '#505267', fleck: '#c3abba', dark: '#272a41', patches: '#64637a' },
  market: { base: '#756678', fleck: '#e4c5a6', dark: '#352c41', patches: '#927781', tiles: [84, 42] },
  park:   { base: '#47645c', fleck: '#b9d1a2', dark: '#213d40', patches: '#62796a' },
  roof:   { base: '#50546e', fleck: '#a9b8d8', dark: '#252741', patches: '#6b7087', tiles: [112, 56] },
  school: { base: '#786c67', fleck: '#e5c6a4', dark: '#433944', patches: '#988174' },
  beach:  { base: '#9a897b', fleck: '#ffe2b7', dark: '#4d4552', patches: '#b19c85' },
  subway: { base: '#718383', fleck: '#c6e0d2', dark: '#354750', patches: '#91a49a', tiles: [56, 56] },
  snow:   { base: '#9eaebf', fleck: '#edf1f3', dark: '#495e7c', patches: '#c3cad8' },
};

function hash(x, y) {
  const n = Math.imul(x ^ 0x82a36531, 0x1b873593) ^ Math.imul(y ^ 0xc2b2ae35, 0x85ebca6b);
  return Math.imul(n ^ (n >>> 16), 0x9e3779b1) >>> 0;
}
const fill = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function oval(c, col, x, y, rx, ry) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = col; c.fill();
}
function line(c, col, width, points) {
  c.beginPath(); c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.strokeStyle = col; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
function box(c, col, x, y, w, h, r = 2, outline = INK) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
  c.fillStyle = col; c.fill();
  if (outline) { c.lineWidth = 1.15; c.strokeStyle = outline; c.stroke(); }
}
function glow(c, x, y, rx, ry, stops) {
  c.save(); c.translate(x, y); c.scale(rx, ry);
  const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  c.fillStyle = gradient; c.fillRect(-1, -1, 2, 2);
  c.restore();
}

const swatches = new Map();
function swatch(stage, variant) {
  const key = stage + variant;
  if (swatches.has(key)) return swatches.get(key);
  const p = PAL[stage], tile = document.createElement('canvas');
  tile.width = tile.height = SIZE;
  const c = tile.getContext('2d');
  fill(c, p.base, 0, 0, SIZE, SIZE);
  if (p.tiles) {
    const [w, h] = p.tiles;
    c.globalAlpha = 0.20;
    for (let y = 0; y < SIZE; y += h) {
      fill(c, p.dark, 0, y, SIZE, 1);
      const offset = stage === 'market' && y / h % 2 ? w / 2 : 0;
      for (let x = offset; x < SIZE; x += w) fill(c, p.dark, x, y, 1, h);
    }
    c.globalAlpha = 0.08;
    for (let y = 0; y < SIZE; y += h) fill(c, p.fleck, 0, y + 1, SIZE, 1);
  }
  for (let i = 0; i < 28; i++) {
    const n = hash(i, variant + stage.charCodeAt(0));
    const x = 22 + n % (SIZE - 44), y = 14 + (n >>> 9) % (SIZE - 28);
    c.globalAlpha = 0.09;
    oval(c, i % 3 ? p.patches : p.dark, x, y, 4 + (n >>> 17) % 17, 2 + (n >>> 22) % 8);
  }
  for (let i = 0; i < 2600; i++) {
    const n = hash(i, variant * 13 + stage.charCodeAt(1)), x = n % SIZE, y = (n >>> 10) % SIZE;
    c.globalAlpha = 0.07 + ((n >>> 25) % 9) * 0.008;
    fill(c, i % 2 ? p.fleck : p.dark, x, y, 1 + i % 2, 1);
  }
  c.globalAlpha = 1;
  swatches.set(key, tile);
  return tile;
}

function surface(c, stage, x0, y0, x1, y1) {
  for (let tx = Math.floor(x0 / SIZE); tx <= Math.floor(x1 / SIZE); tx++) {
    for (let ty = Math.floor(y0 / SIZE); ty <= Math.floor(y1 / SIZE); ty++) {
      c.drawImage(swatch(stage, hash(tx, ty) % VARIANTS), tx * SIZE, ty * SIZE);
    }
  }
}

function rows(y0, y1, interval, offset, margin, draw) {
  for (let i = Math.ceil((y0 - margin - offset) / interval); i <= Math.floor((y1 + margin - offset) / interval); i++) draw(i * interval + offset, i);
}
function marks(c, x0, y0, x1, y1, cell, draw) {
  for (let ix = Math.floor((x0 - 32) / cell); ix <= Math.floor((x1 + 32) / cell); ix++) {
    for (let iy = Math.floor((y0 - 32) / cell); iy <= Math.floor((y1 + 32) / cell); iy++) {
      const h = hash(ix, iy);
      draw(c, ix * cell + 27 + h % (cell - 54), iy * cell + 27 + (h >>> 11) % (cell - 54), h);
    }
  }
}

function paws(c, x, y, color, seed) {
  c.save(); c.translate(x, y); c.rotate((seed % 5 - 2) * 0.45);
  for (const [dx, dy] of [[0, 0], [12, -19], [-4, -36]]) {
    oval(c, color, dx, dy, 4.2, 3);
    for (const [a, b] of [[-4, -2], [-2, -5.3], [2, -5.3], [4, -2]]) oval(c, color, dx + a, dy + b, 1.5, 1.7);
  }
  c.restore();
}

function manhole(c, x, y) {
  oval(c, '#3e4155', x, y, 21, 16);
  oval(c, '#666578', x, y - 1, 19, 14);
  oval(c, '#4c4d64', x, y - 1, 16.2, 11.8);
  for (let i = -2; i <= 2; i++) {
    const z = i * 5;
    line(c, '#383b50', 1.6, [x + z, y - 6, x + z + 4, y + 5]);
    if (i < 2) line(c, '#707081', 1, [x - 10, y + z, x + 10, y + z]);
  }
}

function chalk(c, x, y) {
  const col = 'rgba(203,179,177,.30)';
  c.beginPath(); c.moveTo(x - 13, y - 2); c.lineTo(x - 13, y - 13); c.lineTo(x - 4, y - 8);
  c.quadraticCurveTo(x, y - 9, x + 4, y - 8); c.lineTo(x + 12, y - 13); c.lineTo(x + 13, y - 3);
  c.bezierCurveTo(x + 22, y + 14, x - 22, y + 14, x - 13, y - 2);
  c.strokeStyle = col; c.lineWidth = 1.6; c.stroke();
  oval(c, col, x - 5, y, 1.2, 1.5); oval(c, col, x + 5, y, 1.2, 1.5);
  for (const side of [-1, 1]) line(c, col, 1.4, [x + side * 17, y + 4, x + side * 22, y + 2]);
}

function paving(c, x0, x1, y, row) {
  const start = Math.floor(x0 / 42);
  fill(c, '#575260', x0, y - 65, x1 - x0, 98);
  fill(c, '#484857', x0, y + 33, x1 - x0, 7);
  fill(c, '#635d6b', x0, y - 67, x1 - x0, 2);
  for (let i = start - 1; i <= x1 / 42; i++) {
    const x = i * 42, h = hash(i, row);
    fill(c, ['#6a6270', '#6f6573', '#716675', '#675e6e'][h & 3], x, y - 18, 40, 18);
    fill(c, ['#686675', '#706a7a', '#746c7b', '#756e7d'][h >>> 2 & 3], x + 20, y + 2, 40, 18);
    fill(c, '#837680', x, y + 21, 40, 5);
    fill(c, '#605a68', x, y + 27, 40, 8);
    for (let j = 0; j < 3; j++) {
      const shade = ['#5c5262', '#615465', '#65586a', '#5d5564'][(h >>> (j * 2 + 12)) & 3];
      fill(c, shade, x + (j % 2) * 19, y - 64 + j * 15, 40, 14);
    }
    if (h % 6 === 0) {
      box(c, '#4a465a', x + 10, y + 18, 17, 9, 1, '#595261');
      for (let j = 0; j < 4; j++) fill(c, '#36374a', x + 12 + j * 4, y + 20, 1.5, 5);
    }
  }
  for (let i = Math.floor((x0 - 155) / 520); i <= Math.ceil((x1 + 155) / 520); i++) {
    const x = i * 520 + (hash(i, row) % 160) - 80;
    glow(c, x, y + 65, 172, 155, [[0, 'rgba(240,174,97,.24)'], [.45, 'rgba(237,158,89,.12)'], [1, 'rgba(237,158,89,0)']]);
  }
}

function repair(c, x, y, h) {
  c.save(); c.translate(x, y); c.rotate((h % 9 - 4) * 0.13);
  c.beginPath(); c.moveTo(-48, -11); c.lineTo(-31, -15); c.lineTo(-29, -13);
  c.lineTo(20, -13); c.lineTo(45, -8); c.lineTo(48, 6); c.lineTo(23, 9);
  c.lineTo(-14, 10); c.lineTo(-17, 8); c.lineTo(-46, 11); c.closePath();
  c.fillStyle = 'rgba(115,107,121,.23)'; c.fill();
  line(c, 'rgba(167,151,152,.14)', 1, [-43, -10, -31, -13, 20, -12, 43, -7]);
  c.restore();
}

const HOUSE_SPAN = 344, HOUSE_HEIGHT = 197;
const houses = new Map();
function house(variant) {
  if (houses.has(variant)) return houses.get(variant);
  const tile = document.createElement('canvas');
  tile.width = HOUSE_SPAN; tile.height = HOUSE_HEIGHT;
  const c = tile.getContext('2d'), x = 16, y = 26, w = 305;
  const brick = [
    ['#634b58', '#785762', '#805d66', '#6e515e'],
    ['#4c4e61', '#5e5c70', '#626074', '#51596c'],
    ['#5f4c59', '#77575e', '#805b5d', '#694e5b'],
  ][variant];
  glow(c, 74, 149, 70, 44, [[0, 'rgba(236,170,105,.31)'], [.47, 'rgba(234,167,106,.13)'], [1, 'rgba(234,167,106,0)']]);
  glow(c, 255, 151, 81, 44, [[0, 'rgba(231,163,106,.24)'], [1, 'rgba(231,163,106,0)']]);
  box(c, '#423e4e', x + 3, y + 5, w + 1, 109, 4, null);
  box(c, brick[0], x, y, w, 102, 2, '#483742');
  for (let row = 0; row < 7; row++) {
    for (let i = -15 * (row % 2); i < w - 2; i += 29) {
      const a = Math.max(2, i + 2), b = Math.min(w - 2, i + 30);
      const ink = hash(i, row + variant * 9);
      fill(c, brick[ink % brick.length], x + a, y + 5 + row * 12, b - a, 11);
      if (ink % 5 === 0) fill(c, 'rgba(224,166,145,.10)', x + a, y + 6 + row * 12, Math.max(0, b - a - 2), 1);
    }
  }
  fill(c, '#615667', x + 1, y + 89, w - 2, 12);
  for (let i = 10; i < w - 10; i += 28) fill(c, '#51495a', x + i, y + 90, 1, 11);
  box(c, '#524353', x - 3, y - 4, w + 6, 10, 2, '#443644');
  fill(c, brick[2], x - 1, y - 3, w + 2, 3);
  for (let i = 0; i < 9; i++) line(c, '#665364', 1, [x + 11 + i * 32, y - 3, x + 8 + i * 32, y + 3]);

  const door = variant === 1 ? 191 : 117;
  box(c, '#424050', door - 4, 66, 52, 69, 3);
  box(c, '#3e505d', door, 70, 43, 61, 2, '#334350');
  for (let i = 0; i < 7; i++) fill(c, i % 2 ? '#4a5d68' : '#566571', door + 3 + i * 5.3, 73, 1.5, 55);
  fill(c, '#bd9e77', door + 35, 101, 3, 2);
  box(c, '#867986', door - 8, 129, 57, 8, 2, '#514756');
  box(c, '#6c6273', door - 10, 137, 62, 5, 1.5, '#514756');
  fill(c, '#a6999b', door - 7, 130, 56, 1);
  for (let i = 0; i < 4; i++) fill(c, '#6e6173', door + 3 + i * 11, 131, 1, 5);
  box(c, '#645966', door + 2, 56, 40, 8, 2);
  fill(c, '#aa8b86', door + 7, 59, 22, 1);

  for (const win of [49, variant === 1 ? 124 : 238]) {
    box(c, '#423847', win - 2, 58, 51, 37, 2);
    fill(c, '#d49b69', win + 1, 60, 45, 31);
    fill(c, '#e4b77e', win + 2, 62, 43, 16);
    fill(c, '#edce8c', win + 3, 64, 41, 13);
    fill(c, '#675261', win + 22, 60, 3, 31);
    fill(c, '#675261', win + 1, 73, 45, 2);
    box(c, '#8b7880', win - 6, 92, 60, 5, 1, '#574957');
    fill(c, '#a8918e', win - 4, 93, 56, 1);
    if (variant === 1) planter(c, win + 22, 101, '#727f65');
  }

  const pipe = variant === 1 ? [295, 44, 295, 97, 270, 97, 270, 114] : [188, 30, 188, 70, 209, 70, 209, 105];
  line(c, '#4a3441', 6, pipe);
  line(c, '#c79a5c', 3.7, pipe);
  line(c, '#e1b770', 1.6, pipe.map((n, i) => i % 2 ? n - 0.5 : n - 0.6));
  const meterX = pipe[6], meterY = pipe[7];
  box(c, '#a7897e', meterX - 6, meterY - 5, 20, 15, 2, '#624b54');
  fill(c, '#625260', meterX - 2, meterY - 2, 11, 4);
  fill(c, '#cab8a2', meterX - 1, meterY - 1, 9, 2);
  fill(c, '#836a70', pipe[0] - 4, pipe[1] + 21, 8, 3);

  if (variant === 0) {
    box(c, '#4a5558', x + 15, 121, 63, 22, 3, '#3c3744');
    fill(c, '#3e4d56', x + 17, 123, 59, 8);
    planter(c, x + 33, 130, '#899171'); planter(c, x + 56, 132, '#788969');
  } else if (variant === 1) {
    box(c, '#694d5e', 44, 115, 34, 23, 2);
    line(c, '#937269', 1.5, [46, 121, 75, 121, 75, 132, 46, 132]);
    box(c, '#4e6263', 51, 101, 31, 20, 2);
    for (let i = 0; i < 5; i++) fill(c, '#77817e', 56 + i * 4.3, 106, 1.8, 9);
  } else {
    for (const [dx, dy, shade] of [[26, 124, '#75836a'], [45, 130, '#7c8869'], [65, 128, '#697d68']]) planter(c, dx, dy, shade);
  }
  houses.set(variant, tile);
  return tile;
}

function housesAlong(c, x0, y0, x1, y1, y, row) {
  const top = y - 172;
  if (top + HOUSE_HEIGHT < y0 || top > y1) return;
  const camx = (x0 + x1) / 2, camy = (y0 + y1) / 2;
  for (let i = Math.floor((x0 + 108) / HOUSE_SPAN); i <= Math.floor((x1 + 108) / HOUSE_SPAN); i++) {
    const x = i * HOUSE_SPAN - 108;
    const nearX = Math.max(x + 12 - camx, camx - x - HOUSE_SPAN + 16, 0);
    const nearY = Math.max(top + 17 - camy, camy - top - 160, 0);
    // The buildings are painted scenery and gently recede when a cat walks over their projection.
    const fade = Math.min(1, Math.hypot(nearX, nearY) / 55);
    c.globalAlpha = 0.24 + 0.76 * fade;
    c.drawImage(house(hash(i, row) % 3), x, top);
  }
  c.globalAlpha = 1;
}

const DECOR = {
  alley(c, x0, y0, x1, y1) {
    rows(y0, y1, 660, -245, 220, (y, row) => {
      paving(c, x0, x1, y, row);
      housesAlong(c, x0, y0, x1, y1, y, row);
    });
    marks(c, x0, y0, x1, y1, 185, (p, x, y, h) => {
      switch (h % 8) {
      case 0: manhole(p, x, y); break;
      case 1: chalk(p, x, y); break;
      case 2: paws(p, x, y, 'rgba(212,178,171,.17)', h); break;
      case 3: line(p, 'rgba(41,44,62,.40)', 1.2, [x - 21, y - 4, x - 10, y - 2, x - 4, y + 5, x + 4, y + 3, x + 18, y + 7]); break;
      case 4: repair(p, x, y, h); break;
      default: break;
      }
    });
  },
  market(c, x0, y0, x1, y1) {
    marks(c, x0, y0, x1, y1, 220, (p, x, y, h) => {
      if (h % 3 === 0) {
        glow(p, x, y, 105, 66, [[0, 'rgba(246,190,117,.18)'], [1, 'rgba(246,190,117,0)']]);
        line(p, 'rgba(236,206,171,.33)', 1.6, [x - 20, y + 8, x + 12, y + 8, x + 5, y + 3]);
      }
    });
  },
  park(c, x0, y0, x1, y1) {
    rows(y0, y1, 690, 122, 54, y => {
      fill(c, '#6b756c', x0, y - 43, x1 - x0, 86);
      fill(c, '#5b6b66', x0, y - 45, x1 - x0, 3); fill(c, '#7f8274', x0, y + 39, x1 - x0, 2);
      for (let x = Math.floor(x0 / 76) * 76; x <= x1; x += 76) fill(c, 'rgba(58,72,68,.24)', x, y - 40, 1, 79);
    });
    marks(c, x0, y0, x1, y1, 120, (p, x, y, h) => {
      if (h % 3 === 0) {
        for (let i = 0; i < 3; i++) line(p, '#5d7b68', 1.3, [x + i * 5, y + 5, x + i * 3 - 3, y - 2 - i]);
      }
      if (h % 11 === 0) paws(p, x, y, 'rgba(188,203,155,.20)', h);
    });
  },
  roof(c, x0, y0, x1, y1) {
    marks(c, x0, y0, x1, y1, 210, (p, x, y, h) => {
      if (h % 3 === 0) {
        oval(p, '#484e69', x, y, 28, 10);
        line(p, '#787d99', 1, [x - 13, y + 2, x + 9, y, x + 15, y - 3]);
      }
    });
  },
  school(c, x0, y0, x1, y1) {
    c.strokeStyle = 'rgba(218,207,180,.27)'; c.lineWidth = 1.5;
    c.strokeRect(-398, -159, 796, 318);
    c.beginPath(); c.ellipse(0, 0, 62, 43, 0, 0, TAU); c.stroke();
    line(c, 'rgba(218,207,180,.27)', 1.5, [0, -159, 0, 159]);
    marks(c, x0, y0, x1, y1, 142, (p, x, y, h) => {
      if (h % 4 === 0) line(p, '#8f786d', 1.4, [x - 9, y + 1, x, y - 1, x + 8, y + 1]);
    });
  },
  beach(c, x0, y0, x1, y1) {
    marks(c, x0, y0, x1, y1, 142, (p, x, y, h) => {
      if (h % 3 === 0) {
        p.beginPath(); p.ellipse(x, y, 15, 5, -0.15, 3.5, 5.9);
        p.strokeStyle = '#b2a08a'; p.lineWidth = 1.2; p.stroke();
      }
      if (h % 7 === 0) paws(p, x, y, 'rgba(70,57,55,.16)', h);
    });
  },
  subway(c, x0, y0, x1, y1) {
    for (let i = Math.floor((x0 - 240) / 408); i <= Math.floor((x1 + 240) / 408); i++) {
      glow(c, i * 408 + 80, -92, 195, 167, [[0, 'rgba(189,255,221,.20)'], [1, 'rgba(190,252,219,0)']]);
      fill(c, 'rgba(221,240,219,.21)', i * 408 + 24, -96, 80, 3);
      fill(c, 'rgba(221,240,219,.13)', i * 408 + 24, -91, 52, 2);
    }
  },
  snow(c, x0, y0, x1, y1) {
    rows(y0, y1, 720, -220, 38, y => {
      fill(c, '#92a3b7', x0, y - 29, x1 - x0, 58);
      fill(c, '#aab7c8', x0, y - 19, x1 - x0, 6); fill(c, '#aab7c8', x0, y + 15, x1 - x0, 5);
    });
    marks(c, x0, y0, x1, y1, 146, (p, x, y, h) => {
      if (h % 4 === 0) paws(p, x, y, 'rgba(73,95,127,.26)', h);
      if (h % 12 === 0) oval(p, '#aab8c9', x, y, 18, 7);
    });
  },
};

for (const stage of Object.keys(PAL)) {
  GN.art.GROUND[stage] = (c, x0, y0, x1, y1) => {
    c.save();
    surface(c, stage, x0, y0, x1, y1);
    DECOR[stage](c, x0, y0, x1, y1);
    c.restore();
  };
}

// Alley props keep their original map footprints, including the narrow curbside bins.
function planter(c, x, y, hue) {
  box(c, '#564858', x - 10, y - 2, 20, 10, 2);
  fill(c, '#302b38', x - 9, y - 2, 18, 3);
  for (const [dx, dy, r] of [[-6, -3, 4], [-2, -7, 4], [4, -4, 5], [7, -2, 3]]) {
    oval(c, hue, x + dx, y + dy, r, r * 0.64);
    line(c, '#899470', 0.7, [x + dx - 1, y + dy, x + dx + 2, y + dy - 1]);
  }
}
function lamp(c, x, y) {
  glow(c, x - 17, y - 4, 129, 104, [[0, 'rgba(249,186,98,.29)'], [.44, 'rgba(246,177,93,.12)'], [1, 'rgba(237,156,91,0)']]);
  const pole = [x + 7, y + 4, x + 7, y - 49, x + 2, y - 57, x - 10, y - 58, x - 17, y - 53, x - 18, y - 47];
  line(c, '#362936', 6.7, pole);
  line(c, '#73606a', 3.3, pole);
  line(c, '#a38883', 1.2, [x + 6, y - 1, x + 6, y - 51, x + 1, y - 56]);
  box(c, '#4e424e', x + 3, y - 4, 8, 13, 1.8);
  oval(c, '#ffbd76', x - 18, y - 39, 7, 5);
  oval(c, '#ffe5a0', x - 18, y - 40, 5, 3.5);
  c.beginPath(); c.moveTo(x - 29, y - 41);
  c.quadraticCurveTo(x - 24, y - 46, x - 22, y - 49);
  c.quadraticCurveTo(x - 18, y - 52, x - 14, y - 49);
  c.quadraticCurveTo(x - 11, y - 44, x - 7, y - 41);
  c.quadraticCurveTo(x - 18, y - 37, x - 29, y - 41);
  c.fillStyle = '#4b3d4a'; c.strokeStyle = INK; c.lineWidth = 1.25; c.fill(); c.stroke();
  line(c, '#7d636b', 1.3, [x - 24, y - 43, x - 19, y - 44, x - 14, y - 45]);
}

function frontage(c, o, lit, door) {
  const x = o.x - o.w / 2, y = o.y - o.h / 2, w = o.w, h = o.h;
  c.save();
  glow(c, x + w * .33, y + 27, 105, 66, [[0, 'rgba(236,168,94,.24)'], [.42, 'rgba(237,156,91,.07)'], [1, 'rgba(237,156,91,0)']]);
  box(c, '#564354', x, y - 24, w, h + 22, 2);
  for (let j = 0; j < 6; j++) {
    const brickY = y - 22 + j * 8;
    for (let i = -7 * (j % 2); i < w - 3; i += 14) {
      const brickX = Math.max(2, i + 2);
      const bw = Math.min(w - 2, i + 15) - brickX;
      const tone = ['#73525b', '#6f4d59', '#7c565e', '#6c4a57'][hash(i, j) & 3];
      fill(c, tone, x + brickX, brickY, bw, 7);
      if (hash(i, j) % 5 === 0) fill(c, '#885f64', x + brickX + 1, brickY + 1, Math.max(0, bw - 3), 1);
    }
  }
  fill(c, '#594855', x + 1, y + h - 10, w - 2, 7);
  box(c, '#875f67', x - 1, y - 26, w + 2, 5, 2);
  fill(c, '#a77677', x + 1, y - 25, w - 2, 1);
  if (door) {
    box(c, '#374551', x + 8, y - 17, 25, 43, 2);
    for (let i = 0; i < 4; i++) line(c, '#506372', 1.5, [x + 12 + i * 5, y - 13, x + 12 + i * 5, y + 22]);
    box(c, '#746774', x + 5, y + 22, 30, 7, 1.4, '#483f4c');
    line(c, '#958587', 1, [x + 8, y + 23, x + 32, y + 23]);
    fill(c, '#d2a674', x + 26, y + 6, 3, 2);
  } else {
    box(c, '#352f3b', x + 8, y - 12, 26, 28, 2);
    fill(c, '#a87560', x + 10, y - 10, 22, 21);
    fill(c, '#d7a96c', x + 11, y - 8, 20, 14);
    fill(c, '#edc482', x + 12, y - 7, 18, 9);
    fill(c, '#664950', x + 20, y - 10, 2, 20);
    fill(c, '#664950', x + 10, y - 3, 22, 2);
    fill(c, '#a58a82', x + 6, y + 13, 30, 3);
    planter(c, x + 19, y + h - 6, '#75856d');
  }
  line(c, '#44303a', 5.5, [x + 43, y - 22, x + 43, y - 2, x + 58, y - 2, x + 58, y + 11]);
  line(c, '#c79a5d', 3.4, [x + 43, y - 22, x + 43, y - 2, x + 58, y - 2, x + 58, y + 11]);
  line(c, '#dec382', 1.1, [x + 42, y - 22, x + 42, y - 2, x + 57, y - 2, x + 57, y + 10]);
  fill(c, '#7c6d6b', x + 47, y - 4, 3, 5);
  box(c, '#a28678', x + 52, y + 9, 12, 10, 1);
  fill(c, '#63535a', x + 55, y + 11, 6, 2);
  if (lit) lamp(c, x + 58, y + 24);
  c.restore();
}

function dumpster(c, o) {
  const x = o.x - o.w / 2, y = o.y - o.h / 2;
  c.save();
  box(c, '#425f61', x, y + 2, o.w, o.h - 2, 4);
  fill(c, '#537478', x + 4, y + 7, o.w - 8, 15);
  for (let i = 1; i < 5; i++) fill(c, '#426066', x + i * o.w / 5, y + 5, 1, o.h - 8);
  box(c, '#63847d', x - 1, y - 3, o.w + 2, 10, 3);
  fill(c, '#76938a', x + 3, y - 1, o.w - 6, 2);
  box(c, '#916e57', x + o.w - 17, y + 10, 10, 7, 1, '#3b474e');
  c.restore();
}

function bollard(c, o) {
  const { x, y, r } = o;
  c.save();
  oval(c, '#3f3948', x, y + 4, r, r * .52);
  box(c, '#917251', x - r * .56, y - r - 5, r * 1.12, r * 1.75, 3);
  fill(c, '#ddab66', x - r * .38, y - r - 2, r * .64, 4);
  fill(c, '#4f4350', x - r * .5, y - 4, r, 3);
  c.restore();
}

GN.storybookWorld = {
  dumpster(c, o) {
    const kind = hash(Math.round(o.x), Math.round(o.y)) % 3;
    if (kind === 0) dumpster(c, o);
    else frontage(c, o, kind === 1, kind === 1);
  },
  bollard,
};
})();
