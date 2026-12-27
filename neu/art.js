// Gemeinsames Werkzeug für die Pixel Art: doppelte Auflösung, automatische Schattierung, Kontur
export const rand = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const OUT = [36, 20, 13];
// Kanten oben/links aufhellen, unten/rechts abdunkeln, leichte Körnung, dunkle Kontur
function polish(c, seed) {
  const g = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, src = g.getImageData(0, 0, W, H).data, img = g.createImageData(W, H), d = img.data, r = rand(seed + 17);
  const solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && src[(y * W + x) * 4 + 3] > 200;
  const differs = (i, x, y) => { if (!solid(x, y)) return true; const j = (y * W + x) * 4; return Math.abs(src[i] - src[j]) + Math.abs(src[i + 1] - src[j + 1]) + Math.abs(src[i + 2] - src[j + 2]) > 42; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (!src[i + 3]) { if (solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1)) d.set([...OUT, 255], i); continue; }
    let l = 12 - 26 * y / H + (r() < .22 ? (r() < .5 ? -13 : 11) : 0);
    if (src[i + 3] > 200) { if (differs(i, x, y - 1)) l += 30; else if (differs(i, x, y - 2)) l += 12; if (differs(i, x, y + 1)) l -= 34; else if (differs(i, x, y + 2)) l -= 15; if (differs(i, x - 1, y)) l += 13; if (differs(i, x + 1, y)) l -= 19; }
    // Schatten leicht ins Blaue, Licht ins Warme
    d[i] = src[i] + l * (l > 0 ? 1.15 : 1); d[i + 1] = src[i + 1] + l; d[i + 2] = src[i + 2] + l * (l > 0 ? .7 : .75); d[i + 3] = src[i + 3];
  }
  g.putImageData(img, 0, 0);
}
// Bild von w × h Einheiten in doppelter Auflösung. fine: der Maler zeichnet in den feinen Pixeln
export function bake(w, h, paint, seed = 1, fine = false) {
  const c = document.createElement('canvas'); c.width = Math.round(w) * 2 + 4; c.height = Math.round(h) * 2 + 4;
  const g = c.getContext('2d', { willReadFrequently: true }), s = fine ? 1 : 2;
  paint((col, x, y, pw = 1, ph = 1) => { g.fillStyle = col; g.fillRect(Math.round(x * s) + 2, Math.round(y * s) + 2, Math.max(1, Math.round(pw * s)), Math.max(1, Math.round(ph * s))); });
  polish(c, seed); return c;
}
export function disc(p, c, cx, cy, rx, ry) { for (let y = -ry; y <= ry; y++) { const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + .5)))); p(c, cx - half, cy + y, half * 2 + 1, 1); } }

// ---------- Die Figur, 28 × 40 feine Pixel ----------
export function figure(p, frame) {
  const skin = '#f2bd94', hair = '#8a4526', coat = '#3f8a5a', dark = '#2c6646', pants = '#46557a', boot = '#4a2e1e';
  disc(p, hair, 13, 9, 10, 9); p(hair, 3, 9, 4, 11); p('#b4603a', 7, 2, 9, 2); p('#b4603a', 5, 4, 5, 2);
  disc(p, skin, 15, 12, 7, 7); p(hair, 8, 5, 14, 3); p(hair, 8, 8, 4, 2); p(hair, 18, 8, 4, 1);
  p('#2a1a14', 12, 11, 2, 3); p('#2a1a14', 19, 11, 2, 3); p('#ffffff', 12, 11); p('#ffffff', 19, 11);
  p('#e8917a', 10, 15, 2, 2); p('#e8917a', 21, 15, 2, 2); p('#a8584a', 15, 17, 3, 1);
  p('#d8a43a', 8, 19, 13, 3); p('#f2c862', 8, 19, 13, 1); // Schal
  p(coat, 6, 21, 16, 11); p(dark, 13, 22, 2, 10); p('#e8c46a', 15, 23, 1, 1); p('#e8c46a', 15, 27, 1, 1);
  p(dark, 3, 22, 3, 9); p(dark, 22, 22, 3, 9); p(skin, 3, 31, 3, 3); p(skin, 22, 31, 3, 3);
  p('#5a3a24', 6, 29, 16, 2); p('#d8b45a', 13, 29, 2, 2); // Gürtel
  p('#7a5a34', 2, 20, 4, 8); // Rucksack
  const a = frame === 1 ? [[7, 6], [16, 3]] : frame === 2 ? [[8, 3], [15, 6]] : [[8, 5], [15, 5]];
  for (const [x, len] of a) { p(pants, x, 32, 5, len); p(boot, x, 32 + len, 6, 3); }
}
// ---------- Bäume ----------
export function pineArt(p, v) {
  const c = [['#23503a', '#336b42', '#4c8a48', '#74aa54'], ['#2c5530', '#417636', '#5c9440', '#8cba50'], ['#1f4a46', '#2e6654', '#448262', '#6aa472']][v], r = rand(v * 7 + 5);
  p('#5a3a26', 26, 74, 9, 20); p('#7a5236', 26, 74, 3, 20); p('#3a2418', 33, 76, 2, 18); p('#5a3a26', 21, 92, 19, 3);
  for (let k = 3; k >= 0; k--) {
    const top = 2 + k * 17, half = 13 + k * 5.5, hgt = 29;
    for (let y = 0; y < hgt; y++) { const w = Math.round(half * Math.pow((y + 2) / hgt, .85)); p(c[1], 30 - w, top + y, w * 2 + 1, 1); }
    for (let x = -half; x <= half; x += 4) { const drop = 2 + (r() * 4 | 0); p(c[0], 30 + x, top + hgt - 3, 3, 3 + drop); }
    for (let i = 0; i < 26 + k * 14; i++) { const y = 3 + r() * (hgt - 5), w = half * (y + 2) / hgt - 3, x = (r() * 2 - 1) * w, lit = x < -w * .15; const col = lit ? (r() < .35 ? c[3] : c[2]) : (r() < .6 ? c[0] : c[2]); p(col, 30 + x, top + y, 2, 2); p(col, 30 + x - 1, top + y + 2, 2, 1); }
  }
}
export function oakArt(p, v) {
  const c = [['#2f5528', '#467232', '#66923e', '#8eb44c'], ['#55601f', '#77842a', '#9ca436', '#c4c44c'], ['#27503c', '#37704a', '#4e9056', '#76b466']][v], r = rand(v * 11 + 3);
  p('#6a4428', 30, 52, 12, 32); p('#8a5e3a', 30, 52, 4, 32); p('#4a2e1c', 39, 54, 3, 30); p('#6a4428', 24, 80, 24, 4); p('#6a4428', 21, 46, 11, 4); p('#6a4428', 41, 42, 10, 4);
  for (const [x, y, rx, ry] of [[36, 36, 30, 24], [20, 40, 18, 16], [52, 38, 19, 17], [36, 20, 22, 17]]) disc(p, c[0], x, y, rx, ry);
  for (const [x, y, rx, ry] of [[32, 30, 22, 17], [18, 36, 13, 11], [50, 32, 13, 11], [34, 16, 15, 11]]) disc(p, c[1], x, y, rx, ry);
  for (let i = 0; i < 190; i++) { const a = r() * 6.28, q = Math.sqrt(r()), x = 36 + Math.cos(a) * q * 32, y = 31 + Math.sin(a) * q * 25, lit = (36 - x) + (31 - y) * 1.4 + (r() - .5) * 30; const col = lit > 14 ? c[3] : lit > -6 ? c[2] : lit > -22 ? c[1] : c[0]; p(col, x, y, 4, 2); p(col, x + 1, y - 1, 2, 1); }
}
// ---------- Gebäude: w × h in feinen Pixeln ----------
export function buildingArt(p, type, W, H, roofH, wall, roof, v) {
  const r = rand(v + 3), brick = type === 'haus' || type === 'laden', planks = type === 'huette' || type === 'scheune';
  // Dach mit einzelnen Ziegeln
  p(roof, 0, 0, W, roofH);
  for (let row = 0, y = 6; y < roofH - 6; y += 7, row++) for (let x = (row % 2) * 6 - 6; x < W; x += 12) { p(r() < .12 ? '#00000050' : r() < .5 ? '#ffffff14' : '#00000014', Math.max(0, x), y, 10, 5); p('#00000055', Math.max(0, x), y + 5, 11, 2); p('#00000040', Math.max(0, x + 10), y, 2, 6); }
  p('#d8d0c0', 0, 0, W, 3); p('#8a8276', 0, 3, W, 3);
  for (let i = 0; i < 4; i++) { const x = 8 + r() * (W - 36), y = 10 + r() * (roofH - 30); for (let k = 0; k < 40; k++) p(['#5c7a34', '#7a9a42', '#48622a'][r() * 3 | 0], x + r() * 16, y + r() * 9, 3, 2); }
  const cx = Math.round(W * .7), cy = Math.round(roofH * .18); p('#9a5a44', cx, cy, 18, 22); for (let y = cy + 5; y < cy + 22; y += 5) p('#00000040', cx, y, 18, 1); p('#5a5a5e', cx - 2, cy - 4, 22, 5); p('#1a1410', cx + 4, cy - 3, 10, 3);
  p('#00000055', 0, roofH - 6, W, 6); p('#e8e0cc', 0, roofH - 1, W, 4); p('#8a8276', 0, roofH + 3, W, 2);
  // Wand
  const top = roofH + 5, wh = H - top; p(wall, 0, top, W, wh);
  if (brick) for (let row = 0, y = top; y < H; y += 6, row++) { p('#00000038', 0, y + 5, W, 1); for (let x = (row % 2) * 7; x < W; x += 14) { p('#00000038', x, y, 1, 5); const k = r(); if (k < .14) p('#00000022', x + 1, y, 13, 5); else if (k > .9) p('#ffffff1c', x + 1, y, 13, 5); } }
  else if (planks) for (let x = 0; x < W; x += 9) { p('#00000048', x, top, 1, wh); p('#ffffff18', x + 1, top, 1, wh); for (let k = 0; k < 3; k++) p('#00000030', x + 3 + r() * 3, top + r() * wh, 1, 3 + r() * 5); }
  else for (let x = 0; x < W; x += 8) { p('#00000034', x, top, 3, wh); p('#ffffff20', x + 3, top, 1, wh); }
  p('#00000050', 0, top, W, 5);
  const big = type === 'werkhalle' || type === 'scheune', dw = big ? 52 : 24, dh = Math.min(wh - 10, 46), dx = Math.round(W / 2 - dw / 2), dy = H - dh;
  p('#5a4a3a', dx - 4, dy - 4, dw + 8, dh + 4); p(type === 'tresor' ? '#b8c0c8' : '#6a4428', dx, dy, dw, dh);
  for (let x = dx + 2; x < dx + dw; x += big ? 8 : 7) p('#00000040', x, dy + 2, 1, dh - 2); p('#00000060', dx + dw / 2 - 1, dy, 2, dh); p('#e8c46a', dx + dw - 8, dy + dh / 2, 3, 3); p('#3a2416', dx, dy + 6, dw, 3); p('#3a2416', dx, H - 9, dw, 3);
  for (let x = 12; x + 26 < W; x += 36) {
    if (x + 30 > dx && x < dx + dw + 4) continue; const y = top + 12, k = r();
    p('#d8ccb0', x - 2, y - 2, 28, 26); p(k < .35 ? '#15161c' : '#3f6a88', x, y, 24, 22);
    if (k >= .35) { p('#7ab0c8', x + 2, y + 2, 8, 6); p('#bfe0ee', x + 2, y + 2, 3, 3); p('#27465e', x, y + 14, 24, 8); }
    p('#d8ccb0', x + 11, y, 2, 22); p('#d8ccb0', x, y + 10, 24, 2); p('#b0a488', x - 4, y + 24, 32, 4);
    if (k < .35) { p('#8a5a34', x - 3, y + 4, 30, 4); p('#7a4e2c', x - 2, y + 13, 28, 4); p('#3a2416', x, y + 5); p('#3a2416', x + 22, y + 14); }
  }
  if (type === 'laden') { for (let x = 4, i = 0; x < W - 6; x += 10, i++) { const c = i % 2 ? '#f0e6d0' : '#c8503f'; p(c, x, top, 10, 11); p(c, x + 2, top + 11, 6, 3); } p('#3a2416', dx - 16, top + 18, dw + 32, 10); for (let x = dx - 12; x < dx + dw + 12; x += 7) p('#e8d8a8', x, top + 21, 4, 4); }
  for (let i = 0; i < 90; i++) { const x = r() * W, up = r() * r() * 16; p(['#4a7a30', '#629040', '#3a6228'][r() * 3 | 0], x, H - 3 - up, 4, 3); }
  for (let i = 0; i < 5; i++) { let x = r() * W, y = top + r() * wh * .6; for (let k = 0; k < 9; k++) { p('#00000060', x, y, 1, 3); x += r() < .5 ? 1 : -1; y += 2; } }
}
