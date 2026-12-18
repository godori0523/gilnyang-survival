/* 밤골목 그림책 — Canvas combat effects */
(() => {
'use strict';
const TAU = Math.PI * 2;
const INK = '#302636', PAPER = '#fff0ce', GOLD = '#f6b758', CORAL = '#ff997f';
const clamp = value => Math.max(0, Math.min(1, value));
const easeOut = value => 1 - (1 - value) ** 3;

function strokeLine(c, x0, y0, x1, y1) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
}

function ellipse(c, x, y, rx, ry) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
}

function star(c, x, y, radius, points, angle = 0) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = angle + i * Math.PI / points, r = radius * (i % 2 ? 0.3 : 1);
    if (i === 0) c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
}

function taperedArc(c, radius, from, to, thickness) {
  const sweep = to - from, reverse = sweep < 0;
  if (Math.abs(sweep) < 0.08) return;
  c.beginPath(); c.arc(0, 0, radius, from, to, reverse);
  const mid = (to + from) / 2, inner = radius - thickness * 1.8;
  c.quadraticCurveTo(Math.cos(mid) * inner, Math.sin(mid) * inner, Math.cos(from) * radius, Math.sin(from) * radius);
  c.closePath(); c.stroke(); c.fill();
}

function forepaw(c, angle, reach, size, side, look, punch) {
  c.save(); c.rotate(angle);
  const joint = 7, y = side * 4, bend = side * (punch ? 3 : 8);
  const fur = look.socks || look.points || look.fur || '#ffbd70';
  c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = size * 1.1 + 2;
  c.beginPath(); c.moveTo(joint, y); c.quadraticCurveTo(reach * 0.68, bend, reach, 0); c.stroke();
  c.strokeStyle = look.fur || fur; c.lineWidth -= 2; c.stroke();
  c.strokeStyle = INK; c.fillStyle = fur; c.lineWidth = 1.35;
  ellipse(c, reach, 0, size * 0.9, size * 0.68); c.fill(); c.stroke();
  c.strokeStyle = '#b66c65'; c.fillStyle = '#e99b91'; c.lineWidth = 0.8;
  if (punch) { ellipse(c, reach + size * 0.2, 0, size * 0.35, size * 0.3); c.fill(); }
  for (let i = -1; i <= 1; i++) {
    if (punch) { ellipse(c, reach + size * 0.63, i * size * 0.29, size * 0.13, size * 0.12); c.fill(); }
    else strokeLine(c, reach + size * 0.51, i * size * 0.3, reach + size * 0.7, i * size * 0.3);
  }
  c.restore();
}

function claw(c, f, q, player, look, animateBody) {
  const ox = player.x, oy = player.y + 3, arm = Math.min(11, 7 * Math.sqrt(f.r / 80));
  const grow = easeOut(clamp((q - 0.03) / 0.35)), fade = 1 - clamp((q - 0.43) / 0.57);
  const bodyPaw = animateBody && f.bodyPaw && !player.jump && player.hide <= 0 && Math.cos(f.ang) * player.face >= 0.65;
  c.translate(ox, oy); c.rotate(f.ang); c.lineWidth = 0.8; c.strokeStyle = '#60443e'; c.fillStyle = PAPER;

  if (f.full) {
    const angle = f.side * grow * TAU;
    c.globalAlpha = fade * 0.72;
    for (const half of [0, Math.PI]) {
      taperedArc(c, f.r * 0.94, angle + half - f.side * 1.28, angle + half, 4);
      taperedArc(c, f.r * 0.76, angle + half - f.side * 0.86, angle + half + f.side * 0.04, 2.4);
    }
    if (q < 0.6) for (const half of [0, Math.PI]) forepaw(c, angle + half, 18 + 8 * grow, arm, f.side, look, false);
    return;
  }

  if (f.punch) {
    const reach = 15 + 18 * grow * fade;
    c.globalAlpha = fade;
    if (!bodyPaw && q < 0.77) forepaw(c, 0, reach, arm * 1.18, f.side, look, true);
    c.lineCap = 'round'; c.lineWidth = 1.7; c.strokeStyle = PAPER;
    for (let i = -1; i <= 1; i++) {
      c.globalAlpha = fade * (i === 0 ? 0.69 : 0.42);
      strokeLine(c, 12 + grow * 9, i * 9 - 3, Math.min(f.r * 0.78, (i === 0 ? 27 : 44) + grow * 18), i * 9 - 3);
    }
    if (q > 0.18) {
      const pop = clamp((q - 0.18) / 0.82), x = Math.max(reach + 10, Math.min(68, f.r * 0.64));
      c.globalAlpha = (1 - pop) ** 1.5; c.fillStyle = GOLD; c.strokeStyle = '#70493d'; c.lineWidth = 1.2;
      star(c, x, 0, 8 + pop * 17, 5, 0.15); c.fill(); c.stroke();
      c.fillStyle = PAPER; star(c, x + 1, 0, 3 + pop * 6, 4); c.fill();
    }
    return;
  }

  const start = -1.04 * f.side, angle = start + f.side * 2.05 * grow;
  c.globalAlpha = fade;
  taperedArc(c, f.r * 0.9, start, angle, 4.3);
  if (f.swipe === 2) {
    c.globalAlpha = fade * 0.82;
    taperedArc(c, f.r * 0.73, start - 0.17, angle - 0.17, 2.8);
  }
  if (!bodyPaw && q < 0.75) forepaw(c, angle, 13 + 13 * Math.sin(grow * Math.PI * 0.75) * fade, arm, f.side, look, false);
}

function landing(c, f) {
  const q = clamp(f.t / f.life), r = Math.min(f.r, 96);
  c.save();
  ellipse(c, f.x, f.y + 3, (0.7 + q * 0.25) * r, (0.37 + q * 0.08) * r);
  c.fillStyle = 'rgba(33,28,43,.23)'; c.fill();
  c.setLineDash([2, 5]); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  c.strokeStyle = f.ico === 'goldtuna' || f.coin ? '#f9cf7e' : '#e9b97e'; c.lineWidth = 1.4; c.stroke();
  c.restore();
}

function fallingCan(c, f, q) {
  const height = 232 * (1 - q ** 1.7) + 7, x = f.x, y = f.y - height;
  const golden = f.ico === 'goldtuna' || f.coin;
  c.lineCap = 'round'; c.strokeStyle = '#f7d7a4'; c.lineWidth = 1.2;
  for (let i = -1; i <= 1; i++) {
    c.globalAlpha = 0.5 + 0.2 * (i === 0);
    strokeLine(c, x + i * 8, y - 9 - q * (18 + (i === 0) * 10), x + i * 8, y - 10);
  }
  c.globalAlpha = 1; c.translate(x, y); c.rotate(Math.sin(q * 8) * 0.25 * (1 - q));
  c.strokeStyle = INK; c.lineWidth = 1.4; c.fillStyle = golden ? '#be833e' : '#527b91';
  c.beginPath(); c.moveTo(-13, -3); c.lineTo(-13, 9); c.bezierCurveTo(-11, 17, 11, 17, 13, 9); c.lineTo(13, -3); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = golden ? '#efd288' : '#d7cbb1'; ellipse(c, 0, -3, 13, 6.3); c.fill(); c.stroke();
  c.strokeStyle = '#7b6857'; c.lineWidth = 0.8; ellipse(c, 0, -3, 9.8, 3.9); c.stroke();
  ellipse(c, 1.5, -3.5, 3.8, 1.7); c.stroke();
  c.fillStyle = PAPER; ellipse(c, -1, 7.2, 4.7, 2.6); c.fill();
  c.beginPath(); c.moveTo(2, 7); c.lineTo(7, 4.5); c.lineTo(7, 10); c.closePath(); c.fill();
}

function burst(c, f, q) {
  const r = f.r * (0.32 + 0.68 * easeOut(q)), alpha = 1 - q;
  const impact = f.src === 'tuna' || f.src === 'sardine' || f.src === 'boxtrap' || f.src === 'tailwhip';
  const color = impact && f.src === 'tuna' ? GOLD : (f.col || GOLD);
  c.globalAlpha = alpha * 0.85;
  ellipse(c, f.x, f.y + (impact ? 3 : 0), r, r * (impact ? 0.56 : 0.86));
  c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.strokeStyle = color; c.lineWidth = 2; c.stroke();
  if (!impact) return;
  c.strokeStyle = PAPER; c.lineWidth = 1.3; c.setLineDash([2, 5]); c.stroke(); c.setLineDash([]);
  c.fillStyle = f.src === 'boxtrap' ? '#ce9172' : GOLD;
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + q * 0.22, dx = Math.cos(a), dy = Math.sin(a) * 0.73;
    const d = Math.min(r * 0.55, 50) + (3 + i % 3 * 3) * q, x = f.x + dx * d, y = f.y + dy * d;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - dy * 2 - dx * 4, y + dx * 2 - dy * 4);
    c.lineTo(x + dx * (7 - q * 4), y + dy * (7 - q * 4)); c.closePath(); c.fill();
  }
  if (f.src === 'tuna' && q < 0.28) { c.globalAlpha = (1 - q / 0.28) * 0.7; c.fillStyle = PAPER; star(c, f.x, f.y, 14 + q * 28, 6); c.fill(); }
}

function beam(c, x0, y0, x1, y1, color, opacity = 1) {
  c.save(); c.lineCap = 'round';
  c.globalAlpha = 0.8 * opacity; c.strokeStyle = INK; c.lineWidth = 5; strokeLine(c, x0, y0, x1, y1);
  c.globalAlpha = opacity; c.strokeStyle = color; c.lineWidth = 3.3; c.stroke();
  c.strokeStyle = '#fff1df'; c.lineWidth = 1; c.stroke();
  c.fillStyle = color; star(c, x1, y1, 5, 4, 0.1); c.fill(); c.restore();
}

function bolt(c, f, q) {
  const dx = f.x2 - f.x1, dy = f.y2 - f.y1, mag = Math.hypot(dx, dy) || 1;
  const ox = -dy / mag, oy = dx / mag, width = Math.min(15, mag * 0.2);
  c.beginPath(); c.moveTo(f.x1, f.y1);
  for (let i = 1; i < 7; i++) {
    const phase = i / 7, edge = Math.sin(f.seed + i * 10.9) * width;
    c.lineTo(f.x1 + dx * phase + ox * edge, f.y1 + dy * phase + oy * edge);
  }
  c.lineTo(f.x2, f.y2); c.lineJoin = 'round'; c.lineCap = 'round'; c.globalAlpha = 1 - q * 0.8;
  c.strokeStyle = INK; c.lineWidth = 5.5; c.stroke(); c.strokeStyle = '#cab6ff'; c.lineWidth = 3.7; c.stroke();
  c.strokeStyle = '#fcf2ff'; c.lineWidth = 1.4; c.stroke(); c.fillStyle = '#fcf2ff'; star(c, f.x2, f.y2, 8, 4); c.fill();
}

function aura(c, x, y, r, time, color, healing) {
  c.save(); c.globalAlpha = 0.1; c.fillStyle = color;
  ellipse(c, x, y, r, r); c.fill();
  c.globalAlpha = 0.62; c.strokeStyle = color; c.lineWidth = 2; c.stroke();
  const phase = (time * 0.85) % 1, pulse = (0.65 + phase * 0.3) * r;
  c.globalAlpha = 0.48 * (1 - phase); c.lineWidth = 1.1; c.setLineDash([3, 8]);
  ellipse(c, x, y, pulse, pulse); c.stroke(); c.setLineDash([]);
  if (healing) {
    c.globalAlpha = 0.7; c.lineWidth = 1.7;
    for (let i = 0; i < 4; i++) {
      const a = time * 0.75 + i * Math.PI / 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      c.beginPath(); c.moveTo(px - 3, py); c.lineTo(px + 3, py); c.moveTo(px, py - 3); c.lineTo(px, py + 3); c.stroke();
    }
  }
  c.restore();
}

function warningLane(c, x, y, angle, length, halfWidth, progress) {
  c.save(); c.translate(x, y); c.rotate(angle);
  c.fillStyle = 'rgba(117,45,63,.34)'; c.fillRect(0, -halfWidth, length, halfWidth * 2);
  c.save(); c.beginPath(); c.rect(0, -halfWidth, length, halfWidth * 2); c.clip();
  c.strokeStyle = 'rgba(255,159,136,.45)'; c.lineWidth = 1.5;
  c.beginPath();
  for (let step = -halfWidth * 2; step < length; step += 24) { c.moveTo(step, halfWidth); c.lineTo(step + halfWidth * 1.45, -halfWidth); }
  c.stroke(); c.restore();
  c.setLineDash([7, 5]); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(0, -halfWidth, length, halfWidth * 2);
  c.strokeStyle = CORAL; c.lineWidth = 1.75; c.strokeRect(0, -halfWidth, length, halfWidth * 2);
  c.setLineDash([]); c.globalAlpha = 0.82; c.strokeStyle = '#ffd8bc'; c.lineWidth = 2.2;
  const inset = halfWidth * (0.88 - clamp(progress) * 0.72);
  c.beginPath();
  for (let step = 14; step < length - 12; step += 56) { c.moveTo(step, -inset); c.lineTo(step + 11, 0); c.lineTo(step, inset); }
  c.stroke(); c.restore();
}

function bossWarning(c, boss, player, time) {
  const { x, y, r, mode, mt } = boss;
  if (mode === 'charge' && mt >= 0.8) {
    warningLane(c, x, y, Math.atan2(boss.vy, boss.vx), 360, r * 0.7, (1.5 - mt) / 0.7);
  } else if (mode === 'suck') {
    const a = Math.atan2(player.y - y, player.x - x);
    c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round';
    c.strokeStyle = 'rgba(170,217,217,.85)'; c.lineWidth = 2.3;
    for (let i = -2; i <= 2; i++) {
      const shift = ((time * 1.5 + i * 0.24) % 1 + 1) % 1, d = 65 + (1 - shift) * 155;
      c.beginPath(); c.moveTo(d + 18, i * d * 0.17 - 5); c.lineTo(d, i * d * 0.17); c.lineTo(d + 18, i * d * 0.17 + 5); c.stroke();
    }
    c.restore();
  } else if ((mode === 'ring' && boss.ms < 2) || mode === 'summon') {
    const radius = mode === 'summon' ? 70 : r * (1.2 + 0.3 * Math.sin(mt * 7));
    c.save(); c.strokeStyle = mode === 'summon' ? '#d6bde5' : CORAL; c.lineWidth = 2;
    c.setLineDash(mode === 'summon' ? [2, 6] : [6, 4]); ellipse(c, x, y, radius, radius * 0.75); c.stroke(); c.restore();
  }
}

function mine(c, z, time, drawIcon) {
  const blink = 0.5 + 0.5 * Math.sin(time * 8 + z.x * 0.1), armed = z.arm <= 0;
  const r = z.r + 9;
  c.save(); c.lineWidth = 2; c.strokeStyle = armed ? '#ecb174' : '#9b846d';
  c.setLineDash([2, 5]); c.lineCap = 'round';
  ellipse(c, z.x, z.y + 7, r, r * 0.55); c.stroke(); c.setLineDash([]);
  drawIcon(c, z.ico || 'boxtrap', z.x, z.y, 31);
  if (armed) { c.globalAlpha = 0.58 + 0.42 * blink; c.fillStyle = GOLD; star(c, z.x + 3, z.y - 13, 4 + blink * 3, 4); c.fill(); }
  c.restore();
}

function shotTrace(c, shot, time) {
  const { x, y, kind, r } = shot;
  const angle = kind === 'bone' ? shot.ang + (shot.back ? Math.PI : 0) : Math.atan2(shot.vy, shot.vx);
  const length = Math.min(28, r * 1.75);
  c.save(); c.translate(x, y); c.rotate(angle); c.lineCap = 'round';
  if (kind === 'hair' && shot.ico !== 'fishbone') {
    c.strokeStyle = '#e6bb93'; c.globalAlpha = 0.65; c.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const start = -length * (0.48 + i * 0.25), wave = Math.sin(time * 11 + i) * 3;
      c.beginPath(); c.moveTo(start, i * 4 - 4); c.quadraticCurveTo(start - 4, wave, start - 10, wave + 4); c.stroke();
    }
  } else if (kind === 'homing') {
    c.fillStyle = GOLD; c.globalAlpha = 0.8;
    c.beginPath(); c.moveTo(-7, -3); c.lineTo(-length - 10, 0); c.lineTo(-9, 4); c.closePath(); c.fill();
    c.strokeStyle = '#e8af8b'; c.lineWidth = 1.2;
    strokeLine(c, -length * 0.75, 5, -length - 11, 8);
  } else {
    c.globalAlpha = 0.66; c.lineWidth = 1.3;
    if (kind === 'bone' || kind === 'hair') {
      c.strokeStyle = '#d6e5ec'; c.beginPath();
      c.moveTo(-length * 0.35, 3); c.quadraticCurveTo(-length, -2, -length - 8, 10); c.stroke();
    } else if (kind === 'lob') {
      c.strokeStyle = '#b3c9d9';
      strokeLine(c, -length * 0.6, -5, -length - 3, -5); strokeLine(c, -length * 0.54, 5, -length - 6, 5);
    } else if (kind === 'ball') {
      c.strokeStyle = '#e3acc2'; c.lineWidth = 2.1;
      c.beginPath(); c.moveTo(-length * 0.7, 0); c.quadraticCurveTo(-length, 8, -length - 8, 0);
      c.quadraticCurveTo(-length - 11, -4, -length - 14, 0); c.stroke();
    }
  }
  c.restore();
}

function bullet(c, b) {
  c.save(); c.fillStyle = '#613d4b'; c.strokeStyle = INK; c.lineWidth = 1.4;
  star(c, b.x, b.y, b.r + 3, 4, Math.PI / 4); c.fill(); c.stroke();
  ellipse(c, b.x, b.y, b.r * 0.74, b.r * 0.74); c.fillStyle = CORAL; c.fill();
  ellipse(c, b.x - 1, b.y - 1, b.r * 0.3, b.r * 0.3); c.fillStyle = PAPER; c.fill(); c.restore();
}

function effect(c, f, player, look, inView, animateBody) {
  if (f.t < 0 || f.dead || f.type === 'warn' || f.type === 'num') return;
  if (f.x !== undefined && !inView(f.x, f.y, 250)) return;
  if (f.x1 !== undefined && !inView(f.x1, f.y1, 200) && !inView(f.x2, f.y2, 200)) return;
  const q = clamp(f.t / f.life);
  c.save();
  switch (f.type) {
    case 'paw': claw(c, f, q, player, look, animateBody); break;
    case 'can': fallingCan(c, f, q); break;
    case 'ring': burst(c, f, q); break;
    case 'bolt': bolt(c, f, q); break;
    case 'beam': beam(c, f.x1, f.y1, f.x2, f.y2, '#ed96b4', 1 - q); break;
    case 'slash': {
      const r = f.r * (0.58 + easeOut(q) * 0.42);
      c.translate(f.x, f.y); c.rotate(f.ang + q * 1.4); c.globalAlpha = 1 - q;
      c.fillStyle = '#f5a69c'; c.strokeStyle = '#603d50'; c.lineWidth = 0.9;
      const count = f.full ? 4 : 1;
      for (let i = 0; i < count; i++) taperedArc(c, r, i * TAU / count - 0.7, i * TAU / count + 0.7, 5);
      break;
    }
    case 'crack':
      c.globalAlpha = 1 - q; c.fillStyle = GOLD; c.strokeStyle = INK; c.lineWidth = 1.2;
      star(c, f.x, f.y, f.r * (0.4 + q * 0.52), 4, 0.38); c.fill(); c.stroke(); break;
    case 'shout':
      c.globalAlpha = 1 - q * q; c.font = `${24 + q * 10}px GalmuriTitle, sans-serif`;
      c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = INK; c.fillStyle = PAPER;
      c.strokeText(f.text, f.x, f.y - 36 - q * 24); c.fillText(f.text, f.x, f.y - 36 - q * 24); break;
    case 'puff':
      c.globalAlpha = 0.55 * (1 - q); c.fillStyle = '#d0c2bb'; ellipse(c, f.x, f.y, f.r * (1 - q * 0.5), f.r * 0.65); c.fill(); break;
  }
  c.restore();
}

window.GN.storybookVfx = { landing, beam, aura, warningLane, bossWarning, mine, shotTrace, bullet, effect };
})();
