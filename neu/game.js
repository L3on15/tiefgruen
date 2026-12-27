// Darstellung und Steuerung: Antippen = hinlaufen, gedrückt halten = folgen. Die Welten werden nur einmal gebaut.
import * as THREE from '../three.js';
import * as R from './rules.js';
const { MAT, GEAR, ZONES, LOOT, BUILD } = R;
const $ = id => document.getElementById(id);
const hadSave = R.load();
let S = R.S;

// ---------- Grafik-Grundlagen ----------
const cv = $('c');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
let dpr = Math.min(2, devicePixelRatio || 1); renderer.setPixelRatio(dpr);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);
const mats = {};
const mat = (c, o) => { const k = c + JSON.stringify(o || ''); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color: c, roughness: .9, ...o })); };
const CUBE = new THREE.BoxGeometry(1, 1, 1);
function box(p, c, w, h, d, x, y, z, o) { const m = new THREE.Mesh(CUBE, mat(c, o)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = h > .1; m.receiveShadow = true; p.add(m); return m; }
function makeScene(bg, sky, ground, hemiI, sunI) {
  const s = new THREE.Scene(); s.background = new THREE.Color(bg); s.add(new THREE.HemisphereLight(sky, ground, hemiI));
  const sun = new THREE.DirectionalLight('#ffe9c4', sunI); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 90 }); s.add(sun, sun.target); s.userData.sun = sun; return s;
}
const lib = {}, loader = new THREE.GLTFLoader();
async function loadModels() {
  window.createImageBitmap = undefined;
  const res = await fetch('models.json'); if (!res.ok) throw new Error('models ' + res.status);
  await Promise.all(Object.entries(await res.json()).map(async ([k, v]) => { lib[k] = await loader.parseAsync(Uint8Array.from(atob(v), c => c.charCodeAt(0)).buffer, ''); lib[k].scene.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); }));
}
// Modell auf Zielbreite bringen und auf den Boden stellen
function model(k, size) {
  const g = new THREE.Group(), o = lib[k].scene.clone(); g.add(o);
  const b = new THREE.Box3().setFromObject(o), d = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), s = size / Math.max(d.x, d.z, k === 'streetlight' || k === 'watertower' || /tree|dead|pine/.test(k) ? d.y : 0);
  o.scale.setScalar(s); o.position.set(-c.x * s, -b.min.y * s, -c.z * s); g.userData.size = d.multiplyScalar(s); return g;
}
function put(p, k, size, x, z, r = 0, y = 0) { const m = model(k, size); m.position.set(x, y, z); m.rotation.y = r; p.add(m); return m; }

// ---------- Wegfindung auf feinem Raster ----------
const CELL = .5;
function makeGrid(half) {
  const n = Math.round(half * 2 / CELL), block = new Uint8Array(n * n);
  const G = { half, n, block,
    idx: (x, z) => { const i = Math.floor((x + half) / CELL), j = Math.floor((z + half) / CELL); return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i; },
    free: (x, z) => { const i = G.idx(x, z); return i >= 0 && !block[i]; },
    pos: i => [(i % n + .5) * CELL - half, (Math.floor(i / n) + .5) * CELL - half],
    fill(x, z, w, d, v = 1) { for (let a = x - w / 2; a < x + w / 2; a += CELL / 2) for (let b = z - d / 2; b < z + d / 2; b += CELL / 2) { const i = G.idx(a, b); if (i >= 0) block[i] = v; } },
  };
  return G;
}
function clear(G, ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), steps = Math.ceil(d / (CELL / 3)); for (let i = 1; i <= steps; i++) if (!G.free(ax + (bx - ax) * i / steps, az + (bz - az) * i / steps)) return false; return true; }
function findPath(G, ax, az, bx, bz) {
  const start = G.idx(ax, az); let goal = G.idx(bx, bz); if (goal < 0) return null;
  if (G.free(bx, bz) && clear(G, ax, az, bx, bz)) return [[bx, bz]];
  const { n, block } = G, cost = new Map([[start, 0]]), from = new Map(), heap = [[0, start]];
  const push = (f, i) => { heap.push([f, i]); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let p = 0; for (;;) { let c = p * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; p = c; } } return top; };
  const gx = goal % n, gz = Math.floor(goal / n); let best = start, bestH = Infinity, seen = 0;
  while (heap.length && seen++ < 9000) {
    const [, i] = pop(), x = i % n, z = Math.floor(i / n), h = Math.hypot(x - gx, z - gz);
    if (h < bestH) { bestH = h; best = i; }
    if (i === goal) break;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const a = x + dx, b = z + dz, j = b * n + a; if ((!dx && !dz) || a < 0 || b < 0 || a >= n || b >= n || block[j] || (dx && dz && (block[z * n + a] || block[b * n + x]))) continue;
      const c = cost.get(i) + (dx && dz ? 1.414 : 1);
      if (c < (cost.get(j) ?? Infinity)) { cost.set(j, c); from.set(j, i); push(c + Math.hypot(a - gx, b - gz), j); }
    }
  }
  const raw = []; for (let i = best; i !== start && i !== undefined; i = from.get(i)) raw.unshift(G.pos(i));
  // Ecken abkürzen, damit die Figur natürlich läuft
  const path = []; let [px, pz] = [ax, az];
  for (let i = 0; i < raw.length; i++) if (i === raw.length - 1 || !clear(G, px, pz, ...raw[i + 1])) { path.push(raw[i]); [px, pz] = raw[i]; }
  return path;
}

// ---------- Stadt ----------
const HALF = 80, HATCH = [0, 0];
const zoneAt = (x, z) => Math.hypot(x, z) < 30 ? 'stadt' : Math.abs(x) > Math.abs(z) ? (x > 0 ? 'strahlung' : 'gift') : (z < 0 ? 'kalt' : 'stadt');
let town, townGrid, things = [], snow, decor = [];
function seeded(seed) { let s = seed % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function paintGround(rnd) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), px = v => (v + HALF + 10) / (HALF * 2 + 20) * 1024, sc = 1024 / (HALF * 2 + 20);
  const colors = { stadt: '#8d9468', gift: '#8c9a3c', kalt: '#cfd9df', strahlung: '#a08a78' };
  for (let y = 0; y < 1024; y += 8) for (let x = 0; x < 1024; x += 8) { const wx = x / sc - HALF - 10, wz = y / sc - HALF - 10; g.fillStyle = colors[zoneAt(wx + (rnd() - .5) * 5, wz + (rnd() - .5) * 5)]; g.fillRect(x, y, 8, 8); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < .5 ? '#0000001a' : '#ffffff14'; g.beginPath(); g.arc(rnd() * 1024, rnd() * 1024, 1 + rnd() * 6, 0, 7); g.fill(); }
  for (let r = -64; r <= 64; r += 32) for (const v of [0, 1]) { // Straßen
    const at = r + 16, w = (a, b, col, dash) => { g.strokeStyle = col; g.lineWidth = b * sc; g.setLineDash(dash || []); g.beginPath(); v ? (g.moveTo(px(at), 0), g.lineTo(px(at), 1024)) : (g.moveTo(0, px(at)), g.lineTo(1024, px(at))); g.stroke(); };
    w(0, 6.4, '#8a857c'); w(0, 5, '#4a4b4f'); w(0, .18, '#d9c978', [2 * sc, 2 * sc]);
  }
  g.setLineDash([]); for (let i = 0; i < 260; i++) { g.strokeStyle = '#00000055'; g.lineWidth = 1; let x = rnd() * 1024, y = rnd() * 1024; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += rnd() * 24 - 12, y += rnd() * 24 - 12); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const PROPS = { box: ['box_A', 1.1], trash: ['trash_A', 1.2], tree: ['dead', 3.4], bush: ['tree', 1.9], dumpster: ['dumpster', 2.2], car: ['car_sedan', 3], hydrant: ['firehydrant', .7] };
function buildTown() {
  const rnd = seeded(S.seed), pick = a => a[Math.floor(rnd() * a.length)];
  town = makeScene('#aebdc4', '#dfeaff', '#6d6248', 1.5, 2.3); townGrid = makeGrid(HALF); things = []; decor = [];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 20, HALF * 2 + 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: paintGround(rnd), roughness: 1 })); ground.receiveShadow = true; town.add(ground);
  const taken = [[0, 0, 4]], room = (x, z, r) => taken.every(([a, b, c]) => Math.hypot(a - x, b - z) > r + c);
  const chunks = {}, chunk = (x, z) => { const k = Math.floor(x / 24) + ',' + Math.floor(z / 24); if (!chunks[k]) town.add(chunks[k] = new THREE.Group()); return chunks[k]; };
  const thing = (type, key, size, x, z, rot) => {
    const g = put(chunk(x, z), key, size, x, z, rot), d = g.userData.size, turned = Math.abs(Math.sin(rot)) > .7;
    const w = type === 'tree' ? .6 : turned ? d.z : d.x, dp = type === 'tree' ? .6 : turned ? d.x : d.z;
    townGrid.fill(x, z, w, dp); taken.push([x, z, Math.max(w, dp) / 2]);
    if (type) things.push({ id: 'l' + things.length, type, x, z, w, d: dp, h: Math.min(d.y, 4), g });
    return g;
  };
  // Häuserblöcke entlang der Straßen
  for (let bx = -64; bx <= 64; bx += 32) for (let bz = -64; bz <= 64; bz += 32) for (const [dx, dz, rot] of [[-7, -7, 0], [7, -7, -Math.PI / 2], [-7, 7, Math.PI / 2], [7, 7, Math.PI]]) {
    const x = bx + dx, z = bz + dz, dist = Math.hypot(x, z); if (dist < 12 || rnd() < .18 || Math.abs(x) > HALF - 5 || Math.abs(z) > HALF - 5) continue;
    const type = dist < 34 ? (rnd() < .8 ? 'haus' : 'laden') : dist < 56 ? pick(['haus', 'laden', 'laden', 'werkhalle']) : pick(['laden', 'werkhalle', 'werkhalle', 'tresor']);
    const key = { haus: pick(['building_A', 'building_B', 'building_C']), laden: pick(['building_D', 'building_E']), werkhalle: pick(['building_F', 'building_G']), tresor: 'building_H' }[type];
    thing(type, key, 7.5, x, z, rot);
  }
  const scatter = (type, count, near = 7, far = HALF - 3) => { for (let i = 0, tries = 0; i < count && tries < count * 30; tries++) { const x = (rnd() * 2 - 1) * far, z = (rnd() * 2 - 1) * far, [k, s] = PROPS[type]; if (Math.hypot(x, z) < near || !room(x, z, s / 2 + .6)) continue; const key = type === 'car' ? pick(['car_sedan', 'car_hatchback', 'car_taxi', 'car_police', 'car_stationwagon']) : type === 'box' && rnd() < .5 ? 'box_B' : type === 'trash' && rnd() < .5 ? 'trash_B' : k; thing(type, key, s, x, z, rnd() * 6.28); i++; } };
  scatter('box', 8, 5, 20); scatter('tree', 6, 6, 20); // Startgebiet: immer etwas zu tun
  scatter('car', 60); scatter('dumpster', 36); scatter('box', 90); scatter('trash', 60); scatter('tree', 110); scatter('bush', 60); scatter('hydrant', 26, 8);
  for (let i = 0; i < 90; i++) { const x = (rnd() * 2 - 1) * (HALF - 2), z = (Math.floor(rnd() * 5) - 2) * 32 + 16 + (rnd() < .5 ? -3.3 : 3.3); if (Math.abs(z) < HALF && room(x, z, .4)) thing(null, i % 3 ? 'streetlight' : 'bench', i % 3 ? 3.2 : 1.6, x, z, 0); }
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.28, r = 6 + rnd() * 74, x = Math.cos(a) * r, z = Math.sin(a) * r; if (room(x, z, .3)) decor.push(put(chunk(x, z), 'rock', .4 + rnd() * .6, x, z, a)); }
  staticBlock = townGrid.block.slice();
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: 900 }, (_, i) => i % 3 === 1 ? Math.random() * 8 : Math.random() * 30 - 15), 3));
  snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, transparent: true, opacity: .8 })); snow.frustumCulled = false; town.add(snow);
}
// ---------- Deine Welt: Basis, Mauer, Bunker ----------
let dyn = new THREE.Group(), staticBlock, spots = [];
const WALL = [null, ['#a9784a', .9, .25], ['#8a5a34', 1.4, .4], ['#8d98a3', 1.7, .4], ['#b9b6ad', 2, .7], ['#6f7b8a', 2.4, .6]];
function glow(g, c, x, y, z, s = .25) { const m = box(g, c, s, s, s, x, y, z, { emissive: c, emissiveIntensity: 1.2 }); m.castShadow = false; return m; }
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 16), tentGeo = new THREE.ConeGeometry(1.15, 1.7, 4);
function cyl(g, c, r, h, x, y, z) { const m = new THREE.Mesh(cylGeo, mat(c, { metalness: .3, roughness: .6 })); m.scale.set(r, h, r); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
// Geräumt wird rund um die Fahne und überall, wo deine Mauer steht oder etwas einschließt
let cleared = () => false;
function clearer() {
  if (!S.base) return () => false;
  const cells = [...Object.keys(S.base.walls), ...R.region().inside].map(k => k.split(',').map(n => n * 2));
  return t => Math.abs(t.x - S.base.x) < 5 + t.w / 2 && Math.abs(t.z - S.base.z) < 5 + t.d / 2 || cells.some(([x, z]) => Math.abs(t.x - x) < t.w / 2 + .9 && Math.abs(t.z - z) < t.d / 2 + .9);
}
function station(g, it) {
  const o = new THREE.Group(); o.position.set(it.x, 0, it.z); g.add(o); let w = 1.6, d = 1.6;
  if (it.k === 'zelt') { const t = new THREE.Mesh(tentGeo, mat('#d9772f')); t.position.y = .85; t.rotation.y = .78; t.castShadow = true; o.add(t); box(o, '#3a2416', .55, .8, .1, 0, .4, .78); }
  if (it.k === 'filter') { cyl(o, '#4f8fb8', .55, 1.2, 0, .9, 0); box(o, '#6b4a2c', 1.2, .3, 1.2, 0, .15, 0); box(o, '#dfe6ea', .7, .15, .7, 0, 1.58, 0); box(o, '#b08040', .12, .12, .5, 0, .6, .65); }
  if (it.k === 'werkbank') { put(o, 'table_medium', 1.8, 0, 0); box(o, '#8b929c', .45, .22, .28, -.3, 1, 0, { metalness: .7 }); box(o, '#c23b2e', .55, .16, .25, .4, .96, .1); }
  if (it.k === 'beet') { box(o, '#7a5232', 1.7, .3, 1.7, 0, .15, 0); box(o, '#38261a', 1.45, .08, 1.45, 0, .32, 0); if (it.g !== undefined) { const h = .12 + Math.min(2, it.g) * .14; for (let a = 0; a < 9; a++) { const x = (a % 3 - 1) * .45, z = (Math.floor(a / 3) - 1) * .45; box(o, '#57b847', h, h * 1.7, h, x, .36 + h * .8, z).rotation.y = a; if (R.ripe(it)) glow(o, '#ffb22e', x, .36 + h * 2, z, .15); } } }
  if (it.k === 'regen') { cyl(o, '#7a5a3a', .55, 1.1, 0, .55, 0); cyl(o, '#46b7e8', .48, .06, 0, 1.12, 0); }
  if (it.k === 'laterne') { put(o, 'streetlight', 2.2, 0, 0); glow(o, '#ffd27a', 0, 2.1, .3, .18); w = d = .5; }
  if (it.k === 'bank') { put(o, 'bench', 1.7, 0, 0); d = .7; }
  if (it.k === 'baum') { put(o, 'tree', 2.6, 0, 0); w = d = .7; }
  townGrid.fill(it.x, it.z, w, d); spots.push({ type: 'station', item: it, x: it.x, z: it.z, w, d, h: 1.8 });
}
function wall(g) {
  const b = S.base, reg = R.region();
  for (const k of reg.inside) { const [i, j] = k.split(',').map(Number); box(g, '#a58c66', 2, .02, 2, i * 2, .012, j * 2).castShadow = false; }
  // Fahne: hier verwaltest du alles
  const fx = b.x, fz = b.z; box(g, '#5a4632', .12, 2.6, .12, fx, 1.3, fz); box(g, '#e8583a', .9, .55, .06, fx + .5, 2.3, fz); box(g, '#8a6a40', 1.2, .5, .7, fx, .25, fz + .2); townGrid.fill(fx, fz + .1, 1.2, .9); spots.push({ type: 'flag', x: fx, z: fz, w: 1.3, d: 1, h: 2.6 });
  for (const [k, w] of Object.entries(b.walls)) {
    const [i, j] = k.split(',').map(Number), x = i * 2, z = j * 2, [c, h, t] = WALL[Math.min(5, w.l)];
    const at = (a, d) => b.walls[(i + a) + ',' + (j + d)];
    let arms = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, d]) => at(a, d)); const sideways = arms.some(([a]) => a), upright = arms.some(([, d]) => d);
    if (w.g) { // Tor: zwei Pfosten und ein Balken, du gehst hindurch
      const ax = upright && !sideways ? 0 : 1, az = 1 - ax;
      for (const s of [-.85, .85]) box(g, c, .35, h + .5, .35, x + s * ax, (h + .5) / 2, z + s * az);
      box(g, '#e0a030', ax ? 2 : .2, .2, az ? 2 : .2, x, h + .5, z); spots.push({ type: 'seg', key: k, x, z, w: ax ? 1.8 : .5, d: az ? 1.8 : .5, h: .5 }); continue;
    }
    box(g, c, t + .2, h + .15, t + .2, x, (h + .15) / 2, z);
    for (const [a, d] of arms) { if (w.l < 3) { box(g, c, a ? 1 : .14, .14, d ? 1 : .14, x + a * .5, h * .65, z + d * .5); box(g, c, .24, h, .24, x + a * .66, h / 2, z + d * .66); } else box(g, c, a ? 1 : t, h, d ? 1 : t, x + a * .5, h / 2, z + d * .5); }
    if (w.l >= 4) box(g, '#e0a030', t + .26, .15, t + .26, x, h + .22, z);
    townGrid.fill(x, z, 2, 2); spots.push({ type: 'seg', key: k, x, z, w: 1.6, d: 1.6, h: h + .2 });
  }
}
function syncWorld() {
  R.changedBase(); cleared = clearer(); townGrid.block.set(staticBlock); dyn.removeFromParent(); dyn = new THREE.Group(); town.add(dyn); spots = [];
  for (const t of things) {
    if (!t.g) continue;
    const gone = cleared(t), empty = !!S.looted[t.id], house = t.w > 4;
    t.g.visible = !gone && (house || !empty);
    if (t.g.visible) townGrid.fill(t.x, t.z, t.w, t.d); else townGrid.fill(t.x, t.z, t.w, t.d, 0);
    if (house && empty && !gone) glow(dyn, '#5ee08a', t.x, t.h + 1.5, t.z, .6);
  }
  for (const o of decor) o.visible = !(S.base && Math.hypot(o.position.x - S.base.x, o.position.z - S.base.z) < 8) && !R.region().inside.has(R.cell(o.position.x, o.position.z)) && !S.base?.walls[R.cell(o.position.x, o.position.z)];
  if (S.base) { wall(dyn); for (const it of S.base.items) station(dyn, it); }
  for (const b of S.bunkers) {
    cyl(dyn, '#8a8f86', 2, .9, b.x, .45, b.z); cyl(dyn, '#6f756c', 1.4, .5, b.x, 1.1, b.z); box(dyn, '#e59a24', 1.1, .9, .3, b.x, .55, b.z + 1.95); box(dyn, '#333', .12, 1.6, .12, b.x - .8, 2.1, b.z); glow(dyn, '#ff5a3a', b.x - .8, 2.95, b.z, .22);
    townGrid.fill(b.x, b.z, 3.4, 3.4); spots.push({ type: 'bunker', b, x: b.x, z: b.z, w: 4, d: 4, h: 2 });
  }
  if (!townGrid.free(hero.position.x, hero.position.z)) for (let r = .5; r < 8; r += .5) { const p = [...Array(16).keys()].map(i => [hero.position.x + Math.cos(i * .39) * r, hero.position.z + Math.sin(i * .39) * r]).find(q => townGrid.free(...q)); if (p) { hero.position.set(p[0], 0, p[1]); break; } }
}

// ---------- Figur ----------
let hero, mixer, clips = {}, playing = '', path = [], pending = null, work = null, ring;
function setupHero() {
  hero = lib.hero.scene; hero.traverse(o => { if (/sword|crossbow|knife|dagger|throwable|cape/i.test(o.name)) o.visible = false; if (o.isMesh) o.frustumCulled = false; });
  hero.scale.setScalar(.75); mixer = new THREE.AnimationMixer(hero);
  for (const [k, names] of [['idle', ['Idle']], ['run', ['Running_A']], ['work', ['Interact', 'PickUp']]]) clips[k] = mixer.clipAction(names.map(n => lib.hero.animations.find(a => a.name === n)).find(Boolean) || lib.hero.animations[0]);
  play('idle');
  ring = new THREE.Mesh(new THREE.RingGeometry(.35, .5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24d', transparent: true, depthWrite: false }));
}
function play(k) { if (playing === k) return; clips[playing]?.fadeOut(.15); clips[k].reset().fadeIn(.15).play(); playing = k; }
const scene = () => town, grid = () => townGrid, here = () => [hero.position.x, hero.position.z];

function walkTo(x, z, then = null) {
  const p = findPath(grid(), hero.position.x, hero.position.z, x, z); if (!p) return false;
  path = p; pending = then; work = null; $('prog').hidden = true;
  const end = p.length ? p[p.length - 1] : [hero.position.x, hero.position.z];
  ring.position.set(end[0], .06, end[1]); ring.material.opacity = 1; scene().add(ring); return true;
}
// Zum Rand eines Objekts laufen und dann handeln
function approach(t, then) {
  const G = grid(), hx = hero.position.x, hz = hero.position.z, c = [];
  for (const pad of [.6, 1.2]) { for (let a = -t.w / 2; a <= t.w / 2; a += .7) c.push([t.x + a, t.z - t.d / 2 - pad], [t.x + a, t.z + t.d / 2 + pad]); for (let b = -t.d / 2; b <= t.d / 2; b += .7) c.push([t.x - t.w / 2 - pad, t.z + b], [t.x + t.w / 2 + pad, t.z + b]); }
  const free = c.filter(p => G.free(...p)).sort((p, q) => (Math.hypot(p[0] - hx, p[1] - hz) + (p[0] - t.x + p[1] - t.z < 0 ? 3 : 0)) - (Math.hypot(q[0] - hx, q[1] - hz) + (q[0] - t.x + q[1] - t.z < 0 ? 3 : 0)));
  for (const p of free.slice(0, 5)) { const route = findPath(G, hx, hz, ...p); const e = route?.[route.length - 1] || [hx, hz]; if (route && Math.hypot(e[0] - p[0], e[1] - p[1]) < .8) return walkTo(p[0], p[1], () => { hero.rotation.y = Math.atan2(t.x - hero.position.x, t.z - hero.position.z); then(); }); }
  toast('Da kommst du nicht hin.'); return false;
}
function interact(t) {
  if (LOOT[t.type]) {
    if (S.looted[t.id]) return walkTo(t.x, t.z);
    return approach(t, () => {
      const L = LOOT[t.type];
      if (S.tool < L.tool || !R.room()) { R.loot(t.id, t.type, t.x, t.z); return refresh(); }
      work = { t: 0, time: L.time / (1 + (S.tool - L.tool) * .25), done: () => { if (R.loot(t.id, t.type, t.x, t.z)) { syncWorld(); beep(520, .12); } refresh(); nextNearby(t); } };
    });
  }
  return approach(t, () => open(t));
}
// Fließend weitermachen: liegt Kleinzeug direkt daneben, gleich mitnehmen
function nextNearby(prev) {
  if (prev.w > 4 || R.bagSize() >= R.bagCap()) return;
  const n = things.filter(t => t.g && t.g.visible && t.w < 4 && !S.looted[t.id] && LOOT[t.type].tool <= S.tool).map(t => [Math.hypot(t.x - hero.position.x, t.z - hero.position.z), t]).sort((a, b) => a[0] - b[0])[0];
  if (n && n[0] < 3.2) interact(n[1]);
}
// ---------- Blätter ----------
let builder = null, acts = [], placing = null;
const cost = c => Object.entries(c).map(([k, v]) => `<span class="${R.have(k, ...here()) >= v ? '' : 'no'}">${MAT[k]} ${v}</span>`).join(' · ');
const btn = (label, fn, off) => `<button data-a="${acts.push(fn) - 1}" ${off ? 'disabled' : ''}>${label}</button>`;
function sheet(b) { builder = b; acts = []; const h = b(); if (h == null) return close(); $('sheet').innerHTML = `<button class="x" data-x>✕</button>${h}`; $('sheet').hidden = false; }
function close() { builder = null; $('sheet').hidden = true; }
$('sheet').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) return close(); const before = builder, y = $('sheet').scrollTop; acts[b.dataset.a](); if (builder === before && before) { sheet(before); $('sheet').scrollTop = y; } refresh(); });
const changed = () => { syncWorld(); beep(620, .2); };
const list = o => Object.entries(o).filter(e => e[1] > 0).map(([k, v]) => `${MAT[k]} ${v}`).join(' · ') || 'leer';
// Packen: was bleibt hier, was nimmst du mit
function packing(store, cap) {
  const keys = Object.keys(MAT).filter(k => store[k] > 0 || S.bag[k] > 0);
  return `<p>🎒 Rucksack ${R.bagSize()}/${R.bagCap()}${cap ? ` · hier ${Object.values(store).reduce((a, b) => a + b, 0)}/${cap}` : ''}</p>` + keys.map(k => `<div class="row"><span>${MAT[k]}<br><small>hier ${store[k] || 0} · dabei ${S.bag[k] || 0}</small></span>${btn('Ablegen 5', () => R.move(store, k, -5, cap), !S.bag[k])}${btn('Nehmen 5', () => R.move(store, k, 5), !store[k] || !R.room())}</div>`).join('')
    + btn('⬇ Alles abladen (Wasser & Essen bleiben dabei)', () => R.unload(store, cap, ['wasser', 'essen']), !R.bagSize());
}
function sleepNow() { close(); const f = $('fade'), [x, z] = here(); f.textContent = `Tag ${S.day + 1}`; f.classList.add('on'); setTimeout(() => { R.sleep(x, z); syncWorld(); refresh(); f.classList.remove('on'); }, 700); }
const wearList = () => '<h4>Schutz tragen (nur eins)</h4>' + [[null, 'Ohne Schutz'], ...Object.entries(GEAR).filter(([g]) => S.gear[g]).map(([g, G]) => [g, `${G.icon} ${G.name} ${S.gear[g]}`])].map(([g, n]) => btn(`${S.wear === g ? '✅ ' : ''}${n}`, () => { S.wear = g; })).join('');
let tab = 'mauer';
function baseSheet() {
  sheet(() => {
    const b = S.base, tabs = `<div class="row">${[['mauer', '🧱 Mauer'], ['lager', '📦 Vorrat'], ['bauen', '🔨 Bauen']].map(([k, n]) => btn(n, () => { tab = k; }, tab === k)).join('')}</div>`;
    if (tab === 'mauer') {
      const reg = R.region(), ws = Object.values(b.walls), low = ws.length ? Math.min(...ws.map(w => w.l)) : 0, n = ws.filter(w => w.l === low).length;
      return `<h3>🚩 Deine Basis</h3>${tabs}<p>${!reg.closed || !reg.level ? '<b>Mauer offen</b> – sie schützt erst, wenn sie die Fahne rundum einschließt.' : `<b>Geschlossen · ${R.wallName(reg.level)}</b> (schwächstes Stück: Stufe ${reg.level})`}</p><p>Umwelt Stärke ${R.threat()} ${reg.level >= R.threat() ? '✅' : '⚠️'} · alle 3 Tage Sturm · ${ws.length} Stücke</p>`
        + btn(`✏️ Mauer ziehen<br><small>je Stück ${cost(R.segmentCost(1))}</small>`, () => wallMode('wall'))
        + (ws.length ? btn(`Schwächste ${n} Stücke → ${R.wallName(low + 1)}<br><small>je Stück ${cost(R.segmentCost(low + 1))} · so weit das Material reicht</small>`, () => { if (R.upgradeWeakest(...here())) changed(); }, !R.can(R.segmentCost(low + 1), ...here())) : '');
    }
    if (tab === 'lager') return `<h3>📦 Vorratskiste</h3>${tabs}${packing(b.store)}`;
    return `<h3>🔨 Bauen</h3>${tabs}<p>Wählen, dann auf den Boden in deiner Basis tippen.</p>` + Object.entries(BUILD).map(([k, o]) => btn(`${o.name}<br><small>${cost(o.cost)} – ${o.info}</small>`, () => { placing = k; close(); toast('Tippe auf den Bauplatz.'); }, !R.can(o.cost, ...here()))).join('');
  });
}
// Zeichenmodus: mit dem Finger Stücke ziehen
let tool = null, lastCell = null;
function wallMode(t) {
  tool = t; placing = null; path = []; pending = work = null; if (t) close();
  $('mode').hidden = !t;
  if (t) for (const b of $('mode').children) b.classList.toggle('on', b.dataset.t === t);
}
$('mode').onclick = e => { const b = e.target.closest('button'); if (b) wallMode(b.dataset.t || null); };
function paint(x, y) {
  const p = ground(x, y); if (!p) return;
  const to = [Math.round(p.x / 2), Math.round(p.z / 2)], from = lastCell || to; let [i, j] = from, did = false;
  // lückenlos von Feld zu Feld, nie schräg
  for (let guard = 0; guard < 40; guard++) {
    const k = i + ',' + j;
    if (tool === 'erase') did = R.removeWall(k) || did; else { const res = R.placeWall(i, j, tool === 'gate', ...here()); if (res === null) { wallMode(null); break; } did = res || did; }
    if (i === to[0] && j === to[1]) break;
    if (Math.abs(to[0] - i) >= Math.abs(to[1] - j)) i += Math.sign(to[0] - i); else j += Math.sign(to[1] - j);
  }
  lastCell = to;
  if (did) { syncWorld(); beep(tool === 'erase' ? 200 : 340, .06); }
  refresh();
}
function open(s) {
  if (s.type === 'flag') return baseSheet();
  if (s.type === 'seg') return sheet(() => { const w = S.base.walls[s.key]; if (!w) return null; return `<h3>${w.g ? '🚪 Tor' : '🧱 Mauerstück'} · ${R.wallName(w.l)}</h3>` + btn(`Verstärken → ${R.wallName(w.l + 1)}<br><small>${cost(R.segmentCost(w.l + 1))}</small>`, () => { if (R.upgradeSegment(s.key, ...here())) changed(); }, !R.can(R.segmentCost(w.l + 1), ...here())) + (w.g ? '' : btn(`Zum Tor machen<br><small>${cost(R.GATE_COST)}</small>`, () => { const [i, j] = s.key.split(',').map(Number); R.placeWall(i, j, true, ...here()); changed(); }, !R.can(R.GATE_COST, ...here()))) + btn('✕ Abreißen', () => { R.removeWall(s.key); syncWorld(); close(); }); });
  if (s.type === 'bunker') return sheet(() => { const b = s.b; return `<h3>🛡️ Bunker · Stufe ${b.lvl}</h3><p>Hier bist du vor der Umwelt sicher. Zum Schlafen brauchst du 1 Wasser und 1 Essen (hier oder dabei).</p>` + btn('🌙 Hier schlafen', sleepNow) + '<h4>Vorräte</h4>' + packing(b.store, R.bunkerCap(b)) + wearList() + btn(`Ausbauen<br><small>${cost(R.bunkerCost(b))}</small>`, () => { if (R.upgradeBunker(b)) changed(); }, !R.can(R.bunkerCost(b), ...here())); });
  const it = s.item;
  sheet(() => {
    if (!S.base.items.includes(it)) return null;
    const o = BUILD[it.k], at = here(); let h = `<h3>${o.name}</h3><p>${o.info}</p>`;
    if (it.k === 'zelt') h += btn('🌙 Schlafen', sleepNow) + wearList();
    if (it.k === 'filter') h += btn(`2 trüb → 2 sauber<br><small>trüb vorhanden: ${R.have('dreck', ...at)}</small>`, () => R.filter(...at), R.have('dreck', ...at) < 2);
    if (it.k === 'beet') h += it.g === undefined ? btn('🌱 Einpflanzen (1 Saat, 1 Wasser)', () => { R.plant(it, ...at); changed(); }, !R.have('saat', ...at) || !(R.have('dreck', ...at) + R.have('wasser', ...at))) : R.ripe(it) ? btn('🧺 Ernten', () => { R.harvest(it); changed(); }) : `<p>Noch ${2 - it.g} Nächte.</p>`;
    if (it.k === 'werkbank') h += [['tool', `🔧 ${R.toolName(S.tool + 1)}`, R.toolCost()], ['sack', '🎒 Größerer Rucksack', R.sackCost()], ...Object.entries(GEAR).map(([g, G]) => [g, `${G.icon} ${G.name} Stufe ${(S.gear[g] || 0) + 1}`, R.gearCost(g)])].map(([k, n, c]) => btn(`${n}<br><small>${cost(c)}</small>`, () => { if (R.craft(k, ...at)) beep(660, .25); }, !R.can(c, ...at))).join('') + wearList();
    return h + btn('✕ Abreißen', () => { S.base.items.splice(S.base.items.indexOf(it), 1); syncWorld(); close(); });
  });
}
function stock() {
  sheet(() => { const g = R.goal(); return `<h3>🎒 Rucksack ${R.bagSize()}/${R.bagCap()}</h3><p>${list(S.bag)}</p><p>🔧 ${R.toolName(S.tool)}</p><h4>🎯 ${g.text}: ${g.have}/${g.need}</h4>` + (S.base ? '' : btn('🚩 Basis HIER gründen<br><small>Alles im Umkreis wird geräumt. Der Platz ist endgültig.</small>', () => { if (R.found(...here())) { syncWorld(); close(); } }))
    + btn(`🛡️ Bunker hier bauen<br><small>${cost(R.BUNKER_COST)}</small>`, () => { if (R.buildBunker(...here())) { changed(); close(); } }, !R.can(R.BUNKER_COST, ...here()) || R.inBase(...here())) + wearList()
    + `<h4>Deine Orte</h4><p>${S.base ? `Basis: ${list(S.base.store)}` : 'Noch keine Basis.'}</p>${S.bunkers.map((b, i) => `<p>Bunker ${i + 1}: ${list(b.store)}</p>`).join('')}` + btn('Neues Spiel', () => sheet(() => '<h3>Wirklich alles löschen?</h3>' + btn('Ja, neu anfangen', () => { R.reset(); R.save(); location.reload(); }))); });
}
$('drink').onclick = () => { if (R.consume('wasser', ...here())) beep(600, .1); refresh(); };
$('eat').onclick = () => { if (R.consume('essen', ...here())) beep(360, .1); refresh(); };
$('bag').onclick = () => { wallMode(null); placing = null; stock(); };
$('travel').onclick = () => { wallMode(null); if (!S.base) return stock(); if (R.inBase(...here())) { tab = 'bauen'; return baseSheet(); } walkTo(S.base.x, S.base.z); };

// ---------- Anzeige ----------
let audio;
function beep(f, d) { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .7, t + d); g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); } catch (e) { /* ohne Ton */ } }
function toast(t) { const d = document.createElement('div'); d.textContent = t; $('toast').append(d); setTimeout(() => d.remove(), 2200); while ($('toast').children.length > 3) $('toast').firstChild.remove(); }
const bar = (n, v, c) => `<div class="glass need">${n}<i><u style="width:${Math.max(0, v)}%;background:${c}"></u></i></div>`;
let lastHud = '';
function hud() {
  const [x, z] = here(), zone = zoneAt(x, z), need = R.danger(zone, Math.hypot(x, z)), safe = R.sheltered(x, z);
  const h = bar('💧 Durst', S.durst, '#46b7e8') + bar('🍲 Hunger', S.hunger, '#f29a3a') + bar('🛡️ Schutz', S.schutz, S.schutz < 35 ? '#ff5a4a' : '#a987f0');
  const where = R.bunkerAt(x, z) ? '🛡️ Bunker' : R.inBase(x, z) ? '🚩 Basis' : `${ZONES[zone].icon} ${ZONES[zone].name}`;
  const info = `<div class="glass">Tag ${S.day} · ${where}${need ? ` ${need}${safe || R.protect(zone) >= need ? ' ✅' : ' ⚠️'}` : ''}</div><div class="glass">🌪️ ${R.threat()} · 🎒 ${R.bagSize()}/${R.bagCap()}</div>`;
  $('travel').textContent = !S.base ? '🚩 Basis' : R.inBase(x, z) ? '🔨 Bauen' : '🏠 Heim';
  if (h + info === lastHud) return; lastHud = h + info; $('needs').innerHTML = h; $('info').innerHTML = info;
}
function refresh() {
  for (const t of R.events.splice(0)) toast(t);
  const g = R.goal(); for (const t of R.events.splice(0)) toast(t);
  $('goal').textContent = `🎯 ${g.text} ${g.have}/${g.need}`;
  $('drink').textContent = `💧 ${R.have('wasser', ...here())}`; $('eat').textContent = `🥫 ${R.have('essen', ...here())}`;
  lastHud = ''; hud(); R.save();
}
$('goal').onclick = stock;

// ---------- Berühren ----------
const fingers = new Map(); let downAt = 0, moved = 0, holding = false, zoom = 1, repath = 0;
const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v2 = new THREE.Vector2(), hitp = new THREE.Vector3(), bx3 = new THREE.Box3();
function aim(x, y) { v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, camera); }
function pick(x, y) { // trifft der Finger ein Objekt? (auch hohe Häuser)
  aim(x, y); let best = null, bd = Infinity;
  for (const t of [...spots, ...things]) {
    if (Math.abs(t.x - hero.position.x) > 30 || Math.abs(t.z - hero.position.z) > 30 || (t.g && !t.g.visible)) continue;
    bx3.min.set(t.x - t.w / 2 - .15, 0, t.z - t.d / 2 - .15); bx3.max.set(t.x + t.w / 2 + .15, t.h, t.z + t.d / 2 + .15);
    const p = ray.ray.intersectBox(bx3, hitp); if (p) { const d = p.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = t; } }
  }
  return best;
}
function ground(x, y) { aim(x, y); return ray.ray.intersectPlane(floor, hitp) ? hitp : null; }
function tap(x, y) {
  if (tool) return; // beim Zeichnen übernimmt paint()
  close();
  if (placing) {
    const p = ground(x, y); if (p && R.build(placing, Math.round(p.x / 2) * 2, Math.round(p.z / 2) * 2, ...here())) { placing = null; changed(); }
    else if (!p || !R.inBase(p.x, p.z)) placing = null;
    return refresh();
  }
  const t = pick(x, y); if (t) return interact(t);
  const p = ground(x, y); if (p) walkTo(p.x, p.z);
}
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) { downAt = performance.now(); moved = 0; holding = false; lastCell = null; if (tool) paint(e.clientX, e.clientY); } });
cv.addEventListener('pointermove', e => {
  const o = fingers.get(e.pointerId); if (!o) return;
  const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
  if (other) { zoom = Math.max(.65, Math.min(1.8, zoom * Math.hypot(e.clientX - other[0], e.clientY - other[1]) / (Math.hypot(o[0] - other[0], o[1] - other[1]) || 1))); moved = 999; }
  else { moved += Math.abs(e.clientX - o[0]) + Math.abs(e.clientY - o[1]); if (tool && moved < 999) paint(e.clientX, e.clientY); }
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
});
const up = e => { if (!fingers.delete(e.pointerId)) return; if (!fingers.size) { if (!holding && moved < 14 && e.type === 'pointerup') tap(e.clientX, e.clientY); holding = false; } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

// ---------- Schleife ----------
const cam = new THREE.Vector3(); let size = '', last = 0, slow = 0, hudT = 0, saveT = 0;
function step(dt) {
  // Finger gehalten: in die Richtung laufen
  if (fingers.size === 1 && moved < 999 && performance.now() - downAt > 260 && !placing && !tool) {
    holding = true; repath -= dt;
    if (repath <= 0) { repath = .12; const [[x, y]] = fingers.values(); const p = ground(x, y); if (p) walkTo(p.x, p.z); }
  }
  if (path.length) {
    let left = (R.weak() ? 2.8 : 7) * dt; const sx = hero.position.x, sz = hero.position.z;
    while (path.length && left > 0) { const dx = path[0][0] - hero.position.x, dz = path[0][1] - hero.position.z, d = Math.hypot(dx, dz); if (d <= left) { hero.position.x = path[0][0]; hero.position.z = path[0][1]; left -= d; path.shift(); } else { hero.position.x += dx / d * left; hero.position.z += dz / d * left; left = 0; } }
    const mx = hero.position.x - sx, mz = hero.position.z - sz;
    if (mx || mz) { const want = Math.atan2(mx, mz); let diff = Math.atan2(Math.sin(want - hero.rotation.y), Math.cos(want - hero.rotation.y)); hero.rotation.y += diff * Math.min(1, dt * 14); if (!R.sheltered(...here())) R.spend(Math.hypot(mx, mz) * .045); }
    play('run');
    if (!path.length && pending) { const f = pending; pending = null; f(); }
  } else if (pending) { const f = pending; pending = null; f(); }
  else if (work) {
    play('work'); work.t += dt; const p = hero.position.clone().setY(2.4).project(camera), el = $('prog');
    el.hidden = false; el.style.left = (p.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - p.y) / 2 * innerHeight + 'px'; el.style.background = `conic-gradient(#ffd24d ${work.t / work.time * 360}deg,#0008 0)`;
    if (work.t >= work.time) { const f = work.done; work = null; el.hidden = true; f(); }
  } else play('idle');
  ring.material.opacity = Math.max(0, ring.material.opacity - dt * (path.length ? 0 : 3));
  mixer.update(dt);
  const x = hero.position.x, z = hero.position.z, zone = zoneAt(x, z); S.x = x; S.z = z;
  if (R.exposure(zone, x, z, dt) && S.schutz <= 0) { R.faint(); path = []; work = pending = null; $('prog').hidden = true; hero.position.set(S.x, 0, S.z); syncWorld(); cam.copy(hero.position); refresh(); }
  snow.visible = zone !== 'stadt' && !R.sheltered(x, z); if (snow.visible) { snow.position.set(x, 0, z); snow.material.color.set({ gift: '#c8ff4a', kalt: '#ffffff', strahlung: '#e2a8ff' }[zone]); const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 2; if (y < 0) y = 8; a.setY(i, y); } a.needsUpdate = true; }
}
// Schilder: Raumnamen im Bunker, Gebäude in der Stadt
const tags = [...Array(10)].map(() => $('tags').appendChild(document.createElement('span'))), tv = new THREE.Vector3();
function labels() {
  const near = (t) => Math.hypot(t.x - hero.position.x, t.z - hero.position.z);
  const list = [...(S.base ? [[S.base.x, 3.2, S.base.z, '🚩 Basis']] : []), ...S.bunkers.filter(b => near(b) < 25).map(b => [b.x, 3.4, b.z, `🛡️ 💧${b.store.wasser || 0} 🥫${b.store.essen || 0}`]),
    ...things.filter(t => t.w > 4 && LOOT[t.type] && t.g.visible && !S.looted[t.id] && near(t) < 18).sort((a, b) => near(a) - near(b)).slice(0, 4).map(t => [t.x, t.h + .8, t.z, `${S.tool < LOOT[t.type].tool ? '🔒 ' : '🔍 '}${LOOT[t.type].name}`])];
  camera.updateMatrixWorld();
  tags.forEach((el, i) => { const l = list[i]; el.hidden = !l || !$('sheet').hidden; if (el.hidden) return; tv.set(l[0], l[1], l[2]).project(camera); if (el.textContent !== l[3]) el.textContent = l[3]; el.style.transform = `translate(${(tv.x + 1) / 2 * innerWidth}px,${(1 - tv.y) / 2 * innerHeight}px) translate(-50%,-50%)`; });
}
function render(dt) {
  const w = innerWidth, h = innerHeight; if (size !== w + 'x' + h + 'x' + dpr) { size = w + 'x' + h + 'x' + dpr; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); }
  const half = 8.5 / zoom * Math.max(1, w / h);
  camera.left = -half; camera.right = half; camera.top = half * h / w; camera.bottom = -half * h / w;
  cam.lerp(hero.position, 1 - Math.exp(-dt * 7));
  const lift = $('sheet').hidden ? 0 : .2; camera.setViewOffset(w, h, 0, h * lift, w, h);
  camera.position.set(cam.x + 40, 48, cam.z + 40); camera.lookAt(cam); camera.updateProjectionMatrix();
  const sun = scene().userData.sun; sun.position.set(cam.x - 12, 26, cam.z + 9); sun.target.position.copy(cam);
  // Pfeil zur Luke
  const far = S.base && Math.hypot(hero.position.x - S.base.x, hero.position.z - S.base.z) > 14, arrow = $('arrow'); arrow.hidden = !far;
  if (far) { camera.updateMatrixWorld(); const p = new THREE.Vector3(S.base.x, 0, S.base.z).project(camera), a = Math.atan2(-p.y * h, p.x * w); arrow.style.transform = `translate(-50%,-50%) translate(${Math.cos(a) * w * .42}px,${Math.sin(a) * h * .28}px) rotate(${a}rad)`; }
  renderer.render(scene(), camera); labels();
}
function loop(ms) {
  requestAnimationFrame(loop); const raw = (ms - last) / 1000, dt = Math.min(.05, raw || .016); last = ms; if (document.hidden) return;
  // Schwaches Gerät: Auflösung senken statt ruckeln
  if (raw > .028 && raw < .2) { if (++slow > 90 && dpr > 1) { dpr = Math.max(1, dpr - .35); slow = 0; } } else slow = Math.max(0, slow - 1);
  step(dt); render(dt);
  if ((hudT += dt) > .25) { hudT = 0; hud(); } if ((saveT += dt) > 4) { saveT = 0; R.save(); }
}
addEventListener('pagehide', () => R.save());

loadModels().then(() => {
  setupHero(); buildTown(); town.add(hero); hero.position.set(S.x, 0, S.z); syncWorld();
  cam.copy(hero.position); refresh(); $('load').hidden = true; requestAnimationFrame(loop);
  if (!hadSave) sheet(() => '<h3>Such dir deinen Platz</h3><p>Lauf herum und plündere. Wo es dir gefällt, tippst du unten auf <b>🚩 Basis</b> – dort baust du deine Mauer.</p><p>Draußen kannst du über <b>🎒 Vorrat</b> Bunker errichten. Sie sind leer, bis du sie füllst.</p>');
}).catch(e => { console.error(e); $('load').textContent = 'Laden fehlgeschlagen. Bitte neu öffnen.'; });
navigator.serviceWorker?.register('../sw.js').catch(() => {});
window.game = { wallMode, camera, R, renderer, hero: () => hero, things: () => things, spots: () => spots, interact, walkTo, sync: syncWorld, refresh, zoneAt, step, render, grid: () => grid() }; // für Tests
