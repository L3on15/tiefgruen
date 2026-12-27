// Der Schnitt durch deine Basis: oben das Gelände, darunter deine Stockwerke
export function initCellar({ THREE, R, $, renderer, put, box, mat, sheet, close, btn, lib, clone, cost, here, sleepNow, refresh, toast, beep }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 1, 300), ray = new THREE.Raycaster();
  { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); for (const [p, col] of [[0, '#9fcdea'], [.35, '#e4ecc9'], [.45, '#3a2b1d'], [1, '#140e09']]) gr.addColorStop(p, col); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); scene.background = new THREE.CanvasTexture(c); scene.background.colorSpace = THREE.SRGBColorSpace; }
  scene.add(new THREE.HemisphereLight('#e8f1ff', '#6a4c34', 1.35));
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 14, bottom: -14, far: 70 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
  const CY = new THREE.CylinderGeometry(1, 1, 1, 10), CON = new THREE.ConeGeometry(1, 1, 8), ICO = new THREE.IcosahedronGeometry(1, 1), BALL = new THREE.SphereGeometry(1, 10, 8);
  const shape = (p, geo, c, sx, sy, sz, x, y, z, o) => { const m = new THREE.Mesh(geo, mat(c, o)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const glow = (p, c, x, y, z, s) => { shape(p, ICO, c, s, s, s, x, y, z, { emissive: c, emissiveIntensity: 2 }).castShadow = false; };
  // Plätze je Raum: hinten vier, vorne drei
  const SPOTS = [[-1.95, -.85], [-.65, -.85], [.65, -.85], [1.95, -.85], [-1.3, .55], [0, .55], [1.3, .55]];
  const WALLS = [['#dcae70', '#8a5a34'], ['#cdb791', '#9a6a40'], ['#93a99e', '#6f7671'], ['#a3bac8', '#6f7b85'], ['#b29c86', '#6a5a4a']];
  const FY = i => -3 * i, RX = r => r ? 2.8 : -2.8, TOP = 4.6;
  let world = new THREE.Group(), hits = [], open = false, focus = null, scroll = 0, down = null;
  scene.add(world);

  const MODEL = { herd: ['stove', 1.2], bett: ['bed_single_A', 1.6], sofa: ['couch_pillows', 1.3], sessel: ['armchair_pillows', .95], tisch: ['table_medium', 1.2], regal: ['shelf_A_big', 1.2], schrank: ['cabinet_medium_decorated', 1.1], lampe: ['lamp_standing', .5], pflanze: ['cactus_medium_A', .55] };
  function item(g, k, x, y, z) {
    if (MODEL[k]) {
      put(g, MODEL[k][0], MODEL[k][1], x, z, 0, y);
      if (k === 'regal') for (let s = 0; s < 3; s++) for (let i = 0; i < 3; i++) shape(g, CY, ['#d9642f', '#5fb8e0', '#e2b23a'][(i + s) % 3], .09, .22, .09, x - .3 + i * .3, y + .35 + s * .42, z + .12);
      if (k === 'lampe') glow(g, '#ffd28a', x, y + 1.25, z + .15, .09);
      return;
    }
    if (k === 'beet') for (let row = 0; row < 3; row++) {
      const yy = y + .3 + row * .55; box(g, '#e4e7e2', 1.15, .14, .55, x, yy, z);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) shape(g, ICO, ['#69c24a', '#8fd45c', '#4ea83c'][(i + j + row) % 3], .11, .11, .11, x - .44 + i * .22, yy + .14, z - .12 + j * .24);
      box(g, '#c48cff', 1.15, .035, .06, x, yy + .43, z, { emissive: '#b267ff', emissiveIntensity: 1.5 });
    }
    if (k === 'tank') { shape(g, CY, '#3f8fc0', .42, 1.55, .42, x, y + .78, z, { metalness: .5, roughness: .3 }); for (const h of [.4, 1.55]) shape(g, CY, '#d3dbe0', .45, .08, .45, x, y + h, z); }
    if (k === 'werk') { put(g, 'table_medium', 1.2, x, z, 0, y); box(g, '#c23b2e', .42, .18, .25, x - .15, y + .72, z); for (let i = 0; i < 5; i++) box(g, '#aab2bc', .07, .32 + (i % 3) * .1, .05, x - .4 + i * .2, y + 1.35, z - .4, { metalness: .7, roughness: .35 }); }
    if (k === 'buecher') { box(g, '#7a5232', 1.05, 1.7, .32, x, y + .85, z); for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) box(g, ['#b8463a', '#3a6ea8', '#d9a53a', '#5b8a4a', '#e8dcc2', '#7a5aa0'][(i * 5 + s * 7) % 6], .08, .24 + (i * 3 + s) % 4 * .025, .12, x - .42 + i * .105, y + .28 + s * .4, z + .2); }
  }

  function surface(y) {
    box(world, '#4d3320', 11.4, .9, 5, 0, y - .55, -.8); box(world, '#6c9a35', 11.5, .22, 5.1, 0, y, -.8);
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 380; i++) shape(world, CON, ['#7fae3c', '#5f8f2c', '#96bd48'][i % 3], .04, .18 + rnd() * .15, .04, rnd() * 11 - 5.5, y + .18, rnd() * 4.6 - 3).castShadow = false;
    for (let i = 0; i < 30; i++) { const x = rnd() * 17 - 8.5, z = -4 - rnd() * 6, k = .8 + rnd() * .7; shape(world, CY, '#5a3d26', .1 * k, k, .1 * k, x, y + .4 * k, z); for (let j = 0; j < 4; j++) shape(world, CON, ['#2f5c34', '#3b6d3a', '#4a7f3e', '#5b8f42'][j], (1 - j * .18) * k * .8, 1.1 * k, (1 - j * .18) * k * .8, x, y + (1.1 + j * .55) * k, z); }
    const lvl = R.wallLevel(); // die Mauer oben ist deine echte Mauerstufe
    if (lvl) for (let x = -5.4; x <= 5.4; x += .3) { if (Math.abs(x) < .9) continue; const h = .7 + Math.min(lvl, 5) * .18; shape(world, CY, lvl < 3 ? '#8a5c34' : lvl < 4 ? '#8d98a3' : '#b9b6ad', .14, h, .14, x, y + h / 2, -2.4); shape(world, CON, '#c9a06a', .14, .2, .14, x, y + h + .1, -2.4); }
    if (lvl >= 2) { for (const x of [3.4, 4.4]) for (const z of [-2, -1.2]) box(world, '#6b4628', .13, 2.4, .13, x, y + 1.2, z); box(world, '#8a5f37', 1.4, .14, 1.2, 3.9, y + 2.4, -1.6); shape(world, CON, '#6d3b2a', 1.1, .7, 1.1, 3.9, y + 3.4, -1.6).rotation.y = .785; }
    box(world, '#8a6a44', 1.6, 1.2, 1.2, 0, y + .7, -.6); box(world, '#5b3f26', 2, .16, 1.6, 0, y + 1.38, -.6); box(world, '#1d130b', .7, .95, .1, 0, y + .6, .02); glow(world, '#ffb24d', 0, y + 1.15, .1, .08);
    put(world, 'box_A', .65, 1.6, .3, .3, y + .1); put(world, 'barrel', .7, -1.7, .1, 0, y + .1);
  }

  function room(f, r) {
    const data = R.floors()[f][r], y = FY(f), cx = RX(r), [wall, floor] = WALLS[(f * 2 + r) % WALLS.length];
    box(world, floor, 5.4, .16, 2.7, cx, y, 0); box(world, wall, 5.4, 2.5, .14, cx, y + 1.33, -1.35);
    for (const d of [-2.63, 2.63]) box(world, wall, .14, 2.5, 2.7, cx + d, y + 1.33, 0);
    for (let x = -2.3; x < 2.6; x += .42) box(world, '#000000', .015, .005, 2.7, cx + x, y + .083, 0, { transparent: true, opacity: .2 });
    for (const d of [-1.2, 1.2]) glow(world, '#ffdca0', cx + d, y + 2.35, -.2, .08);
    SPOTS.forEach(([x, z], slot) => {
      const k = data.items[slot];
      if (k) item(world, k, cx + x, y + .08, z);
      if (focus && focus[0] === f && focus[1] === r && !k) box(world, '#ffd23a', .8, .04, .6, cx + x, y + .11, z, { emissive: '#ffd23a', emissiveIntensity: .5, transparent: true, opacity: .55 });
      const hit = new THREE.Mesh(new THREE.BoxGeometry(1.1, k ? 1.5 : .5, .9)); hit.position.set(cx + x, y + (k ? .85 : .25), z); hit.visible = false; hit.userData = { f, r, slot }; world.add(hit); hits.push(hit);
    });
    const area = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.7, .1)); area.position.set(cx, y + 1.3, -1.2); area.visible = false; area.userData = { f, r }; world.add(area); hits.push(area);
  }

  // Die Figur wohnt im ersten freien Raum mit
  let hero, mixer;
  function resident(f, r) {
    if (!hero) { hero = clone(lib.hero.scene); hero.traverse(o => { if (/sword|crossbow|knife|dagger|throwable|cape/i.test(o.name)) o.visible = false; if (o.isMesh) o.frustumCulled = false; }); hero.scale.setScalar(.6); mixer = new THREE.AnimationMixer(hero); mixer.clipAction(lib.hero.animations.find(a => a.name === 'Idle')).play(); }
    if (focus && focus[0] === f && focus[1] === r) return; // nicht vor die freien Plätze stellen
    hero.position.set(RX(r) + 2.25, FY(f) + .08, 1); hero.rotation.y = -.5; world.add(hero);
  }

  function build() {
    world.removeFromParent(); for (const h of hits) h.geometry.dispose(); world = new THREE.Group(); scene.add(world); hits = [];
    const n = R.floors().length, base = n ? FY(0) + 3.1 : 0;
    surface(base);
    for (let f = 0; f < n; f++) { box(world, '#3a2a1d', 11.4, .34, 2.9, 0, FY(f) - .25, -.1); box(world, '#8b8176', 11.2, .08, 2.92, 0, FY(f) - .08, -.1); room(f, 0); room(f, 1); }
    if (n) resident(0, 0);
    const ey = (n ? FY(n - 1) : base) - 2.2; box(world, '#2a1d13', 11.4, 3, 2.8, 0, ey - .2, -.2);
    let s = 3; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) shape(world, ICO, ['#4a3826', '#5c4630', '#3a2b1d'][i % 3], .1 + rnd() * .2, .1 + rnd() * .14, .14, rnd() * 11 - 5.5, ey + .9 - rnd() * 2.2, 1.25);
  }

  const panel = () => sheet(() => {
    const out = Object.entries(R.output()).map(([k, v]) => `+${v} ${R.MAT[k].split(' ').slice(1).join(' ') || k}`).join(', ');
    return `<h3>Dein Keller</h3><p>${R.floors().length} Stockwerke · Gemütlichkeit ${R.comfort()}${out ? ' · pro Tag ' + out : ''}</p>
      <p>Tippe auf einen Raum, um ihn einzurichten.</p>${btn(`Stockwerk ausheben<br><small>${cost(R.digCost())}${R.digTool() > 1 ? ' · Werkzeugstufe ' + R.digTool() : ''}</small>`, () => { if (R.dig(...here())) { R.save(); beep(520, .2); close(); scroll = FY(R.floors().length - 1); build(); } })}`;
  });
  function slotSheet({ f, r, slot }) {
    const k = R.floors()[f][r].items[slot];
    if (k) return sheet(() => R.floors()[f][r].items[slot] ? `<h3>${R.CELLAR[k].name}</h3><p>${R.CELLAR[k].info}</p>${k === 'bett' ? btn('Schlafen', () => { sleepNow(true); setTimeout(() => { build(); banner(); }, 750); }) : ''}${btn('Abbauen<br><small>halbes Material zurück</small>', () => { R.removeCellar(f, r, slot); close(); build(); })}` : null);
    sheet(() => R.floors()[f][r].items[slot] ? null : `<h3>Was kommt hierhin?</h3>${Object.entries(R.CELLAR).map(([id, c]) => btn(`${c.name}<br><small>${cost(c.cost)} · ${c.info}</small>`, () => { if (R.placeCellar(f, r, slot, id, ...here())) { R.save(); beep(620, .2); close(); build(); } })).join('')}`);
  }

  const el = document.createElement('div'); el.id = 'cellar'; el.hidden = true; renderer.domElement.after(el);
  const back = document.createElement('button'); back.id = 'cellarBack'; back.textContent = 'Alle Stockwerke'; el.append(back);
  const day = document.createElement('div'); day.id = 'day'; el.append(day);
  const banner = () => { day.innerHTML = `TAG <b>${R.S.day}</b>`; };
  back.onclick = e => { e.stopPropagation(); focus = null; close(); build(); };
  el.addEventListener('pointerdown', e => { if (e.target === el) down = { x: e.clientX, y: e.clientY, s: scroll, moved: 0 }; });
  el.addEventListener('pointermove', e => { if (!down) return; down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y)); if (!focus && down.moved > 10) scroll = Math.max(FY(Math.max(0, R.floors().length - 1)), Math.min(TOP, down.s + (e.clientY - down.y) * 18 / innerHeight)); });
  el.addEventListener('pointerup', e => {
    const d = down; down = null; if (!d || d.moved > 10) return;
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
    const all = ray.intersectObjects(hits, false).map(h => h.object.userData);
    const spot = focus && all.find(u => u.slot !== undefined && u.f === focus[0] && u.r === focus[1]);
    if (spot) return slotSheet(spot);
    const area = all.find(u => u.f !== undefined);
    if (area) { focus = [area.f, area.r]; close(); build(); return toast('Gelbe Felder sind frei.'); }
    focus = null; build(); panel();
  });

  const api = {
    get open() { return open; },
    show() { open = true; focus = null; scroll = R.floors().length ? 1.2 : 1.8; el.hidden = false; banner(); $('tags').hidden = $('goal').hidden = $('arrow').hidden = true; build(); if (!R.floors().length) panel(); refresh(); },
    close() { open = false; el.hidden = true; $('tags').hidden = $('goal').hidden = false; close(); refresh(); },
    dig: panel,
    render(dt) {
      const w = innerWidth, h = innerHeight; cam.aspect = w / h; mixer?.update(dt); back.hidden = !focus;
      const half = focus ? 3 : 5.9, away = half / (Math.tan(cam.fov * Math.PI / 360) * cam.aspect);
      const tx = focus ? RX(focus[1]) : 0, ty = focus ? FY(focus[0]) + 1 : scroll;
      cam.clearViewOffset(); if (!$('sheet').hidden) cam.setViewOffset(w, h, 0, h * .22, w, h);
      cam.position.set(tx, ty + away * (focus ? .35 : .13), away); cam.lookAt(tx, ty, 0); cam.updateProjectionMatrix();
      sun.position.set(-8, ty + 13, 14); sun.target.position.set(0, ty, 0);
      renderer.render(scene, cam);
    },
    spot: (f, r, slot) => { const v = new THREE.Vector3(RX(r) + SPOTS[slot][0], FY(f) + .3, SPOTS[slot][1]).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
  };
  return api;
}
