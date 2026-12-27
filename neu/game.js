// Darstellung und Steuerung: Antippen = hinlaufen, gedrückt halten = folgen. Die Welten werden nur einmal gebaut.
import * as THREE from '../three.js';
import * as R from './rules.js';
const { MAT, ROOMS, GEAR, ZONES, LOOT } = R;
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
let town, townGrid, things = [], snow;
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
  town = makeScene('#aebdc4', '#dfeaff', '#6d6248', 1.5, 2.3); townGrid = makeGrid(HALF); things = [];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 20, HALF * 2 + 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: paintGround(rnd), roughness: 1 })); ground.receiveShadow = true; town.add(ground);
  const taken = [[0, 0, 5]], room = (x, z, r) => taken.every(([a, b, c]) => Math.hypot(a - x, b - z) > r + c);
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
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.28, r = 6 + rnd() * 74, x = Math.cos(a) * r, z = Math.sin(a) * r; if (room(x, z, .3)) put(chunk(x, z), 'rock', .4 + rnd() * .6, x, z, a); }
  // Bunkerluke
  const h = new THREE.Group(); town.add(h); const cyl = (c, r, ht, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, ht, 24), mat(c, { roughness: .6, metalness: .3 })); m.position.y = y; m.castShadow = m.receiveShadow = true; h.add(m); };
  cyl('#6c737c', 2, .3, .15); cyl('#e59a24', 1.45, .25, .4); box(h, '#3a3f46', 1.8, .1, .22, 0, .58, 0); box(h, '#3a3f46', .22, .1, 1.8, 0, .58, 0);
  townGrid.fill(0, 0, 2.6, 2.6); things.push({ id: 'hatch', type: 'hatch', x: 0, z: 0, w: 4, d: 4, h: 1 });
  syncLooted();
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: 900 }, (_, i) => i % 3 === 1 ? Math.random() * 8 : Math.random() * 30 - 15), 3));
  snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, transparent: true, opacity: .8 })); snow.frustumCulled = false; town.add(snow);
}
// Leere Dinge: Häuser bekommen einen Haken, Kleinzeug verschwindet (Weg wird frei)
function syncLooted() {
  for (const t of things) if (t.g) {
    const gone = !!S.looted[t.id], house = t.w > 4;
    if (!house) { t.g.visible = !gone; townGrid.fill(t.x, t.z, t.w, t.d, gone ? 0 : 1); }
    else { if (gone && !t.tick) { t.tick = box(town, '#5ee08a', .7, .2, .7, t.x, t.h + 1.6, t.z, { emissive: '#2fae5a', emissiveIntensity: .8 }); } if (t.tick) t.tick.visible = gone; }
  }
}

// ---------- Bunker ----------
const RW = 8, ORDER = ['wohn', 'wasser', 'werk', 'anbau', 'lager', 'strom'];
const roomCenter = k => { const i = ORDER.indexOf(k); return [(i % 2 - .5) * RW, (Math.floor(i / 2) - 1) * RW]; };
const roomAt = (x, z) => ORDER.find(k => { const [a, b] = roomCenter(k); return Math.abs(x - a) < RW / 2 && Math.abs(z - b) < RW / 2; });
let bunker, bunkerGrid, dekoObjs = [], spots = [], plants = [];
const DEKO = { couch_pillows: ['Sofa', 2.4], armchair_pillows: ['Sessel', 1.3], table_medium: ['Tisch', 1.6], chair_A_wood: ['Stuhl', .8], lamp_standing: ['Stehlampe', .7], rug_oval_A: ['Teppich rund', 2.4], rug_rectangle_stripes_A: ['Teppich', 2.6], cactus_medium_A: ['Kaktus', .7], shelf_B_large_decorated: ['Regal', 1.8], cabinet_medium_decorated: ['Schrank', 1.5], pictureframe_standing_A: ['Foto', .5], bed_double_A: ['Doppelbett', 2.8] };
function buildBunker() {
  bunker = makeScene('#14161a', '#ffe6c2', '#3a2c22', 1.25, 1.1); bunkerGrid = makeGrid(13); bunkerGrid.block.fill(1); spots = []; plants = []; dekoObjs = [];
  box(bunker, '#2c2a28', 19, 1, 27, 0, -.56, 0); // Erdreich
  for (const k of ORDER) {
    const l = S.rooms[k], [cx, cz] = roomCenter(k), g = new THREE.Group(); g.position.set(cx, 0, cz); bunker.add(g);
    const floor = !l ? '#4b443c' : ['#8b8d90', '#9a7b58', '#a5825c', '#b08b60'][Math.min(3, l - 1)];
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) box(g, floor, 1.96, .1, 1.96, a * 2 - 3, -.05, b * 2 - 3).material = mat((a + b) % 2 && l ? shade(floor, .94) : floor);
    // Wände hinten und links, niedrige Trennwände mit Durchgang
    const wall = l >= 3 ? '#c9b79a' : '#8f959b';
    const left = cx < 0, top = ORDER.indexOf(k) < 2;
    if (top) box(g, wall, RW, 2.6, .4, 0, 1.3, -RW / 2); else for (const s of [-2.6, 2.6]) box(g, wall, 2.8, .7, .25, s, .35, -RW / 2);
    if (left) box(g, wall, .4, 2.6, RW, -RW / 2, 1.3, 0); else { for (const s of [-2.6, 2.6]) box(g, wall, .25, .7, 2.8, -RW / 2, .35, s); box(g, wall, .4, 1.1, RW, RW / 2, .55, 0); }
    if (ORDER.indexOf(k) > 3) box(g, wall, RW, .5, .4, 0, .25, RW / 2);
    box(g, '#e59a24', .5, .06, .5, 0, .01, 0).visible = false;
    bunkerGrid.fill(cx, cz, RW - .8, RW - .8, 0);
    if (l) furnish(g, k, l, cx, cz); else rubble(g, k, cx, cz);
  }
  // Durchgänge zwischen offenen Räumen
  for (const a of ORDER) for (const b of ORDER) { const [ax, az] = roomCenter(a), [bx, bz] = roomCenter(b); if (a !== b && Math.hypot(ax - bx, az - bz) === RW && (S.rooms[a] || S.rooms[b])) bunkerGrid.fill((ax + bx) / 2, (az + bz) / 2, ax !== bx ? 1.2 : 2, az !== bz ? 1.2 : 2, 0); }
  // Leiter nach oben
  for (const x of [-7.3, -6.5]) box(bunker, '#e59a24', .12, 3.2, .12, x, 1.6, -11.6); for (let y = .3; y < 3; y += .4) box(bunker, '#e59a24', .8, .08, .08, -6.9, y, -11.6);
  addSpot('ladder', 'wohn', -6.9, -11, 1.2, 1.2);
  S.deko.forEach(addDeko);
}
const shade = (c, f) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();
function addSpot(type, room, x, z, w, d, extra) { spots.push({ type, room, x, z, w, d, h: 1.2, ...extra }); }
function solid(k, size, x, z, r = 0, cx, cz, g) { const m = put(g, k, size, x - cx, z - cz, r), d = m.userData.size, t = Math.abs(Math.sin(r)) > .7; bunkerGrid.fill(x, z, (t ? d.z : d.x) * .85, (t ? d.x : d.z) * .85); return m; }
function rubble(g, k, cx, cz) {
  const rnd = seeded(ORDER.indexOf(k) + 5);
  for (let i = 0; i < 16; i++) put(g, i % 4 ? 'rock' : 'box_B', .6 + rnd() * 1.6, rnd() * 5 - 2.5, rnd() * 5 - 2.5, rnd() * 6);
  bunkerGrid.fill(cx, cz, 5, 5); addSpot('room', k, cx, cz, 5, 5);
}
function glow(g, c, x, y, z, s = .25) { const m = box(g, c, s, s, s, x, y, z, { emissive: c, emissiveIntensity: 1.2 }); m.castShadow = false; return m; }
function furnish(g, k, l, cx, cz) {
  const at = (dx, dz) => [cx + dx, cz + dz];
  if (S.rooms.strom || k === 'wohn') { glow(g, '#ffd98a', -1.5, 2.3, -3.7); const p = new THREE.PointLight('#ffcf8a', 6, 9, 1.6); p.position.set(0, 2.6, -1); g.add(p); }
  if (k === 'wohn') {
    solid(l >= 3 ? 'bed_double_A' : 'bed_single_A', l >= 3 ? 2.8 : 1.6, ...at(2, -2.2), 0, cx, cz, g); addSpot('bed', k, cx + 2, cz - 2.2, 2, 2.6);
    if (l >= 2) { put(g, 'rug_oval_A', 2.6, .2, 1); solid('lamp_standing', .7, ...at(.2, -3.2), 0, cx, cz, g); }
    if (l >= 4) solid('cabinet_medium_decorated', 1.5, ...at(-3.1, 1.5), Math.PI / 2, cx, cz, g);
  }
  if (k === 'wasser') {
    const tank = (x, z, s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(s, s, 1.6, 16), mat('#4f8fb8', { metalness: .4, roughness: .5 })); m.position.set(x, .8, z); m.castShadow = true; g.add(m); bunkerGrid.fill(cx + x, cz + z, s * 2, s * 2); box(g, '#dfe6ea', s * 1.2, .1, s * 1.2, x, 1.65, z); };
    for (let i = 0; i < Math.min(3, l); i++) tank(2.6 - i * 1.7, -2.6, .7); box(g, '#b08040', .15, .15, 3, 2.6, 1.9, -1.2);
    addSpot('filter', k, cx + 2.6, cz - 2.4, 2, 2);
  }
  if (k === 'werk') {
    solid('table_medium', 2.6, ...at(1.6, -2.8), 0, cx, cz, g); box(g, '#8b929c', .6, .25, .35, 1.2, 1.15, -2.8, { metalness: .7, roughness: .4 }); box(g, '#c23b2e', .7, .2, .3, 2.2, 1.1, -2.7);
    if (l >= 2) solid('shelf_A_big', 1.8, ...at(-2, -3.3), 0, cx, cz, g); if (l >= 3) solid('box_A', 1, ...at(3, -.6), .4, cx, cz, g);
    addSpot('bench', k, cx + 1.6, cz - 2.8, 2.6, 1.6);
  }
  if (k === 'anbau') for (let i = 0; i < R.bedCount(); i++) {
    const x = -2.2 + (i % 4) * 1.6, z = -2.3 + Math.floor(i / 4) * 2.2; if (i > 7) break;
    box(g, '#7a5232', 1.3, .45, 1.6, x, .22, z); box(g, '#33231a', 1.1, .08, 1.4, x, .48, z); glow(g, '#d58bff', x, 1.9, z, .18).scale.set(1, .08, .2); box(g, '#555', .05, 1.6, .05, x - .6, 1.1, z - .7);
    bunkerGrid.fill(cx + x, cz + z, 1.3, 1.6); plants[i] = new THREE.Group(); plants[i].position.set(x, .52, z); g.add(plants[i]); addSpot('plant', k, cx + x, cz + z, 1.3, 1.6, { i });
  }
  if (k === 'lager') { for (let i = 0; i < Math.min(4, l); i++) solid('shelf_A_big', 1.8, ...at(-2.4 + i * 1.7, -3.2), 0, cx, cz, g); for (let i = 0; i < Math.min(5, l + 1); i++) solid(i % 2 ? 'box_A' : 'box_B', 1, ...at(2.8, -1.5 + i), i, cx, cz, g); addSpot('store', k, cx, cz - 3, 6, 1.4); }
  if (k === 'strom') { for (let i = 0; i < Math.min(3, l); i++) { const x = -2 + i * 2; box(g, '#4e5a3c', 1.4, 1, 1, x, .5, -2.8); box(g, '#222', .9, .3, .05, x, .7, -2.27); glow(g, '#6dff9a', x - .3, .75, -2.24, .12); bunkerGrid.fill(cx + x, cz - 2.8, 1.4, 1); } addSpot('gen', k, cx, cz - 2.8, 5, 1.4); }
}
function drawPlants() {
  plants.forEach((g, i) => { if (!g) return; g.clear(); const b = S.beds[i]; if (!b) return; const s = .12 + Math.min(2, b.g) * .1;
    for (let a = 0; a < 6; a++) { box(g, '#57b847', s, s * 1.6, s, (a % 2 - .5) * .5, s * .8, (Math.floor(a / 2) - 1) * .42).rotation.y = a; if (R.ripe(i)) glow(g, '#ffb22e', (a % 2 - .5) * .5, s * 1.9, (Math.floor(a / 2) - 1) * .42, .14); } });
}
function addDeko(d, i) {
  const [, size] = DEKO[d.k], g = put(bunker, d.k, size, d.x, d.z, d.r * Math.PI / 2), dim = g.userData.size, t = d.r % 2, w = t ? dim.z : dim.x, dp = t ? dim.x : dim.z;
  if (!d.k.startsWith('rug')) bunkerGrid.fill(d.x, d.z, w * .8, dp * .8);
  dekoObjs.push(g); addSpot('deko', roomAt(d.x, d.z), d.x, d.z, w, dp, { i, h: .8 });
}
function rebuildBunker() { buildBunker(); bunker.add(hero); if (!bunkerGrid.free(hero.position.x, hero.position.z)) { const [x, z] = roomCenter('wohn'); hero.position.set(x, 0, z + 1); } drawPlants(); }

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
const inside = () => !S.out;
const scene = () => inside() ? bunker : town, grid = () => inside() ? bunkerGrid : townGrid;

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
  if (t.type === 'hatch') return approach(t, () => travel(false));
  if (LOOT[t.type]) {
    if (S.looted[t.id]) return walkTo(t.x, t.z);
    return approach(t, () => {
      const L = LOOT[t.type];
      if (S.tool < L.tool || R.bagSize() >= R.bagCap()) { R.loot(t.id, t.type, Math.hypot(t.x, t.z)); return refresh(); }
      work = { t: 0, time: L.time / (1 + (S.tool - L.tool) * .25), at: t, done: () => { if (R.loot(t.id, t.type, Math.hypot(t.x, t.z))) { syncLooted(); beep(520, .12); } refresh(); nextNearby(t); } };
    });
  }
  return approach(t, () => station(t));
}
// Fließend weitermachen: liegt Kleinzeug direkt daneben, gleich mitnehmen
function nextNearby(prev) {
  if (prev.w > 4 || R.bagSize() >= R.bagCap()) return;
  const n = things.filter(t => t.g && t.w < 4 && !S.looted[t.id] && LOOT[t.type].tool <= S.tool).map(t => [Math.hypot(t.x - hero.position.x, t.z - hero.position.z), t]).sort((a, b) => a[0] - b[0])[0];
  if (n && n[0] < 3.2) interact(n[1]);
}
function travel(out) {
  const f = $('fade'); if (f.classList.contains('on')) return;
  close(); path = []; pending = work = null; f.textContent = out ? 'Nach oben' : 'Zurück im Bunker'; f.classList.add('on'); beep(220, .3);
  setTimeout(() => {
    if (out) { S.out = true; syncLooted(); town.add(hero); hero.position.set(0, 0, 2.6); } else { R.home(); rebuildBunker(); const [x, z] = roomCenter('wohn'); hero.position.set(x - 2, 0, z + 1); }
    cam.copy(hero.position); ring.removeFromParent(); f.classList.remove('on'); refresh();
  }, 450);
}

// ---------- Blätter ----------
let builder = null, acts = [], placing = null;
const cost = c => Object.entries(c).map(([k, v]) => `<span class="${S.inv[k] >= v ? '' : 'no'}">${MAT[k]} ${v}</span>`).join(' · ') || 'kostenlos';
const btn = (label, fn, off) => `<button data-a="${acts.push(fn) - 1}" ${off ? 'disabled' : ''}>${label}</button>`;
function sheet(b) { builder = b; acts = []; const h = b(); if (h == null) return close(); $('sheet').innerHTML = `<button class="x" data-x>✕</button>${h}`; $('sheet').hidden = false; }
function close() { builder = null; $('sheet').hidden = true; }
$('sheet').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) return close(); const before = builder; acts[b.dataset.a](); if (builder === before && before) sheet(before); refresh(); });
const upgradeBtn = k => btn(`${S.rooms[k] ? `Ausbauen auf Stufe ${S.rooms[k] + 1}` : 'Raum freiräumen'}<br><small>${cost(R.roomCost(k))}</small>`, () => { if (R.upgrade(k)) { beep(660, .3); rebuildBunker(); } }, !R.can(R.roomCost(k)));
const head = k => `<h3>${ROOMS[k].icon} ${ROOMS[k].name}${S.rooms[k] ? ` · Stufe ${S.rooms[k]}` : ''}</h3><p>${ROOMS[k].info}</p>`;
function station(s) {
  sheet(() => {
    const k = s.room;
    if (s.type === 'ladder') { close(); travel(true); return null; }
    if (s.type === 'room') return S.rooms[k] ? null : head(k) + upgradeBtn(k);
    if (s.type === 'deko') { const d = S.deko[s.i]; if (!d) return null; return `<h3>${DEKO[d.k][0]}</h3>` + btn('↻ Drehen', () => { d.r = (d.r + 1) % 4; rebuildBunker(); }) + btn('✥ Woanders hinstellen', () => { S.deko.splice(s.i, 1); placing = { k: d.k, free: true }; rebuildBunker(); toast('Tippe auf den neuen Platz.'); close(); }) + btn('✕ Wegräumen', () => { S.deko.splice(s.i, 1); rebuildBunker(); close(); }); }
    let h = head(k);
    if (s.type === 'bed') h += btn('🌙 Schlafen (nächster Tag)', sleep) + btn('🛋️ Bunker einrichten', decorate);
    if (s.type === 'filter') h += btn(`Filtern: 2 trüb → ${R.filterYield()} sauber<br><small>Vorrat trüb: ${S.inv.dreck}</small>`, () => { R.filter(); beep(700, .15); }, S.inv.dreck < 2);
    if (s.type === 'plant') { const b = S.beds[s.i]; h += !b ? btn('🌱 Einpflanzen (1 Saat, 1 Wasser)', () => { R.plant(s.i); drawPlants(); }, !S.inv.saat || !(S.inv.dreck + S.inv.wasser)) : R.ripe(s.i) ? btn('🧺 Ernten', () => { R.harvest(s.i); drawPlants(); beep(800, .2); }) : `<p>Wächst … noch ${2 - b.g} Nächte.</p>`;
      if (S.beds.some((_, i) => R.ripe(i))) h += btn('🧺 Alles ernten', () => { for (let i = 0; i < R.bedCount(); i++) R.harvest(i); drawPlants(); });
      if (S.inv.saat && [...Array(R.bedCount()).keys()].some(i => !S.beds[i])) h += btn('🌱 Alle Beete bepflanzen', () => { for (let i = 0; i < R.bedCount(); i++) if (!S.beds[i] && S.inv.saat && S.inv.dreck + S.inv.wasser) R.plant(i); drawPlants(); }); }
    if (s.type === 'bench') {
      h += S.tool < R.workLimit() ? btn(`${R.toolName(S.tool + 1)} bauen<br><small>${cost(R.toolCost())}</small>`, () => { R.upgradeTool(); beep(600, .3); }, !R.can(R.toolCost())) : `<p>Für besseres Werkzeug erst die Werkstatt ausbauen.</p>`;
      for (const [g, G] of Object.entries(GEAR)) { const l = S.gear[g] || 0; h += btn(`${G.icon} ${G.name} ${l ? `Stufe ${l} → ${l + 1}` : 'bauen'}<br><small>${l >= S.rooms.werk ? 'Werkstatt ausbauen' : cost(R.gearCost(g))}</small>`, () => { R.craft(g); beep(600, .2); }, l >= S.rooms.werk || !R.can(R.gearCost(g))); }
    }
    return h + upgradeBtn(k);
  });
}
function decorate() { sheet(() => `<h3>🛋️ Einrichten</h3><p>Je Möbel 3 🪵 und 1 🧵. Mehr Möbel machen dich ausdauernder.</p>` + Object.entries(DEKO).map(([k, [n]]) => btn(n, () => { placing = { k }; close(); toast('Tippe auf den Boden. Nochmal „Vorrat“ beendet.'); }, !R.can({ holz: 3, stoff: 1 }))).join('')); }
function gearSheet() { sheet(() => `<h3>Ausrüstung für draußen</h3><p>Du kannst nur eines tragen.</p>` + [[null, 'Ohne Schutz'], ...Object.entries(GEAR).filter(([g]) => S.gear[g]).map(([g, G]) => [g, `${G.icon} ${G.name} Stufe ${S.gear[g]}`])].map(([g, n]) => btn(`${S.wear === g ? '✅ ' : ''}${n}`, () => { S.wear = g; })).join('') + btn('⬆️ Losgehen', () => { close(); travel(true); })); }
function stock() { sheet(() => { const g = R.goal(); return `<h3>🎒 Rucksack ${R.bagSize()}/${R.bagCap()}</h3><p>${Object.entries(S.bag).map(([k, v]) => `${MAT[k]} ${v}`).join(' · ') || 'leer'}</p><h3>📦 Lager</h3><p>${Object.entries(S.inv).map(([k, v]) => `${MAT[k]} ${v}`).join(' · ')}</p><h3>🎯 Ziel</h3><p>${g.text}: ${g.have}/${g.need}</p><h3>So geht’s</h3><p>Antippen: hinlaufen und benutzen. Halten: dem Finger folgen. Zwei Finger: zoomen. Trinken, Essen und Schlafen nicht vergessen.</p><p>🔧 ${R.toolName(S.tool)}</p>` + btn('Neues Spiel', () => sheet(() => '<h3>Wirklich alles löschen?</h3>' + btn('Ja, neu anfangen', () => { R.reset(); S = R.S; R.save(); location.reload(); }))); }); }
function sleep() {
  close(); const f = $('fade'); f.textContent = `Tag ${S.day + 1}`; f.classList.add('on');
  setTimeout(() => { R.sleep(); drawPlants(); syncLooted(); refresh(); f.classList.remove('on'); }, 700);
}
$('drink').onclick = () => { R.drink(); beep(600, .1); refresh(); };
$('eat').onclick = () => { R.eat(); beep(360, .1); refresh(); };
$('bag').onclick = () => { if (placing) { placing = null; toast('Einrichten beendet.'); } stock(); };
$('travel').onclick = () => { if (inside()) return gearSheet(); const h = things.find(t => t.type === 'hatch'); if (Math.hypot(hero.position.x, hero.position.z) < 6) travel(false); else interact(h); };

// ---------- Anzeige ----------
let audio;
function beep(f, d) { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .7, t + d); g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); } catch (e) { /* ohne Ton */ } }
function toast(t) { const d = document.createElement('div'); d.textContent = t; $('toast').append(d); setTimeout(() => d.remove(), 2200); while ($('toast').children.length > 3) $('toast').firstChild.remove(); }
const bar = (n, v, c) => `<div class="glass need">${n}<i><u style="width:${Math.max(0, v)}%;background:${c}"></u></i></div>`;
let lastHud = '';
function hud() {
  const zone = inside() ? 'bunker' : zoneAt(hero.position.x, hero.position.z), dist = Math.hypot(hero.position.x, hero.position.z);
  const need = inside() ? 0 : R.danger(zone, dist);
  const h = bar('💧 Durst', S.durst, '#46b7e8') + bar('🍲 Hunger', S.hunger, '#f29a3a') + (S.out ? bar('🛡️ Schutz', S.schutz, S.schutz < 35 ? '#ff5a4a' : '#a987f0') : '');
  const info = `<div class="glass">Tag ${S.day} · ${inside() ? '🏠 Bunker' : ZONES[zone].icon + ' ' + ZONES[zone].name}${need ? ` ${need}${R.protect(zone) >= need ? ' ✅' : ' ⚠️'}` : ''}</div><div class="glass">🎒 ${R.bagSize()}/${R.bagCap()}</div>`;
  if (h + info === lastHud) return; lastHud = h + info; $('needs').innerHTML = h; $('info').innerHTML = info;
}
function refresh() {
  for (const t of R.events.splice(0)) toast(t);
  const g = R.goal(); for (const t of R.events.splice(0)) toast(t);
  $('goal').textContent = `🎯 ${g.text} ${g.have}/${g.need}`;
  $('drink').textContent = `💧 ${S.inv.wasser}`; $('eat').textContent = `🥫 ${S.inv.essen}`; $('travel').textContent = inside() ? '⬆️ Raus' : '🏠 Zur Luke';
  lastHud = ''; hud(); R.save();
}
$('goal').onclick = stock;

// ---------- Berühren ----------
const fingers = new Map(); let downAt = 0, moved = 0, holding = false, zoom = 1, repath = 0;
const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v2 = new THREE.Vector2(), hitp = new THREE.Vector3(), bx3 = new THREE.Box3();
function aim(x, y) { v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, camera); }
function pick(x, y) { // trifft der Finger ein Objekt? (auch hohe Häuser)
  aim(x, y); let best = null, bd = Infinity;
  for (const t of inside() ? spots : things) {
    if (Math.abs(t.x - hero.position.x) > 30 || Math.abs(t.z - hero.position.z) > 30 || (t.g && !t.g.visible)) continue;
    bx3.min.set(t.x - t.w / 2 - .15, 0, t.z - t.d / 2 - .15); bx3.max.set(t.x + t.w / 2 + .15, t.h, t.z + t.d / 2 + .15);
    const p = ray.ray.intersectBox(bx3, hitp); if (p) { const d = p.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = t; } }
  }
  return best;
}
function ground(x, y) { aim(x, y); return ray.ray.intersectPlane(floor, hitp) ? hitp : null; }
function tap(x, y) {
  close();
  if (placing && inside()) {
    const p = ground(x, y); if (!p || !roomAt(p.x, p.z) || !S.rooms[roomAt(p.x, p.z)] || !bunkerGrid.free(p.x, p.z)) return toast('Hier ist kein Platz.');
    const px = Math.round(p.x * 2) / 2, pz = Math.round(p.z * 2) / 2;
    if (placing.free) { S.deko.push({ k: placing.k, x: px, z: pz, r: 0 }); placing = null; } else if (!R.placeDeko(placing.k, px, pz)) placing = null;
    rebuildBunker(); return refresh();
  }
  const t = pick(x, y); if (t) return interact(t);
  const p = ground(x, y); if (p) walkTo(p.x, p.z);
}
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) { downAt = performance.now(); moved = 0; holding = false; } });
cv.addEventListener('pointermove', e => {
  const o = fingers.get(e.pointerId); if (!o) return;
  const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
  if (other) { zoom = Math.max(.65, Math.min(1.8, zoom * Math.hypot(e.clientX - other[0], e.clientY - other[1]) / (Math.hypot(o[0] - other[0], o[1] - other[1]) || 1))); moved = 999; }
  else moved += Math.abs(e.clientX - o[0]) + Math.abs(e.clientY - o[1]);
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
});
const up = e => { if (!fingers.delete(e.pointerId)) return; if (!fingers.size) { if (!holding && moved < 14 && e.type === 'pointerup') tap(e.clientX, e.clientY); holding = false; } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

// ---------- Schleife ----------
const cam = new THREE.Vector3(); let size = '', last = 0, slow = 0, hudT = 0, saveT = 0;
function step(dt) {
  // Finger gehalten: in die Richtung laufen
  if (fingers.size === 1 && moved < 999 && performance.now() - downAt > 260 && !placing) {
    holding = true; repath -= dt;
    if (repath <= 0) { repath = .12; const [[x, y]] = fingers.values(); const p = ground(x, y); if (p) walkTo(p.x, p.z); }
  }
  if (path.length) {
    let left = (R.weak() ? 2.6 : inside() ? 6 : 7.2) * dt; const sx = hero.position.x, sz = hero.position.z;
    while (path.length && left > 0) { const dx = path[0][0] - hero.position.x, dz = path[0][1] - hero.position.z, d = Math.hypot(dx, dz); if (d <= left) { hero.position.x = path[0][0]; hero.position.z = path[0][1]; left -= d; path.shift(); } else { hero.position.x += dx / d * left; hero.position.z += dz / d * left; left = 0; } }
    const mx = hero.position.x - sx, mz = hero.position.z - sz;
    if (mx || mz) { const want = Math.atan2(mx, mz); let diff = Math.atan2(Math.sin(want - hero.rotation.y), Math.cos(want - hero.rotation.y)); hero.rotation.y += diff * Math.min(1, dt * 14); if (S.out) R.spend(Math.hypot(mx, mz) * .045); }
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
  if (S.out) {
    const x = hero.position.x, z = hero.position.z, zone = zoneAt(x, z), dist = Math.hypot(x, z);
    if (R.exposure(zone, dist, dt) && S.schutz <= 0) { R.faint(); path = []; work = pending = null; $('prog').hidden = true; S.out = true; travel(false); }
    snow.visible = zone !== 'stadt'; if (snow.visible) { snow.position.set(x, 0, z); snow.material.color.set({ gift: '#c8ff4a', kalt: '#ffffff', strahlung: '#e2a8ff' }[zone]); const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 2; if (y < 0) y = 8; a.setY(i, y); } a.needsUpdate = true; }
    S.x = x; S.z = z;
  }
}
// Schilder: Raumnamen im Bunker, Gebäude in der Stadt
const tags = [...Array(10)].map(() => $('tags').appendChild(document.createElement('span'))), tv = new THREE.Vector3();
function labels() {
  const list = inside()
    ? ORDER.map(k => { const [x, z] = roomCenter(k); return [x, 1.4, z, `${ROOMS[k].icon} ${ROOMS[k].name} ${S.rooms[k] || '🔨'}`]; })
    : things.filter(t => t.w > 4 && LOOT[t.type] && !S.looted[t.id]).map(t => [Math.hypot(t.x - hero.position.x, t.z - hero.position.z), t]).filter(a => a[0] < 18).sort((a, b) => a[0] - b[0]).slice(0, 4).map(([, t]) => [t.x, t.h + .8, t.z, `${S.tool < LOOT[t.type].tool ? '🔒 ' : '🔍 '}${LOOT[t.type].name}`]);
  camera.updateMatrixWorld();
  tags.forEach((el, i) => { const l = list[i]; el.hidden = !l || !$('sheet').hidden; if (el.hidden) return; tv.set(l[0], l[1], l[2]).project(camera); if (el.textContent !== l[3]) el.textContent = l[3]; el.style.transform = `translate(${(tv.x + 1) / 2 * innerWidth}px,${(1 - tv.y) / 2 * innerHeight}px) translate(-50%,-50%)`; });
}
function render(dt) {
  const w = innerWidth, h = innerHeight; if (size !== w + 'x' + h + 'x' + dpr) { size = w + 'x' + h + 'x' + dpr; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); }
  const half = (inside() ? 7.4 : 8) / zoom * Math.max(1, w / h);
  camera.left = -half; camera.right = half; camera.top = half * h / w; camera.bottom = -half * h / w;
  cam.lerp(hero.position, 1 - Math.exp(-dt * 7));
  const lift = $('sheet').hidden ? 0 : .2; camera.setViewOffset(w, h, 0, h * lift, w, h);
  camera.position.set(cam.x + 40, 48, cam.z + 40); camera.lookAt(cam); camera.updateProjectionMatrix();
  const sun = scene().userData.sun; sun.position.set(cam.x - 12, 26, cam.z + 9); sun.target.position.copy(cam);
  // Pfeil zur Luke
  const far = S.out && Math.hypot(hero.position.x, hero.position.z) > 14, arrow = $('arrow'); arrow.hidden = !far;
  if (far) { camera.updateMatrixWorld(); const p = new THREE.Vector3().project(camera), a = Math.atan2(-p.y * h, p.x * w); arrow.style.transform = `translate(-50%,-50%) translate(${Math.cos(a) * w * .42}px,${Math.sin(a) * h * .28}px) rotate(${a}rad)`; }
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
  setupHero(); buildTown(); buildBunker(); drawPlants();
  const wasOut = S.out;
  if (wasOut) { town.add(hero); hero.position.set(townGrid.free(S.x, S.z) ? S.x : 0, 0, townGrid.free(S.x, S.z) ? S.z : 2.6); }
  else { bunker.add(hero); const [x, z] = roomCenter('wohn'); hero.position.set(x - .5, 0, z + 1.5); }
  cam.copy(hero.position); refresh(); $('load').hidden = true; requestAnimationFrame(loop);
  if (!hadSave) sheet(() => '<h3>Dein Bunker</h3><p>Zwei Räume sind noch benutzbar, der Rest liegt voller Schutt.</p><p><b>Antippen</b>: hinlaufen. <b>Halten</b>: dem Finger folgen. Tippe auf die Leiter, um nach oben zu gehen und zu plündern.</p>');
}).catch(e => { console.error(e); $('load').textContent = 'Laden fehlgeschlagen. Bitte neu öffnen.'; });
navigator.serviceWorker?.register('../sw.js').catch(() => {});
window.game = { R, renderer, hero: () => hero, things: () => things, spots: () => spots, interact, walkTo, travel, zoneAt, step, render, grid: () => grid() }; // für Tests
