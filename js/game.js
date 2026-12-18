/* 길냥이 서바이벌 — engine and screens */
(() => {
'use strict';
const GN = window.GN, { CATS, WEAPONS, PASSIVES, ENEMIES, STAGES, SHOP, ACHS, RUN_LEN, MAXW, MAXP, WMAX } = GN;
if (GN.art2) GN.art2.install();
GN.pixel.install();
const { INK, pen, ell, dot, line, icon, drawCat, ART, GROUND } = GN.art;
const $ = s => document.querySelector(s);
const TAU = Math.PI * 2;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pick = a => a[(Math.random() * a.length) | 0];
const fmtTime = t => { t = Math.floor(t); return String((t / 60) | 0).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
const num = n => Math.floor(n).toLocaleString('ko-KR');
const COL = { salmon: '#ec8b75', mint: '#84d8cb', butter: '#f5bd68' };
const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPAWN_MUL = 1.2;   // overall enemy count: spawn rate, swarms, dashers, boss minions and the on-screen cap
const MAX_ENEMIES = Math.round(380 * SPAWN_MUL);
/* scale a small whole count by SPAWN_MUL, rounding up or down at random so the average comes out right */
const moreEnemies = k => Math.floor(k * SPAWN_MUL + Math.random());
const xpNeed = l => l < 20 ? 5 + 10 * (l - 1) : l < 45 ? 195 + 18 * (l - 20) : l < 65 ? 645 + 32 * (l - 45) : 1285 + 75 * (l - 65) + 4 * (l - 65) * (l - 65);

/* ───────── save ───────── */
const SAVE_KEY = 'gilnyang-save-v2';
let walkMode='classic', dailyRules=false;
const save = { shortBest:{}, dailyBest:null, autoLimit: true, speed: 1, coins: 0, shop: {}, cats: ['cheese'], cat: 'cheese', skill: 'jump', stage: 'alley', endless: false, ach: {}, flags: {}, unlockAll: false, mute: false,
  home: { cats: [], adopted: [], furn: {}, companion: null, uid: 0 },
  stats: { kills: 0, coins: 0, boxes: 0, deaths: 0, runs: 0, bossKills: 0, evolved: {}, best: {}, bestLv: {}, clears: {} } };
const SAVE_DEFAULT = JSON.stringify(save);
function resetSave() { const d = JSON.parse(SAVE_DEFAULT); for (const k of Object.keys(save)) delete save[k]; Object.assign(save, d); }
function loadSave(src) {
  try {
    if (src) resetSave();
    const s = src || JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!s) { const o = JSON.parse(localStorage.getItem('gilnyang-save-v1')); if (o && o.coins > 0) { save.coins = o.coins | 0; save.stats.coins = o.coins | 0; } return; }
    for (const k of ['coins', 'cat', 'skill', 'stage', 'endless', 'unlockAll', 'mute', 'speed']) if (k in s) save[k] = s[k];
    if (s.shortBest && typeof s.shortBest==='object') save.shortBest=s.shortBest;
    if (s.dailyBest && Number.isFinite(s.dailyBest.key)) save.dailyBest=s.dailyBest;
    if (typeof s.autoLimit === 'boolean') save.autoLimit = s.autoLimit;
    if (![1, 2, 3].includes(save.speed)) save.speed = 1;
    Object.assign(save.shop, s.shop); Object.assign(save.ach, s.ach); Object.assign(save.flags, s.flags);
    if (Array.isArray(s.cats)) save.cats = s.cats.filter(c => CATS[c]);
    if (s.home) { const h = s.home, H = save.home; H.cats = Array.isArray(h.cats) ? h.cats.filter(c => c && CATS[c.breed]) : []; H.adopted = Array.isArray(h.adopted) ? h.adopted.filter(c => c && CATS[c.breed]) : []; Object.assign(H.furn, h.furn || {}); H.companion = h.companion ?? null; H.uid = h.uid | 0;
      H.days=Number.isSafeInteger(h.days)?h.days:0;
      H.mail=Array.isArray(h.mail)?h.mail.filter(m=>m && H.adopted[m.index] && typeof m.note==='string').slice(0,12):[]; }
    if (s.stats) for (const k in save.stats) if (k in s.stats) { if (typeof save.stats[k] === 'object') Object.assign(save.stats[k], s.stats[k]); else save.stats[k] = s.stats[k]; }
    if (!save.cats.includes('cheese')) save.cats.push('cheese');
    if (!CATS[save.cat] || !save.cats.includes(save.cat)) save.cat = 'cheese';
    if (!STAGES[save.stage]) save.stage = 'alley';
    if (!GN.SKILLS[save.skill]) save.skill = 'jump';
  } catch (e) { /* storage unavailable: play without saving */ }
}
function writeSave(localOnly) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  if (!localOnly && acct.token) { acct.rev++; acct.dirty = true; writeAcct(); clearTimeout(acct.timer); acct.timer = setTimeout(pushSave, 4000); acctLabel(); }
}

/* ───────── account: an id and a password, progress kept on the server (functions/api) ─────────
   A new id makes an account on the spot and takes this device's progress with it; a known id loads that account's progress.
   Every save is mirrored to the server a few seconds later. With no server (the claude.ai preview) the row stays hidden. */
const ACCT_KEY = 'gilnyang-acct';
const acct = { on: false, id: null, token: null, synced: 0, dirty: false, rev: 0, timer: 0, busy: false, state: '' };
function readAcct() { try { const a = JSON.parse(localStorage.getItem(ACCT_KEY)); if (a && a.token) Object.assign(acct, { id: a.id, token: a.token, synced: a.synced | 0, dirty: !!a.dirty }); } catch (e) { /* ignore */ } }
function writeAcct() { try { if (acct.token) localStorage.setItem(ACCT_KEY, JSON.stringify({ id: acct.id, token: acct.token, synced: acct.synced, dirty: acct.dirty })); else localStorage.removeItem(ACCT_KEY); } catch (e) { /* ignore */ } }
async function api(path, opt = {}) {
  const headers = { 'content-type': 'application/json' };
  if (acct.token && !opt.noAuth) headers.authorization = 'Bearer ' + acct.token;
  let r; try { r = await fetch('/api/' + path, { method: opt.method || 'GET', headers, body: opt.body ? JSON.stringify(opt.body) : undefined, keepalive: !!opt.keepalive, cache: 'no-store' }); }
  catch (e) { const err = new Error('서버에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.'); err.status = 0; throw err; }
  let j = null; try { j = await r.json(); } catch (e) { /* not json */ }
  if (!r.ok || !j) { const err = new Error((j && j.error) || '서버에 연결할 수 없어요.'); err.status = r.status; throw err; }
  return j;
}
async function pushSave(keepalive) {
  clearTimeout(acct.timer);
  if (!acct.token || !acct.dirty) return;
  if (acct.busy) { acct.timer = setTimeout(pushSave, 2000); return; }
  acct.busy = true; acct.state = 'saving'; acctLabel(); const rev = acct.rev;
  try {
    const j = await api('save', { method: 'PUT', body: { data: save }, keepalive: keepalive === true });
    acct.synced = j.updated; if (acct.rev === rev) acct.dirty = false; else acct.timer = setTimeout(pushSave, 2000);
    acct.state = ''; writeAcct();
  } catch (e) {
    if (e.status === 401) dropAcct('로그인이 끝났어요. 다시 로그인하면 이어서 저장돼요.');
    else { acct.state = 'offline'; acct.timer = setTimeout(pushSave, 30000); }
  } finally { acct.busy = false; acctLabel(); }
}
function dropAcct(msg) { acct.token = null; acct.id = null; acct.dirty = false; acct.state = ''; clearTimeout(acct.timer); writeAcct(); acctLabel(); if (msg) toast(msg); }
let logoutArm = 0;
function acctLabel() {
  const row = $('#acctRow'); if (!row) return; row.hidden = !acct.on; statNote(); if (!acct.on) return;
  const name = $('#acctName'), b = $('#btnAcct');
  if (!acct.token) { name.textContent = '로그인하면 다른 기기에서도 이어서 할 수 있어요'; b.textContent = '로그인'; return; }
  const st = acct.state === 'saving' ? '저장 중…' : acct.state === 'offline' ? '연결 끊김 · 나중에 저장' : acct.dirty ? '곧 저장' : '저장됨';
  name.textContent = ''; name.appendChild(el('b', '', acct.id)); name.appendChild(document.createTextNode(` 님 · ${st}`));
  b.textContent = performance.now() < logoutArm ? '정말 로그아웃?' : '로그아웃';
}
async function doLogin(id, pw) {
  const j = await api('login', { method: 'POST', body: { id, pw }, noAuth: true });
  acct.id = j.id; acct.token = j.token; acct.state = '';
  if (j.save) { loadSave(j.save.data); writeSave(true); acct.synced = j.save.updated; acct.dirty = false; }
  else { acct.synced = 0; acct.dirty = true; acct.rev++; }
  writeAcct(); if (acct.dirty) pushSave();
  return j;
}
async function doLogout() {
  if (acct.dirty) await pushSave();
  try { await api('logout', { method: 'POST' }); } catch (e) { /* the token just expires */ }
  dropAcct(); resetSave(); writeSave(true); refreshTitle(); toast('로그아웃했어요. 이 기기는 새 기록으로 시작해요.');
}
async function initAcct() {
  if(location.hostname.endsWith('.gilnyang-survival.pages.dev')) return;
  readAcct();
  if (!/^https?:$/.test(location.protocol)) return;               // opened as a file: no server
  try { await api('ping', { noAuth: true }); acct.on = true; } catch (e) { acct.on = false; }
  acctLabel(); recordVisit(); if (!acct.on || !acct.token) return;
  try {
    const j = await api('save');
    if (j.save && j.save.updated > acct.synced && !acct.dirty) {     // played on another device since: take that
      loadSave(j.save.data); writeSave(true); acct.synced = j.save.updated; writeAcct();
      if (state === 'title') refreshTitle();
    } else if (!j.save || acct.dirty) { acct.dirty = true; pushSave(); }
  } catch (e) { if (e.status === 401) dropAcct('로그인이 끝났어요. 다시 로그인해 주세요.'); else { acct.state = 'offline'; acctLabel(); } }
}
/* ───────── play statistics ─────────
   One short summary per run goes to the server so the game can be balanced from real play: signed-in players under their
   id, everyone else under a random number made on this device. No names, e-mail or other personal details. It can be
   switched off on the title screen, and nothing is sent from practice runs or without the server (the claude.ai preview). */
const BUILD = '2026-12-17-walk', STATS_OFF_KEY = 'gilnyang-stats-off', DEVICE_KEY = 'gilnyang-device';
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
let statsOff = false, deviceId = '';
try { statsOff = localStorage.getItem(STATS_OFF_KEY) === '1'; deviceId = localStorage.getItem(DEVICE_KEY) || ''; if (!/^[0-9a-f]{16,32}$/.test(deviceId)) { deviceId = hex(12); localStorage.setItem(DEVICE_KEY, deviceId); } }
catch (e) { if (!deviceId) deviceId = hex(12); }
const choiceKey = ch => ch.kind === 'w' || ch.kind === 'p' ? ch.id : ch.kind === 'limit' ? 'lb:' + ch.id : ch.kind === 'stat' ? 'st:' + ch.id : ch.kind;
function logPick(what) { if (G && G.log && G.log.picks.length < 200) G.log.picks.push([Math.round(G.t), curChoices.map(choiceKey).join(','), what]); }
function runSummary(end) {
  const p = G.p, r = Math.round, dmg = {}; for (const k in G.dmgBy) dmg[k] = r(G.dmgBy[k]);
  return { v: BUILD, mode:G.mode, day:G.daily?.date, score:G.daily?GN.WALK.score(G).points:undefined, street: G.street.stats, end, speed: save.speed, stage: G.stageId, cat: G.catId, skill: G.sk.id, endless: !!G.endless, comp: (G.squad.find(m => m.companion) || {}).breed || null,
    t: r(G.t), lv: G.level, won: !!G.won, killer: G.log.killer, kills: G.kills, bossKills: G.bossKills, coins: r(G.coins), boxes: G.boxes, rescues: G.rescueCount,
    revives: G.revUsed, hurt: r(G.log.hurt), hits: G.log.hits, skills: G.log.skills, maxHp: p.maxHp,
    w: p.weapons.map(w => [w.id, w.lv, w.evo ? 1 : 0]), p: p.passives.map(s => [s.id, s.lv]), order: G.log.order, picks: G.log.picks, evo: G.log.evo, dmg,
    shop: Object.assign({}, G.daily?GN.WALK.training:save.shop), furn: G.daily?0:Object.keys(save.home.furn).length, cats: save.cats.length, runsBefore: save.stats.runs,
    screen: { w: innerWidth, h: innerHeight, touch: matchMedia('(pointer: coarse)').matches, pad: PAD.on } };
}
function sendRun(end, keepalive) {
  if (!G || G.dev || !G.log || G.log.sent || statsOff || !acct.on) return; G.log.sent = true;
  const headers = { 'content-type': 'application/json' }; if (acct.token) headers.authorization = 'Bearer ' + acct.token;
  try { fetch('/api/run', { method: 'POST', headers, body: JSON.stringify({ device: deviceId, data: runSummary(end) }), keepalive: !!keepalive }).catch(() => { /* lost: fine */ }); } catch (e) { /* ignore */ }
}
let visitRecorded = false;
function recordVisit() {
  if (statsOff || !acct.on || visitRecorded) return;
  visitRecorded = true;
  fetch('/api/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ device: deviceId }), keepalive: true }).catch(() => {});
}
function statNote() {
  const n = $('#statNote'); if (!n) return; n.hidden = !acct.on; if (!acct.on) return;
  $('#statText').textContent = statsOff ? '방문·플레이 통계를 보내지 않는 중이에요.' : '방문은 임의의 기기 번호로 집계해요. 플레이 기록은 게임 개선에 쓰며, 로그인하면 아이디와 함께 저장해요.';
  $('#btnStats').textContent = statsOff ? '다시 보내기' : '보내지 않기';
}
window.addEventListener('pagehide', () => { if (acct.dirty) pushSave(true); if (G && !G.dev && G.endT < 0 && ['play', 'pause', 'levelup', 'box'].includes(state)) sendRun('closed', true); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && acct.dirty) pushSave(true); });
const LOCK = { w: {}, p: {}, stage: {}, cat: {} }, ACH_BY = {};
for (const a of ACHS) { ACH_BY[a.id] = a; if (a.rw.w) LOCK.w[a.rw.w] = a; if (a.rw.p) LOCK.p[a.rw.p] = a; if (a.rw.stage) LOCK.stage[a.rw.stage] = a; }
for (const id in CATS) if (CATS[id].req) LOCK.cat[id] = ACH_BY[CATS[id].req];
const unlocked = (kind, id) => save.unlockAll || !LOCK[kind][id] || !!save.ach[LOCK[kind][id].id];
let devNoShop = false;                          // the practice range can switch permanent upgrades off
const shopLv = id => devNoShop ? 0 : dailyRules ? GN.WALK.training[id] || 0 : save.shop[id] || 0;

/* ───────── sound ───────── */
let AC = null; const sfxAt = {};
function initAudio() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
function tone(type, f0, f1, dur, vol, delay = 0) {
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
}
function sfx(name) {
  if (save.mute || !AC) return;
  const now = performance.now(), gap = { hit: 60, pick: 45, boom: 90, zap: 90, meow: 200 }[name] || 0;
  if (gap && now - (sfxAt[name] || 0) < gap) return; sfxAt[name] = now;
  try {
    if (name === 'hit') tone('square', 260, 120, 0.05, 0.022);
    else if (name === 'pick') tone('sine', 900, 1400, 0.06, 0.035);
    else if (name === 'coin') tone('triangle', 1200, 1800, 0.09, 0.05);
    else if (name === 'hurt') tone('sawtooth', 240, 70, 0.2, 0.07);
    else if (name === 'meow') { tone('sine', 760, 520, 0.22, 0.05); tone('triangle', 1140, 780, 0.22, 0.02); }
    else if (name === 'boom') tone('sawtooth', 140, 40, 0.2, 0.05);
    else if (name === 'zap') tone('square', 1400, 300, 0.09, 0.03);
    else if (name === 'lvl') { tone('triangle', 523, 523, 0.1, 0.06); tone('triangle', 659, 659, 0.1, 0.06, 0.09); tone('triangle', 784, 784, 0.18, 0.06, 0.18); }
    else if (name === 'box') { tone('triangle', 392, 392, 0.1, 0.06); tone('triangle', 587, 587, 0.1, 0.06, 0.1); tone('triangle', 880, 880, 0.25, 0.07, 0.2); }
    else if (name === 'warn') tone('square', 520, 520, 0.12, 0.04);
    else if (name === 'jump') tone('sine', 420, 980, 0.16, 0.06);
    else if (name === 'hiss') { tone('sawtooth', 900, 260, 0.28, 0.05); tone('square', 1500, 700, 0.2, 0.02); }
    else if (name === 'lose') tone('sine', 500, 200, 0.5, 0.08);
    else if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.2, 0.07, i * 0.13));
  } catch (e) { /* ignore */ }
}

/* ───────── canvas & sprite caches ───────── */
const cv = $('#game'), ctx = cv.getContext('2d');
let W = 800, H = 600, DPR = 1, ZOOM = 1;
function resize() {
  const r = cv.getBoundingClientRect();
  W = Math.max(200, r.width); H = Math.max(200, r.height);
  DPR = W < 680 ? 1 : 0.75;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ZOOM = clamp(Math.sqrt(W * H) / 900, 0.6, 1.25);
}
window.addEventListener('resize', resize);
const viewR = () => Math.hypot(W, H) / 2 / ZOOM + 36;

const SPS = 2.5, SPF = 6, sprCache = {}, icoCache = {};
function enemySprite(type) {
  let s = sprCache[type]; if (s) return s;
  const T = ENEMIES[type], big = T.big || 1, R = Math.ceil(T.r * 2.3 + 12), sps = T.boss ? 2 : SPS, nf = T.boss ? 3 : SPF, size = Math.round(R * 2 * sps);
  s = { R, n: nf, f: [[], []], w: [[], []] };
  for (let d = 0; d < 2; d++) for (let i = 0; i < nf; i++) {
    const el = document.createElement('canvas'); el.width = el.height = size; const c = el.getContext('2d');
    c.translate(size / 2, size / 2); c.scale((d ? -1 : 1) * sps * big, sps * big); pen(c); c.save(); ART[T.art || type](c, i / nf * TAU); c.restore();
    if (T.crown) { pen(c); c.translate(T.crownX || 0, 0); GN.art.crown(c, T.crown); }
    s.f[d].push(el); if (!s.col) s.col = avgColor(el);
    const wl = document.createElement('canvas'); wl.width = wl.height = size; const wc = wl.getContext('2d');
    wc.drawImage(el, 0, 0); wc.globalCompositeOperation = 'source-atop'; wc.fillStyle = 'rgba(255,226,181,.42)'; wc.fillRect(0, 0, size, size); s.w[d].push(wl);
  }
  return sprCache[type] = s;
}
function shadeIcon(c, size) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
  const g = c.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#ffe6b02e'); g.addColorStop(0.48, '#ffe6b000');
  g.addColorStop(0.6, '#55333c00'); g.addColorStop(1, '#55333c24');
  c.fillStyle = g; c.fillRect(0, 0, size, size); c.restore();
}
function icoSprite(id) {
  let s = icoCache[id]; if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = 96; const c = s.getContext('2d'); c.translate(48, 48); c.scale(2.4, 2.4); icon(c, id); shadeIcon(c, 96);
  return icoCache[id] = s;
}
function drawIco(c, id, x, y, size, rot) {
  const s = icoSprite(id);
  if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(s, -size / 2, -size / 2, size, size); c.restore(); }
  else c.drawImage(s, x - size / 2, y - size / 2, size, size);
}
function mkIcon(id, css = 40) {
  const el = document.createElement('canvas'); el.width = el.height = css * 2; const c = el.getContext('2d');
  c.translate(css, css); c.scale(css * 2 / 40, css * 2 / 40); icon(c, id); shadeIcon(c, css * 2); return el;
}
function mkCat(id, css = 56) {
  const el = document.createElement('canvas'); el.width = el.height = css * 2; const c = el.getContext('2d');
  const scale = css * 2 / (id === 'cheese' ? 50 : 46);
  c.translate(css, css + (id === 'cheese' ? 9 : 6)); c.scale(scale, scale);
  drawCat(c, CATS[id].look, 0, false); return el;
}
function mkEnemy(type, css = 40) {
  const el = document.createElement('canvas'); el.width = el.height = css * 2; const c = el.getContext('2d'), T = ENEMIES[type], k = css * 2 / (T.r * (T.big ? 2.6 : 3.6) + 10);
  c.translate(css, css); c.scale(k * (T.big || 1), k * (T.big || 1)); pen(c); c.save(); ART[T.art || type](c, 0.6); c.restore(); if (T.crown) { pen(c); c.translate(T.crownX || 0, 0); GN.art.crown(c, T.crown); } return el;
}

/* ───────── run state ───────── */
let G = null, state = 'title';
const input = { keys: new Set(), joy: null, auto: null };

function newRun(mode='classic') {
  const daily=mode==='daily'?GN.WALK.daily():null, short=mode!=='classic';
  dailyRules=!!daily;
  const sid=daily?'alley':save.stage, tier=STAGES[sid].tier;
  G = { t: 0, kills: 0, coins: 0, earned: 0, boxes: 0, bossKills: 0, level: 1, xp: 0, need: xpNeed(1), pendingLv: 0, won: false, endT: -1, cleared: false, quit: false, merged: false,
    mode,short,daily, choicesRng:daily?GN.WALK.stream(daily.key):null,
    stageId:sid, stage:STAGES[sid], endless:!short && !!(save.endless && (save.flags.endless || save.unlockAll)), catId:daily?daily.cat:save.cat,
    rerolls: shopLv('reroll'), skips: shopLv('skip'), banishes: shopLv('banish'), banned: {}, revUsed: 0, revTotal: 0,
    p: { x: 0, y: 0, vx: 0, vy: 0, r: 13, hp: 1, maxHp: 1, fx: 1, fy: 0, face: 1, inv: 0, moving: false, gait: 0, step: 0, jump: null, hide: 0, weapons: [], passives: [], bonusMight: 0, bonusHp: 0, bonusSpd: 0, bonusCrit: 0 },
    enemies: [], shots: [], zones: [], objs: [], picks: [], fx: [], ebul: [], dmgBy: {}, acc: 0, waveSpawns: 0, wave: [], waveMin: -1, hi: 0,
    nextElite: 95 - tier * 4, nextSwarm: 55 - tier * 2, nextDash: 115 - tier * 5, nextPack: 75 - tier * 2, nextProp: 6, nextBoss: 420, nextHorde: 150, hordeUntil: 0, bossN: 0, boss: null,
    shake: 0, nums: 0, freeze: 0, achT: 1, newAchs: [], parts: [], hitstop: 0, vig: 0, flashFx: null, fxBudget: 0, trailT: 0,
    street: { places:[], nextMeal:Infinity, shieldReady:0, team:{}, rushAt:0, careAt:0, familyAt:0, ready:0, fast:0, trailAt:0, next:72, bag:[], event:null,
      stats:{places:0, branches:[], teamMax:0, dashes:0, events:0, completed:0, auto:0} },
    squad: [], rescues: [], escortOffered: false, rescued: [], trail: [], nextRescue: 20, lastScare: -99, rescueCount: 0, rescueTold: false, rescueSpd: 1, compMul: 1,
    sk: { id: daily?daily.skill:save.skill, cd: 0, max: 1 } };
  if (short) {
    if (!daily) { G.p.bonusHp=30; G.p.bonusMight=0.12; }
    Object.assign(G,{nextBoss:90,nextElite:42,nextHorde:155,nextDash:61,nextSwarm:36,nextRescue:10});
    G.street.next=43;
  }
  G.rescueSpd = hasF('plant') ? 1.3 : 1; G.compMul = hasF('toy') ? 1.4 : 1;
  G.squadMax = GN.SQUAD_MAX + shopLv('squadMax'); G.squadBuff = 0; G.frenzy = 0; G.shieldT = 0;
  const comp = !daily && save.home.cats.find(c => c.uid === save.home.companion);
  if (comp) { G.mood=moodId(comp); G.companionUid=comp.uid; const m = newMember(comp.breed, comp.name, -24, 4); m.companion = true; m.stars = bondStars(comp.bond); G.squad.push(m); }
  G.leechWindow = -1; G.leechKills = 0;
  G.log = { picks: [], order: [], evo: [], skills: 0, hurt: 0, hits: 0, killer: null, sent: false };
  mapInit();
  addWeapon(CATS[G.catId].weapon);
  if (daily) addWeapon(daily.extra);
  recalc(); G.p.hp = G.p.maxHp;
  if (shopLv('startWeapon') || (short && !daily)) { const pool = Object.keys(WEAPONS).filter(id => id !== CATS[save.cat].weapon && unlocked('w', id)); if (pool.length) { addWeapon(pick(pool)); recalc(); } }
  const sl = shopLv('startLv')+(short?3:0); if (sl) { G.level += sl; G.need = xpNeed(G.level); G.pendingLv += sl; }
}
function addWeapon(id) { G.p.weapons.push({ id, lv: 1, evo: false, lb: 0, lbDmg: 0, lbArea: 0, lbCd: 0, t: 0.4, ang: 0, burst: 0, bt: 0, tt: 0, pets: [], S: null }); }
const plv = id => { const s = G.p.passives.find(x => x.id === id); return s ? s.lv : 0; };
function computeW(w) {
  const D = WEAPONS[w.id], p = G.p, s = Object.assign({ dmg: 0, cd: 0, amount: 0, area: 1, speed: 1, dur: 1, pierce: 0 }, D.base);
  let cdm = 1;
  for (let i = 0; i < w.lv - 1; i++) { const u = D.ups[i]; for (const k in u) { if (k === 'cd') cdm += u[k]; else s[k] = (s[k] || 0) + u[k]; } }
  s.cd *= cdm; if (w.evo) Object.assign(s, evolved(w).set);
  s.dmg *= ((w.evo ? GN.BALE : GN.BAL)[w.id] || 1) * (1 + (w.lbDmg || 0));
  s.area *= p.area * (1 + (w.lbArea || 0)); s.speed *= p.pspeed; s.dur *= p.dur; s.cd *= p.cdMul * Math.max(0.55, 1 - (w.lbCd || 0)); if (!D.noAmount) s.amount += p.amount;
  w.S = s;
}
function recalc() {
  const p = G.p, C = CATS[G.catId], m = C.mod, s = shopLv;
  p.might = 1 + (hasF('scratcher') ? 0.05 : 0) + 0.1 * plv('catnip') + 0.05 * s('might') + (m.might || 0) + (p.bonusMight || 0) + (C.trait === 'grow' ? Math.min(0.5, Math.floor(G.level / 10) * 0.1) : 0);
  p.armor = plv('collar') + s('armor') + (m.armor || 0);
  p.cdMul = Math.max(0.3, 1 - 0.06 * plv('whisker') - 0.025 * s('cooldown') + (m.cd || 0));
  p.spd = 150 * (1 + 0.08 * plv('paw') + 0.05 * s('move') + (m.move || 0) + (p.bonusSpd || 0));
  p.area = 1 + 0.1 * plv('tail') + 0.05 * s('area') + (m.area || 0);
  p.pspeed = 1 + 0.1 * plv('feather') + 0.1 * s('pspeed') + (m.pspeed || 0);
  p.dur = 1 + 0.1 * plv('cushion') + 0.15 * s('dur') + (m.dur || 0);
  p.amount = plv('mirror') + Math.max(G.mode==='quick'?1:0,s('amount')) + (m.amount || 0);
  p.magnet = 70 * (1 + 0.3 * plv('bell') + 0.25 * s('magnet'));
  p.luck = 1 + 0.1 * plv('clover') + 0.1 * s('luck') + (m.luck || 0);
  p.growth = 1 + 0.08 * plv('crown') + 0.03 * s('growth') + (m.growth || 0);
  p.greed = 1 + 0.1 * plv('piggy') + 0.1 * s('greed') + (m.greed || 0);
  p.curse = 1 + 0.1 * plv('glare');
  p.regen = 0.3 * plv('snack') + 0.1 * s('recovery') + (m.regen || 0);
  p.crit = 0.05 * plv('fang') + 0.02 * s('critC') + (m.crit || 0) + (p.bonusCrit || 0); p.critDmg = 0.25 * plv('hunter') + 0.1 * s('critD');
  p.leech = 0.3 * plv('warmFur') + 0.1 * s('leech'); p.knock = 1 + 0.25 * plv('heavyPaw') + 0.15 * s('knock');
  p.dodge = Math.min(0.5, 0.04 * plv('windBell') + 0.01 * s('dodge')); p.thorns = plv('thornScarf') + s('thorn');
  p.bossDmg = 0.15 * plv('bossBadge') + 0.05 * s('bossDmg');
  p.rescueMul = 1 + 0.2 * plv('rescueVest') + 0.1 * s('rescue') + (hasF('tunnel') ? 0.15 : 0);
  p.squadMul = 1 + 0.15 * plv('leaderScarf') + (hasF('flowerbed') ? 0.1 : 0); p.skillMul = Math.max(0.4, 1 - 0.08 * plv('stretch'));
  p.coinDrop = 1 + 0.3 * plv('coinLuck') + 0.1 * s('coinDrop'); const sh = plv('shieldFur'); p.shieldCd = sh ? 14 - 2 * sh : s('shield') ? 15 : 0;
  p.berserk = plv('nightOwl') ? 0.1 + 0.1 * plv('nightOwl') : 0; p.stillRegen = plv('napPillow'); p.pierce = plv('awl') + s('pierce'); p.momentum = 0.08 * plv('dashShoes');
  p.curse += 0.1 * s('challenge'); p.greed += 0.15 * s('challenge') + (hasF('parasol') ? 0.05 : 0);
  if (G.mood===0) p.squadMul*=1.1;
  if (G.mood===1) p.regen+=0.2;
  if (G.mood===2) p.magnet*=1.15;
  if (G.mood===3) p.skillMul*=0.94;
  if (G.mood===5) p.rescueMul*=1.2;
  const mh = Math.max(20, Math.round((100 + (m.hp || 0) + (p.bonusHp || 0) + (hasF('bowl') ? 10 : 0) + (hasF('fountain') ? 10 : 0)) * (1 + 0.2 * plv('belly') + 0.1 * s('maxhp'))));
  if (mh > p.maxHp) p.hp += mh - p.maxHp; p.maxHp = mh; p.hp = Math.min(p.hp, mh);
  G.revTotal = plv('ninelives') + Math.max(G.short?1:0,s('revival'));
  for (const w of p.weapons) computeW(w);
}
const evolved = w => w.alt ? GN.BRANCHES[w.id] : WEAPONS[w.id].evo;
const evoNames = id => WEAPONS[id].evo.name+(GN.BRANCHES[id]?' / '+GN.BRANCHES[id].name:'');
const wname = w => w.evo ? evolved(w).name : WEAPONS[w.id].name;

/* ───────── spatial grid ───────── */
const CELL = 56; let grid = new Map();
const gkey = (cx, cy) => ((cx & 0xffff) << 16) | (cy & 0xffff);
function buildGrid() {
  grid = new Map();
  for (const e of G.enemies) { if (e.dead) continue; const k = gkey(Math.floor(e.x / CELL), Math.floor(e.y / CELL)); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e); }
}
function forNear(x, y, r, fn) {
  r += 48;
  const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const a = grid.get(gkey(cx, cy)); if (a) for (let i = 0; i < a.length; i++) if (!a[i].dead) fn(a[i]); }
}
function nearest(x, y, max, skip) {
  let best = null, bd = max * max;
  for (const e of G.enemies) { if (e.dead || e.T.prop || e === skip) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}
function randTarget(maxD) {
  const p = G.p, L = G.enemies;
  for (let k = 0; k < 8 && L.length; k++) { const e = L[(Math.random() * L.length) | 0]; if (!e.dead && !e.T.prop && Math.hypot(e.x - p.x, e.y - p.y) < maxD) return e; }
  return null;
}

/* ───────── map features (js/maps.js): edges, obstacles, ground that changes movement, timed events ───────── */
const MAPS = GN.MAPS, CHK = MAPS.CH;
function mapInit() { const M = MAPS.M[G.stageId] || {}; G.map = { M, cache: new Map(), B: M.bounds ? M.bounds.call(M, 0) : MAPS.INF, fog: 0, evAt: M.event ? M.event.first : 1e9, evEnd: -1 }; }
function mapEach(x, y, r, fn) {   // every obstacle that could touch a circle at x, y
  const M = G.map.M; if (M.fixed) for (const o of M.fixed) fn(o);
  if (!M.gen) return;
  const c0 = Math.floor((x - r - 60) / CHK), c1 = Math.floor((x + r + 60) / CHK), r0 = Math.floor((y - r - 60) / CHK), r1 = Math.floor((y + r + 60) / CHK);
  for (let cx = c0; cx <= c1; cx++) for (let cy = r0; cy <= r1; cy++) for (const o of MAPS.chunk(G.stageId, G.map.cache, cx, cy).obs) fn(o);
}
function pushOut(o, e, r) {
  if (o.r) { let dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy); const min = o.r + r; if (d >= min) return; if (d < 0.01) { dx = 1; d = 1; } e.x = o.x + dx / d * min; e.y = o.y + dy / d * min; return; }
  const hx = o.w / 2, hy = o.h / 2, nx = Math.max(o.x - hx, Math.min(o.x + hx, e.x)), ny = Math.max(o.y - hy, Math.min(o.y + hy, e.y)), dx = e.x - nx, dy = e.y - ny, d = Math.hypot(dx, dy);
  if (d >= r) return;
  if (d > 0.01) { e.x = nx + dx / d * r; e.y = ny + dy / d * r; return; }
  const px = hx - Math.abs(e.x - o.x), py = hy - Math.abs(e.y - o.y);   // centre inside the box: leave by the nearest side
  if (px < py) e.x = o.x + (e.x >= o.x ? 1 : -1) * (hx + r); else e.y = o.y + (e.y >= o.y ? 1 : -1) * (hy + r);
}
function mapCollide(e, r, solid) {
  const B = G.map.B;
  if (e.x < B.x0 + r) e.x = B.x0 + r; else if (e.x > B.x1 - r) e.x = B.x1 - r;
  if (e.y < B.y0 + r) e.y = B.y0 + r; else if (e.y > B.y1 - r) e.y = B.y1 - r;
  if (solid) mapEach(e.x, e.y, r, o => pushOut(o, e, r));
}
const ZQ = { mul: 1, ice: false, kind: null };
function mapZone(x, y) {   // what the ground is like here: water and drifts slow, ice slides, the track speeds the cat up
  const M = G.map.M; ZQ.mul = 1; ZQ.ice = false; ZQ.kind = null;
  let k = M.zoneAt ? M.zoneAt(x, y, G.t) : null;
  if (!k && M.gen) for (const z of MAPS.chunk(G.stageId, G.map.cache, Math.floor(x / CHK), Math.floor(y / CHK)).zones) { const dx = (x - z.x) / z.rx, dy = (y - z.y) / z.ry; if (dx * dx + dy * dy < 1) { k = z.z; break; } }
  ZQ.kind = k;
  if (k === 'water') ZQ.mul = 0.6; else if (k === 'drift') ZQ.mul = 0.7; else if (k === 'surf') ZQ.mul = 0.65; else if (k === 'track') ZQ.mul = 1.3; else if (k === 'ice') { ZQ.ice = true; ZQ.mul = 1.1; }
  return ZQ;
}
function spawnPos(ang, dist) {   // a spawn point that respects the map: corridors fill from their ends, never inside a wall
  const p = G.p, M = G.map.M, B = G.map.B; let x, y;
  if (M.spawn) [x, y] = M.spawn.call(M, p, dist, ang, B); else { x = p.x + Math.cos(ang) * dist; y = p.y + Math.sin(ang) * dist; }
  const q = { x: Math.max(B.x0 + 20, Math.min(B.x1 - 20, x)), y: Math.max(B.y0 + 20, Math.min(B.y1 - 20, y)) };
  mapEach(q.x, q.y, 20, o => pushOut(o, q, 20)); return [q.x, q.y];
}
function mapUpdate(dt) {
  const M = G.map.M; if (M.bounds) G.map.B = M.bounds.call(M, G.t);
  const E = M.event; if (!E) return;
  if (G.t >= G.map.evAt && G.map.evEnd < 0) { G.map.evEnd = G.t + E.dur; G.map.evAt += E.every; banner(E.name); sfx('warn'); }
  if (G.map.evEnd >= 0 && G.t >= G.map.evEnd) G.map.evEnd = -1;
  G.map.fog += ((G.map.evEnd >= 0 ? 1 : 0) - G.map.fog) * Math.min(1, dt * 1.2);
}
function mapDraw(c, x0, y0, x1, y1, gt) {
  const M = G.map.M; if (M.under) M.under.call(M, c, x0, y0, x1, y1, G.t);
  if (!M.gen && !M.fixed) return;
  const list = M.fixed ? M.fixed.slice() : [], zs = [];
  if (M.gen) for (let cx = Math.floor((x0 - 60) / CHK); cx <= Math.floor((x1 + 60) / CHK); cx++) for (let cy = Math.floor((y0 - 60) / CHK); cy <= Math.floor((y1 + 60) / CHK); cy++) { const ch = MAPS.chunk(G.stageId, G.map.cache, cx, cy); for (const z of ch.zones) zs.push(z); for (const o of ch.obs) list.push(o); }
  for (const z of zs) if (z.x + z.rx > x0 && z.x - z.rx < x1 && z.y + z.ry > y0 && z.y - z.ry < y1) MAPS.zone(c, z, gt);
  c.fillStyle = 'rgba(42,39,51,.2)';
  for (const o of list) { const s = o.r || Math.max(o.w, o.h) / 2; if (o.x + s < x0 || o.x - s > x1 || o.y + s < y0 || o.y - s > y1) continue; c.beginPath(); c.ellipse(o.x + 3, o.y + (o.r ? o.r * 0.6 : o.h / 2) + 2, s * 0.9, s * 0.3, 0, 0, TAU); c.fill(); }
  for (const o of list) { const s = o.r || Math.max(o.w, o.h) / 2; if (o.x + s < x0 || o.x - s > x1 || o.y + s < y0 || o.y - s > y1) continue; pen(c, 1.3); MAPS.OBS[o.k](c, o); }
  c.globalAlpha = 1;
}

/* ───────── spawning ───────── */
function stageHp() {
  const opening = G.stage.tier / 18;
  const progress = opening + (1 - opening) * Math.min(1, G.t / 300);
  return 1 + (G.stage.hpMul - 1) * progress;
}
const minCrowd = m => Math.min(MAX_ENEMIES, Math.round((12 + 1.5 * G.stage.tier + 7.5 * m) * SPAWN_MUL));
function spawn(type, o = {}) {
  const T = ENEMIES[type], p = G.p, elite = !!o.elite, m = G.t / (G.short?24:60);
  const fixed = !!(T.dash || T.boss || T.prop);
  const hm = (T.prop ? 1 : T.boss ? (o.hpMul || 1) * (1 + 0.006 * G.level) : (1 + m * 0.15 + Math.max(0, m - 7) * 0.13 + Math.max(0, m - 14) * 0.10 + Math.max(0, m - 20) * 0.30) * p.curse) * (T.prop ? 1 : stageHp());
  const a = o.ang ?? rand(TAU), dist = o.dist ?? viewR(), sc = elite ? 1.6 : 1;
  let sx = o.x, sy = o.y; if (sx === undefined) { if (T.dash) { sx = p.x + Math.cos(a) * dist; sy = p.y + Math.sin(a) * dist; } else [sx, sy] = spawnPos(a, dist); }
  const pace = fixed ? 1 : (1.05 + 0.015 * Math.min(m, 16)) * (1 + (p.curse - 1) * 0.5);
  const e = { type, T, x: sx, y: sy,
    hp: T.hp * hm * (elite ? 7 + m * 0.45 : 1), spd: T.spd * (elite ? 0.9 : 1) * rand(0.92, 1.08) * pace,
    dmg: T.dmg * (elite ? 1.35 : 1) * (1 + Math.min(m, 30) / 20 * 0.45), r: T.r * sc, xp: T.xp * (elite ? 10 : 1), elite, sc, flash: 0, hitT: 0, kx: 0, ky: 0, slow: 0, stun: 0,
    yarnT: 0, boneT: 0, ballT: 0, petT: 0, seed: Math.random(), dead: false, face: 1, heavy: elite || fixed, fixed, vx: 0, vy: 0, life: 0, mode: 'chase', mt: 4, ms: 0, final: false };
  if (T.boss) { e.phase=Math.min(3,G.bossN||1); if (e.phase>=2) e.mt=1.2; }
  e.maxHp = e.hp; G.enemies.push(e); return e;
}
function banner(text) { const b = $('#banner'); b.textContent = text; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
let toastTimer = 0;
function toast(text) { const b = $('#toast'); b.textContent = text; b.hidden = false; b.classList.toggle('top', state !== 'play'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { b.hidden = true; }, 3200); }
function buildWave(m) {
  const R = G.stage.roster, n = R.length, mm = Math.min(m + G.stage.tier * 0.25, 19.5), f = mm / 20 * n, hi = Math.min(n - 1, Math.floor(f));
  const w = [[R[hi], 0.55]]; if (hi > 0) w.push([R[hi - 1], 0.35]); if (hi > 1) w.push([R[hi - 2], 0.15]);
  if (hi + 1 < n && (m >= 1 || G.stage.tier >= 3)) w.push([R[hi + 1], f % 1 > 0.6 ? 0.20 : 0.09]);
  G.wave = w; G.hi = hi;
}
function waveType() { let r = rand(G.wave.reduce((s, x) => s + x[1], 0)); for (const x of G.wave) { r -= x[1]; if (r <= 0) return x[0]; } return G.wave[0][0]; }
// Some reinforcements enter ahead of a moving cat. Use the map's own entrances
// and skip a flanking position when a nearby boundary would put it underfoot.
function spawnWaveEnemy(type) {
  const p = G.p;
  G.waveSpawns++;
  if (p.moving && G.waveSpawns % 4 === 0) {
    const side = G.waveSpawns % 8 === 0 ? 1 : -1;
    const angle = Math.atan2(p.fy, p.fx) + side * rand(0.35, 0.95);
    const [x, y] = spawnPos(angle, viewR());
    if (Math.hypot(x - p.x, y - p.y) >= viewR() * 0.72) return spawn(type, { x, y });
  }
  return spawn(type);
}
function spawnUpdate(dt) {
  if (G.dev && !G.dev.mobs) return;
  const t = G.t, p = G.p, m = Math.floor(t / (G.short?24:60)), R = G.stage.roster;
  if (m !== G.waveMin) { G.waveMin = m; buildWave(m); }
  const bossAlive = G.boss && !G.boss.dead;
  const rate = (1.5 + G.stage.tier * 0.16 + Math.min(m, 30) * 0.65) * SPAWN_MUL * p.curse * (t < G.hordeUntil ? 2.2 : 1) * (bossAlive ? 0.55 : 1);
  G.acc += rate * dt;
  while (G.acc >= 1) { G.acc--; if (G.enemies.length < MAX_ENEMIES) spawnWaveEnemy(t < G.hordeUntil ? R[Math.max(0, G.hi - 1)] : waveType()); }
  for (let k = 0; k < 4 && G.enemies.length < minCrowd(m); k++) spawnWaveEnemy(waveType());
  if (t >= G.nextSwarm) {
    G.nextSwarm += 75; const type = R[Math.max(0, G.hi - 1)], n = Math.round(Math.min(38, 11 + m * 2.4) * SPAWN_MUL);
    for (let i = 0; i < n; i++) if (G.enemies.length < MAX_ENEMIES) spawn(type, { ang: i / n * TAU, dist: viewR() * 0.95 });
    banner(ENEMIES[type].name + ' 떼가 몰려온다!'); sfx('warn');
  }
  if (t >= G.nextHorde) { G.nextHorde += 150; G.hordeUntil = t + 20; banner(ENEMIES[R[Math.max(0, G.hi - 1)]].name + ' 대이동!'); sfx('warn'); }
  if (t >= G.nextElite) {
    G.nextElite += G.short?49:85; if (!bossAlive) { const type = R[G.hi]; spawn(type, { elite: true }); banner('골목대장 ' + ENEMIES[type].name + ' 등장!'); sfx('warn'); }
  }
  if (t >= G.nextPack && !G.dev) {
    const betweenWaves = !bossAlive && G.nextBoss - t > 12 && t >= G.hordeUntil + 5 &&
      G.nextHorde - t > 8 && G.nextSwarm - t > 8 && G.nextSwarm - t < 65 &&
      G.nextElite - t > 8 && G.nextElite - t < 80 && !G.fx.some(f => f.type === 'warn');
    if (G.endT < 0 && betweenWaves && G.enemies.length <= MAX_ENEMIES - 5 && !G.enemies.some(e => e.T.dash && !e.dead)) {
      const count = m >= 6 ? 5 : 3, ang = rand(TAU), d = viewR() + 70;
      const spacing = ENEMIES[G.stage.dasher].r * 1.7;
      G.fx.push({ type: 'pack', x: p.x - Math.cos(ang) * d, y: p.y - Math.sin(ang) * d,
        ang, len: 2 * d, count, spacing, width: spacing * (count - 1) / 2 + ENEMIES[G.stage.dasher].r,
        t: 0, life: 1.7 });
      banner('무리 돌진! 표시된 길에서 벗어나세요'); sfx('warn');
      G.nextDash = Math.max(G.nextDash, t + 16);
      G.nextPack = t + 75 - G.stage.tier * 2;
    } else G.nextPack = t + 6;
  }
  if (t >= G.nextDash) {
    G.nextDash += 22; const n = moreEnemies(1 + Math.min(4, Math.floor(m / 5))); sfx('warn');
    for (let i = 0; i < n; i++) { const a = rand(TAU), d = viewR() + 60; G.fx.push({ type: 'warn', x: p.x - Math.cos(a) * d, y: p.y - Math.sin(a) * d, ang: a, len: d * 2, t: 0, life: 1 + i * 0.3 }); }
  }
  if (t >= G.nextBoss) {
    G.bossN++; const n = G.bossN, mul = n === 1 ? 1 : n === 2 ? 2.2 : 4.0 * Math.pow(1.6, n - 3);
    G.nextBoss = G.short ? (n===1?180:n===2?255:Infinity) : G.nextBoss+(n===1?420:360);
    const b = spawn(G.stage.boss, { hpMul: G.short?[0.34,0.88,1.35][n-1]:mul }); b.final = !G.short && n === 3 && !G.endless; G.boss = b;
    banner(ENEMIES[G.stage.boss].name + ' 등장!'); sfx('warn');
  }
  if (t >= G.nextProp) { G.nextProp += rand(14, 22); spawn(G.stage.prop, { dist: viewR() * rand(0.5, 0.9) }); }
}

/* ───────── combat ───────── */
function addNum(x, y, n, crit) { if (G.nums > 50) return; G.nums++; G.fx.push({ type: 'num', x: x + rand(-6, 6), y, n, crit, t: 0, life: 0.55 }); }
function hurt(e, base, src, kx = 0, ky = 0, crit = false) {
  if (e.dead) return false;
  if (CUR.id && src === CUR.kind) src = CUR.id;
  const P = G.p; if (!crit && P.crit && src !== 'squad' && Math.random() < P.crit) crit = true;
  const dmg = Math.max(1, Math.round(base * P.might * rand(0.9, 1.1) * (crit ? 2 + P.critDmg : 1) * (e.elite || e.T.boss ? 1 + P.bossDmg : 1) * (P.berserk && P.hp < P.maxHp * 0.5 ? 1 + P.berserk : 1)));
  e.hp -= dmg; e.flash = 0.09; e.hitT = 0.14; fxHit(e, kx, ky, crit); G.dmgBy[src] = (G.dmgBy[src] || 0) + Math.min(dmg, e.hp + dmg);
  if (G.dev && e === G.boss) G.dev.bossBy[src] = (G.dev.bossBy[src] || 0) + Math.min(dmg, e.hp + dmg);
  if (!e.heavy) { e.kx += kx * P.knock; e.ky += ky * P.knock; }
  addNum(e.x, e.y - e.r, dmg, crit); sfx('hit');
  if (e.hp <= 0) { kill(e); return true; }
  return false;
}
function boom(x, y, r, dmg, src, o = {}) {
  forNear(x, y, r, e => { const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1; if (d < r + e.r) { const k = hurt(e, dmg, src, dx / d * 150, dy / d * 150); if (o.stun && !e.T.boss) e.stun = o.stun; if (k && o.coin && Math.random() < o.coin) drop('coin', e.x, e.y, 1); } });
  G.fx.push({ type: 'ring', x, y, r, t: 0, life: 0.3, col: o.col || COL.butter, src }); sfx('boom');
  glow(x, y, r * 1.1, o.col || COL.butter, 0.22, 0.55); sparks(x, y, 8, '#ffd36b', 0, Math.PI, r * 5); smoke(x, y, 3, r * 0.35);
}
const fieldItems = new Set(['churu', 'bell', 'hiss', 'clock', 'bag']);
function drop(type, x, y, val = 1) {
  if (fieldItems.has(type) && Math.random() < 0.5) return;
  if (type === 'xp' && G.picks.length > 420) { const k = G.picks.find(q => q.type === 'xp'); if (k) { k.val += val; return; } }
  G.picks.push({ type, x: x + rand(-6, 6), y: y + rand(-6, 6), val, pull: false, sp: 0, dead: false, seed: rand(TAU) });
}
function kill(e) {
  e.dead = true; const T = e.T, p = G.p;
  fxKill(e);
  if (T.prop) { const r = Math.random(); drop(r < 0.4 ? 'churu' : r < 0.65 ? 'bag' : r < 0.8 ? 'bell' : r < 0.9 ? 'hiss' : 'clock', e.x, e.y, 10); return; }
  G.kills++;
  if (p.leech) {
    const second = Math.floor(G.t);
    if (G.leechWindow !== second) { G.leechWindow = second; G.leechKills = 0; }
    if (G.leechKills < 4) { G.leechKills++; p.hp = Math.min(p.maxHp, p.hp + p.leech); }
  }
  if (T.boss && G.dev) { G.dev.killT = G.t; G.won = true; G.endT = G.t + 1.5; G.shake = 16; sfx('boom'); banner(T.name + ' 격파!'); for (const o of G.enemies) if (!o.dead && o !== e) o.dead = true; return; }
  if (T.boss) {
    G.bossKills++; G.shake = 16; sfx('boom'); drop('box', e.x, e.y); drop('bag', e.x + 20, e.y, 50); drop('churu', e.x - 20, e.y);
    if (!G.short && G.bossN >= 3 && !G.cleared) { G.cleared = true; save.stats.clears[G.stageId] = (save.stats.clears[G.stageId] || 0) + 1; }
    if (e.final) { G.photo=snapshot(cv); G.won = true; G.endT = G.t + 1.8; for (const o of G.enemies) if (!o.dead && o !== e) o.dead = true; }
    else banner(T.name + ' 격파!');
    return;
  }
  if (e.xp > 0) drop('xp', e.x, e.y, e.xp);
  if (e.elite) { drop('box', e.x, e.y); return; }
  if (p.coinDrop > 1 && Math.random() < 0.06 * (p.coinDrop - 1)) drop('coin', e.x + 6, e.y, 1);
  const r = Math.random() / p.luck;
  if (r < 0.06) drop('coin', e.x, e.y, 1); else if (r < 0.062) drop('churu', e.x, e.y); else if (r < 0.064) drop('bag', e.x, e.y, 10);
  else if (r < 0.0655) drop('bell', e.x, e.y); else if (r < 0.0663) drop('hiss', e.x, e.y); else if (r < 0.067) drop('clock', e.x, e.y);
}
function hurtPlayer(d, src) {
  const p = G.p; if (p.inv > 0 || G.endT >= 0 || p.jump || p.hide > 0) return;
  if (G.dev) { G.dev.hits++; G.dev.taken += Math.max(1, d - p.armor); if (G.dev.god) { p.inv = 0.55; G.vig = 0.6; return; } }
  if (p.dodge && Math.random() < p.dodge) { p.inv = 0.25; addNum(p.x, p.y - 22, '피함'); return; }
  if (p.shieldCd && G.shieldT <= 0) { G.shieldT = p.shieldCd; p.inv = 0.5; G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 34, t: 0, life: 0.35, col: '#9fd0ff' }); sfx('box'); return; }
  if (G.street.places[1]?.owned && G.t>=G.street.shieldReady) {
    G.street.shieldReady=G.t+55; p.inv=0.55; addNum(p.x,p.y-24,'상자 방어!'); sfx('box'); return;
  }
  if (p.thorns) forNear(p.x, p.y, 80, e => { if (!e.T.prop && Math.hypot(e.x - p.x, e.y - p.y) < 80 + e.r) hurt(e, 8 * p.thorns * (1 + G.level * 0.03), 'thorns'); });
  p.hp -= Math.max(1, d - p.armor); G.log.hurt += Math.max(1, d - p.armor); G.log.hits++; p.inv = 0.55; G.shake = 9; sfx('hurt'); padRumble(140, 0.55); G.vig = 1; hitStop(0.035);
  guestHelp();
  if (G.squad.length && G.t - G.lastScare > 12 && Math.random() < (G.street.team.guard ? 0.25 : 0.5)) scareOne();
  if (p.hp > 0) return;
  if (G.revUsed < G.revTotal) {
    G.revUsed++; p.hp = p.maxHp * 0.5; p.inv = 2.5; banner('아홉 목숨! 다시 일어났다'); sfx('box');
    forNear(p.x, p.y, 240, e => { if (Math.hypot(e.x - p.x, e.y - p.y) < 240) hurt(e, e.heavy ? 150 : 9999, 'hiss'); });
    G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 240, t: 0, life: 0.5, col: COL.salmon });
  } else { G.photo=snapshot(cv); p.hp = 0; G.endT = G.t + 1.0; G.won = false; G.log.killer = src || null; sfx('lose'); }
}
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/* ───────── weapons ───────── */
function slash(ang, range, dmg, full, src = 'claw', half = 1.15, kb = 130, fx = true) {
  const p = G.p;
  forNear(p.x, p.y, range, e => {
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d < range + e.r && (full || d < 26 || angDiff(Math.atan2(dy, dx), ang) < half)) hurt(e, dmg, src, dx / d * kb, dy / d * kb);
  });
  if (fx) G.fx.push({ type: 'slash', x: p.x, y: p.y, ang, r: range, full, t: 0, life: 0.2 });
}
function fireHair(w, S, off) {
  const p = G.p, tg = nearest(p.x, p.y, 520);
  const a = (tg ? Math.atan2(tg.y - p.y, tg.x - p.x) : Math.atan2(p.fy, p.fx)) + off + rand(-0.07, 0.07) * (S.rapid ? 2.5 : 1), sp = 390 * S.speed;
  G.shots.push({ kind: 'hair', x: p.x, y: p.y - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: S.rapid ? 9 : 7, dmg: S.dmg, pierce: S.pierce, life: 1.5, hit: [], dead: false });
}
function strike(x, y, S, chain, from) {
  const r = 34 * S.area;
  G.fx.push({ type: 'bolt', x1: from ? from.x : x + rand(-30, 30), y1: from ? from.y : y - 320, x2: x, y2: y, seed: rand(100), t: 0, life: 0.16 });
  let first = null;
  forNear(x, y, r, e => { if (Math.hypot(e.x - x, e.y - y) < r + e.r) { if (!first) first = e; hurt(e, from ? S.dmg * 0.6 : S.dmg, 'static'); } });
  sfx('zap'); glow(x, y, 30, '#fff6a8', 0.18, 0.9); sparks(x, y, 4, COL.butter, -Math.PI / 2, 1.4, 300);
  if (chain > 0) { const nx = nearest(x, y, 150, first); if (nx) strike(nx.x, nx.y, S, chain - 1, { x, y }); }
}
const FIRE = {
  claw(w, S) {   // 냥, 냥, 펀치! two swipes with alternating paws, then a straight punch that reaches further and hits harder
    const p = G.p, range = 80 * S.area, face = Math.atan2(p.fy, p.fx);
    if (w.alt) {
      const target=nearest(p.x,p.y,range*1.55), a=target?Math.atan2(target.y-p.y,target.x-p.x):face;
      slash(a,range*1.55,S.dmg,false,'claw',0.95,310,false);
      w.swingAt=G.t; w.swingPose=3;
      G.fx.push({type:'paw',ang:a,r:range*1.55,side:1,punch:true,t:0,life:0.32});
      return;
    }
    const n = Math.max(1, S.amount), full = S.full || n >= 5;
    w.combo = (w.combo || 0) + 1; const punch = !full && w.combo % 3 === 0, side = w.combo % 2 ? 1 : -1;
    w.swingAt = G.t;
    w.swingPose = full ? 3 : (w.combo - 1) % 3 + 1;
    w.bodyPaw = G.catId === 'cheese' && !p.jump && p.hide <= 0 && !full && Math.cos(face) * p.face >= 0.65;
    if (full) { slash(face, range, S.dmg, true, 'claw', 0, 150, false); G.fx.push({ type: 'paw', ang: face, r: range, side, full: true, t: 0, life: 0.3 }); return; }
    for (let i = 0; i < n; i++) {
      const a = face + i * TAU / n;
      if (punch) { slash(a, range * 1.25, S.dmg * (S.punchMul || 1.8), false, 'claw', 0.62, 320, false); sfx('hit'); }
      else slash(a, range, S.dmg, false, 'claw', 1.15, 130, false);
      G.fx.push({ type: 'paw', ang: a, r: punch ? range * 1.25 : range, side, punch, swipe: w.swingPose, bodyPaw: i === 0 && w.bodyPaw, t: -i * 0.04, life: punch ? 0.28 : 0.3 });
    }
  },
  hairball(w, S) {
    if (S.rapid) { for (let i = 0; i < S.amount; i++) fireHair(w, S, (i - (S.amount - 1) / 2) * 0.22); }
    else { fireHair(w, S, 0); w.burst = S.amount - 1; w.bt = 0.09; }
  },
  fishbone(w, S) {
    const p = G.p, tg = nearest(p.x, p.y, 420), base = tg ? Math.atan2(tg.y - p.y, tg.x - p.x) : Math.atan2(p.fy, p.fx);
    for (let i = 0; i < S.amount; i++) G.shots.push({ kind: 'bone', x: p.x, y: p.y, ang: base + (i - (S.amount - 1) / 2) * 0.5, sp: 470 * S.speed, back: false, r: 13 * S.area, dmg: S.dmg, rot: 0, life: 5, dead: false });
  },
  tuna(w, S) {
    const p = G.p, vr = viewR() * 0.8;
    if (w.alt) {
      const target=nearest(p.x,p.y,vr), base=target?Math.atan2(target.y-p.y,target.x-p.x):Math.atan2(p.fy,p.fx);
      for (let i=0;i<S.amount;i++) {
        const a=base+(i-(S.amount-1)/2)*0.26;
        G.shots.push({kind:'hair',ico:'tuna',x:p.x,y:p.y,vx:Math.cos(a)*450*S.speed,vy:Math.sin(a)*450*S.speed,
          r:9*Math.sqrt(S.area),dmg:S.dmg,pierce:16,life:1.35,hit:[],dead:false});
      }
      return;
    }
    for (let i = 0; i < S.amount; i++) {
      const tg = randTarget(vr);
      G.fx.push({ type: 'can', ico: w.evo ? 'goldtuna' : 'tuna', x: tg ? tg.x : p.x + rand(-160, 160), y: tg ? tg.y : p.y + rand(-160, 160), t: -i * 0.1, life: 0.5, r: 55 * S.area, dmg: S.dmg, coin: S.coin });
    }
  },
  purr(w, S) {
    const p = G.p, R = auraR(S); let any = false;
    forNear(p.x, p.y, R, e => { const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < R + e.r) { any = true; hurt(e, S.dmg, 'purr', dx / d * 30, dy / d * 30); } });
    if (w.alt && any && G.t>=(w.hissAt||0)) {
      w.hissAt=G.t+2.4;
      forNear(p.x,p.y,R,e=>{
        const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1;
        if (!e.heavy && d<R+e.r) { e.stun=0.38; e.kx+=dx/d*390; e.ky+=dy/d*390; }
      });
      G.fx.push({type:'ring',x:p.x,y:p.y,r:R,t:0,life:0.4,col:COL.salmon});
    }
    if (any && S.heal) p.hp = Math.min(p.maxHp, p.hp + S.heal);
  },
  spill(w, S) {
    const p = G.p;
    for (let i = 0; i < S.amount; i++) { const tg = randTarget(280); G.zones.push({ kind: 'puddle', x: tg ? tg.x : p.x + rand(-150, 150), y: tg ? tg.y : p.y + rand(-150, 150), r: 46 * S.area, life: 3 * S.dur, max: 3 * S.dur, tick: 0.15, dmg: S.dmg, slow: S.slow, seed: rand(TAU), dead: false }); }
  },
  bowl(w, S) {
    const p = G.p, n = S.amount;
    for (let i = 0; i < n; i++) G.shots.push({ kind: 'lob', x: p.x, y: p.y - 6, vx: (i - (n - 1) / 2) * 75 + p.face * 70 + rand(-20, 20), vy: -440 * Math.sqrt(S.speed), r: 12 * S.area, dmg: S.dmg, pierce: S.pierce, hit: [], rot: 0, life: 3, dead: false });
  },
  static(w, S) {
    const vr = viewR() * 0.8, p = G.p;
    for (let i = 0; i < S.amount; i++) { const tg = randTarget(vr); if (tg) strike(tg.x, tg.y, S, S.chain || 0, null); }
  },
  ball(w, S) {
    const p = G.p;
    for (let i = 0; i < S.amount; i++) { const a = rand(TAU), sp = 330 * S.speed; G.shots.push({ kind: 'ball', x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 10 * S.area, dmg: S.dmg, life: 4 * S.dur, rot: 0, dead: false }); }
  },
  twister(w, S) {
    const p = G.p, base = Math.random() * TAU;
    for (let i = 0; i < S.amount; i++) {
      const a = base + i / S.amount * TAU;
      G.zones.push({ kind: 'twister', x: p.x + Math.cos(a) * 24, y: p.y + Math.sin(a) * 24, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, sp: 95 * S.speed, r: 40 * S.area, life: 3.2 * S.dur, max: 3.2 * S.dur, tick: 0.1, dmg: S.dmg, wob: rand(TAU), spin: Math.random() < 0.5 ? -1 : 1, tg: null, dead: false });
    }
    sfx('meow');
  },
  tailwhip(w, S) {   // a real tail lashes out (see lashUpd); amount 2 adds the other side, 3+ add lashes above
    for (let i = 0; i < S.amount; i++) {
      const dir = (i % 2 === 0 ? 1 : -1) * G.p.face;
      G.objs.push({ layer: 'top', dir, yoff: -Math.floor(i / 2) * 30 * S.area, t: -i * 0.06, dur: 0.3, L: 108 * S.area, wd: 7 * Math.sqrt(S.area), dmg: S.dmg, tipMul: S.tipMul || 2.2, crit: S.crit || 0, wave: !!S.wave,
        hit: new Set(), pts: [], trail: [], cracked: false, src: w.id, x: G.p.x, y: G.p.y, upd: lashUpd, drw: lashDrw });
    }
  },
  sardine(w, S) {
    const p = G.p, vr = viewR() * 0.8;
    for (let i = 0; i < S.amount; i++) { const a = -Math.PI / 2 + rand(-1.2, 1.2); G.shots.push({ kind: 'homing', x: p.x, y: p.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, sp: 310 * S.speed, tg: randTarget(vr), r: 8, boom: 40 * S.area, dmg: S.dmg, life: 4, dead: false }); }
  },
  boxtrap(w, S) {
    const p = G.p; let mines = G.zones.filter(z => z.kind === 'mine' && !z.dead);
    for (let i = 0; i < S.amount; i++) {
      if (mines.length >= 14) { mines[0].dead = true; mines.shift(); }
      const a = rand(TAU), d = rand(50, 120), z = { kind: 'mine', x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, r: 14, boom: 62 * S.area, life: 10 * S.dur, max: 10 * S.dur, arm: 0.35, dmg: S.dmg, stun: S.stun, dead: false };
      G.zones.push(z); mines.push(z);
    }
  },
};
const beamL = S => 170 * S.area;
const beamA = (w, S, i) => w.ang + i / S.amount * TAU;
const orbitR = (S,w) => S.area*(w.alt ? 70+32*Math.sin(w.ang*1.6) : 74);
const auraR = S => 62 * S.area;
const TICK = {
  yarn(w, S, dt) {
    w.ang += 3*S.speed*dt;
    const p=G.p, R=orbitR(S,w), br=(w.alt?30:10)*Math.sqrt(S.area);
    for (let i = 0; i < S.amount; i++) {
      const a = w.ang + i / S.amount * TAU, bx = p.x + Math.cos(a) * R, by = p.y + Math.sin(a) * R;
      forNear(bx, by, br, e => { if (e.yarnT > G.t) return; const dx = e.x - bx, dy = e.y - by; if (dx * dx + dy * dy < (br + e.r) ** 2) { e.yarnT = G.t + 0.45; const ex = e.x - p.x, ey = e.y - p.y, d = Math.hypot(ex, ey) || 1; hurt(e, S.dmg, 'yarn', ex / d * 110, ey / d * 110); } });
    }
  },
  laser(w, S, dt) {
    /* the beam turns every frame but hits are checked a few times a second, so each check covers the whole slice the beam swept
       since the last one; checking only where the beam happened to be skipped most enemies near its far end */
    const p = G.p, L = beamL(S);
    w.ang += 2.2 * S.speed * dt; if (w.lastA === undefined) w.lastA = w.ang;
    w.tt -= dt; if (w.tt > 0) return; w.tt = Math.max(0.08, S.cd);
    const sweep = w.ang - w.lastA; w.lastA = w.ang;
    forNear(p.x, p.y, L, e => {
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy); if (d - e.r > L) return;
      if (d < 9 + e.r) { hurt(e, S.dmg, 'laser'); return; }                 // touching the cat: the beam always covers it
      const ea = Math.atan2(dy, dx);
      for (let i = 0; i < S.amount; i++) {                                    // exactly one hit each time a beam's centre line crosses it
        const a0 = beamA(w, S, i) - sweep; if (((ea - a0) % TAU + TAU) % TAU < sweep) hurt(e, S.dmg, 'laser');
      }
    });
  },
  kitten(w, S, dt) {
    const p = G.p, n = S.amount, sp = 250 * S.speed, reach = 12 * S.area;
    while (w.pets.length < n) w.pets.push({ x: p.x + rand(-20, 20), y: p.y + rand(-20, 20), tg: null, st: 0, face: 1 });
    w.pets.length = n;
    w.pets.forEach((k, i) => {
      k.st -= dt; if (k.st <= 0 || (k.tg && k.tg.dead)) { k.st = 0.3; k.tg = null; let bd = 1e9; for (const e of G.enemies) { if (e.dead || e.T.prop || Math.hypot(e.x - p.x, e.y - p.y) > 300) continue; const d = (e.x - k.x) ** 2 + (e.y - k.y) ** 2 + (e.petT > G.t ? 40000 : 0); if (d < bd) { bd = d; k.tg = e; } } }
      let tx, ty; if (k.tg) { tx = k.tg.x; ty = k.tg.y; } else { const a = G.t * 1.5 + i / n * TAU; tx = p.x + Math.cos(a) * 40; ty = p.y + Math.sin(a) * 40; }
      const dx = tx - k.x, dy = ty - k.y, d = Math.hypot(dx, dy) || 1, step = Math.min(d, sp * dt);
      k.x += dx / d * step; k.y += dy / d * step; if (Math.abs(dx) > 2) k.face = dx > 0 ? 1 : -1;
      if (k.tg && d < reach + k.tg.r && k.tg.petT <= G.t) {
        k.tg.petT = G.t + 0.5;
        hurt(k.tg, S.dmg, 'kitten', dx / d * 90, dy / d * 90);
      }
    });
  },
};
/* ───────── weapons that run as objects ─────────
   G.objs holds plain objects with their own update (upd) and drawing (drw), drawn on the ground layer (under the enemies)
   or the top layer (over them). The tail whip uses it. */
const live = e => !e.dead && !e.T.prop;
/* tail whip: the tail rises behind the cat and lashes forward like a whip; the wave runs from base to tip, so the tip lands
   last and hardest (the 'crack'): enemies hit by the outer third take tipMul times the damage and fly further */
const TAIL_N = 16;
function lashPts(o, q) {
  const p = G.p, ox = p.x - o.dir * 6, oy = p.y + 4 + o.yoff, grow = Math.min(1, 0.55 + q * 3), seg = o.L * grow / TAIL_N, pts = [[ox, oy]];
  let x = ox, y = oy;
  for (let k = 0; k < TAIL_N; k++) {
    const s = k / TAIL_N, u = clamp((q - s * 0.38) / 0.62, 0, 1), e = u * u * (3 - 2 * u);
    const a = -1.35 + 1.6 * e + Math.sin(s * Math.PI) * 0.5 * (1 - e) - s * 0.2 * (1 - e);   // raised and curled -> straight out, slightly down
    x += Math.cos(a) * seg * o.dir; y += Math.sin(a) * seg; pts.push([x, y]);
  }
  return pts;
}
function lashUpd(o, dt) {
  o.t += dt; if (o.t < 0) return; const q = o.t / o.dur; if (q >= 1.25) { o.dead = true; return; }
  o.pts = lashPts(o, Math.min(1, q)); const tip = o.pts[TAIL_N]; o.x = o.pts[8][0]; o.y = o.pts[8][1];
  o.trail.push([tip[0], tip[1]]); if (o.trail.length > 8) o.trail.shift();
  if (q > 1) return;
  if (q > 0.12) forNear(o.x, o.y, o.L * 0.6, e => {
    if (!live(e) || o.hit.has(e)) return;
    let best = 1e9, bi = 0; for (let k = 1; k <= TAIL_N; k++) { const d = Math.hypot(e.x - o.pts[k][0], e.y - o.pts[k][1]); if (d < best) { best = d; bi = k; } }
    if (best > o.wd * (1 - bi / TAIL_N * 0.5) + e.r + 4) return;
    o.hit.add(e); const tipHit = bi > TAIL_N * 0.66, dx = e.x - G.p.x, dy = e.y - G.p.y, d = Math.hypot(dx, dy) || 1, kb = tipHit ? 280 : 120;
    hurt(e, o.dmg * (tipHit ? o.tipMul : 1), o.src, dx / d * kb, dy / d * kb, o.crit > 0 && Math.random() < o.crit);   // the tip bonus is its own, not a critical hit
  });
  if (!o.cracked && q >= 0.88) {
    o.cracked = true; sfx('hit'); G.fx.push({ type: 'crack', x: tip[0], y: tip[1], t: 0, life: 0.22, r: 14 + o.wd });
    if (o.wave) boom(tip[0], tip[1], 34 + o.wd * 3, o.dmg * 0.6, o.src, { col: '#ffcf7a' });
  }
}
function lashDrw(c, o) {
  if (o.t < 0 || o.pts.length < 2) return; const q = o.t / o.dur, a = q > 1 ? Math.max(0, 1 - (q - 1) / 0.25) : 1, P = o.pts, look = CATS[G.catId].look;
  const fur = look.fur || '#ffb44a', dark = look.stripes || GN.art2.shade(fur, -0.22), tipCol = look.patches ? '#ffb44a' : GN.art2.shade(fur, 0.18);
  if (o.trail.length > 2 && q <= 1.05) {                        // swoosh behind the tip
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let k = 1; k < o.trail.length; k++) { c.globalAlpha = 0.5 * k / o.trail.length * a; c.strokeStyle = '#ffffff'; c.lineWidth = 2 + k * 0.9; line(c, o.trail[k - 1][0], o.trail[k - 1][1], o.trail[k][0], o.trail[k][1]); }
  }
  c.globalAlpha = a;
  const L = [], R = [];                                         // the tail as one filled shape, thick at the base and thin at the tip
  for (let k = 0; k <= TAIL_N; k++) {
    const k0 = Math.max(0, k - 1), k1 = Math.min(TAIL_N, k + 1), tx = P[k1][0] - P[k0][0], ty = P[k1][1] - P[k0][1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, w = o.wd * (1 - k / TAIL_N * 0.55);
    L.push([P[k][0] + nx * w, P[k][1] + ny * w]); R.push([P[k][0] - nx * w, P[k][1] - ny * w]);
  }
  pen(c, 1.3); c.fillStyle = fur; c.beginPath(); c.moveTo(L[0][0], L[0][1]);
  for (let k = 1; k <= TAIL_N; k++) c.lineTo(L[k][0], L[k][1]);
  for (let k = TAIL_N; k >= 0; k--) c.lineTo(R[k][0], R[k][1]);
  c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = dark; c.lineWidth = 2.4; c.lineCap = 'round';  // stripes across the tail
  for (let k = 3; k < TAIL_N - 1; k += 3) { const m = 0.75; line(c, P[k][0] + (L[k][0] - P[k][0]) * m, P[k][1] + (L[k][1] - P[k][1]) * m, P[k][0] + (R[k][0] - P[k][0]) * m, P[k][1] + (R[k][1] - P[k][1]) * m); }
  const T = P[TAIL_N], Tb = P[TAIL_N - 1], ta = Math.atan2(T[1] - Tb[1], T[0] - Tb[0]);   // a fluffy tip
  pen(c, 1.3); c.fillStyle = tipCol; c.beginPath(); c.ellipse(T[0], T[1], o.wd * 0.95, o.wd * 0.7, ta, 0, TAU); c.fill(); c.stroke();
  c.globalAlpha = 1;
}

/* CUR lets hurt() credit the real weapon when one weapon's code runs another's (the evolved and borrowed behaviours) */
const CUR = { id: null, kind: null, D: null };
function tagNew(ns, nz, nf) {
  const id = CUR.id, D = CUR.D, own = !!D.kind;
  for (let i = ns; i < G.shots.length; i++) { const t = G.shots[i]; if (!t.src) t.src = id; if (own && !t.ico) t.ico = id; if (D.boomCol && !t.col) t.col = D.boomCol; if (G.p.pierce && t.pierce != null && t.pierce < 900 && !t.pierced) { t.pierce += G.p.pierce; t.pierced = true; } }
  for (let i = nz; i < G.zones.length; i++) { const z = G.zones[i]; if (!z.src) z.src = id; if (own) z.ico = id; if (D.zcol) z.col = D.zcol; if (D.boomCol) z.bcol = D.boomCol; }
  for (let i = nf; i < G.fx.length; i++) { const f = G.fx[i]; if (f.type === 'can') { f.src = id; if (own) f.ico = id; if (D.boomCol) f.col = D.boomCol; } else if (f.type === 'ring' && D.ringCol) f.col = D.ringCol; }
}
function weaponsUpdate(dt) {
  const p = G.p, wspd = (1 + (p.moving ? p.momentum : 0)) * (G.frenzy > 0 ? 2 : 1);
  for (const w of p.weapons) {
    const S = w.S, D = WEAPONS[w.id], K = D.kind || w.id; CUR.id = w.id; CUR.kind = K; CUR.D = D;
    const ns = G.shots.length, nz = G.zones.length, nf = G.fx.length;
    if (TICK[K]) { TICK[K](w, S, dt * wspd); tagNew(ns, nz, nf); continue; }
    if (w.burst > 0) { w.bt -= dt; if (w.bt <= 0) { fireHair(w, S, 0); w.burst--; w.bt = 0.09; } }
    w.t -= dt * wspd; if (w.t <= 0) { w.t += Math.max(0.05, S.cd); if (w.t < 0) w.t = 0; FIRE[K](w, S); }
    tagNew(ns, nz, nf);
  }
}
function shotsUpdate(dt) {
  const p = G.p, hw = W / 2 / ZOOM, hh = H / 2 / ZOOM;
  for (const s of G.shots) {
    s.life -= dt; if (s.life <= 0) { if (s.kind === 'homing') boom(s.x, s.y, s.boom, s.dmg, s.src || 'sardine', { col: s.col }); s.dead = true; continue; }
    if (s.kind === 'hair') {
      s.x += s.vx * dt; s.y += s.vy * dt;
      forNear(s.x, s.y, s.r, e => { if (s.dead || s.hit.includes(e)) return; const dx = e.x - s.x, dy = e.y - s.y; if (dx * dx + dy * dy < (s.r + e.r) ** 2) { s.hit.push(e); hurt(e, s.dmg, s.src || 'hairball', s.vx * 0.3, s.vy * 0.3); if (--s.pierce <= 0) s.dead = true; } });
    } else if (s.kind === 'bone') {
      s.rot += dt * 15; let dx, dy;
      if (!s.back) { dx = Math.cos(s.ang); dy = Math.sin(s.ang); s.sp -= 560 * dt; if (s.sp <= 0) { s.back = true; s.sp = 0; } }
      else { const ex = p.x - s.x, ey = p.y - s.y, d = Math.hypot(ex, ey) || 1; dx = ex / d; dy = ey / d; s.sp = Math.min(600, s.sp + 760 * dt); if (d < 20) { s.dead = true; continue; } }
      s.x += dx * s.sp * dt; s.y += dy * s.sp * dt;
      forNear(s.x, s.y, s.r, e => { if (e.boneT > G.t) return; const ex = e.x - s.x, ey = e.y - s.y; if (ex * ex + ey * ey < (s.r + e.r) ** 2) { e.boneT = G.t + 0.35; hurt(e, s.dmg, s.src || 'fishbone', dx * 70, dy * 70); } });
    } else if (s.kind === 'lob') {
      s.vy += 780 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += dt * 9;
      forNear(s.x, s.y, s.r, e => { if (s.dead || s.hit.includes(e)) return; const dx = e.x - s.x, dy = e.y - s.y; if (dx * dx + dy * dy < (s.r + e.r) ** 2) { s.hit.push(e); hurt(e, s.dmg, s.src || 'bowl', s.vx * 0.3, 60); if (--s.pierce <= 0) s.dead = true; } });
    } else if (s.kind === 'ball') {
      s.x += s.vx * dt; s.y += s.vy * dt; s.rot += dt * 8;
      if (s.x < p.x - hw && s.vx < 0 || s.x > p.x + hw && s.vx > 0) s.vx = -s.vx;
      if (s.y < p.y - hh && s.vy < 0 || s.y > p.y + hh && s.vy > 0) s.vy = -s.vy;
      forNear(s.x, s.y, s.r, e => { if (e.ballT > G.t) return; const dx = e.x - s.x, dy = e.y - s.y; if (dx * dx + dy * dy < (s.r + e.r) ** 2) { e.ballT = G.t + 0.4; hurt(e, s.dmg, s.src || 'ball', s.vx * 0.25, s.vy * 0.25); } });
    } else if (s.kind === 'homing') {
      if (!s.tg || s.tg.dead) s.tg = nearest(s.x, s.y, 500);
      if (s.tg) { const dx = s.tg.x - s.x, dy = s.tg.y - s.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, 7 * dt); s.vx += (dx / d * s.sp - s.vx) * k; s.vy += (dy / d * s.sp - s.vy) * k; }
      s.x += s.vx * dt; s.y += s.vy * dt; let hit = false;
      forNear(s.x, s.y, s.r, e => { if (hit) return; const dx = e.x - s.x, dy = e.y - s.y; if (dx * dx + dy * dy < (s.r + e.r) ** 2) hit = true; });
      if (hit) { boom(s.x, s.y, s.boom, s.dmg, s.src || 'sardine', { col: s.col }); s.dead = true; }
    }
  }
}
/* spilled milk: a glossy, uneven puddle with a few splash drops around it */
function drawMilk(c, z, gt) {
  const k = Math.min(1, (z.max - z.life) / 0.25, z.life / 0.4), R = z.r * (0.55 + 0.45 * Math.min(1, (z.max - z.life) / 0.35)), s = z.seed || (z.x * 0.013 + z.y * 0.007), N = 9;
  const rad = i => R * (0.86 + 0.1 * Math.sin(s * 3 + i * 1.9) + 0.05 * Math.sin(s * 7 + i * 3.3));
  const blob = (sc, dy) => {   // a smooth closed curve through uneven points: curve to each point's midpoint with the point as control
    const P = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, r = rad(i) * sc; P.push([z.x + Math.cos(a) * r, z.y + dy + Math.sin(a) * r * 0.7]); }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m0 = mid(P[N - 1], P[0]);
    c.beginPath(); c.moveTo(m0[0], m0[1]); for (let i = 0; i < N; i++) { const q = P[i], m = mid(q, P[(i + 1) % N]); c.quadraticCurveTo(q[0], q[1], m[0], m[1]); } c.closePath();
  };
  c.globalAlpha = 0.3 * k; blob(1, 0); c.fillStyle = z.slow ? '#c6ddea' : '#f1e0ca'; c.fill();
  c.globalAlpha = 0.85 * k; c.lineWidth = 1.8; c.strokeStyle = z.slow ? '#e8f4ef' : '#fff0d7'; c.stroke();
  c.globalAlpha = 0.38 * k; blob(0.86, -R * 0.02); c.lineWidth = 0.8; c.stroke();
  c.globalAlpha = 0.67 * k; c.fillStyle = '#fff4dc'; c.beginPath(); c.ellipse(z.x - R * 0.35, z.y - R * 0.22, R * 0.19, R * 0.048, -0.25, 0, TAU); c.fill();
  for (let i = 0; i < 4; i++) { const a = s * 5 + i * 1.6, d = R * (1.08 + 0.12 * Math.sin(s + i)), x = z.x + Math.cos(a) * d, y = z.y + Math.sin(a) * d * 0.7, rr = R * (0.055 + 0.022 * Math.sin(s * 2 + i)); c.globalAlpha = 0.62 * k; pen(c, 1); ell(c, x, y, rr, rr * 0.8, z.slow ? '#e8f4ef' : '#fff0d7'); }
  if (z.tick > 0.3) { c.globalAlpha = 0.35 * k; c.strokeStyle = '#cfdcea'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(z.x, z.y, R * (1 - (z.tick - 0.3) * 3), R * 0.7 * (1 - (z.tick - 0.3) * 3), 0, 0, TAU); c.stroke(); }
  c.globalAlpha = 1;
}
/* a newspaper twister: wind rings widening upward, sheets of paper circling them (back half dimmed, front half on top) */
function drawTwister(c, z, gt) {
  const k = Math.min(1, (z.max - z.life) / 0.25, z.life / 0.4), R = z.r * k, Hh = Math.min(116, z.r * 1.7) * k, sp = gt * 4.8 * z.spin, lean = Math.sin(z.wob) * R * 0.18;
  const lvl = h => ({ x: z.x + lean * h, y: z.y - 4 - h * Hh, w: R * (0.22 + 0.85 * h) });
  const sheet = (j, front) => {
    const h = (j * 0.381 + gt * 0.45) % 1, L = lvl(h), a = sp + j * 2.39, s = Math.sin(a); if ((s > 0) !== front) return;
    c.save(); c.globalAlpha = (front ? 0.94 : 0.38) * k * Math.min(1, (1 - h) * 5); c.translate(L.x + Math.cos(a) * L.w, L.y + s * L.w * 0.3); c.rotate(a * 0.8 + j); c.scale(0.7 + 0.3 * Math.abs(Math.cos(a)), 1);
    c.fillStyle = '#f7e8c9'; c.strokeStyle = '#51434e'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(-5, -5); c.lineTo(2, -6.7); c.lineTo(5, -3.5); c.lineTo(5, 6); c.lineTo(-5, 5); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#9f8c7f'; c.beginPath(); c.moveTo(-3, -1); c.lineTo(3, -1); c.moveTo(-3, 1); c.lineTo(3, 1); c.moveTo(-3, 3); c.lineTo(1, 3); c.stroke(); c.restore();
  };
  const N = Math.min(13, 6 + Math.round(z.r / 16));
  for (let j = 0; j < N; j++) sheet(j, false);
  c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const h = i / 3, L = lvl(h), a0 = sp * 0.8 + i * 1.1;
    c.globalAlpha = (0.26 + 0.26 * h) * k; c.strokeStyle = '#9fb3cf'; c.lineWidth = 1.6 + h;
    c.beginPath(); c.ellipse(L.x, L.y, L.w, L.w * 0.3, 0, a0, a0 + Math.PI * 1.25); c.stroke();
    c.globalAlpha = (0.21 + 0.2 * h) * k; c.strokeStyle = '#f6e8d5'; c.lineWidth = 1.15;
    c.beginPath(); c.ellipse(L.x, L.y, L.w * 0.92, L.w * 0.27, 0, a0 + 0.4, a0 + Math.PI * 0.9); c.stroke();
  }
  for (let j = 0; j < N; j++) sheet(j, true);
  c.globalAlpha = 1;
}
function zonesUpdate(dt) {
  for (const z of G.zones) {
    if (z.dead) continue; z.life -= dt; if (z.life <= 0) { z.dead = true; continue; }
    if (z.kind === 'puddle') {
      z.tick -= dt; if (z.tick > 0) continue; z.tick = 0.4;
      forNear(z.x, z.y, z.r, e => { if (Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) { hurt(e, z.dmg, z.src || 'spill'); if (z.slow) e.slow = 0.8; } });
    } else if (z.kind === 'twister') {
      const p = G.p;
      if (!z.tg || z.tg.dead || Math.random() < dt * 0.5) z.tg = randTarget(300);
      let ax = z.tg ? z.tg.x - z.x : 0, ay = z.tg ? z.tg.y - z.y : 0; const am = Math.hypot(ax, ay) || 1; ax /= am; ay /= am;
      const pd = Math.hypot(p.x - z.x, p.y - z.y) || 1; if (pd > 280) { ax += (p.x - z.x) / pd * 1.5; ay += (p.y - z.y) / pd * 1.5; }   // stay near the cat
      else if (pd < 150) { ax -= (p.x - z.x) / pd * 2.5; ay -= (p.y - z.y) / pd * 2.5; }   // but never drag the crowd onto it
      z.wob += dt * 2.4; ax += Math.cos(z.wob) * 0.7; ay += Math.sin(z.wob * 1.3) * 0.7;
      const m = Math.hypot(ax, ay) || 1, kk = Math.min(1, 2 * dt); z.vx += (ax / m * z.sp - z.vx) * kk; z.vy += (ay / m * z.sp - z.vy) * kk;
      z.x += z.vx * dt; z.y += z.vy * dt;
      const RR = z.r * 1.7;
      forNear(z.x, z.y, RR, e => {
        if (e.T.prop || e.T.boss || e.heavy) return;
        const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy) || 1; if (d > RR + e.r) return;
        const pull = Math.min(Math.max(0, d - 8), 120 * dt), swirl = 90 * dt * z.spin;
        e.x += dx / d * pull - dy / d * swirl; e.y += dy / d * pull + dx / d * swirl;
      });
      z.tick -= dt; if (z.tick > 0) continue; z.tick = 0.5;
      forNear(z.x, z.y, z.r, e => { if (Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) hurt(e, z.dmg, z.src || 'newspaper'); });
      if (Math.random() < 0.7) part({ k: 'chip', x: z.x + rand(-z.r, z.r) * 0.6, y: z.y, z: rand(10, z.r * 1.5), vx: rand(-90, 90), vy: rand(-40, 40), vz: rand(60, 160), rot: rand(TAU), vr: rand(-12, 12), sz: rand(5, 8), col: '#f4f1e8', life: 0.9 });
    } else {
      z.arm -= dt; if (z.arm > 0) continue; let hit = false;
      forNear(z.x, z.y, z.r, e => { if (!hit && !e.T.prop && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) hit = true; });
      if (hit) { z.dead = true; boom(z.x, z.y, z.boom, z.dmg, z.src || 'boxtrap', { stun: z.stun, col: z.bcol || '#d9a66b' }); }
    }
  }
}

/* ───────── street cats: rescue and squad ───────── */
const ALLY = GN.ALLY, RESCUE_R = 58;
/* Korean particle after a name: jo('보리', '가', '이') -> '보리가' */
function jo(word, noFinal, withFinal) { const c = word.charCodeAt(word.length - 1) - 0xac00; return word + (c >= 0 && c <= 11171 && c % 28 ? withFinal : noFinal); }
function pickName() {
  const used = new Set([...G.squad, ...G.rescues, ...G.rescued, ...save.home.cats].map(x => x.name));
  const free = GN.NAMES.filter(n => !used.has(n)); return pick(free.length ? free : GN.NAMES);
}
/* Street encounters and team bonuses. Rebuild only when the party changes. */
const ROLE_BY_KIND = { swipe:'근접', pounce:'근접', shot:'원거리', beam:'원거리', zap:'원거리',
  chill:'수비', tank:'수비', heal:'돌봄', magnet:'돌봄' };
const allyRole = breed => ROLE_BY_KIND[GN.ALLY[breed].kind];
const TEAMS = [
  ['rush','골목대장단','근접 2 · 8초마다 주변 적 밀쳐내기', a => a.근접 >= 2],
  ['shot','집중 사냥','원거리 2 · 무리 피해 +35%', a => a.원거리 >= 2],
  ['guard','든든한 등','수비 1 + 돌봄 1 · 동료 이탈 확률 절반', a => a.수비 && a.돌봄],
  ['care','다정한 앞발','돌봄 2 · 10초마다 체력 4% 회복', a => a.돌봄 >= 2],
  ['mix','무지개 원정대','역할 3종 · 수집 반경 +25%', a => Object.keys(a).length >= 3],
  ['family','대가족','6마리 · 12초마다 합동 충격파', (_, n) => n >= 6]
];
function refreshTeam() {
  const s = G.street, a = {}, next = {};
  for (const m of G.squad) { const k = allyRole(m.breed); a[k] = (a[k] || 0) + 1; }
  const added = [];
  for (const [id, name, , test] of TEAMS) if (test(a, G.squad.length)) {
    next[id] = true;
    if (!s.team[id]) added.push(name);
  }
  s.team = next;
  s.stats.teamMax = Math.max(s.stats.teamMax, Object.keys(next).length);
  if (added.length) toast('무리 시너지 · ' + added.join(' + '));
}
function teamTick() {
  const s = G.street, p = G.p;
  if (s.team.rush && G.t >= s.rushAt) {
    s.rushAt = G.t + 8; boom(p.x,p.y,115,12 + G.level,'squad',{col:COL.mint});
  }
  if (s.team.care && G.t >= s.careAt) {
    s.careAt = G.t + 10; p.hp = Math.min(p.maxHp,p.hp + p.maxHp * 0.04);
    glow(p.x,p.y,58,COL.mint,0.5,0.6);
  }
  if (s.team.family && G.t >= s.familyAt) {
    s.familyAt = G.t + 12; boom(p.x,p.y,215,30 + 3 * G.level,'squad',{col:COL.butter,stun:0.5});
  }
}
// A clean pass must enter the narrow band and leave it without contact.
function graze(o, gap) {
  const p = G.p, s = G.street;
  if (G.dev || o.spent || o.dead) return;
  if (gap < 0 || p.inv > 0 || p.jump || p.hide > 0 || !s.walking || G.t < s.ready) {
    if (gap <= 18 || o.near) o.spent = true;
    return;
  }
  if (gap <= 18) { o.near = true; return; }
  if (!o.near) return;
  o.spent = true; s.ready = G.t + 7; s.fast = G.t + 1.4; s.stats.dashes++;
  boom(p.x,p.y,102,9 + G.level,'skill',{col:COL.mint});
  G.fx.push({type:'shout',x:p.x,y:p.y-14,text:'우다다!',t:0,life:0.8});
  sfx('meow');
}
const EVENTS = [
  { name:'빨간 점', goal:'점 3번 잡기', icon:'laser', reward:'시간 정지 5초', count:3 },
  { name:'생선 트럭', goal:'생선 3개 줍기', icon:'fishbone', reward:'체력 25% 회복', count:3 },
  { name:'길 잃은 택배', goal:'상자 곁에서 2초', icon:'tuna', reward:'사료와 동전 끌어오기' },
  { name:'심야 급식소', goal:'밥그릇 곁에서 3초', icon:'bowl', reward:'무리 강화 15초 + 체력 15% 회복' }
];
function streetTarget(radius) {
  let q;
  for (let i = 0; i < 12; i++) {
    const a = rand(TAU), p = G.p;
    q = {x:p.x + Math.cos(a)*radius, y:p.y + Math.sin(a)*radius};
    mapCollide(q,24,true);
    if (Math.hypot(q.x-p.x,q.y-p.y) >= radius*0.7) break;
  }
  return q;
}
function placeUpdate(dt) {
  const p=G.p, s=G.street;
  for (const [i,def] of GN.PLACES.entries()) {
    if (G.t < (G.short?GN.WALK.places[i]:def.at)) break;
    let q=s.places[i];
    if (q && q.owned) continue;
    if (!q && (G.boss && !G.boss.dead)) continue;
    if (!q || Math.hypot(q.x-p.x,q.y-p.y)>1700) {
      let point;
      for (let attempt=0;attempt<12;attempt++) {
        const candidate=streetTarget(385);
        if (!s.places.some(other=>other && Math.hypot(other.x-candidate.x,other.y-candidate.y)<180)) {
          point=candidate; break;
        }
      }
      if (!point) continue;
      if (!q) banner(def.name+' · 4초 버티기');
      q=s.places[i]={...point,progress:0,owned:false};
    }
    const near=Math.hypot(q.x-p.x,q.y-p.y)<=86;
    q.progress=clamp(q.progress+(near ? dt : -dt*0.5),0,4);
    if (q.progress<4) continue;
    q.owned=true; s.stats.places++; sfx('win');
    banner(def.name+' 확보!'); toast(def.effect);
    if (i===0) s.nextMeal=G.t+30;
    if (i===2) G.rescueSpd*=1.4;
  }
  if (G.t>=s.nextMeal) {
    p.hp=Math.min(p.maxHp,p.hp+p.maxHp*0.04); s.nextMeal=G.t+30;
    glow(p.x,p.y,40,COL.mint,0.4,0.6);
  }
}
function drawPlaces(c,cx,cy) {
  const s=G.street;
  for (const [i,q] of s.places.entries()) {
    if (!q) continue;
    const def=GN.PLACES[i], dx=(q.x-cx)*ZOOM, dy=(q.y-cy)*ZOOM;
    const edge=Math.min(1,(W/2-30)/(Math.abs(dx)||1),Math.max(10,H/2-(dy<0?145:96))/(Math.abs(dy)||1));
    if (edge<1 && q.owned) continue;
    c.save(); c.translate(W/2+dx*edge,H/2+dy*edge);
    const color=q.owned?'#77d8a1':'#a2d9ff';
    c.fillStyle=color; c.strokeStyle=INK; c.lineWidth=2;
    if (edge<1) {
      c.save(); c.rotate(Math.atan2(dy,dx)); c.beginPath(); c.moveTo(25,0); c.lineTo(10,-10); c.lineTo(10,10); c.closePath(); c.fill(); c.stroke(); c.restore();
    } else {
      const r=86*ZOOM;
      c.beginPath(); c.arc(0,0,r,0,TAU); c.fillStyle=color+'22'; c.fill();
      c.strokeStyle=color; c.stroke(); c.lineWidth=5; c.strokeStyle='#ffda79';
      c.beginPath(); c.arc(0,0,r,-Math.PI/2,-Math.PI/2+TAU*q.progress/4); c.stroke();
      c.font='14px GalmuriTitle,sans-serif'; c.textAlign='center'; c.lineWidth=4; c.strokeStyle=INK; c.fillStyle='#fff8df';
      const label=def.name+(q.owned?' ✓':q.progress?' '+Math.floor(25*q.progress)+'%':' · 4초');
      c.strokeText(label,0,-r-7); c.fillText(label,0,-r-7);
      c.translate(0,-r+16);
    }
    c.beginPath(); c.arc(0,0,15,0,TAU); c.lineWidth=2; c.strokeStyle=INK; c.fillStyle=color; c.fill(); c.stroke();
    drawIco(c,def.ico,0,0,24); c.restore();
  }
}

function streetUpdate(dt) {
  const s = G.street, p = G.p;
  if (G.dev || G.endT >= 0) return;
  placeUpdate(dt); teamTick();
  if (G.endT >= 0) return;
  if (!REDUCED && G.t < s.fast && s.walking && G.t >= s.trailAt) {
    s.trailAt = G.t + 0.055;
    part({k:'glow',x:p.x,y:p.y,r:14,col:COL.mint,life:0.24,a:0.55});
  }
  if (!s.event && G.t >= s.next && !(G.boss && !G.boss.dead) && G.nextBoss - G.t > 40 && G.t >= G.hordeUntil) {
    if (!s.bag.length) s.bag = [0,1,2,3];
    const id = s.bag.splice(G.daily?G.daily.key%s.bag.length:Math.floor(rand(s.bag.length)),1)[0], info = EVENTS[id];
    const points = [streetTarget(290)];
    if (id === 1) points.push(streetTarget(240),streetTarget(350));
    s.event = {id,info,points,until:G.t+32,progress:0};
    s.next = G.t + (G.short?100:285); s.stats.events++;
    banner(info.name + ' · ' + info.goal); sfx('meow');
  }
  const e = s.event;
  if (!e) return;
  if (G.t >= e.until) { s.event = null; return; }
  const {id,points,info} = e;
  const i = points.findIndex(q => Math.hypot(q.x-p.x,q.y-p.y) <= (info.count ? 38 : 65));
  if (info.count) {
    if (i < 0) return;
    points.splice(i,1); e.progress++; sfx('pick');
    if (e.progress < info.count) { if (id === 0) points.push(streetTarget(180)); return; }
  } else {
    e.progress = Math.max(0,e.progress + (i < 0 ? -dt : dt) / (id === 2 ? 2 : 3));
    if (e.progress < 1) return;
  }
  if (id === 0) G.freeze = Math.max(G.freeze,5);
  if (id === 1 || id === 3) p.hp = Math.min(p.maxHp,p.hp+p.maxHp*(id === 1 ? 0.25 : 0.15));
  if (id === 2) collect({type:'bell'});
  if (id === 3) G.squadBuff = Math.max(G.squadBuff,15);
  s.stats.completed++; s.event = null; banner(info.name + ' 성공! ' + info.reward); sfx('box');
}
function drawStreet(c,cx,cy) {
  const e = G.street.event; if (!e) return;
  c.save();
  for (const q of e.points) {
    const x = W/2+(q.x-cx)*ZOOM, y = H/2+(q.y-cy)*ZOOM;
    const visible = x >= 20 && x <= W-20 && y >= 20 && y <= H-20;
    const u = visible ? x : clamp(x,24,W-24), v = visible ? y : clamp(y,Math.min(148,H*0.35),H-68);
    c.save(); c.translate(u,v);
    c.lineWidth = 3; c.strokeStyle = '#673a33'; c.fillStyle = '#ffe494';
    if (u !== x || v !== y) {
      c.save(); c.rotate(Math.atan2(y-v,x-u)); c.beginPath(); c.moveTo(22,0); c.lineTo(12,-8); c.lineTo(12,8); c.closePath(); c.stroke(); c.fill(); c.restore();
    } else {
      c.beginPath(); c.arc(0,0,(e.info.count ? 38 : 65)*ZOOM,0,TAU);
      c.fillStyle = '#ffd55d33'; c.fill(); c.strokeStyle = '#ffdf82'; c.stroke();
      if (!e.info.count) { c.beginPath(); c.arc(0,0,65*ZOOM,-Math.PI/2,TAU*e.progress-Math.PI/2); c.strokeStyle=COL.mint; c.lineWidth=6; c.stroke(); }
    }
    c.beginPath(); c.arc(0,0,15,0,TAU); c.fillStyle='#fff1bf'; c.fill(); c.strokeStyle=INK; c.stroke();
    if (e.id === 0) { c.fillStyle='#ec4041'; c.beginPath(); c.arc(0,0,8,0,TAU); c.fill(); }
    else { c.scale(0.68,0.68); icon(c,e.info.icon); }
    c.restore();
  }
  const n = e.info.count ? ' '+e.progress+'/3' : ' '+Math.floor(e.progress*100)+'%';
  const label = e.info.goal+n+' · '+Math.ceil(e.until-G.t)+'초';
  c.font='14px GalmuriTitle,sans-serif'; c.textAlign='center'; c.textBaseline='middle';
  const w = c.measureText(label).width+24;
  if (G.boss && !G.boss.dead) c.translate(0,-62);
  c.fillStyle='#39251fee'; c.beginPath(); if (c.roundRect) c.roundRect(W/2-w/2,H-44,w,28,14); else c.rect(W/2-w/2,H-44,w,28); c.fill();
  c.fillStyle='#ffe494'; c.fillText(label,W/2,H-30); c.restore();
}

function newMember(breed, name, x, y) { return { breed, name, x, y, face: 1, moving: false, t: rand(0.2, 0.6), stars: 1, companion: false, mode: 'follow', tg: null, seed: Math.random() }; }
function spawnRescue(o = {}) {
  const p = G.p, a = o.ang ?? rand(TAU), d = o.dist ?? rand(360, 560);
  const [rx, ry] = o.x !== undefined ? [o.x, o.y] : spawnPos(a, d);
  const escortBox = G.stageId === 'alley' && !G.dev && !G.escortOffered && !o.member && !o.scared;
  if (escortBox) G.escortOffered = true;
  G.rescues.push({ x: rx, y: ry, escortBox, breed: o.breed || pick(Object.keys(CATS)), name: o.name || pickName(),
    prog: 0, need: o.need || 3, scared: !!o.scared, member: o.member || null, seed: Math.random(), dead: false });
  if (!G.rescueTold) { G.rescueTold = true; banner(escortBox ? '아깽이 발견! 호위하려면 상자 곁에 머무세요' : '갇힌 길고양이 발견! 곁에 머물러 구해주세요'); }
}
function rescueDone(r) {
  const p = G.p; r.dead = true; sfx('meow'); sfx('box'); padRumble(90, 0.3);
  G.fx.push({ type: 'ring', x: r.x, y: r.y, r: RESCUE_R, t: 0, life: 0.45, col: COL.mint });
  if (r.member) { r.member.x = r.x; r.member.y = r.y; r.member.mode = 'follow'; r.member.joinedAt = G.t; G.squad.push(r.member); refreshTeam(); banner(jo(r.name, '가', '이') + ' 돌아왔다!'); return; }
  G.rescueCount++;
  const memory={stage:G.stageId,at:Math.floor(G.t),escort:!!r.shelter};
  if (!r.shelter && G.squad.length < G.squadMax) {
    const m = newMember(r.breed, r.name, r.x, r.y); m.joinedAt = G.t; G.squad.push(m); refreshTeam(); G.rescued.push({ memory, breed: r.breed, name: r.name, member: m });
    banner(jo(r.name, '를', '을') + ' 구했다! 무리에 들어왔다');
  } else {
    G.rescued.push({ memory, breed: r.breed, name: r.name, member: null });
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.25); for (let i = 0; i < 4; i++) drop('xp', r.x + rand(-20, 20), r.y + rand(-20, 20), 10);
    banner(jo(r.name, '를', '을') + ' 구했다! 아지트로 먼저 보냈다');
  }
}
/* a hit can make the last cat in line bolt and hide nearby; it has to be fetched again */
function scareOne() {
  const m = [...G.squad].reverse().find(x => !x.companion); if (!m) return;
  G.lastScare = G.t; G.squad.splice(G.squad.indexOf(m), 1); refreshTeam();
  const a = rand(TAU); spawnRescue({ x: m.x + Math.cos(a) * 130, y: m.y + Math.sin(a) * 130, breed: m.breed, name: m.name, scared: true, need: 1.2, member: m });
  toast(jo(m.name, '가', '이') + ' 놀라서 숨었어요! 가까이 가서 다시 데려오세요');
}
function startEscort(r) {
  const [x, y] = spawnPos(rand(TAU), rand(2600, 3000));
  r.shelter = { x, y };
  mapCollide(r.shelter, 52, true);
  r.path = []; r.face = G.p.face; r.moving = false; r.hidden = false;
  r.lastHits = G.log.hits; r.braveUntil = G.t + 3;
  sfx('meow'); banner('아깽이가 따라와요! 초록 집까지 함께 가세요');
}

function updateEscort(r, dt) {
  const p = G.p, distance = Math.hypot(p.x - r.x, p.y - r.y);
  const startled = G.log.hits > r.lastHits && distance < 135 && G.t >= r.braveUntil;
  r.lastHits = G.log.hits;
  if (!r.hidden && (startled || distance > 200 || r.path.length > 28)) {
    r.hidden = true; r.moving = false; r.path.length = 0; r.prog = 0;
    toast('아깽이가 숨었어요. 곁에 잠시 머물러 주세요');
  }
  if (r.hidden) {
    r.prog = distance < 44 ? r.prog + dt : 0;
    if (r.prog < 0.7) return;
    r.hidden = false; r.braveUntil = G.t + 5; sfx('meow');
  }
  // Record actual footsteps so a turn around a dumpster is followed in order.
  const last = r.path[r.path.length - 1] || r;
  if (Math.hypot(p.x - last.x, p.y - last.y) >= 9) r.path.push({ x: p.x, y: p.y });
  let budget = Math.max(165, p.spd * 1.15) * dt;
  const atShelter = Math.hypot(p.x - r.shelter.x, p.y - r.shelter.y) <= 60;
  const lag = atShelter ? 0 : 2;
  r.moving = r.path.length > lag;
  while (budget > 0 && r.path.length > lag) {
    const next = r.path[0], dx = next.x - r.x, dy = next.y - r.y;
    const d = Math.hypot(dx, dy), step = Math.min(budget, d);
    if (Math.abs(dx) > 0.5) r.face = Math.sign(dx);
    if (d > 0) { r.x += dx / d * step; r.y += dy / d * step; }
    budget -= step;
    if (step === d) r.path.shift();
  }
  if (Math.hypot(r.x - r.shelter.x, r.y - r.shelter.y) <= 50 && atShelter) rescueDone(r);
}

function rescuesUpdate(dt) {
  const p = G.p;
  if (G.t >= G.nextRescue) { G.nextRescue = G.t + (G.short?21:GN.RESCUE_EVERY); if (G.rescues.filter(r => !r.scared).length < 2) spawnRescue(); }
  for (const r of G.rescues) {
    if (r.shelter) { if (G.endT < 0) updateEscort(r, dt); continue; }
    const d = Math.hypot(r.x - p.x, r.y - p.y);
    if (d > 1700) { const a = rand(TAU), k = rand(360, 560); r.x = p.x + Math.cos(a) * k; r.y = p.y + Math.sin(a) * k; r.prog = 0; }
    if (d < RESCUE_R) { r.prog += dt * G.rescueSpd * G.p.rescueMul; if (r.prog >= r.need) { if (r.escortBox) startEscort(r); else rescueDone(r); } }
    else r.prog = Math.max(0, r.prog - dt * 0.7);
  }
  G.rescues = G.rescues.filter(r => !r.dead);
}
const allyDmg = (m, base) => base * (1 + G.level * 0.035) * (1 + 0.5 * (m.stars - 1)) * (m.companion ? G.compMul : 1) * G.p.squadMul * (G.street.places[2]?.owned ? 1.2 : 1) * (G.street.team.shot ? 1.35 : 1) * (G.squadBuff > 0 ? 1.5 : 1);
function allyNear(m, R) { let best = null, bd = R * R; forNear(m.x, m.y, R, e => { if (e.T.prop) return; const d = (e.x - m.x) ** 2 + (e.y - m.y) ** 2; if (d < bd) { bd = d; best = e; } }); return best; }
function allyAct(m, dt) {
  const A = ALLY[m.breed], p = G.p; m.t -= dt;
  if (m.mode === 'go') {
    const e = m.tg; if (!e || e.dead || Math.hypot(e.x - p.x, e.y - p.y) > 280) { m.mode = 'follow'; return; }
    const dx = e.x - m.x, dy = e.y - m.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, 340 * dt); m.x += dx / d * s; m.y += dy / d * s; m.face = dx > 0 ? 1 : -1; m.moving = true;
    if (d < e.r + 10) { hurt(e, allyDmg(m, A.dmg), 'squad', dx / d * 90, dy / d * 90); m.mode = 'follow'; m.t = A.cd; }
    return;
  }
  if (m.t > 0) return;
  switch (A.kind) {
    case 'swipe': {
      const R = 44; if (!allyNear(m, R + 14)) { m.t = 0.15; return; }
      forNear(m.x, m.y, R, e => { const dx = e.x - m.x, dy = e.y - m.y, d = Math.hypot(dx, dy) || 1; if (d < R + e.r) hurt(e, allyDmg(m, A.dmg), 'squad', dx / d * 110, dy / d * 110); });
      G.fx.push({ type: 'slash', x: m.x, y: m.y, ang: 0, r: R, full: true, t: 0, life: 0.18 }); break;
    }
    case 'shot': {
      const e = allyNear(m, 360); if (!e) { m.t = 0.2; return; }
      const a = Math.atan2(e.y - m.y, e.x - m.x);
      G.shots.push({ kind: 'hair', x: m.x, y: m.y - 4, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, r: 6, dmg: allyDmg(m, A.dmg), pierce: A.pierce || 1, life: 1.4, hit: [], dead: false, src: 'squad', ico: A.ico }); break;
    }
    case 'pounce': { const e = allyNear(m, 170); if (!e) { m.t = 0.2; return; } m.mode = 'go'; m.tg = e; return; }
    case 'chill': forNear(m.x, m.y, 72, e => { if (Math.hypot(e.x - m.x, e.y - m.y) < 72 + e.r && !e.T.prop) { e.slow = 0.7; hurt(e, allyDmg(m, A.dmg), 'squad'); } }); break;
    case 'tank': forNear(m.x, m.y, 40, e => { const dx = e.x - m.x, dy = e.y - m.y, d = Math.hypot(dx, dy) || 1; if (d < 30 + e.r && !e.T.prop) hurt(e, allyDmg(m, A.dmg), 'squad', dx / d * 260, dy / d * 260); }); break;
    case 'zap': { const e = allyNear(m, 260); if (!e) { m.t = 0.25; return; } G.fx.push({ type: 'bolt', x1: m.x, y1: m.y - 10, x2: e.x, y2: e.y, seed: rand(100), t: 0, life: 0.16 }); hurt(e, allyDmg(m, A.dmg), 'squad'); sfx('zap'); break; }
    case 'beam': { const e = allyNear(m, 150); if (!e) { m.t = 0.15; return; } G.fx.push({ type: 'beam', x1: m.x, y1: m.y - 6, x2: e.x, y2: e.y, t: 0, life: 0.12 }); hurt(e, allyDmg(m, A.dmg), 'squad'); break; }
    case 'heal': if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + A.dmg * (1 + 0.5 * (m.stars - 1))); G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 30, t: 0, life: 0.35, col: COL.mint }); } break;
    case 'magnet': for (const q of G.picks) if ((q.type === 'xp' || q.type === 'coin') && Math.hypot(q.x - m.x, q.y - m.y) < 260) q.pull = true; gainCoins(m.stars); break;
  }
  m.t = A.cd;
}
/* the squad walks in single file along the player's recent path */
function squadUpdate(dt) {
  const p = G.p, T = G.trail;
  if (!T.length || Math.hypot(T[0].x - p.x, T[0].y - p.y) > 6) { T.unshift({ x: p.x, y: p.y }); if (T.length > 64) T.pop(); }
  G.squad.forEach((m, i) => {
    allyAct(m, dt); if (m.mode === 'go') return;
    const k = (i + 1) * 4, tp = T[Math.min(k, T.length - 1)] || p, behind = T.length > k ? 0 : (k - T.length + 1) * 6;
    const tx = tp.x - p.fx * behind, ty = tp.y - p.fy * behind, dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
    if (d > 500) { m.x = tx; m.y = ty; return; }
    if (d > 1.5) { const s = Math.min(d, Math.max(p.spd * 1.1, d * 6) * dt); m.x += dx / d * s; m.y += dy / d * s; if (Math.abs(dx) > 0.4) m.face = dx > 0 ? 1 : -1; m.moving = d > 3; } else m.moving = false;
  });
}
function snowflake(c, x, y, r) { c.save(); c.translate(x, y); c.strokeStyle = '#5fa8e6'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); } c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 0.9; c.stroke(); c.restore(); }
function drawSquadCat(c, m, gt, scale) {
  const joining = m.joinedAt !== undefined && gt - m.joinedAt < 0.46;
  const lift = joining && !REDUCED ? 9 * Math.sin(Math.PI * clamp((gt - m.joinedAt) / 0.46, 0, 1)) : 0;
  c.save(); c.translate(m.x, m.y - lift); c.scale(m.face * scale, scale);
  drawCat(c, CATS[m.breed].look, REDUCED ? 0 : gt + m.seed * 3, m.moving && !REDUCED, joining ? { mood: 'happy' } : undefined);
  c.restore();
}
function cardboardFace(c, fill, ...points) {
  c.beginPath(); c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath(); c.fillStyle = fill; c.fill(); c.stroke();
}
function drawRescueBox(c, r, gt) {
  const progress = clamp(r.prog / r.need, 0, 1);
  c.save(); c.translate(r.x, r.y);
  c.fillStyle = '#30273465'; c.beginPath(); c.ellipse(1, 17, 26, 7, 0, 0, TAU); c.fill();
  pen(c, 1.3);
  cardboardFace(c, '#ae7753', -23, -1, -11, -11, 14, -11, 23, -2, 18, 17, -18, 17);
  cardboardFace(c, '#e3aa72', -23, -1, -14, -17, 14, -18, 23, -2, 11, -5, -14, -5);
  cardboardFace(c, '#6d493e', -19, 1, -12, -6, 14, -6, 20, 0, 12, 7, -12, 8);
  c.save();
  c.beginPath(); c.rect(-20, -26, 42, 34); c.clip();
  c.translate(-2, -1 - progress * 7); c.scale(0.68, 0.68);
  drawCat(c, CATS[r.breed].look, REDUCED ? 0 : gt + r.seed * 3, false, { mood: 'curious' });
  c.restore();
  cardboardFace(c, '#ce975f', -21, 4, -13, 8, 21, 3, 19, 19, -17, 22);
  cardboardFace(c, '#ecc18c', -21, 4, -15, 2, 20, 0, 21, 3, -13, 8);
  c.fillStyle = '#f2d0a2'; c.fillRect(10, 8, 5, 10);
  c.restore();
}
function drawShelterIcon(c, x, y) {
  c.save(); c.translate(x, y); c.fillStyle = '#c5efdc'; c.strokeStyle = INK; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-16, -1); c.lineTo(0, -14); c.lineTo(16, -1);
  c.lineTo(13, -1); c.lineTo(13, 12); c.lineTo(-13, 12); c.lineTo(-13, -1); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#386456'; c.fillRect(-4, 2, 8, 10); c.restore();
}
function drawRescue(c, r, gt) {
  if (r.shelter) {
    if (r.hidden) drawRescueBox(c, r, gt);
    else drawSquadCat(c, r, gt, 0.58);
    c.save(); c.fillStyle = r.hidden ? '#f8d3ad' : '#d9f5dd'; c.strokeStyle = INK;
    c.font = '13px GalmuriTitle,sans-serif'; c.textAlign = 'center'; c.lineWidth = 3;
    const label = r.hidden ? '무서워! 곁에 있어줘' : r.name;
    c.strokeText(label, r.x, r.y - 24); c.fillText(label, r.x, r.y - 24); c.restore(); return;
  }
  c.save(); c.setLineDash([3, 7]); c.lineDashOffset = REDUCED ? 0 : -gt * 8;
  c.strokeStyle = r.scared ? '#f3b49bc9' : '#dcf2daba'; c.lineWidth = 1.5; c.beginPath(); c.arc(r.x, r.y, RESCUE_R, 0, TAU); c.stroke(); c.restore();
  if (r.scared) { drawSquadCat(c, { x: r.x + (REDUCED ? 0 : Math.sin(gt * 40) * 1.2), y: r.y, face: Math.sin(r.seed * 9) > 0 ? 1 : -1, breed: r.breed, moving: false, seed: r.seed }, gt, 0.72); }
  else drawRescueBox(c, r, gt);
  const by = r.y - 38 + (REDUCED ? 0 : Math.sin(gt * 5 + r.seed * 6) * 2), txt = r.scared ? '무서워!' : r.escortBox ? '같이 가줘!' : allyRole(r.breed) + ' · 도와줘!';
  c.font = '12px GalmuriTitle, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(txt).width + 14;
  c.fillStyle = '#fff0d8'; c.strokeStyle = '#533a36'; c.lineWidth = 1.3; c.beginPath(); c.roundRect ? c.roundRect(r.x - w / 2, by - 10, w, 20, 8) : c.rect(r.x - w / 2, by - 10, w, 20); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(r.x - 4, by + 9.5); c.lineTo(r.x, by + 15); c.lineTo(r.x + 4, by + 9.5); c.fill(); c.stroke();
  c.fillStyle = INK; c.fillText(txt, r.x, by + 0.5); c.textBaseline = 'alphabetic';
  if (r.prog > 0) { c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(r.x, r.y - 2, 30, -Math.PI / 2, -Math.PI / 2 + TAU * r.prog / r.need); c.stroke(); c.strokeStyle = COL.mint; c.lineWidth = 4; c.stroke(); }
}
/* bubbles at the screen edge point toward cats waiting off screen */
function drawRescueArrows(c, camx, camy, gt) {
  for (const r of G.rescues) {
    const goal = r.shelter && !r.hidden;
    const target = goal ? r.shelter : r;
    const sx = (target.x - camx) * ZOOM + W / 2, sy = (target.y - camy) * ZOOM + H / 2;
    if (sx > 0 && sx < W && sy > 0 && sy < H) continue;
    const x = clamp(sx, 34, W - 34), y = clamp(sy, 130, H - 70), a = Math.atan2(sy - y, sx - x), pulse = 1 + Math.sin(gt * 6) * 0.06;
    c.save(); c.translate(x, y); c.scale(pulse, pulse);
    c.fillStyle = goal ? COL.mint : r.scared || r.hidden ? COL.salmon : COL.butter; c.strokeStyle = INK; c.lineWidth = 2;
    c.beginPath(); c.moveTo(Math.cos(a) * 31, Math.sin(a) * 31); c.lineTo(Math.cos(a + 0.45) * 20, Math.sin(a + 0.45) * 20); c.lineTo(Math.cos(a - 0.45) * 20, Math.sin(a - 0.45) * 20); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.stroke();
    c.beginPath(); c.arc(0, 0, 19.5, 0, TAU); c.clip();
    if (goal) drawShelterIcon(c, 0, 0);
    else { c.translate(-2, 6); c.scale(0.68, 0.68); drawCat(c, CATS[r.breed].look, gt, false); }
    c.restore();
  }
}

/* ───────── active skill ───────── */
const SKILLS = GN.SKILLS;
function skillKey() { return PAD.on ? 'A' : (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? '' : 'Space'; }
function useSkill() {
  if (state !== 'play' || !G || G.endT >= 0) return;
  const S = G.sk, p = G.p;
  if (S.cd > 0 || p.jump || p.hide > 0) { const b = $('#btnSkill'); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return; }
  S.max = SKILLS[S.id].cd * (1 - 0.08 * shopLv('skillcd')) * p.skillMul; S.cd = S.max; padRumble(60, 0.25); G.log.skills++;
  const lvl = 1 + G.level * 0.03, pw = 1 + 0.1 * shopLv('skillPow');
  if (S.id === 'jump') {
    const m = getMove(), d = Math.hypot(m.x, m.y), dx = d > 0.1 ? m.x / d : p.fx, dy = d > 0.1 ? m.y / d : p.fy;
    p.jump = { t: 0, dur: 0.34, vx: dx * 470 * pw, vy: dy * 470 * pw }; if (Math.abs(dx) > 0.15) p.face = dx > 0 ? 1 : -1; sfx('jump');
  } else if (S.id === 'hiss') {
    const R = 170 * pw; buildGrid();
    forNear(p.x, p.y, R, e => { if (e.T.prop) return; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (d > R + e.r) return; hurt(e, 6 * lvl, 'skill', dx / d * 520, dy / d * 520); if (!e.T.boss) e.stun = 1.3; });
    for (const b of G.ebul) if (Math.hypot(b.x - p.x, b.y - p.y) < 220) b.dead = true;
    G.fx.push({ type: 'ring', x: p.x, y: p.y, r: R, t: 0, life: 0.4, col: COL.salmon }, { type: 'shout', x: p.x, y: p.y, text: '하악!', t: 0, life: 0.7 });
    G.shake = 6; sfx('hiss');
  } else if (S.id === 'purr') {
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.25 * pw); G.squadBuff = Math.max(G.squadBuff, 6 * pw); sfx('meow');
    G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 70, t: 0, life: 0.5, col: COL.mint }, { type: 'shout', x: p.x, y: p.y, text: '골골~', t: 0, life: 0.8 }); glow(p.x, p.y, 60, COL.mint, 0.5, 0.8);
  } else if (S.id === 'frenzy') {
    G.frenzy = 5 * pw; sfx('lvl'); screenFlash('#bdeeb0', 0.22); G.fx.push({ type: 'shout', x: p.x, y: p.y, text: '폭주!', t: 0, life: 0.8 });
  } else if (S.id === 'call') {
    for (const r of G.rescues) if (r.scared && !r.dead) rescueDone(r);
    buildGrid(); for (const m of G.squad) { const e = allyNear(m, 420); if (e) { m.mode = 'go'; m.tg = e; } }
    G.squadBuff = Math.max(G.squadBuff, 3 * pw); sfx('meow'); G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 120, t: 0, life: 0.45, col: COL.butter }, { type: 'shout', x: p.x, y: p.y, text: '모여라!', t: 0, life: 0.8 });
  } else {
    p.hide = 2.5 * pw; sfx('box');
  }
}
function skillUpdate(dt) {
  const p = G.p; G.sk.cd = Math.max(0, G.sk.cd - dt); if (G.squadBuff > 0) G.squadBuff -= dt; if (G.frenzy > 0) G.frenzy -= dt; if (G.shieldT > 0) G.shieldT -= dt;
  if (p.hide > 0) { p.hide -= dt; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.08 * dt); if (p.hide <= 0) G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 40, t: 0, life: 0.3, col: COL.mint }); }
}
function landJump() {
  const p = G.p, R = 72, lvl = 1 + G.level * 0.03;
  forNear(p.x, p.y, R, e => { if (e.T.prop) return; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < R + e.r) hurt(e, 8 * lvl, 'skill', dx / d * 240, dy / d * 240); });
  G.fx.push({ type: 'ring', x: p.x, y: p.y + 8, r: R, t: 0, life: 0.3, col: '#ffffff' });
  for (let i = 0; i < 6; i++) { const a = rand(TAU), s = rand(40, 110); G.fx.push({ type: 'puff', x: p.x, y: p.y + 10, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.4, t: 0, life: rand(0.25, 0.4), r: rand(3, 5) }); }
}
function drawSkillIcon() { const cv2 = $('#skillIco'), c = cv2.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 96, 96); c.translate(48, 48); c.scale(2.4, 2.4); icon(c, SKILLS[G.sk.id].icon); }

/* ───────── enemies ───────── */
let shooter = null;   // the boss firing right now, so a bullet that kills the cat is credited to it
function bullet(x, y, a, sp, dmg) { G.ebul.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 7, dmg, life: 6, dead: false, src: shooter ? 'shot:' + shooter : 'bullet' }); }
// Alternate a signature attack and the regular moves. Phase 3 retargets once.
function bossSpecial(e,dt) {
  if (!(e.phase>=2)) return false;
  const p=G.p;
  if (e.mode==='rest') {
    e.mt-=dt;
    if (e.mt<=0) { e.mode='chase'; e.mt=2.6; }
    return true;
  }
  if (e.mode==='chase' && !e.normalNext && e.mt<=dt) {
    e.mode='signature'; e.warning=GN.PATTERNS.warning(e,p,false); e.missed=true; sfx('warn');
  }
  if (!e.warning) return false;
  const w=e.warning; w.left-=dt;
  if (w.left>0) return true;
  if (w.areas.some(a=>GN.PATTERNS.inside(a,p)) && !p.jump && !(p.hide>0)) {
    hurtPlayer(e.dmg*0.68,e.type); e.missed=false;
  }
  for (const a of w.areas) sparks(a.x,a.y,8,COL.salmon,0,Math.PI,180);
  sfx('boom');
  if (e.phase>=3 && !w.second) {
    e.warning=GN.PATTERNS.warning(e,p,true); sfx('warn');
  } else {
    e.warning=null; e.normalNext=true;
    e.mode=e.missed?'rest':'chase'; e.mt=e.missed?1.7:2.6;
  }
  return true;
}

function bossUpdate(e, dt, dx, dy, d) {
  if (bossSpecial(e,dt)) return;
  shooter = e.type;
  const p = G.p, T = e.T; e.mt -= dt;
  switch (e.mode) {
    case 'chase': e.x += dx * e.spd * dt; e.y += dy * e.spd * dt;
      if (e.mt <= 0) { e.normalNext=false; e.near = e.spent = false; e.mode = pick(T.abil); e.ms = 0; e.mt = { suck: 2.6, charge: 1.5, ring: 1.2, aimed: 1.5, summon: 0.6 }[e.mode]; if (e.mode === 'charge') { e.vx = dx; e.vy = dy; } sfx('warn'); }
      return;
    case 'suck': if (d < 560 && d > 30 && !p.jump && !(p.hide > 0)) { p.x -= dx * 105 * dt; p.y -= dy * 105 * dt; } break;
    case 'charge': if (e.mt < 0.8) { e.x += e.vx * 430 * dt; e.y += e.vy * 430 * dt; } else { e.vx = dx; e.vy = dy; } break;
    case 'ring': if (e.ms === 0 && e.mt < 0.9) { e.ms = 1; for (let i = 0; i < 14; i++) bullet(e.x, e.y, i / 14 * TAU, 150, e.dmg * 0.6); } else if (e.ms === 1 && e.mt < 0.4) { e.ms = 2; for (let i = 0; i < 14; i++) bullet(e.x, e.y, (i + 0.5) / 14 * TAU, 150, e.dmg * 0.6); } break;
    case 'aimed': { const k = Math.floor((1.5 - e.mt) / 0.45); if (k > e.ms - 1 && e.ms < 3) { e.ms++; const a = Math.atan2(dy, dx); for (let i = -2; i <= 2; i++) bullet(e.x, e.y, a + i * 0.2, 190, e.dmg * 0.6); } break; }
    case 'summon': if (e.ms === 0) { e.ms = 1; for (let i = 0, k = moreEnemies(7); i < k; i++) if (G.enemies.length < MAX_ENEMIES) { const a = rand(TAU); spawn(T.minion, { x: e.x + Math.cos(a) * 70, y: e.y + Math.sin(a) * 70 }); } } break;
  }
  if (e.mt <= 0) { e.mode = 'chase'; e.mt = rand(3.2, 5); }
}
function enemiesUpdate(dt) {
  const p = G.p, vr = viewR(), kdecay = Math.exp(-9 * dt), frozen = G.freeze > 0;
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.flash -= dt; e.slow -= dt; e.hitT -= dt;
    let dx = p.x - e.x, dy = p.y - e.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const T = e.T;
    if (p.hide > 0 && !T.boss && !T.dash && !T.prop) { const wa = e.seed * TAU + G.t * 0.5; dx = Math.cos(wa) * 0.6 - dx * 0.4; dy = Math.sin(wa) * 0.6 - dy * 0.4; }
    if (T.prop) { if (d > vr * 2.4) e.dead = true; continue; }
    if (frozen) continue;
    if (e.stun > 0) { e.stun -= dt; e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= kdecay; e.ky *= kdecay; continue; }
    if (T.dash) { e.x += e.vx * dt; e.y += e.vy * dt; e.life -= dt; if (e.life <= 0) e.dead = true; }
    else if (T.boss) { bossUpdate(e, dt, dx, dy, d); e.face = dx >= 0 ? 1 : -1; mapCollide(e, e.r * 0.7, false); }
    else {
      const zq = mapZone(e.x, e.y), sp = e.spd * (e.slow > 0 ? 0.45 : 1) * (zq.ice || zq.kind === 'track' ? 1 : zq.mul); let vx = dx * sp, vy = dy * sp;
      if (T.mv === 'wobble') { const w = Math.sin(G.t * 5 + e.seed * TAU) * 60; vx += -dy * w; vy += dx * w; }
      else if (T.mv === 'burst') { const b = 0.5 + 0.95 * Math.max(0, Math.sin(G.t * 2.2 + e.seed * TAU)); vx *= b; vy *= b; }
      else if (T.mv === 'zig') { const w = Math.sign(Math.sin(G.t * 1.6 + e.seed * TAU)) * sp * 0.8; vx = vx * 0.7 - dy * w; vy = vy * 0.7 + dx * w; }
      e.x += (vx + e.kx) * dt; e.y += (vy + e.ky) * dt; e.kx *= kdecay; e.ky *= kdecay; e.face = dx >= 0 ? 1 : -1;
      if (d > vr * 2.2) [e.x, e.y] = spawnPos(rand(TAU), vr);
      mapCollide(e, e.r * 0.75, true);
    }
    if (T.dash || (T.boss && e.mode === 'charge' && e.mt < 0.8)) graze(e, d - (e.r + p.r - 3));
    if (e.dmg > 0 && d < e.r + p.r - 3) hurtPlayer(e.dmg, e.elite ? 'elite:' + e.type : e.type);
  }
  if (frozen) return;
  for (const cell of grid.values()) {
    const n = cell.length; if (n < 2) continue;
    for (let i = 0; i < n; i++) { const a = cell[i]; if (a.fixed || a.dead) continue;
      for (let j = i + 1; j < n; j++) { const b = cell[j]; if (b.fixed || b.dead) continue;
        const ex = b.x - a.x, ey = b.y - a.y, dd = Math.hypot(ex, ey), min = (a.r + b.r) * 0.85;
        if (dd < min && dd > 0.01) { const k = (min - dd) / dd * 0.25; a.x -= ex * k; a.y -= ey * k; b.x += ex * k; b.y += ey * k; } } }
  }
  for (const b of G.ebul) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.life <= 0) { b.dead = true; continue; }
    const gap = Math.hypot(b.x - p.x, b.y - p.y) - (b.r + p.r - 3);
    graze(b,gap);
    if (gap < 0) { b.dead = true; hurtPlayer(b.dmg, b.src || 'bullet'); }
  }
}

/* ───────── pickups & fx ───────── */
function gainCoins(n) { const v = n * G.p.greed * GN.COIN_MUL; G.coins += v; G.earned += v; }
function collect(k) {
  const p = G.p;
  switch (k.type) {
    case 'xp': G.xp += k.val * p.growth * (G.short?3.5:1); sfx('pick'); break;
    case 'coin': case 'bag': gainCoins(k.val); sfx('coin'); break;
    case 'churu': p.hp = Math.min(p.maxHp, p.hp + 30 * (G.mood===4?1.3:1) * (1 + 0.2 * shopLv('healItem'))); sfx('coin'); G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 40, t: 0, life: 0.35, col: COL.mint }); break;
    case 'bell': for (const q of G.picks) if (q.type === 'xp' || q.type === 'coin' || q.type === 'bag') q.pull = true; sfx('coin'); break;
    case 'hiss': { screenFlash('#ffffff', 0.6); const vr = viewR(); for (const e of G.enemies) { if (e.dead || e.T.prop || Math.hypot(e.x - p.x, e.y - p.y) > vr) continue; hurt(e, e.heavy ? 300 : 99999, 'hiss'); }
      G.fx.push({ type: 'ring', x: p.x, y: p.y, r: vr, t: 0, life: 0.5, col: COL.salmon }); G.shake = 10; sfx('boom'); break; }
    case 'clock': G.freeze = 6; banner('모두 멈춰!'); sfx('box'); break;
    case 'box': G.boxes++; openBox(); break;
  }
}
function picksUpdate(dt) {
  const p = G.p;
  for (const k of G.picks) {
    const dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy) || 1;
    if (k.type==='box' && state==='box') continue;
    if (d < 17) { k.dead = true; collect(k); continue; }
    if (!k.pull && d < ((k.type === 'xp' || k.type === 'coin' || k.type === 'bag') ? p.magnet * (G.street.team.mix ? 1.25 : 1) : 44)) { k.pull = true; k.sp = -150; }
    if (k.pull) { k.sp = Math.min(k.sp + 1100 * dt, 680); k.x += dx / d * k.sp * dt; k.y += dy / d * k.sp * dt; }
  }
  while (G.xp >= G.need) { G.xp -= G.need; G.level++; G.need = xpNeed(G.level); G.pendingLv++; glow(p.x, p.y, 80, COL.butter, 0.5, 0.9); sparks(p.x, p.y, 12, COL.butter, -Math.PI / 2, 1.2, 380); G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 90, t: 0, life: 0.5, col: COL.butter }); }
}
function fxUpdate(dt) {
  for (const f of G.fx) {
    f.t += dt;
    if (f.type === 'puff') { f.x += f.vx * dt; f.y += f.vy * dt; }
    else if (f.type === 'num') f.y -= 40 * dt;
    if (f.t >= f.life) {
      f.dead = true;
      if (f.type === 'num') G.nums--;
      else if (f.type === 'can') { boom(f.x, f.y, f.r, f.dmg, f.src || 'tuna', { coin: f.coin, col: f.col || '#4fb7c9' }); }
      else if (f.type === 'pack') {
        const dx = Math.cos(f.ang), dy = Math.sin(f.ang), T = ENEMIES[G.stage.dasher];
        for (let i = 0; i < f.count && G.enemies.length < MAX_ENEMIES; i++) {
          const wing = i - (f.count - 1) / 2, side = wing * f.spacing, back = Math.abs(wing) * 24;
          const e = spawn(G.stage.dasher, { x: f.x - dx * back - dy * side, y: f.y - dy * back + dx * side });
          e.vx = dx * T.spd; e.vy = dy * T.spd; e.life = (f.len + back) / T.spd + 0.3;
        }
      }
      else if (f.type === 'warn') { const T = ENEMIES[G.stage.dasher], e = spawn(G.stage.dasher, { x: f.x, y: f.y }); e.vx = Math.cos(f.ang) * T.spd; e.vy = Math.sin(f.ang) * T.spd; e.life = f.len / T.spd + 0.3; }
    }
  }
}

/* ───────── vfx: particles, glow, hit-stop and screen flashes ─────────
   One rule for every effect: no ink outlines, a white-hot core and a coloured glow drawn additively. */
const PART_MAX = 520, glowCache = {};
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function glowSprite(col) {
  let s = glowCache[col]; if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = 64; const c = s.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, rgba(col, 1)); g.addColorStop(0.3, rgba(col, 0.55)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return glowCache[col] = s;
}
function part(o) { if (G.parts.length < PART_MAX) G.parts.push(Object.assign({ t: 0, vx: 0, vy: 0, z: 0, vz: 0, drag: 4 }, o)); }
function sparks(x, y, n, col, ang, spread, sp = 260) { for (let i = 0; i < n; i++) { const a = ang + rand(-spread, spread), s = rand(0.5, 1) * sp; part({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.14, 0.3), col, w: rand(2.2, 3.4), drag: 7 }); } }
function glow(x, y, r, col, life = 0.22, a = 0.9) { part({ k: 'glow', x, y, r, col, life, a }); }
function chips(x, y, n, col, sp = 150) { for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(0.35, 1) * sp; part({ k: 'chip', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, z: 4, vz: rand(90, 220), life: rand(0.45, 0.75), col, sz: rand(2.2, 4.2), rot: rand(TAU), vr: rand(-12, 12), drag: 2.2 }); } }
function smoke(x, y, n, r = 10) { for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(15, 60); part({ k: 'smoke', x: x + rand(-4, 4), y: y + rand(-4, 4), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 10, r: r * rand(0.6, 1.1), life: rand(0.35, 0.6), drag: 3 }); } }
function hitStop(s) { if (!REDUCED) G.hitstop = Math.max(G.hitstop, s); }
function screenFlash(col, a) { if (!REDUCED) G.flashFx = { col, a: Math.max(a, G.flashFx ? G.flashFx.a : 0) }; }
/* sparks fly out of the side that was hit; a hard cap per frame keeps big crowds cheap */
function fxHit(e, kx, ky, crit) {
  if (G.fxBudget-- <= 0) return;
  const a = Math.hypot(kx, ky) > 1 ? Math.atan2(ky, kx) : rand(TAU), hx = e.x - Math.cos(a) * e.r * 0.5, hy = e.y - Math.sin(a) * e.r * 0.5;
  sparks(hx, hy, crit ? 5 : 3, crit ? '#ffc53d' : '#ffe7a3', a, 0.7, crit ? 360 : 260); glow(hx, hy, crit ? 22 : 13, crit ? COL.butter : '#fff2d6', 0.12, 0.7);
}
/* a defeated enemy breaks into chips of its own body colour */
function fxKill(e) {
  const col = enemySprite(e.type).col, big = e.elite || e.T.boss;
  chips(e.x, e.y, big ? 18 : e.T.prop ? 7 : 5, col, big ? 260 : 150); smoke(e.x, e.y, big ? 6 : 2, e.r * 0.7);
  glow(e.x, e.y, e.r * (big ? 4 : 2.2), big ? COL.butter : '#ffffff', big ? 0.35 : 0.18, big ? 1 : 0.6);
  if (big) { sparks(e.x, e.y, 16, COL.butter, 0, Math.PI, 420); G.fx.push({ type: 'ring', x: e.x, y: e.y, r: e.r * 4, t: 0, life: 0.4, col: COL.butter }); hitStop(e.T.boss ? 0.14 : 0.06); screenFlash('#ffffff', e.T.boss ? 0.55 : 0.18); }
}
const TRAIL = { hairball: '#ffe2bd', fishbone: '#dff1ff', bone: '#dff1ff', lob: '#cfe9ff', ball: '#ffb3b3', homing: '#ffd27a' };
function partsUpdate(dt) {
  G.trailT += dt;
  if (G.trailT > 0.03) { G.trailT = 0; for (const s of G.shots) { if (G.parts.length > PART_MAX - 80) break; const col = TRAIL[s.kind === 'hair' ? (s.ico || 'hairball') : s.kind]; if (!col) continue; const big = s.r > 20; if (big && Math.hypot(s.x - G.p.x, s.y - G.p.y) < 90) continue; part({ k: 'glow', x: s.x, y: s.y, r: Math.min(s.r * 1.8, big ? 26 : 34), col, life: 0.2, a: big ? 0.16 : 0.45 }); } }   // big shots keep a faint trail, none over the cat
  for (const q of G.parts) {
    q.t += dt; const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy *= k; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.k === 'chip') { q.vz -= 620 * dt; q.z += q.vz * dt; q.rot += q.vr * dt; if (q.z < 0) { q.z = 0; q.vz *= -0.35; q.vr *= 0.5; q.vx *= 0.6; q.vy *= 0.6; } }
  }
  G.parts = G.parts.filter(q => q.t < q.life);
  if (G.vig > 0) G.vig = Math.max(0, G.vig - dt * 2.6);
  if (G.flashFx) { G.flashFx.a -= dt * 2.4; if (G.flashFx.a <= 0) G.flashFx = null; }
}
function drawParts(c, inView) {
  c.save(); c.lineCap = 'round';
  for (const q of G.parts) {
    if (!inView(q.x, q.y, 40)) continue;
    const age = q.t / q.life, fade = 1 - age;
    if (q.k === 'chip') {
      c.save(); c.globalAlpha = Math.min(1, fade * 2.8); c.translate(q.x, q.y - q.z); c.rotate(q.rot);
      c.fillStyle = q.col; c.strokeStyle = '#352939'; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(-q.sz * 0.6, 0); c.lineTo(0, -q.sz * 0.37); c.lineTo(q.sz * 0.6, 0); c.lineTo(0, q.sz * 0.37); c.closePath(); c.fill(); c.stroke();
      c.restore();
    } else if (q.k === 'smoke') {
      const r = Math.min(24, q.r * (0.6 + age * 0.63));
      c.globalAlpha = fade * 0.29; c.fillStyle = '#c4ada0'; c.beginPath();
      c.ellipse(q.x, q.y, r, r * 0.66, q.x * 0.01, 0, TAU); c.fill();
    } else if (q.k === 'spark') {
      c.globalAlpha = fade * 0.86; c.strokeStyle = q.col; c.lineWidth = q.w * (0.83 - age * 0.41);
      line(c, q.x, q.y, q.x - q.vx * 0.026, q.y - q.vy * 0.026);
    } else if (q.k === 'glow') {
      const r = Math.min(54, q.r * (0.57 + age * 0.32));
      c.globalAlpha = q.a * fade * 0.37;
      c.drawImage(glowSprite(q.col), q.x - r, q.y - r, r * 2, r * 2);
    }
  }
  c.restore();
}
function avgColor(src) {
  const t = document.createElement('canvas'); t.width = t.height = 8; const c = t.getContext('2d'); c.drawImage(src, 0, 0, 8, 8);
  const d = c.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 180 || d[i] + d[i + 1] + d[i + 2] < 170) continue; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  return n ? '#' + [r, g, b].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('') : '#ffffff';
}

/* ───────── achievements ───────── */
function achQ() {
  const S = save.stats, g = (G && !G.merged) ? G : null, gg = G;
  return { kills: S.kills + (g ? g.kills : 0), coins: S.coins + (g ? g.earned : 0), boxes: S.boxes + (g ? g.boxes : 0), bossKills: S.bossKills + (g ? g.bossKills : 0),
    deaths: S.deaths, t: gg ? gg.t : 0, level: gg ? gg.level : 0, stage: gg ? gg.stageId : null, nW: gg ? gg.p.weapons.length : 0,
    wlv: id => { const w = gg && gg.p.weapons.find(x => x.id === id); return w ? w.lv : 0; },
    nEvo: Object.keys(S.evolved).filter(id => WEAPONS[id]).length, clears: S.clears, cats: save.cats.length,
    rescues: (S.rescues || 0) + (g ? g.rescueCount : 0), squad: gg ? gg.squad.length : 0,
    adopted: save.home.adopted.length, furn: Object.keys(save.home.furn).length, bond: Math.max(0, ...save.home.cats.map(c => c.bond)),
    home: save.home.cats.length, runs: S.runs, shopLv: Object.values(save.shop).reduce((a, b) => a + b, 0), played: Object.keys(S.best).length };
}
function rewardText(a) {
  const out = [], r = a.rw;
  if (r.w) out.push('무기 ' + WEAPONS[r.w].name); if (r.p) out.push('장신구 ' + PASSIVES[r.p].name); if (r.stage) out.push('스테이지 ' + STAGES[r.stage].name);
  for (const id in CATS) if (CATS[id].req === a.id) out.push('고양이 ' + CATS[id].name);
  if (r.coins) out.push('동전 ' + r.coins); if (r.flag === 'endless') out.push('무한 모드');
  return out.join(', ');
}
function checkAchs() {
  if (G && (G.dev || G.daily)) return; // Practice and daily challenges do not award achievements.
  const q = achQ(); let any = false;
  for (const a of ACHS) {
    if (save.ach[a.id]) continue; let ok = false; try { ok = a.test(q); } catch (e) { ok = false; }
    if (!ok) continue;
    save.ach[a.id] = true; any = true; if (a.rw.coins) save.coins += a.rw.coins; if (a.rw.flag) save.flags[a.rw.flag] = true;
    if (G && state !== 'title') G.newAchs.push(a); toast('업적 달성: ' + a.name + ' (' + rewardText(a) + ')');
  }
  if (any) writeSave();
}

/* ───────── main update ───────── */
function getMove() {
  if (input.auto) return input.auto;
  let x = 0, y = 0; const k = input.keys;
  if (k.has('ArrowLeft') || k.has('KeyA')) x--; if (k.has('ArrowRight') || k.has('KeyD')) x++;
  if (k.has('ArrowUp') || k.has('KeyW')) y--; if (k.has('ArrowDown') || k.has('KeyS')) y++;
  if (x || y) { const d = Math.hypot(x, y); return { x: x / d, y: y / d }; }
  if (input.pad) return input.pad;
  const j = input.joy; if (j) { const dx = j.x - j.ox, dy = j.y - j.oy, d = Math.hypot(dx, dy); if (d > 6) { const m = Math.min(1, d / 46); return { x: dx / d * m, y: dy / d * m }; } }
  return { x: 0, y: 0 };
}
function update(dt) {
  const p = G.p; G.t += dt; G.fxBudget = 28;
  if (G.endT >= 0) { fxUpdate(dt); partsUpdate(dt); G.shake *= Math.exp(-6 * dt); if (G.t >= G.endT) finish(); return; }
  if (G.short && G.t>=300) {
    G.t=300; G.won=true; G.endT=300; finish(); return;
  }
  const m = getMove(); p.moving = !!(m.x || m.y) && !p.jump && !(p.hide > 0);
  const x = p.x, y = p.y, grounded = !p.jump && p.hide <= 0;
  if (p.jump) { const J = p.jump; J.t += dt; p.x += J.vx * dt; p.y += J.vy * dt; if (J.t >= J.dur) { p.jump = null; landJump(); } }
  else {
    const Z = mapZone(p.x, p.y), tv = p.moving ? p.spd * Z.mul * (G.t < G.street.fast ? 1.35 : 1) : 0, tx = m.x * tv, ty = m.y * tv;
    if (Z.ice) { const k = Math.min(1, 2.4 * dt); p.vx += (tx - p.vx) * k; p.vy += (ty - p.vy) * k; } else { p.vx = tx; p.vy = ty; }   // ice: slow to start, slow to stop
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.moving) { const d = Math.hypot(m.x, m.y); p.fx = m.x / d; p.fy = m.y / d; if (Math.abs(m.x) > 0.15) p.face = m.x > 0 ? 1 : -1; }
  }
  mapCollide(p, p.r, !p.jump);   // a jump clears obstacles, never the edge of the map
  const distance = grounded ? Math.hypot(p.x - x, p.y - y) : 0;
  G.street.walking = p.moving && distance > 0.01;
  const target = clamp(distance / Math.max(0.01, p.spd * dt * 0.85), 0, 1);
  p.gait += (target - p.gait) * Math.min(1, dt * 12);
  p.step = (p.step + distance * TAU / 34) % TAU;
  p.inv -= dt; if (p.regen) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt); if (p.stillRegen && !p.moving) p.hp = Math.min(p.maxHp, p.hp + p.stillRegen * dt);
  G.shake *= Math.exp(-6 * dt); if (G.freeze > 0) G.freeze -= dt;
  mapUpdate(dt); spawnUpdate(dt); buildGrid(); enemiesUpdate(dt); streetUpdate(dt); weaponsUpdate(dt); CUR.id = null; skillUpdate(dt); squadUpdate(dt); rescuesUpdate(dt); shotsUpdate(dt); zonesUpdate(dt); for (const o of G.objs) if (!o.dead) o.upd(o, dt); picksUpdate(dt); fxUpdate(dt); partsUpdate(dt);
  G.enemies = G.enemies.filter(e => !e.dead); G.shots = G.shots.filter(s => !s.dead); G.zones = G.zones.filter(z => !z.dead); G.objs = G.objs.filter(o => !o.dead);
  G.picks = G.picks.filter(k => !k.dead); G.fx = G.fx.filter(f => !f.dead); G.ebul = G.ebul.filter(b => !b.dead);
  G.achT -= dt; if (G.achT <= 0) { G.achT = 1; checkAchs(); }
  if (G.pendingLv > 0 && state === 'play' && G.endT < 0) openLevelUp();
}

/* ───────── render ───────── */
const RAINBOW = ['#ff6b6b', '#ffd84d', '#5fd3b3', '#7cc4ff', '#b79cff'];
function drawPick(c, k, t) {
  const y = k.y + (REDUCED ? 0 : Math.sin(t * 4 + k.seed) * 1.5);
  if (k.type === 'xp') GN.art.drawXp(c, k.x, y, k.val);
  else drawIco(c, k.type, k.x, y, k.type === 'coin' ? 26 : 34);
}
function drawBossChests(c, camx, camy, t) {
  for (const k of G.picks) {
    if (k.type !== 'box' || k.dead) continue;
    const dx = (k.x - camx) * ZOOM, dy = (k.y - camy) * ZOOM;
    const x = W / 2 + dx, y = H / 2 + dy;
    c.save();
    if (x >= 0 && x < W && y >= 0 && y < H) {
      c.translate(x, y); c.scale(ZOOM, ZOOM);
      const pulse = REDUCED ? 0 : Math.sin(t * 3 + k.seed);
      c.beginPath(); c.ellipse(0, 8, 18 + pulse, 5.5, 0, 0, TAU);
      c.strokeStyle = '#775328'; c.lineWidth = 2.8; c.stroke();
      c.strokeStyle = '#ffe29a'; c.lineWidth = 1.5; c.stroke();
      drawIco(c, 'box', 0, -1 + pulse, 34);
    } else {
      // Intersect the camera-to-chest ray with an inset rectangle clear of the HUD.
      const vertical = dy < 0 ? Math.max(8, H / 2 - 125) : Math.max(8, H / 2 - 85);
      const edge = Math.min((W / 2 - 29) / Math.abs(dx), vertical / Math.abs(dy));
      c.translate(W / 2 + dx * edge, H / 2 + dy * edge);
      c.save(); c.rotate(Math.atan2(dy, dx));
      c.fillStyle = '#ffd66a'; c.strokeStyle = INK; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(25, 0); c.lineTo(11, -8); c.lineTo(11, 8); c.closePath(); c.fill(); c.stroke();
      c.restore(); c.fillStyle = '#fff0b4'; c.strokeStyle = '#684023'; c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.fill(); c.stroke();
      drawIco(c, 'box', 0, 0, 23);
    }
    c.restore();
  }
}
const titlePortrait = $('#titlePortrait').getContext('2d');
// Each stop gives a resting spot, a pause, and the time to reach the next spot.
const titleStops = [
  { x: 0, y: 0, rest: 0.8, walk: 2 },
  { x: 1, y: -2, rest: 1.6, walk: 3.3 },
  { x: -0.9, y: 2, rest: 1.3, walk: 1.8 }
];
const titleCycle = titleStops.reduce((sum, stop) => sum + stop.rest + stop.walk, 0);
let titleStart = 0;
function drawTitleCat(c, t, compact) {
  const scale = compact ? 2.7 : Math.min(W * 0.2, H * 0.47) / 53;
  const reach = compact ? 48 : W * 0.084;
  let x = compact ? c.canvas.width / 2 : W * 0.73;
  let y = compact ? 76 : H * 0.59;
  let phase = t % titleCycle, face = 1, step = 0, hop = 0, tilt = 0, moving = false;
  for (let i = 0; i < titleStops.length; i++) {
    const stop = titleStops[i], next = titleStops[(i + 1) % titleStops.length];
    if (phase >= stop.rest + stop.walk) { phase -= stop.rest + stop.walk; continue; }
    const u = clamp((phase - stop.rest) / stop.walk, 0, 1);
    const progress = u * u * (3 - 2 * u);
    const dx = (next.x - stop.x) * reach, dy = (next.y - stop.y) * scale;
    x += stop.x * reach + dx * progress;
    y += stop.y * scale + dy * progress;
    moving = u > 0;
    face = Math.sign(dx);
    // Keep looking along the incoming path before turning to walk back.
    if (!moving && phase < stop.rest * 0.7 && i > 0) face = Math.sign(stop.x - titleStops[i - 1].x);
    step = progress * Math.hypot(dx, dy) / scale * TAU / 28;
    if (!moving && !REDUCED) tilt = 0.055 * Math.sin(Math.PI * phase / stop.rest) ** 2;
    if (i === 2 && u > 0.25 && u < 0.8) hop = 4 * Math.sin(Math.PI * (u - 0.25) / 0.55);
    break;
  }
  c.save();
  if (compact) {
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  } else {
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const r = scale * 53, lx = W * 0.73, ly = H * 0.59 - 14;
    const light = c.createRadialGradient(lx, ly, 0, lx, ly, r);
    light.addColorStop(0, '#ffc4816b'); light.addColorStop(0.45, '#efa76c31'); light.addColorStop(1, '#ffb76a00');
    c.fillStyle = light; c.fillRect(lx - r, ly - r, r * 2, r * 2);
  }
  c.translate(x, y); c.scale(scale * face, scale);
  c.fillStyle = '#31263670'; c.beginPath(); c.ellipse(-3, 12, 23 - hop * 0.6, 4, 0, 0, TAU); c.fill();
  c.translate(0, 11 - hop); c.rotate(tilt); c.translate(0, -11);
  drawCat(c, CATS.cheese.look, t, moving, { step });
  c.restore();
}
function render(now) {
  const c = ctx, t = now / 1000, inRun = G && state !== 'title' && state !== 'menu';
  let camx, camy;
  if (!inRun) { camx = REDUCED ? 280 : 280 + Math.sin(t * 0.09) * 55; camy = 220; }
  else { const sh = REDUCED ? 0 : G.shake; camx = G.p.x + rand(-sh, sh); camy = G.p.y + rand(-sh, sh); }
  const hw = W / 2 / ZOOM, hh = H / 2 / ZOOM;
  c.setTransform(DPR * ZOOM, 0, 0, DPR * ZOOM, DPR * (W / 2 - camx * ZOOM), DPR * (H / 2 - camy * ZOOM));
  if (inRun) GROUND[G.stageId](c, camx - hw - 2, camy - hh - 2, camx + hw + 2, camy + hh + 2);
  if (!inRun) {
    GN.pixel.title(c,W,H,REDUCED?0:Math.max(0,t-titleStart));
    if (state === 'title') {
      const compact = W < 880;
      if (compact && H >= 650) drawTitleCat(compact ? titlePortrait : c, REDUCED ? 0 : Math.max(0, t - titleStart), compact);
    }
    return;
  }
  mapDraw(c, camx - hw - 2, camy - hh - 2, camx + hw + 2, camy + hh + 2, G.t);
  const p = G.p, gt = G.t, inView = (x, y, m) => x > camx - hw - m && x < camx + hw + m && y > camy - hh - m && y < camy + hh + m;
  const vfx = GN.storybookVfx;
  c.globalAlpha = 0.19;
  c.drawImage(glowSprite('#ffc481'), p.x - 67, p.y - 45, 134, 100);
  c.globalAlpha = 1;

  for (const z of G.zones) {
    if (!inView(z.x, z.y, 120)) continue;
    if (z.kind === 'puddle' && !z.col) drawMilk(c, z, gt);
    else if (z.kind === 'puddle') { const k = Math.min(1, (z.max - z.life) / 0.2, z.life / 0.3); c.globalAlpha = (z.col ? 0.5 : 0.8) * k; pen(c, 1.2); ell(c, z.x, z.y, z.r * k, z.r * k * 0.72, z.col || (z.slow ? '#e9f4ff' : '#ffffff')); c.globalAlpha = 1; }
    else if (z.kind === 'twister') { const k = Math.min(1, (z.max - z.life) / 0.25, z.life / 0.4); c.fillStyle = 'rgba(42,39,51,.18)'; c.beginPath(); c.ellipse(z.x, z.y, z.r * 0.75 * k, z.r * 0.26 * k, 0, 0, TAU); c.fill(); }
    else vfx.mine(c, z, gt, drawIco);
  }
  for (const o of G.objs) if (o.layer === 'ground' && inView(o.x, o.y, 160)) o.drw(c, o, gt);
  for (const f of G.fx) {
    if (f.type === 'warn' || f.type === 'pack') vfx.warningLane(c, f.x, f.y, f.ang, f.len, f.width || 17, f.t / f.life);
    else if (f.type === 'can' && f.t >= 0 && inView(f.x, f.y, f.r + 24)) vfx.landing(c, f);
  }
  for (const k of G.picks) if (k.type !== 'box' && inView(k.x, k.y, 20)) drawPick(c, k, gt);
  for (const r of G.rescues) {
    if (r.shelter && inView(r.shelter.x, r.shelter.y, 65)) {
      const { x, y } = r.shelter;
      c.save(); c.strokeStyle = '#b9edcb'; c.fillStyle = '#79c69c44'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, 50, 0, TAU); c.fill(); c.stroke();
      drawShelterIcon(c, x, y); c.restore();
    }
    if (inView(r.x, r.y, 70)) drawRescue(c, r, gt);
  }

  c.fillStyle = 'rgba(42,39,51,.2)';
  for (const e of G.enemies) if (inView(e.x, e.y, 80)) { c.beginPath(); c.ellipse(e.x, e.y + e.r * 0.85, e.r * 0.9, e.r * 0.35, 0, 0, TAU); c.fill(); }
  { const js = p.jump ? 1 - Math.sin(Math.PI * p.jump.t / p.jump.dur) * 0.45 : 1; c.beginPath(); c.ellipse(p.x, p.y + 13, 13 * js, 4.5 * js, 0, 0, TAU); c.fill(); }
  for (const m of G.squad) { c.beginPath(); c.ellipse(m.x, m.y + 9.5, 9.5, 3.4, 0, 0, TAU); c.fill(); }

  if (G.street.places[1]?.owned && G.t>=G.street.shieldReady) {
    c.save(); c.beginPath(); c.arc(p.x,p.y,25,0,TAU); c.strokeStyle='#92dcff'; c.lineWidth=2; c.stroke(); c.restore();
  }
  if (G.frenzy > 0) { c.globalAlpha = 0.5 + 0.3 * Math.sin(gt * 14); c.strokeStyle = '#7fdc6a'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 26, 0, TAU); c.stroke(); c.globalAlpha = 1; }
  for (const w of p.weapons) {
    const S = w.S;
    const K = WEAPONS[w.id].kind || w.id, AC = WEAPONS[w.id].aura || COL.mint;
    if (K === 'purr') vfx.aura(c, p.x, p.y, auraR(S), REDUCED ? 0 : gt, AC, S.heal);
    else if (K === 'laser') {
      const L = beamL(S);
      for (let i = 0; i < S.amount; i++) {
        const a = beamA(w, S, i), col = S.rainbow ? RAINBOW[i % 5] : '#ef9aaa';
        vfx.beam(c, p.x, p.y, p.x + Math.cos(a) * L, p.y + Math.sin(a) * L, col, 0.8);
      }
    }
  }
  if (G.boss && !G.boss.dead) vfx.bossWarning(c, G.boss, p, REDUCED ? 0 : gt);

  const list = G.enemies; list.sort((a, b) => a.y - b.y);
  let catDrawn = false;
  const drawPlayer = () => {
    catDrawn = true; if (p.inv > 0 && Math.floor(gt * 20) % 2 && G.endT < 0) return;
    if (p.hide > 0) { c.save(); c.translate(p.x - 2, p.y - 9); c.scale(p.face, 1); drawCat(c, CATS[G.catId].look, REDUCED ? 0 : gt, false, { mood: 'curious' }); c.restore(); drawIco(c, 'box', p.x, p.y + 8, 56);
      c.globalAlpha = 0.5 + 0.3 * Math.sin(gt * 8); c.strokeStyle = COL.mint; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, 30, 0, TAU); c.stroke(); c.globalAlpha = 1; return; }
    c.save(); c.translate(p.x, p.y - (p.jump ? Math.sin(Math.PI * p.jump.t / p.jump.dur) * 34 : 0)); c.scale(p.face, 1);
    if (G.endT >= 0 && !G.won) c.rotate(Math.min(1, (1 - (G.endT - gt))) * 1.5);
    const claw = p.weapons.find(w => w.id === 'claw');
    const elapsed = claw?.swingAt === undefined ? Infinity : gt - claw.swingAt;
    const cheese = G.catId === 'cheese';
    const effort = REDUCED ? 0 : clamp(1 - elapsed / (claw?.swingPose === 3 ? 0.28 : cheese ? 0.3 : 0.2), 0, 1);
    const hurt = REDUCED ? 0 : clamp((p.inv - 0.34) / 0.21, 0, 1);
    drawCat(c, CATS[G.catId].look, REDUCED ? 0 : gt, p.moving && !REDUCED, {
      attack: effort > 0 && (!cheese || claw.bodyPaw) ? claw.swingPose : 0, effort, hurt, gait: REDUCED ? 0 : p.gait,
      step: REDUCED ? 0 : p.step
    });
    c.restore();
  };
  for (const e of list) {
    if (!catDrawn && e.y > p.y) drawPlayer();
    if (!inView(e.x, e.y, 110)) continue;
    const T = e.T, sp = enemySprite(e.type), fr = (((gt * T.anim + e.seed) % 1) * sp.n) | 0, R = sp.R * e.sc;
    if (e.slow > 0 && !T.prop) { c.lineWidth = 2; c.strokeStyle = 'rgba(154,209,255,.9)'; c.beginPath(); c.ellipse(e.x, e.y + e.r * 0.85, e.r * 1.05, e.r * 0.42, 0, 0, TAU); c.stroke(); }
    if (e.elite) { c.lineWidth = 3; c.strokeStyle = COL.butter; c.beginPath(); c.ellipse(e.x, e.y + e.r * 0.85, e.r * 1.2, e.r * 0.5, 0, 0, TAU); c.stroke(); }
    if (T.dash) { c.save(); c.translate(e.x, e.y); c.rotate(Math.atan2(e.vy, e.vx)); if (e.vx < 0) c.scale(1, -1); c.drawImage(sp.f[0][fr], -R, -R, R * 2, R * 2); c.restore(); }
    else { const im = (e.flash > 0 && !REDUCED ? sp.w : sp.f)[e.face < 0 ? 1 : 0][fr];
    if (e.hitT > 0) { const k = e.hitT / 0.14, sx = 1 + 0.22 * k, sy = 1 - 0.18 * k, fy = e.y + e.r * 0.85; c.drawImage(im, e.x - R * sx, fy - (fy - e.y + R) * sy, R * 2 * sx, R * 2 * sy); }
      else c.drawImage(im, e.x - R, e.y - R, R * 2, R * 2); }
    if (e.elite) { const w = e.r * 2; c.fillStyle = INK; c.fillRect(e.x - w / 2 - 2, e.y - e.r - 16, w + 4, 8); c.fillStyle = COL.salmon; c.fillRect(e.x - w / 2, e.y - e.r - 14, w * clamp(e.hp / e.maxHp, 0, 1), 4); }
  }
  if (!catDrawn) drawPlayer();
  if (G.guest && G.t-G.guest.joinedAt<3.5) {
    const a=G.guest, t=G.t-a.joinedAt;
    a.x=p.x+Math.cos(t*2)*46; a.y=p.y+Math.sin(t*2)*32; a.moving=true; a.face=Math.sin(t*2)>0?-1:1;
    drawSquadCat(c,a,gt,0.95);
  }
  for (const m of G.squad) if (inView(m.x, m.y, 40)) {
    drawSquadCat(c, m, gt, 0.72);
    if (ALLY[m.breed].kind === 'chill') for (let i = 0; i < 3; i++) { const a = gt * 1.8 + i * TAU / 3 + m.seed * 6; snowflake(c, m.x + Math.cos(a) * 17, m.y - 4 + Math.sin(a) * 8, 3.2); }
  }

  for (const w of p.weapons) {
    const S = w.S;
    const K = WEAPONS[w.id].kind || w.id;
    if (K === 'yarn') { const R=orbitR(S,w), sz=(w.alt?72:36)*Math.sqrt(S.area);
      c.save(); if (w.alt) c.globalAlpha=0.72; for (let i = 0; i < S.amount; i++) { const a = w.ang + i / S.amount * TAU; drawIco(c, w.id, p.x + Math.cos(a) * R, p.y + Math.sin(a) * R, sz, a * 2); } c.restore(); }
    else if (K === 'kitten') for (const k of w.pets) { c.save(); c.translate(k.x, k.y); c.scale(k.face, 1); c.drawImage(icoSprite(w.id), -13, -13, 26, 26); c.restore(); }
  }
  drawParts(c, inView);
  for (const s of G.shots) {
    if (!inView(s.x, s.y, 80)) continue;
    if (!REDUCED) vfx.shotTrace(c, s, gt);
    if (s.kind === 'hair') drawIco(c, s.ico || 'hairball', s.x, s.y, s.r * (s.ico === 'fishbone' ? 4.4 : 3.6), s.ico === 'fishbone' ? Math.atan2(s.vy, s.vx) : gt * 10);
    else if (s.kind === 'bone') {   // big bones grow slower than their reach and turn see-through near the cat, so neither the cat nor enemies get buried
      const near = Math.hypot(s.x - p.x, s.y - p.y), a = s.r > 20 ? (near < 70 ? 0.45 : 0.85) : 1;
      c.globalAlpha = a; drawIco(c, s.ico || 'fishbone', s.x, s.y, Math.min(70, 42 * Math.sqrt(s.r / 13)), s.rot); c.globalAlpha = 1;
    }
    else if (s.kind === 'lob') drawIco(c, s.ico || 'bowl', s.x, s.y, s.r * 3.2, s.rot);
    else if (s.kind === 'ball') drawIco(c, s.ico || 'ball', s.x, s.y, s.r * 3.6, s.rot);
    else drawIco(c, s.ico || 'sardine', s.x, s.y, 34, Math.atan2(s.vy, s.vx));
  }
  for (const z of G.zones) if (z.kind === 'twister' && !z.dead && inView(z.x, z.y, 140)) drawTwister(c, z, gt);
  for (const o of G.objs) if (o.layer === 'top' && inView(o.x, o.y, 200)) o.drw(c, o, gt);
  for (const b of G.ebul) if (inView(b.x, b.y, 12)) vfx.bullet(c, b);
  const coat = CATS[G.catId].look;
  for (const f of G.fx) vfx.effect(c, f, p, coat, inView, !REDUCED);
  c.textAlign = 'center'; c.lineJoin = 'round'; c.textBaseline = 'alphabetic';
  for (const f of G.fx) if (f.type === 'num') { const pop = 1 + 0.6 * Math.max(0, 1 - f.t / 0.1); c.save(); c.translate(f.x, f.y); c.scale(pop, pop); c.font = (f.crit ? 21 : 15) + 'px GalmuriTitle, sans-serif'; c.globalAlpha = 1 - (f.t / f.life) ** 2; c.lineWidth = 4; c.strokeStyle = INK; c.strokeText(f.n, 0, 0); c.fillStyle = f.crit ? COL.butter : '#fff'; c.fillText(f.n, 0, 0); c.restore(); }
  c.globalAlpha = 1;

  c.fillStyle = INK; c.fillRect(p.x - 20, p.y + 21, 40, 8); c.fillStyle = '#fff'; c.fillRect(p.x - 18, p.y + 23, 36, 4);
  c.fillStyle = COL.salmon; c.fillRect(p.x - 18, p.y + 23, 36 * clamp(p.hp / p.maxHp, 0, 1), 4);

  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (G.stageId==='snow'&&!REDUCED) {
    c.fillStyle='#f6ffffcf';
    for(let i=0;i<72;i++)c.fillRect((i*177+Math.sin(gt+i)*12+W)%W,(i*237+gt*(21+i%33))%H,i%3+1,i%3+1);
  }
  if (G.freeze > 0) { c.fillStyle = 'rgba(124,196,255,.14)'; c.fillRect(0, 0, W, H); }
  if (G.map.fog > 0.01) {   // blizzard: everything past a short distance fades into white
    const R0 = Math.min(W, H) * 0.13, R1 = Math.min(W, H) * 0.5, fg = c.createRadialGradient(W / 2, H / 2, R0, W / 2, H / 2, R1);
    fg.addColorStop(0, 'rgba(176,192,218,0)'); fg.addColorStop(0.55, `rgba(176,192,218,${0.75 * G.map.fog})`); fg.addColorStop(1, `rgba(166,182,210,${0.98 * G.map.fog})`); c.fillStyle = fg; c.fillRect(0, 0, W, H);
    c.fillStyle = `rgba(255,255,255,${0.8 * G.map.fog})`; for (let i = 0; i < 70; i++) { const sx = ((i * 97.3 + gt * (180 + i % 5 * 40)) % (W + 40)) - 20, sy = ((i * 61.7 + gt * (90 + i % 3 * 30)) % (H + 40)) - 20; c.fillRect(sx, sy, 3, 3); }
  }
  if (G.vig > 0 && !REDUCED) { const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72); g.addColorStop(0, 'rgba(255,60,80,0)'); g.addColorStop(1, `rgba(255,60,80,${0.5 * G.vig})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  if (G.flashFx) { c.globalAlpha = clamp(G.flashFx.a, 0, 1); c.fillStyle = G.flashFx.col; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  for (const e of G.enemies) if (e.warning && !e.dead) {
    c.save(); c.translate(W/2-camx*ZOOM,H/2-camy*ZOOM); c.scale(ZOOM,ZOOM);
    GN.PATTERNS.draw(c,e.warning); c.restore();
  }
  drawRescueArrows(c, camx, camy, gt);
  drawBossChests(c, camx, camy, gt);
  drawPlaces(c,camx,camy);
  drawStreet(c,camx,camy);
  if (G.boss && !G.boss.dead) {
    const bw = Math.min(420, W - 32), bx = (W - bw) / 2, by = H - 46, nm = G.boss.phase+'단계 '+G.boss.T.name+
      (G.boss.warning ? ' · '+G.boss.warning.name+(G.boss.warning.second?' 연속!':' 피하기') : G.boss.mode==='rest'?' · 빈틈!':'');
    c.fillStyle = INK; c.fillRect(bx - 3, by - 3, bw + 6, 20); c.fillStyle = '#fff'; c.fillRect(bx, by, bw, 14);
    c.fillStyle = '#ff6b6b'; c.fillRect(bx, by, bw * clamp(G.boss.hp / G.boss.maxHp, 0, 1), 14);
    c.font = '15px GalmuriTitle, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = INK; c.strokeText(nm, W / 2, by - 8); c.fillStyle = '#fff'; c.fillText(nm, W / 2, by - 8);
  }
  const j = input.joy;
  if (j && state === 'play') {
    c.globalAlpha = 0.5; c.lineWidth = 3; c.strokeStyle = INK; c.fillStyle = '#fff'; c.beginPath(); c.arc(j.ox, j.oy, 46, 0, TAU); c.fill(); c.stroke();
    const dx = j.x - j.ox, dy = j.y - j.oy, d = Math.hypot(dx, dy) || 1, m = Math.min(46, d);
    c.globalAlpha = 0.9; c.fillStyle = COL.butter; c.beginPath(); c.arc(j.ox + dx / d * m, j.oy + dy / d * m, 20, 0, TAU); c.fill(); c.stroke(); c.globalAlpha = 1;
  }
}

/* ───────── HUD ───────── */
const hudCache = {};
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function updateHud() {
  setText('#timer', fmtTime(G.short?Math.ceil(Math.max(0,300-G.t)):G.t)); setText('#kills', '처치 ' + num(G.kills)); setText('#coins', G.daily?num(GN.WALK.score(G).points)+'점':'동전 ' + num(G.coins)); setText('#lvl', 'Lv ' + G.level); setText('#squadPill', `무리 ${G.squad.length}/${G.squadMax}${Object.keys(G.street.team).length ? ' ★'+Object.keys(G.street.team).length : ''}`);
  const w = Math.round(G.xp / G.need * 100) + '%'; if (hudCache.xp !== w) { hudCache.xp = w; $('#xpfill').style.width = w; }
  const S = G.sk, pr = S.cd > 0 ? (S.cd / S.max).toFixed(3) : '0';
  if (hudCache.skp !== pr) { hudCache.skp = pr; const b = $('#btnSkill'); b.style.setProperty('--p', pr); b.classList.toggle('ready', S.cd <= 0); }
  setText('#skillCd', S.cd > 0 ? String(Math.ceil(S.cd)) : ''); const k = skillKey(); setText('#skillLabel', SKILLS[S.id].name + (k ? ' · ' + k : ''));
}
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
const ROLE = { atk: '공격', def: '방어', buf: '강화', util: '보조', risk: '도전', ally: '동료', comp: '함께 나감' };
const roleChip = r => el('span', 'role ' + r, ROLE[r]);
function nameEl(name, role) { const n = el('div', 'nm'); n.appendChild(document.createTextNode(name)); if (role) n.appendChild(roleChip(role)); return n; }
const evoReady = w => !w.evo && w.lv >= WMAX && plv(WEAPONS[w.id].evo.needs) > 0;
const passiveFor = pid => Object.keys(WEAPONS).find(k => WEAPONS[k].evo.needs === pid);
function fillSlots(box, items, max, cls, size = 24) {
  box.textContent = '';
  for (const it of items) {
    const isW = cls === '', ready = isW && evoReady(it);
    const pairW = !isW ? passiveFor(it.id) : null;
    const paired = !isW && pairW && G.p.weapons.some(w => w.id === pairW && !w.evo);
    const d = el('div', 'slot ' + cls + (it.evo ? ' evo' : '') + (ready ? ' evo-ready' : '') + (paired ? ' paired' : ''));
    d.appendChild(mkIcon(it.id === 'tuna' && it.evo && !it.alt ? 'goldtuna' : it.id, size));
    const lbl = it.evo ? (it.lb ? '★+' + it.lb : '★') : ready ? '8!' : (it.lb ? '8+' + it.lb : it.lv);
    d.appendChild(el('b', '', lbl));
    if (isW) d.title = wname(it) + (ready ? ' (상자에서 진화 가능!)' : '');
    else d.title = PASSIVES[it.id].name + (paired ? ` (${WEAPONS[pairW].name} 진화 재료)` : '');
    box.appendChild(d);
  }
  for (let i = items.length; i < max; i++) box.appendChild(el('div', 'slot ' + cls));
}
function renderSlots() {
  fillSlots($('#slots'), G.p.weapons, MAXW, '');
  fillSlots($('#slotsP'), G.p.passives, MAXP, 'p');
}

/* ───────── the hideout and adoption ───────── */
/* Memories are scoped to an individual, including when two cats share a name. */
const MOODS=[
  ['용감이','무리 피해 +10%','앞장서서 꼬리를 세워요.','이젠 청소기가 켜져도 안 숨어. 네가 옆에 있던 날을 떠올리거든.'],
  ['개냥이','초당 체력 +0.2','이마를 손에 꾹 비벼요.','현관 소리가 나면 먼저 달려가. 안아 주는 팔이 하나 더 생겼어.'],
  ['호기심쟁이','수집 반경 +15%','손끝을 킁킁거리며 살펴봐요.','창문 너머 참새를 세다가 졸았어. 내일은 끝까지 세어 볼 거야.'],
  ['장난꾸러기','기술 대기시간 -6%','손을 톡 치고 폴짝 뛰어요.','오늘도 양말 한 짝을 숨겼어. 가족들이랑 온 집을 뒤졌지.'],
  ['먹보','츄르 회복량 +30%','배를 보이며 간식을 기다려요.','밥그릇에 참치가 가득했어! 네 몫도 조금 남겨 뒀어.'],
  ['의리냥','구조 속도 +20%','다른 친구까지 불러와요.','함께 걷던 골목이 생각나. 위험할 땐 날 불러 줘.']
];
function moodId(cat) {
  if (Number.isInteger(cat.mood) && MOODS[cat.mood]) return cat.mood;
  let h=cat.uid||0;
  for(const ch of cat.breed+cat.name) h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;
  return h%MOODS.length;
}
function memories(cat) {
  const m=cat.memory||{}, stage=STAGES[m.stage];
  const items=[];
  if (stage) items.push(stage.name+' '+fmtTime(m.at)+(m.escort?' · 쉼터까지 호위':' · 첫 만남'));
  if (m.trips) items.push('동행 '+m.trips+'회 · 함께 처치 '+num(m.kills)+' · 보스 '+m.bosses);
  if (m.plays) items.push('함께 놀기 '+m.plays+'회');
  if (cat.visits) items.push('깜짝 도움 '+cat.visits+'회');
  return items.join(' / ') || '다음 추억을 기다려요.';
}
function interact(cat,play) {
  pickCat(cat.uid);
  const m=cat.memory ||= {}, H=save.home;
  const reward=cat.bond<GN.BOND_MAX && cat.lastCare!==(H.days||0);
  if (reward) { cat.bond++; cat.lastCare=H.days||0; }
  if (play) m.plays=(m.plays||0)+1;
  GN.room.pop(cat.uid,play); initAudio(); sfx('meow');
  toast(cat.name+' · '+(play?'털실 공을 쫓아 뛰어요!':MOODS[moodId(cat)][2])+(reward?' ♥ +1':''));
  writeSave(); checkAchs(); refreshHome();
}
function deliverLetter(H,out) {
  if (!H.adopted.length) return;
  const first=H.adopted.findIndex(a=>!a.posted);
  if (first<0 && H.days%3!==0) return;
  const index=first>=0?first:Math.floor(H.days/3)%H.adopted.length;
  const a=H.adopted[index], m=a.memory||{};
  const note=[MOODS[moodId(a)][3], '오늘 햇살이 포근해서 창가에서 한참 식빵을 구웠어. 너도 따뜻하게 지내!',
    m.plays?'오늘 털실 공을 찾았어. 우리 같이 놀던 게 생각났지.':'새 박스가 왔어. 나한테 꼭 맞는 집이 하나 더 생겼어.'][ (a.posted||0)%3 ];
  a.posted=(a.posted||0)+1;
  const mail=H.mail ||= [];
  mail.unshift({index,note,day:H.days,read:false}); mail.length=Math.min(12,mail.length);
  out.letter=a.name;
}
function guestHelp() {
  if (G.dev || G.daily || G.guest || G.t<30 || !save.home.adopted.length) return;
  if (G.p.hp>G.p.maxHp*0.25 || G.p.hp<=0) return;
  // One roll per run. No repeated rolls while hovering near the threshold.
  if (G.guestRolled) return;
  G.guestRolled=true;
  if (Math.random()>=0.4) return;
  const a=pick(save.home.adopted), p=G.p;
  G.guest={...newMember(a.breed,a.name,p.x,p.y),joinedAt:G.t};
  a.visits=(a.visits||0)+1;
  p.hp=Math.min(p.maxHp,p.hp+p.maxHp*0.15); p.inv=Math.max(p.inv,1.5);
  for(const b of G.ebul) if(Math.hypot(b.x-p.x,b.y-p.y)<165) b.dead=true;
  boom(p.x,p.y,165,12+G.level,'squad',{stun:0.8,col:COL.mint});
  banner(jo(a.name,'가','이')+' 도와주러 왔어요!'); sfx('meow');
}

const FURN = GN.FURN;
const hasF = id => !dailyRules && !!save.home.furn[id];
const homeCap = () => GN.HOME_CAP + (hasF('tower') ? 3 : 0) + (hasF('house') ? 3 : 0) + (hasF('hammock') ? 3 : 0) + (hasF('cabin') ? 3 : 0);
const snackCost = () => hasF('feeder') ? Math.round(GN.SNACK_COST / 2) : GN.SNACK_COST;
/* the first twelve cats live indoors, the rest in the yard */
const LIVING = 12; let homeRoom = 'in';
const roomCats = () => homeRoom === 'in' ? save.home.cats.slice(0, LIVING) : save.home.cats.slice(LIVING);
function pickCat(uid) { homeSel = uid; const i = save.home.cats.findIndex(c => c.uid === uid); if (i >= 0) homeRoom = i >= LIVING ? 'out' : 'in'; }
const bondStars = b => b >= 4 ? 3 : b >= 2 ? 2 : 1;
let homeTab = 'c', homeSel = null;
/* after a run: rescued cats move in, everyone who stayed home gets closer */
function settleHome() {
  const H = save.home, out = { home: 0, mom: 0, lost: 0, ready: [], bumped: 0 };
  if (G.t>=60 && !G.quit) { H.days=(H.days||0)+1; deliverLetter(H,out); }
  if (G.t >= 60) for (const c of H.cats) {
    if (c.uid===G.companionUid && !G.quit) {
      const m=c.memory ||= {};
      m.trips=(m.trips||0)+1; m.kills=(m.kills||0)+G.kills; m.bosses=(m.bosses||0)+G.bossKills;
    }
    const b0 = c.bond; c.bond = Math.min(GN.BOND_MAX, c.bond + 1 + (hasF('cushion') ? 1 : 0) + (c.uid === H.companion ? 1 : 0));
    if (c.bond > b0) out.bumped++; if (b0 < GN.BOND_MAX && c.bond >= GN.BOND_MAX) out.ready.push(c.name);
  }
  for (const r of G.rescued) {
    if (r.member && !G.squad.includes(r.member)) { r.status = 'lost'; out.lost++; }
    else if (H.cats.length < homeCap()) { const cat={uid:++H.uid,breed:r.breed,name:r.name,bond:0,fed:-1,memory:r.memory};
      cat.mood=moodId(cat); H.cats.push(cat); r.status = 'home'; out.home++; }
    else { r.status = 'mom'; out.mom++; save.coins += GN.MOM_COIN; }
  }
  return out;
}
function homeNote(o) {
  const parts = [];
  if (o.letter) parts.push(o.letter+'에게서 편지가 왔어요!');
  if (G.guest) parts.push(G.guest.name+'의 깜짝 도움으로 위기를 넘겼어요.');
  if (o.home) parts.push(`${o.home}마리가 아지트에 새로 들어왔어요.`);
  if (o.bumped) parts.push(`아지트 고양이 ${o.bumped}마리와 더 친해졌어요.`);
  if (o.ready.length) parts.push(`${o.ready.join(', ')} 입양 준비를 마쳤어요!`);
  if (o.mom) parts.push(`아지트가 가득 차서 ${o.mom}마리는 동네 캣맘에게 맡겼어요 (동전 +${o.mom * GN.MOM_COIN}).`);
  if (o.lost) parts.push(`${o.lost}마리는 놀라서 숨은 채 길을 잃었어요.`);
  return parts.join(' ');
}
function openHome() { setHud(false); state = 'menu'; refreshHome(); show('#ovHome'); }
function refreshHome() {
  const H = save.home, cap = homeCap(), comp = H.cats.find(c => c.uid === H.companion);
  for (const k of ['c', 'f', 'a']) $('#tabH' + k.toUpperCase()).classList.toggle('sel', homeTab === k);
  const nIn = Math.min(LIVING, H.cats.length); $('#roomIn').textContent = `거실 ${nIn}`; $('#roomOut').textContent = `마당 ${H.cats.length - nIn}`;
  $('#roomIn').classList.toggle('sel', homeRoom === 'in'); $('#roomOut').classList.toggle('sel', homeRoom === 'out');
  $('#homeSub').textContent = `고양이 ${H.cats.length}/${cap} · 입양 보낸 고양이 ${H.adopted.length}마리 · 함께 나갈 고양이: ${comp ? comp.name : '없음'}`;
  const unread=(H.mail||[]).filter(l=>!l.read).length;
  $('#tabHA').textContent=unread?'편지 '+unread+'통':'앨범·편지';
  $('#wallet4').textContent = num(save.coins);
  const box = $('#homeList'); box.textContent = '';
  const btn = (text, cls, fn, dis) => { const b = el('button', 'btn small ' + (cls || ''), text); b.type = 'button'; b.disabled = !!dis; b.addEventListener('click', fn); return b; };
  if (homeTab === 'c') {
    if (!H.cats.length) { box.appendChild(el('p', 'sub', '아직 아지트에 고양이가 없어요. 골목에서 갇힌 길고양이를 구하면 판이 끝난 뒤 여기로 와요.')); return; }
    box.appendChild(el('p','sub','쓰다듬거나 놀아주면 친밀도 +1 · 1분 이상 모험을 마치면 다시 받을 수 있어요.'));
    for (const cat of H.cats) {
      const r = el('div', 'item homecat' + (cat.uid === homeSel ? ' picked' : '')); r.dataset.uid = cat.uid; r.appendChild(mkCat(cat.breed, 28));
      const m = el('div'); m.appendChild(nameEl(cat.name, cat.uid === H.companion ? 'comp' : null));
      m.appendChild(el('div', 'ds', `${CATS[cat.breed].name} · ${ALLY[cat.breed].desc}`));
      const mood=MOODS[moodId(cat)];
      m.appendChild(el('div','ev',mood[0]+' · 동행 시 '+mood[1]));
      const hearts = el('div', 'pips hearts'); hearts.setAttribute('aria-label', `친밀도 ${cat.bond}/${GN.BOND_MAX}`); for (let i = 0; i < GN.BOND_MAX; i++) hearts.appendChild(el('i', i < cat.bond ? 'on' : '')); m.appendChild(hearts);
      m.appendChild(el('div', 'ev', `함께 나가면 ${'★'.repeat(bondStars(cat.bond))}`)); r.appendChild(m);
      const acts = el('div', 'acts'), fed = cat.fed === save.stats.runs, full = cat.bond >= GN.BOND_MAX;
      if (full) acts.appendChild(btn('입양 보내기', 'adopt', () => openAdopt(cat)));
      else acts.appendChild(btn(fed ? '간식 먹음' : `간식 · 동전 ${snackCost()}`, '', () => {
        if (save.coins < snackCost() || cat.fed === save.stats.runs) return;
        save.coins -= snackCost(); cat.bond = Math.min(GN.BOND_MAX, cat.bond + 1); cat.fed = save.stats.runs; pickCat(cat.uid); GN.room.pop(cat.uid); initAudio(); sfx('coin'); writeSave(); checkAchs(); refreshHome();
      }, fed || save.coins < snackCost()));
      acts.appendChild(btn(cat.uid === H.companion ? '함께 나감' : '함께 나가기', cat.uid === H.companion ? 'sel' : '', () => { H.companion = H.companion === cat.uid ? null : cat.uid; pickCat(cat.uid); writeSave(); refreshHome(); }));
      r.appendChild(acts);
      const history=el('div','catStory');
      history.appendChild(el('div','ds',memories(cat)));
      const row=el('div','row');
      row.append(btn('쓰다듬기','',()=>interact(cat,false)),btn('털실 놀이','',()=>interact(cat,true)));
      row.appendChild(btn('사진 공유','share',()=>shareCat(cat)));
      history.appendChild(row); r.appendChild(history); box.appendChild(r);
    }
  } else if (homeTab === 'f') {
    for (const id of Object.keys(FURN)) {
      const F = FURN[id], own = hasF(id), r = el('div', 'item'); r.appendChild(mkIcon(F.icon, 40));
      const m = el('div'); m.appendChild(el('div', 'nm', F.name)); m.appendChild(el('div', 'ds', F.desc)); m.appendChild(el('div', 'ev', F.room === 'out' ? '마당' : '거실')); r.appendChild(m);
      r.appendChild(own ? el('span', 'state ok', '들여놓음') : btn(`동전 ${num(F.cost)}`, '', () => { if (save.coins < F.cost || hasF(id)) return; save.coins -= F.cost; save.home.furn[id] = 1; initAudio(); sfx('box'); writeSave(); checkAchs(); refreshHome(); }, save.coins < F.cost));
      box.appendChild(r);
    }
  } else {
    if (!H.adopted.length) { box.appendChild(el('p', 'sub', '아직 입양 보낸 고양이가 없어요. 친밀도 다섯 칸이 차면 동네 가족에게 입양을 보낼 수 있어요.')); return; }
    box.appendChild(el('p','sub','1분 이상 모험을 마치면 첫 편지가 와요. 최근 12통을 간직합니다.'));
    for (const letter of H.mail||[]) {
      const a=H.adopted[letter.index]; if (!a) continue;
      const card=el('div','streetGuide');
      card.appendChild(el('div','nm',a.family+'네 '+a.name+'의 편지 · '+letter.day+'번째 외출'));
      card.appendChild(el('div','ds',letter.note));
      if (!letter.read) card.appendChild(btn('답장하고 동전 20 받기','sel',()=>{
        if(letter.read) return;
        letter.read=true; save.coins+=20; initAudio(); sfx('coin'); writeSave(); refreshHome();
      }));
      else card.appendChild(el('div','ev','답장을 보냈어요 ♥'));
      box.appendChild(card);
    }
    const grid = el('div', 'catgrid'); box.appendChild(grid);
    for (const a of [...H.adopted].reverse()) { const card = el('div', 'catcell ok'); card.appendChild(mkCat(a.breed, 28)); card.appendChild(el('b', '', a.name)); card.appendChild(el('span', '', `${a.family}네 가족`)); card.appendChild(el('span','',MOODS[moodId(a)][0])); card.appendChild(el('span','',memories(a))); card.appendChild(btn('공유','share',()=>shareCat(a,a.family))); grid.appendChild(card); }
  }
}
/* adoption: ask first, then celebrate */
let adoptCat = null, adoptFam = '', adoptDone = false;
function openAdopt(cat) {
  adoptCat = cat; adoptFam = pick(GN.FAMILIES); adoptDone = false; $('#btnAdoptShare').hidden=true;
  $('#adoptTitle').textContent = '입양 보낼까요?';
  $('#adoptText').textContent = `${jo(cat.name, '를', '을')} ${adoptFam}네 가족에게 보낼까요? 동행은 끝나지만 앨범에 추억이 남아요. 편지를 보내거나 위험할 때 찾아올 수도 있어요.`;
  $('#btnAdoptOk').textContent = '입양 보내기'; $('#btnAdoptNo').hidden = false; show('#ovAdopt');
}
function confirmAdopt() {
  const H = save.home, cat = adoptCat; if (!cat) return;
  if (adoptDone) { adoptCat = null; homeTab = 'a'; openHome(); return; }
  H.cats = H.cats.filter(c => c.uid !== cat.uid); if (H.companion === cat.uid) H.companion = null;
  H.adopted.push({ mood:moodId(cat),memory:cat.memory,breed: cat.breed, name: cat.name, family: adoptFam, run: save.stats.runs });
  save.coins += GN.ADOPT_REWARD; adoptDone = true; $('#btnAdoptShare').hidden=false; writeSave(); checkAchs(); initAudio(); sfx('win');
  $('#adoptTitle').textContent = '새 가족이 생겼어요!';
  $('#adoptText').textContent = `${jo(cat.name, '가', '이')} ${adoptFam}네 가족이 되었어요. 고마움의 표시로 동전 ${GN.ADOPT_REWARD}개를 받았어요.`;
  $('#btnAdoptOk').textContent = `잘 가, ${cat.name}!`; $('#btnAdoptNo').hidden = true; padDefault();
}
function fitCanvas(cv2) {
  const r = cv2.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (w && (cv2.width !== w || cv2.height !== h)) { cv2.width = w; cv2.height = h; } return { w: r.width, h: r.height, d };
}
let roomLast = 0;
function drawHomeCanvases(now) {
  const t = now / 1000, dt = Math.min(0.05, (now - roomLast) / 1000); roomLast = now;
  if (!$('#ovHome').hidden) {
    const cv2 = $('#roomCv'), { w, h, d } = fitCanvas(cv2); if (!w) return; const c = cv2.getContext('2d');
    c.setTransform(d * w / GN.room.VW, 0, 0, d * h / GN.room.VH, 0, 0); GN.room.draw(c, roomCats(), save.home.furn, t, homeSel, dt, homeRoom);
  }
  if (!$('#ovAdopt').hidden && adoptCat) {
    const cv2 = $('#adoptCv'), { w, h, d } = fitCanvas(cv2); if (!w) return; const c = cv2.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0); GN.room.portrait(c, w, h, adoptCat.breed, t, adoptDone);
  }
}

/* ───────── overlays ───────── */
const OV = ['#ovTitle', '#ovLogin', '#ovDevGate', '#ovDev', '#ovPrep', '#ovShop', '#ovBook', '#ovAch', '#ovHome', '#ovAdopt', '#ovLevel', '#ovBox', '#ovPause', '#ovEnd'];
function show(id) {
  for (const o of OV) $(o).hidden = o !== id; input.joy = null; input.keys.clear();
  if (id) { PAD.lockT = performance.now() + 220; PAD.fresh = true; if (PAD.on) padDefault(); }
}
function muteLabel() { const mt = save.mute ? '소리 꺼짐' : '소리 켜짐'; $('#btnMute').textContent = mt; $('#btnMute2').textContent = mt; }
function refreshTitle() {
  $('#wallet').textContent = num(save.coins); muteLabel(); acctLabel(); statNote(); $('#btnDev').hidden = !DEV.on;
  const done = ACHS.filter(a => save.ach[a.id]).length, best = Math.max(0, ...Object.values(save.stats.best));
  $('#best').textContent = `최고 기록 ${fmtTime(best)} · 업적 ${done}/${ACHS.length}`;
  const ready = save.home.cats.filter(c => c.bond >= GN.BOND_MAX).length; const mail=(save.home.mail||[]).filter(l=>!l.read).length;
  $('#btnHideout').textContent = mail?'아지트 · 새 편지 '+mail+'통':ready ? `아지트 · 입양 준비 ${ready}` : '아지트';
}
function toTitle() { dailyRules=false; titleStart = performance.now() / 1000; state = 'title'; G = null; setHud(false); refreshTitle(); show('#ovTitle'); }

function refreshPrep() {
  const daily=GN.WALK.daily(), isDaily=walkMode==='daily';
  for (const b of document.querySelectorAll('[data-walk]')) {
    const active=b.dataset.walk===walkMode;
    b.classList.toggle('sel',active); b.setAttribute('aria-pressed',String(active));
  }
  const preview=$('#walkPortrait'); preview.hidden=!isDaily; preview.textContent='';
  if (isDaily) preview.append(mkCat(daily.cat,54),mkIcon(CATS[daily.cat].weapon,36),mkIcon(daily.extra,36),mkIcon(SKILLS[daily.skill].icon,36));
  $('#walkInfo').textContent=isDaily ?
    daily.date+' · 한국 시간 자정 갱신 · 골목길 5분\n'+CATS[daily.cat].name+' · '+SKILLS[daily.skill].name+' · '+WEAPONS[daily.extra].name+
    '\n공통 단련 · 동행과 아지트 효과 제외\n5분 생존 시 첫 승리 동전 100개 · 일반 보상과 구조 기록 제외\n처치 1점 · 보스 500점 · 구조 100점 · 영역 200점 · 승리 2,000점\n'+GN.WALK.missions[daily.goal]+' +1,000점 · 오늘 최고 '+num(save.dailyBest?.key===daily.key?save.dailyBest.points:0)+'점' :
    walkMode==='quick'?'체력 +30 · 공격력 +12% · 분신술 기본 적용 · 경험치 3.5배\n무기 2개 · 부활 1회 이상 · 5분 생존하면 성공':'20분 동안 동네를 지키고 마지막 대왕을 물리치세요.';
  $('#walkSetup').hidden=isDaily;
  $('#btnStart').textContent=isDaily?'도전 시작':'출발!';
  const box = $('#cats'); box.textContent = '';
  for (const id of Object.keys(CATS)) {
    const owned = save.cats.includes(id), b = el('button', 'catcard' + (save.cat === id ? ' sel' : '') + (owned ? '' : ' locked')); b.type = 'button';
    b.appendChild(mkCat(id)); b.appendChild(el('strong', '', CATS[id].name)); b.setAttribute('aria-pressed', save.cat === id);
    b.addEventListener('click', () => { prepCat = id; if (owned) { save.cat = id; writeSave(); } refreshPrep(); });
    if (prepCat === id && save.cat !== id) b.classList.add('peek');
    box.appendChild(b);
  }
  const id = prepCat, C = CATS[id], owned = save.cats.includes(id), info = $('#catInfo'); info.textContent = '';
  const tx = el('div'); tx.appendChild(el('div', 'nm', C.name)); tx.appendChild(el('div', 'ds', C.desc + ' · 시작 무기: ' + WEAPONS[C.weapon].name)); info.appendChild(tx);
  if (!owned) {
    if (!unlocked('cat', id)) info.appendChild(el('span', 'cond', '조건: ' + LOCK.cat[id].desc));
    else { const b = el('button', 'btn small', `동전 ${C.cost}에 데려오기`); b.type = 'button'; b.disabled = save.coins < C.cost;
      b.addEventListener('click', () => { if (save.coins < C.cost) return; save.coins -= C.cost; save.cats.push(id); save.cat = id; initAudio(); sfx('box'); writeSave(); checkAchs(); refreshPrep(); }); info.appendChild(b); }
  }
  const kb = $('#skills'); kb.textContent = '';
  for (const sid of Object.keys(SKILLS)) { const K = SKILLS[sid], b = el('button', 'skillpick' + (save.skill === sid ? ' sel' : '')); b.type = 'button'; b.setAttribute('aria-pressed', save.skill === sid); b.appendChild(mkIcon(K.icon, 30)); const t = el('span'); t.appendChild(el('strong', '', K.name)); t.appendChild(el('small', '', `쿨다운 ${K.cd}초`)); b.appendChild(t); b.addEventListener('click', () => { save.skill = sid; writeSave(); refreshPrep(); }); kb.appendChild(b); }
  $('#skillDesc').textContent = SKILLS[save.skill].desc;
  const sb = $('#stages'); sb.textContent = '';
  for (const sid of Object.keys(STAGES)) {
    const S = STAGES[sid], ok = unlocked('stage', sid), b = el('button', 'stagebtn' + (save.stage === sid ? ' sel' : '')); b.type = 'button'; b.disabled = !ok;
    if (walkMode==='quick') {
      const best=save.shortBest[sid];
      b.appendChild(el('strong','',S.name)); b.appendChild(el('small','',!ok?LOCK.stage[sid].desc:best?(best.won?'산책 성공 · ':'최고 ')+fmtTime(best.t):S.desc));
    } else {
      b.appendChild(el('strong', '', S.name)); b.appendChild(el('small', '', ok ? (save.stats.best[sid] ? '최고 ' + fmtTime(save.stats.best[sid]) + (save.stats.clears[sid] ? ' · 클리어' : '') : S.desc) : '조건: ' + LOCK.stage[sid].desc));
    }
    b.addEventListener('click', () => { save.stage = sid; writeSave(); refreshPrep(); }); sb.appendChild(b);
  }
  const cp = save.home.cats.find(c => c.uid === save.home.companion), cl = $('#compLine');
  cl.hidden = !save.home.cats.length; cl.textContent = cp ? `함께 나갈 고양이: ${cp.name} (${MOODS[moodId(cp)][0]} · ${MOODS[moodId(cp)][1]}, ${'★'.repeat(bondStars(cp.bond))}) · 아지트에서 바꿀 수 있어요` : '아지트에서 고양이 한 마리를 골라 함께 나갈 수 있어요';
  const eb = $('#btnEndless'), canEndless = save.flags.endless || save.unlockAll; eb.hidden = !canEndless || walkMode!=='classic'; eb.textContent = save.endless ? '무한 모드: 켜짐' : '무한 모드: 꺼짐';
  $('#wallet3').textContent = num(save.coins);
}
let prepCat = 'cheese';
function refreshShop() {
  $('#wallet2').textContent = num(save.coins); const box = $('#shopList'); box.textContent = '';
  for (const id of Object.keys(SHOP)) {
    const S = SHOP[id], lv = shopLv(id), row = el('div', 'item'), cost = S.cost * (lv + 1);
    row.appendChild(mkIcon(S.icon, 40));
    const mid = el('div'); mid.appendChild(el('div', 'nm', S.name)); mid.appendChild(el('div', 'ds', S.desc));
    const pips = el('div', 'pips'); for (let i = 0; i < S.max; i++) pips.appendChild(el('i', i < lv ? 'on' : '')); mid.appendChild(pips); row.appendChild(mid);
    const b = el('button', 'btn small', lv >= S.max ? '최대' : `동전 ${num(cost)}`); b.type = 'button'; b.disabled = lv >= S.max || save.coins < cost;
    b.addEventListener('click', () => { if (save.coins < cost) return; save.coins -= cost; save.shop[id] = lv + 1; writeSave(); initAudio(); sfx('coin'); refreshShop(); });
    row.appendChild(b); box.appendChild(row);
  }
}
function refundShop() {
  let back = 0; for (const id in save.shop) { const S = SHOP[id]; if (!S) continue; for (let i = 0; i < save.shop[id]; i++) back += S.cost * (i + 1); }
  save.coins += back; save.shop = {}; writeSave(); refreshShop();
}
let bookTab = 'w';
function refreshBook() {
  for (const k of ['w', 'p', 'e']) $('#tab' + k.toUpperCase()).classList.toggle('sel', bookTab === k);
  const box = $('#bookList'); box.textContent = '';
  const row = (ic, name, desc, extra, locked, role) => { const r = el('div', 'item' + (locked ? ' lockrow' : '')); r.appendChild(ic); const m = el('div'); m.appendChild(nameEl(name, role)); m.appendChild(el('div', 'ds', desc)); if (extra) m.appendChild(el('div', 'ev', extra)); r.appendChild(m); box.appendChild(r); };
  if (bookTab === 'w') for (const id of Object.keys(WEAPONS)) { const D = WEAPONS[id], ok = unlocked('w', id); row(mkIcon(id, 40), D.name, ok ? D.desc : '조건: ' + LOCK.w[id].desc, `진화: ${PASSIVES[D.evo.needs].name} → ${evoNames(id)}` + (save.stats.evolved[id] ? ' (달성)' : ''), !ok, D.role); }
  else if (bookTab === 'p') for (const id of Object.keys(PASSIVES)) { const D = PASSIVES[id], ok = unlocked('p', id), use = Object.keys(WEAPONS).find(k => WEAPONS[k].evo.needs === id); row(mkIcon(id, 40), D.name, ok ? `${D.desc} (최대 Lv ${D.max})` : '조건: ' + LOCK.p[id].desc, use ? `${WEAPONS[use].name} 진화 재료` : '', !ok, D.role); }
  else for (const sid of Object.keys(STAGES)) { const S = STAGES[sid]; box.appendChild(el('div', 'grouphead', S.name)); for (const t of [...S.roster, S.dasher, S.boss]) { const T = ENEMIES[t]; row(mkEnemy(t, 40), T.name, T.boss ? '7분·14분·20분에 나타나는 보스' : T.dash ? '화면을 가로질러 돌진한다' : `체력 ${T.hp} · 속도 ${T.spd}`, '', false); } }
}
function refreshAch() {
  const done = ACHS.filter(a => save.ach[a.id]).length; $('#achCount').textContent = `${done} / ${ACHS.length} 달성`;
  const box = $('#achList'); box.textContent = '';
  for (const a of ACHS) { const ok = !!save.ach[a.id], r = el('div', 'item ach' + (ok ? ' done' : '')); r.appendChild(el('span', 'check', ok ? '완료' : '미완')); const m = el('div'); m.appendChild(el('div', 'nm', a.name)); m.appendChild(el('div', 'ds', a.desc)); m.appendChild(el('div', 'ev', '보상: ' + rewardText(a))); r.appendChild(m); box.appendChild(r); }
  $('#btnUnlockAll').textContent = save.unlockAll ? '전부 해금: 켜짐 (테스트용)' : '전부 해금: 꺼짐 (테스트용)';
}

/* level up */
let curChoices = [], banMode = false;
const UP_TXT = { dmg: v => `피해 +${v}`, amount: v => `개수 +${v}`, pierce: v => `관통 +${v}`, area: v => `범위 +${Math.round(v * 100)}%`, cd: v => `쿨다운 ${Math.round(v * 100)}%`, speed: v => `속도 +${Math.round(v * 100)}%`, dur: v => `지속시간 +${Math.round(v * 100)}%`,
  tipMul: v => `꼬리 끝 피해 +${v}배`, punchMul: v => `펀치 피해 +${v}배` };
const upText = u => Object.keys(u).map(k => UP_TXT[k] ? UP_TXT[k](u[k]) : '').filter(Boolean).join(', ');
const LB_MODES = [
  { id: 'dmg', label: '피해 +15%, 범위 +6%', apply: w => { w.lbDmg += 0.15; w.lbArea += 0.06; } },
  { id: 'cd', label: '피해 +10%, 쿨다운 -6%', apply: w => { w.lbDmg += 0.10; w.lbCd += 0.06; } },
  { id: 'area', label: '피해 +12%, 범위 +12%', apply: w => { w.lbDmg += 0.12; w.lbArea += 0.12; } },
];
const STAT_MODES = [
  { id: 'might', icon: 'catnip', name: '고양이 각성: 힘', desc: '모든 공격력 +6% (이번 판 영구)', apply: p => { p.bonusMight += 0.06; } },
  { id: 'hp', icon: 'belly', name: '고양이 각성: 체력', desc: '최대 체력 +15, 체력 35 회복', apply: p => { p.bonusHp += 15; p.hp = Math.min(p.maxHp + 15, p.hp + 35); } },
  { id: 'crit', icon: 'fang', name: '고양이 각성: 날렵함', desc: '치명타 확률 +4%, 이동속도 +3%', apply: p => { p.bonusCrit += 0.04; p.bonusSpd += 0.03; } },
];
function rollChoices() {
  const random=G.choicesRng || Math.random;
  const p = G.p, pool = [];
  for (const id of Object.keys(WEAPONS)) { if (G.banned[id] || !G.daily && !unlocked('w', id)) continue; const w = p.weapons.find(x => x.id === id); if (w) { if (!w.evo && w.lv < WMAX) pool.push({ kind: 'w', id, wt: 3 }); } else if (p.weapons.length < MAXW) pool.push({ kind: 'w', id, wt: 2 }); }
  for (const id of Object.keys(PASSIVES)) { if (G.banned[id] || !G.daily && !unlocked('p', id)) continue; const s = p.passives.find(x => x.id === id); if (s) { if (s.lv < PASSIVES[id].max) pool.push({ kind: 'p', id, wt: 3 }); } else if (p.passives.length < MAXP) pool.push({ kind: 'p', id, wt: 2 }); }
  const n = 3 + (random() < Math.min(0.6, (p.luck - 1) * 0.6) ? 1 : 0), out = [];
  while (out.length < n && pool.length) { let r = random()*(pool.reduce((s, c) => s + c.wt, 0)), i = 0; for (; i < pool.length - 1; i++) { r -= pool[i].wt; if (r <= 0) break; } out.push(pool.splice(i, 1)[0]); }
  if (out.length < 3) {
    const maxed = p.weapons.filter(w => w.evo || w.lv >= WMAX).slice().sort(() => random() - 0.5);
    let addedLb = 0;
    for (const w of maxed) {
      if (out.length >= 3 || addedLb >= 2) break;
      if (out.some(c => c.kind === 'limit' && c.id === w.id)) continue;
      out.push({ kind: 'limit', id: w.id, mode: pick(LB_MODES).id });
      addedLb++;
    }
    if (out.length < 3) {
      const st = pick(STAT_MODES);
      out.push({ kind: 'stat', id: st.id });
    }
    if (out.length < 3) out.push({ kind: p.hp < p.maxHp * 0.75 ? 'heal' : 'coin' });
  }
  return out;
}
function evoMeta(ch) {
  const p = G.p;
  if (ch.kind === 'w') {
    const w = p.weapons.find(x => x.id === ch.id), D = WEAPONS[ch.id], pid = D.evo.needs, P = PASSIVES[pid], hasP = plv(pid) > 0;
    const nextLv = w ? w.lv + 1 : 1;
    if (hasP && nextLv >= WMAX) return { state: 'ready', icon: pid, text: `Lv ${WMAX} 달성! 다음 상자에서 「${evoNames(ch.id)}」 진화!` };
    if (hasP) return { state: 'match', icon: pid, text: `${P.name} 보유 중! Lv ${WMAX} 달성 시 「${evoNames(ch.id)}」 진화` };
    return { state: 'miss', icon: pid, text: `진화 재료: ${P.name} (미보유) → ${evoNames(ch.id)}` };
  }
  if (ch.kind === 'p') {
    const wid = passiveFor(ch.id); if (!wid) return null;
    const W = WEAPONS[wid], w = p.weapons.find(x => x.id === wid), s = p.passives.find(x => x.id === ch.id);
    if (w && w.evo) return { state: 'done', icon: wid === 'tuna' && !w.alt ? 'goldtuna' : wid, text: `「${wname(w)}」 진화 완료` };
    if (w && w.lv >= WMAX && !s) return { state: 'ready', icon: wid, text: `지금 선택하면 「${evoNames(wid)}」 진화 조건 달성! (상자에서 진화)` };
    if (w && !s) return { state: 'match', icon: wid, text: `보유 중 ${W.name}(Lv ${w.lv}) 진화 재료! → 「${evoNames(wid)}」` };
    if (w && s) return { state: 'match', icon: wid, text: `보유 중 ${W.name}(Lv ${w.lv}) 진화 짝 · 재료 확보됨` };
    return { state: 'miss', icon: wid, text: `진화 짝: ${W.name} (미보유) → ${evoNames(wid)}` };
  }
  return null;
}
function choiceInfo(ch) {
  const p = G.p;
  if (ch.kind === 'w') {
    const w = p.weapons.find(x => x.id === ch.id), D = WEAPONS[ch.id], ev = evoMeta(ch);
    const nextLv = w ? w.lv + 1 : 1;
    const tag = w ? `사용 중 · Lv ${w.lv} → ${nextLv >= WMAX ? 'MAX' : nextLv}` : '새 무기';
    const cardCls = ev.state === 'ready' ? 'evo-ready' : ev.state === 'match' ? 'evo-match' : w ? 'owned' : '';
    return { icon: ch.id, name: D.name, role: D.role, tag, tagCls: w ? 'owned' : 'new', cardCls, desc: w ? upText(D.ups[w.lv - 1]) : D.desc, evo: ev };
  }
  if (ch.kind === 'p') {
    const s = p.passives.find(x => x.id === ch.id), P = PASSIVES[ch.id], ev = evoMeta(ch);
    const nextLv = s ? s.lv + 1 : 1;
    const tag = s ? `사용 중 · Lv ${s.lv} → ${nextLv >= P.max ? 'MAX' : nextLv}` : '새 장신구';
    const cardCls = ev && ev.state === 'ready' ? 'evo-ready' : ev && ev.state === 'match' ? 'evo-match' : s ? 'owned' : '';
    return { icon: ch.id, name: P.name, role: P.role, tag, tagCls: s ? 'owned' : 'new', cardCls, desc: P.desc, evo: ev };
  }
  if (ch.kind === 'limit') {
    const w = p.weapons.find(x => x.id === ch.id), M = LB_MODES.find(m => m.id === ch.mode) || LB_MODES[0];
    const ic = ch.id === 'tuna' && w && w.evo && !w.alt ? 'goldtuna' : ch.id;
    return { icon: ic, name: w ? wname(w) : WEAPONS[ch.id].name, role: 'atk', tag: `한계 돌파 +${(w ? w.lb : 0) + 1}`, tagCls: 'limit', cardCls: 'limit', desc: M.label, evo: null };
  }
  if (ch.kind === 'stat') {
    const S = STAT_MODES.find(m => m.id === ch.id) || STAT_MODES[0];
    return { icon: S.icon, name: S.name, role: 'buf', tag: '영구 강화', tagCls: 'limit', cardCls: 'limit', desc: S.desc, evo: null };
  }
  if (ch.kind === 'heal') return { icon: 'churu', name: '츄르 한 봉', tag: '간식', tagCls: '', cardCls: '', desc: '체력 50 회복', evo: null };
  return { icon: 'coin', name: '동전 주머니', tag: '용돈', tagCls: '', cardCls: '', desc: `동전 +${Math.round(35 * G.p.greed * GN.COIN_MUL)}`, evo: null };
}
function renderLoadout() {
  const wrap = $('#lvLoadout'); if (!wrap) return;
  wrap.textContent = '';
  const mk = (label, items, max, cls) => {
    const g = el('div', 'lg'); g.appendChild(el('span', '', label));
    const s = el('div', 'slots'); fillSlots(s, items, max, cls, 26); g.appendChild(s); return g;
  };
  wrap.appendChild(mk('무기', G.p.weapons, MAXW, ''));
  wrap.appendChild(mk('장신구', G.p.passives, MAXP, 'p'));
}
function applyLimit(ch) { const w = G.p.weapons.find(x => x.id === ch.id), M = LB_MODES.find(m => m.id === ch.mode) || LB_MODES[0]; if (w) { w.lb = (w.lb || 0) + 1; M.apply(w); } }
function openLevelUp(keep) {
  if (!keep) {
    banMode = false;
    while (G.pendingLv > 0) {
      curChoices = rollChoices();
      if (!save.autoLimit || curChoices.some(c => c.kind === 'w' || c.kind === 'p')) break;
      const ch = curChoices.find(c => c.kind === 'limit');
      if (!ch) break;
      logPick(choiceKey(ch)); applyLimit(ch); G.pendingLv--; G.street.stats.auto++;
      recalc(); renderSlots();
      const w = G.p.weapons.find(w => w.id === ch.id);
      addNum(G.p.x, G.p.y - 24, wname(w) + ' +' + w.lb);
    }
    if (!G.pendingLv) { if (state !== 'play') resume(); return; }
    sfx('lvl');
  }
  state = 'levelup';
  $('#lvTitle').textContent = banMode ? '이번 판에서 뺄 것을 고르세요' : `레벨 ${G.level - G.pendingLv + 1} 달성!`;
  renderLoadout();
  const box = $('#choices'); box.textContent = '';
  curChoices.forEach((ch, i) => {
    const I = choiceInfo(ch), b = el('button', 'choice' + (I.cardCls ? ' ' + I.cardCls : '') + (banMode ? ' ban' : '')); b.type = 'button'; b.appendChild(mkIcon(I.icon, 52));
    const d = el('div'), nm = el('div', 'nm'); nm.appendChild(document.createTextNode(I.name)); if (I.role) nm.appendChild(roleChip(I.role)); nm.appendChild(el('span', 'tag' + (I.tagCls ? ' ' + I.tagCls : ''), I.tag)); d.appendChild(nm);
    d.appendChild(el('div', 'ds', I.desc));
    if (I.evo) {
      const er = el('div', 'evo-row ' + I.evo.state);
      er.appendChild(mkIcon(I.evo.icon, 20));
      er.appendChild(el('span', '', I.evo.text));
      d.appendChild(er);
    }
    b.appendChild(d);
    b.addEventListener('click', () => pickChoice(i)); box.appendChild(b);
  });
  const hasNormal = curChoices.some(c => c.kind === 'w' || c.kind === 'p');
  const rr = $('#btnReroll'); rr.textContent = `다시 뽑기 ${G.rerolls}`; rr.disabled = G.rerolls <= 0 || !hasNormal;
  const sk = $('#btnSkip'); sk.textContent = `건너뛰기 ${G.skips}`; sk.disabled = G.skips <= 0;
  const bn = $('#btnBanish'); bn.textContent = banMode ? '취소' : `제외 ${G.banishes}`; bn.disabled = (!banMode && G.banishes <= 0) || !hasNormal;
  show('#ovLevel');
}
function nextLevelOrResume() { G.pendingLv--; if (G.pendingLv > 0) openLevelUp(); else resume(); }
function pickChoice(i) {
  const ch = curChoices[i]; if (!ch || state !== 'levelup') return; const p = G.p;
  if (banMode) { if (ch.kind !== 'w' && ch.kind !== 'p') return; logPick('ban:' + ch.id); G.banned[ch.id] = true; G.banishes--; banMode = false; curChoices.splice(i, 1); if (!curChoices.length) curChoices = rollChoices(); openLevelUp(true); return; }
  logPick(choiceKey(ch)); if ((ch.kind === 'w' || ch.kind === 'p') && G.log.order.length < 80) G.log.order.push([Math.round(G.t), ch.id]);
  if (ch.kind === 'w') { const w = p.weapons.find(x => x.id === ch.id); if (w) w.lv++; else addWeapon(ch.id); }
  else if (ch.kind === 'p') { const s = p.passives.find(x => x.id === ch.id); if (s) s.lv++; else p.passives.push({ id: ch.id, lv: 1 }); }
  else if (ch.kind === 'limit') applyLimit(ch);
  else if (ch.kind === 'stat') { const S = STAT_MODES.find(m => m.id === ch.id) || STAT_MODES[0]; S.apply(p); }
  else if (ch.kind === 'heal') p.hp = Math.min(p.maxHp, p.hp + 50);
  else gainCoins(35);
  recalc(); renderSlots(); nextLevelOrResume();
}

/* chest */
function openBox() {
  state = 'box'; const p = G.p, items = [];
  const bl = 1 + 0.25 * shopLv('boxLuck'), r = Math.random(), n = r < 0.04 * p.luck * bl ? 5 : r < 0.26 * p.luck * bl ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const evo = p.weapons.find(w => !w.evo && w.lv >= WMAX && plv(WEAPONS[w.id].evo.needs) > 0);
    if (evo) { evo.evo = true; evo.t = 0; if (!G.daily) save.stats.evolved[evo.id] = true; G.log.evo.push([Math.round(G.t), evo.id]); items.push({ weapon:evo, icon: evo.id === 'tuna' ? 'goldtuna' : evo.id, name: WEAPONS[evo.id].evo.name, desc: '진화! ' + WEAPONS[evo.id].evo.desc, evo: true }); continue; }
    const ups = [...p.weapons.filter(w => !w.evo && w.lv < WMAX).map(w => ({ w })), ...p.passives.filter(s => s.lv < PASSIVES[s.id].max).map(s => ({ s }))];
    if (ups.length) { const u = pick(ups); if (u.w) { u.w.lv++; items.push({ icon: u.w.id, name: WEAPONS[u.w.id].name, desc: `Lv ${u.w.lv}로 강화` }); } else { u.s.lv++; items.push({ icon: u.s.id, name: PASSIVES[u.s.id].name, desc: `Lv ${u.s.lv}로 강화` }); } }
    else {
      const maxed = p.weapons.filter(w => w.evo || w.lv >= WMAX);
      if (maxed.length) {
        const w = pick(maxed), M = pick(LB_MODES);
        w.lb = (w.lb || 0) + 1; M.apply(w);
        items.push({ icon: w.id === 'tuna' && w.evo && !w.alt ? 'goldtuna' : w.id, name: `${wname(w)} +${w.lb}`, desc: `한계 돌파! ${M.label}`, evo: true });
      } else { p.hp = p.maxHp; items.push({ icon: 'churu', name: '츄르 잔치', desc: '체력을 모두 회복' }); break; }
    }
  }
  const bonus = Math.floor(rand(20, 50) * n); gainCoins(bonus);
  recalc(); renderSlots(); sfx('box'); checkAchs();
  const branches=items.filter(it=>it.weapon && GN.BRANCHES[it.weapon.id]);
  $('#btnBox').textContent=branches.length?'선택 확정':'좋아!';
  $('#boxTitle').textContent = branches.length?'진화 방향 선택':items.some(x => x.evo) ? '무기 진화!' : n >= 5 ? '대박 상자!' : n >= 3 ? '묵직한 택배 상자!' : '택배 상자 발견!';
  const box = $('#boxItems'); box.textContent = '';
  for (const it of items) {
    if (branches.includes(it)) {
      const w=it.weapon, group=el('div','branch');
      group.appendChild(el('div','nm',WEAPONS[w.id].name));
      const buttons=[WEAPONS[w.id].evo,GN.BRANCHES[w.id]].map((opt,i)=>{
        const btn=el('button','btn'); btn.type='button'; btn.setAttribute('aria-pressed',String(i===0));
        btn.appendChild(el('b','',opt.name)); btn.appendChild(el('span','',opt.desc));
        btn.onclick=()=>{
          if (state!=='box') return;
          w.alt=!!i; buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
        };
        group.appendChild(btn); return btn;
      });
      box.appendChild(group); continue;
    }
    const rw = el('div', 'item' + (it.evo ? ' evorow' : '')); rw.appendChild(mkIcon(it.icon, 40)); const m = el('div'); m.appendChild(el('div', 'nm', it.name)); m.appendChild(el('div', 'ds', it.desc)); rw.appendChild(m); box.appendChild(rw); }
  $('#boxText').textContent = G.daily?'오늘의 골목 · 도전 전용 장비':`동전 +${num(bonus * p.greed * GN.COIN_MUL)}`;
  show('#ovBox'); box.scrollTop=0;
}

/* pause, end */
function buildRows(box) {
  box.textContent = '';
  const row = (ic, name, desc, lvText, role, sub) => {
    const r = el('div', 'item'); r.appendChild(mkIcon(ic, 40));
    const m = el('div'); m.appendChild(nameEl(name, role)); m.appendChild(el('div', 'ds', desc));
    if (sub) m.appendChild(el('div', 'ev', sub));
    r.appendChild(m); r.appendChild(el('span', 'num', lvText)); box.appendChild(r);
  };
  for (const w of G.p.weapons) {
    const D = WEAPONS[w.id], pid = D.evo.needs, hasP = plv(pid) > 0;
    const sub = w.evo ? (w.lb ? `진화 완료 · 한계 돌파 +${w.lb}` : '진화 완료')
      : evoReady(w) ? `★ 진화 준비 완료! 상자에서 「${evoNames(w.id)}」`
      : hasP ? `진화 재료 ${PASSIVES[pid].name} 보유 중 (Lv ${WMAX} 시 진화)`
      : `진화 재료: ${PASSIVES[pid].name} (미보유)`;
    const lvText = w.evo ? (w.lb ? `★+${w.lb}` : '진화') : evoReady(w) ? '진화 대기' : `Lv ${w.lv}/${WMAX}`;
    row(w.id === 'tuna' && w.evo && !w.alt ? 'goldtuna' : w.id, wname(w), w.evo ? evolved(w).desc : D.desc, lvText, D.role, sub);
  }
  for (const s of G.p.passives) {
    const wid = passiveFor(s.id), w = wid ? G.p.weapons.find(x => x.id === wid) : null;
    const sub = !wid ? '' : w && w.evo ? `「${wname(w)}」 진화 완료` : w ? `★ 보유 중 ${WEAPONS[wid].name}(Lv ${w.lv})의 진화 재료` : `${WEAPONS[wid].name} 진화 재료 (미보유)`;
    row(s.id, PASSIVES[s.id].name, PASSIVES[s.id].desc, `Lv ${s.lv}/${PASSIVES[s.id].max}`, PASSIVES[s.id].role, sub);
  }
  for (const m of G.squad) { const r = el('div', 'item'); r.appendChild(mkCat(m.breed, 28)); const d = el('div'); d.appendChild(nameEl(m.name, 'ally')); d.appendChild(el('div', 'ds', `${CATS[m.breed].name} · ${allyRole(m.breed)} · ${ALLY[m.breed].desc}`)); r.appendChild(d); r.appendChild(el('span', 'num', m.stars > 1 ? '★'.repeat(m.stars) : '')); box.appendChild(r); }
}
// Freeze only the game canvas. Account controls and other overlays stay private.
function snapshot(source) {
  const photo=document.createElement('canvas');
  const ratio=Math.min(1,2048/Math.max(source.width,source.height));
  photo.width=Math.round(source.width*ratio); photo.height=Math.round(source.height*ratio);
  photo.getContext('2d').drawImage(source,0,0,photo.width,photo.height);
  return photo;
}
function shareRun() {
  const mode=G.daily?'오늘의 골목 · '+G.daily.date:G.short?'5분 산책':G.endless?'무한 모드':'골목 탐험';
  const result=state==='pause'?'모험 중':G.quit?'도전 중단':G.won?'성공!':'생존';
  const best=G.p.weapons.find(w=>w.evo)||G.p.weapons[0];
  const detail=G.daily&&!G.quit?num(GN.WALK.score(G).points)+'점':'구조 '+G.rescueCount+'마리';
  const facts=['Lv.'+G.level,'처치 '+num(G.kills),detail];
  GN.share({photo:G.photo,tag:mode,title:fmtTime(G.t)+' '+result,
    note:[G.stage.name,CATS[G.catId].name,wname(best)].join(' · '),
    facts,detail:facts.join(' · '),
    suffix:G.daily?'#daily':G.short?'#quick':'',call:G.daily?'오늘의 골목에 도전해 봐!':'너는 얼마나 버틸 수 있어?'});
}
function shareCat(cat,family) {
  GN.share({breed:cat.breed,family,tag:family?'입양 앨범':'우리 아지트',
    title:family?cat.name+'의 새 가족':cat.name+' 소개서',
    note:MOODS[moodId(cat)][0]+' · '+CATS[cat.breed].name,
    detail:family?family+'네 가족이 됐어요!':memories(cat).split(' / ')[0]});
}
function pause() {
  if (state !== 'play') return; G.photo=snapshot(cv); state = 'pause'; const p = G.p, pc = v => Math.round(v * 100) + '%';
  const sg = $('#statGrid'); sg.textContent = '';
  for (const [l, v] of [['체력', `${Math.ceil(p.hp)}/${p.maxHp}`], ['공격력', pc(p.might)], ['방어', p.armor], ['재생', p.regen.toFixed(1)], ['쿨다운', pc(p.cdMul)], ['범위', pc(p.area)], ['투사체 속도', pc(p.pspeed)], ['지속시간', pc(p.dur)], ['개수', '+' + p.amount], ['이동속도', pc(p.spd / 150)], ['행운', pc(p.luck)], ['부활', G.revTotal - G.revUsed]]) { const d = el('div'); d.appendChild(el('span', '', l)); d.appendChild(el('b', '', v)); sg.appendChild(d); }
  const list = $('#buildList'); buildRows(list);

  const guide = el('div','streetGuide');
  const lines = el('div');
  if (G.short) lines.appendChild(el('div','nm','5분 생존 · 대왕 1:30 / 3:00 / 4:15'));
  if (G.daily) lines.appendChild(el('div','ev',GN.WALK.missions[G.daily.goal]+(GN.WALK.score(G).met?' 달성':' 진행 중')+' · '+num(GN.WALK.score(G).points)+'점'));
  lines.appendChild(el('div','nm','무리 시너지 · 우다다 ' + G.street.stats.dashes + '회'));
  lines.appendChild(el('div','ds','돌진이나 탄환을 움직이며 스치면 반격과 1.4초 가속 · 재사용 7초'));
  if (G.street.event) lines.appendChild(el('div','ev',G.street.event.info.name+' · '+G.street.event.info.reward));
  for (const [id,name,desc] of TEAMS) lines.appendChild(el('div',G.street.team[id] ? 'ev':'ds',(G.street.team[id] ? '★ ':'○ ')+name+' · '+desc));
  lines.appendChild(el('div','ds','일반 강화가 끝나면 제시된 첫 한계 돌파를 자동 선택해요. 이번 판 '+G.street.stats.auto+'회'));
  lines.appendChild(el('div','nm','내 영역 '+G.street.stats.places+'/3 · 파란 원 안에서 4초'));
  GN.PLACES.forEach((d,i)=> {
    const owned=G.street.places[i]?.owned;
    const wait=i===1 && owned && G.t<G.street.shieldReady ? ' ('+Math.ceil(G.street.shieldReady-G.t)+'초)' : '';
    lines.appendChild(el('div',owned?'ev':'ds',(owned?'✓ ':fmtTime(G.short?GN.WALK.places[i]:d.at)+' ')+d.name+' · '+d.effect+wait));
  });
  guide.appendChild(lines); list.prepend(guide); list.scrollTop = 0; limitLabel(); muteLabel(); show('#ovPause');
}
function resume() { G.photo=null; state = 'play'; show(null); last = performance.now(); const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); }
function finish() {
  if (G.dev) { devFinish(); return; }
  if (!G.photo) G.photo=snapshot(cv);
  $('#btnRecord').textContent=G.quit?'마지막 장면 공유':G.daily?'오늘의 골목 기록 공유':'친구에게 기록 공유';
  if (G.short) G.t=Math.min(G.t,300);
  sendRun(G.won ? 'win' : G.quit ? 'quit' : 'dead');
  dailyRules=false;
  if (G.daily) {
    state='over';
    const score=GN.WALK.score(G), d=G.daily, old=save.dailyBest?.key===d.key?save.dailyBest:null;
    const bonus=G.won&&!old?.won?100:0;
    if (!G.quit) {
      save.dailyBest={key:d.key,points:Math.max(old?.points||0,score.points),won:G.won||!!old?.won};
      save.coins+=bonus; writeSave();
    }
    $('#endTitle').textContent=G.quit?'도전 중단':G.won?'오늘의 골목 정복!':'오늘의 골목';
    $('#endSub').textContent=G.quit?'중단한 도전은 기록하지 않아요.':num(score.points)+'점 · 오늘 최고 '+num(save.dailyBest.points)+'점'+(bonus?' · 첫 승리 동전 +100':'');
    $('#streetFacts').textContent=fmtTime(G.t)+' · 처치 '+num(G.kills)+' · 보스 '+G.bossKills+' · 구조 '+G.rescueCount+' · 영역 '+G.street.stats.places+'/3';
    $('#endHome').textContent=GN.WALK.missions[d.goal]+(score.met?' 달성! +1,000점':' 미달성');
    for (const id of ['endFacts','endAch','endCats','endDmg']) $('#'+id).textContent='';
    setHud(false); show('#ovEnd'); return;
  }
  state = 'over'; const won = G.won, S = save.stats, gain = Math.floor(G.coins) + (won ? (G.short?60:200) : 0), sid = G.stageId;
  if (G.short) {
    const old=save.shortBest[sid];
    if (!G.quit && (!old || (won && (!old.won || G.t<old.t)) || (!won&&!old.won&&G.t>old.t))) save.shortBest[sid]={won,t:G.t};
  } else {
    S.best[sid] = Math.max(S.best[sid] || 0, G.t); S.bestLv[sid] = Math.max(S.bestLv[sid] || 0, G.level);
  }
  S.runs++;
  if (!won && !G.quit) S.deaths++;
  const settled = settleHome();
  checkAchs();
  S.kills += G.kills; S.coins += G.earned; S.boxes += G.boxes; S.bossKills += G.bossKills; S.rescues = (S.rescues || 0) + G.rescueCount; G.merged = true;
  save.coins += gain; writeSave(); if (won) sfx('win');
  $('#endTitle').textContent = won ? G.short?'5분 산책 성공!':`${G.stage.name}의 왕이 되었다!` : G.cleared ? '무한 모드 종료' : '골목은 험하다';
  $('#endSub').textContent = won ? G.short?`5분 동안 살아남았어요! 대왕 ${G.bossKills}마리 격파 · 생존 보너스 동전 60개`:`20분을 버티고 ${ENEMIES[G.stage.boss].name}을 물리쳤습니다. 클리어 보너스 동전 200개를 받았습니다.` : `${G.stage.name}에서 ${fmtTime(G.t)}까지 버텼습니다. 모은 동전으로 단련하고 다시 도전하세요.`;
  const st = G.street.stats;
  $('#streetFacts').textContent = `영역 ${st.places}/3 · 최대 시너지 ${st.teamMax}종 · 우다다 ${st.dashes}회 · 사건 ${st.completed}/${st.events} · 자동 강화 ${st.auto}회`;
  const facts = $('#endFacts'); facts.textContent = '';
  for (const [v, l] of [[fmtTime(G.t), '버틴 시간'], [num(G.kills), '처치'], [G.level, '레벨'], ['+' + num(gain), '동전']]) { const d = el('div'); d.appendChild(el('b', '', v)); d.appendChild(el('span', '', l)); facts.appendChild(d); }
  const ea = $('#endAch'); ea.textContent = '';
  for (const a of G.newAchs) { const r = el('div', 'item ach done'); r.appendChild(el('span', 'check', '달성')); const m = el('div'); m.appendChild(el('div', 'nm', a.name)); m.appendChild(el('div', 'ev', '보상: ' + rewardText(a))); r.appendChild(m); ea.appendChild(r); }
  const dm = $('#endDmg'); dm.textContent = '';
  const rows = Object.entries(G.dmgBy).filter(([k]) => WEAPONS[k] || k === 'squad').sort((a, b) => b[1] - a[1]), top = rows.length ? rows[0][1] : 1;
  for (const [id, v] of rows) { if (id === 'squad') { const r = el('div', 'item'); r.appendChild(mkCat(G.rescued[0] ? G.rescued[0].breed : 'cheese', 28)); const m = el('div'); m.appendChild(el('div', 'nm', '고양이 무리')); const bar = el('div', 'bar'), fill = el('i'); fill.style.width = Math.max(3, v / top * 100) + '%'; bar.appendChild(fill); m.appendChild(bar); r.appendChild(m); r.appendChild(el('span', 'num', num(v))); dm.appendChild(r); continue; }
    const w = G.p.weapons.find(x => x.id === id), r = el('div', 'item'); r.appendChild(mkIcon(id, 40)); const m = el('div'); m.appendChild(el('div', 'nm', w ? wname(w) : WEAPONS[id].name)); const bar = el('div', 'bar'), fill = el('i'); fill.style.width = Math.max(3, v / top * 100) + '%'; bar.appendChild(fill); m.appendChild(bar); r.appendChild(m); r.appendChild(el('span', 'num', num(v))); dm.appendChild(r); }
  renderRescued($('#endCats')); $('#endHome').textContent = homeNote(settled);
  setHud(false); show('#ovEnd');
}
/* end screen: every cat rescued this run and where it ended up */
function rescuedStatus(r) { return r.status === 'home' ? ['아지트로', 'ok'] : r.status === 'mom' ? ['캣맘에게', 'mom'] : ['길을 잃음', 'lost']; }
function renderRescued(box) {
  box.textContent = ''; if (!G.rescued.length) return;
  box.appendChild(el('div', 'grouphead', `구한 길고양이 ${G.rescued.length}마리`));
  const grid = el('div', 'catgrid'); box.appendChild(grid);
  for (const r of G.rescued) { const [st, cls] = rescuedStatus(r), card = el('div', 'catcell ' + cls); card.appendChild(mkCat(r.breed, 28)); card.appendChild(el('b', '', r.name)); card.appendChild(el('span', '', st)); card.title = CATS[r.breed].name; grid.appendChild(card); }
}
function setHud(on) { $('#hud').hidden = !on; $('#skillWrap').hidden = !on; }
function startRun() {
  if (!save.cats.includes(save.cat)) save.cat = 'cheese'; if (!unlocked('stage', save.stage)) save.stage = 'alley';
  initAudio(); if (AC && AC.state === 'suspended') AC.resume();
  newRun(walkMode); renderSlots(); for (const k in hudCache) delete hudCache[k]; drawSkillIcon(); setHud(true); updateHud(); speedLabel(); resume();
}
/* ───────── developer mode: a boss practice range ─────────
   Opened by tapping the title five times (or #dev in the address) and entering the developer passcode once per device.
   Only the passcode's SHA-256 is in the code. The practice run never touches coins, records or achievements. */
const DEV_HASH = '72e05755c901137040bae84f76ec7349baf97e1057c54dc8a044617465907265', DEV_KEY = 'gilnyang-dev', DEV_CFG = 'gilnyang-dev-cfg';
const BOSSES = Object.keys(ENEMIES).filter(id => ENEMIES[id].boss);
const bossStage = id => Object.keys(STAGES).find(s => STAGES[s].boss === id) || 'alley';
const DEV = { on: false, taps: [], last: null, cfg: { cat: 'cheese', skill: 'jump', boss: BOSSES[0], phase: 1, god: true, mobs: false, shop: false, w: { claw: 8 }, e: {}, p: {} } };
try { DEV.on = localStorage.getItem(DEV_KEY) === DEV_HASH; const c = JSON.parse(localStorage.getItem(DEV_CFG)); if (c) Object.assign(DEV.cfg, c); } catch (e) { /* storage blocked */ }
const dbtn = (text, cls, fn, dis) => { const b = el('button', 'btn ' + cls, text); b.type = 'button'; b.disabled = !!dis; b.addEventListener('click', fn); return b; };
function devSaveCfg() { try { localStorage.setItem(DEV_CFG, JSON.stringify(DEV.cfg)); } catch (e) { /* ignore */ } }
async function sha256(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function devGate() { if (DEV.on) { openDev(); return; } $('#devPass').value = ''; $('#devGateErr').hidden = true; show('#ovDevGate'); setTimeout(() => $('#devPass').focus(), 50); }
function devCount(kind) { const C = DEV.cfg, T = kind === 'w' ? WEAPONS : PASSIVES; return Object.entries(kind === 'w' ? C.w : C.p).filter(([id, v]) => v > 0 && T[id]).length; }
function openDev() { state = 'menu'; G = null; setHud(false); refreshDev(); show('#ovDev'); }
function refreshDev() {
  const C = DEV.cfg;
  if (!CATS[C.cat]) C.cat = 'cheese'; if (!GN.SKILLS[C.skill]) C.skill = 'jump'; if (!ENEMIES[C.boss]) C.boss = BOSSES[0];
  const fillSel = (sel, items, val) => { const s = $(sel); if (!s.options.length) for (const [v, t] of items) { const o = el('option', '', t); o.value = v; s.appendChild(o); } s.value = val; };
  fillSel('#devCat', Object.keys(CATS).map(id => [id, CATS[id].name]), C.cat);
  fillSel('#devSkill', Object.keys(GN.SKILLS).map(id => [id, GN.SKILLS[id].name]), C.skill);
  fillSel('#devBoss', BOSSES.map(id => [id, `${ENEMIES[id].name} · ${STAGES[bossStage(id)].name}`]), C.boss);
  $('#devPhase').value = String(C.phase);
  const tog = (id, on, label) => { const b = $(id); b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); b.textContent = `${label}: ${on ? '켬' : '끔'}`; };
  tog('#devGod', C.god, '무적'); tog('#devMobs', C.mobs, '잡몹'); tog('#devShop', C.shop, '단련 적용');
  const box = $('#devList'), top = box.scrollTop; box.textContent = '';
  const nW = devCount('w'), nP = devCount('p');
  box.appendChild(el('div', 'grouphead', `무기 ${nW}/${MAXW}`));
  for (const id of Object.keys(WEAPONS)) {
    const D = WEAPONS[id], lv = C.w[id] || 0, evo = !!C.e[id] && lv >= WMAX, r = el('div', 'devrow' + (lv ? ' on' : ''));
    r.appendChild(mkIcon(id, 34)); const t = el('div'); t.appendChild(el('div', 'nm', evo ? D.evo.name : D.name)); t.appendChild(el('small', '', D.evo ? `진화: ${D.evo.name} (${PASSIVES[D.evo.needs] ? PASSIVES[D.evo.needs].name : D.evo.needs} 필요)` : D.desc)); r.appendChild(t);
    const ctl = el('div', 'devctl');
    ctl.appendChild(dbtn('−', 'small', () => { C.w[id] = Math.max(0, lv - 1); if (C.w[id] < WMAX) delete C.e[id]; devSaveCfg(); refreshDev(); }, lv <= 0));
    ctl.appendChild(el('b', '', lv ? (evo ? '진화' : 'Lv ' + lv) : '-'));
    ctl.appendChild(dbtn('+', 'small', () => { C.w[id] = lv + 1; devSaveCfg(); refreshDev(); }, lv >= WMAX || (!lv && nW >= MAXW)));
    if (D.evo) ctl.appendChild(dbtn('진화', 'small' + (evo ? ' sel' : ''), () => { if (evo) delete C.e[id]; else C.e[id] = true; devSaveCfg(); refreshDev(); }, lv < WMAX));
    r.appendChild(ctl); box.appendChild(r);
  }
  box.appendChild(el('div', 'grouphead', `장신구 ${nP}/${MAXP}`));
  for (const id of Object.keys(PASSIVES)) {
    const P = PASSIVES[id], lv = C.p[id] || 0, r = el('div', 'devrow' + (lv ? ' on' : ''));
    r.appendChild(mkIcon(id, 34)); const t = el('div'); t.appendChild(el('div', 'nm', P.name)); t.appendChild(el('small', '', P.desc)); r.appendChild(t);
    const ctl = el('div', 'devctl');
    ctl.appendChild(dbtn('−', 'small', () => { C.p[id] = Math.max(0, lv - 1); devSaveCfg(); refreshDev(); }, lv <= 0));
    ctl.appendChild(el('b', '', lv ? `${lv}/${P.max}` : '-'));
    ctl.appendChild(dbtn('+', 'small', () => { C.p[id] = lv + 1; devSaveCfg(); refreshDev(); }, lv >= P.max || (!lv && nP >= MAXP)));
    r.appendChild(ctl); box.appendChild(r);
  }
  box.scrollTop = top;
  const res = $('#devRes'), L = DEV.last; res.hidden = !L; res.textContent = '';
  if (L) {
    res.appendChild(el('strong', '', L.won ? `${L.boss} 격파 · ${fmtTime(L.time)}` : L.dead ? `쓰러짐 · ${fmtTime(L.time)} 버팀` : `그만둠 · ${fmtTime(L.time)}`));
    res.appendChild(el('div', '', `보스 체력 ${L.won ? 0 : Math.round(L.hpLeft * 100)}% 남음 · 보스 최대 체력 ${num(Math.round(L.maxHp))} · 초당 피해 ${num(Math.round(L.dps))}`));
    res.appendChild(el('div', '', `맞은 횟수 ${L.hits} · 받은 피해 ${num(Math.round(L.taken))}${L.god ? ' (무적이라 실제로는 안 깎임)' : ''} · 최대 체력 ${L.maxPHp}`));
    if (L.dmg.length) res.appendChild(el('div', 'grouphead', '보스에게 준 피해'));
    for (const [id, v] of L.dmg.slice(0, 8)) { const nm = WEAPONS[id] ? WEAPONS[id].name : id === 'squad' ? '무리 고양이' : id === 'thorns' ? '가시 목도리' : id; const row = el('div'); row.appendChild(el('div', '', `${nm} · ${num(Math.round(v))} (${Math.round(v / L.total * 100)}%)`)); const b = el('div', 'bar'); const i = el('i'); i.style.width = (v / L.dmg[0][1] * 100) + '%'; b.appendChild(i); row.appendChild(b); res.appendChild(row); }
  }
}
function startDev() {
  const C = DEV.cfg, keep = { cat: save.cat, skill: save.skill, stage: save.stage, endless: save.endless, comp: save.home.companion };
  initAudio(); if (AC && AC.state === 'suspended') AC.resume();
  save.cat = C.cat; save.skill = C.skill; save.stage = bossStage(C.boss); save.endless = false; save.home.companion = null;
  devNoShop = !C.shop;
  try { newRun(); } finally { save.cat = keep.cat; save.skill = keep.skill; save.stage = keep.stage; save.endless = keep.endless; save.home.companion = keep.comp; }
  const p = G.p, T0 = [420, 840, 1200][C.phase - 1];
  G.dev = { god: C.god, mobs: C.mobs, shop: C.shop, hits: 0, taken: 0, start: T0, killT: 0, bossBy: {} };
  p.weapons.length = 0; p.passives.length = 0; G.squad = [];
  for (const id of Object.keys(C.w)) if (C.w[id] > 0 && WEAPONS[id]) p.weapons.push({ id, lv: Math.min(WMAX, C.w[id]), evo: !!C.e[id] && C.w[id] >= WMAX && !!WEAPONS[id].evo, t: 0.4, ang: 0, burst: 0, bt: 0, tt: 0, pets: [], S: null });
  for (const id of Object.keys(C.p)) if (C.p[id] > 0 && PASSIVES[id]) p.passives.push({ id, lv: Math.min(PASSIVES[id].max, C.p[id]) });
  recalc(); p.hp = p.maxHp;
  G.need = Infinity; G.pendingLv = 0; G.t = T0; G.waveMin = -1;
  G.nextBoss = G.nextElite = G.nextProp = G.nextRescue = G.nextHorde = 1e9; G.nextSwarm = T0 + 45; G.nextDash = C.mobs ? T0 + 20 : 1e9;
  G.bossN = C.phase; const b = spawn(C.boss, { hpMul: [1, 2.2, 4.0][C.phase - 1], dist: 340 }); b.final = false; G.boss = b;
  renderSlots(); for (const k in hudCache) delete hudCache[k]; drawSkillIcon(); setHud(true); updateHud(); speedLabel(); resume();
  banner(ENEMIES[C.boss].name + ' 등장!'); sfx('warn');
}
function devFinish() {
  devNoShop = false;
  const D = G.dev, b = G.boss, end = D.killT || G.t, time = Math.max(0.1, end - D.start);
  const dmg = Object.entries(D.bossBy).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), total = dmg.reduce((a, [, v]) => a + v, 0) || 1;
  const bossDmg = b ? b.maxHp - Math.max(0, b.hp) : 0;
  DEV.last = { won: G.won, dead: !G.won && !G.quit, boss: b ? b.T.name : '', time, hpLeft: b ? Math.max(0, b.hp) / b.maxHp : 0, maxHp: b ? b.maxHp : 0, dps: bossDmg / time, hits: D.hits, taken: D.taken, god: D.god, maxPHp: G.p.maxHp, dmg, total };
  if (G.won) sfx('win');
  openDev(); $('#devList').scrollTop = 0; $('#ovDev .panel').scrollIntoView && $('#ovDev').scrollTo(0, 0);
}
/* game speed: 1x, 2x or 3x, kept between runs */
function speedLabel() { const b = $('#btnSpeed'); if (!b) return; b.textContent = `${save.speed}배속`; b.classList.toggle('fast', save.speed > 1); }
function cycleSpeed() { save.speed = save.speed % 3 + 1; writeSave(true); speedLabel(); toast(`게임 속도 ${save.speed}배`); }
function toggleMute() { save.mute = !save.mute; writeSave(); muteLabel(); }

/* ───────── input ───────── */
window.addEventListener('keydown', e => {
  if (e.repeat || $('#shareDialog').open) return;
  if (state === 'play') { if (e.code === 'Escape' || e.code === 'KeyP') { pause(); return; } if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyK') { e.preventDefault(); useSkill(); return; } if (e.code === 'KeyF') { cycleSpeed(); return; } if (e.code.startsWith('Arrow')) e.preventDefault(); input.keys.add(e.code); }
  else if (state === 'pause') { if (e.code === 'Escape' || e.code === 'KeyP') resume(); }
  else if (state === 'levelup') { const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[e.code]; if (n !== undefined) pickChoice(n); }
});
window.addEventListener('keyup', e => input.keys.delete(e.code));
window.addEventListener('blur', () => { input.keys.clear(); input.joy = null; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const cpos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
cv.addEventListener('pointerdown', e => { if (state !== 'play') return; const q = cpos(e); input.joy = { id: e.pointerId, ox: q.x, oy: q.y, x: q.x, y: q.y }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } e.preventDefault(); });
cv.addEventListener('pointermove', e => { const j = input.joy; if (!j || j.id !== e.pointerId) return; const q = cpos(e); j.x = q.x; j.y = q.y; });
const joyEnd = e => { if (input.joy && input.joy.id === e.pointerId) input.joy = null; };
cv.addEventListener('pointerup', joyEnd); cv.addEventListener('pointercancel', joyEnd);
cv.addEventListener('contextmenu', e => e.preventDefault());

/* ───────── gamepad ─────────
   Standard mapping: left stick or d-pad moves; in menus they move focus between buttons.
   A selects, B goes back, Start pauses, LB/RB switch tabs in the collection, right stick scrolls lists. */
const PAD = { on: false, prev: [], idx: 0, dirKey: '', dirT: 0, lockT: 0, fresh: false, dead: 0.22 };
function pads() { try { return navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected !== false) : []; } catch (e) { return []; } }
function padRumble(ms, mag) {
  if (!PAD.on) return;
  try { const v = pads()[0] && pads()[0].vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: mag, weakMagnitude: mag * 0.6 }).catch(() => {}); } catch (e) { /* no rumble */ }
}
function setPadMode(on) { if (PAD.on === on) return; PAD.on = on; document.body.classList.toggle('pad', on); }
function curOverlay() { if ($('#shareDialog').open) return $('#shareDialog'); for (const o of OV) { const e = $(o); if (!e.hidden) return e; } return null; }
function focusables(ov) { return ov ? [...ov.querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null) : []; }
function padFocus(el) { if (!el) return; el.focus(); PAD.idx = focusables(curOverlay()).indexOf(el); }
const PAD_DEFAULT = { ovTitle: '#btnPlay', ovPrep: '#btnStart', ovShop: '#shopList button', ovBook: '#tabW', ovAch: '#btnAchBack', ovHome: '#homeList button', ovAdopt: '#btnAdoptOk', ovLevel: '#choices .choice', ovBox: '#btnBox', ovPause: '#btnResume', ovEnd: '#btnAgain' };
const PAD_BACK = { shareDialog:'#shareClose', ovLogin: '#btnLoginBack', ovDevGate: '#btnDevGateBack', ovDev: '#btnDevBack', ovHome: '#btnHomeBack', ovAdopt: '#btnAdoptNo', ovPrep: '#btnPrepBack', ovShop: '#btnShopBack', ovBook: '#btnBookBack', ovAch: '#btnAchBack', ovPause: '#btnResume', ovBox: '#btnBox', ovEnd: '#btnHome' };
const PAD_START = { ovTitle: '#btnPlay', ovPrep: '#btnStart', ovPause: '#btnResume', ovBox: '#btnBox', ovEnd: '#btnAgain' };
function padDefault() {
  const ov = curOverlay(), list = focusables(ov); if (!list.length) return;
  const want = PAD_DEFAULT[ov.id] && [...ov.querySelectorAll(PAD_DEFAULT[ov.id])].find(b => list.includes(b));
  padFocus(want || list[0]);
}
function padPress(sel) { const b = sel && $(sel); if (b && !b.disabled && b.offsetParent !== null) b.click(); }
function padScroller(ov) { return [...ov.querySelectorAll('.scroll')].find(s => s.offsetParent !== null && s.scrollHeight > s.clientHeight + 2) || ov; }
/* move focus to the nearest button in the pressed direction; scroll the list when there is none */
function padNavigate(dx, dy) {
  const ov = curOverlay(), list = focusables(ov); if (!list.length) return;
  const cur = list.includes(document.activeElement) ? document.activeElement : null;
  if (!cur) { padDefault(); return; }
  const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bs = Infinity;
  for (const b of list) {
    if (b === cur) continue;
    const q = b.getBoundingClientRect(), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy;
    const along = x * dx + y * dy, across = Math.abs(x * dy - y * dx);
    if (along <= 4) continue;
    const sc = along + across * 2.2; if (sc < bs) { bs = sc; best = b; }
  }
  if (best) { padFocus(best); sfx('pick'); }
  else if (dy) padScroller(ov).scrollBy({ top: dy * 140, behavior: REDUCED ? 'auto' : 'smooth' });
}
function pollPad(now) {
  const gp = pads()[0];
  if (!gp) { input.pad = null; PAD.prev = []; return; }
  const btn = i => { const b = gp.buttons[i]; return !!(b && (b.pressed || b.value > 0.5)); };
  const down = i => btn(i) && !PAD.prev[i];
  let ax = gp.axes[0] || 0, ay = gp.axes[1] || 0; const m = Math.hypot(ax, ay);
  if (m < PAD.dead) ax = ay = 0; else { const k = Math.min(1, (m - PAD.dead) / (1 - PAD.dead)) / m; ax *= k; ay *= k; }
  const hx = (btn(15) ? 1 : 0) - (btn(14) ? 1 : 0), hy = (btn(13) ? 1 : 0) - (btn(12) ? 1 : 0);
  const active = ax || ay || hx || hy || gp.buttons.some((b, i) => i < 16 && b && b.pressed);
  if (active && !PAD.on) { setPadMode(true); if (state !== 'play' && !curOverlay().contains(document.activeElement)) padDefault(); }
  if (state === 'play') {
    input.pad = (hx || hy) ? { x: hx / Math.hypot(hx, hy), y: hy / Math.hypot(hx, hy) } : (ax || ay) ? { x: ax, y: ay } : null;
    if (down(9) || down(8)) pause();
    else if (down(3)) cycleSpeed();
    else if (down(0) || down(2) || down(5) || down(7)) useSkill();
  } else {
    input.pad = null;
    const ov = curOverlay();
    if (ov && PAD.on) {
      if (!ov.contains(document.activeElement)) { const l = focusables(ov); if (l.length) padFocus(l[clamp(PAD.idx, 0, l.length - 1)]); }
      const dir = (hx || hy) ? [hx && !hy ? hx : 0, hy] : (Math.abs(ax) > 0.5 || Math.abs(ay) > 0.5) ? (Math.abs(ax) > Math.abs(ay) ? [Math.sign(ax), 0] : [0, Math.sign(ay)]) : null;
      const key = dir ? dir.join(',') : '';
      if (PAD.fresh) { PAD.fresh = false; PAD.dirKey = key; PAD.dirT = now + 380; }
      else if (key !== PAD.dirKey) { PAD.dirKey = key; PAD.dirT = now + 380; if (dir) padNavigate(dir[0], dir[1]); }
      else if (dir && now >= PAD.dirT) { PAD.dirT = now + 110; padNavigate(dir[0], dir[1]); }
      const ry = gp.axes[3] || 0; if (Math.abs(ry) > 0.25) padScroller(ov).scrollBy({ top: ry * 16 });
      if (now >= PAD.lockT) {
        if (down(0)) { const a = document.activeElement; if (a && a.tagName === 'BUTTON' && ov.contains(a)) a.click(); else padDefault(); }
        else if (down(1)) { if (ov.id === 'ovLevel') { if (banMode) padPress('#btnBanish'); } else padPress(PAD_BACK[ov.id]); }
        else if (down(9)) padPress(PAD_START[ov.id]);
        else if (ov.id === 'ovHome' && (down(4) || down(5))) { const t = ['c', 'f', 'a']; homeTab = t[(t.indexOf(homeTab) + (down(5) ? 1 : 2)) % 3]; refreshHome(); padFocus($('#tabH' + homeTab.toUpperCase())); }
        else if (ov.id === 'ovBook' && (down(4) || down(5))) { const t = ['w', 'p', 'e']; bookTab = t[(t.indexOf(bookTab) + (down(5) ? 1 : 2)) % 3]; refreshBook(); padFocus($('#tab' + bookTab.toUpperCase())); }
      }
    }
  }
  PAD.prev = gp.buttons.map(b => !!(b && (b.pressed || b.value > 0.5)));
}
window.addEventListener('gamepadconnected', () => toast('게임패드 연결됨 · 스틱 이동, A 선택, B 뒤로, Start 일시정지'));
window.addEventListener('gamepaddisconnected', () => { input.pad = null; if (PAD.on && state === 'play') pause(); toast('게임패드 연결이 끊겼습니다'); });
window.addEventListener('pointerdown', () => setPadMode(false), true);
window.addEventListener('keydown', () => setPadMode(false), true);

const on = (id, fn) => $(id).addEventListener('click', fn);
$('#btnSkill').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); initAudio(); useSkill(); });
on('#btnInvite',()=>GN.share({breed:save.cat,tag:'골목 초대장',title:'우리 동네를 지켜 줘!',
  note:'길냥이를 모으고 대왕을 물리쳐 봐',detail:'설치 없이 바로 플레이',call:'같이 한 판 할래?'}));
function roomPhoto() {
  // Render at card resolution even on a small phone.
  const photo=document.createElement('canvas'), c=photo.getContext('2d');
  photo.width=GN.room.VW*2; photo.height=GN.room.VH*2; c.scale(2,2);
  GN.room.draw(c,roomCats(),save.home.furn,performance.now()/1000,homeSel,0,homeRoom);
  return photo;
}
on('#btnRoomShare',()=>{
  GN.share({roomPhoto,tag:'우리 아지트',
  title:homeRoom==='in'?'우리 집 거실':'우리 집 마당',note:'함께 사는 길냥이 '+save.home.cats.length+'마리',
  detail:save.home.adopted.length?'새 가족을 만난 친구 '+save.home.adopted.length+'마리':'길냥이들의 포근한 쉼터'});
});
on('#btnAdoptShare',()=>shareCat(adoptCat,adoptFam));
on('#btnScene',shareRun); on('#btnRecord',shareRun);
on('#btnPlay', () => { state = 'menu'; prepCat = save.cat; refreshPrep(); show('#ovPrep'); });
on('#btnAcct', () => {
  if (!acct.token) { $('#loginErr').hidden = true; $('#loginPw').value = ''; show('#ovLogin'); setTimeout(() => $('#loginId').focus(), 50); return; }
  if (performance.now() < logoutArm) { logoutArm = 0; doLogout(); return; }
  logoutArm = performance.now() + 3000; acctLabel(); setTimeout(acctLabel, 3100);
});
on('#btnLoginBack', toTitle);
on('#btnSpeed', e => { e.currentTarget.blur(); cycleSpeed(); });
on('#btnStats', () => { statsOff = !statsOff; try { localStorage.setItem(STATS_OFF_KEY, statsOff ? '1' : '0'); } catch (e) { /* this session only */ } statNote(); recordVisit(); });
document.querySelector('#ovTitle h1').addEventListener('click', () => {
  const now = performance.now(); DEV.taps = DEV.taps.filter(t => now - t < 2500); DEV.taps.push(now);
  if (DEV.taps.length >= 5) { DEV.taps = []; devGate(); }
});
on('#btnDev', devGate); on('#btnDevGateBack', toTitle); on('#btnDevBack', toTitle);
$('#devGateForm').addEventListener('submit', async e => {
  e.preventDefault(); const err = $('#devGateErr');
  let ok = false; try { ok = await sha256($('#devPass').value) === DEV_HASH; } catch (x) { err.textContent = '이 브라우저에서는 확인할 수 없어요 (https 주소에서 열어 주세요).'; err.hidden = false; return; }
  if (!ok) { err.textContent = '암호가 달라요.'; err.hidden = false; return; }
  DEV.on = true; try { localStorage.setItem(DEV_KEY, DEV_HASH); } catch (x) { /* this session only */ } refreshTitle(); openDev();
});
for (const [id, key] of [['#devCat', 'cat'], ['#devSkill', 'skill'], ['#devBoss', 'boss']]) $(id).addEventListener('change', e => { DEV.cfg[key] = e.target.value; devSaveCfg(); });
$('#devPhase').addEventListener('change', e => { DEV.cfg.phase = +e.target.value; devSaveCfg(); });
for (const [id, key] of [['#devGod', 'god'], ['#devMobs', 'mobs'], ['#devShop', 'shop']]) on(id, () => { DEV.cfg[key] = !DEV.cfg[key]; devSaveCfg(); refreshDev(); });
on('#devAll8', () => { for (const id in DEV.cfg.w) if (DEV.cfg.w[id] > 0) DEV.cfg.w[id] = WMAX; devSaveCfg(); refreshDev(); });
on('#devClear', () => { DEV.cfg.w = {}; DEV.cfg.e = {}; DEV.cfg.p = {}; devSaveCfg(); refreshDev(); });
on('#btnDevGo', () => { if (!devCount('w')) { toast('무기를 하나 이상 골라 주세요.'); return; } startDev(); });
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); const go = $('#btnLoginGo'), err = $('#loginErr'); if (go.disabled) return;
  const id = $('#loginId').value.trim(), pw = $('#loginPw').value;
  if (!/^[0-9A-Za-z가-힣_]{2,16}$/.test(id)) { err.textContent = '아이디는 한글·영문·숫자·_ 로 2~16자예요.'; err.hidden = false; return; }
  if (pw.length < 4) { err.textContent = '비밀번호는 4자 이상이에요.'; err.hidden = false; return; }
  go.disabled = true; go.textContent = '확인 중…'; err.hidden = true;
  try { const j = await doLogin(id, pw); $('#loginPw').value = ''; toTitle(); toast(j.created ? `새 계정 '${j.id}'을 만들었어요. 지금 기록이 저장돼요.` : `'${j.id}' 계정의 기록을 불러왔어요.`); }
  catch (x) { err.textContent = x.message; err.hidden = false; }
  finally { go.disabled = false; go.textContent = '들어가기'; }
});
on('#btnPrepBack', toTitle); on('#btnStart', startRun);
function limitLabel() { $('#btnLimit').textContent = '자동 한계 돌파 '+(save.autoLimit ? '켜짐':'꺼짐'); }
on('#btnLimit', () => { save.autoLimit = !save.autoLimit; limitLabel(); writeSave(); });
for (const b of document.querySelectorAll('[data-walk]')) b.addEventListener('click',()=>{
  walkMode=b.dataset.walk; refreshPrep();
});
on('#btnEndless', () => { save.endless = !save.endless; writeSave(); refreshPrep(); });
on('#btnShop', () => { state = 'menu'; refreshShop(); show('#ovShop'); }); on('#btnShopBack', toTitle); on('#btnRefund', refundShop);
on('#btnBook', () => { state = 'menu'; refreshBook(); show('#ovBook'); }); on('#btnBookBack', toTitle);
on('#btnHideout', () => { homeTab=(save.home.mail||[]).some(l=>!l.read)?'a':'c'; homeSel = null; openHome(); }); on('#btnHomeBack', toTitle);
for (const k of ['c', 'f', 'a']) on('#tabH' + k.toUpperCase(), () => { homeTab = k; refreshHome(); });
on('#btnAdoptOk', confirmAdopt); on('#roomIn', () => { homeRoom = 'in'; refreshHome(); }); on('#roomOut', () => { homeRoom = 'out'; refreshHome(); }); on('#btnAdoptNo', () => { adoptCat = null; openHome(); });
$('#roomCv').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(), uid = GN.room.hit(roomCats(), save.home.furn, (e.clientX - r.left) / r.width * GN.room.VW, (e.clientY - r.top) / r.height * GN.room.VH, homeRoom);
  if (uid == null) return; homeSel = uid; homeTab = 'c'; GN.room.pop(uid); refreshHome(); const row = document.querySelector(`#homeList [data-uid="${uid}"]`); if (row) row.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' }); });
for (const k of ['w', 'p', 'e']) on('#tab' + k.toUpperCase(), () => { bookTab = k; refreshBook(); });
on('#btnAch', () => { state = 'menu'; refreshAch(); show('#ovAch'); }); on('#btnAchBack', toTitle);
on('#btnUnlockAll', () => { save.unlockAll = !save.unlockAll; writeSave(); refreshAch(); });
on('#btnMute', toggleMute); on('#btnMute2', toggleMute);
on('#btnPause', pause); on('#btnResume', resume);
on('#btnQuit', () => { G.won = false; G.quit = true; finish(); });
on('#btnReroll', () => { if (G.rerolls <= 0 || state !== 'levelup') return; logPick('reroll'); G.rerolls--; curChoices = rollChoices(); banMode = false; openLevelUp(true); });
on('#btnSkip', () => { if (G.skips <= 0 || state !== 'levelup') return; logPick('skip'); G.skips--; banMode = false; nextLevelOrResume(); });
on('#btnBanish', () => { if (state !== 'levelup') return; if (!banMode && G.banishes <= 0) return; banMode = !banMode; openLevelUp(true); });
on('#btnBox', () => {
  if (state!=='box') return;
  G.street.stats.branches=G.p.weapons.filter(w=>w.alt).map(w=>w.id);
  recalc(); renderSlots();
  if (G.pendingLv > 0) openLevelUp(); else resume(); });
on('#btnAgain', startRun); on('#btnHome', toTitle);

/* ───────── loop ───────── */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000)); last = now;
  pollPad(now);
  if (state === 'play' && G) { for (let k = 0; k < (save.speed || 1) && state === 'play' && G; k++) { if (G.hitstop > 0) G.hitstop -= dt; else update(dt); } if (G && state !== 'over') updateHud(); }
  render(now);
  drawHomeCanvases(now);
  requestAnimationFrame(frame);
}
async function start() {

  loadSave(); resize(); toTitle(); initAcct();
  if (['#quick','#daily'].includes(location.hash)) {
    walkMode=location.hash.slice(1); $('#btnPlay').click();
  }
  if (location.hash === '#dev') devGate();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { for (const k in icoCache) delete icoCache[k]; }).catch(() => {});
  requestAnimationFrame(frame);
}
// test hook: lets an automated check step the simulation without waiting in real time
window.__gilnyang = { state: () => state, run: () => G, save, step: dt => { if (state === 'play' && G) update(dt); }, pick: pickChoice, choices: () => curChoices, move: (x, y) => { input.auto = (x || y) ? { x, y } : null; }, start: startRun, spawnRescue: o => spawnRescue(o), scare: () => scareOne(), skill: () => useSkill(), openHome: () => openHome(), settle: () => settleHome(), recalc: () => recalc(), write: () => writeSave(), spawn: (t, o) => spawn(t, o) };
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start); else start();
})();
