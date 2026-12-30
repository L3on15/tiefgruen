// Mondhof: Darstellung, Hof, Eingabe, Ton und Fenster
import * as R from './rules.js';
import { startHunt, WAVES, AW, AH } from './hunt.js';
import { WICON, TURRETS, SHOOTERS } from './arsenal.js';
import { initHuntUi } from './hunt-ui.js';
import * as M from './pets.js';
import * as W from './world.js';
import { initScenes } from './scenes.js';
import { openBattle } from './battle.js';
import * as X from './more.js';
import { initMore } from './more-ui.js';
import * as T from './town.js';
import * as Ar from './areas.js';
import * as WL from './wildlands.js';
import * as DP from './depth.js';
import { initDepth } from './depth-ui.js';
import * as BO from './bounty.js';
import { explain } from './help.js';
import * as XT from './extras.js';
import { initExtras } from './extras-ui.js';
import { initAdventure } from './adventure.js';
import { initBlood } from './blood.js';
import { cells, drawPath, walkAround } from './paths.js';
import { initTown } from './town-ui.js';
import { encode, decode } from './backup.js';
import { drawFurn, FLOORS, WALLS } from './furniture.js';

const $ = id => document.getElementById(id), KEY = 'mondhof';
let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch { /* kaputter Stand */ }
const isNew = S?.v !== 1; if (isNew) S = R.fresh();
M.migrate(S); W.migrate(S); X.migrate(S); T.migrate(S);
S.crystals ||= 0;
let scene; // Welten und Haus
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

// ---------- Bilder ----------
const NAMES = ['Floor', 'Nature', 'Field', 'House', 'hero', ...new Set([...R.REGIONS.flatMap(r => r.foes), ...Object.values(M.SPECIES).flatMap(s => s.sprites)].map(f => 'm_' + f)), ...R.REGIONS.map(r => 'b_' + r.boss), 'Water', 'Ruins', 'h_Ross', 'h_Rappe', 't_helm', 't_boot', 't_gem_rot', 't_gem_gruen', 't_gem_gelb', 't_gem_blau', 't_hammer', 't_pickaxe', 't_axe', 't_sword', 't_heart', 't_scroll', 'n_OldMan', 'n_OldWoman', 'n_Villager', 'n_Hunter', 'p_Kunai', ...'bogen speer axt hammer katana stab gabel keule peitsche'.split(' ').map(k => 'wp_' + k), 'p_arrow', 'p_plant', 'p_rock', 'p_shuriken', 'p_Fireball', 'p_EnergyBall', 'p_IceSpike', 'pickaxe', 'fx_slash', 'fx_thunder', 'fx_flam', 'fx_ice', 'fx_smoke', 'coin', 'chest', 'i_Onigiri', 'i_TeaLeaf', 'i_Noodle', 'i_Honey', 'i_Sushi', 'i_Seed1'];
const img = {}, white = {};
const load = () => Promise.all(NAMES.map(n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(img[n] = i); i.onerror = () => no(n); i.src = `a/${n}.png`; })));
const flashImg = n => white[n] ||= (() => { const c = document.createElement('canvas'), i = img[n]; c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return c; })();
const thumbs = {};
// Ausschnitt eines Bildes als <img> für die Menüs
function pic(name, x = 0, y = 0, w, h, size = 32) {
  const i = img[name], k = w ? bogen(name) : 1; x *= k; y *= k; w = w ? w * k : i.width; h = h ? h * k : i.height; const key = [name, x, y, w, h].join();
  if (!thumbs[key]) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, x, y, w, h, 0, 0, w, h); thumbs[key] = c.toDataURL(); }
  return `<img src="${thumbs[key]}" style="width:${size}px;height:${size}px" alt="">`;
}
const cropPic = (k, size = 22) => pic('Nature', R.CROPS[k].tile[0] * 16, R.CROPS[k].tile[1] * 16, 16, 16, size);
const coin = () => pic('coin', 0, 0, 7, 7, 14);
const wpic = (k, size = 34) => pic(...WICON[k], size);

// ---------- Ton ----------
let ac, music, musicName = '', muted = localStorage.getItem(KEY + '-mute') === '1';
const buf = {}, last = {};
function sound(name, vol = .5) {
  if (muted || !ac) return; const now = performance.now(); if (now - (last[name] || 0) < 55) return; last[name] = now;
  const play = b => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g).connect(ac.destination); s.start(); };
  if (buf[name]) return buf[name] !== 1 && play(buf[name]);
  buf[name] = 1; fetch(`s/${name}.mp3`).then(r => r.arrayBuffer()).then(a => ac.decodeAudioData(a)).then(b => { buf[name] = b; play(b); }).catch(() => { delete buf[name]; });
}
function tune(name) {
  musicName = name; if (!ac) return;
  if (!music) { music = new Audio(); music.loop = true; music.volume = .35; }
  if (muted) return music.pause();
  if (!music.src.endsWith(`/s/${name}.mp3`)) music.src = `s/${name}.mp3`;
  music.play().catch(() => {});
}
// iPhone erlaubt Ton erst nach der ersten Berührung
addEventListener('pointerdown', () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); tune(musicName); } else { if (ac.state !== 'running') ac.resume(); if (music?.paused && !muted) music.play().catch(() => {}); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { music?.pause(); if (H && !H.over && !H.offer && !H.shop) pause(); } else if (!muted) music?.play().catch(() => {}); });

// ---------- Leinwand ----------
const cv = $('cv'), g = cv.getContext('2d');
let K = 4, VW = 200, VH = 400;
function resize() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 3);
  cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px';
  K = Math.max(2, Math.floor(Math.min(cv.width / 184, cv.height / 300))); VW = cv.width / K; VH = cv.height / K;
}
addEventListener('resize', resize); resize();
const tile = (sheet, tx, ty, x, y, w = 1, h = 1) => g.drawImage(img[sheet], tx * 16, ty * 16, w * 16, h * 16, Math.round(x), Math.round(y), w * 16, h * 16);
// Legenden haben größere Bögen als 64×64: Ausschnitt umrechnen und größer zeichnen
const bogen = name => name.startsWith('m_') && img[name].width > 64 ? img[name].width / 64 : 1;
const sprite = (name, sx, sy, sw, sh, x, y, scale = 1) => { const k = bogen(name), s = scale * (k > 1 ? 2 : 1); g.drawImage(img[name], sx * k, sy * k, sw * k, sh * k, Math.round(x - sw * s / 2), Math.round(y - sh * s / 2), sw * s, sh * s); };
const shadow = (x, y, r) => { g.fillStyle = '#0003'; g.beginPath(); g.ellipse(x, y, r, r * .45, 0, 0, 7); g.fill(); };
const text = (s, x, y, c = '#fff', size = 7) => { g.font = `700 ${size}px N, system-ui`; g.textAlign = 'center'; g.lineWidth = 2; g.strokeStyle = '#1a1018'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };

// ---------- Der Hof ----------
const FW = 12 * 16, FH = 46 * 16;
// Zwei Felder, links und rechts der Straße
const PLOT = i => ({ x: [38, 64, 128, 154][i % 4], y: 180 + (i / 4 | 0) * 24 });
// Die Straße in der Mitte (Spalte 5 und 6), Abzweige zu jeder Tür – kein Gebäude steht darauf
const ROADS = cells([[5, 5, 2, 41], [2, 5, 3, 1], [7, 5, 3, 1], [1, 9, 4, 1], [7, 9, 4, 1], [2, 20, 3, 1], [7, 20, 3, 1], [2, 25, 3, 1], [7, 25, 3, 1], [2, 30, 3, 1], [2, 34, 3, 1], [7, 34, 3, 1], [2, 38, 3, 1], [7, 38, 3, 1], [2, 42, 3, 1]]);
const PLACES = [
  { id: 'bett', name: 'Dein Haus', x: 12, y: 32, w: 64, h: 48, sheet: ['House', 0, 0, 4, 3], at: [44, 88] },
  { id: 'kueche', name: 'Küche', x: 16, y: 96, w: 48, h: 48, sheet: ['House', 16, 0, 3, 3], at: [40, 154] },
  { id: 'schmiede', name: 'Schmiede', x: 128, y: 96, w: 48, h: 48, sheet: ['House', 19, 0, 3, 3], at: [152, 154] },
  { id: 'tor', name: 'Tor zur Wildnis', x: 120, y: 32, w: 48, h: 48, sheet: ['House', 29, 20, 3, 3], at: [144, 88] },
  { id: 'stall', name: 'Mondlingstall', x: 16, y: 272, w: 48, h: 48, sheet: ['House', 23, 0, 3, 3], at: [40, 328] },
  { id: 'arena', name: 'Arena', x: 118, y: 352, w: 64, h: 48, sheet: ['House', 12, 0, 4, 3], at: [150, 408] },
  { id: 'brett', name: 'Aufträge', x: 14, y: 352, w: 48, h: 48, sheet: ['House', 26, 0, 3, 3], at: [38, 408] },
  { id: 'hoehle', name: 'Höhle', x: 12, y: 432, w: 64, h: 48, at: [42, 488] },
  { id: 'laden', name: 'Samenhändler', x: 144, y: 288, w: 16, h: 24, at: [130, 328] },
];
const hero = { x: 96, y: 132, face: 0, t: 0, to: null, then: null };
const particles = [];
const burst = (x, y, color, n = 8) => { for (let i = 0; i < n; i++) particles.push({ x, y, vx: (Math.random() - .5) * 50, vy: -Math.random() * 50 - 10, t: 0, c: color }); };
const floats = [];
const float = (s, x, y, c) => floats.push({ s, x, y, c, t: 0 });
const DECOR = (() => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, out = [];
  for (let x = -96; x < FW + 96; x += 26) { out.push([(r() * 2 | 0) * 2, 0, x + r() * 8, -22 + r() * 8]); out.push([(r() * 2 | 0) * 2, 0, x + r() * 8, FH - 22 + r() * 8]); }
  for (let i = out.length - 1; i >= 0; i--) if (out[i][3] > FH - 40 && out[i][2] > 56 && out[i][2] < 108) out.splice(i, 1);
  for (let y = 0; y < FH - 20; y += 24) { out.push([(r() * 2 | 0) * 2, 0, -26 + r() * 6, y]); out.push([(r() * 2 | 0) * 2, 0, FW - 6 + r() * 6, y]); if (r() < .7) { out.push([0, 0, -54, y + 10]); out.push([2, 0, FW + 24, y + 6]); } }
  return out.sort((a, b) => a[3] - b[3]); })();
const TUFTS = (() => { let s = 99; const r = () => (s = s * 16807 % 2147483647) / 2147483647, kinds = [[0, 11], [1, 11], [6, 11]];
  const boxes = [...PLACES.map(p => [p.x - 8, p.y - 16, p.x + p.w + 8, p.y + p.h + 16]), [118, 418, 184, 490], [62, 0, 114, FH], [14, 160, 182, 268], [0, 470, FW, 700]];
  const busy = (x, y) => boxes.some(([x0, y0, x1, y1]) => x + 16 > x0 && x < x1 && y + 16 > y0 && y < y1) || [...ROADS].some(k => { const [c, l] = k.split(',').map(Number); return x + 16 > c * 16 && x < c * 16 + 16 && y + 16 > l * 16 && y < l * 16 + 16; });
  return Array.from({ length: 600 }, () => [kinds[r() * kinds.length | 0], 8 + r() * (FW - 32), 20 + r() * (FH - 50)]).filter(([, x, y]) => !busy(x, y)).filter(([, x, y], i, a) => !a.slice(0, i).some(([, ox, oy]) => Math.hypot(ox - x, oy - y) < 18)).slice(0, 22); })();

function farmCam(FW_ = FW, FH_ = FH) {
  const top = 74 / K * Math.min(devicePixelRatio || 1, 3), bottom = 96 / K * Math.min(devicePixelRatio || 1, 3);
  const cx = VW >= FW_ ? (FW_ - VW) / 2 : Math.max(0, Math.min(FW_ - VW, hero.x - VW / 2));
  const cy = VH - top - bottom >= FH_ ? (FH_ - VH) / 2 : Math.max(-top, Math.min(FH_ + bottom - VH, hero.y - VH / 2));
  return [Math.round(cx * K) / K, Math.round(cy * K) / K];
}
const ground = (cx, cy, floor, alt) => {
  for (let ty = Math.floor(cy / 16); ty <= (cy + VH) / 16; ty++) for (let tx = Math.floor(cx / 16); tx <= (cx + VW) / 16; tx++) {
    const n = ((tx * 7349 + ty * 9151) % 97 + 97) % 97, t = n < 12 ? alt[n % alt.length] : floor;
    g.drawImage(img.Floor, t[0] * 16, t[1] * 16, 16, 16, tx * 16, ty * 16, 16.5, 16.5);
  }
};
const drawHero = (x, y, face, moving, t) => { shadow(x, y + 6, 6); sprite('hero', face * 16, moving ? (t * 8 | 0) % 4 * 16 : 0, 16, 16, x, y); };

function sky(now) {
  const w = X.weather(S); if (w === 'sonne') return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = w === 'nacht' ? '#10184466' : '#30486033'; g.fillRect(0, 0, cv.width, cv.height);
  if (w === 'regen') { g.fillStyle = '#cfe8ff88'; for (let i = 0; i < 90; i++) { const x = (i * 197 + now * 60) % cv.width, y = (i * 331 + now * 1400) % cv.height; g.fillRect(x, y, 3, 26); } }
  else for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(255,246,160,${.35 + Math.sin(now * 2 + i) * .35})`; g.fillRect((i * 263 + Math.sin(now + i) * 30) % cv.width, (i * 409 + Math.cos(now * .7 + i) * 30) % cv.height, 6, 6); }
  g.restore();
}
function drawFarm(dt, now) {
  const [cx, cy] = farmCam();
  g.setTransform(K, 0, 0, K, -cx * K, -cy * K); g.imageSmoothingEnabled = false;
  ground(cx, cy, [0, 12], [[1, 12], [2, 12], [3, 12]]);
  drawPath(g, img.Floor, ROADS, [0, 7]);
  for (const [t, x, y] of TUFTS) tile('Nature', t[0], t[1], x, y);
  // Teich rechts neben der Höhle
  g.drawImage(img.Water, 0, 6 * 16, 48, 48, 128, 432, 48, 48);
  // Feld: Zaunpfosten und Beete
  for (let i = 0; i < R.PLOTS; i++) {
    const p = PLOT(i), open = i < S.open, v = S.plots[i];
    g.fillStyle = open ? '#6b4030' : '#00000018'; g.fillRect(p.x - 11, p.y - 9, 22, 20);
    if (!open) { if (i === S.open) { text('+', p.x, p.y + 4, '#fff', 12); text(String(R.plotCost(S)) + ' G', p.x, p.y + 12, '#ffd86a', 6); } continue; }
    g.fillStyle = v?.wet ? '#7a4a34' : '#b4704a'; g.fillRect(p.x - 10, p.y - 8, 20, 18);
    g.fillStyle = '#00000030'; for (let k = 0; k < 3; k++) g.fillRect(p.x - 9, p.y - 5 + k * 6, 18, 1);
    if (!v) continue;
    const C = R.CROPS[v.k], ripe = v.g >= C.days;
    if (ripe) { const bob = Math.sin(now * 4 + i) * .8; tile('Nature', C.tile[0], C.tile[1], p.x - 8, p.y - 10 + bob); if ((now * 2 + i | 0) % 3 === 0) text('✦', p.x + 8, p.y - 7, '#fff6a0', 7); }
    else if (v.g === 0) { g.fillStyle = '#7bc043'; g.fillRect(p.x - 1, p.y - 2, 2, 4); g.fillRect(p.x - 3, p.y - 3, 2, 2); g.fillRect(p.x + 1, p.y - 4, 2, 2); }
    else tile('Nature', 4, 10, p.x - 8, p.y - 9);
    if (!ripe && !v.wet) { g.fillStyle = '#6ad0ff'; g.fillRect(p.x + 6, p.y - 12, 3, 4); g.fillRect(p.x + 7, p.y - 14, 1, 2); }
  }
  // Alles, was Höhe hat, von hinten nach vorne
  const things = [];
  for (const [tx, ty, x, y] of DECOR) things.push([y + 30, () => tile('Nature', tx, ty, x, y, 2, 2)]);
  for (const h of homes()) things.push([h.y + 44, () => {
    const [tx, ty, tw, th] = h.house;
    if (h.built) return g.drawImage(img.House, tx * 16, ty * 16, tw * 16, th * 16, h.x, h.y, tw * 14, th * 14);
    const cx = Math.round(h.x + h.w / 2);
    drawPath(g, img.Floor, cells([[Math.round(cx / 16) - 2, Math.round(h.y / 16) + 1, 3, 2]]), [0, 7]);
    g.drawImage(img.House, 31 * 16, 18 * 16, 32, 16, cx - 24, h.y + 12, 32, 16);
    g.drawImage(img.House, 31 * 16, 19 * 16, 32, 16, cx - 14, h.y + 26, 32, 16);
    text('+', cx + 14, h.y + 26, '#fff', 14);
  }]);
  for (const p of PLACES) things.push([p.y + p.h, () => { if (p.id === 'hoehle') {
    g.drawImage(img.Nature, 17 * 16, 14 * 16, 64, 48, p.x, p.y, 64, 48);
    g.fillStyle = '#141b1b'; for (const [w, y] of [[10, 24], [16, 27], [20, 31], [22, 36]]) g.fillRect(p.x + 30 - w / 2, p.y + y, w, 46 - y);
  } else if (false) { g.fillStyle = '#3a2218'; g.fillRect(p.x + 3, p.y + 4, 3, 22); g.fillRect(p.x + 22, p.y + 4, 3, 22); g.fillRect(p.x, p.y, 28, 18); g.fillStyle = '#b07848'; g.fillRect(p.x + 1, p.y + 1, 26, 16); g.fillStyle = '#fff3d6'; for (let i = 0; i < 3; i++) g.fillRect(p.x + 3 + i * 8, p.y + 3 + (i % 2) * 2, 6, 9); g.fillStyle = '#c0392b'; for (let i = 0; i < 3; i++) g.fillRect(p.x + 5 + i * 8, p.y + 3 + (i % 2) * 2, 2, 2); } else if (p.sheet) tile(...p.sheet.slice(0, 3), p.x, p.y, ...p.sheet.slice(3)); else { tile('House', 16, 16, p.x - 16, p.y + 10, 3, 2); sprite('m_Mushroom', 0, (now * 3 | 0) % 4 * 16, 16, 16, p.x + 8, p.y + 8, 1.3); } }]);
  S.team.forEach((id, i) => {
    const a = now * .25 + i * 2.1, x = 96 + Math.cos(a) * (46 + i * 14) * (i % 2 ? -1 : 1), y = 130 + Math.sin(a * 1.4) * 22 + i * 6;
    things.push([y + 8, () => { shadow(x, y + 6, 6); sprite('m_' + M.petSprite(id, S.pets[id].lvl), (Math.sin(a) > 0 ? 2 : 3) * 16, (now * 4 + i | 0) % 4 * 16, 16, 16, x, y); }]);
  });
  things.push([404, () => { shadow(68, 402, 6); sprite('n_Villager', 0, 0, 16, 16, 68, 396); if ((now * 2 | 0) % 3) text('!', 68, 385, '#ffe27a', 10); }]);
  ui.farmThings(things, now);
  scene?.drawBuddy(things, Math.min(.1, now - (drawFarm.at || now)), now); drawFarm.at = now;
  things.push([hero.y + 8, () => drawHero(hero.x, hero.y, hero.face, !!hero.to, hero.t)]);
  things.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
  // Tor leuchtet
  for (const [w, c] of [[[8, 14, 18, 18, 18, 18, 16], '#4a2a9a'], [[0, 8, 12, 14, 14, 12, 10], '#8a5cff'], [[0, 0, 4, 8, 8, 6, 4], '#c8a8ff']]) { g.fillStyle = c; w.forEach((n, i) => g.fillRect(144 - n / 2, 52 + i * 4, n, 4)); }
  g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const a = now * 2 + i * 1.6; g.fillRect(Math.round(144 + Math.cos(a) * 6), Math.round(66 + Math.sin(a) * 10), 1, 1); }
  text(T.townLocked(S, T.ORDER[0]) ? '⛔ Silberhafen' : '↓ Silberhafen', 96, FH - 22, '#ffe27a', 8);
  for (const h of homes()) text(h.name, h.x + h.w / 2, h.y - 1, '#fff', 7);
  for (const p of PLACES) text(p.name, p.x + p.w / 2 + (p.id === 'laden' ? -2 : 0), p.y + (p.id === 'laden' ? -6 : -1), '#fff', 7);
  sky(now);
  const night = particles;
  for (const p of night) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt; g.fillStyle = p.c; g.fillRect(p.x, p.y, 2, 2); }
  for (const f of floats) { f.t += dt; text(f.s, f.x, f.y - f.t * 18, f.c, 8); }
  particles.splice(0, particles.length, ...particles.filter(p => p.t < .6)); floats.splice(0, floats.length, ...floats.filter(f => f.t < 1));
}
function stepFarm(dt) {
  if (!hero.to) return;
  const dx = hero.to[0] - hero.x, dy = hero.to[1] - hero.y, d = Math.hypot(dx, dy), v = 90 * dt;
  hero.t += dt;
  if (d <= v) { [hero.x, hero.y] = hero.to; hero.to = null; const f = hero.then; hero.then = null; f?.(); return; }
  hero.x += dx / d * v; hero.y += dy / d * v; hero.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
}
const walk = (x, y, then) => { hero.to = [x, y]; hero.then = then; };

function tendPlot(i) {
  const p = PLOT(i), r = R.tend(S, i);
  if (!r) return toast('Keine Saat mehr. Beim Samenhändler oder auf der Jagd gibt es neue.');
  if (r.what === 'plant') { sound('plant'); burst(p.x, p.y, '#c88a5a'); }
  if (r.what === 'water') { sound('water'); burst(p.x, p.y, '#6ad0ff', 12); }
  if (r.what === 'harvest') { const more_ = T.extra(S, 'gaertner') + (DP.season(S).id === 'fruehling' ? 1 : 0); r.n += more_; S.crops[r.k] += more_; const g_ = T.tip(S, 'gaertner', R.CROPS[r.k].price); if (g_) float(`+${g_} Gold`, p.x, p.y - 20, '#ffd23a'); sound('chest'); burst(p.x, p.y, '#ffe27a', 16); float(`+${r.n} ${R.CROPS[r.k].name}`, p.x, p.y - 10, '#ffe27a'); }
  if (r.what === 'wait') float('wächst nach der nächsten Jagd', p.x, p.y - 10, '#bfe8ff');
  save(); hud();
}
// Der Dorfplatz: fünf Bauplätze links und rechts vom Pfad
const HOMES = { heiler: [18, 500], haendler: [128, 500], gaertnerin: [14, 564], schmied: [122, 564], forscher: [18, 628] };
const homes = () => Object.entries(HOMES).map(([k, [x, y]]) => { const f = X.FOLK[k], built = !!S.village[k], w = f.house[2] * 14; return { id: built ? 'folk' : 'lot', k, built, name: built ? f.name.split(' ')[1] : 'Bauplatz', x, y, w, h: 42, house: f.house, at: [x + w / 2, y + 50] }; });
// Der Pfad hinaus: nach Silberhafen wandern
function hike() {
  const why = T.townLocked(S, T.ORDER[0]);
  if (why) return toast(`Der Weg nach Silberhafen ist noch versperrt. ${why}`);
  town.enter(T.ORDER[0], 'north');
}
// Gebäude und Teich sind fest
const solids = () => [...PLACES, ...homes().filter(h => h.built)].map(p => [p.x + 1, p.y - 8, p.x + p.w - 1, p.y + p.h]).concat([[130, 434, 174, 478]]);
const go = (x, y, then) => walkAround(walk, hero, solids(), x, y, then);
function farmTap(x, y) {
  if (ui.decoTap(x, y)) return;
  if (y > FH - 34 && Math.abs(x - 96) < 34) return go(96, FH - 6, hike);
  for (let i = 0; i <= Math.min(S.open, R.PLOTS - 1); i++) {
    const p = PLOT(i);
    if (Math.abs(x - p.x) <= 13 && Math.abs(y - p.y) <= 12) {
      if (i === S.open) return go(p.x, p.y + 4, () => { if (R.buyPlot(S)) { sound('chest'); burst(p.x, p.y, '#ffe27a', 16); save(); hud(); } else toast(`Ein neues Beet kostet ${R.plotCost(S)} Gold.`); });
      return go(p.x, p.y - 2, () => tendPlot(i));
    }
  }
  const place = [...PLACES, ...homes()].find(p => x >= p.x - 6 && x <= p.x + p.w + 6 && y >= p.y - 10 && y <= p.y + p.h + 8);
  if (place) return go(...place.at, () => { sound('click'); place.id === 'folk' ? more.person(place.k) : place.id === 'lot' ? more.lot(place.k) : SHEETS[place.id](); });
  go(Math.max(8, Math.min(FW - 8, x)), Math.max(48, Math.min(FH - 20, y)));
}
function viewRoom(w, h) {
  const d = cv.width / innerWidth, top = ($('top').getBoundingClientRect().bottom + 8) * d, bottom = ($('modebar').getBoundingClientRect().top - 8) * d;
  const z = Math.max(1, Math.floor(Math.min((cv.width - 8 * d) / w, (bottom - top) / h)));
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1a1018'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(z, 0, 0, z, Math.round((cv.width - w * z) / 2), Math.round(top + Math.max(0, bottom - top - h * z) / 2)); g.imageSmoothingEnabled = false;
}
// Kamera für Welten und Haus: folgt dir, kleine Räume stehen mittig
function viewBox(w, h) {
  const d = Math.min(devicePixelRatio || 1, 3), top = 60 / K * d, bottom = 90 / K * d;
  const cx = VW >= w ? (w - VW) / 2 : Math.max(0, Math.min(w - VW, hero.x - VW / 2));
  const cy = VH - top - bottom >= h ? (h - VH) / 2 : Math.max(-top, Math.min(h + bottom - VH, hero.y - VH / 2));
  const c = [Math.round(cx * K) / K, Math.round(cy * K) / K];
  g.setTransform(K, 0, 0, K, -c[0] * K, -c[1] * K); g.imageSmoothingEnabled = false; return c;
}

// ---------- Die Jagd ----------
let H = null, props = [], paused = false;
const drag = { on: false, ox: 0, oy: 0, x: 0, y: 0 };
const fxApi = {
  sound, boss: name => banner(`${name} erwacht!`),
  wild: f => { banner(`Wildes ${M.SPECIES[f.id].names[0]}${f.shiny ? ' ✨' : ''}!`); sound('boss', .3); },
  caught: f => { banner(`${M.SPECIES[f.id].names[0]} gefangen!`); hud(); },
  escaped: f => toast(`${M.SPECIES[f.id].names[0]} hat sich befreit!`),
  wave: (n, news) => banner(news || `Welle ${n}`),
  loot: (k, n) => toast(`Truhe: ${n}× ${R.CROPS[k].name}-Saat`),
  flash: () => { $('flash').classList.remove('run'); void $('flash').offsetWidth; $('flash').classList.add('run'); },
};
function hunt(region) {
  close(); H = startHunt(S, region, fxApi); save(); paused = false; drag.on = false;
  document.body.classList.add('hunting'); tune(R.REGIONS[region].music); hud();
  banner(`${R.REGIONS[region].name}${H.rank ? ' ★' + H.rank : ''}`);
  if (S.stats.hunts === 0) toast('Zieh mit dem Finger, um zu laufen. Deine Waffe feuert von selbst.');
}
// Bäume und Büsche wiederholen sich in Feldern von 96 × 96
function scenery(cx, cy) {
  const Rg = R.REGIONS[H.region], out = [];
  for (let gy = Math.floor((cy - 40) / 96); gy <= (cy + VH) / 96; gy++) for (let gx = Math.floor((cx - 40) / 96); gx <= (cx + VW) / 96; gx++) {
    let s = ((gx * 73856093 ^ gy * 19349663 ^ (H.region + 1) * 83492791) >>> 0) % 2147483646 + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    r(); r();
    for (let i = 0; i < 4; i++) { const t = Rg.deco[r() * Rg.deco.length | 0]; out.push({ deco: true, t, x: gx * 96 + r() * 80, y: gy * 96 + r() * 80 }); }
    if (r() < .55) { const t = Rg.props[r() * Rg.props.length | 0]; out.push({ t, x: gx * 96 + r() * 60, y: gy * 96 + r() * 60 }); }
  }
  return out;
}
function drawHunt(dt, now) {
  const sh = H.shake ? (Math.random() - .5) * 5 * H.shake : 0;
  const follow = (p, view, size, lo, hi) => size + lo + hi <= view ? (size - view) / 2 + (hi - lo) / 2 : Math.max(-lo, Math.min(size + hi - view, p - view / 2));
  const cx = follow(H.x, VW, AW, 20, 20) + sh, cy = follow(H.y, VH, AH, 56, 24) + sh, Rg = R.REGIONS[H.region];
  g.setTransform(K, 0, 0, K, -Math.round(cx * K), -Math.round(cy * K)); g.imageSmoothingEnabled = false;
  ground(cx, cy, Rg.floor, Rg.alt);
  const sc = scenery(cx, cy);
  for (const o of sc) if (o.deco) tile('Nature', o.t[0], o.t[1], o.x, o.y);
  // Rand der Arena
  g.fillStyle = '#10061c99'; g.fillRect(cx - 4, cy - 4, VW + 8, -cy + 4); g.fillRect(cx - 4, AH, VW + 8, cy + VH + 4 - AH); g.fillRect(cx - 4, 0, -cx + 4, AH); g.fillRect(AW, 0, cx + VW + 4 - AW, AH);
  g.strokeStyle = '#3a2218'; g.lineWidth = 4; g.strokeRect(-2, -2, AW + 4, AH + 4); g.strokeStyle = '#e8c27a'; g.lineWidth = 1; g.strokeRect(-2, -2, AW + 4, AH + 4);
  for (const m of H.marks) { g.strokeStyle = (m.t * 10 | 0) % 2 ? '#ff4060' : '#ffd0d8'; g.lineWidth = m.elite ? 3 : 2; const s = m.elite ? 8 : 4; g.beginPath(); g.moveTo(m.x - s, m.y - s); g.lineTo(m.x + s, m.y + s); g.moveTo(m.x + s, m.y - s); g.lineTo(m.x - s, m.y + s); g.stroke(); }
  for (const k of H.strikes) { g.fillStyle = '#ff204033'; g.strokeStyle = '#ff2040'; g.lineWidth = 1.5; g.beginPath(); g.arc(k.x, k.y, k.r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ff204077'; g.beginPath(); g.arc(k.x, k.y, k.r * Math.max(0, 1 - k.t), 0, 7); g.fill(); }
  for (const f of H.foes) if (f.ai || f.boss) { const c = f.boss ? '#ff305066' : f.wind > 0 || f.fuse > 0 ? ((now * 12 | 0) % 2 ? '#ffffffaa' : '#ff3050aa') : { charge: '#ff9a2066', shoot: '#40a0ff66', bomb: '#ff305066' }[f.ai]; g.fillStyle = c; g.beginPath(); g.ellipse(f.x, f.y + f.r * .8, f.r + 2, f.r * .6, 0, 0, 7); g.fill(); }
  for (const d of H.drops) {
    if (d.k === 'xp') { const big = d.v > 1, b = big ? 3 : 2; g.fillStyle = '#10304a'; g.fillRect(d.x - b - 1, d.y - b - 1, b * 2 + 2, b * 2 + 2); g.fillStyle = d.v > 6 ? '#ff7ad8' : big ? '#8aff8a' : '#5ad8ff'; g.fillRect(d.x - b, d.y - b, b * 2, b * 2); g.fillStyle = '#fff'; g.fillRect(d.x - b, d.y - b, 1, 1); }
    else if (d.k === 'gold') sprite('coin', 0, 0, 7, 7, d.x, d.y + Math.sin(now * 6 + d.x) * 1);
    else if (d.k === 'heal') sprite('i_Onigiri', 0, 0, 16, 16, d.x, d.y, .8);
    else { shadow(d.x, d.y + 7, 8); sprite('chest', 0, 0, 16, 16, d.x, d.y + Math.sin(now * 5) * 1.5); }
  }
  const list = [];
  for (const o of sc) if (!o.deco && (o.x < -28 || o.x > AW - 4 || o.y < -30 || o.y > AH - 4)) list.push([o.y + 30, () => { g.globalAlpha = Math.abs(o.x + 16 - H.x) < 18 && H.y > o.y - 4 && H.y < o.y + 26 ? .45 : 1; tile('Nature', o.t[0], o.t[1], o.x, o.y, 2, 2); g.globalAlpha = 1; }]);
  for (const f of H.foes) list.push([f.y + f.r, () => {
    shadow(f.x, f.y + f.r * (f.boss ? .9 : 1), f.r);
    if (f.boss) {
      const n = `b_${Rg.boss}`, s = img[n].height, fr = (now * 6 | 0) % (img[n].width / s);
      g.drawImage(f.flash > 0 ? flashImg(n) : img[n], fr * s, 0, s, s, Math.round(f.x - s * f.size / 2), Math.round(f.y - s * f.size / 2), s * f.size, s * f.size);
      return;
    }
    const n = 'm_' + f.kind, sheet = img[n], dx = H.x - f.x, dy = H.y - f.y, dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0), fr = (f.t * 6 | 0) % (sheet.height / 16), s = 16 * f.size;
    if (f.elite) { g.fillStyle = '#ffd23a55'; g.beginPath(); g.arc(f.x, f.y, 14, 0, 7); g.fill(); }
    g.drawImage(f.flash > 0 ? flashImg(n) : sheet, dir % (sheet.width / 16) * 16, fr * 16, 16, 16, Math.round(f.x - s / 2), Math.round(f.y - s / 2), s, s);
  }]);
  for (const p of H.pets) list.push([p.y + 7, () => {
    const sp = M.SPECIES[p.id], s = p.master ? 1.4 : 1.05;
    shadow(p.x, p.y + 6, 6);
    g.globalAlpha = .35; g.fillStyle = p.master || p.shiny ? '#ffe27a' : M.TYPES[sp.type].color; g.beginPath(); g.ellipse(p.x, p.y + 6, 8, 4, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    sprite('m_' + M.petSprite(p.id, p.lvl), (p.dir || 0) * 16, (now * 8 | 0) % 4 * 16, 16, 16, p.x, p.y, s);
  }]);
  if (H.wild && !H.throwing) { const f = H.wild; list.push([f.y + 99, () => {
    text(`${M.SPECIES[f.id].names[0]}${f.shiny ? ' ✨' : f.rare ? ' ★' : ''}`, f.x, f.y - 17, f.shiny ? '#ffe27a' : '#fff', 8);
    g.fillStyle = '#1a1018'; g.fillRect(f.x - 12, f.y - 15, 24, 4); g.fillStyle = M.TYPES[M.SPECIES[f.id].type].color; g.fillRect(f.x - 11, f.y - 14, 22 * f.hp / f.max, 2);
    for (let i = 0; i < 3; i++) { const a = now * 3 + i * 2.1; text('✦', f.x + Math.cos(a) * 14, f.y + Math.sin(a) * 8, '#fff6a0', 6); }
    const d = Math.hypot(f.x - H.x, f.y - H.y); if (d > VW / 2 - 8) { const a = Math.atan2(f.y - H.y, f.x - H.x); text('❖', H.x + Math.cos(a) * (VW / 2 - 14), H.y + Math.sin(a) * (VW / 2 - 14), '#ffe27a', 14); }
  }]); }
  list.push([H.y + 8, () => { if (H.inv > 0 && (now * 20 | 0) % 2) return; drawHero(H.x, H.y, H.face, H.moving, H.time); g.fillStyle = '#1a1018'; g.fillRect(H.x - 9, H.y + 10, 18, 4); g.fillStyle = '#e8485a'; g.fillRect(H.x - 8, H.y + 11, 16 * Math.max(0, H.hp) / H.max, 2); }]);
  // Die Waffen schweben um den Helden, zielen auf den nächsten Gegner und schnellen beim Schlag vor
  H.weapons.forEach((w, i) => {
    if (w.k === 'geist') return;
    let p = H.slotPos(i), t = w.hit;
    if (t) { const q = Math.sin(Math.PI * (1 - t.t / .2)); p = { x: p.x + (t.x - p.x) * q, y: p.y + (t.y - p.y) * q }; }
    else if (H.foes.length) { let d = 1e9; for (const f of H.foes) { const e = (f.x - p.x) ** 2 + (f.y - p.y) ** 2; if (e < d) { d = e; t = f; } } }
    list.push([p.y + 6, () => {
      const [n, x, y, sw, sh] = WICON[w.k], k = bogen(n), z = 12 / Math.max(sw, sh);
      if (w.t > 1) { g.fillStyle = ['', '', '#4ac0ff77', '#c070ff77', '#ff704077'][w.t]; g.beginPath(); g.arc(p.x, p.y, 6, 0, 7); g.fill(); }
      g.save(); g.translate(p.x, p.y);
      if (t && !['klinge', 'feuer', 'eis', 'blitz', 'buch', 'kanone', 'dorn', 'stern'].includes(w.k)) g.rotate(Math.atan2(t.y - p.y, t.x - p.x) + (w.k === 'kunai' ? 0 : w.k === 'bogen' ? -Math.PI / 2 : Math.PI / 2));
      g.drawImage(img[n], x * k, y * k, sw * k, sh * k, -sw * z / 2, -sh * z / 2, sw * z, sh * z); g.restore();
    }]);
  });
  for (const f of H.foes) if (f.tree) list.push([f.y + 6, () => { shadow(f.x, f.y + 5, 12); const p = Rg.props[0], j = f.flash > 0 ? 1 : 0; tile('Nature', p[0], p[1], f.x - 16 + j, f.y - 24, 2, 2); g.fillStyle = '#ff5a8a'; for (const [dx, dy] of [[-6, -14], [5, -17], [1, -8]]) g.fillRect(f.x + dx + j, f.y + dy, 3, 3); if (f.hp < f.max) { g.fillStyle = '#1a1018'; g.fillRect(f.x - 9, f.y + 9, 18, 3); g.fillStyle = '#7ee08a'; g.fillRect(f.x - 8, f.y + 10, 16 * Math.max(0, f.hp) / f.max, 1); } }]);
  for (const t of H.turrets) list.push([t.y + 8, () => { shadow(t.x, t.y + 7, 8); g.fillStyle = ['', '#e8c27a', '#4ac0ff', '#c070ff'][t.t]; g.fillRect(t.x - 7, t.y + 8, 14, 2); sprite('m_' + TURRETS[t.k].sprite, 0, (now * 4 | 0) % 4 * 16, 16, 16, t.x, t.y, 1.1); }]);
  list.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
  for (const s of H.shots) {
    const i = img[s.img], w = s.fw || i.width, fr = s.fw ? (s.t * 12 | 0) % (i.width / w | 0) : 0;
    g.save(); g.translate(s.x, s.y); if (s.rot !== undefined) g.rotate(s.rot);
    if (s.enemy) { g.fillStyle = '#ff305088'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); }
    if (s.tint) { g.fillStyle = s.tint; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.globalAlpha = .7; }
    g.drawImage(i, fr * w, 0, w, i.height, -w / 2, -i.height / 2, w, i.height); g.restore();
  }
  for (const o of H.orbs) sprite('p_EnergyBall', (now * 10 | 0) % 4 * 16, 0, 16, 16, o.x, o.y, o.big ? 1.3 : 1);
  for (const e of H.fxs) if (e.ring) { g.globalAlpha = 1 - e.t / e.dur; g.strokeStyle = e.ring; g.lineWidth = 3; g.beginPath(); g.arc(e.x, e.y, e.s * (.4 + .6 * e.t / e.dur), 0, 7); g.stroke(); g.globalAlpha = 1; } else if (g.globalAlpha = e.img === 'fx_slash' || e.img === 'fx_ice' || e.img === 'fx_flam' ? .5 : 1) sprite(e.img, Math.min(e.n - 1, e.t / e.dur * e.n | 0) * e.w, 0, e.w, e.h, e.x, e.y, e.s);
  g.globalAlpha = 1;
  for (const t of H.texts) text(t.s, t.x, t.y - t.t * 20, t.c, t.c === '#fff' ? 7 : 9);
  if (H.throwing) { // Fangstein fliegt und wackelt
    const t = H.throwing, k = Math.min(1, t.t / .35), x = t.x + (t.f.x - t.x) * k, y = t.y + (t.f.y - t.y) * k - Math.sin(k * Math.PI) * 30 + (k >= 1 ? 0 : 0), w = k >= 1 ? Math.sin(t.t * 14) * 3 * ((t.t * 2.4 | 0) % 2) : 0;
    shadow(t.f.x, t.f.y + 6, 5); g.save(); g.translate(x + w, y); g.rotate(k < 1 ? t.t * 20 : w * .12);
    g.fillStyle = '#1a1018'; g.fillRect(-5, -6, 10, 12); g.fillStyle = '#9a6cff'; g.fillRect(-4, -5, 8, 10); g.fillStyle = '#e8d8ff'; g.fillRect(-2, -4, 3, 4); g.restore();
  }
  // Stimmung: dunkle Ränder
  g.setTransform(1, 0, 0, 1, 0, 0);
  const v = g.createRadialGradient(cv.width / 2, cv.height / 2, cv.width * .35, cv.width / 2, cv.height / 2, cv.height * .72);
  v.addColorStop(0, '#0000'); v.addColorStop(1, H.region > 1 ? '#10061cbb' : '#10061c77'); g.fillStyle = v; g.fillRect(0, 0, cv.width, cv.height);
  if (drag.on) { const d = cv.width / innerWidth; g.strokeStyle = '#ffffff55'; g.lineWidth = 3 * d; g.beginPath(); g.arc(drag.ox * d, drag.oy * d, 40 * d, 0, 7); g.stroke(); g.fillStyle = '#ffffff66'; g.beginPath(); g.arc(drag.x * d, drag.y * d, 16 * d, 0, 7); g.fill(); }
}

// ---------- Eingabe ----------
cv.addEventListener('pointerdown', e => {
  if (H) { drag.on = true; drag.id = e.pointerId; drag.ox = drag.x = e.clientX; drag.oy = drag.y = e.clientY; return; }
  if (!$('sheet').hidden) return;
  if (scene.editing) { drag.on = true; drag.house = true; drag.moved = false; drag.id = e.pointerId; drag.sx = drag.x = e.clientX; drag.sy = drag.y = e.clientY; scene.grab(...toWorld(e)); return; }
  // Beim Erkunden: ziehen heißt laufen, kurz antippen heißt benutzen
  if (scene.exploring) { drag.on = true; drag.moved = false; drag.id = e.pointerId; drag.sx = drag.ox = drag.x = e.clientX; drag.sy = drag.oy = drag.y = e.clientY; return; }
  tapWorld(e);
});
const toWorld = e => { const d = cv.width / innerWidth, t = g.getTransform(); return [(e.clientX * d - t.e) / t.a, (e.clientY * d - t.f) / t.d]; };
function tapWorld(e) {
  const d = cv.width / innerWidth / K;
  if (scene.exploring || scene.inHouse) return scene.tap(...toWorld(e));
  if (town.id) return town.tap(...toWorld(e));
  const [cx, cy] = farmCam(); farmTap(e.clientX * d + cx, e.clientY * d + cy);
}
addEventListener('pointermove', e => {
  if (!drag.on || e.pointerId !== drag.id) return;
  drag.x = e.clientX; drag.y = e.clientY;
  if (drag.house) return scene.dragTo(...toWorld(e));
  if (Math.hypot(drag.x - drag.sx, drag.y - drag.sy) > 10) drag.moved = true;
  const dx = drag.x - drag.ox, dy = drag.y - drag.oy, d = Math.hypot(dx, dy);
  if (d > 44) { drag.ox += dx / d * (d - 44); drag.oy += dy / d * (d - 44); }
});
const lift = e => {
  if (e.pointerId !== drag.id) return;
  if (drag.house) { drag.house = drag.on = false; scene.drop(); if (scene.editing) houseBar(); return; }
  const tapped = drag.on && !drag.moved && e.type === 'pointerup' && scene.exploring && !H;
  drag.on = false;
  if (tapped && $('sheet').hidden) tapWorld(e);
};
function drawStick() { const d = cv.width / innerWidth; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = '#ffffff55'; g.lineWidth = 3 * d; g.beginPath(); g.arc(drag.ox * d, drag.oy * d, 40 * d, 0, 7); g.stroke(); g.fillStyle = '#ffffff66'; g.beginPath(); g.arc(drag.x * d, drag.y * d, 16 * d, 0, 7); g.fill(); g.restore(); }
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
const keys = new Set(); addEventListener('keydown', e => keys.add(e.key)); addEventListener('keyup', e => keys.delete(e.key));

// ---------- Fenster ----------
let acts = [];
const btn = (html, fn, cls = '', off = false) => `<button class="${cls}" data-a="${acts.push(fn) - 1}" ${off ? 'disabled' : ''}>${html}</button>`;
let current = null;
function open(render, locked = false) {
  if (!current) $('toast').replaceChildren();
  drag.on = false; current = { render, locked }; const s = $('sheet'), keep = s.querySelector('.panel')?.scrollTop || 0, was = !s.hidden;
  acts = []; s.innerHTML = `<div class="panel">${locked ? '' : btn('✕', close, 'x')}${render()}</div>`; s.hidden = false; explain(s.firstChild);
  if (was) s.firstChild.style.animation = 'none'; // nicht bei jedem Tippen neu aufklappen
  settle();
  if (was) s.querySelector('.panel').scrollTop = keep;
}
// iPhone: Seite darf beim Wischen nicht nachfedern, sonst liegen die Tippflächen neben den Knöpfen
const settle = () => { if (scrollX || scrollY) scrollTo(0, 0); };
document.addEventListener('touchmove', e => { const p = e.target.closest?.('.panel'); if (!p || p.scrollHeight <= p.clientHeight + 1) e.preventDefault(); }, { passive: false });
for (const ev of ['scroll', 'resize', 'orientationchange', 'pageshow', 'touchend']) addEventListener(ev, settle, { passive: true });
document.addEventListener('visibilitychange', settle);
const refresh = () => { if (current) open(current.render, current.locked); hud(); };
function close() { $('sheet').hidden = true; current = null; fishing = null; }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) acts[+b.dataset.a]?.(); });
// Berufsgold mit Meldung
const earn = (id, value) => { const gold = T.tip(S, id, value); if (gold) { toast(`${T.JOBS[id].icon} +${gold} Gold durch deinen Beruf`); save(); hud(); } };
const done = ok => { if (ok) { sound('chest'); save(); } else sound('click', .3); refresh(); };
const worth = c => Object.entries(c).reduce((a, [k, v]) => a + R.CROPS[k].price * v, 0);
const costs = c => Object.entries(c).map(([k, v]) => `<i class="${S.crops[k] >= v ? '' : 'no'}">${cropPic(k, 18)}${S.crops[k]}/${v}</i>`).join('');
const row = (icon, title, info, right) => `<div class="row">${icon}<div><b>${title}</b><small>${info}</small></div>${right}</div>`;

const mpic = (id, lvl, size = 40, dark = false) => pic('m_' + M.petSprite(id, lvl), 0, 0, 16, 16, size).replace('<img ', dark ? '<img class="shadowed" ' : '<img ');
const badge = id => `<u style="background:${M.TYPES[M.SPECIES[id].type].color};color:#1a1018">${M.TYPES[M.SPECIES[id].type].name}</u>`;
const mat = (k, size = 22) => W.MATS[k].fish ? pic('m_Fish', 0, 0, 16, 16, size) : pic('Nature', W.MATS[k].tile[0] * 16, W.MATS[k].tile[1] * 16, 16, 16, size);
const resPic = (k, size = 18) => k in W.MATS ? mat(k, size) : k in R.CROPS ? cropPic(k, size) : coin();
const resName = k => W.MATS[k]?.name || R.CROPS[k]?.name || 'Gold';
const need = c => `<span class="cost">${Object.entries(c).map(([k, v]) => `<i class="${W.have(S, k) >= v ? '' : 'no'}" title="${resName(k)}">${resPic(k)}${W.have(S, k)}/${v} <small>${resName(k)}</small></i>`).join('')}</span>`;
// Vorschaubild: genau so gezeichnet wie im Raum
const furnPic = (k, max = 40) => {
  const f = W.FURN[k], key = 'f:' + k;
  if (!thumbs[key]) { const c = document.createElement('canvas'); c.width = f.w * 16; c.height = f.h * 16; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; drawFurn(x, img, k, 0, 0); thumbs[key] = c.toDataURL(); }
  const z = max / Math.max(f.w, f.h) / 16;
  return `<img src="${thumbs[key]}" style="width:${f.w * 16 * z}px;height:${f.h * 16 * z}px" alt="">`;
};

// ---------- Haus und Werkbank ----------
function legendAppears(id) { sound('boom', .6); banner(`★ ${M.SPECIES[id].names[0]} ist erschienen!`); }
function goHome() { close(); town.exit(); scene.enter(); setMode('house'); hud(); }
function leave() { scene.leave(); town.exit(); setMode('farm'); Object.assign(hero, { x: 44, y: 92, to: null, then: null, face: 0 }); hud(); }
function setMode(m) { document.body.dataset.mode = m; if (m === 'house') houseBar(); if (m === 'explore' && !scene.exploring?.custom) exploreBar(); }
let houseTab = 'moebel';
function houseBar() {
  const b = W.bonus(S), edit = scene.editing;
  const price = c => Object.entries(c || {}).map(([k, v]) => `<i class="${W.have(S, k) >= v ? '' : 'no'}">${resPic(k, 14)}${v}</i>`).join('');
  const bar = $('modebar'), scroll = bar.querySelector('.items')?.scrollLeft || 0;
  if (!edit) bar.innerHTML = `<div class="wood info">Gemütlichkeit ${W.comfort(S)} · +${b.hp} Leben · +${Math.round(b.gold * 100)} % Gold</div>
    <div class="actions"><button data-mode="edit" class="violet">Einrichten</button><button data-mode="bench">Werkbank</button><button data-mode="info">Vorräte</button><button data-mode="leave" class="go">Hof</button></div>`;
  else {
    let cards;
    if (houseTab === 'moebel') {
      const rank = k => S.furn[k] > 0 ? 0 : W.can(S, W.FURN[k].cost) ? 1 : 2;
      cards = Object.keys(W.FURN).filter(k => W.FURN[k].cost || S.furn[k] > 0).sort((a, b) => rank(a) - rank(b)).map(k => { const f = W.FURN[k], n = S.furn[k] || 0;
        return `<button data-add="${k}" class="card ${n ? 'own' : ''}">${furnPic(k)}<b>${f.name}</b><small>${n ? `${n} im Lager` : price(f.cost)}</small></button>`; }).join('');
    } else {
      const style = (kind, id, d, look) => `<button data-style="${kind}:${id}" class="card ${S.room[kind] === id ? 'on' : ''}"><span class="swatch" style="background:${look}"></span><b>${d.name}</b><small>${S.room[kind] === id ? 'gewählt' : !d.cost || S.room.owned[kind + ':' + id] ? 'nehmen' : price(d.cost)}</small></button>`;
      cards = Object.entries(WALLS).map(([id, d]) => style('wall', id, d, `linear-gradient(90deg,${d.c} 80%,${d.d} 80%) 0 0/8px 100%`)).join('') + Object.entries(FLOORS).map(([id, d]) => style('floor', id, d, `linear-gradient(${d.c[0]} 85%,${d.line} 85%) 0 0/100% 8px`)).join('');
    }
    const sel = scene.selected;
    bar.innerHTML = `<div class="wood info">${sel ? `<b>${W.FURN[sel.k].name}</b> – mit dem Finger ziehen` : 'Tippe unten ein Stück an oder zieh eins im Raum.'} · Gemütlichkeit ${W.comfort(S)}</div>
      <div class="tabs">${[['moebel', 'Möbel'], ['stil', 'Wand & Boden']].map(([k, n]) => `<button data-tab="${k}" class="${houseTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="items">${cards}</div>
      <div class="actions"><button data-mode="turn" class="violet" ${sel ? '' : 'disabled'}>↻ Drehen</button><button data-mode="stash" ${sel ? '' : 'disabled'}>Ins Lager</button><button data-mode="done" class="go">Fertig</button></div>`;
    bar.querySelector('.items').scrollLeft = scroll;
  }
}
// einmal am Tag im Bett ausruhen
function rest() {
  if (S.rested === S.day) return toast('Heute seid ihr schon ausgeruht.');
  S.rested = S.day; const up = S.team.map(id => ({ id, ...M.giveXp(S, id, 6) })); save(); sound('win', .4);
  toast(`Ausgeruht: dein Team bekommt 6 Erfahrung.${up.some(u => u.to > u.from) ? ' Stufenaufstieg!' : ''}`);
}
function exploreBar() {
  const E = scene.exploring;
  $('modebar').innerHTML = `<div class="wood info">${E.world ? E.zone.name : E.A?.name || R.REGIONS[E.region].name} · ${W.TOOLS[S.tool]}</div>
    <div class="wood info">${Object.entries(E.got).map(([k, n]) => `${mat(k, 18)} ${n}`).join(' &nbsp;') || 'Zieh zum Laufen, tippe auf Bäume, Erze, Kisten, den Teich oder Mondlinge.'}</div>
    <div class="actions">${E.world ? '<button data-mode="map">🗺 Karte</button>' : ''}<button data-mode="mount">🐎 Reiten</button><button data-mode="leave" class="go">Zum Hof</button></div>`;
}
$('modebar').addEventListener('click', e => {
  const q = s => e.target.closest(s), m = q('[data-mode]')?.dataset.mode, add = q('[data-add]')?.dataset.add, st = q('[data-style]')?.dataset.style, tab = q('[data-tab]')?.dataset.tab;
  if (m === 'map') return mapSheet();
  if (m === 'dmap') return adv.roomMap();
  if (m === 'rshop') return scene.exploring.shop();
  if (m === 'mount') return mountSheet();
  if (add) {
    if (!S.furn[add] && !W.craftFurn(S, add)) return toast(`Dafür fehlt dir: ${Object.entries(W.FURN[add].cost).filter(([k, v]) => W.have(S, k) < v).map(([k, v]) => `${v - W.have(S, k)} ${resName(k)}`).join(', ')}`);
    save(); hud(); scene.add(add);
  }
  if (st) { const [kind, id] = st.split(':'); if (W.setStyle(S, kind, id, (kind === 'wall' ? WALLS : FLOORS)[id])) { save(); hud(); sound('plant'); } else toast('Dafür fehlt dir noch Material.'); houseBar(); }
  if (tab) { houseTab = tab; houseBar(); }
  if (m === 'leave') { sound('click'); leave(); }
  if (m === 'edit' || m === 'done') { sound('click'); scene.editing = m === 'edit'; houseBar(); }
  if (m === 'turn') scene.turn();
  if (m === 'stash') scene.stash();
  if (m === 'bench') workbench();
  if (m === 'info') SHEETS.info();
});
let benchTab = 'werk';
let stallTab = 'team', stallPick = null;
const GEAR_PIC = { amulett: 't_sword', weste: 't_heart', schuhe: 't_scroll' };
const item = (n, size = 40) => `<img class="item" src="${img[n].src}" style="height:${size}px">`;
// Eine Karte: Bild, Name, Wirkung, Kosten, Knopf. Was du bauen kannst, steht oben und leuchtet grün
const tile_ = (icon, name, info, cost, action) => ({ can: !!cost && W.can(S, cost) && !!action, html: `<div class="tile ${cost && W.can(S, cost) && action ? 'can' : ''}"><i class="icon">${icon}</i><b>${name}</b><small>${info}</small>${cost ? need(cost) : ''}${action || ''}</div>` });
const grid = list => `<div class="grid">${list.sort((a, b) => b.can - a.can).map(t => t.html).join('')}</div>`;
function workbench() {
  open(() => {
    const tabs = [['werk', 'Ausrüstung'], ['moebel', 'Möbel'], ['haus', 'Ausbau'], ['sage', '★ Legenden']];
    let h = `<h2>Werkbank</h2><div class="tabs">${tabs.map(([k, n]) => btn(n, () => { benchTab = k; refresh(); }, benchTab === k ? 'on' : '')).join('')}</div>`;
    const after = ok => { done(ok); houseBar(); };
    const build = (cost, fn) => btn('Bauen', () => { const ok = fn(); after(ok); if (ok) earn('handwerker', Object.values(cost).reduce((a, b) => a + b, 0)); }, 'buy', !W.can(S, cost));
    if (benchTab === 'werk') {
      const tc = W.toolCost(S), list = [tile_(item('t_pickaxe'), tc ? W.TOOLS[S.tool + 1] : W.TOOLS[S.tool], tc ? 'für die nächste Welt' : 'Bestes Werkzeug', tc, tc && build(tc, () => W.craftTool(S)))];
      for (const [k, x] of Object.entries(W.GEAR)) { const c = W.gearCost(S, k); list.push(tile_(GEAR_PIC[k] ? item(GEAR_PIC[k]) : `<span class="orb" style="background:${x.color}">${x.icon}</span>`, `${x.name} <u>${S.gear[k] || 0}</u>`, x.info, c, c && build(c, () => W.craftGear(S, k)))); }
      for (const [k, x] of Object.entries(W.ITEMS)) list.push(tile_(pic('Nature', (k === 'steine' ? 1 : 2) * 16, (k === 'steine' ? 15 : 14) * 16, 16, 16, 40), `${x.name} <u>${k === 'steine' ? S.stones : S.crystals}</u>`, x.info, x.cost, build(x.cost, () => W.craftItem(S, k))));
      h += grid(list);
    }
    if (benchTab === 'sage') h += '<p>Legenden zeigen sich ganz selten, während du in ihrer Welt Rohstoffe abbaust. Mit dem passenden Siegel öfter, und nur damit kannst du sie fangen.</p>' + grid(Object.entries(W.SEALS).map(([id, s]) => { const sp = M.SPECIES[id], got = S.pets[id], open = W.sealOpen(S, id), world = R.REGIONS[sp.region], ask = !got && !S.seals[id] && open;
      return tile_(mpic(id, 1, 48, !got), got || S.seals[id] ? sp.names[0] : '???', `${world.name} ${badge(id)}<br>★ ${sp.legend.move}<br>${got ? '<b>Gefangen!</b>' : S.seals[id] ? `<b>${s.name} dabei – geh sammeln!</b>` : open ? '' : 'Erst den Boss besiegen.'}`, ask ? s.cost : null, ask && build(s.cost, () => W.craftSeal(S, id))); }));
    if (benchTab === 'moebel') h += grid(Object.entries(W.FURN).filter(([, f]) => f.cost).map(([k, f]) => tile_(furnPic(k, 40), `${f.name}${S.furn[k] ? ` <u>${S.furn[k]}</u>` : ''}`, `Gemütlichkeit +${f.comfort}`, f.cost, build(f.cost, () => W.craftFurn(S, k)))));
    if (benchTab === 'haus') { const n = W.ROOMS[S.room.size + 1]; h += n ? grid([tile_(pic('House', 0, 0, 64, 48, 48), 'Haus vergrößern', `auf ${n.w} × ${n.h} Felder`, n.cost, build(n.cost, () => W.grow(S)))]) : '<p>Dein Haus hat die volle Größe.</p>'; h += `<p>Je 5 Punkte Gemütlichkeit: +8 Leben und +3 % Gold auf der Jagd.</p>`; }
    return h;
  });
}
// ---------- Erkunden: Angeln und wilde Monster ----------
function startExplore(region, area = null) { close(); scene.explore(region, area); setMode('explore'); banner(area ? Ar.AREAS[area].name : `${R.REGIONS[region].name} erkunden`); }
function startRoam() { close(); scene.roam(); setMode('explore'); gotKey = ''; const ev = scene.exploring.event; banner(`${ev.name}!`); setTimeout(() => toast(`${ev.name} in ${ev.zone.name}. Schau auf die Karte.`), 900); }
function mapSheet() {
  const E = scene.exploring;
  open(() => `<h2>Karte der Wildlande</h2><p>Unten ist es leicht, oben gefährlich.${E?.event ? ` ⭐ ${E.event.name}` : ''}</p><p class="hint">Tippe auf eine entdeckte Zone, um dorthin zu reisen.</p><div class="map">${WL.ZONES.map(z => { const ok = WL.zoneOpen(S, z), seen = S.seen_zones?.[z.key], star = (S.bounty && BO.zoneOf(S.bounty) === z ? '🎯 ' : '') + (E?.event?.zone === z ? '⭐ ' : '');
    return btn(`${star}${ok ? (seen ? z.name : '???') : '🔒'}`, () => { close(); scene.travel(z); toast(`Du reist nach: ${z.name}`); }, E?.zone === z ? 'here' : seen && ok ? 'seen' : ok ? '' : 'locked', !(seen && ok) || E?.zone === z); }).join('')}</div><p class="hint">Entdeckt: ${Object.keys(S.seen_zones || {}).length} / ${WL.ZONES.length}</p>`);
}
function mountSheet() {
  const own = WL.mounts(S);
  open(() => `<h2>Reittiere</h2><p>Reitend bist du fast doppelt so schnell.</p>${own.length ? own.map(id => row(mpic(id, S.pets[id].lvl, 44), M.petName(id, S.pets[id].lvl), '', btn(S.riding === id ? 'Absteigen' : 'Reiten', () => { S.riding = S.riding === id ? null : id; save(); close(); }, S.riding === id ? 'go' : ''))).join('') : `<p>Noch keins. Fang ${WL.MOUNTS.slice(0, 4).map(i => M.SPECIES[i].names[0]).join(', ')} oder eine Legende in den Wildlanden.</p>`}`);
}
const findPic = (a, size = 40) => pic('Nature', a.find.tile[0] * 16, a.find.tile[1] * 16, 16, 16, size);
function areaSheet() {
  open(() => `<h2>Entdeckungen</h2><p>Jedes Gebiet hat eigene Mondlinge und einen besonderen Fund.</p>${Object.entries(Ar.AREAS).map(([id, a]) => { const ok = Ar.open(S, id);
    return row(findPic(a), `${ok ? '' : '🔒 '}${a.name}`, ok ? `Fund: ${a.find.name} · ${a.pets.map(p => S.pets[p] ? M.SPECIES[p].names[0] : '???').join(', ')}` : Ar.why(S, id, R.REGIONS), btn('Los', () => startExplore(a.base, id), 'buy go', !ok)); }).join('')}`);
}
function bookSheet() {
  open(() => `<h2>Expeditionsbuch</h2><p>Liefere Funde ab: Jede Stufe gibt dauerhaft <b>+4 Leben</b> bei der Jagd, dazu Gold und Fangsteine. Bisher: <b>+${4 * Ar.stages(S)} Leben</b>.</p>${Object.entries(Ar.AREAS).filter(([id]) => Ar.open(S, id)).map(([id, a]) => { const n = Ar.need(S, id), has = S.mats[a.find.id], r = Ar.reward(S, id);
    return row(findPic(a), `${a.find.name} <u>Stufe ${Ar.stageOf(S, id)}</u>`, `${Math.min(has, n)} / ${n} · ${a.name} · +${r.gold} Gold`, btn('Abliefern', () => { const ok = Ar.hand(S, id); if (ok) { sound('win', .5); save(); hud(); toast(`+4 Leben, +${ok.gold} Gold, +${ok.stones} Fangsteine`); } done(ok); }, 'buy', has < n)); }).join('')}`);
}
let fishing = null;
function fish(region) {
  const zone = .16 + S.tool * .03, at = .1 + Math.random() * (.8 - zone);
  fishing = { t: 0, zone, at, region, speed: .75 + Math.min(3, region) * .18 };
  open(() => `<h2>Angeln</h2><p>Tippe auf „Anbeißen!“, wenn der Zeiger im grünen Feld ist.</p><div class="fishbar"><i style="left:${at * 100}%;width:${zone * 100}%"></i><b id="needle"></b></div>${btn('Anbeißen!', () => {
    const p = Math.abs((fishing.t * fishing.speed) % 2 - 1), ok = p >= fishing.at && p <= fishing.at + fishing.zone, big = ok && Math.abs(p - fishing.at - fishing.zone / 2) < fishing.zone * .18;
    fishing = null; close();
    if (ok) { const n = (big ? 3 : 1) + (X.weather(S) === 'regen' ? 1 : 0) + T.extra(S, 'fischer') + (DP.season(S).id === 'sommer' ? 1 : 0); S.mats.fisch += n; ui.hooked(region, big); scene.exploring.got.fisch = (scene.exploring.got.fisch || 0) + n; S.stats.gathered += n; const g_ = T.tip(S, 'fischer', region); if (g_) float(`+${g_} Gold`, hero.x, hero.y - 24, '#ffd23a'); sound('chest'); float(big ? `Prachtfang! +${n}` : `+${n} Fisch`, hero.x, hero.y - 14, '#9ef0ff'); save(); exploreBar(); }
    else { sound('hurt', .3); float('Entwischt!', hero.x, hero.y - 14, '#ffb0a0'); }
  }, 'wide go')}`);
}
function meet(w, E) {
  if (!S.team.length) return chooseStarter();
  close(); drag.on = false; battle = W.startWild(S, w, E.region);
  if (w.bounty && S.bounty) BO.toughen(battle, S.bounty);
  openBattle({ S, B: battle, sound, pic, badge, cropPic, onEnd: () => endWild(w) });
}
function endWild(w) {
  const giant = w.giant && scene.exploring?.world && (battle.over === 'won' || battle.over === 'caught');
  if (giant) setTimeout(() => { const it = XT.drop(S, 4, .3); S.ore = (S.ore || 0) + 8; save(); toast(`Riese bezwungen: +8 Mondstaub, ${XT.RARITY[it.rar].name}: ${it.name}`); }, 1500);
  if (w.bounty && S.bounty && (battle.over === 'won' || battle.over === 'caught')) setTimeout(() => { const r = BO.claim(S); if (!r) return; save(); hud(); sound('win'); open(() => `<h2 class="gold">„${r.name}“ erledigt!</h2><p class="big">+${r.gold} ${coin()} · +${r.ore} Mondstaub</p><p class="good"><b style="color:${XT.RARITY[r.item.rar].color}">${XT.RARITY[r.item.rar].name}: ${r.item.name}</b></p>${btn('Nächster Steckbrief', () => bounty.board(), 'wide go')}`); }, 1800);
  const res = W.finishWild(S, battle), name = M.SPECIES[res.id].names[M.stage(res.lvl)]; battle = null;
  if (res.over === 'won' || res.over === 'caught') scene.removeWild(w);
  else Object.assign(hero, { y: hero.y + 26, to: null, then: null });
  save(); hud();
  if (res.over === 'won' || res.over === 'caught') earn('trainer', res.lvl);
  if (res.over === 'fled') return;
  const head = { caught: res.dupe ? `Noch ein ${name}!` : `${name} gefangen!`, won: `${name} besiegt`, lost: 'Niederlage' }[res.over];
  const tail = { caught: res.dupe ? 'Du hattest die Art schon: dein Mondling bekommt 25 Erfahrung extra.' : 'Du findest es im Mondlingstall.', won: 'Besiegte Mondlinge kannst du nicht mehr fangen.', lost: 'Dein Team hat sich zurückgezogen. Füttere oder trainiere es und versuch es noch einmal.' }[res.over];
  open(() => `<h2 class="${res.over === 'lost' ? '' : 'gold'}">${head}</h2><p>${mpic(res.id, res.lvl, 80)}</p><p>${tail}</p>${res.xp ? `<p class="good">Dein Team bekommt ${res.xp} Erfahrung.</p>` : ''}${res.up.filter(u => u.to > u.from).map(u => `<p class="good">${u.evolved ? `<b>${M.SPECIES[u.id].names[0]} entwickelt sich zu ${M.SPECIES[u.id].names[1]}!</b>` : `${M.petName(u.id, u.to)} erreicht Stufe ${u.to}`}</p>`).join('')}${btn('Weiter', close, 'wide go')}`);
}

// ---------- Arena ----------
let battle = null;
function elementSheet() {
  const tag = e => `<u style="background:${M.TYPES[e].color};color:#1a1018">${M.TYPES[e].name}</u>`;
  open(() => `<h2>Elemente</h2><p class="hint">Stark heißt mehr Schaden. In die Gegenrichtung ist es schwächer.</p><div class="chart">${W.ELEMENTS.map(e => row(`<span class="orb">${W.ORB[e].icon}</span>`, `${tag(e)} stark gegen ${M.TYPES[e].strong.map(tag).join(' ')}`, `Kugel: ${W.ORB[e].side}`, '')).join('')}</div>${btn('Zurück zur Arena', arenaSheet, 'wide')}`);
}
function arenaSheet() {
  open(() => `<h2>Arena</h2><p>Mondling-Duelle im Elementfeld: Ihr schnappt euch abwechselnd Kugeln aus demselben Feld. Drei gleiche in Folge lösen eine Entfesselung aus. Jedes der acht Elemente ist gegen zwei andere stark.</p>${btn('Elemente ansehen', elementSheet, 'wide violet')}<p>Jeder Sieg öffnet die nächste Stufe, alle 5 Stufen gibt es einen Meisterkristall.</p><p class="big">Stufe ${S.arena + 1}</p>
    <p class="cost center">${S.team.map(id => `<i>${mpic(id, S.pets[id].lvl, 44)} ${S.pets[id].lvl}</i>`).join('')}</p>
    ${btn('Kämpfen', () => { battle = W.startBattle(S); close(); fightSheet(); }, 'wide go', !S.team.length)}${btn('🏅 Liga', () => ui.league(), 'wide violet', !S.team.length)}${btn('Duell mit Freunden', () => more.duel(), 'wide')}`);
}
function fightSheet() { openBattle({ S, B: battle, sound, pic, badge, onEnd: endFight }); }
function endFight() {
  if (battle.match === 'blood') { const b = battle; battle = null; return blood.fightEnd(b); }
  if (battle.match === 'boss' || battle.match === 'tower') { const b = battle; battle = null; return deep.fightEnd(b); }
  if (battle.match !== undefined) { const b = battle; battle = null; return ui.matchEnd(b); }
  const res = W.finishBattle(S, battle); battle = null; save(); sound(res.won ? 'win' : 'over'); hud();
  if (res.won) earn('trainer', 10 + S.arena * 2);
  open(() => `<h2 class="${res.won ? 'gold' : ''}">${res.won ? 'Sieg!' : 'Niederlage'}</h2><p>Dein Team bekommt ${res.xp} Erfahrung.</p>${res.gold ? `<p class="big">+${res.gold} ${coin()}</p>` : ''}${res.extra ? `<p class="good"><b>${res.extra}</b></p>` : ''}${res.up.filter(u => u.to > u.from).map(u => `<p class="good">${u.evolved ? `<b>${M.SPECIES[u.id].names[0]} entwickelt sich zu ${M.SPECIES[u.id].names[1]}!</b>` : `${M.petName(u.id, u.to)} erreicht Stufe ${u.to}`}</p>`).join('')}${btn('Weiter', () => arenaSheet(), 'wide go')}${btn('Zum Hof', close, 'wide')}`, true);
}

// ---------- Spielstand sichern ----------
function backupSheet() {
  const code = encode(S);
  open(() => `<h2>Spielstand</h2><p>Kopiere den Code und heb ihn gut auf, zum Beispiel in deinen Notizen. Er enthält alles, was du bis jetzt erspielt hast.</p>
    <textarea id="code" readonly rows="4">${code}</textarea>
    ${btn('Code kopieren', async () => {
      try { await navigator.clipboard.writeText(code); toast('✓ Kopiert. Füg ihn jetzt in deine Notizen ein.'); }
      catch { const t = $('code'); t.focus(); t.setSelectionRange(0, code.length); toast('Halte den markierten Text gedrückt und wähle „Kopieren“.'); }
    }, 'wide go')}
    ${btn('Code einfügen und laden', () => restoreSheet(backupSheet), 'wide')}`);
}
function restoreSheet(back, locked = false) {
  let sure = false;
  open(() => `<h2>Spielstand laden</h2><p>Füg hier deinen Code ein. Er <b>ersetzt</b> den Spielstand auf diesem Symbol.</p>
    <textarea id="paste" rows="4" placeholder="MONDHOF1:…"></textarea>
    ${btn('Aus der Zwischenablage einfügen', async () => { try { $('paste').value = await navigator.clipboard.readText(); } catch { toast('Halte das Feld gedrückt und wähle „Einsetzen“.'); } }, 'wide')}
    ${btn('Laden', () => {
      const loaded = decode($('paste').value);
      if (!loaded) return toast('Das ist kein vollständiger Code. Kopiere ihn noch einmal ganz.');
      if (!sure && !isNew) { sure = true; return toast(`Tag ${loaded.day}, ${loaded.gold} Gold. Zum Ersetzen noch einmal auf „Laden“ tippen.`); }
      localStorage.setItem(KEY, JSON.stringify(loaded)); location.reload();
    }, 'wide go')}
    ${btn('Zurück', back, 'link')}`, locked);
}
const restoreLink = back => btn('Ich habe schon einen Spielstand-Code', () => restoreSheet(back, true), 'link');

// Das Tor: vier Reiter mit gleich großen Kacheln
let gateTab = 'jagd';
function gate() {
  const icon = (name, x = 0, y = 0, w, h) => pic(name, x, y, w, h, 44), part = (sheet, x, y, w = 1, h = 1) => icon(sheet, x * 16, y * 16, w * 16, h * 16), pet = n => icon('m_' + n, 0, 0, 16, 16);
  const card = (pict, name, info, onClick, off) => `<div class="tile"><i class="icon">${pict}</i><b>${name}</b><small>${info}</small>${btn('Öffnen', onClick, 'buy', off)}</div>`;
  const lv = T.level(S);
  // [ab Stufe, schon benutzt, Kachel]
  const unlock = list => { let teased = false; return `<div class="grid">${list.map(([at, used, make]) => { if (lv >= at || used) return make(); if (teased) return ''; teased = true; return `<div class="tile locked"><i class="icon">${icon('chest', 0, 0, 16, 16)}</i><b>Noch mehr</b><small>ab Stufe ${at}</small></div>`; }).join('')}</div>`; };
  const pages = {
    jagd: () => `<p class="hint">${S.meal ? `Gestärkt durch <b>${R.MEALS[S.meal].name}</b>` : 'In der Küche kannst du dich stärken'} · 10 Wellen, dann der Boss · Startwaffe: <b>${R.WEAPONS[S.weapon].name}</b><br>Typ: <b>${T.huntType(S).name}</b> (${T.huntType(S).good || 'ohne Besonderheiten'}) · Jagdstufe ${S.cleared.reduce((a, n) => a + n, 0) + 1}: jeder besiegte Boss macht die nächste Jagd härter</p><div class="grid">${R.REGIONS.map((r, i) => {
      const ok = R.regionOpen(S, i), n = 'b_' + r.boss, h = img[n].height;
      return `<div class="tile"><i class="icon">${pic(n, 0, 0, h, h, 50)}</i><b>${ok ? r.name : '🔒 ' + r.name}</b><small>${ok ? `${r.bossName}${S.cleared[i] ? ` · ★${S.cleared[i]}` : ''}` : `Erst ${R.REGIONS[i - 1].bossName} besiegen`}</small>${ok ? btn('Jagd', () => hunt(i), 'go') + btn('Erkunden', () => startExplore(i), 'buy') : ''}</div>`;
    }).join('')}</div>`,
    reisen: () => unlock([[2, !!S.bounty || !!S.bounties, () => card(pet('Beast'), 'Kopfgeld', S.bounty ? 'Spur läuft' : 'Gesuchte jagen', () => bounty.board())], [3, !!S.ship, () => card(part('Nature', 14, 0, 2, 2), 'Segelschiff', 'Schatzinseln', () => deep.ship())], [2, !!S.seen_zones, () => card(part('Nature', 0, 0, 2, 2), 'Wildlande', 'Die große offene Welt', startRoam)], [2, false, () => card(part('Nature', 14, 0, 2, 2), 'Entdeckungen', '8 besondere Gebiete', areaSheet)], [2, false, () => card(icon('t_scroll'), 'Expeditionsbuch', 'Funde abliefern', bookSheet)], [3, !!S.dungeon, () => card(pet('Skull'), 'Dungeon', 'Räume, Rätsel, Beute', () => adv.dungeon())], [4, !!S.blood, () => card(pet('KSkull'), 'Blutmond', S.blood ? 'Tour läuft' : 'Heimkehren oder tiefer?', () => blood.expedition())]]),
    hof: () => unlock([[1, false, () => card(pet('Mouse'), 'Begleiter', S.buddy ? 'Dein Haustier' : 'Wähle ein Haustier', () => bounty.buddy())], [1, false, () => card(pet('Mouse'), 'Aufgaben', 'Mondlinge arbeiten', () => deep.posts())], [1, false, () => card(pet('FischG'), 'Aquarium', 'Deine Fischsammlung', () => ui.aquarium())], [2, !!S.deco?.length, () => card(part('Nature', 1, 11), 'Hof schmücken', 'Zäune, Bäume, Statuen', () => ui.decoShop())], [3, !!S.ranch, () => card(pet('Kuh'), 'Tierhof', 'Füttern und sammeln', () => adv.ranch())], [5, !!S.sent, () => card(icon('chest', 0, 0, 16, 16), 'Tauschen', 'Geschenke per Code', () => adv.trade())]]),
    held: () => unlock([[3, !!S.bossKills, () => card(pet('Dragon'), 'Weltbosse', 'Drei Gestalten', () => deep.bosses())], [4, !!S.tower, () => card(icon('t_sword'), 'Endlosturm', 'Wie hoch kommst du?', () => deep.tower())], [1, false, () => card(icon('t_sword'), 'Ausrüstung', 'Anlegen und schmieden', () => ui.bag())], [1, false, () => card(icon('t_scroll'), 'Geschichte', `Kapitel ${Math.min(8, (S.story || 0) + 1)}`, () => ui.story())], [1, false, () => card(icon('t_heart'), 'Erfolge', 'Stufe und Wetter', () => more.awards())], [4, !!S.badges, () => card(pet(M.petSprite('biest', 1)), 'Liga', `${S.badges || 0} von 5 Orden`, () => ui.league(), !S.team.length)]]),
  };
  const open3 = blood.ready();
  return `<h2>Wohin?</h2>${btn(open3 ? `Tagestafel: ${open3} × Belohnung abholen` : `Tagestafel: ${blood.board().filter(x => x.done).length} von 3 erledigt`, () => blood.tasks(), `wide ${open3 ? 'go' : 'violet'}`)}<div class="tabs">${[['jagd', 'Jagd'], ['reisen', 'Reisen'], ['hof', 'Hof'], ['held', 'Held']].map(([k, n]) => btn(n, () => { gateTab = k; refresh(); }, gateTab === k ? 'on' : '')).join('')}</div>${pages[gateTab]()}`;
}
const weaponGrid = () => `<p class="hint">Deine Startwaffe für die Jagd leuchtet grün.</p><div class="grid">${Object.entries(R.WEAPONS).map(([k, w]) => {
  const l = S.weapons[k], c = l ? R.levelCost(l) : w.unlock;
  return `<div class="tile ${S.weapon === k ? 'can' : ''}"><i class="icon">${wpic(k)}</i><b>${w.name}${l ? ` <u>${l}</u>` : ''}</b><small>${w.info}${l ? ' · +12 % je Stufe' : ''}</small>${l && S.weapon !== k ? btn('Als Startwaffe', () => { S.weapon = k; done(true); }, 'link') : ''}${btn(`${l ? 'Stärken' : 'Freischalten'} ${c} ${coin()}`, () => done(R.buyWeapon(S, k)), 'buy', S.gold < c)}</div>`;
}).join('')}</div>`;
const SHEETS = {

  hoehle: () => more.cave(),
  dorf: () => more.village(),
  arena: () => arenaSheet(),
  brett: () => open(() => `<h2>Auftragsbrett</h2><p>Liefere, was die Leute brauchen.</p>${W.orders(S).map((o, i) => `<div class="row">${resPic(o.k, 34)}<div><b>${o.who}</b><small>${o.n}× ${resName(o.k)} · du hast ${W.have(S, o.k)}</small><small>Lohn: ${o.gold} Gold${o.stones ? ` + ${o.stones} Fangsteine` : ''}</small>${btn('anderer Auftrag (10 Gold)', () => done(W.skip(S, i)), 'link')}</div>${btn('Liefern', () => { const r = W.deliver(S, i); if (r) sound('win', .5); done(!!r); if (r) earn('haendler', r.gold); }, 'buy go', W.have(S, o.k) < o.n)}</div>`).join('')}`),
  ausruestung: id => open(() => {
    const p = S.pets[id];
    return `<h2>${M.petName(id, p.lvl, p.master)}</h2><p>${mpic(id, p.lvl, 64)}</p><p>Stärke ${M.power(id, p)} · diese Ausrüstung gehört nur ihm.</p>${Object.entries(W.PGEAR).map(([k, part]) => {
      const lvl = W.gearLvl(p, k), cost = W.pgearCost(p, k), el = p.gear?.kern?.el;
      const make = e => () => { if (W.upgradeGear(S, id, k, e)) { save(); hud(); sound('chest'); } refresh(); };
      const buttons = !cost ? '' : k === 'kern' && !el ? '' : btn(lvl ? 'Stärken' : 'Bauen', make(), 'buy', !W.can(S, cost));
      return `<div class="row ${lvl ? 'on' : ''}"><span class="orb-ic">${part.icon}</span><div><b>${part.name} ${lvl}/5${k === 'kern' && el ? ' ' + W.ORB[el].icon : ''}</b><small>${part.info(lvl || 1)}${lvl ? '' : ' (Stufe 1)'}</small>${k === 'kern' && !el && cost ? `<small class="lbl">Element wählen (bleibt dann so):</small><div class="elpick">${W.ELEMENTS.map(e => btn(`${W.ORB[e].icon}<small>${M.TYPES[e].name}</small>`, make(e), e === M.SPECIES[id].type ? 'go' : 'buy', !W.can(S, cost))).join('')}</div>` : ''}${cost ? need(cost) : '<small>Höchste Stufe</small>'}</div><span class="stack">${buttons}</span></div>`;
    }).join('')}${p.gear?.kern ? `<h3>Kern umfärben</h3><p class="cost center">${need(W.SWAP_COST)}</p><div class="doors">${W.ELEMENTS.filter(e => e !== p.gear.kern.el).map(e => btn(W.ORB[e].icon, () => { if (W.swapKern(S, id, e)) { save(); hud(); sound('water'); } refresh(); }, '', !W.can(S, W.SWAP_COST))).join('')}</div>` : ''}${btn('Zurück zum Stall', SHEETS.stall, 'wide')}`;
  }),
  stall: () => open(() => {
    const own = Object.keys(S.pets), crops = Object.keys(R.CROPS).filter(k => S.crops[k] > 0), sorted = [...S.team, ...own.filter(i => !S.team.includes(i)).sort((a, b) => M.power(b, S.pets[b]) - M.power(a, S.pets[a]))];
    if (!S.pets[stallPick]) stallPick = sorted[0];
    const tabs = `<div class="tabs">${[['team', 'Meine Mondlinge'], ['buch', `Buch ${own.length}/${Object.keys(M.SPECIES).length}`]].map(([k, n]) => btn(n, () => { stallTab = k; refresh(); }, stallTab === k ? 'on' : '')).join('')}${btn(S.egg ? (S.egg.left > 0 ? `🥚 Nest (${S.egg.left})` : '🥚 Schlüpft!') : '🥚 Nest', () => more.nest())}</div>`;
    if (stallTab === 'buch') return `<h2>Mondlingstall</h2>${tabs}<div class="dex">${Object.keys(M.SPECIES).map(id => { const has = S.pets[id], sp = M.SPECIES[id]; return `<div>${mpic(id, has ? has.lvl : 1, 40, !has)}<small>${has ? M.petName(id, has.lvl) : sp.region < 0 ? '???' : (sp.legend ? '★ ' : '') + (sp.area ? 'Entdeckung' : R.REGIONS[sp.region].name)}${sp.rare ? ' ★' : ''}</small></div>`; }).join('')}</div>`;
    let detail = '';
    if (stallPick) {
      const id = stallPick, p = S.pets[id], inTeam = S.team.includes(id), sp = M.SPECIES[id];
      detail = `<div class="detail"><div class="head">${mpic(id, p.lvl, 72)}<div><b>${M.petName(id, p.lvl, p.master)}${p.shiny ? ' ✨' : ''} ${'★'.repeat(p.stars || 0)}</b><span>${badge(id)} ${M.STYLES[sp.style]}</span><small>${p.lvl < M.EVOLVE ? `entwickelt sich bei Stufe ${M.EVOLVE}` : p.master ? 'Meister' : `Meister ab Stufe ${M.MASTER} mit Kristall`}</small></div></div>
        <div class="stats"><span>Stufe<b>${p.lvl}</b></span><span>Stärke<b>${M.power(id, p)}</b></span>${Object.entries(W.PGEAR).map(([k, g_]) => `<span>${g_.name.replace('Elementkern', 'Kern')}<b>${W.gearLvl(p, k)}/5</b></span>`).join('')}</div>
        <span class="xpline"><i style="width:${p.xp / M.needXp(p.lvl) * 100}%"></i></span>
        <div class="acts">${btn(inTeam ? '✓ Im Team' : (S.posts || []).some(a => a.id === id) ? 'Holen & ins Team' : 'Ins Team', () => { DP.recall(S, id); M.toggleTeam(S, id); done(true); }, inTeam ? 'buy go' : 'buy')}${btn('Ausrüsten', () => SHEETS.ausruestung(id), 'buy')}${btn(deep.talentLabel(id), () => deep.talents(id), 'buy violet')}${!p.master && p.lvl >= M.MASTER ? btn(`Meistern ◆${S.crystals}`, () => done(M.crown(S, id)), 'buy', !S.crystals) : ''}</div>
        <small class="lbl">Füttern (gibt Erfahrung):</small><div class="acts">${crops.length ? crops.map(k => btn(`${cropPic(k, 22)}<br>+${{ sonne: 6, mohn: 9, mond: 16, kristall: 28 }[k]} XP · ${S.crops[k]}×`, () => { const x = M.feed(S, id, k); sound(x && x.to > x.from ? 'level' : 'plant'); if (x?.evolved) banner(`${sp.names[0]} wird zu ${M.petName(id, x.to)}!`); save(); refresh(); }, 'feed')).join('') : '<small>Zum Füttern brauchst du Ernte vom Feld.</small>'}</div></div>`;
    }
    return `<h2>Mondlingstall</h2>${btn(deep.waiting() ? '🧭 Aufgaben: etwas liegt bereit' : '🧭 Aufgaben für Mondlinge', () => deep.posts(), `wide ${deep.waiting() ? 'go' : 'violet'}`)}${tabs}${detail}<p class="hint">Team ${S.team.length}/${M.slots(S)} </p>
      <div class="dex">${sorted.map(id => { const p = S.pets[id]; return `<div class="${id === stallPick ? 'on' : S.team.includes(id) ? 'team' : ''}">${btn(`${mpic(id, p.lvl, 44)}<small>${S.team.includes(id) ? '✓ ' : ''}Stufe ${p.lvl}</small>`, () => { stallPick = id; sound('click', .3); refresh(); }, 'pick')}</div>`; }).join('')}</div>`;
  }),
  bett: () => goHome(),
  info: () => open(() => `<h2>Dein Haus</h2><div class="detail center"><b>${DP.season(S).icon} ${DP.season(S).name}</b><small>${DP.season(S).info}</small><small>Im Kampf stärker: ${DP.season(S).els.map(e => M.TYPES[e].name).join(' und ')} (+15 %)</small><small>Noch ${DP.seasonLeft(S)} Spieltage</small></div><p>Tag ${S.day} · ${S.stats.kills} Gegner besiegt · ${S.stats.bosses} Bosse</p>
    <h3>Vorräte</h3>${Object.entries(R.CROPS).map(([k, c]) => row(cropPic(k, 30), c.name, `Saat: ${S.seeds[k]}`, `<em>${S.crops[k]}</em>`)).join('')}
    ${btn(muted ? '🔇 Ton ist aus' : '🔊 Ton ist an', () => { muted = !muted; localStorage.setItem(KEY + '-mute', muted ? '1' : '0'); tune(musicName); refresh(); }, 'wide')}`),
  kueche: () => open(() => {
    const dish = (icon, name, info, cost, label, off, fn) => tile_(icon, name, info, null, `<span class="cost">${costs(cost)}</span>` + btn(label, fn, 'buy', off));
    const meals = Object.entries(R.MEALS).map(([k, m]) => ({ ...dish(pic(m.icon, 0, 0, 16, 16, 40), m.name, m.info, m.cost, 'Kochen', !!S.meal || !R.can(S, m.cost), () => { const ok = R.cook(S, k); done(ok); if (ok) earn('koch', worth(m.cost)); }), can: !S.meal && R.can(S, m.cost) }));
    const drinks = Object.entries(R.ELIXIRS).map(([k, x]) => ({ ...dish(pic('i_Honey', 0, 0, 16, 16, 40), `${x.name} <u>${S.elixir[k]}</u>`, x.info, x.cost(S.elixir[k]), 'Brauen', !R.can(S, x.cost(S.elixir[k])), () => { const cost = x.cost(S.elixir[k]), ok = R.brew(S, k); done(ok); if (ok) earn('koch', worth(cost)); }), can: R.can(S, x.cost(S.elixir[k])) }));
    const cards = l => grid(l.map(t => ({ ...t, html: t.can ? t.html.replace('class="tile ', 'class="tile can ') : t.html })));
    return `<h2>Küche</h2>${btn('🧪 Kochlabor: neue Rezepte entdecken', () => deep.lab(), 'wide violet')}<h3>Gerichte für die nächste Jagd</h3>${S.meal ? `<p class="good">Gegessen wird: <b>${R.MEALS[S.meal].name}</b></p>` : ''}${cards(meals)}<h3>Tränke – wirken für immer</h3>${cards(drinks)}`;
  }),
  schmiede: () => ui.smithy(),
  laden: () => open(() => `<h2>Samenhändler</h2>${btn('🌷 Hof schmücken', () => ui.decoShop(), 'wide violet')}<p>„Frisch gesammelt!“ Die gewählte Saat wird als nächstes gesät.</p>${row('<span class="orb">◆</span>', 'Fangsteine ×5', `du hast ${S.stones}`, btn(`Kaufen<br>40 ${coin()}`, () => { const ok = S.gold >= 40; if (ok) { S.gold -= 40; S.stones += 5; } done(ok); }, 'buy', S.gold < 40))}${Object.entries(R.CROPS).map(([k, c]) => { const ok = R.seedOpen(S, k); return `<div class="row ${S.seed === k ? 'on' : ''}">${cropPic(k, 30)}<div><b>${ok ? c.name : '🔒 ' + c.name}</b><small>${ok ? `reift nach ${c.days} Jagd${c.days > 1 ? 'en' : ''} · du hast ${S.seeds[k]}` : `Besiege den Boss im ${R.REGIONS[c.region - 1].name}`}</small>${ok && S.seed !== k ? btn('Diese säen', () => { S.seed = k; done(true); }, 'link') : ''}</div>${btn(`Kaufen<br>${c.price} ${coin()}`, () => done(R.buySeed(S, k)), 'buy', !ok || S.gold < c.price)}</div>`; }).join('')}`),
  tor: () => open(gate),
};

function pause() {
  if (!H || H.over || H.offer || H.shop) return; paused = true; drag.on = false;
  open(() => `<div class="hx night"></div><h2>Pause</h2><p>Welle ${H.wave} von ${WAVES}. Heimkehren rettet 70 % deiner Beute.</p>${btn('Weiter kämpfen', () => { paused = false; close(); }, 'wide go')}${btn('Charakter ansehen', () => { close(); huntUi.character(H, () => pause()); }, 'wide violet')}${btn(muted ? '🔇 Ton ist aus' : '🔊 Ton ist an', () => { muted = !muted; localStorage.setItem(KEY + '-mute', muted ? '1' : '0'); tune(musicName); refresh(); }, 'wide')}${btn('Heimkehren', () => finish(true), 'wide')}`, true);
}
function finish(quit = false) {
  const h = H; H = null; paused = false;
  const res = R.finishHunt(S, { region: h.region, won: h.won, quit, gold: h.gold, seeds: h.seeds, kills: h.kills, time: h.time, bonus: W.bonus(S).gold }); X.expedition(S); save();
  const news = [];
  for (const c of h.caught) { const x = M.addPet(S, c.id, c.shiny); S.stats.caught++; news.push(x.dupe ? `${M.SPECIES[c.id].names[0]} doppelt: +25 Erfahrung` : `<b>Neu im Mondlingbuch: ${M.SPECIES[c.id].names[0]}${c.shiny ? ' ✨' : ''}</b>`); }
  for (const p of h.pets) { const x = M.giveXp(S, p.id, Math.round(h.kills / 12) + (h.won ? 15 : 0)); if (x.to > x.from) news.push(x.evolved ? `<b>${M.SPECIES[p.id].names[0]} entwickelt sich zu ${M.petName(p.id, x.to)}!</b>` : `${M.petName(p.id, x.to)} erreicht Stufe ${x.to}`); }
  if (h.won) { S.stones += 3; news.push('+3 Fangsteine'); }
  if (h.won || (!quit && h.kills > 120 && Math.random() < .35)) { const it = XT.drop(S, h.region, h.won ? .08 : 0); news.push(`Beute: <b style="color:${XT.RARITY[it.rar].color}">${XT.RARITY[it.rar].name}: ${it.name}</b>`); }
  save();
  document.body.classList.remove('hunting'); $('catch').hidden = true; tune('farm'); sound(h.won ? 'win' : quit ? 'click' : 'over', .7);
  hero.x = 144; hero.y = 96; hero.to = null; hud();
  const got = Object.entries(res.seeds).map(([k, n]) => `<i>${cropPic(k)}+${n}</i>`).join('');
  open(() => `<div class="hx night"></div><h2 class="${h.won ? 'gold' : ''}">${h.won ? 'Sieg!' : quit ? 'Heimgekehrt' : 'Niedergestreckt'}</h2>
    <p>${Math.floor(h.time / 60)}:${String(Math.floor(h.time % 60)).padStart(2, '0')} überlebt · ${h.kills} Gegner · Stufe ${h.level}</p>
    <p class="big">+${res.gold} ${coin()}</p><p class="cost center">${got}</p>
    ${res.first ? `<p class="good"><b>Neu freigeschaltet:</b> ${h.region < R.REGIONS.length - 1 ? R.REGIONS[h.region + 1].name + (h.region < 2 ? ' und neue Saat beim Händler' : '') : 'alle Gebiete bezwungen – jetzt warten die Sterne-Ränge'}</p>` : ''}
    ${news.map(n => `<p class="good">${n}</p>`).join('')}
    <p>Ein neuer Tag bricht an – deine gegossenen Pflanzen sind gewachsen.</p>${btn('Zum Hof', close, 'wide go')}`, true);
}

function toast(s) { const d = document.createElement('div'); d.textContent = s; $('toast').replaceChildren(d); setTimeout(() => d.remove(), 3200); }
function banner(s) { const b = $('banner'); b.textContent = s; b.classList.remove('run'); void b.offsetWidth; b.classList.add('run'); }
function claimQuest() { const q = R.claim(S); if (!q) return; sound('win', .6); save(); banner(`Ziel erreicht: +${q.gold} Gold`); hud(); }
let hudKey = '';
function hud() {
  if (H) {
    const w = H.wild && !H.throwing && Math.hypot(H.wild.x - H.x, H.wild.y - H.y) < 110 ? H.wild : null;
    $('catch').hidden = !w;
    if (w) $('catch').innerHTML = `Fangen ${Math.round(M.catchChance(w, w.rare) * 100)} %<small>${S.stones} Fangsteine</small>`;
    const left = Math.max(0, Math.ceil(H.left)), bp = H.boss ? Math.max(0, H.boss.hp / H.boss.max) : 0;
    const key = [H.wave, H.level, Math.floor(H.xp), H.coins, H.gold, left, Math.ceil(H.hp), H.max, bp.toFixed(3)].join();
    if (key === hudKey) return; hudKey = key;
    $('xp').style.width = Math.min(100, H.xp / H.need * 100) + '%';
    $('hp').style.width = Math.max(0, H.hp / H.max * 100) + '%';
    $('hptext').textContent = `${Math.max(0, Math.ceil(H.hp))} / ${H.max}`;
    $('lvl').textContent = H.level;
    $('wave').textContent = `Welle ${H.wave}/${WAVES}`;
    $('time').textContent = H.boss ? 'BOSS' : left;
    $('time').classList.toggle('low', !H.boss && left <= 5);
    $('stats').innerHTML = `<span class="pill"><img class="px" src="a/st_shard.png" width="14" height="14" alt="">${H.coins}</span><span class="pill">${coin()}${H.gold}</span>`;
    $('bossbar').hidden = !H.boss || H.won; if (H.boss) $('bosshp').style.width = bp * 100 + '%';
    return;
  }
  hudKey = '';
  const q = R.quest(S), ready = q.have >= q.need;
  $('gold').innerHTML = `${coin()} <b>${S.gold}</b>`;
  $('inv').innerHTML = Object.keys(R.CROPS).filter(k => R.seedOpen(S, k)).map(k => `<i>${cropPic(k, 18)}${S.crops[k]}</i>`).join('');
  $('quest').className = ready ? 'wood ready' : 'wood';
  $('quest').innerHTML = `<div><small>${ready ? 'Belohnung abholen!' : 'Ziel'}</small><b>${q.text}</b></div><em>${ready ? `+${q.gold} ${coin()}` : `${q.have}/${q.need}`}</em><u style="width:${q.have / q.need * 100}%"></u>`;
  const won = X.newAwards(S); if (won.length) { save(); setTimeout(() => { sound('win', .5); banner(`🏆 ${won[0]}${won.length > 1 ? ` +${won.length - 1}` : ''}`); }, 50); }
  const lv = T.level(S); if (lv > S.seen) { S.seen = lv; save(); setTimeout(() => { sound('win', .5); banner(`Level ${lv}!`); }, 80); }
  W.setSeason(DP.season(S).els);
  $('awards').textContent = `${DP.season(S).icon}${X.WEATHER[X.weather(S)].icon}${lv}`;
  $('seeds').innerHTML = Object.keys(R.CROPS).filter(k => R.seedOpen(S, k)).map(k => `<button data-seed="${k}" class="${S.seed === k ? 'on' : ''}">${cropPic(k, 28)}<span>${S.seeds[k]}</span></button>`).join('');
}
$('quest').addEventListener('click', claimQuest);
// schon beim Berühren auswählen: auf dem iPhone geht ein Klick sonst leicht verloren
$('seeds').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-seed]'); if (!b) return;
  e.preventDefault(); S.seed = b.dataset.seed; sound('click', .3); save(); hud();
  $('toast').replaceChildren(); toast(S.seeds[S.seed] > 0 ? `${R.CROPS[S.seed].name} gewählt – tippe auf ein leeres Beet.` : `Keine Saat für ${R.CROPS[S.seed].name}. Der Samenhändler verkauft welche.`);
});
$('pause').addEventListener('click', pause);
$('catch').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (H && !paused && !H.catch() && S.stones < 1) toast('Keine Fangsteine mehr. Der Samenhändler verkauft welche.'); });
$('go').addEventListener('click', () => { if (!H) walk(144, 88, () => SHEETS.tor()); });
$('backup').addEventListener('click', () => { if (!H) { sound('click'); backupSheet(); } });
$('awards').addEventListener('click', () => { if (!H) { sound('click'); more.awards(); } });
$('home').addEventListener('click', () => { if (!H) walk(44, 90, goHome); });

// ---------- Takt ----------
let prev = performance.now(), gotKey = '';
function frame(t) {
  const dt = Math.min(.05, (t - prev) / 1000); prev = t;
  if (!window.hold) step(dt, t / 1000);
  requestAnimationFrame(frame);
}
function step(dt, now) {
  if (fishing) { const n = $('needle'); fishing.t += dt; if (n) n.style.left = Math.abs((fishing.t * fishing.speed) % 2 - 1) * 100 + '%'; }
  if (scene.exploring && !scene.exploring.custom && !H) { const k = JSON.stringify(scene.exploring.got) + S.tool + (scene.exploring.zone?.key || ''); if (k !== gotKey) { gotKey = k; exploreBar(); } }
  if (H) {
    if (!paused) {
      let dx = 0, dy = 0;
      if (drag.on) { dx = (drag.x - drag.ox) / 30; dy = (drag.y - drag.oy) / 30; }
      dx += (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0); dy += (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
      H.update(dt, dx, dy);
    }
    drawHunt(dt, now); hud();
    if (H.over) finish(); else if (H.offer && !current) huntUi.level(H); else if (H.shop && !current) huntUi.shop(H);
  } else {
    stepFarm(dt);
    if (scene.exploring || scene.inHouse) {
      if (scene.exploring) {
        let dx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), dy = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
        if (drag.on && drag.moved) { dx += (drag.x - drag.ox) / 30; dy += (drag.y - drag.oy) / 30; }
        scene.exploring.moving = $('sheet').hidden && scene.steer(dx, dy, dt);
      }
      scene.draw(dt, now);
      if (scene.exploring && drag.on && drag.moved) drawStick();
      for (const p of particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt; g.fillStyle = p.c; g.fillRect(p.x, p.y, 2, 2); }
      for (const f of floats) { f.t += dt; text(f.s, f.x, f.y - f.t * 18, f.c, 8); }
      particles.splice(0, particles.length, ...particles.filter(p => p.t < .6)); floats.splice(0, floats.length, ...floats.filter(f => f.t < 1));
    } else if (town.id) { town.tick(dt); town.draw(now); } else drawFarm(dt, now);
  }
}

function chooseStarter() {
  open(() => `<h2 class="gold">Wähle deinen Mondling</h2><p>Es kämpft an deiner Seite. Weitere fängst du in der Wildnis mit Fangsteinen.</p>${M.STARTERS.map(id => btn(row(mpic(id, 1, 52), `${M.SPECIES[id].names[0]} ${badge(id)}`, `${M.STYLES[M.SPECIES[id].style]} · wird zu ${M.SPECIES[id].names[1]}`, ''), () => { M.addPet(S, id); save(); sound('win'); close(); hud(); toast('Besuche deinen Mondlingstall unten links, oder säe auf einem Beet.'); }, 'card')).join('')}${restoreLink(chooseStarter)}`, true);
}
const more = initMore({ story: (k, again) => deep.story(k, again), S, open, close, btn, row, refresh, save, hud, sound, toast, banner, pic, mpic, badge, cropPic, coin, resPic, resName, need, $, stall: () => SHEETS.stall(), level: () => T.level(S), toNext: () => T.xpFor(T.level(S) + 1) - T.xp(S) });
const town = initTown({ goFarm: (x, y) => { leave(); Object.assign(hero, { x, y, face: 1 }); }, farmBottom: [96, FH - 40], S, open, close, btn, row, refresh, save, hud, sound, toast, banner, pic, mpic, need, $, g, img, tile, sprite, shadow, text, drawHero, ground, hero, walk, setMode, sky, camera: (w, h) => [...farmCam(w, h), K] });
scene = initScenes({ S, g, img, tile, sprite, shadow, text, drawHero, ground, hero, sound, toast, float, burst, save, hud, view: { world: viewBox, room: viewRoom }, walk, meet, fish, workbench, rest, leave, houseBar, legendAppears, sky, cave: () => more.cave() });
load().then(() => {
  $('load').remove(); musicName = 'farm'; hud(); requestAnimationFrame(frame);
  save();
  const intro = () => open(() => `<h2 class="gold">Mondhof</h2><p>Du hast einen alten Hof am Rand der Wildnis geerbt, in der wilde Mondlinge leben.</p><p><b>Fang sie</b>, zieh sie groß und kämpft gemeinsam gegen die Horden.<br><b>Bestell dein Feld</b> – deine Ernte füttert dich und dein Team.</p>${btn('Los geht’s', () => { close(); chooseStarter(); }, 'wide go')}${restoreLink(intro)}`, true);
  if (isNew) intro();
  else if (!S.team.length) chooseStarter();
}).catch(n => { $('load').textContent = 'Laden fehlgeschlagen. Bitte neu öffnen.'; console.error(n); });
// Alles für unterwegs speichern und einmal Bescheid sagen
navigator.serviceWorker?.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { if (!localStorage.getItem(KEY + '-offline')) { localStorage.setItem(KEY + '-offline', '1'); toast('✓ Gespeichert: Mondhof läuft jetzt auch ohne Internet.'); } }).catch(() => {});
const huntUi = initHuntUi({ open, close, btn, refresh, sound, wpic, tpic: (n, size) => pic('m_' + n, 0, 0, 16, 16, size), hero: () => pic('hero', 0, 0, 16, 16, 56), hud: () => hud() });
const ui = initExtras({ resPic, resName, weapons: weaponGrid, earn, S, open, close, btn, row, refresh, save, hud, sound, toast, banner, pic, mpic, coin, $, g, img, sprite, shadow, W, M, R, XT, X, roadFree: (x, y) => !solids().some(([a, b, c, d]) => x > a - 8 && x < c + 8 && y > b && y < d + 8) && !(x > 68 && x < 124) && !(x > 24 && x < 176 && y > 164 && y < 262) && y > 34 && y < FH - 40 && x > 10 && x < FW - 10,
  fight: (foe, id) => { battle = W.startMatch(S, foe, id); close(); fightSheet(); } });
const deep = initDepth({ playerLevel: () => T.level(S), S, open, close, btn, row, refresh, save, hud, sound, toast, banner, coin, mpic, resPic, resName, cropPic, cropName: k => R.CROPS[k].name, W, M, XT, X, earn,
  stall: () => SHEETS.stall(), fight: B => { battle = B; fightSheet(); } });
const bounty = BO.initBounty({ S, open, close, btn, row, refresh, save, hud, sound, toast, coin, mpic, roam: () => startRoam() });
const adv = initAdventure({ S, g, img, sprite, shadow, text, drawHero, hero, view: { room: viewRoom }, walk, meet, toast, banner, sound, save, hud, open, close, btn, row, refresh, coin, mpic, setMode, scene: () => scene });
const blood = initBlood({ S, open, close, btn, row, refresh, save, hud, sound, toast, coin, mpic, fight: B => { battle = B; fightSheet(); } });
window.game = { blood, adv, ui, XT, WL, startRoam, mapSheet, mountSheet, Ar, areaSheet, bookSheet, T, town, X, more, leave, W, scene: () => scene, goHome, startExplore, workbench, fish, meet, M, chooseStarter, R, get S() { return S; }, get H() { return H; }, hunt, finish, sheets: SHEETS, step, tap: farmTap, hero, save, hud, close };

setTimeout(() => { if (deep.waiting()) toast('🧭 Deine Mondlinge haben etwas gesammelt (Stall → Aufgaben).'); }, 3000);
