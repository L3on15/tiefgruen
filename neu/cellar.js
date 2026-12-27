// Der Schnitt durch deine Basis in Pixel Art: oben das Gelände, darunter ein Raum pro Zeile, ohne Zoomen
// ---------- Möbel: jedes Bild wird einmal gemalt und bekommt eine dunkle Kontur ----------
const BOOKS = ['#c8503f', '#4a7fb8', '#e0ad3f', '#6a9a50', '#e8dcc0', '#8a62a8'];
const wood = (p, x, y, w, h) => { p('#8a5530', x, y, w, h); p('#b4773f', x, y, w, 1); p('#6a3e22', x, y + h - 1, w, 1); };
const rand = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
export const ART = {
  kiste(p) { wood(p, 2, 18, 24, 16); wood(p, 1, 15, 26, 4); p('#6a3e22', 13, 19, 2, 15); p('#e8c46a', 12, 22, 4, 3); },
  stuhl(p) { wood(p, 6, 4, 3, 26); wood(p, 6, 4, 14, 4); wood(p, 6, 17, 17, 4); wood(p, 20, 21, 3, 9); },
  teppich(p) { p('#8e3f2e', 0, 0, 52, 30); p('#d9a05a', 3, 3, 46, 24); p('#8e3f2e', 6, 6, 40, 18); p('#4a7f7a', 12, 10, 28, 10); for (let x = 2; x < 52; x += 4) { p('#e8dcc0', x, -2, 2, 2); p('#e8dcc0', x, 30, 2, 2); } },
  bett(p) { wood(p, 0, 8, 4, 24); wood(p, 40, 16, 3, 16); wood(p, 3, 24, 38, 5); p('#e8e2d2', 4, 18, 36, 6); p('#ffffff', 5, 15, 10, 5); p('#c9d2e0', 5, 19, 10, 1); p('#3f7a8c', 15, 18, 26, 8); p('#5aa0ae', 15, 18, 26, 2); for (let x = 20; x < 40; x += 6) p('#336576', x, 20, 1, 6); },
  sofa(p) { p('#a84f38', 2, 10, 38, 12); p('#c4664a', 3, 11, 17, 10); p('#c4664a', 22, 11, 17, 10); p('#8e3f2e', 0, 17, 6, 13); p('#8e3f2e', 36, 17, 6, 13); p('#b5573e', 6, 22, 30, 6); p('#d47a58', 6, 22, 30, 2); p('#e8c46a', 8, 15, 8, 7); p('#6a9a8a', 27, 15, 8, 7); wood(p, 2, 30, 3, 2); wood(p, 37, 30, 3, 2); },
  sessel(p) { p('#4f7f5c', 5, 8, 20, 16); p('#63996f', 7, 10, 16, 12); p('#3d6648', 2, 17, 6, 13); p('#3d6648', 22, 17, 6, 13); p('#5c8f69', 8, 22, 14, 6); wood(p, 4, 30, 3, 2); wood(p, 23, 30, 3, 2); },
  tisch(p) { wood(p, 1, 14, 36, 4); wood(p, 4, 18, 3, 14); wood(p, 31, 18, 3, 14); p('#d8d2c4', 8, 12, 9, 2); p('#c8503f', 10, 10, 4, 2); p('#5fa8c8', 22, 7, 4, 7); p('#e8f4f8', 23, 8, 1, 4); p('#e0ad3f', 28, 10, 4, 4); },
  herd(p) { p('#5a6068', 3, 12, 30, 20); p('#848c96', 3, 12, 30, 3); p('#22252a', 7, 19, 22, 10); p('#ff9a3a', 9, 24, 18, 4); p('#ffd25a', 13, 25, 4, 3); for (let i = 0; i < 4; i++) p('#c8ced6', 7 + i * 6, 16, 3, 2); p('#3a4048', 10, 6, 14, 6); p('#8a929c', 9, 5, 16, 2); p('#e8e4dc', 14, 0, 2, 3); p('#e8e4dc', 18, 1, 2, 3); },
  buecher(p) { wood(p, 0, 0, 30, 44); p('#4a2c1a', 2, 2, 26, 40); const r = rand(5); for (let y = 3; y < 40; y += 10) { for (let x = 3; x < 27;) { const w = 2 + (r() * 2 | 0), h = 6 + (r() * 3 | 0); p(BOOKS[r() * 6 | 0], x, y + 8 - h, Math.min(w, 27 - x), h); x += w; } wood(p, 2, y + 8, 26, 2); } },
  regal(p) { for (const x of [0, 30]) wood(p, x, 2, 3, 40); const r = rand(9); for (const y of [12, 25, 38]) { wood(p, 0, y, 33, 3); for (let x = 4; x < 27; x += 8) { const k = r() * 3 | 0; if (k === 0) { p('#d9642f', x, y - 7, 5, 7); p('#f2d8a0', x, y - 5, 5, 2); } else if (k === 1) { p('#5fb8e0', x + 1, y - 8, 4, 8); p('#dff4ff', x + 2, y - 7, 1, 5); p('#2a5a78', x + 2, y - 10, 2, 2); } else { p('#c89a5c', x, y - 6, 7, 6); p('#e8cf9a', x + 3, y - 6, 1, 6); } } } },
  schrank(p) { wood(p, 1, 4, 28, 36); wood(p, 0, 2, 30, 3); p('#6a3e22', 15, 6, 1, 32); p('#e8c46a', 12, 20, 2, 3); p('#e8c46a', 17, 20, 2, 3); p('#a86c3a', 4, 8, 9, 10); p('#a86c3a', 18, 8, 9, 10); wood(p, 3, 40, 3, 2); wood(p, 24, 40, 3, 2); },
  lampe(p) { p('#3a3a40', 8, 40, 10, 2); p('#5a5a62', 12, 12, 2, 28); p('#e8b45a', 5, 2, 16, 10); p('#ffd98a', 7, 3, 12, 8); p('#fff2c4', 10, 10, 6, 2); },
  pflanze(p) { p('#a85a38', 6, 22, 14, 10); p('#c8744a', 5, 20, 16, 3); for (const [x, y, w, h] of [[11, 4, 4, 18], [4, 9, 6, 5], [7, 13, 5, 7], [16, 7, 6, 5], [14, 12, 5, 8], [9, 2, 5, 5]]) { p('#4e8a3a', x, y, w, h); p('#7cbc52', x, y, w - 1, 2); } },
  beet(p) { for (const x of [0, 38]) p('#aab4bc', x, 2, 2, 40); for (const y of [12, 26, 40]) { p('#d8a0ff', 2, y - 11, 36, 1); p('#e8ecee', 1, y, 38, 4); p('#b8c0c6', 1, y + 3, 38, 1); p('#5a3a24', 3, y - 1, 34, 1); for (let x = 4; x < 36; x += 6) { p('#3f8a34', x, y - 5, 4, 4); p('#6cc04a', x + 1, y - 7, 3, 3); p('#a8e870', x + 2, y - 7, 1, 1); if ((x + y) % 4 === 0) p('#e8503f', x + 1, y - 3, 2, 2); } } },
  tank(p) { p('#3f86b4', 3, 4, 26, 36); p('#64aad4', 6, 4, 7, 36); p('#2c6288', 23, 4, 6, 36); for (const y of [2, 14, 30, 39]) { p('#c4ccd4', 2, y, 28, 3); p('#8a949e', 2, y + 2, 28, 1); } p('#dff4ff', 8, 8, 2, 5); p('#8a949e', 28, 22, 6, 3); p('#c8503f', 32, 19, 3, 3); p('#5fb8e0', 33, 27, 1, 2); },
  werk(p) { p('#4a3a30', 2, 0, 34, 16); for (const [x, h, c] of [[5, 10, '#c4ccd4'], [11, 7, '#e0ad3f'], [17, 12, '#c4ccd4'], [24, 8, '#c8503f'], [30, 11, '#c4ccd4']]) { p(c, x, 3, 2, h); p(c, x - 1, 2, 4, 3); } wood(p, 0, 22, 40, 4); wood(p, 3, 26, 4, 16); wood(p, 33, 26, 4, 16); wood(p, 7, 32, 26, 3); p('#c8503f', 6, 17, 11, 5); p('#e8e2d2', 10, 16, 3, 1); p('#848c96', 24, 19, 10, 3); },
};

export function initCellar({ R, $, renderer, sheet, close, btn, cost, here, sleepNow, refresh, beep }) {
  const W = 195, TOP = 150, RH = 84, FLOOR = 70; // Pixel: Breite, Gelände, Raumhöhe, Bodenkante im Raum
  // Plätze je Raum: hinten vier an der Wand, vorne drei
  const SPOTS = [[29, 0], [74, 0], [121, 0], [166, 0], [52, 1], [98, 1], [144, 1]], BASE = [FLOOR - 6, FLOOR + 7];
  const el = document.createElement('canvas'); el.id = 'cellar'; el.hidden = true; renderer.domElement.after(el);
  const out = el.getContext('2d'), buf = document.createElement('canvas'), g = buf.getContext('2d');
  let open = false, scroll = 0, down = null, t = 0, H = 420, s = 3;

  const px = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

  const cache = {};
  function sprite(k) {
    if (cache[k]) return cache[k];
    const w = 48, h = 48, raw = document.createElement('canvas'); raw.width = w; raw.height = h; const c = raw.getContext('2d');
    let top = h, left = w, right = 0, bottom = 0;
    ART[k]((col, x, y, pw, ph) => { c.fillStyle = col; c.fillRect(x + 1, y + 1, pw, ph); left = Math.min(left, x); right = Math.max(right, x + pw); top = Math.min(top, y); bottom = Math.max(bottom, y + ph); });
    const shade = document.createElement('canvas'); shade.width = w; shade.height = h; const d = shade.getContext('2d');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) d.drawImage(raw, dx, dy);
    d.globalCompositeOperation = 'source-in'; d.fillStyle = '#24140d'; d.fillRect(0, 0, w, h); d.globalCompositeOperation = 'source-over'; d.drawImage(raw, 0, 0);
    return cache[k] = { img: shade, cx: Math.round((left + right) / 2) + 1, by: bottom + 1, w: right - left, h: bottom - top };
  }
  const stamp = (k, x, y) => { const a = sprite(k); px('#00000040', x - a.w / 2, y - 1, a.w, 2); g.drawImage(a.img, Math.round(x - a.cx), Math.round(y - a.by)); };

  // ---------- Figur ----------
  const BODY = ['....hhhhh....', '...hhhhhhh...', '..hhhhhhhhh..', '..hhsssssh...', '..hsseseshh..', '..hssssssh...', '...sssmss....', '...ggggggg...', '..gGgggggGg..', '.ssGgggggGss.', '.ss.ggggg.ss.', '....bbbbb....', '....pp.pp....', '....pp.pp....'];
  const INK = { h: '#8a4a28', s: '#f0b890', e: '#2a1a14', m: '#b86a58', g: '#3f8a5a', G: '#2f6a46', b: '#5a3a24', p: '#46557a', o: '#2a1a14' };
  const me = { x: 100, goal: 100, wait: 1, dir: 1 };
  function person(x, y, walking) {
    const step = walking ? (t * 8 | 0) % 2 : 0, rows = [...BODY, step ? '...pp...pp...' : '....pp.pp....', step ? '..oo.....oo..' : '...ooo.ooo...'];
    px('#00000040', x - 11, y - 2, 22, 3);
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') px(INK[ch], x + 2 * (me.dir > 0 ? i - 6 : 6 - i), y + 2 * (j - rows.length) - (walking && step ? 1 : 0), 2, 2); }));
  }

  // ---------- Gelände ----------
  function pine(x, y, size, c1, c2) { px('#4a3020', x - 1, y - 5, 3, 5); for (let k = 0; k < 4; k++) { const w = size - k * 3, yy = y - 5 - k * 7; for (let i = 0; i < 9; i++) { const half = Math.round(w / 2 * (i + 2) / 10); px(i > 6 ? c2 : c1, x - half, yy - 9 + i, half * 2 + 1, 1); } } }
  function surface() {
    const sky = ['#5a96c8', '#74acd4', '#90c2dc', '#aed5e0', '#cbe4dc', '#e6eecf'];
    sky.forEach((c, i) => px(c, 0, -scroll * 0 + i * 22, W, i === 5 ? 40 : 22));
    for (const [x, y, w] of [[18, 46, 30], [110, 34, 42], [160, 62, 24]]) { const cx = (x + t * 2) % (W + 50) - 30; px('#ffffffcc', cx, y, w, 5); px('#ffffffcc', cx + 6, y - 4, w - 16, 4); }
    const r = rand(21);
    for (let i = 0; i < 22; i++) pine(i * 9 + r() * 6, TOP - 16, 14 + (r() * 8 | 0), '#4f7f66', '#3f6b58');
    for (let i = 0; i < 14; i++) pine(i * 15 + r() * 8, TOP - 8, 17 + (r() * 9 | 0), '#33613c', '#274c30');
    const lvl = R.wallLevel(); // die Mauer ist deine echte Mauerstufe
    if (lvl) for (let x = 2; x < W; x += 6) { if (x > 68 && x < 126) continue; const h = 14 + Math.min(5, lvl) * 3, c = lvl < 3 ? ['#8a5a34', '#a8733f'] : lvl < 4 ? ['#79838e', '#9aa5b0'] : ['#a8a498', '#c8c4b8']; px('#24140d', x - 1, TOP - h - 1, 7, h + 1); px(c[0], x, TOP - h, 5, h); px(c[1], x, TOP - h, 2, h); px(c[1], x + 1, TOP - h - 3, 3, 3); }
    // Eingang zum Keller
    px('#24140d', 77, TOP - 31, 42, 31); px('#8a6440', 78, TOP - 30, 40, 30); for (let x = 84; x < 118; x += 7) px('#6e4c30', x, TOP - 30, 1, 30);
    px('#24140d', 72, TOP - 38, 52, 9); px('#5a3c28', 73, TOP - 37, 50, 7); px('#77533a', 73, TOP - 37, 50, 2);
    px('#150c07', 89, TOP - 22, 18, 22); px('#3a2416', 92, TOP - 6, 12, 6);
    const glow = Math.sin(t * 5) > -.7; px(glow ? '#ffd25a' : '#e8a43a', 96, TOP - 27, 4, 3); px('#ffd25a22', 90, TOP - 30, 16, 10);
    for (const [x, y] of [[50, 0], [62, 0], [56, -9]]) { px('#24140d', x - 1, TOP + y - 11, 13, 11); px('#b8864e', x, TOP + y - 10, 11, 10); px('#8a5c30', x, TOP + y - 10, 11, 2); px('#8a5c30', x + 4, TOP + y - 10, 2, 10); }
    px('#24140d', 133, TOP - 19, 14, 19); px('#3f86b4', 134, TOP - 18, 12, 18); px('#c4ccd4', 134, TOP - 14, 12, 2); px('#c4ccd4', 134, TOP - 5, 12, 2);
    px('#6fae3c', 0, TOP, W, 4); px('#4f8a2e', 0, TOP + 4, W, 3);
    for (let i = 0; i < 70; i++) { const x = r() * W; px(r() < .5 ? '#8cc84a' : '#4f8a2e', x, TOP - 2 - (r() * 3 | 0), 1, 5); }
    for (let i = 0; i < 9; i++) { const x = r() * W; px(['#f2d24a', '#e8787a', '#ffffff'][i % 3], x, TOP - 3, 2, 2); }
  }

  // ---------- Räume ----------
  const rooms = () => R.floors().flatMap((floor, f) => floor.map((data, r) => ({ data, f, r })));
  const WALLS = [['#c8915a', '#b5804c', '#8a5a34'], ['#b9a684', '#a99572', '#7a5a3e'], ['#7f9a90', '#718a81', '#5a6660'], ['#8ca6b8', '#7d96a8', '#56687a']];
  function earth(y, h, seed) { px('#4a3020', 0, y, W, h); const r = rand(seed); for (let i = 0; i < h * 2.2; i++) { const x = r() * W, yy = y + r() * h, k = r(); px(k < .5 ? '#3a2416' : k < .85 ? '#5e4028' : '#7a5a3a', x, yy, 2 + (r() * 3 | 0), 2); } }
  function room(n, { data }) {
    const y = TOP + 16 + n * RH, [wall, stripe, floor] = WALLS[n % WALLS.length];
    earth(y - 9, RH, 100 + n);
    px('#24140d', 3, y - 1, W - 6, RH - 6); px(wall, 5, y + 1, W - 10, FLOOR - 12);
    for (let x = 11; x < W - 8; x += 12) px(stripe, x, y + 1, 4, FLOOR - 12);
    px('#00000030', 5, y + 1, W - 10, 3); px('#5a3c28', 5, y + FLOOR - 14, W - 10, 3);
    px(floor, 5, y + FLOOR - 11, W - 10, RH - 2 - FLOOR + 3); for (let k = 0; k < 4; k++) { px('#00000028', 5, y + FLOOR - 11 + k * 6, W - 10, 1); for (let x = 14 + k * 13; x < W - 8; x += 38) px('#00000028', x, y + FLOOR - 11 + k * 6, 1, 6); }
    // Bilder, Uhr, Fenster zum Lichtschacht
    if (n % 3 === 0) { px('#5a3c28', 96, y + 9, 18, 13); px('#8fc4dc', 98, y + 11, 14, 9); px('#4f8a4a', 98, y + 16, 14, 4); }
    else if (n % 3 === 1) { px('#24140d', 51, y + 9, 11, 11); px('#f2ead8', 52, y + 10, 9, 9); px('#24140d', 56, y + 12, 1, 4); px('#24140d', 56, y + 15, 3, 1); }
    else { px('#c4ccd4', 8, y + 8, W - 16, 3); px('#8a949e', 8, y + 10, W - 16, 1); for (const x of [40, 110, 170]) px('#8a949e', x, y + 7, 3, 5); }
    // Deckenlampen mit Lichtschein
    for (const lx of [52, 144]) { px('#ffd98a14', lx - 26, y + 1, 52, 52); px('#ffd98a18', lx - 16, y + 1, 32, 36); px('#3a2a20', lx, y + 1, 1, 4); px('#8a6a44', lx - 4, y + 5, 9, 3); px('#fff0b8', lx - 2, y + 8, 5, 2); }
    for (const row of [0, 1]) SPOTS.forEach(([x, depth], slot) => {
      if (depth !== row) return; const k = data.items[slot];
      if (k) stamp(k, x, y + BASE[depth]);
      else { const by = y + BASE[depth]; px('#ffffff55', x - 5, by - 5, 11, 1); px('#ffffff88', x - 2, by - 5, 5, 1); px('#ffffff88', x, by - 7, 1, 5); }
    });
  }

  function draw() {
    const list = rooms(); surface();
    list.forEach((r, n) => room(n, r));
    const y = TOP + 7 + list.length * RH; earth(y, Math.max(70, H + scroll - y), 7);
    const dy = y + 12; px('#24140d', 40, dy, 115, 26); px('#d89a3a', 41, dy + 1, 113, 24); px('#f2bc58', 41, dy + 1, 113, 3);
    return { dy };
  }

  // Schrift in voller Auflösung, damit sie lesbar bleibt
  let plate = { dy: 0 };
  function frame(dt) {
    t += dt; const dpr = Math.min(3, devicePixelRatio || 1), cw = Math.round(innerWidth * dpr), ch = Math.round(innerHeight * dpr);
    if (el.width !== cw || el.height !== ch) { el.width = cw; el.height = ch; }
    s = cw / W; H = Math.ceil(ch / s);
    const n = rooms().length, total = TOP + 7 + n * RH + 100; scroll = Math.max(0, Math.min(scroll, total - H));
    if (buf.width !== W || buf.height !== total + H) { buf.width = W; buf.height = total + H; }
    g.imageSmoothingEnabled = false; plate = draw();
    // Figur läuft im obersten Raum umher
    if (n) { if (me.wait > 0) me.wait -= dt; else if (Math.abs(me.goal - me.x) < 1) { me.goal = 20 + Math.random() * (W - 40); me.wait = 1 + Math.random() * 3; } else { me.dir = Math.sign(me.goal - me.x); me.x += me.dir * dt * 18; } person(me.x, TOP + 16 + FLOOR + 1, me.wait <= 0); }
    out.imageSmoothingEnabled = false; out.fillStyle = '#4a3020'; out.fillRect(0, 0, cw, ch); out.drawImage(buf, 0, Math.round(scroll), W, H, 0, 0, W * s, H * s);
    out.fillStyle = '#2a1a0c'; out.textAlign = 'center'; out.font = `900 ${Math.round(7.5 * s)}px Nunito, sans-serif`; out.fillText('Stockwerk ausheben', 97.5 * s, (plate.dy - scroll + 16) * s);
  }

  const panel = () => sheet(() => {
    const o = Object.entries(R.output()).map(([k, v]) => `+${v} ${R.MAT[k].split(' ').slice(1).join(' ') || k}`).join(', ');
    return `<h3>Dein Keller</h3><p>${R.floors().length} Stockwerke · Gemütlichkeit ${R.comfort()}${o ? ' · pro Tag ' + o : ''}</p>${btn(`Stockwerk ausheben<br><small>${cost(R.digCost())}${R.digTool() > 1 ? ' · Werkzeugstufe ' + R.digTool() : ''}</small>`, () => { if (R.dig(...here())) { R.save(); beep(520, .2); close(); } })}`;
  });
  function slotSheet(f, r, slot) {
    const k = R.floors()[f][r].items[slot];
    if (k) return sheet(() => R.floors()[f][r].items[slot] ? `<h3>${R.CELLAR[k].name}</h3><p>${R.CELLAR[k].info}</p>${k === 'bett' ? btn('Schlafen', () => sleepNow(true)) : ''}${btn('Abbauen<br><small>halbes Material zurück</small>', () => { R.removeCellar(f, r, slot); close(); })}` : null);
    sheet(() => R.floors()[f][r].items[slot] ? null : `<h3>Was kommt hierhin?</h3>${Object.entries(R.CELLAR).map(([id, c]) => btn(`${c.name}<br><small>${cost(c.cost)} · ${c.info}</small>`, () => { if (R.placeCellar(f, r, slot, id, ...here())) { R.save(); beep(620, .2); close(); } })).join('')}`);
  }

  el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, s: scroll, moved: 0 }; });
  el.addEventListener('pointermove', e => { if (!down) return; down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y)); if (down.moved > 10) scroll = down.s + (down.y - e.clientY) * W / innerWidth; });
  el.addEventListener('pointercancel', () => { down = null; });
  el.addEventListener('pointerup', e => {
    const d = down; down = null; if (!d || d.moved > 10) return;
    const x = e.clientX * W / innerWidth, y = e.clientY * W / innerWidth + scroll;
    if (x > 40 && x < 155 && y > plate.dy && y < plate.dy + 26) return panel();
    const list = rooms(), n = Math.floor((y - TOP - 14) / RH), hit = list[n]; if (!hit) return close();
    const ry = y - (TOP + 16 + n * RH);
    // nächstgelegener Platz; vordere Reihe liegt tiefer
    let best = null, dist = 30;
    SPOTS.forEach(([sx, depth], slot) => { const k = hit.data.items[slot], h = k ? sprite(k).h : 14, mid = BASE[depth] - h / 2, q = Math.hypot(x - sx, (ry - mid) * (k && h > 30 ? .7 : 1.2)); if (q < dist) { dist = q; best = slot; } });
    if (best === null) return close();
    slotSheet(hit.f, hit.r, best);
  });

  return {
    get open() { return open; },
    show() { open = true; scroll = 0; el.hidden = false; $('tags').hidden = $('goal').hidden = $('arrow').hidden = true; frame(0); refresh(); },
    close() { open = false; el.hidden = true; $('tags').hidden = $('goal').hidden = false; close(); refresh(); },
    dig: panel, render: frame,
    spot: (f, r, slot) => { const n = rooms().findIndex(o => o.f === f && o.r === r), [x, depth] = SPOTS[slot], k = R.floors()[f][r].items[slot]; return [x * innerWidth / W, (TOP + 16 + n * RH + BASE[depth] - (k ? sprite(k).h / 2 : 5) - scroll) * innerWidth / W]; },
  };
}
