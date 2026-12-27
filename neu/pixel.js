// Die Welt draußen und die Bunker als Pixel Art. Regeln und Wege bleiben in game.js, hier wird nur gemalt.
import { ART } from './cellar.js';

const rand = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const hash = (x, z) => Math.abs(Math.round(x * 73.1 + z * 311.7)) % 9973;
const OUT = '#24140d';

// Ein Bild malen, mit dunkler Kontur versehen und merken. Anker: unten in der Mitte
const cache = {};
function sprite(key, w, h, paint) {
  if (cache[key]) return cache[key];
  const raw = document.createElement('canvas'); raw.width = w + 2; raw.height = h + 2; const c = raw.getContext('2d');
  paint((col, x, y, pw = 1, ph = 1) => { c.fillStyle = col; c.fillRect(Math.round(x) + 1, Math.round(y) + 1, Math.round(pw), Math.round(ph)); });
  const out = document.createElement('canvas'); out.width = w + 2; out.height = h + 2; const d = out.getContext('2d');
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) d.drawImage(raw, dx, dy);
  d.globalCompositeOperation = 'source-in'; d.fillStyle = OUT; d.fillRect(0, 0, w + 2, h + 2); d.globalCompositeOperation = 'source-over'; d.drawImage(raw, 0, 0);
  return cache[key] = out;
}
// Möbel aus dem Keller, zugeschnitten
function furniture(k) {
  if (cache['f' + k]) return cache['f' + k];
  let l = 99, t = 99, r = -99, b = -99; ART[k]((c, x, y, w, h) => { l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + w); b = Math.max(b, y + h); });
  return sprite('f' + k, r - l, b - t, p => ART[k]((c, x, y, w, h) => p(c, x - l, y - t, w, h)));
}
// runde Formen aus Zeilen
function disc(p, c, cx, cy, rx, ry) { for (let y = -ry; y <= ry; y++) { const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry + .5))); p(c, cx - half, cy + y, half * 2 + 1, 1); } }

// ---------- Gebäude ----------
const LOOK = {
  haus: { wall: ['#b5654a', '#c99a62', '#7f97a8'], roof: ['#6a3b34', '#4a4a58', '#5a6a48'] },
  laden: { wall: ['#c9a86a', '#8aa89a'], roof: ['#575058', '#6a5040'] },
  werkhalle: { wall: ['#8d949c', '#9a9284'], roof: ['#5c636c', '#6a6258'] },
  huette: { wall: ['#8a5a34', '#7a4e30'], roof: ['#4a6a38', '#5a4030'] },
  scheune: { wall: ['#a8453a', '#9a5a34'], roof: ['#4a3a34', '#5a5a60'] },
  tresor: { wall: ['#9a9a92'], roof: ['#565a58'] },
};
function building(type, w, d, v) {
  const look = LOOK[type] || LOOK.haus, wall = look.wall[v % look.wall.length], roof = look.roof[(v >> 2) % look.roof.length];
  const W = Math.round(w), wallH = Math.round(Math.min(46, d * .5)), roofH = Math.round(d * .72), H = wallH + roofH;
  return sprite(`h${type}${W}x${H}-${v % 24}`, W, H, p => {
    const r = rand(v + 3);
    p(roof, 0, 0, W, roofH); for (let y = 3; y < roofH; y += 5) { p('#00000038', 0, y, W, 1); for (let x = (y % 10) / 2 | 0; x < W; x += 8) p('#00000028', x, y - 3, 1, 3); }
    p('#ffffff30', 0, 0, W, 2); p('#00000050', 0, roofH - 3, W, 3);
    for (let i = 0; i < 5; i++) p(['#00000055', '#5c7a34'][i % 2], 2 + r() * (W - 12), 3 + r() * (roofH - 12), 3 + r() * 7, 2 + r() * 4);
    p('#8a8f94', W * .68, roofH * .2, 9, 8); p('#44484e', W * .68 + 2, roofH * .2 + 2, 5, 3);
    p(wall, 0, roofH, W, wallH); p('#00000028', 0, roofH, W, 4);
    if (type === 'haus' || type === 'laden') for (let y = roofH + 6; y < H - 2; y += 4) for (let x = (y / 4 % 2) * 5; x < W; x += 10) p('#00000022', x, y, 4, 1);
    else for (let x = 4; x < W; x += 6) p('#00000030', x, roofH + 4, 1, wallH - 4);
    const door = type === 'werkhalle' || type === 'scheune' ? 26 : 12, dx = Math.round(W / 2 - door / 2), dh = Math.min(wallH - 6, 22);
    p(type === 'tresor' ? '#c4ccd4' : '#3a2416', dx, H - dh, door, dh); p('#00000040', dx + door / 2, H - dh, 1, dh); p('#e8c46a', dx + door - 4, H - dh / 2, 2, 2);
    for (let x = 6; x + 12 < W; x += 18) { if (x + 14 > dx && x < dx + door + 2) continue; const y = roofH + 8, k = r(); p('#e8e2d0', x, y, 12, 11); p(k < .3 ? '#141418' : '#5a86a0', x + 1, y + 1, 10, 9); p('#e8e2d0', x + 6, y + 1, 1, 9); if (k < .3) { p('#8a5a34', x, y + 3, 12, 2); p('#8a5a34', x + 1, y + 7, 11, 2); } else p('#bfe0ee', x + 2, y + 2, 2, 3); }
    if (type === 'laden') for (let x = 2; x < W - 2; x += 6) { p(x % 12 < 6 ? '#c8503f' : '#f0e6d0', x, roofH + 3, 6, 6); }
    p('#4a7a30', 1, H - 4, 8, 4); p('#5c8f38', W - 11, H - 3, 9, 3);
  });
}

// ---------- Dinge in der Welt ----------
function pine(v) { return sprite('pine' + v, 30, 48, p => { const c = [['#2f6038', '#44804a'], ['#38682f', '#52883c'], ['#2a5844', '#3c7658']][v]; p('#5a3a24', 13, 38, 5, 10); for (let k = 0; k < 4; k++) { const top = 2 + k * 8, half = 6 + k * 3; for (let y = 0; y < 14; y++) { const h = Math.round(half * (y + 2) / 15); p(y > 11 ? '#1f3f28' : c[0], 15 - h, top + y, h * 2 + 1, 1); p(c[1], 15 - h, top + y, Math.max(1, h - 1), 1); } } }); }
function oak(v) { return sprite('oak' + v, 36, 42, p => { const c = [['#4f7a2e', '#6c9a3c', '#8ab84c'], ['#6a7a2c', '#8c9a38', '#b0b848'], ['#3f6c34', '#589044', '#74ac54']][v]; p('#6a4428', 15, 26, 6, 16); disc(p, c[0], 18, 17, 16, 13); disc(p, c[1], 15, 13, 11, 9); disc(p, c[2], 12, 9, 6, 4); const r = rand(v + 4); for (let i = 0; i < 24; i++) p(r() < .5 ? c[0] : c[2], 6 + r() * 24, 7 + r() * 20, 2, 1); }); }
const CARS = ['#c8503f', '#4a7fb8', '#e0ad3f', '#e8e4dc', '#6a9a70'];
const car = v => sprite('car' + v, 34, 24, p => { const c = CARS[v]; p(c, 2, 9, 30, 10); p(c, 8, 2, 18, 8); p('#ffffff40', 9, 3, 16, 1); p('#2a3a48', 10, 4, 6, 6); p('#2a3a48', 18, 4, 6, 6); p('#9ac8dc', 11, 5, 2, 3); p('#9ac8dc', 19, 5, 2, 3); p('#00000040', 2, 16, 30, 3); for (const x of [5, 23]) { p('#1a1a1e', x, 16, 7, 8); p('#8a8f94', x + 2, 18, 3, 3); } p('#ffe9a0', 30, 11, 2, 3); p('#8a2a20', 2, 11, 2, 3); p('#7a5030', 14, 13, 4, 2); });
const THINGS = {
  box: v => sprite('box' + v, 14, 14, p => { p('#b8864e', 0, 3, 14, 11); p('#d4a468', 0, 0, 14, 4); p('#8a5c30', 6, 0, 2, 14); p('#00000030', 0, 12, 14, 2); if (v % 2) p('#f0e0b0', 2, 7, 4, 3); }),
  trash: () => sprite('trash', 16, 13, p => { disc(p, '#4a5058', 6, 8, 5, 4); disc(p, '#5c646e', 11, 9, 4, 3); p('#8a929c', 4, 4, 2, 2); p('#e8e2d0', 1, 11, 4, 2); }),
  dumpster: () => sprite('dump', 28, 20, p => { p('#3f7a4c', 0, 6, 28, 12); p('#56996a', 0, 2, 28, 5); p('#00000040', 9, 7, 1, 10); p('#00000040', 19, 7, 1, 10); p('#1a1a1e', 2, 17, 4, 3); p('#1a1a1e', 22, 17, 4, 3); p('#7a5030', 4, 11, 5, 3); }),
  car: v => car(v % 5),
  hydrant: () => sprite('hyd', 9, 14, p => { p('#c8503f', 2, 2, 5, 12); p('#e8786a', 2, 2, 2, 12); p('#c8503f', 0, 6, 9, 3); p('#8a2a20', 1, 12, 7, 2); p('#8a2a20', 3, 0, 3, 2); }),
  tree: () => sprite('dead', 28, 42, p => { p('#5a3a28', 12, 8, 5, 34); p('#7a5236', 12, 8, 2, 34); for (let i = 0; i < 9; i++) { p('#5a3a28', 12 - i, 22 - i, 3, 2); p('#5a3a28', 15 + i, 17 - i, 3, 2); } p('#5a3a28', 14, 0, 2, 9); p('#5a3a28', 3, 8, 2, 7); p('#5a3a28', 24, 4, 2, 7); }),
  bush: () => sprite('bush', 20, 16, p => { disc(p, '#4f7a2e', 10, 9, 9, 6); disc(p, '#6c9a3c', 8, 7, 6, 4); for (const [x, y] of [[4, 7], [9, 4], [13, 9], [7, 11], [15, 6]]) { p('#d8433a', x, y, 2, 2); p('#ff9a8a', x, y); } }),
  stapel: () => sprite('stapel', 28, 20, p => { for (const [x, y] of [[0, 12], [9, 12], [18, 12], [4, 5], [13, 5], [9, -1]]) { disc(p, '#8a5a34', x + 4, y + 4, 4, 4); disc(p, '#d9ab72', x + 4, y + 4, 2, 2); p('#8a5a34', x + 4, y + 4); } }),
  pilze: () => sprite('pilze', 20, 16, p => { for (const [x, y, c] of [[1, 6, '#c8452f'], [9, 2, '#d9872f'], [12, 9, '#c8452f']]) { p('#f0e8d0', x + 2, y + 4, 3, 5); disc(p, c, x + 3, y + 3, 4, 2); p('#ffffff', x + 1, y + 2); p('#ffffff', x + 5, y + 3); } }),
  acker: () => sprite('acker', 36, 30, p => { p('#8a6438', 0, 6, 36, 24); for (let y = 9; y < 30; y += 6) p('#6a4828', 0, y, 36, 2); for (let y = 4; y < 26; y += 7) for (let x = 3; x < 34; x += 6) { p('#c9a43c', x, y, 1, 7); p('#f0d25a', x - 1, y - 2, 3, 4); } }),
  fass: () => sprite('fass', 12, 17, p => { p('#3f7a6a', 0, 1, 12, 15); p('#58a08c', 2, 1, 3, 15); for (const y of [0, 5, 11, 15]) p('#d09a30', 0, y, 12, 2); }),
  boot: () => sprite('boot', 34, 30, p => { p('#8a3f30', 2, 14, 30, 10); p('#8a3f30', 6, 24, 22, 4); p('#c9b48a', 4, 14, 26, 3); p('#5a3a24', 16, 0, 2, 16); p('#e8ddc4', 18, 2, 10, 9); p('#00000040', 8, 19, 18, 2); }),
  fisch: () => sprite('steg', 26, 30, p => { p('#9a7446', 4, 8, 16, 22); for (let y = 11; y < 30; y += 4) p('#6a4c2c', 4, y, 16, 1); for (const x of [2, 20]) { p('#5a3a24', x, 8, 3, 6); p('#5a3a24', x, 24, 3, 6); } p('#c9a36b', 17, 2, 1, 16); p('#c9a36b', 18, 1, 6, 1); p('#e8e8e8', 23, 2, 1, 9); p('#3f6f8f', 6, 12, 6, 7); }),
  ufer: () => sprite('ufer', 22, 22, p => { for (let i = 0; i < 7; i++) { const x = 1 + i * 3, h = 12 + (i * 5) % 9; p('#6c8a38', x, 22 - h, 2, h); if (i % 2) p('#6a4428', x - 1, 22 - h, 3, 6); } }),
  reed: () => sprite('reed', 12, 16, p => { for (let i = 0; i < 5; i++) p(i % 2 ? '#8c9a44' : '#a8b454', i * 2 + 1, 3 + (i * 7) % 6, 1, 13 - (i * 7) % 6); }),
  rock: v => sprite('rock' + v % 3, 16, 11, p => { disc(p, '#8a8478', 8, 6, 7 - v % 3, 4); disc(p, '#aaa498', 6, 4, 3, 2); }),
  brunnen: () => sprite('brunnen', 24, 30, p => { for (const x of [2, 20]) p('#5a3a24', x, 6, 3, 16); p('#8a3f30', 0, 2, 25, 6); p('#a8503c', 0, 2, 25, 2); disc(p, '#9a948a', 12, 23, 11, 6); disc(p, '#2f6f86', 12, 22, 7, 3); p('#c9a36b', 12, 8, 1, 12); }),
  fracht: v => sprite('cargo' + v % 3, 48, 30, p => { const c = ['#a8503c', '#3f6f9a', '#6a8a50'][v % 3]; p(c, 0, 8, 48, 22); p('#ffffff30', 0, 2, 48, 7); p(c, 0, 4, 48, 5); for (let x = 3; x < 46; x += 5) p('#00000038', x, 10, 2, 18); p('#f0e0b0', 18, 14, 12, 6); p('#7a5030', 36, 22, 7, 4); }),
  solar: () => sprite('solar', 34, 24, p => { p('#8a929c', 15, 14, 3, 10); p('#22344f', 0, 2, 34, 15); for (let x = 1; x < 34; x += 8) { p('#3a5a88', x, 3, 7, 6); p('#3a5a88', x, 10, 7, 6); p('#8ab4e0', x + 1, 4, 2, 2); } }),
  streetlight: () => sprite('lamp', 12, 40, p => { p('#5a6068', 4, 4, 3, 36); p('#5a6068', 4, 2, 8, 3); p('#ffe08a', 8, 5, 4, 3); }),
  bench: () => sprite('bench', 22, 12, p => { p('#8a5a34', 0, 0, 22, 4); p('#b4773f', 0, 5, 22, 3); p('#3a3a40', 2, 8, 3, 4); p('#3a3a40', 17, 8, 3, 4); }),
  tank: () => sprite('silo', 44, 58, p => { p('#b9b2a2', 2, 14, 40, 44); p('#d8d2c2', 7, 14, 8, 44); p('#8e877a', 33, 14, 9, 44); for (let i = 0; i < 12; i++) p(i % 3 ? '#8a5b3c' : '#a8724c', 22 - i * 2, 2 + i, i * 4 + 1, 1); p('#8a3f30', 2, 30, 40, 5); p('#7a5030', 10, 46, 9, 6); }),
  chimney: () => sprite('chim', 30, 80, p => { p('#8d5340', 8, 6, 14, 66); p('#a8684e', 9, 6, 4, 66); for (let y = 10; y < 70; y += 5) p('#00000028', 8, y, 14, 1); p('#e8e0d0', 7, 14, 16, 7); p('#5a3428', 6, 2, 18, 5); p('#6f665a', 0, 68, 30, 12); }),
  mill: () => sprite('mill', 56, 74, p => { for (let y = 26; y < 74; y++) { const h = 10 + (y - 26) * .17; p('#c9b48a', 28 - h, y, h * 2, 1); } disc(p, '#8a3f30', 28, 26, 13, 7); p('#3a2416', 23, 58, 11, 16); for (let i = -24; i <= 24; i++) { p('#6a4428', 28 + i, 26 + i, 2, 2); p('#6a4428', 28 + i, 26 - i, 2, 2); if (Math.abs(i) > 6) { p('#efe6d0', 29 + i, 26 + i + 1, 4, 3); p('#efe6d0', 29 + i, 26 - i - 3, 4, 3); } } disc(p, '#4a3020', 28, 26, 3, 3); }),
};
const STATION = {
  zelt: () => sprite('zelt', 30, 24, p => { for (let y = 0; y < 22; y++) { const h = 2 + y * .6; p('#d9772f', 15 - h, y + 2, h * 2, 1); p('#f09a4a', 15 - h, y + 2, h * .7, 1); } for (let y = 10; y < 22; y++) p('#3a2416', 15 - (y - 9) * .45, y + 2, (y - 9) * .9, 1); p('#6a4428', 14, 0, 2, 4); }),
  filter: () => sprite('filter', 18, 28, p => { p('#4f8fb8', 2, 4, 14, 20); p('#7ab4d4', 4, 4, 3, 20); p('#dfe6ea', 3, 1, 12, 4); p('#6b4a2c', 0, 23, 18, 5); p('#b08040', 14, 16, 4, 3); }),
  werkbank: () => furniture('werk'),
  regen: () => sprite('regen', 16, 18, p => { p('#7a5a3a', 0, 3, 16, 15); p('#9a7650', 2, 3, 3, 15); disc(p, '#46b7e8', 8, 3, 7, 2); p('#4a4a50', 0, 7, 16, 2); p('#4a4a50', 0, 13, 16, 2); }),
  laterne: () => THINGS.streetlight(), bank: () => THINGS.bench(), baum: () => oak(0),
  beet: it => sprite('beet' + (it.g === undefined ? 'x' : Math.min(2, it.g)), 22, 24, p => { p('#8a5a34', 0, 6, 22, 18); p('#4a3020', 2, 8, 18, 14); if (it.g === undefined) return; const g = Math.min(2, it.g); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const X = 4 + x * 6, Y = 10 + y * 5; p('#57b847', X, Y - 2 - g * 2, 2, 3 + g * 2); p('#8ad86a', X - 1, Y - 2 - g * 2, 4, 1 + g); if (g === 2) p('#e8503f', X, Y - 6, 2, 2); } }),
};
const WALLC = [null, ['#8a5a34', '#b4804c', 14], ['#7a4a2a', '#a06a3c', 18], ['#77818c', '#a4aeb8', 20], ['#a29e92', '#cbc7ba', 23], ['#5e6a7a', '#8e9cb0', 26]];

// ---------- Figur ----------
const BODY = ['....hhhh....', '...hhhhhh...', '..hhhhhhhh..', '..hsssssh...', '..hseseshh..', '...sssss....', '...ggggg....', '..gGgggGg...', '.sGgggggGs..', '.s.ggggg.s..', '...bbbbb....'];
const INK = { h: '#8a4a28', s: '#f0b890', e: '#2a1a14', g: '#3f8a5a', G: '#2f6a46', b: '#5a3a24', p: '#46557a', o: '#2a1a14' };
const figure = (frame, left) => sprite(`me${frame}${left}`, 13, 15, p => [...BODY, ...(frame === 1 ? ['..pp...pp...', '..pp...pp...', '..oo...oo...'] : frame === 2 ? ['....ppp.....', '....ppp.....', '....ooo.....'] : ['...pp.pp....', '...pp.pp....', '...oo.oo....'])].forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') p(INK[ch], left ? 12 - i : i, j); })));

export function initPixel({ R, ZONES, $, layout }) {
  const el = document.createElement('canvas'); el.id = 'world'; $('c').after(el);
  const out = el.getContext('2d'), buf = document.createElement('canvas'), g = buf.getContext('2d');
  let hits = [], t = 0, lastX = 0, lastZ = 0, left = false, moving = 0, tiles = new Map(), seed = null, night = 0;
  const px = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  // ---------- Boden: in Kacheln von 32 Metern, erst wenn man hinkommt ----------
  const T = 32, PPM = 12;
  const COL = { stadt: ['#8d9060', '#868958', '#979a68'], felder: ['#b7a552', '#ab9a4a', '#c4b25c'], wald: ['#52703a', '#496634', '#5d7c40'], see: ['#83a05a', '#789452', '#90ac64'], industrie: ['#918878', '#887f70', '#9c9382'] };
  function tile(cx, cz) {
    const key = cx + ',' + cz; let c = tiles.get(key); if (c) return c;
    const { zoneAt, lakeD, CITY } = layout, n = T * PPM; c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d');
    const r = rand(1000 + hash(cx * 19, cz * 7)), put = (col, x, y, w = 1, h = 1) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
    for (let y = 0; y < n; y += 4) for (let x = 0; x < n; x += 4) {
      const wx = cx * T + x / PPM, wz = cz * T + y / PPM, lake = lakeD(wx, wz), jx = wx + (r() - .5) * 5, jz = wz + (r() - .5) * 5;
      let col; if (lake < 1) col = lake < .72 ? '#2e6482' : lake < .97 ? '#3a7c98' : '#7ab4c0'; else if (lake < 1.13) col = r() < .5 ? '#d4c088' : '#c8b47c'; else { const set = COL[zoneAt(jx, jz)], k = r(); col = set[k < .7 ? 0 : k < .85 ? 1 : 2]; }
      put(col, x, y, 4, 4);
    }
    // Straßen
    const lines = []; for (const v of [-48, -16, 16, 48]) lines.push([v, -58, v, 58], [-58, v, 58, v]); lines.push([16, -200, 16, -55], [-16, 55, -16, 200], [-200, -16, -55, -16], [55, 16, 97, 16]);
    const road = (width, col, dash) => { for (const [ax, az, bx, bz] of lines) { const up = ax === bx, x = (Math.min(ax, bx) - (up ? width / 2 : 0) - cx * T) * PPM, y = (Math.min(az, bz) - (up ? 0 : width / 2) - cz * T) * PPM, w = (up ? width : Math.abs(bx - ax)) * PPM, h = (up ? Math.abs(bz - az) : width) * PPM; if (x > n || y > n || x + w < 0 || y + h < 0) continue; if (dash) { for (let d = 0; d < (up ? h : w); d += 40) up ? put(col, x, y + d, w, 20) : put(col, x + d, y, 20, h); } else put(col, x, y, w, h); } };
    road(8.4, '#a8a294'); road(8, '#bcb6a6'); road(6.2, '#56565e'); road(.25, '#e0cc70', true);
    // Büschel, Steine, Blumen, Risse
    for (let i = 0; i < 620; i++) {
      const x = r() * n | 0, y = r() * n | 0, wx = cx * T + x / PPM, wz = cz * T + y / PPM; if (lakeD(wx, wz) < 1.13) { if (lakeD(wx, wz) < .95 && i % 3 === 0) put('#8ac4d4', x, y, 6, 1); continue; }
      const on = q.getImageData(x, y, 1, 1).data; if (on[2] >= on[1]) { put(i % 4 ? '#00000030' : '#ffffff20', x, y, 2 + (i % 5), 1); continue; }
      const z = zoneAt(wx, wz), k = r();
      if (k < .82) { const dark = z === 'wald' ? '#35542a' : z === 'felder' ? '#8a7a30' : z === 'industrie' ? '#6a6450' : '#5c7030', light = z === 'felder' ? '#e0cc6a' : z === 'industrie' ? '#b0a890' : '#a8bc5c'; put(dark, x, y, 1, 4); put(dark, x + 2, y + 1, 1, 3); put(light, x + 1, y - 1, 1, 4); }
      else if (k < .93) { put('#6e6a60', x, y + 2, 4, 1); put('#b8b2a4', x, y, 3, 2); }
      else { const f = ['#f2d24a', '#f4f0e4', '#d890e8', '#e8784a'][i % 4]; put('#4f7030', x + 1, y + 2, 1, 3); put(f, x, y, 3, 2); }
    }
    tiles.set(key, c); if (tiles.size > 24) tiles.delete(tiles.keys().next().value);
    return c;
  }

  // ---------- Ein Bild ----------
  function frame(dt, v) {
    const { S, hero, denId, things, props, decor, spots, denSpots, path, plan, zoom } = v;
    t += dt; if (seed !== S.seed) { seed = S.seed; tiles = new Map(); }
    const dpr = Math.min(3, devicePixelRatio || 1), cw = Math.round(innerWidth * dpr), ch = Math.round(innerHeight * dpr);
    if (el.width !== cw || el.height !== ch) { el.width = cw; el.height = ch; }
    const inside = denId !== null, ppm = inside ? 22 : PPM, W = Math.round(v.view * ppm), H = Math.round(W * ch / cw);
    if (buf.width !== W || buf.height !== H) { buf.width = W; buf.height = H; }
    g.imageSmoothingEnabled = false;
    const ox = Math.round(W / 2 - v.cam.x * ppm), oy = Math.round(H / 2 - v.lift * H - v.cam.z * ppm), X = x => x * ppm + ox, Z = z => z * ppm + oy;
    hits = [];
    const list = []; // alles Stehende, von hinten nach vorne gemalt
    const add = (img, x, z, ref, flat) => { const sx = Math.round(X(x) - img.width / 2), sy = Math.round(Z(z) - img.height); if (sx > W || sy > H || sx + img.width < 0 || sy + img.height < 0) return; list.push({ img, sx, sy, z: flat ? -1e9 + z : z, ref }); };
    const moved = Math.hypot(hero.position.x - lastX, hero.position.z - lastZ); if (Math.abs(hero.position.x - lastX) > .005) left = hero.position.x < lastX; moving = moved > .005 ? .12 : moving - dt; lastX = hero.position.x; lastZ = hero.position.z;
    const me = figure(moving > 0 ? 1 + (t * 8 & 1) : 0, left);

    if (inside) {
      px('#17100b', 0, 0, W, H);
      const b = S.bunkers[denId], x0 = X(-4), y0 = Z(-4), size = 8 * ppm;
      px(OUT, x0 - 14, y0 - 62, size + 28, size + 74); px('#6f675c', x0 - 12, y0 - 60, size + 24, size + 70);
      px('#a89c8a', x0, y0 - 56, size, 56); for (let y = 0; y < 56; y += 10) for (let x = (y / 10 % 2) * 12; x < size; x += 24) px('#8c8070', x0 + x, y0 - 56 + y, 1, 10); for (let y = 10; y < 56; y += 10) px('#8c8070', x0, y0 - 56 + y, size, 1);
      px('#d89a3a', x0, y0 - 22, size, 3); px('#8a5b3c', x0, y0 - 48, size, 5);
      for (let a = 0; a < 8; a++) for (let c = 0; c < 8; c++) { px((a + c) % 2 ? '#8a7860' : '#93816a', X(a - 4), Z(c - 4), ppm, ppm); px('#00000025', X(a - 4), Z(c - 4), ppm, 1); px('#00000018', X(a - 4), Z(c - 4), 1, ppm); }
      // Leiter nach oben
      for (const d of [0, 14]) px('#e59a24', X(-3.9) + d, Z(1.2), 3, 48); for (let y = 4; y < 48; y += 8) px('#e59a24', X(-3.9), Z(1.2) + y, 17, 2); hits.push({ x: X(-4), y: Z(1.2), w: 26, h: 52, ref: denSpots.find(s => s.type === 'exit') });
      for (const s of denSpots) if (s.type === 'furn') {
        const k = s.f.k, key = { spind: 'schrank', regal: 'regal' }[k] || k; let img = furniture(key);
        if (s.f.r === 1 || s.f.r === 2) img = cache['m' + key] ||= (() => { const m = document.createElement('canvas'); m.width = img.width; m.height = img.height; const c = m.getContext('2d'); c.scale(-1, 1); c.drawImage(img, -img.width, 0); return m; })();
        add(img, s.x, s.z + (k === 'teppich' ? .7 : .45), s, k === 'teppich');
      }
      const stock = Object.entries(b.store).flatMap(([k, n]) => Array(Math.ceil(n / 3)).fill(k)).slice(0, 20), tone = { wasser: '#5fb8e0', essen: '#d9642f', holz: '#a96f3d', metall: '#b8c2cc', stoff: '#c65b6b', teile: '#e0a63a', dreck: '#8a6a3c', saat: '#c9a36b' };
      const shelf = b.furn.find(f => f.k === 'regal' || f.k === 'kiste');
      add(me, hero.position.x, hero.position.z + .2);
      list.sort((a, c) => a.z - c.z); for (const o of list) { g.drawImage(o.img, o.sx, o.sy); if (o.ref) hits.push({ x: o.sx, y: o.sy, w: o.img.width, h: o.img.height, ref: o.ref }); }
      if (shelf) stock.forEach((k, i) => { const x = X(shelf.x) - 24 + (i % 10) * 5, y = Z(shelf.z) + 14 + (i / 10 | 0) * 8; px(OUT, x - 1, y - 1, 6, 8); px(tone[k] || '#ccc', x, y, 4, 6); });
      for (const [lx, lz] of [[-2, -2], [2, 1]]) { const gr = g.createRadialGradient(X(lx), Z(lz), 4, X(lx), Z(lz), 90); gr.addColorStop(0, '#ffcf7a38'); gr.addColorStop(1, '#ffcf7a00'); g.fillStyle = gr; g.fillRect(X(lx) - 90, Z(lz) - 90, 180, 180); }
    } else {
      for (let cx = Math.floor(-ox / ppm / T); cx <= Math.floor((W - ox) / ppm / T); cx++) for (let cz = Math.floor(-oy / ppm / T); cz <= Math.floor((H - oy) / ppm / T); cz++) g.drawImage(tile(cx, cz), ox + cx * T * ppm, oy + cz * T * ppm);
      const near = (x, z) => Math.abs(X(x) - W / 2) < W / 2 + 60 && Z(z) > -60 && Z(z) < H + 90;
      // Glitzern auf dem See
      for (let i = 0; i < 40; i++) { const a = i * 2.4, q = .15 + (i % 8) * .1, wx = 135 + Math.cos(a) * 34 * q, wz = Math.sin(a) * 52 * q; if (near(wx, wz) && Math.sin(t * 2 + i) > .3) px('#d8f4f8', X(wx), Z(wz), 5, 1); }
      // Boden deiner Basis
      if (S.base) for (const k of R.region().inside) { const [i, j] = k.split(',').map(Number), x = X(i * 2 - 1), y = Z(j * 2 - 1); px('#a8885c', x, y, 2 * ppm, 2 * ppm); for (let a = 0; a < 24; a += 8) { px('#8a6c46', x, y + a, 24, 1); px('#8a6c46', x + (a % 16 ? 7 : 17), y + a, 1, 8); } }
      for (const o of props) if (near(o.x, o.z) && THINGS[o.key]) add(THINGS[o.key](hash(o.x, o.z)), o.x, o.z + .4);
      for (const d of decor) d.list.forEach(([x, z, sc], i) => { if (d.gone?.[i] || !near(x, z)) return; const q = hash(x, z) % 3; add(d.shape === 'pine' ? pine(q) : d.shape === 'oak' ? oak(q) : THINGS[d.shape](q), x, z + .4); });
      for (const o of things) {
        if (!o.g.visible || !near(o.x, o.z)) continue; const v2 = hash(o.x, o.z), house = o.w > 4 && LOOK[o.type];
        const img = house ? building(o.type, o.w * ppm, o.d * ppm, v2) : o.type === 'kiefer' ? pine(v2 % 3) : THINGS[o.type] ? THINGS[o.type](v2) : THINGS.box(v2);
        add(img, o.x, o.z + o.d / 2, o);
        if (S.looted[o.id] && house) list.at(-1) && (list.at(-1).done = true);
      }
      for (const s of spots) {
        if (!near(s.x, s.z)) continue;
        if (s.type === 'station') add((STATION[s.item.k] || THINGS.box)(s.item), s.x, s.z + .7, s);
        if (s.type === 'flag') add(sprite('flag' + (t * 3 & 1), 22, 36, p => { p('#8a6a40', 0, 30, 16, 6); p('#5a4632', 3, 0, 2, 32); p('#e8583a', 5, 1, 14, 9); p('#f0806a', 5, 1, 14, 2); p('#e8583a', 19, 2 + (t * 3 & 1), 3, 7); }), s.x, s.z + .4, s);
        if (s.type === 'bunker') add(sprite('bunker', 48, 34, p => { disc(p, '#8a8f86', 24, 22, 23, 12); p('#8a8f86', 1, 22, 47, 10); disc(p, '#a4a99e', 20, 14, 14, 6); p('#565c54', 14, 17, 20, 17); p('#20160e', 17, 20, 14, 14); p('#ffcf7a', 22, 13, 4, 3); p('#e59a24', 14, 16, 20, 2); p('#333333', 40, 2, 2, 18); p('#ff5a3a', 39, 0, 4, 4); }), s.x, s.z + 2.1, s);
        if (s.type === 'seg') {
          const w = S.base.walls[s.key]; if (!w) continue; const [i, j] = s.key.split(',').map(Number), has = (a, b) => S.base.walls[(i + a) + ',' + (j + b)] ? 1 : 0;
          const e = has(1, 0), we = has(-1, 0), so = has(0, 1), no = has(0, -1), [c1, c2, hgt] = WALLC[Math.min(5, w.l)];
          const img = sprite(`w${w.l}${w.g ? 'g' : ''}${e}${we}${so}${no}`, 24, 24 + hgt, p => {
            const stake = (x, y, h = hgt) => { p(c1, x, y - h, 6, h); p(c2, x, y - h, 2, h); p(c2, x + 1, y - h - 2, 4, 2); p('#00000040', x, y - 3, 6, 3); if (w.l >= 4) p('#e0a030', x, y - h + 3, 6, 2); };
            const base = 12 + hgt; // Feldmitte
            if (w.g) { const side = (so || no) && !(e || we); if (side) { stake(9, 6 + hgt, hgt + 4); stake(9, 24 + hgt, hgt + 4); p('#e0a030', 10, 2, 4, 20); } else { stake(0, base, hgt + 4); stake(18, base, hgt + 4); p('#e0a030', 0, base - hgt - 4, 24, 4); } return; }
            if (no) for (const y of [6, 11]) stake(9, y + hgt);
            if (we) for (const x of [0, 5]) stake(x, base);
            stake(9, base);
            if (e) for (const x of [13, 18]) stake(x, base);
            if (so) for (const y of [18, 24]) stake(9, y + hgt);
          });
          add(img, s.x, s.z + 1, s);
        }
      }
      for (const o of things) if (o.w > 4 && S.looted[o.id] && o.g.visible && near(o.x, o.z)) list.push({ img: sprite('done', 9, 9, p => { p('#5ee08a', 1, 4, 3, 3); p('#5ee08a', 3, 5, 3, 3); p('#5ee08a', 5, 1, 3, 5); }), sx: X(o.x) - 5, sy: Z(o.z - o.d / 2) - 10, z: 1e9 });
      add(me, hero.position.x, hero.position.z + .15);
      list.sort((a, b) => a.z - b.z);
      for (const o of list) {
        g.drawImage(o.img, o.sx, o.sy); if (o.ref) hits.push({ x: o.sx, y: o.sy, w: o.img.width, h: o.img.height, ref: o.ref });
      }
      // Du bleibst sichtbar, auch hinter Bäumen und Häusern
      g.globalAlpha = .4; g.drawImage(me, Math.round(X(hero.position.x) - me.width / 2), Math.round(Z(hero.position.z + .15) - me.height)); g.globalAlpha = 1;
      // Umrisse vor dem Gründen
      if (plan) { const cx = Math.round(hero.position.x / 2) * 2, cz = Math.round(hero.position.z / 2) * 2; for (const [half, col, fill] of [[5, '#ffd23a', true], [27, '#ffffff']]) { if (fill) px('#ffd23a30', X(cx - 5), Z(cz - 5), 10 * ppm, 10 * ppm); for (let a = -half * ppm; a < half * ppm; a += 20) { px(col, X(cx) + a, Z(cz - half), 12, 3); px(col, X(cx) + a, Z(cz + half), 12, 3); px(col, X(cx - half), Z(cz) + a, 3, 12); px(col, X(cx + half), Z(cz) + a, 3, 12); } } }
      // Abend und Wetter
      const e = R.EVENING / 100, now = (S.time || 0) / 100, k = Math.max(0, Math.min(1, (now - .35) / (e - .35))), dark = Math.max(0, Math.min(1, (now - e) / (.95 - e)));
      if (k > 0) px(`rgba(190,80,40,${(k * (1 - dark) * .22).toFixed(3)})`, 0, 0, W, H); if (dark > 0) px(`rgba(24,34,70,${(dark * .55).toFixed(3)})`, 0, 0, W, H);
      const zone = layout.zoneAt(hero.position.x, hero.position.z);
      if ((ZONES[zone].haz || R.evening()) && !R.sheltered(hero.position.x, hero.position.z)) for (let i = 0; i < 90; i++) { const x = ((i * 97 + t * (8 + i % 7)) % (W + 10)), y = ((i * 53 + t * (14 + i % 9)) % (H + 10)); px({ wald: '#c8ff4acc', see: '#ffffffcc', industrie: '#e2a8ffcc' }[zone] || '#cfd6de99', x, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    }
    if (path.length) { const [x, z] = path.at(-1), s = 4 + (t * 6 & 1); for (const [a, b] of [[-s, 0], [s - 2, 0], [0, -s], [0, s - 2]]) px('#ffd23a', X(x) + a, Z(z) + b, 3, 3); }
    out.imageSmoothingEnabled = false; out.clearRect(0, 0, cw, ch); out.drawImage(buf, 0, 0, W, H, 0, 0, cw, ch);
  }
  // Was liegt unter dem Finger? Das vorderste Bild gewinnt
  const pick = (x, y) => { const bx = x * buf.width / innerWidth, by = y * buf.height / innerHeight; for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (h.ref && bx >= h.x && bx <= h.x + h.w && by >= h.y && by <= h.y + h.h) return h.ref; } return null; };
  return { frame, pick };
}

// Die Menü-Symbole in grobe Pixel umrechnen
export function pixelIcons(ICON) {
  return Promise.all(Object.entries(ICON).map(([k, svg]) => new Promise(done => {
    const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 16; c.getContext('2d').drawImage(img, 0, 0, 16, 16); ICON[k] = `<img class="ic" alt="" src="${c.toDataURL()}">`; done(); }; img.onerror = done;
    img.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" '));
  })));
}
