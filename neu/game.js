import { initZombies } from './zombies.js';
import { initPixel, pixelIcons } from './pixel.js';
import { initCellar } from './cellar.js';
// Darstellung und Steuerung: Antippen = hinlaufen, gedrückt halten = folgen. Die Welten werden nur einmal gebaut.
import * as THREE from '../three.js';
import * as R from './rules.js';
import { ICON } from './icons.js';
const { MAT, GEAR, ZONES, LOOT, BUILD } = R;
const $ = id => document.getElementById(id);
let keller = null, pixel = null;
const props = []; // Kulisse ohne Funktion, für die Pixel-Darstellung
const hadSave = R.load();
let S = R.S;

// ---------- Grafik-Grundlagen ----------
const cv = $('c');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
let dpr = Math.min(2, devicePixelRatio || 1); renderer.setPixelRatio(dpr);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const camera = new THREE.PerspectiveCamera(26, 1, 2, 400);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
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
  while (heap.length && seen++ < 90000) {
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

// ---------- Die Welt: Stadt in der Mitte, vier Gebiete ringsum ----------
const HALF = 200, LAKE = { x: 135, z: 0, a: 34, b: 52 };
const zoneAt = (x, z) => Math.hypot(x, z) < R.CITY ? 'stadt' : Math.abs(x) > Math.abs(z) ? (x > 0 ? 'see' : 'wald') : (z > 0 ? 'industrie' : 'felder');
const lakeD = (x, z) => Math.hypot((x - LAKE.x) / LAKE.a, (z - LAKE.z) / LAKE.b);
let town, townGrid, things = [], snow, decor = [], chunks = [], mapImage;
function seeded(seed) { let s = seed % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }

// Eigene Modelle aus einem Stück: ein Zeichenaufruf je Baum, damit auch Wälder flüssig bleiben
function merged(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [geo, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0] of parts) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); g.applyMatrix4(m); g.computeVertexNormals();
    c.set(color); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return out;
}
const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 });
const CON = new THREE.ConeGeometry(1, 1, 7), ICO = new THREE.IcosahedronGeometry(1, 0), CY = new THREE.CylinderGeometry(1, 1, 1, 7), BX = new THREE.BoxGeometry(1, 1, 1);
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i, i * 6.283 / n));
const SHAPE = {
  pine: merged([[CY, '#5a3d26', 0, .6, 0, .18, 1.2, .18], [CON, '#2f5a38', 0, 1.7, 0, 1.15, 1.6, 1.15], [CON, '#3a6b40', 0, 2.6, 0, .9, 1.4, .9, 0, .5, 0], [CON, '#467a48', 0, 3.4, 0, .6, 1.2, .6, 0, 1, 0]]),
  oak: merged([[CY, '#6b4a2c', 0, .8, 0, .2, 1.6, .2], [ICO, '#5f7f32', 0, 2.1, 0, 1.1, .95, 1.1], [ICO, '#74953c', .5, 2.5, .2, .75, .65, .75], [ICO, '#547330', -.55, 1.9, -.2, .7, .6, .7]]),
  bush: merged([[ICO, '#6b8a38', 0, .45, 0, .55, .5, .55], [ICO, '#56722f', .45, .3, .1, .4, .36, .4], [ICO, '#56722f', -.4, .3, -.15, .42, .38, .42], ...around(6, (i, a) => [ICO, '#c2423a', Math.cos(a) * .45, .45 + (i % 3) * .13, Math.sin(a) * .45, .08, .08, .08])]),
  pilze: merged(around(5, (i, a) => [[CY, '#efe4cc', Math.cos(a) * .45, .18, Math.sin(a) * .45, .09, .36, .09], [CON, i % 2 ? '#c8452f' : '#d9872f', Math.cos(a) * .45, .46, Math.sin(a) * .45, .3, .25, .3]]).flat()),
  stapel: merged([[-.6, .25], [0, .25], [.6, .25], [-.3, .72], [.3, .72], [0, 1.18]].flatMap(([x, y]) => [[CY, '#8a5a34', x, y, 0, .27, 2, .27, Math.PI / 2], [CY, '#d9ab72', x, y, 1.02, .22, .03, .22, Math.PI / 2]])),
  acker: merged(around(24, i => { const x = (i % 6 - 2.5) * .55, z = (Math.floor(i / 6) - 1.5) * .7; return [[CON, '#c9a43c', x, .45, z, .14, .9, .14], [ICO, '#e6c25a', x, .95, z, .1, .18, .1]]; }).flat()),
  fass: merged([[CY, '#3f6f62', 0, .6, 0, .45, 1.2, .45], [CY, '#c9902c', 0, .35, 0, .47, .08, .47], [CY, '#c9902c', 0, .85, 0, .47, .08, .47]]),
  boot: merged([[BX, '#8a3f30', 0, .35, 0, 1.3, .5, 3], [CON, '#8a3f30', 0, .35, 1.85, .65, .9, .25, Math.PI / 2], [BX, '#c9b48a', 0, .65, -.1, 1.05, .12, 2.4], [BX, '#e8ddc4', 0, 1, -.7, .9, .7, .9], [CY, '#5a3d26', 0, 1.5, .5, .07, 1.8, .07, 0, 0, .25]]),
  fisch: merged([[BX, '#8a6a42', 0, .12, 0, 1.2, .12, 2.4], ...[-.55, .55].flatMap(x => [-1.1, 1.1].map(z => [CY, '#5a3d26', x, .1, z, .1, .5, .1])), [CY, '#c9a36b', .3, 1, .6, .03, 1.9, .03, .7], [CY, '#3f6f8f', -.3, .4, -.5, .25, .45, .25]]),
  ufer: merged([...around(7, (i, a) => [CY, '#7c8c3a', Math.cos(a) * .5, .4, Math.sin(a) * .4, .05, .8 + (i % 3) * .2, .05]), ...around(4, (i, a) => [CY, '#5a3d26', Math.cos(a) * .5, .95, Math.sin(a) * .4, .09, .28, .09])]),
  reed: merged(around(9, (i, a) => [CON, '#8c9a44', Math.cos(a) * .3, .4, Math.sin(a) * .3, .06, .8 + (i % 4) * .15, .06])),
  tank: merged([[CY, '#b9b2a2', 0, 1.6, 0, 1.6, 3.2, 1.6], [CON, '#8a5b3c', 0, 3.7, 0, 1.7, 1, 1.7], [CY, '#8a3f30', 0, 2.2, 0, 1.63, .35, 1.63]]),
  chimney: merged([[CY, '#8d5340', 0, 3.5, 0, .7, 7, .7], [CY, '#d8d0c0', 0, 6.4, 0, .73, .6, .73], [BX, '#6f665a', 0, .6, 0, 2.4, 1.2, 2.4]]),
};
function solidMesh(shape, scale = 1) { const g = new THREE.Group(), m = new THREE.Mesh(SHAPE[shape], PAINT); m.castShadow = m.receiveShadow = true; m.scale.setScalar(scale); g.add(m); SHAPE[shape].computeBoundingBox(); g.userData.size = SHAPE[shape].boundingBox.getSize(new THREE.Vector3()).multiplyScalar(scale); return g; }
const makeBush = () => solidMesh('bush', 1.2);

// Boden in 16 Kacheln, alles in Metern gezeichnet
function paintGround(g, seed) {
  const rnd = seeded(seed + 7), blob = (x, z, r, c) => { const gr = g.createRadialGradient(x, z, 0, x, z, r); gr.addColorStop(0, c); gr.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = gr; g.fillRect(x - r, z - r, r * 2, r * 2); };
  const colors = { stadt: '#8a8c66', felder: '#a89a52', wald: '#56683a', see: '#8d9c72', industrie: '#8f8376' };
  for (let z = -HALF - 10; z < HALF + 10; z += 2) for (let x = -HALF - 10; x < HALF + 10; x += 2) { g.fillStyle = colors[zoneAt(x + (rnd() - .5) * 7, z + (rnd() - .5) * 7)]; g.fillRect(x, z, 2.05, 2.05); }
  for (let i = 0; i < 9000; i++) blob((rnd() * 2 - 1) * HALF, (rnd() * 2 - 1) * HALF, 1 + rnd() * 5, rnd() < .6 ? '#3d352540' : '#efe0a830');
  for (let i = 0; i < 40; i++) { const x = (rnd() * 2 - 1) * 110, z = -70 - rnd() * 125, w = 9 + rnd() * 10, h = 7 + rnd() * 9; if (zoneAt(x, z) !== 'felder') continue; g.fillStyle = rnd() < .5 ? '#8a6a3c' : '#c4a64a'; g.fillRect(x, z, w, h); g.fillStyle = '#00000026'; for (let a = .6; a < w; a += 1.4) g.fillRect(x + a, z, .45, h); }
  for (let i = 0; i < 260; i++) { const x = (rnd() * 2 - 1) * 150, z = 65 + rnd() * 130; if (zoneAt(x, z) !== 'industrie') continue; g.fillStyle = rnd() < .5 ? '#a8a297' : '#77706a'; g.fillRect(Math.round(x / 6) * 6, Math.round(z / 6) * 6, 5.8, 5.8); }
  const oval = (k, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(LAKE.x, LAKE.z, LAKE.a * k, LAKE.b * k, 0, 0, 7); g.fill(); };
  oval(1.13, '#c9b681'); oval(1.04, '#a9976a'); oval(1, '#2f6f86'); oval(.7, '#285d76');
  const road = (ax, az, bx, bz, w, c, dash) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.moveTo(ax, az); g.lineTo(bx, bz); g.stroke(); };
  const lines = []; for (const v of [-48, -16, 16, 48]) lines.push([v, -58, v, 58], [-58, v, 58, v]); lines.push([16, -HALF, 16, -55], [-16, 55, -16, HALF], [-HALF, -16, -55, -16], [55, 16, LAKE.x - LAKE.a - 4, 16]);
  for (const l of lines) { road(...l, 8.6, '#9d978b'); road(...l, 6.4, '#77736b'); }
  for (const l of lines) { road(...l, 5, '#47484d'); road(...l, .2, '#d9c978', [2, 2]); }
  g.setLineDash([]);
}
let grain;
function detailed(m) {
  if (!grain) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), rnd = seeded(11);
    g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) { const v = rnd() < .5 ? 40 + rnd() * 60 : 140 + rnd() * 90, x = rnd() * 256, y = rnd() * 256, r = 1 + rnd() * 2.6; g.fillStyle = `rgba(${v},${v},${v},.5)`; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * (.5 + rnd() * .5), rnd() * 3, 0, 7); g.fill(); } }
    grain = new THREE.CanvasTexture(c); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.anisotropy = 4;
  }
  m.onBeforeCompile = sh => {
    sh.uniforms.grain = { value: grain };
    sh.vertexShader = 'varying vec2 vW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = 'uniform sampler2D grain;\nvarying vec2 vW;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= (0.45 + 1.1 * texture2D(grain, vW / 7.0).g) * (0.7 + 0.6 * texture2D(grain, vW / 31.0).g);');
  };
  return m;
}
function buildGround(seed) {
  const size = (HALF + 10) * 2 / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const c = document.createElement('canvas'); c.width = c.height = 768; const g = c.getContext('2d'), x0 = -HALF - 10 + i * size, z0 = -HALF - 10 + j * size;
    g.scale(768 / size, 768 / size); g.translate(-x0, -z0); paintGround(g, seed);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), detailed(new THREE.MeshStandardMaterial({ map: t, roughness: 1 }))); m.position.set(x0 + size / 2, 0, z0 + size / 2); m.receiveShadow = true; town.add(m);
  }
  mapImage = document.createElement('canvas'); mapImage.width = mapImage.height = 700; const g = mapImage.getContext('2d'); g.scale(700 / (HALF * 2), 700 / (HALF * 2)); g.translate(HALF, HALF); paintGround(g, seed);
}
const PROPS = { box: ['box_A', 1.1], trash: ['trash_A', 1.2], tree: ['dead', 3.4], bush: ['bush', 1], dumpster: ['dumpster', 2.2], car: ['car_sedan', 3], hydrant: ['firehydrant', .7], brunnen: ['well', 2.2], fracht: ['cargo', 3.6], solar: ['solar', 3] };
const OWN = { bush: 1.2, kiefer: ['pine', 1.15], stapel: ['stapel', 1], pilze: ['pilze', 1.1], acker: ['acker', 1], fass: ['fass', 1], boot: ['boot', 1.2], fisch: ['fisch', 1.2], ufer: ['ufer', 1.1] };
function buildTown() {
  const rnd = seeded(S.seed), pick = a => a[Math.floor(rnd() * a.length)];
  town = makeScene('#c9b79c', '#cfe0f5', '#6a5336', 1.25, 3.3); town.fog = new THREE.Fog('#c9b79c', 34, 75); townGrid = makeGrid(HALF); things = []; decor = []; chunks = [];
  buildGround(S.seed);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3f8fa8', roughness: .12, metalness: .35, transparent: true, opacity: .72 })); water.scale.set(LAKE.a, 1, LAKE.b); water.position.set(LAKE.x, .05, LAKE.z); water.receiveShadow = true; town.add(water);
  for (let x = LAKE.x - LAKE.a; x <= LAKE.x + LAKE.a; x += .5) for (let z = -LAKE.b; z <= LAKE.b; z += .5) if (lakeD(x, z) < .99) { const i = townGrid.idx(x, z); if (i >= 0) townGrid.block[i] = 1; }
  const map = new Map(), chunk = (x, z) => { const cx = Math.floor(x / 32), cz = Math.floor(z / 32), k = cx + ',' + cz; let c = map.get(k); if (!c) { c = { g: new THREE.Group(), x: cx * 32 + 16, z: cz * 32 + 16 }; map.set(k, c); chunks.push(c); town.add(c.g); } return c.g; };
  const taken = new Map(), tkey = (x, z) => Math.floor(x / 12) + ',' + Math.floor(z / 12);
  const room = (x, z, r) => { if (Math.hypot(x, z) < 4 + r || lakeD(x, z) < 1.08 || Math.abs(x) > HALF - 3 || Math.abs(z) > HALF - 3) return false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [p, q, s] of taken.get(tkey(x + a * 12, z + b * 12)) || []) if (Math.hypot(p - x, q - z) < r + s) return false; return true; };
  const take = (x, z, r) => { const k = tkey(x, z); if (!taken.has(k)) taken.set(k, []); taken.get(k).push([x, z, r]); };
  const thing = (type, key, size, x, z, rot) => {
    let g; const own = type && OWN[type];
    if (own) { g = type === 'bush' ? makeBush() : solidMesh(own[0], own[1]); g.position.set(x, 0, z); g.rotation.y = rot; chunk(x, z).add(g); }
    else g = put(chunk(x, z), key, size, x, z, rot);
    if (!type) props.push({ key: { streetlight: 'streetlight', bench: 'bench', mill: 'mill' }[key] || 'box', x, z });
    const d = g.userData.size, turned = Math.abs(Math.sin(rot)) > .7, slim = type === 'tree' || type === 'kiefer';
    const w = slim ? .7 : turned ? d.z : d.x, dp = slim ? .7 : turned ? d.x : d.z;
    townGrid.fill(x, z, w, dp); take(x, z, Math.max(w, dp) / 2);
    if (type) things.push({ id: 'l' + things.length, type, x, z, w, d: dp, h: Math.min(d.y, 4), g });
  };
  // zufällige Plätze in einem Gebiet
  const scatter = (zone, count, fn, r = 1.2) => { for (let n = 0, tries = 0; n < count && tries < count * 40; tries++) { const x = (rnd() * 2 - 1) * HALF, z = (rnd() * 2 - 1) * HALF; if (zoneAt(x, z) !== zone || !room(x, z, r)) continue; fn(x, z); n++; } };
  const loot = (zone, type, count, r) => scatter(zone, count, (x, z) => { const [k, s] = PROPS[type] || [null, 0]; const key = type === 'car' ? pick(['car_sedan', 'car_hatchback', 'car_taxi', 'car_police', 'car_stationwagon']) : type === 'box' && rnd() < .5 ? 'box_B' : type === 'trash' && rnd() < .5 ? 'trash_B' : k; thing(type, key, s, x, z, rnd() * 6.28); }, r);
  const house = (type, key, size, x, z, rot) => { thing(type, key, size, x, z, rot); };
  // Altstadt: Häuserblöcke an den Straßen
  for (const bx of [-32, 0, 32]) for (const bz of [-32, 0, 32]) for (const [dx, dz, rot] of [[-7, -7, 0], [7, -7, -Math.PI / 2], [-7, 7, Math.PI / 2], [7, 7, Math.PI]]) {
    const x = bx + dx, z = bz + dz, dist = Math.hypot(x, z); if (dist < 12 || rnd() < .25 || dist > R.CITY) continue;
    const type = dist < 30 ? (rnd() < .8 ? 'haus' : 'laden') : pick(['haus', 'laden', 'laden', 'werkhalle']);
    house(type, pick({ haus: ['building_A', 'building_B', 'building_C'], laden: ['building_D', 'building_E'], werkhalle: ['building_F', 'building_G'] }[type]), 7.5, x, z, rot);
  }
  for (const [type, n] of [['box', 45], ['trash', 35], ['car', 30], ['dumpster', 20], ['hydrant', 14], ['tree', 25], ['bush', 20]]) loot('stadt', type, n);
  // Ackerland: Höfe, Felder, Brunnen
  scatter('felder', 14, (x, z) => house('scheune', pick(['barn', 'house', 'hut']), 6.5, x, z, Math.floor(rnd() * 4) * 1.5708), 5);
  scatter('felder', 3, (x, z) => thing(null, 'mill', 7, x, z, 0), 5);
  for (const [type, n, r] of [['acker', 90, 2.2], ['brunnen', 16, 2], ['bush', 50], ['box', 25], ['tree', 20], ['car', 8]]) loot('felder', type, n, r);
  // Sporenwald
  for (const [type, n, r] of [['kiefer', 420, 1.3], ['pilze', 80], ['stapel', 30, 1.6], ['bush', 60]]) loot('wald', type, n, r);
  scatter('wald', 10, (x, z) => house('huette', pick(['hut', 'lumber']), 6, x, z, Math.floor(rnd() * 4) * 1.5708), 5);
  // Seenland: Ufer, Stege, Boote
  for (const [type, n, k] of [['ufer', 30, 1.1], ['fisch', 22, 1.12], ['boot', 14, 1.17]]) for (let i = 0; i < n; i++) { const a = (i + rnd() * .5) * 6.283 / n + (type === 'fisch' ? .1 : type === 'boot' ? .22 : 0), x = LAKE.x + Math.cos(a) * LAKE.a * k, z = LAKE.z + Math.sin(a) * LAKE.b * k; thing(type, null, 0, x, z, Math.atan2(LAKE.x - x, LAKE.z - z)); }
  scatter('see', 7, (x, z) => house('haus', pick(['house', 'hut']), 6, x, z, Math.floor(rnd() * 4) * 1.5708), 5);
  for (const [type, n] of [['box', 30], ['tree', 30], ['bush', 25]]) loot('see', type, n);
  // Industriegebiet
  scatter('industrie', 16, (x, z) => house(Math.hypot(x, z) > 130 && rnd() < .4 ? 'tresor' : 'werkhalle', pick(['building_F', 'building_G', 'building_H']), 9, x, z, Math.floor(rnd() * 4) * 1.5708), 6);
  for (const [type, n, r] of [['fracht', 40, 2.5], ['fass', 80], ['solar', 18, 2], ['dumpster', 30], ['car', 25]]) loot('industrie', type, n, r);
  // Kulisse je Gebiet
  const scenery = (zone, count, shape, lo, hi, r = .9, block) => { const spots = new Map(); scatter(zone, count, (x, z) => { const c = chunk(x, z); if (!spots.has(c)) spots.set(c, []); spots.get(c).push([x, z, lo + rnd() * (hi - lo), rnd() * 6.28]); take(x, z, r * .7); if (block) townGrid.fill(x, z, block, block); }, r);
    for (const [c, list] of spots) { const m = new THREE.InstancedMesh(SHAPE[shape], PAINT, list.length), o = new THREE.Object3D(); list.forEach(([x, z, s, a], i) => { o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.y = a; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; c.add(m); decor.push({ mesh: m, list, shape }); } };
  scenery('wald', 1500, 'pine', .8, 1.7, 1.1, .5); scenery('wald', 250, 'oak', .8, 1.4, 1.2, .5); scenery('see', 180, 'oak', .7, 1.3, 1.2, .5); scenery('see', 120, 'pine', .8, 1.4, 1.2, .5); scenery('felder', 90, 'oak', .8, 1.4, 1.5, .5);
  scenery('industrie', 14, 'tank', .9, 1.4, 3, 3.6); scenery('industrie', 10, 'chimney', .9, 1.3, 2.5, 2.6); scenery('see', 90, 'reed', .8, 1.3, .6);
  for (let i = 0; i < 420; i++) { const a = rnd() * 6.28, rr = 8 + rnd() * 185, x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (room(x, z, .4)) { put(chunk(x, z), 'rock', .4 + rnd() * .7, x, z, a); props.push({ key: 'rock', x, z }); } }
  for (let i = 0; i < 90; i++) { const x = (rnd() * 2 - 1) * 56, z = pick([-48, -16, 16, 48]) + pick([-3.6, 3.6]); if (room(x, z, .4)) thing(null, i % 3 ? 'streetlight' : 'bench', i % 3 ? 3.2 : 1.6, x, z, 0); }
  staticBlock = townGrid.block.slice();
  { // Grasbüschel, Blumen und Kiesel in allen Gebieten
    const tuft = merged(around(7, (i, a) => [CON, i % 2 ? '#d8d8d8' : '#ffffff', Math.cos(a) * .12 * (i % 3), .2 + (i % 3) * .04, Math.sin(a) * .12 * (i % 3), .035, .4 + (i % 3) * .1, .035, Math.sin(a) * .35, 0, -Math.cos(a) * .35]));
    const bloom = merged(around(4, (i, a) => [[CY, '#5f7a34', Math.cos(a) * .2, .14, Math.sin(a) * .2, .015, .28, .015], [ICO, '#ffffff', Math.cos(a) * .2, .3, Math.sin(a) * .2, .07, .05, .07]]).flat());
    const stone = merged(around(3, (i, a) => [ICO, '#ffffff', Math.cos(a) * .22, .04, Math.sin(a) * .22, .1 - i * .02, .06, .12 - i * .02, 0, a, 0]));
    const o = new THREE.Object3D(), col = new THREE.Color();
    const tone = { stadt: ['#7f8f3a', '#a7a04c', '#6c8034'], felder: ['#c9b150', '#a8a844', '#d8c264'], wald: ['#3f6a30', '#5a8036', '#356028'], see: ['#7d9c48', '#aaac60', '#5f8a44'], industrie: ['#8a8458', '#a89868', '#7a7a50'] };
    const road = (x, z) => Math.hypot(x, z) < R.CITY && (Math.abs(((z - 16) % 32 + 48) % 32 - 16) < 4.6 || Math.abs(((x - 16) % 32 + 48) % 32 - 16) < 4.6);
    const sow = (geo, count, patch, spread, size, hue) => { const per = new Map();
      for (let n = 0; n < count;) { const x = (rnd() * 2 - 1) * HALF, z = (rnd() * 2 - 1) * HALF; if (lakeD(x, z) < 1.1 || road(x, z)) continue; const c = chunk(x, z); if (!per.has(c)) per.set(c, []); const zone = zoneAt(x, z), h = hue(zone); for (let k = 0; k < patch; k++, n++) { const px = x + (rnd() - .5) * spread, pz = z + (rnd() - .5) * spread; if (!road(px, pz) && lakeD(px, pz) > 1.1) per.get(c).push([px, pz, size * (.6 + rnd() * .8), rnd() * 6.28, h]); } }
      for (const [c, list] of per) { const m = new THREE.InstancedMesh(geo, PAINT, list.length); list.forEach(([x, z, s, a, h], i) => { o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.set(0, a, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(h)); }); m.receiveShadow = true; c.add(m); } };
    const pick3 = a => a[Math.floor(rnd() * a.length)];
    sow(tuft, 46000, 9, 3.2, 1, z => pick3(tone[z]));
    sow(bloom, 4200, 6, 2.4, 1, () => pick3(['#f2d24a', '#e9e4d8', '#c78be0', '#e8784a']));
    sow(stone, 5000, 2, 1.5, 1, () => pick3(['#a9a398', '#8d877c', '#bdb6a8']));
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: 900 }, (_, i) => i % 3 === 1 ? Math.random() * 8 : Math.random() * 30 - 15), 3));
  snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, transparent: true, opacity: .8 })); snow.frustumCulled = false; town.add(snow);
}
// Nur die Umgebung zeichnen
function cull() { for (const c of chunks) c.g.visible = Math.hypot(c.x - cam.x, c.z - cam.z) < 62; }
// Ein geplündertes Ding einzeln wegräumen (schneller als alles neu zu bauen)
function emptied(t) { if (t.w > 4) glow(dyn, '#5ee08a', t.x, t.h + 1.5, t.z, .6); else { t.g.visible = false; townGrid.fill(t.x, t.z, t.w, t.d, 0); } }
// Karte: antippen, um hinzulaufen
function mapSheet() {
  sheet(() => `<h3>Karte</h3><canvas id="map" width="700" height="700"></canvas><p class="hint">Antippen, um dorthin zu laufen. Gelb du · Rot Basis · Weiß Bunker</p><p>Stadt: Häuser und Autos · Acker: Essen und Saat · Wald (Atemschutz): Holz und Pilze · See (Mantel): Fisch und Wasser · Industrie (Bleiweste): Metall und Teile</p>`);
  const c = $('map'), g = c.getContext('2d'), px = v => (v + HALF) / (HALF * 2) * 700; const small = document.createElement('canvas'); small.width = small.height = 140; small.getContext('2d').drawImage(mapImage, 0, 0, 140, 140); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, 700, 700);
  const dot = (x, z, col, r) => { g.fillStyle = col; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.arc(px(x), px(z), r, 0, 7); g.fill(); g.stroke(); };
  g.font = '700 26px Nunito,sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#000a'; g.fillStyle = '#fff';
  for (const [n, x, z] of [['Altstadt', 0, -40], ['Ackerland', 0, -140], ['Sporenwald', -135, 0], ['Seenland', 135, -75], ['Industrie', 0, 140]]) { g.strokeText(n, px(x), px(z)); g.fillText(n, px(x), px(z)); }
  if (S.base) dot(S.base.x, S.base.z, '#e8583a', 13); for (const b of S.bunkers) dot(b.x, b.z, '#fff', 10); const [x, z] = here(); dot(x, z, '#ffd23a', 11);
  c.onclick = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * HALF * 2 - HALF, z = (e.clientY - r.top) / r.height * HALF * 2 - HALF; if (denId !== null) return toast('Geh erst nach draußen.'); close(); if (!walkTo(x, z)) toast('Dahin führt kein Weg.'); else toast('Unterwegs. Antippen hält dich an.'); };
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
  if (it.k === 'baum') { const t = makeBush(); t.position.y = 1.2; o.add(t); box(o, '#6b4a2c', .25, 1.4, .25, 0, .7, 0); w = d = .7; }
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
  // Kulisse (Bäume, Schilf) weicht Basis, Mauer und Bunkern
  { const o = new THREE.Object3D(); for (const d of decor) { let dirty = false; d.list.forEach(([x, z, sc, a], i) => { const k = R.cell(x, z), gone = !!S.base && (Math.hypot(x - S.base.x, z - S.base.z) < 8 || R.region().inside.has(k) || !!S.base.walls[k]) || S.bunkers.some(b => Math.hypot(x - b.x, z - b.z) < 4); (d.gone ||= [])[i] = gone; o.position.set(x, 0, z); o.scale.setScalar(gone ? 0 : sc); o.rotation.y = a; o.updateMatrix(); d.mesh.setMatrixAt(i, o.matrix); if (gone) townGrid.fill(x, z, 1, 1, 0); dirty = true; }); if (dirty) d.mesh.instanceMatrix.needsUpdate = true; } }
  if (S.base) { wall(dyn); for (const it of S.base.items) station(dyn, it); }
  for (const b of S.bunkers) {
    cyl(dyn, '#8a8f86', 2, .9, b.x, .45, b.z); cyl(dyn, '#6f756c', 1.4, .5, b.x, 1.1, b.z); box(dyn, '#e59a24', 1.1, .9, .3, b.x, .55, b.z + 1.95); box(dyn, '#333', .12, 1.6, .12, b.x - .8, 2.1, b.z); glow(dyn, '#ff5a3a', b.x - .8, 2.95, b.z, .22);
    box(dyn, '#4b5048', 1.9, 1.3, 1.2, b.x, .65, b.z + 1.5); box(dyn, '#20160e', 1, 1, .1, b.x, .5, b.z + 2.12); glow(dyn, '#ffcf7a', b.x, 1.15, b.z + 2.14, .16);
    townGrid.fill(b.x, b.z, 3.4, 3.4); spots.push({ type: 'bunker', b, x: b.x, z: b.z, w: 4, d: 4, h: 2 });
  }
  if (!townGrid.free(hero.position.x, hero.position.z)) for (let r = .5; r < 8; r += .5) { const p = [...Array(16).keys()].map(i => [hero.position.x + Math.cos(i * .39) * r, hero.position.z + Math.sin(i * .39) * r]).find(q => townGrid.free(...q)); if (p) { hero.position.set(p[0], 0, p[1]); break; } }
}

// ---------- Im Bunker ----------
let den, denGrid, denSpots = [], denId = null, moving = null;
const bunker = () => denId === -1 ? house : S.bunkers[denId];
// ---------- In Häusern ----------
let house = null, outPos = [0, 0], zed = null;
const HOUSES = { haus: ['bett', 'tisch', 'stuhl', 'teppich'], laden: ['tisch', 'lampe'], werkhalle: ['tisch', 'lampe'], huette: ['bett', 'stuhl', 'teppich'], scheune: ['stuhl', 'pflanze'], tresor: ['lampe', 'teppich'] };
function makeHouse(t) {
  const rnd = seeded(S.seed + Math.round(t.x * 13 + t.z * 71) + 99991), boxes = t.type === 'haus' || t.type === 'huette' ? 3 : 4;
  const furn = [[-2.5, -3.2], [0, -3.2], [2.5, -3.2], [2.8, .2]].slice(0, boxes).map(([x, z], i) => ({ k: ['spind', 'regal', 'kiste'][rnd() * 3 | 0], x, z, r: 0, loot: i }));
  const deco = [[-1.8, -.6], [.6, 2.2], [2.6, 2.6], [.4, -.4]];
  HOUSES[t.type].forEach((k, i) => furn.push({ k, x: deco[i][0], z: deco[i][1], r: rnd() * 2 | 0 }));
  const zombies = rnd() < .45 ? [zed.make(1.5, -.5)] : [];
  return { id: t.id, type: t.type, x: t.x, z: t.z, furn, store: {}, zombies, boxes };
}
function enterHouse(t) {
  const L = LOOT[t.type];
  if (S.tool < L.tool) return toast(`🔒 Die Tür ist zu. Dafür brauchst du: ${R.toolName(L.tool)}`);
  house = makeHouse(t); outPos = here(); enter(-1);
}
function searchBox(s) {
  const h = house, id = `${h.id}:${s.f.loot}`;
  if (S.looted[h.id] || S.looted[id]) return toast('Schon leer.');
  approach(s, () => {
    work = { t: 0, time: 1.1, done: () => {
      if (R.loot(id, h.type, h.x, h.z, Math.random, 1.4 / h.boxes)) { beep(520, .12); if ([...Array(h.boxes).keys()].every(i => S.looted[`${h.id}:${i}`])) { S.looted[h.id] = S.day; toast('Haus leergeräumt.'); } }
      refresh();
    } };
  });
}
const FM = { bett: ['bed_single_A', 1.6], regal: ['shelf_A_big', 2.4], spind: ['cabinet_medium_decorated', 1.5], kiste: ['box_A', 1.1], tisch: ['table_medium', 1.7], stuhl: ['chair_A_wood', .8], teppich: ['rug_rectangle_stripes_A', 2.8], lampe: ['lamp_standing', .8], pflanze: ['cactus_medium_A', .8], sessel: ['armchair_pillows', 1.4] };
// Was im Lager liegt, sieht man auch: Flaschen, Dosen, Holz, Barren …
function goods(g, k, x, y, z) {
  if (k === 'wasser' || k === 'dreck') { cyl(g, k === 'wasser' ? '#63bfe6' : '#8a6a3c', .11, .34, x, y + .17, z); cyl(g, '#2f5f7f', .05, .08, x, y + .38, z); }
  else if (k === 'essen') { cyl(g, '#c9ced4', .13, .24, x, y + .12, z); cyl(g, '#d9642f', .135, .12, x, y + .12, z); }
  else if (k === 'holz') box(g, '#a96f3d', .34, .14, .22, x, y + .07, z);
  else if (k === 'metall') box(g, '#aab4c0', .3, .12, .2, x, y + .06, z, { metalness: .8, roughness: .35 });
  else if (k === 'stoff') box(g, '#c65b6b', .3, .14, .26, x, y + .07, z);
  else if (k === 'teile') cyl(g, '#e0a63a', .12, .09, x, y + .05, z);
  else box(g, '#c9a36b', .22, .28, .18, x, y + .14, z);
}
function buildDen() {
  const b = bunker(), H = 4; den = makeScene('#0d0b0a', '#ffd9ae', '#2a1d14', .55, .9); denGrid = makeGrid(6); denGrid.block.fill(1); denGrid.fill(0, 0, H * 2 - .6, H * 2 - .6, 0); denSpots = [];
  box(den, '#241d18', 12, .8, 12, 0, -.47, 0);
  for (let a = 0; a < 8; a++) for (let c = 0; c < 8; c++) box(den, (a + c) % 2 ? '#6f665a' : '#766d60', .97, .1, .97, a - 3.5, -.05, c - 3.5);
  for (const [w, d, x, z] of [[H * 2 + .4, .4, 0, -H - .2], [.4, H * 2 + .4, -H - .2, 0]]) { box(den, '#8b8579', w, 3, d, x, 1.5, z); box(den, '#5f594f', w + .02, .5, d + .02, x, .25, z); box(den, '#c9902c', w + .04, .12, d + .04, x, 1.1, z); }
  for (const [w, d, x, z] of [[H * 2 + .4, .4, 0, H + .2], [.4, H * 2 + .4, H + .2, 0]]) box(den, '#5f594f', w, .35, d, x, .17, z);
  for (let i = -3; i <= 3; i += 3) { box(den, '#514b43', .5, 3, .25, i, 1.5, -H + .02); box(den, '#514b43', .25, 3, .5, -H + .02, 1.5, i); }
  { const pipe = cyl(den, '#8a5b3c', .1, H * 2, 0, 2.7, -H + .3); pipe.rotation.z = Math.PI / 2; }
  for (const [x, z] of [[-2, -2], [2, 1]]) { glow(den, '#ffd08a', x, 2.9, z, .22); const l = new THREE.PointLight('#ffb866', 14, 11, 1.7); l.position.set(x, 2.8, z); den.add(l); }
  // Ausgang: Leiter und Lichtschacht
  for (const s of [-.35, .35]) box(den, '#e59a24', .1, 3.2, .1, -H + .15, 1.6, 2.5 + s); for (let y = .3; y < 3; y += .4) box(den, '#e59a24', .08, .07, .7, -H + .15, y, 2.5);
  denSpots.push({ type: 'exit', x: -H + .3, z: 2.5, w: .6, d: 1.1, h: 3 });
  b.furn.forEach((f, i) => {
    const [key, size] = FM[f.k], m = put(den, key, size, f.x, f.z, f.r * Math.PI / 2), dm = m.userData.size, t = f.r % 2, w = t ? dm.z : dm.x, d = t ? dm.x : dm.z;
    if (f.k !== 'teppich') denGrid.fill(f.x, f.z, w * .8, d * .8);
    if (f.k === 'lampe') glow(den, '#ffd08a', f.x, dm.y * .85, f.z, .18);
    denSpots.push({ type: 'furn', i, f, x: f.x, z: f.z, w, d, h: f.k === 'teppich' ? .1 : Math.min(2.4, dm.y) });
  });
  // Vorräte sichtbar neben dem Regal
  const shelves = b.furn.filter(f => f.k === 'regal' || f.k === 'kiste'), items = Object.entries(b.store).flatMap(([k, n]) => Array(Math.ceil(n / 3)).fill(k));
  items.slice(0, shelves.length * 16).forEach((k, n) => { const f = shelves[n % shelves.length], m = Math.floor(n / shelves.length), g = new THREE.Group(); g.position.set(f.x, 0, f.z); g.rotation.y = f.r * Math.PI / 2; den.add(g);
    const top = f.k === 'kiste' ? 1.05 : 0; goods(g, k, (m % 4 - 1.5) * (f.k === 'kiste' ? .24 : .48), top || .55 + Math.floor(m / 8) * .8, f.k === 'kiste' ? (Math.floor(m / 4) % 2 - .5) * .35 : .25 + (Math.floor(m / 4) % 2) * .35); });
}
function rebuildDen() { buildDen(); den.add(hero); if (!denGrid.free(hero.position.x, hero.position.z)) hero.position.set(-2.5, 0, 2.5); }
function enter(id, instant) {
  const f = $('fade'); close(); wallMode(null); planBase(false); path = []; pending = work = null;
  const go = () => { const was = denId; denId = id; S.in = id === -1 ? null : id; if (id === null) { town.add(hero); if (was === -1) { hero.position.set(outPos[0], 0, outPos[1]); house = null; } else { const b = S.bunkers[S.last]; hero.position.set(b.x, 0, b.z + 3.2); } syncWorld(); } else { if (id >= 0) S.last = id; rebuildDen(); hero.position.set(-2.6, 0, 2.5); hero.rotation.y = Math.PI / 2; } cam.copy(hero.position); ring.removeFromParent(); f.classList.remove('on'); refresh(); };
  if (instant) return go();
  f.textContent = id === null ? 'Nach draußen' : id === -1 ? 'Ins Haus' : 'In den Bunker'; f.classList.add('on'); beep(200, .3); setTimeout(go, 420);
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
const scene = () => denId === null ? town : den, grid = () => denId === null ? townGrid : denGrid, here = () => denId === null ? [hero.position.x, hero.position.z] : [bunker().x, bunker().z];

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
  for (const p of free.slice(0, 16)) { const route = findPath(G, hx, hz, ...p); const e = route?.[route.length - 1] || [hx, hz]; if (route && Math.hypot(e[0] - p[0], e[1] - p[1]) < .8) return walkTo(p[0], p[1], () => { hero.rotation.y = Math.atan2(t.x - hero.position.x, t.z - hero.position.z); then(); }); }
  toast('Da kommst du nicht hin.'); return false;
}
function interact(t) {
  if (t.type === 'zombie') { const list = denId === null ? zed.out : house?.zombies || []; if (Math.hypot(t.x - hero.position.x, t.z - hero.position.z) < 2) { path = []; pending = work = null; return zed.hit(list, t); } return walkTo(t.x, t.z); }
  if (denId === -1 && t.type === 'furn') return t.f.loot === undefined ? walkTo(t.x, t.z + 1) : searchBox(t);
  if (denId === null && HOUSES[t.type]) return approach(t, () => enterHouse(t));
  if (t.type === 'bunker') return approach(t, () => enter(S.bunkers.indexOf(t.b)));
  if (t.type === 'exit') return approach(t, () => enter(null));
  if (LOOT[t.type]) {
    if (S.looted[t.id]) return walkTo(t.x, t.z);
    return approach(t, () => {
      const L = LOOT[t.type];
      if (S.tool < L.tool || !R.room()) { R.loot(t.id, t.type, t.x, t.z); return refresh(); }
      work = { t: 0, time: L.time / (1 + (S.tool - L.tool) * .25), done: () => { if (R.loot(t.id, t.type, t.x, t.z)) { emptied(t); beep(520, .12); } refresh(); nextNearby(t); } };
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
const cost = c => Object.entries(c).map(([k, v]) => `<span class="price ${R.have(k, ...here()) >= v ? '' : 'no'}">${ICON[k]}${v}</span>`).join('');
const btn = (label, fn, off) => `<button data-a="${acts.push(fn) - 1}" ${off ? 'disabled' : ''}>${label}</button>`;
function sheet(b) { builder = b; acts = []; const h = b(); if (h == null) return close(); $('sheet').innerHTML = `<button class="x" data-x>✕</button>${h.replace(/(\p{Extended_Pictographic}|\uFE0F)/gu, '')}`; $('sheet').hidden = false; }
function close() { builder = null; $('sheet').hidden = true; }
$('sheet').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) return close(); const before = builder, y = $('sheet').scrollTop; acts[b.dataset.a](); if (builder === before && before) { sheet(before); $('sheet').scrollTop = y; } refresh(); });
const changed = () => { syncWorld(); beep(620, .2); };
const list = o => Object.entries(o).filter(e => e[1] > 0).map(([k, v]) => `<span class="price">${ICON[k]}${v}</span>`).join('') || 'leer';
let amount = 5;
const slot = (k, n, fn, off) => `<button class="slot" data-a="${acts.push(fn) - 1}" ${off ? 'disabled' : ''}>${ICON[k]}<b>${n}</b><small>${MAT[k].replace(/^\S+ /, '')}</small></button>`;
const slots = (o, fn, off, total = 8) => { const e = Object.entries(o).filter(x => x[1] > 0); return `<div class="slots">${e.map(([k, n]) => slot(k, n, () => fn(k), off)).join('')}${'<i></i>'.repeat(Math.max(0, total - e.length))}</div>`; };
function packing(store, cap) {
  const used = Object.values(store).reduce((a, b) => a + b, 0);
  return `<div class="seg">${[1, 5, 999].map(n => `<button class="${amount === n ? 'on' : ''}" data-a="${acts.push(() => { amount = n; }) - 1}">${n > 99 ? 'Alles' : n}</button>`).join('')}</div>`
    + `<h4>Hier gelagert <em>${used}${cap ? ' / ' + cap : ''}</em></h4>${slots(store, k => { R.move(store, k, amount); }, !R.room())}`
    + `<h4>Dein Rucksack <em>${R.bagSize()} / ${R.bagCap()}</em></h4>${slots(S.bag, k => { R.move(store, k, -amount, cap); })}<p class="hint">Antippen verschiebt ${amount > 99 ? 'den ganzen Stapel' : amount + ' Stück'}.</p>`;
}
function sleepNow(home) { close(); const f = $('fade'), [x, z] = here(); f.textContent = 'Gute Nacht'; f.classList.add('on'); setTimeout(() => { R.sleep(x, z, home); if (denId === null) syncWorld(); else rebuildDen(); refresh(); f.classList.remove('on'); }, 700); }
const wearList = () => '<h4>Schutz tragen (nur eins)</h4>' + [[null, 'Ohne Schutz'], ...Object.entries(GEAR).filter(([g]) => S.gear[g]).map(([g, G]) => [g, `${G.name} ${S.gear[g]} (gegen ${{ gift: 'Sporen', kalt: 'Kälte', strahlung: 'Strahlung' }[G.zone]})`])].map(([g, n]) => btn(`${S.wear === g ? '✅ ' : ''}${n}`, () => { S.wear = g; })).join('');
let tab = 'mauer';
function baseSheet() {
  sheet(() => {
    const b = S.base, tabs = `<div class="row">${[['mauer', 'Mauer'], ['lager', 'Vorrat'], ['bauen', 'Bauen']].map(([k, n]) => btn(n, () => { tab = k; }, tab === k)).join('')}</div>`;
    if (tab === 'mauer') {
      const reg = R.region(), ws = Object.values(b.walls), low = ws.length ? Math.min(...ws.map(w => w.l)) : 0, n = ws.filter(w => w.l === low).length;
      return `<h3>Deine Basis</h3>${tabs}<p>${!reg.closed || !reg.level ? '<b>Mauer offen</b> – sie schützt erst, wenn sie die Fahne rundum einschließt.' : `<b>Geschlossen · ${R.wallName(reg.level)}</b> (schwächstes Stück: Stufe ${reg.level})`}</p><p>Umwelt Stärke ${R.threat()} ${reg.level >= R.threat() ? '✅' : '⚠️'} · alle 3 Tage Sturm · ${ws.length} Stücke</p>`
        + btn(`✏️ Mauer ziehen<br><small>je Stück ${cost(R.segmentCost(1))}</small>`, () => wallMode('wall'))
        + (ws.length ? btn(`Schwächste ${n} Stücke → ${R.wallName(low + 1)}<br><small>je Stück ${cost(R.segmentCost(low + 1))} · so weit das Material reicht</small>`, () => { if (R.upgradeWeakest(...here())) changed(); }, !R.can(R.segmentCost(low + 1), ...here())) : '');
    }
    if (tab === 'lager') return `<h3>Vorratskiste</h3>${tabs}${packing(b.store)}`;
    return `<h3>Bauen</h3>${tabs}<p>Wählen, dann auf den Boden in deiner Basis tippen.</p>` + Object.entries(BUILD).map(([k, o]) => btn(`${o.name}<br><small>${cost(o.cost)} – ${o.info}</small>`, () => { placing = k; close(); toast('Tippe auf den Bauplatz.'); }, !R.can(o.cost, ...here()))).join('');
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
const weaponBtn = at => btn(`${S.weapon ? 'Bessere Waffe: ' : 'Waffe bauen: '}${R.weaponName((S.weapon || 0) + 1)}<br><small>${cost(R.weaponCost())}</small>`, () => { if (R.craftWeapon(...at)) beep(660, .25); }, !R.can(R.weaponCost(), ...at));
const craftList = at => weaponBtn(at) + [['tool', R.toolName(S.tool + 1), R.toolCost()], ['sack', 'Größerer Rucksack', R.sackCost()], ...Object.entries(GEAR).map(([k, G]) => [k, `${G.name} Stufe ${(S.gear[k] || 0) + 1}`, R.gearCost(k)])].map(([k, n, c]) => btn(`${n}<br><small>${cost(c)}</small>`, () => { if (R.craft(k, ...at)) beep(660, .25); }, !R.can(c, ...at))).join('') + wearList();
// Was man mit einem Möbelstück tun kann (im Keller, im Bunker)
function useHtml(kind, id) {
  const at = here(), u = R.USES[kind];
  if (kind === 'regal' || kind === 'kiste') return S.base ? packing(S.base.store) : '';
  if (kind === 'schrank') return wearList();
  let h = '';
  if (kind === 'werk') h += craftList(at);
  if (kind === 'tank') h += btn(`2 trüb → 2 sauber<br><small>trüb vorhanden: ${R.have('dreck', ...at)}</small>`, () => R.filter(...at), R.have('dreck', ...at) < 2) + btn('Trinken', () => R.consume('wasser', ...at), !R.have('wasser', ...at));
  if (u) h += R.usedToday(id) ? `<p>${u.label}: heute schon erledigt.</p>` : btn(`${u.label}<br><small>${u.info}</small>`, () => { if (R.use(kind, id, ...at)) beep(620, .2); }, !!u.cost && !R.can(u.cost, ...at));
  return h;
}
function furnSheet(s) {
  sheet(() => {
    const b = bunker(), f = s.f; if (!b.furn.includes(f)) return null;
    const change = fn => () => { fn(); rebuildDen(); close(); };
    const move = btn('Woanders hinstellen', () => { moving = f; close(); toast('Tippe auf den neuen Platz.'); }) + btn('Drehen', () => { f.r = (f.r + 1) % 4; rebuildDen(); });
    if (f.k === 'regal' || f.k === 'kiste') return `<h3>${R.FURN[f.k].name}</h3>${packing(b.store, R.bunkerCap(b))}<hr>${move}`;
    let h = `<h3>${R.FURN[f.k].name}</h3>`;
    if (f.k === 'bett') h += `<p>Zum Schlafen brauchst du 1 Wasser und 1 Essen.</p>` + btn('Hier schlafen', sleepNow);
    if (f.k === 'spind') h += wearList() + '<h4>Bunker</h4>' + btn(`Ausbauen: mehr Lagerplatz<br><small>${cost(R.bunkerCost(b))}</small>`, () => { R.upgradeBunker(b); }, !R.can(R.bunkerCost(b), b.x, b.z)) + btn('Neue Möbel', () => furnShop());
    if (f.k !== 'bett' && f.k !== 'spind') h += useHtml(f.k, `b${denId}:${b.furn.indexOf(f)}`);
    return h + move + (R.FURN[f.k].cost ? btn('Wegräumen', change(() => b.furn.splice(b.furn.indexOf(f), 1))) : '');
  });
}
function furnShop() {
  sheet(() => `<h3>Neue Möbel</h3><p>Danach antippen und hinstellen, wo du willst.</p>` + Object.entries(R.FURN).filter(([, o]) => o.cost).map(([k, o]) => btn(`${o.name}<br><small>${cost(o.cost)}</small>`, () => { if (R.addFurniture(bunker(), k)) { moving = bunker().furn.at(-1); rebuildDen(); close(); toast('Tippe auf den Platz.'); } }, !R.can(o.cost, ...here()))).join(''));
}
function open(s) {
  if (s.type === 'flag') return baseSheet();
  if (s.type === 'furn') return furnSheet(s);
  if (s.type === 'seg') return sheet(() => { const w = S.base.walls[s.key]; if (!w) return null; return `<h3>${w.g ? 'Tor' : 'Mauerstück'} · ${R.wallName(w.l)}</h3>` + btn(`Verstärken → ${R.wallName(w.l + 1)}<br><small>${cost(R.segmentCost(w.l + 1))}</small>`, () => { if (R.upgradeSegment(s.key, ...here())) changed(); }, !R.can(R.segmentCost(w.l + 1), ...here())) + (w.g ? '' : btn(`Zum Tor machen<br><small>${cost(R.GATE_COST)}</small>`, () => { const [i, j] = s.key.split(',').map(Number); R.placeWall(i, j, true, ...here()); changed(); }, !R.can(R.GATE_COST, ...here()))) + btn('Abreißen', () => { R.removeWall(s.key); syncWorld(); close(); }); });
  const it = s.item;
  sheet(() => {
    if (!S.base.items.includes(it)) return null;
    const o = BUILD[it.k], at = here(); let h = `<h3>${o.name}</h3><p>${o.info}</p>`;
    if (it.k === 'zelt') h += btn('Schlafen', sleepNow) + wearList();
    if (it.k === 'filter') h += btn(`2 trüb → 2 sauber<br><small>trüb vorhanden: ${R.have('dreck', ...at)}</small>`, () => R.filter(...at), R.have('dreck', ...at) < 2);
    if (it.k === 'beet') h += it.g === undefined ? btn('Einpflanzen (1 Saat, 1 Wasser)', () => { R.plant(it, ...at); changed(); }, !R.have('saat', ...at) || !(R.have('dreck', ...at) + R.have('wasser', ...at))) : R.ripe(it) ? btn('Ernten', () => { R.harvest(it); changed(); }) : `<p>Noch ${2 - it.g} Nächte.</p>`;
    if (it.k === 'werkbank') h += craftList(at);
    return h + btn('Abreißen', () => { S.base.items.splice(S.base.items.indexOf(it), 1); syncWorld(); close(); });
  });
}
// Ringsum frei? Sonst käme man nicht an die Tür
function roomFor(x, z) { for (let a = -3; a <= 3; a += .5) for (let b = -3; b <= 3.5; b += .5) if (!townGrid.free(x + a, z + b)) return false; return true; }
// Vorschau: Umrisse am Boden, bevor du die Basis gründest
let plan = null;
function planBase(on) {
  plan?.removeFromParent(); plan = null; $('plan').hidden = !on;
  if (!on) return;
  close(); wallMode(null); plan = new THREE.Group(); town.add(plan);
  const line = (half, color, w) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, depthTest: false }); for (let a = -half; a < half; a += 2) for (const [x, z, sx, sz] of [[a + .7, -half, 1.3, w], [a + .7, half, 1.3, w], [-half, a + .7, w, 1.3], [half, a + .7, w, 1.3]]) { const s = new THREE.Mesh(CUBE, m); s.scale.set(sx, .06, sz); s.position.set(x, .1, z); s.renderOrder = 5; plan.add(s); } };
  line(5, '#ffd23a', .28); line(27, '#ffffff', .2);
  const fill = new THREE.Mesh(CUBE, new THREE.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: .16, depthWrite: false })); fill.scale.set(10, .02, 10); fill.position.y = .06; plan.add(fill);
  zoom = .8; toast('Gelb wird geräumt. Bis Weiß darfst du mauern. Lauf herum und wähle.');
}
$('plan').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) { if (R.found(...here())) { if (S.cstore) { for (const [k, v] of Object.entries(S.cstore)) S.base.store[k] = (S.base.store[k] || 0) + v; delete S.cstore; } planBase(false); syncWorld(); toast('Jetzt an der Fahne die Mauer ziehen.'); refresh(); } } else planBase(false); };
function stock() {
  sheet(() => { const g = R.goal(), indoors = denId !== null; return `<h3>Rucksack <em>${R.bagSize()} / ${R.bagCap()}</em></h3>${slots(S.bag, () => {}, false, 12)}<p>Werkzeug: <b>${R.toolName(S.tool)}</b><br>Waffe: <b>${R.weaponName(S.weapon || 0)}</b></p>${weaponBtn(here())}<div class="quest">${ICON.ziel}<span>${g.text}<br><small>${g.have} / ${g.need}</small></span></div>`
    + (S.base || indoors ? '' : btn('Basis planen<br><small>Erst Umrisse ansehen, dann gründen.</small>', () => planBase(true)))
    + (indoors ? '' : btn(`Bunker hier bauen<br><small>${cost(R.BUNKER_COST)}</small>`, () => { if (!roomFor(...here())) return toast('Hier ist es zu eng für einen Bunker.'); if (R.buildBunker(...here())) { changed(); close(); } }, !R.can(R.BUNKER_COST, ...here()) || R.inBase(...here()))) + wearList()
    + btn('Karte öffnen', () => mapSheet()) + `<h4>Deine Orte</h4><p>Basis: ${S.base ? list(S.base.store) : 'noch keine'}</p>${S.bunkers.map((b, i) => `<p>Bunker ${i + 1}: ${list(b.store)}</p>`).join('')}` + btn('Neues Spiel', () => sheet(() => '<h3>Wirklich alles löschen?</h3>' + btn('Ja, neu anfangen', () => { R.reset(); R.save(); location.reload(); }))); });
}
$('drink').onclick = () => { if (R.consume('wasser', ...here())) beep(600, .1); refresh(); };
$('eat').onclick = () => { if (R.consume('essen', ...here())) beep(360, .1); refresh(); };
$('bag').onclick = () => { wallMode(null); placing = null; stock(); };
$('travel').onclick = () => { if (keller.open) return keller.close(); wallMode(null); if (denId !== null) return enter(null); if (!S.base) return planBase(!plan); if (R.inBase(...here())) { tab = 'bauen'; return baseSheet(); } walkTo(S.base.x, S.base.z); };

// ---------- Anzeige ----------
let audio;
function beep(f, d) { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .7, t + d); g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); } catch (e) { /* ohne Ton */ } }
const rich = t => Object.entries(MAT).reduce((s, [k, v]) => s.split(v.split(' ')[0]).join(ICON[k]), t).replace(/(\p{Extended_Pictographic}|\uFE0F)/gu, '');
function toast(t) { const d = document.createElement('div'); d.innerHTML = rich(t); $('toast').append(d); setTimeout(() => d.remove(), 2200); while ($('toast').children.length > 3) $('toast').firstChild.remove(); }
const bar = (k, v, c) => `<div class="need">${ICON[k]}<i><u style="width:${Math.max(0, v)}%;background:${c}"></u></i></div>`;
let lastHud = '';
function hud() {
  const [x, z] = here(), zone = zoneAt(x, z), need = R.danger(zone, Math.hypot(x, z)), safe = denId !== null || R.sheltered(x, z);
  const h = bar('leben', S.hp, '#e8485a') + bar('durst', S.durst, '#46b7e8') + bar('hunger', S.hunger, '#f29a3a') + bar('schutz', S.schutz, S.schutz < 35 ? '#ff5a4a' : '#a987f0');
  const clock = R.evening() ? 'Abend' : S.time > 30 ? 'Mittag' : 'Morgen';
  const where = denId === -1 ? 'Im Haus' : denId !== null ? 'Im Bunker' : R.bunkerAt(x, z) ? 'Am Bunker' : R.inBase(x, z) ? 'Basis' : ZONES[zone].name;
  const fogNeed = R.evening() ? Math.max(1, Math.floor((R.threat() + 1) / 2)) : 0;
  const info = `<div class="chip"><b>${clock}</b> ${where}</div><div class="chip map">Karte</div>${denId === null && (!S.base || R.inBase(...here())) ? '<div class="chip map cellar">Keller</div>' : ''}<div class="chip ${!safe && need + fogNeed > R.protect(zone) ? 'warn' : ''}">Gefahr ${safe ? 0 : need + fogNeed} · Sturm ${R.threat()}</div>`;
  const nav = keller?.open ? ['heim', 'Raus'] : !S.base && denId === null ? ['heim', plan ? 'Abbrechen' : 'Basis'] : denId !== null ? ['heim', 'Raus'] : !S.base ? ['heim', 'Basis'] : R.inBase(x, z) ? ['bauen', 'Bauen'] : ['heim', 'Heim'];
  if (h + info + nav === lastHud) return; lastHud = h + info + nav; $('needs').innerHTML = h; $('info').innerHTML = info;
  $('travel').innerHTML = ICON[nav[0]] + `<small>${nav[1]}</small>`;
}
function refresh() {
  for (const t of R.events.splice(0)) toast(t);
  const g = R.goal(); for (const t of R.events.splice(0)) toast(t);
  $('goal').innerHTML = `${ICON.ziel}<span>${g.text} <b>${g.have}/${g.need}</b></span>`;
  $('drink').innerHTML = `${ICON.wasser}<small>${R.have('wasser', ...here())} · Trinken</small>`; $('eat').innerHTML = `${ICON.essen}<small>${R.have('essen', ...here())} · Essen</small>`; $('bag').innerHTML = `${ICON.rucksack}<small>${R.bagSize()}/${R.bagCap()}</small>`;
  lastHud = ''; hud(); R.save();
}
$('goal').onclick = stock;
$('info').onclick = e => { if (e.target.closest('.cellar')) { wallMode(null); planBase(false); return keller.show(); } if (keller.open) keller.close(); if (e.target.closest('.map')) { wallMode(null); mapSheet(); } };

// ---------- Berühren ----------
const fingers = new Map(); let downAt = 0, moved = 0, holding = false, zoom = 1, repath = 0;
const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v2 = new THREE.Vector2(), hitp = new THREE.Vector3(), bx3 = new THREE.Box3();
function aim(x, y) { v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, camera); }
const pick = (x, y) => pixel.pick(x, y);
function ground(x, y) { aim(x, y); return ray.ray.intersectPlane(floor, hitp) ? hitp : null; }
function tap(x, y) {
  if (tool) return; // beim Zeichnen übernimmt paint()
  close();
  if (moving && denId !== null) {
    const p = ground(x, y); if (!p || Math.abs(p.x) > 3.6 || Math.abs(p.z) > 3.6) return toast('Da ist kein Platz.');
    moving.x = Math.round(p.x * 2) / 2; moving.z = Math.round(p.z * 2) / 2; moving = null; rebuildDen(); return refresh();
  }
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
    if (mx || mz) { const want = Math.atan2(mx, mz); let diff = Math.atan2(Math.sin(want - hero.rotation.y), Math.cos(want - hero.rotation.y)); hero.rotation.y += diff * Math.min(1, dt * 14); if (denId === null && !R.sheltered(...here())) R.spend(Math.hypot(mx, mz) * .045); }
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
  if (!keller?.open && !$('load').offsetParent && $('sheet').hidden) {
    const list = denId === null ? zed.out : denId === -1 ? house.zombies : null;
    if (list && zed.update(dt, { list, G: grid(), hx: hero.position.x, hz: hero.position.z, outside: denId === null, idle: !path.length && !work })) {
      path = []; work = pending = null; $('prog').hidden = true; zed.out.length = 0; const [x, z] = [S.x, S.z];
      if (denId !== null) { house = null; denId = S.in = null; town.add(hero); }
      hero.position.set(x, 0, z); syncWorld(); cam.copy(hero.position); refresh(); return;
    }
    if (S.hp < 100) hudT = 1;
  }
  if (denId !== null) { S.schutz = Math.min(100, S.schutz + dt * 20); return; }
  const x = hero.position.x, z = hero.position.z, zone = zoneAt(x, z); S.x = x; S.z = z;
  if (R.exposure(zone, x, z, dt) && S.schutz <= 0) { R.faint(); path = []; work = pending = null; $('prog').hidden = true; hero.position.set(S.x, 0, S.z); syncWorld(); cam.copy(hero.position); refresh(); }
  snow.visible = (!!ZONES[zone].haz || R.evening()) && !R.sheltered(x, z); if (snow.visible) { snow.position.set(x, 0, z); snow.material.color.set({ wald: '#c8ff4a', see: '#ffffff', industrie: '#e2a8ff', stadt: '#cfd6de', felder: '#e8dcb0' }[zone]); const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 2; if (y < 0) y = 8; a.setY(i, y); } a.needsUpdate = true; }
}
// Schilder: Raumnamen im Bunker, Gebäude in der Stadt
const tags = [...Array(10)].map(() => $('tags').appendChild(document.createElement('span'))), tv = new THREE.Vector3();
function labels() {
  const near = (t) => Math.hypot(t.x - hero.position.x, t.z - hero.position.z);
  const list = [...(S.base ? [[S.base.x, 3.2, S.base.z, '🚩 Basis']] : []), ...S.bunkers.filter(b => near(b) < 25).map(b => [b.x, 3.4, b.z, `🛡️ 💧${b.store.wasser || 0} 🥫${b.store.essen || 0}`]),
    ...things.filter(t => t.w > 4 && LOOT[t.type] && t.g.visible && !S.looted[t.id] && near(t) < 18).sort((a, b) => near(a) - near(b)).slice(0, 4).map(t => [t.x, t.h + .8, t.z, `${S.tool < LOOT[t.type].tool ? '🔒 ' : '🔍 '}${LOOT[t.type].name}`])];
  if (denId !== null) list.length = 0;
  camera.updateMatrixWorld();
  tags.forEach((el, i) => { const l = list[i]; el.hidden = !l || !$('sheet').hidden; if (el.hidden) return; tv.set(l[0], 0, l[2] - l[1]).project(camera); if (el.textContent !== l[3]) el.textContent = l[3]; el.style.transform = `translate(${(tv.x + 1) / 2 * innerWidth}px,${(1 - tv.y) / 2 * innerHeight}px) translate(-50%,-50%)`; });
}
// Tageslicht: mittags warm, abends rot, dann Nebel
const DAY = new THREE.Color('#c9b79c'), DUSK = new THREE.Color('#b5754f'), NIGHT = new THREE.Color('#4d5560');
const SUN = [new THREE.Color('#ffe9c4'), new THREE.Color('#ff9a55'), new THREE.Color('#8fa0c8')];
let dayT = null;
function daylight(dt) {
  const goal = (S.time || 0) / 100; dayT = dayT === null || goal < dayT ? goal : dayT + (goal - dayT) * Math.min(1, dt * 1.5);
  const e = R.EVENING / 100, a = THREE.MathUtils.smoothstep(dayT, .35, e), b = THREE.MathUtils.smoothstep(dayT, e, .95);
  const sky = DAY.clone().lerp(DUSK, a).lerp(NIGHT, b); town.background.copy(sky); town.fog.color.copy(sky);
  const away = camera.position.distanceTo(cam);
  town.fog.near = away + THREE.MathUtils.lerp(9, -4, b); town.fog.far = away + THREE.MathUtils.lerp(48, 11, b);
  town.userData.sun.color.copy(SUN[0]).lerp(SUN[1], a).lerp(SUN[2], b); town.userData.sun.intensity = THREE.MathUtils.lerp(3.3, 1.3, b);
}
function render(dt) {
  const w = innerWidth, h = innerHeight;
  const view = (denId === null ? 16 : 9.4) / zoom * Math.max(1, w / h), lift = $('sheet').hidden ? 0 : .2;
  camera.aspect = w / h; const away = view / 2 / (Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
  if (denId === null) cam.lerp(hero.position, 1 - Math.exp(-dt * 7)); else cam.set(0, 0, 0); // im Bunker steht der ganze Raum still
  camera.setViewOffset(w, h, 0, h * lift, w, h); camera.up.set(0, 0, -1); camera.position.set(cam.x, away, cam.z); camera.lookAt(cam.x, 0, cam.z); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  // Pfeil zur Basis
  const far = denId === null && S.base && Math.hypot(hero.position.x - S.base.x, hero.position.z - S.base.z) > 14, arrow = $('arrow'); arrow.hidden = !far || keller?.open;
  if (far) { const a = Math.atan2(S.base.z - hero.position.z, S.base.x - hero.position.x); arrow.style.transform = `translate(-50%,-50%) translate(${Math.cos(a) * w * .42}px,${Math.sin(a) * h * .28}px) rotate(${a}rad)`; }
  if (keller?.open) return keller.render(dt);
  pixel.frame(dt, { room: denId === null ? null : bunker(), zombies: denId === null ? zed.out : denId === -1 ? house.zombies : [], S, hero, denId, things, props, decor, spots, denSpots, path, plan, zoom, cam, view, lift }); labels();
}
function loop(ms) {
  requestAnimationFrame(loop); const raw = (ms - last) / 1000, dt = Math.min(.05, raw || .016); last = ms; if (document.hidden) return;
  // Schwaches Gerät: Auflösung senken statt ruckeln
  if (raw > .028 && raw < .2) { if (++slow > 90 && dpr > 1) { dpr = Math.max(1, dpr - .35); slow = 0; } } else slow = Math.max(0, slow - 1);
  step(dt); render(dt);
  if ((hudT += dt) > .25) { hudT = 0; hud(); } if ((saveT += dt) > 4) { saveT = 0; R.save(); }
}
addEventListener('pagehide', () => R.save());

loadModels().then(() => pixelIcons(ICON)).then(() => {
  setupHero(); buildTown(); town.add(hero); hero.position.set(S.x, 0, S.z); syncWorld();
  if (S.in != null && S.bunkers[S.in]) enter(S.in, true);
  cam.copy(hero.position); refresh(); home(); $('load').hidden = true; requestAnimationFrame(loop);
  if (!hadSave) sheet(() => '<h3>Dein Zuhause</h3><p>Die Fahne in der Mitte ist deine Basis. Dort ziehst du deine Mauer, darunter liegt der Keller.</p><p>Draußen kannst du über <b>🎒 Vorrat</b> Bunker errichten. Sie sind leer, bis du sie füllst.</p>');
}).catch(e => { console.error(e); $('load').textContent = 'Laden fehlgeschlagen. Bitte neu öffnen.'; });
navigator.serviceWorker?.register('../sw.js').catch(() => {});
pixel = initPixel({ R, ZONES, $, layout: { zoneAt, lakeD, CITY: R.CITY } });
zed = initZombies({ R, toast, beep });
keller = initCellar({ THREE, R, $, renderer, put, box, mat, lib, clone: THREE.clone, sheet, close, btn, useHtml, cost, here, sleepNow, refresh, toast, beep });
// Start im Basisschnitt (wenn du zu Hause bist oder noch keinen Platz gewählt hast)
const home = () => { if (denId === null && (!S.base || R.inBase(...here()))) keller.show(); };
window.game = { zed: () => zed, enterHouse, keller, planBase, mapSheet, zoneAt, cull, chunks: () => chunks, roomFor, enter, denSpots: () => denSpots, wallMode, camera, R, renderer, hero: () => hero, things: () => things, spots: () => spots, interact, walkTo, sync: syncWorld, refresh, step, render, grid: () => grid() }; // für Tests
