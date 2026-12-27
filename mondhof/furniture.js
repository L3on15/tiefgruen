// Alle Möbel, Böden und Wände in einem Stil gezeichnet (für den Raum und für die Vorschaubilder)
const T = 16, O = '#3a2218';

// Gedrehte Ansicht: Bett und Teppich von oben gedreht, Sofa und Tisch eigens gezeichnet, der Rest gespiegelt
export function drawFurn(g, img, k, px, py, now = 0, turn = 0) {
  if (!turn) return paint(g, img, k, px, py, now);
  const r = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(px + a, py + b, w, h); }, box = (c, a, b, w, h) => { r(O, a, b, w, h); r(c, a + 1, b + 1, w - 2, h - 2); };
  if (k === 'sofa' && turn !== 2) { // Seitenansicht: Lehne links (schaut nach rechts) oder gespiegelt
    g.save(); if (turn === 3) { g.translate(2 * px + 32, 0); g.scale(-1, 1); }
    box('#3a7a8a', 2, 2, 13, 43); box('#4a94a4', 12, 6, 17, 18); box('#4a94a4', 12, 23, 17, 18); box('#2a5a68', 4, 0, 24, 8); box('#2a5a68', 4, 39, 24, 8); box('#e8b860', 12, 10, 7, 10); r(O, 6, 46, 4, 2); r(O, 23, 46, 4, 2);
    return g.restore();
  }
  if (k === 'sofa') { box('#3a7a8a', 2, 8, 44, 20); r('#4a94a4', 5, 11, 18, 13); r('#4a94a4', 25, 11, 18, 13); box('#2a5a68', 0, 6, 7, 24); box('#2a5a68', 41, 6, 7, 24); r(O, 4, 29, 3, 3); r(O, 41, 29, 3, 3); return; }
  if (k === 'tisch') { // längs gestellt
    r(O, 4, 40, 4, 8); r(O, 24, 40, 4, 8); box('#c98c58', 3, 1, 26, 41); r('#8a5a34', 4, 39, 24, 3); r('#f6f0e0', 8, 14, 16, 16); r('#d0485a', 14, 14, 4, 16); for (const b of [4, 32]) { box('#e8e0d0', 11, b, 10, 8); r('#e07a30', 14, b + 2, 4, 4); } box('#58b8e0', 13, 17, 6, 10); return;
  }
  if (SIDE[k]) {
    g.save();
    if (turn === 3) { g.translate(2 * px + T, 0); g.scale(-1, 1); }
    if (turn === 2) { paint(g, img, k, px, py, now); const w = FWIDTH[k] || 2; r('#8a5a34', 3, 3, w * T - 6, SIDE[k][1] - 6); for (let a = 9; a < w * T - 4; a += 8) r('#6a4428', a, 4, 1, SIDE[k][1] - 8); }
    else SIDE[k][0](r, box, now);
    return g.restore();
  }
  const spin = k === 'bett' || k === 'teppich' || k === 'monsterbett', W0 = k === 'teppich' ? 48 : 32, H0 = 32;
  g.save();
  if (spin) { const h0 = k === 'monsterbett' ? 16 : H0, [w, h] = turn % 2 ? [h0, W0] : [W0, h0]; g.translate(px + w / 2, py + h / 2); g.rotate(turn * Math.PI / 2); paint(g, img, k, -W0 / 2, -h0 / 2, now); }
  else { const w = (FWIDTH[k] || 2) * T; g.translate(2 * px + w, 0); g.scale(-1, 1); paint(g, img, k, px, py, now); }
  g.restore();
}
// [Zeichnung, Höhe der Vorderansicht]: an der linken Wand stehend, 1 Feld breit
const BOOK = ['#d0485a', '#3a7a8a', '#e8b860', '#5aa02c', '#8a5ae0'];
const SIDE = {
  regal: [(r, box) => { box('#8a5a34', 0, -16, 11, 48); box('#6a4428', 9, -16, 6, 48); for (let y = -13, i = 0; y < 29; y += 3, i++) if (i % 4 !== 3) r(BOOK[(i * 3) % 5], 10, y, 4, 2); r('#c98c58', 1, -15, 9, 3); }, 32],
  kommode: [(r, box) => { box('#a86a40', 0, 0, 13, 32); box('#c98c58', 9, 3, 6, 12); box('#c98c58', 9, 17, 6, 12); r('#e8b860', 12, 8, 2, 2); r('#e8b860', 12, 22, 2, 2); }, 16],
  kamin: [(r, box, now) => { box('#8a8a90', 0, -6, 13, 54); r('#6a6a72', 1, 10, 11, 1); r('#6a6a72', 1, 28, 11, 1); box('#a86a40', 0, -8, 15, 6); box('#1a1018', 7, 10, 9, 24); for (let i = 0; i < 4; i++) { const w = 3 + Math.round(Math.sin(now * 9 + i * 2) * 2); r('#ff8a2a', 9, 13 + i * 5, w, 4); r('#ffe27a', 9, 14 + i * 5, Math.max(1, w - 2), 2); } }, 32],
  aquarium: [(r, box, now) => { box('#6a4428', 0, -4, 13, 36); r('#58b8e0', 2, -2, 9, 29); r('#e8c87a', 9, -2, 2, 29); r('#4a9a3a', 7, 4, 2, 5); for (let i = 0; i < 3; i++) { const a = (now * .3 + i * .37) % 1; r(['#ff8a3a', '#ffe27a', '#e85a8a'][i], 3 + i * 2, Math.abs(a * 2 - 1) * 22, 2, 4); } r('#ffffff90', 3, -1, 1, 8); }, 16],
  staender: [(r, box) => { box('#8a5a34', 2, -8, 5, 40); for (const y of [-2, 8, 18]) { r('#3a2218', 4, y, 12, 4); r('#c8d0d8', 7, y + 1, 8, 2); r('#e8b860', 6, y, 2, 4); } }, 32],
};
const FWIDTH = { kommode: 2, aquarium: 2, monsterbett: 2, tisch: 3, sofa: 3, kamin: 3, teppich: 3, palme: 1, blume: 1, fass: 1, korb: 1, glutlampe: 1, saeule: 1, banner: 1, uhr: 1, pokal_silber: 1, pokal_gold: 1, pokal_blau: 1, nest: 1, wappen: 1, dorffahne: 1 };

function paint(g, img, k, px, py, now) {
  const r = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(px + a, py + b, w, h); };
  const box = (c, a, b, w, h) => { r(O, a, b, w, h); r(c, a + 1, b + 1, w - 2, h - 2); }; // mit Umriss
  const nature = (tx, ty, a, b) => g.drawImage(img.Nature, tx * T, ty * T, T, T, px + a, py + b, T, T);
  const house = (tx, ty, w, h) => g.drawImage(img.House, tx * T, ty * T, w * T, h * T, px, py, w * T, h * T);
  const glow = (a, b, rad, c) => { g.fillStyle = c; g.beginPath(); g.arc(px + a, py + b, rad + Math.sin(now * 4), 0, 7); g.fill(); };
  switch (k) {
    case 'bett': box('#8a5a34', 2, 0, 28, 31); r('#f6f0e0', 6, 3, 20, 8); r('#d8d0c0', 6, 9, 20, 2); box('#d0485a', 3, 12, 26, 17); r('#f0c060', 4, 13, 24, 3); r('#e8687a', 6, 18, 6, 6); r('#a83248', 4, 25, 24, 3); break;
    case 'tisch': r(O, 6, 18, 4, 12); r(O, 38, 18, 4, 12); box('#c98c58', 2, 6, 44, 18); r('#8a5a34', 3, 20, 42, 3); r('#f6f0e0', 16, 7, 16, 13); r('#d0485a', 16, 12, 16, 3); for (const a of [6, 34]) { box('#e8e0d0', a, 9, 8, 7); r('#e07a30', a + 2, 11, 4, 3); } box('#58b8e0', 21, 2, 6, 10); break;
    case 'teppich': r('#8a3050', 1, 2, 46, 28); r('#e8b860', 4, 5, 40, 22); r('#3a7a8a', 7, 8, 34, 16); r('#e8b860', 20, 12, 8, 8); r('#8a3050', 22, 14, 4, 4); for (let i = 3; i < 45; i += 4) { r('#e8d8b0', i, 0, 2, 2); r('#e8d8b0', i, 30, 2, 2); } break;
    case 'rund': for (const [s, c] of [[15, '#2a6a5a'], [12, '#e8d8b0'], [9, '#4a9a7a'], [4, '#e8b860']]) { g.fillStyle = c; g.beginPath(); g.ellipse(px + 16, py + 16, s, s, 0, 0, 7); g.fill(); } break;
    case 'fass': box('#c0704a', 2, 3, 12, 13); r(O, 4, 1, 8, 3); r('#e09060', 4, 2, 8, 1); r('#f0c080', 3, 8, 10, 2); r('#a05838', 3, 12, 10, 1); break;
    case 'korb': box('#c89858', 1, 7, 14, 9); r('#a87838', 2, 11, 12, 1); for (const [a, c] of [[2, '#e8483a'], [6, '#f0b030'], [10, '#e8483a']]) { box(c, a, 3, 5, 5); r('#5aa02c', a + 2, 1, 2, 2); } break;
    case 'blume': box('#c0603a', 3, 8, 10, 8); r('#e08050', 4, 9, 8, 2); nature(6, 11, 0, -5); break;
    case 'palme': box('#8a5a34', 3, 22, 10, 10); r('#6a4428', 7, 8, 2, 15); for (const [a, b, w] of [[1, 4, 7], [8, 4, 7], [3, 0, 5], [8, 1, 5], [4, 9, 8]]) { box('#4a9a3a', a, b, w, 5); r('#7ac043', a + 1, b + 1, w - 3, 1); } break;
    case 'banner': house(22, 20, 1, 2); break;
    case 'bild': box('#e8b860', 2, 4, 28, 22); r('#8ad0ff', 5, 7, 22, 16); r('#7ac043', 5, 17, 22, 6); r('#4a9a3a', 8, 13, 7, 6); r('#fff0a0', 20, 9, 4, 4); break;
    case 'uhr': box('#8a5a34', 2, 2, 12, 26); box('#fff3d6', 4, 4, 8, 8); r(O, 8, 5, 1, 3); r(O, 8, 8, 3, 1); r('#e8b860', 7 + Math.round(Math.sin(now * 3) * 2), 15, 3, 9); break;
    case 'geweih': box('#8a5a34', 9, 12, 14, 10); for (const [a, b, w, h] of [[2, 4, 3, 10], [5, 11, 6, 3], [27, 4, 3, 10], [21, 11, 6, 3], [6, 2, 3, 6], [23, 2, 3, 6]]) r('#e8e0d0', a, b, w, h); r('#f6f0e0', 13, 15, 6, 4); break;
    case 'regal': box('#8a5a34', 1, 0, 30, 32); for (const y of [3, 13, 23]) { r('#3a2218', 3, y, 26, 8); for (let i = 0, x = 4; x < 27; i++, x += 4) r(['#d0485a', '#3a7a8a', '#e8b860', '#5aa02c', '#8a5ae0'][(i + y) % 5], x, y + 1 + (i % 3 === 0), 3, 7 - (i % 3 === 0)); } break;
    case 'kommode': box('#a86a40', 1, 2, 30, 14); for (const a of [3, 17]) { box('#c98c58', a, 5, 12, 8); r('#e8b860', a + 5, 8, 2, 2); } break;
    case 'sofa': box('#3a7a8a', 1, 3, 46, 14); box('#4a94a4', 3, 12, 20, 14); box('#4a94a4', 25, 12, 20, 14); box('#2a5a68', 0, 10, 6, 20); box('#2a5a68', 42, 10, 6, 20); box('#e8b860', 8, 8, 9, 8); r(O, 4, 27, 3, 4); r(O, 41, 27, 3, 4); break;
    case 'herd': r(O, 4, 20, 3, 10); r(O, 25, 20, 3, 10); box('#a86a40', 2, 14, 28, 9); box('#58b8e0', 9, 6, 11, 10); r('#58b8e0', 20, 9, 4, 2); r(O, 11, 4, 7, 3); box('#f6f0e0', 23, 11, 6, 5); for (let i = 0; i < 2; i++) { const a = (now + i * .5) % 1; g.fillStyle = `rgba(255,255,255,${.7 - a * .7})`; g.fillRect(px + 24 + i * 3, py + 9 - a * 8, 1, 2); } break;
    case 'kamin': box('#8a8a90', 1, 2, 46, 30); r('#6a6a72', 2, 12, 44, 1); r('#6a6a72', 2, 22, 44, 1); box('#a86a40', 0, 0, 48, 6); box('#1a1018', 12, 12, 24, 20); glow(24, 26, 14, 'rgba(255,150,60,.25)'); for (let i = 0; i < 4; i++) { const h = 6 + Math.round(Math.sin(now * 9 + i * 2) * 3); r('#ff8a2a', 16 + i * 4, 30 - h, 4, h); r('#ffe27a', 17 + i * 4, 32 - h, 2, h - 3); } r('#6a4428', 15, 29, 18, 3); break;
    case 'staender': box('#8a5a34', 1, 8, 30, 4); box('#8a5a34', 1, 24, 30, 5); for (const a of [5, 14, 23]) { r(O, a, 1, 5, 24); r('#c8d0d8', a + 1, 2, 3, 15); r('#e8b860', a - 1, 17, 7, 2); r('#6a4428', a + 1, 19, 3, 5); } break;
    case 'aquarium': box('#6a4428', 0, 0, 32, 16); r('#58b8e0', 2, 2, 28, 11); r('#e8c87a', 2, 11, 28, 3); r('#4a9a3a', 24, 6, 2, 6); for (let i = 0; i < 3; i++) { const a = (now * .3 + i * .37) % 1; r(['#ff8a3a', '#ffe27a', '#e85a8a'][i], 3 + Math.abs(a * 2 - 1) * 22, 3 + i * 3, 4, 2); } r('#ffffff90', 3, 3, 1, 6); break;
    case 'saeule': house(0, 15, 1, 3); break;
    case 'statue': house(1, 15, 2, 3); break;
    case 'wache': house(1, 19, 2, 3); break;
    case 'glutlampe': glow(8, 6, 14, 'rgba(255,150,60,.2)'); box('#8a5a34', 4, 2, 8, 14); r('#ffb040', 5, 4, 6, 8); r('#fff0a0', 7, 6, 2, 4); break;
    case 'pokal_silber': case 'pokal_gold': case 'pokal_blau': { const c = { pokal_silber: '#c8d0dc', pokal_gold: '#f0c040', pokal_blau: '#70c8f0' }[k]; box('#6a4428', 2, 22, 12, 10); box(c, 3, 6, 10, 9); r(c, 1, 8, 2, 4); r(c, 13, 8, 2, 4); box(c, 6, 14, 4, 6); box(c, 4, 19, 8, 4); r('#ffffff', 5, 8, 2, 5); break; }
    case 'sternstatue': glow(16, 10, 13, 'rgba(255,220,90,.25)'); box('#8a8a94', 6, 20, 20, 12); box('#f0c040', 12, 2, 8, 18); box('#f0c040', 6, 7, 20, 6); r('#f0c040', 13, 7, 6, 6); r('#fff0a0', 14, 4, 3, 8); break;
    case 'nest': box('#8a5a34', 2, 20, 12, 12); box('#c89858', 0, 16, 16, 7); box('#f6f0e0', 4, 8, 8, 11); r('#7ac043', 6, 11, 2, 2); r('#7ac043', 9, 14, 2, 2); break;
    case 'wappen': case 'dorffahne': { const c = k === 'wappen' ? '#a83248' : '#2a6a9a'; box('#e8b860', 1, 3, 14, 4); box(c, 2, 6, 12, 18); r(c, 4, 24, 3, 3); r(c, 9, 24, 3, 3); box('#f0c040', 5, 11, 6, 7); break; }
    case 'monsterbett': box('#8a5ae0', 2, 4, 28, 12); box('#c8a8ff', 6, 6, 20, 8); r('#e8d8ff', 9, 7, 9, 2); break;
  }
}

export const FLOORS = {
  dielen: { name: 'Dielen', c: ['#b9784a', '#c28253', '#b27246'], line: '#8a5432' },
  dunkel: { name: 'Nussholz', c: ['#7a4a34', '#85533a', '#70432f'], line: '#4a2a20', cost: { holz: 15 } },
  stein: { name: 'Steinfliesen', c: ['#9a9aa4', '#a8a8b0'], line: '#6a6a74', tiles: true, cost: { stein: 20 } },
  moos: { name: 'Moosteppich', c: ['#5a8a4a', '#629452'], line: '#4a7a3c', tiles: true, cost: { kraut: 20 } },
  marmor: { name: 'Marmor', c: ['#e8e4f0', '#c8b8d8'], line: '#a898b8', tiles: true, cost: { silber: 10, stein: 10 } },
};
export const WALLS = {
  holz: { name: 'Holzwand', c: '#7e4f3a', d: '#683e2e' },
  gruen: { name: 'Waldgrün', c: '#6a9a6a', d: '#588658', cost: { kraut: 15 } },
  rose: { name: 'Abendrot', c: '#c8787a', d: '#b4666a', cost: { kraut: 10, holz: 10 } },
  blau: { name: 'Nachtblau', c: '#4a5a8a', d: '#3e4c78', cost: { eis: 10 } },
  mauer: { name: 'Burgmauer', c: '#8a8a94', d: '#6a6a74', brick: true, cost: { stein: 25 } },
};

// Raum zeichnen: Wand oben (Höhe OY), darunter der Boden ab x = 8
export const OY = 44;
export function drawRoom(g, w, R, floor, wall) {
  const r = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  const F = FLOORS[floor] || FLOORS.dielen, V = WALLS[wall] || WALLS.holz, fw = R.w * T, fh = R.h * T;
  r(O, 2, 0, w - 4, OY + fh + 4); r(V.c, 4, 2, w - 8, OY - 2);
  if (V.brick) for (let y = 2, n = 0; y < OY - 4; y += 7, n++) { r(V.d, 4, y + 6, w - 8, 1); for (let x = 10 + (n % 2) * 7; x < w - 6; x += 14) r(V.d, x, y, 1, 6); }
  else for (let x = 10; x < w - 6; x += 12) r(V.d, x, 2, 1, OY - 6);
  r(O, 4, OY - 8, w - 8, 1); r('#f2ddb0', 4, OY - 7, w - 8, 4); r('#c8a870', 4, OY - 4, w - 8, 1); r(O, 4, OY - 3, w - 8, 3); // helle Fußleiste
  if (F.tiles) for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) { r(F.c[(x + y) % F.c.length], 8 + x * T, OY + y * T, T, T); r(F.line, 8 + x * T, OY + y * T + T - 1, T, 1); r(F.line, 8 + x * T + T - 1, OY + y * T, 1, T); }
  else for (let row = 0; row < R.h * 2; row++) for (let a = -((row * 19) % 40), n = row; a < fw; a += 40, n++) {
    const from = Math.max(0, a), len = Math.min(a + 40, fw) - from; if (len <= 0) continue;
    const y = OY + row * 8; r(F.c[n % F.c.length], 8 + from, y, len, 8); r(F.line, 8 + from, y + 7, len, 1); r(F.line, 8 + from + len - 1, y, 1, 8);
  }
  r('#00000055', 8, OY, fw, 4); r('#00000028', 8, OY + 4, fw, 3);
}
