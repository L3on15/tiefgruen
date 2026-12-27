// Nebelland – Darstellung und Bedienung. Die Regeln stehen in rules.js.
import * as THREE from '../three.js';
import * as R from './rules.js';
const { MAT, FOOD, HAZ, THINGS, BUILD, GEAR, CROPS } = R;
const $ = id => document.getElementById(id);
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const cost = c => Object.entries(c).map(([k, v]) => `<span class="${R.S.inv[k] >= v ? '' : 'no'}">${MAT[k]} ${v}</span>`).join(' · ');

// ---------- Töne und Meldungen ----------
let audio;
function beep(f, d = .08, type = 'triangle') {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + d);
    g.gain.setValueAtTime(.07, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d);
  } catch (e) { /* ohne Ton weiterspielen */ }
}
function flush() {
  for (const t of R.events.splice(0)) {
    const d = document.createElement('div'); d.textContent = t; $('toast').append(d);
    if (/✨|🏅|⬆️|🏆|🧍/.test(t)) { d.className = 'big'; beep(660, .25, 'sine'); setTimeout(() => beep(990, .3, 'sine'), 130); }
    setTimeout(() => d.remove(), d.className ? 3800 : 2000);
  }
  while ($('toast').children.length > 5) $('toast').firstChild.remove();
}

// ---------- Blatt ----------
let acts = [], open = null, mode = null;
const btn = (label, fn, off, cls = '') => `<button class="${cls}" data-a="${acts.push(fn) - 1}" ${off ? 'disabled' : ''}>${label}</button>`;
function sheet(build) { open = build; acts = []; const h = build(); if (h === null) return close(); $('sheet').innerHTML = `<button class="x" data-x aria-label="Schließen">✕</button>${h}`; $('sheet').hidden = false; }
function close() { open = null; $('sheet').hidden = true; }
$('sheet').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('x' in b.dataset) return close();
  const before = open, y = $('sheet').scrollTop;
  acts[b.dataset.a]();
  if (open && open === before) { sheet(before); $('sheet').scrollTop = y; }
  refresh();
};
function setMode(m, text) { mode = m; $('mode').hidden = !m; if (m) { $('mode').innerHTML = `<span>${text}</span><button id="done">Fertig</button>`; $('done').onclick = () => setMode(null); } }

let tab = 'Leben';
function buildMenu(x, z) {
  sheet(() => R.buildable(x, z) ? '<h3>Was soll hier entstehen?</h3><div class="tabs">' + ['Leben', 'Arbeit', 'Schönes'].map(t => btn(t, () => { tab = t; }, false, t === tab ? 'on' : '')).join('') + '</div><div class="grid">'
    + Object.entries(BUILD).filter(([, b]) => b.cat === tab).map(([k, b]) => btn(`${thumb(k)}<b>${b.name}</b><small>${R.S.stage < b.stage ? `ab Stufe ${b.stage}` : cost(b.cost)}</small>`, () => { if (R.build(x, z, k)) { close(); burst(x, z, '#ffe27a'); beep(330, .15); } }, R.S.stage < b.stage || !R.can(b.cost), 'card')).join('') + '</div>'
    + (tab === 'Schönes' ? '<p><small>Schönes erhöht die Gemütlichkeit und damit deine Kraft.</small></p>' : '') : null);
}
function useBuilding(id) {
  sheet(() => {
    const o = R.S.b[id]; if (!o) return null;
    const def = BUILD[o.k], S = R.S;
    let h = `<h3>${def.name}</h3><p><small>${def.info}</small></p>`;
    if (o.k === 'feuer') h += btn(`Wasser abkochen → 2 Wasser<br><small>${cost(R.boilCost)}</small>`, () => { R.boil(); beep(520); }, !R.can(R.boilCost)) + btn(`Eintopf kochen und essen<br><small>${cost(R.stewCost)}</small>`, () => { R.stew(); beep(440, .2); }, !R.can(R.stewCost)) + btn('Aus 1 Knolle 2 Saat gewinnen', () => R.seeds(), !S.inv.knollen);
    if (o.k === 'kueche') h += btn(`🍽️ Festessen<br><small>${cost(R.feastCost)}</small>`, () => { R.feast(); beep(700, .3, 'sine'); }, !R.can(R.feastCost));
    if (o.k === 'beet') {
      if (!o.c) h += Object.entries(CROPS).filter(([, c]) => !c.research || S.research[c.research]).map(([k, c]) => btn(`${c.name} pflanzen<br><small>1 Saat + 1 Wasser · ${c.days} Nächte · ${c.n + (S.research['sorte_' + k] || 0)} Ertrag</small>`, () => { R.plant(id, k); beep(400); }, !S.inv.saat || !(S.inv.dreck || S.inv.wasser))).join('');
      else if (R.ripe(o)) h += btn(`🧺 ${CROPS[o.c].name} ernten`, () => { const [x, z] = R.xz(id); R.harvest(id); burst(x, z, '#ffd23a'); beep(800, .15, 'sine'); close(); });
      else h += `<p>${CROPS[o.c].name}: Nacht ${o.g} von ${CROPS[o.c].days}. ${o.wet ? 'Gegossen ✓' : 'Braucht Wasser!'}</p>` + btn('💧 Gießen', () => { R.pour(id); beep(600); }, o.wet || !(S.inv.dreck || S.inv.wasser));
    }
    if (o.k === 'bett' || o.k === 'haus') h += `<p>Alltag heute: ${S.today.drink ? '✅' : '⬜'} sauber getrunken · ${S.today.meal ? '✅' : '⬜'} warm gegessen</p>` + btn('🌙 Schlafen', sleep);
    if (o.k === 'werkbank') h += btn('🛠️ Werkzeug und Kleidung', workshop, false, 'go');
    if (o.k === 'forschung') h += btn('🔬 Forschen', lab, false, 'go');
    return h + '<hr><div class="row3">' + btn('↻ Drehen', () => R.rotate(id)) + btn('✥ Versetzen', () => { close(); setMode({ kind: 'move', id }, `${def.name}: neuen Platz antippen`); }) + btn('✕ Abreißen', () => { R.demolish(id); close(); }) + '</div>';
  });
}
function workshop() {
  sheet(() => {
    const S = R.S;
    return `<h3>🛠️ Werkbank</h3><p>Werkzeug: <b>${R.toolName(S.tool)}</b></p>` + btn(`${R.toolName(S.tool + 1)} bauen<br><small>${cost(R.toolCost())}</small>`, () => { R.upgradeTool(); beep(520, .3); }, !R.has('werkbank') || !R.can(R.toolCost()), 'go')
      + Object.entries({ anzug: 'Anzug', kopf: 'Kopfschutz', gurt: 'Gurt' }).map(([slot, name]) => `<h4>${name}</h4>` + Object.entries(GEAR).filter(([, g]) => g.slot === slot).map(([k, g]) => {
        const l = S.gear[k] || 0;
        return `<div class="gear">${l ? btn(`${S.wear[slot] === k ? '✅' : '⬜'} ${g.name} ${l}`, () => R.wear(slot, k), S.out, S.wear[slot] === k ? 'on' : '') : ''}${btn(`${l ? 'Verbessern' : g.name + ' bauen'} ${g.haz.map(h => HAZ[h].icon).join('') || '🎒'}<br><small>${cost(R.gearCost(k))}</small>`, () => { R.craft(k); beep(520, .2); }, !R.has('werkbank') || !R.can(R.gearCost(k)))}</div>`;
      }).join('')).join('') + '<p><small>Du trägst immer nur ein Teil pro Platz. Umziehen geht nur zu Hause.</small></p>';
  });
}
function lab() {
  sheet(() => `<h3>🔬 Forschung</h3><p><small>Proben findest du weiter draußen. Heilpflanzen machen krankes Land bewohnbar.</small></p>` + R.researchList().map(r => btn(`${r.done ? '✅ ' : ''}${r.name}${r.done ? '' : `<br><small>${cost(r.cost)}</small>`}`, () => { R.research(r.id); beep(700, .3, 'sine'); }, r.done || !R.can(r.cost))).join('')
    + `<h4>Medizin</h4>` + btn(`💊 Jodtablette (Schutz gegen Strahlung)<br><small>${cost(R.pillCost)}</small>`, () => R.makePill(), !R.can(R.pillCost)) + `<h4>Heilsaat ansetzen</h4>` + btn(`2 Heilsaat<br><small>${cost(R.healSeedCost)}</small>`, () => R.healSeed(), !R.can(R.healSeedCost)));
}
function perks() {
  sheet(() => R.S.points ? `<h3>⭐ Neue Fähigkeit</h3><p><small>Wähle eine. Die anderen kommen vielleicht später wieder.</small></p>` + R.S.choices.map(k => btn(`${R.PERKS[k].name} ${R.S.perks[k] ? `(Rang ${R.S.perks[k] + 1})` : ''}<br><small>${R.PERKS[k].info}</small>`, () => { R.choosePerk(k); beep(880, .3, 'sine'); if (!R.S.points) close(); }, false, 'go')).join('') : null);
}
function weather() { sheet(() => `<h3>Wetterbericht</h3>` + [['Heute', R.S.weather], ['Heute Nacht', R.S.forecast]].map(([n, w]) => `<p><b>${n}: ${R.WEATHER[w].icon} ${R.WEATHER[w].name}</b><br><small>${R.WEATHER[w].hint}</small></p>`).join('')); }
function book() {
  sheet(() => {
    const S = R.S, [name, list] = R.goals(), t = R.task();
    return (S.points ? btn('⭐ Fähigkeit wählen', perks, false, 'go') : '') + `<h3>📓 ${S.stage <= 5 ? `Stufe ${S.stage}: ${name}` : name}</h3>` + list.map(g => `<p class="goal">${g.have >= g.need ? '✅' : '⬜'} ${g.text} <b>${Math.min(g.have, g.need)}/${g.need}</b></p>`).join('')
      + `<h4>📻 Tagesauftrag</h4>` + btn(`${t.name}: ${t.have}/${t.need}<br><small>Lohn: ${Object.entries(t.reward).map(([k, v]) => `${v} ${MAT[k]}`).join(', ')}</small>`, () => R.claimTask(), t.have < t.need, 'go')
      + (S.offer ? `<h4>🧳 Händler</h4>` + btn(`Gib ${cost(S.offer.give)}<br><small>bekomme ${Object.entries(S.offer.get).map(([k, v]) => `${v} ${MAT[k]}`).join(', ')}</small>`, () => R.trade(), !R.can(S.offer.give)) : '')
      + `<h4>👤 Du</h4><p>Erfahrung Stufe ${R.level()} · Gemütlichkeit ${R.comfort()} · Alltagsserie ${S.streak}</p>` + (S.people.length ? `<p><small>Bei dir: ${S.people.map(j => `eine Person, die ${R.JOBS[j]}`).join('; ')}</small></p>` : '')
      + (Object.keys(S.perks).length ? `<p><small>${Object.entries(S.perks).map(([k, n]) => `${R.PERKS[k].name} ${n}`).join(' · ')}</small></p>` : '') + `<h4>✨ Fundstücke ${S.relics.length}/${R.RELICS.length}</h4><p><small>${R.RELICS.map(r => S.relics.includes(r) ? r : '???').join(' · ')}</small></p>`
      + `<h4>🏆 Meilensteine</h4>` + R.MILES.map(R.mile).map(m => btn(`${m.name} Rang ${m.step + 1}: ${Math.min(m.have, m.need)}/${m.need}`, () => R.claimMile(m.k), m.have < m.need)).join('')
      + `<h4>Spielstand</h4>` + btn('Neu anfangen', () => sheet(() => '<h3>Wirklich alles löschen?</h3>' + btn('Ja, von vorn', () => { R.reset(); resetView(); close(); })));
  });
}
function sleep() {
  const f = $('fade'); if (f.classList.contains('on')) return;
  close(); setMode(null); f.textContent = `Tag ${R.S.day + 1}`; f.classList.add('on'); beep(220, .6, 'sine');
  setTimeout(() => { R.night(); goHome(); f.classList.remove('on'); refresh(); if (R.S.points) perks(); }, 900);
}
$('drink').onclick = () => { R.drink(); beep(600); refresh(); };
$('eat').onclick = () => {
  const have = Object.keys(FOOD).filter(k => R.S.inv[k] > 0);
  if (have.length > 1) sheet(() => '<h3>Was isst du?</h3>' + Object.keys(FOOD).filter(k => R.S.inv[k] > 0).map(k => btn(`${MAT[k]} ×${R.S.inv[k]}<br><small>+${FOOD[k].hunger} Hunger${FOOD[k].durst ? `, +${FOOD[k].durst} Durst` : ''}</small>`, () => R.eat(k))).join(''));
  else R.eat(have[0]);
  beep(360); refresh();
};
$('home').onclick = () => { close(); setMode(null); R.home(); goHome(); beep(500, .2, 'sine'); refresh(); };
$('book').onclick = () => { setMode(null); book(); };
$('sleep').onclick = sleep;
$('goal').onclick = book;
$('res').onclick = e => { if (e.target.closest('#sky')) weather(); if (e.target.closest('#star')) perks(); };

// ---------- 3D ----------
const cv = $('c');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
renderer.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe3f2');
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200);
const hemi = new THREE.HemisphereLight('#eaf6ff', '#a08a58', 1.9); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0cc', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, far: 80 }); scene.add(sun, sun.target);

const mats = {};
const mat = (c, o) => { const k = c + JSON.stringify(o || ''); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color: c, roughness: .9, ...o })); };
function mesh(p, geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
const geos = {};
function rounded(w, h, d, r) { return geos[[w, h, d, r]] || (geos[[w, h, d, r]] = makeRounded(w, h, d, r)); }
function makeRounded(w, h, d, r) {
  const s = new THREE.Shape(), x = w / 2 - r, z = d / 2 - r;
  s.absarc(x, z, r, 0, Math.PI / 2); s.absarc(-x, z, r, Math.PI / 2, Math.PI); s.absarc(-x, -z, r, Math.PI, Math.PI * 1.5); s.absarc(x, -z, r, Math.PI * 1.5, Math.PI * 2);
  return new THREE.ExtrudeGeometry(s, { depth: h - .12, bevelSize: .06, bevelThickness: .06, bevelSegments: 1, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(0, .06 - h, 0);
}
const CAP = rounded(1.96, .24, 1.96, .22), SOIL = new THREE.BoxGeometry(1.86, .6, 1.86).translate(0, -.5, 0), CUBE = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.IcosahedronGeometry(1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 12), CONE = new THREE.ConeGeometry(1, 1, 8), TUFT = new THREE.ConeGeometry(.06, .22, 4).translate(0, .1, 0);

const GEM = new THREE.OctahedronGeometry(.18);
const lib = {}, loader = new THREE.GLTFLoader();
let hero, heroBase, mixer, clips = {}, playing = '', people = [];
async function loadAll() {
  window.createImageBitmap = undefined; // Texturen über <img> laden
  const res = await fetch('models.json'); if (!res.ok) throw new Error('models.json ' + res.status);
  await Promise.all(Object.entries(await res.json()).map(async ([k, v]) => {
    const g = await loader.parseAsync(Uint8Array.from(atob(v), c => c.charCodeAt(0)).buffer, '');
    g.scene.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    lib[k] = g;
  }));
  hero = lib.hero.scene;
  hero.traverse(o => { if (/sword|crossbow|knife|dagger|throwable|cape/i.test(o.name)) o.visible = false; if (o.isMesh) o.frustumCulled = false; });
  heroBase = THREE.clone(hero);
  hero.scale.setScalar(.62); mixer = new THREE.AnimationMixer(hero);
  for (const [k, n] of [['idle', 'Idle'], ['walk', 'Running_A'], ['work', '1H_Melee_Attack_Chop']]) clips[k] = mixer.clipAction(lib.hero.animations.find(a => a.name === n) || lib.hero.animations[0]);
  clips.work.setLoop(THREE.LoopOnce); play('idle'); scene.add(hero);
}
function play(k) { if (playing === k && k !== 'work') return; clips[playing]?.fadeOut(.1); clips[k].reset().fadeIn(.1).play(); playing = k; }
function model(k, size) {
  const g = new THREE.Group(), o = k === 'hero' ? THREE.clone(heroBase) : lib[k].scene.clone(); g.add(o);
  const b = new THREE.Box3().setFromObject(o), d = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), s = size / Math.max(d.x, d.y, d.z);
  o.scale.setScalar(s); o.position.set(-c.x * s, -b.min.y * s, -c.z * s); return g;
}
function put(g, k, size, x = 0, y = 0, z = 0, r = 0) { const m = model(k, size); m.position.set(x, y, z); m.rotation.y = r; g.add(m); return m; }

// ---------- Gebäude ----------
const leafy = (g, x, z, s, c) => { for (let l = 0; l < 4; l++) mesh(g, BALL, mat(c), x + Math.cos(l * 1.57) * s * .8, .4 + s * .6, z + Math.sin(l * 1.57) * s * .8).scale.set(s, s * .5, s); };
const SHAPES = {
  feuer(g, o, anims) {
    for (let k = 0; k < 8; k++) mesh(g, BALL, mat('#9aa0a8'), Math.cos(k * .785) * .48, .08, Math.sin(k * .785) * .48).scale.setScalar(.14);
    for (let k = 0; k < 3; k++) { const l = mesh(g, CYL, mat('#6b4324'), 0, .12, 0); l.scale.set(.09, .75, .09); l.rotation.set(Math.PI / 2, 0, k * 1.05); }
    const fl = [['#ff7a1a', .26, .65], ['#ffd23a', .16, .5]].map(([c, r, h]) => { const f = mesh(g, CONE, mat(c, { emissive: c, emissiveIntensity: .9 }), 0, .45, 0); f.scale.set(r, h, r); f.castShadow = false; return f; });
    anims.push(t => fl.forEach((f, k) => { f.scale.y = (k ? .5 : .65) * (1 + Math.sin(t * 9 + k * 2) * .18); }));
    put(g, 'pot', .5, .62, 0, .5);
  },
  beet(g, o) {
    mesh(g, rounded(1.6, .3, 1.6, .12), mat('#a9713f'), 0, .28, 0); mesh(g, rounded(1.38, .1, 1.38, .08), mat(o.wet ? '#4a2c1a' : '#80542f'), 0, .33, 0);
    if (!o.c) return;
    const f = Math.min(1, o.g / CROPS[o.c].days);
    for (let k = 0; k < 9; k++) {
      const x = (k % 3 - 1) * .42, z = ((k / 3 | 0) - 1) * .42, s = .07 + f * .11;
      leafy(g, x, z, s, o.c === 'kohl' ? '#7fc79a' : '#4fae3c');
      if (f >= 1) mesh(g, BALL, mat({ knollen: '#f2c14e', kohl: '#bfe8a0', beeren: '#6a5ad0' }[o.c]), x, .42 + s * 1.3, z).scale.setScalar(o.c === 'kohl' ? .13 : .09);
    }
  },
  bett(g) { const t = mesh(g, CONE, mat('#e8873a'), 0, .7, 0); t.scale.set(.95, 1.4, .95); t.rotation.y = .4; mesh(g, CUBE, mat('#4a2c18'), .12, .35, .58).scale.set(.45, .7, .1); mesh(g, CYL, mat('#7a5230'), 0, 1.45, 0).scale.set(.03, .3, .03); mesh(g, CUBE, mat('#e24b3c'), .14, 1.52, 0).scale.set(.26, .16, .02); },
  werkbank(g) { mesh(g, CUBE, mat('#b9773d'), 0, .62, 0).scale.set(1.4, .16, .75); for (const x of [-.6, .6]) for (const z of [-.28, .28]) mesh(g, CUBE, mat('#7a4c28'), x, .28, z).scale.set(.13, .56, .13); mesh(g, CUBE, mat('#8b929c', { metalness: .6, roughness: .4 }), -.35, .78, 0).scale.set(.35, .16, .2); mesh(g, CUBE, mat('#e24b3c'), .3, .76, .1).scale.set(.45, .12, .25); put(g, 'box', .6, .55, 0, .65); },
  zaun(g) { put(g, 'fence', 1.9, 0, 0, -.8); },
  regen(g) { put(g, 'barrel', .8, 0, 0, 0); mesh(g, CYL, mat('#3fb4e0'), 0, .85, 0).scale.set(.3, .03, .3); const c = mesh(g, CONE, mat('#e6dcc6'), 0, 1.15, 0); c.scale.set(.75, .35, .75); c.rotation.x = Math.PI; },
  ofen(g, o, anims) { mesh(g, rounded(1.1, .9, .9, .15), mat('#b5654a'), 0, .9, 0); mesh(g, CYL, mat('#5a616b'), .25, 1.3, -.15).scale.set(.14, .8, .14); const f = mesh(g, CUBE, mat('#ffb02a', { emissive: '#ff7a10', emissiveIntensity: 1 }), 0, .4, .46); f.scale.set(.5, .35, .04); anims.push(t => { f.scale.y = .35 + Math.sin(t * 7) * .03; }); },
  lager(g) { put(g, 'crate', .9, -.3, 0, 0); put(g, 'crate2', .8, .45, 0, .3, .5); put(g, 'box', .7, .1, 0, -.55); },
  forschung(g, o, anims) { put(g, 'table', 1.4); const c = ['#6fe0a0', '#b08cff', '#66c6f0']; c.forEach((col, k) => { const f = mesh(g, CYL, mat(col, { emissive: col, emissiveIntensity: .5, transparent: true, opacity: .9 }), -.35 + k * .35, 1.05, 0); f.scale.set(.09, .28, .09); anims.push(t => { f.position.y = 1.05 + Math.sin(t * 2 + k) * .03; }); }); },
  brunnen(g) { put(g, 'well', 1.6); },
  glas(g) { mesh(g, rounded(1.7, .2, 1.7, .1), mat('#a9713f'), 0, .2, 0); for (let k = 0; k < 9; k++) leafy(g, (k % 3 - 1) * .45, ((k / 3 | 0) - 1) * .45, .13, '#4fae3c'); const d = mesh(g, BALL, mat('#d8f6ff', { transparent: true, opacity: .35, roughness: .1 }), 0, .2, 0); d.scale.set(.95, 1.15, .95); d.castShadow = false; },
  wind(g, o, anims) { put(g, 'wind', 2.2); },
  haus(g) { put(g, 'house', 2.1); },
  kueche(g) { put(g, 'stove', .95, -.45, 0, -.2); put(g, 'table', .95, .45, 0, .3); put(g, 'pot', .45, .45, .62, .3); },
  funk(g, o, anims) { put(g, 'tower2', 2.6); const l = mesh(g, BALL, mat('#ff4a3a', { emissive: '#ff2a1a', emissiveIntensity: 1.5 }), 0, 2.75, 0); anims.push(t => l.scale.setScalar(t % 1.2 < .6 ? .13 : .06)); },
  huette(g) { put(g, 'hut', 1.8); },
  weg(g) { for (let k = 0; k < 5; k++) mesh(g, CYL, mat('#c9c2b0'), (hash(k) - .5) * 1.2, .02, (k - 2) * .38).scale.set(.3, .05, .22); },
  blumen(g) { for (let k = 0; k < 14; k++) { const x = (hash(k * 3) - .5) * 1.5, z = (hash(k * 7) - .5) * 1.5; mesh(g, TUFT, mat('#4f9a32'), x, 0, z); mesh(g, BALL, mat(['#ff6f91', '#ffd23a', '#ffffff', '#b08cff'][k % 4]), x, .26, z).scale.setScalar(.09); } },
  bank(g) { put(g, 'bench', 1.4); },
  laterne(g) { put(g, 'lantern', 1.3); const f = mesh(g, BALL, mat('#ffd97a', { emissive: '#ffc43a', emissiveIntensity: 1.2 }), 0, 1.05, 0); f.scale.setScalar(.09); },
  tisch(g) { put(g, 'table', 1.2); put(g, 'chair', .7, -.65, 0, 0, Math.PI / 2); put(g, 'chair', .7, .65, 0, 0, -Math.PI / 2); },
  baum(g) { put(g, 'tree', 1.4); },
  stand(g) { put(g, 'stall', 1.9); },
};
let iconRenderer; const thumbs = {};
function thumb(k) {
  if (!thumbs[k]) {
    iconRenderer = iconRenderer || new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    iconRenderer.setSize(128, 128);
    const s = new THREE.Scene(), g = new THREE.Group(); SHAPES[k](g, { c: k === 'beet' ? 'knollen' : null, g: 3, wet: true }, []); s.add(g, new THREE.HemisphereLight('#ffffff', '#776655', 2.4));
    const d = new THREE.DirectionalLight('#fff0d8', 1.8); d.position.set(2, 4, 3); s.add(d);
    const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2;
    const cam = new THREE.OrthographicCamera(-r, r, r, -r, .1, 50); cam.position.copy(c).add(new THREE.Vector3(5, 4, 6)); cam.lookAt(c);
    iconRenderer.render(s, cam); thumbs[k] = iconRenderer.domElement.toDataURL();
  }
  return `<img src="${thumbs[k]}" alt="">`;
}

// ---------- Welt: nur der sichtbare Ausschnitt, dadurch unendlich groß ----------
const VIEW = 11;
const world = new THREE.Group(); scene.add(world);
let anims = [], drawnAt = null;
const dummy = new THREE.Object3D(), color = new THREE.Color();
function instanced(geo, material, list) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length)); m.count = list.length;
  list.forEach(([x, y, z, sx, sy, sz, c], i) => { dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, color.set(c)); });
  m.frustumCulled = false; world.add(m); return m;
}
const look = new THREE.Vector3();
function draw() {
  world.traverse(o => o.isInstancedMesh && o.dispose()); world.clear(); anims = [];
  const cx = Math.round(look.x / 2), cz = Math.round(look.z / 2); drawnAt = [cx, cz];
  const caps = [], soil = [], tufts = [], flowers = [], puffs = {};
  for (let x = cx - VIEW; x <= cx + VIEW; x++) for (let z = cz - VIEW; z <= cz + VIEW; z++) {
    if (Math.abs((x - cx) - (z - cz)) > 15 || Math.abs((x - cx) + (z - cz)) > 16) continue;
    const t = R.peek(x, z), X = x * 2, Z = z * 2, n = x * 131 + z * 57, haz = R.hazards(x, z), sick = haz.length && !t.healed;
    const edge = t.o || R.reachable(x, z), id = R.key(x, z), b = R.S.b[id];
    const green = ['#8acb55', '#95d25e', '#82c24f'][((x + z * 2) % 3 + 3) % 3];
    const ground = t.o ? (sick ? HAZ[haz[0]].ground : green) : sick ? HAZ[haz[haz.length - 1]].ground : '#9db08c';
    caps.push([X, 0, Z, 1, 1, 1, ground]); soil.push([X, 0, Z, 1, 1, 1, '#b0804e']);
    if (!t.o) {
      const fog = sick ? HAZ[haz[haz.length - 1]].fog : '#ffffff', kind = edge ? 'thin' : 'thick';
      for (let k = 0; k < (edge ? 3 : 5); k++) { const s = .5 + hash(n + k * 3) * .35; (puffs[kind] = puffs[kind] || []).push([X + (hash(n * 9 + k) - .5) * 1.6, .25 + hash(n + k * 5) * .35, Z + (hash(n * 4 + k) - .5) * 1.6, s, s * .65, s, fog]); }
      if (edge && t.t && THINGS[t.t].m) put(world, THINGS[t.t].m, THINGS[t.t].s * .75, X, 0, Z, hash(n) * 6);
      continue;
    }
    for (let k = 0; k < 5; k++) { const dx = (hash(n * 11 + k) - .5) * 1.6, dz = (hash(n * 23 + k) - .5) * 1.6; if ((b || t.t) && Math.abs(dx) < .6 && Math.abs(dz) < .6) continue; tufts.push([X + dx, 0, Z + dz, 1, 1, 1, sick ? '#7a6a3a' : '#5fa63a']); if (!k && !sick && hash(n) > .5) flowers.push([X + dx + .1, .08, Z + dz + .08, .07, .07, .07, t.healed ? '#b08cff' : hash(n * 2) > .5 ? '#ffe45c' : '#ff9fc0']); }
    if (b) { const g = new THREE.Group(); g.position.set(X, 0, Z); g.rotation.y = b.r * Math.PI / 2; world.add(g); SHAPES[b.k](g, b, anims); if (b.c && R.ripe(b)) { const m = mesh(g, GEM, mat('#ffe86a', { emissive: '#ffd23a', emissiveIntensity: 1 }), 0, 1.4, 0); anims.push(time => { m.rotation.y = time * 2; m.position.y = 1.4 + Math.sin(time * 3) * .12; }); } continue; }
    if (x === 0 && z === 0) { const g = new THREE.Group(); world.add(g); mesh(g, CYL, mat('#8d949e'), 0, .1, 0).scale.set(.7, .2, .7); mesh(g, CYL, mat('#f0a530', { metalness: .4, roughness: .4 }), 0, .24, 0).scale.set(.52, .1, .52); for (const r of [0, 1.57]) { const bar = mesh(g, CUBE, mat('#5a616b'), 0, .34, 0); bar.scale.set(.6, .08, .1); bar.rotation.y = r; } continue; }
    if (!t.t) continue;
    const o = THINGS[t.t];
    if (o.water) {
      const g = new THREE.Group(); g.position.set(X, 0, Z); world.add(g);
      mesh(g, CYL, mat('#c9b27a'), 0, .03, 0).scale.set(.85, .06, .85); const w = mesh(g, CYL, mat('#3fb4e0', { roughness: .15 }), 0, .07, 0); w.scale.set(.7, .04, .7);
      put(g, 'lily', .6, .2, .08, -.15); put(g, 'reed', .7, -.55, .05, .3);
      anims.push(time => w.scale.set(.7 + Math.sin(time * 2 + n) * .012, .04, .7 + Math.cos(time * 2) * .012));
    } else {
      put(world, o.m, o.s * (1 - (t.hit || 0) * .06), X, 0, Z, hash(n) * 6);
      if (!o.water && R.S.tool < R.toolNeed(x, z, t.t)) { const l = mesh(world, BALL, mat('#e2553f', { emissive: '#e2553f', emissiveIntensity: .5 }), X + .65, 1.4, Z - .65); l.scale.setScalar(.14); l.castShadow = false; }
    }
  }
  instanced(SOIL, mat('#ffffff'), soil); instanced(CAP, mat('#ffffff', { roughness: .95 }), caps);
  instanced(TUFT, mat('#ffffff'), tufts).castShadow = false; instanced(BALL, mat('#ffffff'), flowers);
  for (const [kind, list] of Object.entries(puffs)) { const m = instanced(BALL, mat('#ffffff', { transparent: true, opacity: kind === 'thin' ? .6 : .92, depthWrite: false, emissive: '#ffffff', emissiveIntensity: .12 }), list); const p = hash(kind.length) * 6; anims.push(time => { m.position.y = Math.sin(time * .7 + p) * .07; m.position.x = Math.sin(time * .3 + p) * .08; }); }
  // Menschen, die bei dir leben
  people.forEach(p => scene.remove(p)); people = [];
  const huts = Object.entries(R.S.b).filter(([, o]) => o.k === 'huette');
  R.S.people.forEach((j, i) => { if (!huts[i]) return; const [x, z] = R.xz(huts[i][0]); const p = model('hero', 1.1); p.position.set(x * 2 + .9, 0, z * 2 + .7); p.traverse(o => { if (/sword|crossbow|knife|dagger|throwable|cape|hat|helmet/i.test(o.name)) o.visible = false; }); scene.add(p); people.push(p); anims.push(time => { p.rotation.y = Math.sin(time * .5 + i * 2) * 1.5; }); });
}

// ---------- Figur, Funken, Kamera ----------
let target = null, then = null, busy = 0, bits = [], follow = null, zoom = 1;
const pos = (x, z) => new THREE.Vector3(x * 2, 0, z * 2);
function walk(x, z, fn) {
  const p = pos(x, z), d = p.clone().sub(hero.position).setY(0);
  if (d.length() > 1.1) p.sub(d.setLength(1.05)); else p.copy(hero.position);
  if (p.distanceTo(hero.position) > 24) hero.position.copy(p); // weite Wege abkürzen
  follow = pos(x, z);
  target = p; then = () => { const f = pos(x, z).sub(hero.position); hero.rotation.y = Math.atan2(f.x, f.z); fn(); refresh(); };
}
function goHome() { target = then = null; hero.position.set(0, 0, 1.3); follow = new THREE.Vector3(); }
function resetView() { goHome(); look.set(0, 0, 0); refresh(); }
function burst(x, z, c) { for (let k = 0; k < 10; k++) { const m = mesh(scene, BALL, mat(c), x * 2, .6, z * 2); m.scale.setScalar(.09); bits.push({ m, life: .7, v: new THREE.Vector3((Math.random() - .5) * 4, 2 + Math.random() * 3, (Math.random() - .5) * 4) }); } }
function tap(x, z) {
  const S = R.S, id = R.key(x, z), t = R.peek(x, z);
  if (mode?.kind === 'move') { if (R.move(mode.id, x, z)) { setMode(null); beep(330); } return refresh(); }
  close();
  if (target) return;
  if (S.b[id]) return walk(x, z, () => { if (S.out && !R.unsafe(x, z)) R.home(); useBuilding(id); });
  if (x === 0 && z === 0) return walk(x, z, () => { R.home(); book(); });
  if (!t.o) {
    if (!R.reachable(x, z)) return;
    const h = R.hazards(x, z), e = R.exposure(x, z);
    const go = () => walk(x, z, () => { if (R.reveal(x, z)) { burst(x, z, '#ffffff'); beep(280, .15, 'sine'); } if (R.S.kraft < 4) tired(); });
    if (!h.length) return go();
    return sheet(() => `<h3>${h.map(a => HAZ[a].icon + ' ' + HAZ[a].name).join(' + ')}</h3><p>Gefahrenstufe ${R.danger(x, z)}</p><p>${h.map(a => `<span class="haz ${R.protection(a) >= R.danger(x, z) ? 'ok' : 'bad'}">${HAZ[a].icon} dein Schutz ${R.protection(a)}</span>`).join(' ')}</p>`
      + (h.includes('strahlung') && R.S.inv.jod && !R.S.pill ? btn('💊 Jodtablette nehmen', () => R.takePill()) : '') + (e.blocked ? `<p>So kommst du nicht durch. Passende Kleidung baust du an der Werkbank, Jodtabletten am Forschungstisch.</p>` : `<p><small>Kostet ${e.drain} Schutz. Beute landet im Gepäck, bis du heimgehst.</small></p>` + btn('Hineingehen', () => { close(); go(); }, false, 'go')));
  }
  if (t.t) {
    const o = THINGS[t.t];
    const go = () => walk(x, z, () => {
      const res = R.work(x, z);
      if (res) { play('work'); busy = .5; if (res !== 'water') burst(x, z, res === 'done' ? '#ffd23a' : '#e8b86a'); beep(res === 'water' ? 620 : res === 'done' ? 520 : 150 + Math.random() * 60, .08, res === 'water' ? 'sine' : 'square'); }
      if (R.S.kraft < 4) tired();
    });
    if (o.water) return sheet(() => R.tile(x, z).t !== 'pond' ? null : '<h3>💧 Tümpel</h3>' + btn('Wasser schöpfen (+2 trüb)', () => { close(); go(); }, false, 'go') + btn('Zuschütten (2 Stein)', () => { R.fill(x, z); close(); }, !R.can({ stein: 2 })));
    return go();
  }
  return walk(x, z, () => {
    if (R.unsafe(x, z)) return sheet(() => R.tile(x, z).healed ? null : `<h3>${R.hazards(x, z).map(a => HAZ[a].icon).join('')} Krankes Land</h3><p>Heile es, dann kannst du hier bauen und bist sicher.</p><p><small>Braucht: ${R.hazards(x, z).map(a => R.HEAL[a]).join(' und ')}, ${R.hazards(x, z).length} Heilsaat (du hast ${R.S.inv.heil}).</small></p>` + btn('🌿 Heilen', () => { if (R.heal(x, z)) { burst(x, z, '#7ddf5a'); beep(880, .3, 'sine'); close(); } }, false, 'go'));
    if (S.out) R.home();
    buildMenu(x, z);
  });
}
const tired = () => sheet(() => '<h3>Du bist erschöpft</h3><p>Geh heim und schlaf. Vergiss nicht zu essen und zu trinken.</p>' + btn('🌙 Schlafen', sleep, false, 'go'));

const fingers = new Map(); let moved = 0;
cv.addEventListener('pointerdown', e => { if (!fingers.size) moved = 0; fingers.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointercancel', e => fingers.delete(e.pointerId));
cv.addEventListener('pointermove', e => {
  const o = fingers.get(e.pointerId); if (!o) return;
  const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
  if (other) { zoom = Math.max(.6, Math.min(2.2, zoom * Math.hypot(e.clientX - other[0], e.clientY - other[1]) / (Math.hypot(o[0] - other[0], o[1] - other[1]) || 1))); moved = 99; }
  else {
    const dx = e.clientX - o[0], dy = e.clientY - o[1], k = (camera.right - camera.left) / cv.clientWidth;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 8) { follow = null; look.x -= (dx + dy * 1.7) * k * .707; look.z -= (dy * 1.7 - dx) * k * .707; }
  }
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
});
cv.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.6, Math.min(2.2, zoom * (e.deltaY < 0 ? 1.1 : .9))); }, { passive: false });
const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
cv.addEventListener('pointerup', e => {
  if (!fingers.delete(e.pointerId) || moved > 8 || fingers.size) return;
  const r = cv.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
  if (ray.ray.intersectPlane(ground, hit)) tap(Math.round(hit.x / 2), Math.round(hit.z / 2));
});

function refresh() {
  const S = R.S;
  R.checkStage(); flush();
  const bar = (n, v, max, c) => `<div class="pill need">${n}<i><u style="width:${Math.max(0, Math.min(100, v / max * 100))}%;background:${c}"></u></i></div>`;
  $('needs').innerHTML = bar('💧 Durst', S.durst, 100, '#3fb4e0') + bar('🍲 Hunger', S.hunger, 100, '#f59a3c') + bar('⚡ Kraft', S.kraft, R.maxKraft(), '#7ccf4a') + (S.out ? bar('🛡️ Schutz', S.schutz, 100, '#a27bea') : '');
  $('res').innerHTML = `<button class="pill" id="sky">${R.WEATHER[S.weather].icon} Tag ${S.day} · nachts ${R.WEATHER[S.forecast].icon}</button>` + (S.points ? `<button class="pill pulse" id="star">⭐ ${S.points}</button>` : '') + (S.out ? `<div class="pill bag">🎒 ${R.bagSize()}/${R.bagCap()}</div>` : '') + Object.entries(S.inv).filter(e => e[1] > 0).map(([k, n]) => `<div class="pill">${MAT[k].split(' ')[0]} ${n}</div>`).join('');
  const [name, list] = R.goals(), next = list.find(g => g.have < g.need), t = R.task();
  $('goal').innerHTML = `🎯 ${next ? `${next.text} <b>${next.have}/${next.need}</b>` : name}${t.have >= t.need ? ' · 📻 Lohn abholen!' : ''}${S.offer ? ' · 🧳' : ''}`;
  $('home').disabled = !S.out; $('home').classList.toggle('pulse', S.out && (S.schutz < 35 || R.bagSize() >= R.bagCap()));
  draw(); R.save();
}

let last = 0, size = '';
function frame(t, dt, dry) {
  const w = cv.clientWidth, h = cv.clientHeight;
  if (size !== w + 'x' + h) { size = w + 'x' + h; renderer.setSize(w, h, false); }
  const half = 6 / zoom * Math.max(1, w / h * .9);
  Object.assign(camera, { left: -half, right: half, top: half * h / w, bottom: -half * h / w }); camera.updateProjectionMatrix();
  if (follow) { look.lerp(follow, Math.min(1, dt * 3)); if (look.distanceTo(follow) < .05) follow = null; }
  if (Math.abs(look.x / 2 - drawnAt[0]) > 2 || Math.abs(look.z / 2 - drawnAt[1]) > 2) draw();
  // Bei offenem Blatt rückt das Geschehen nach oben
  const lift = $('sheet').hidden ? 0 : .22;
  camera.setViewOffset(w, h, 0, h * lift, w, h);
  camera.position.set(look.x + 30, 32, look.z + 30); camera.lookAt(look);
  sun.position.set(look.x - 10, 20, look.z + 8); sun.target.position.copy(look);
  if (target) {
    const d = target.clone().sub(hero.position), step = 9 * dt;
    if (d.length() <= step) { hero.position.copy(target); target = null; const f = then; then = null; play('idle'); f(); }
    else { hero.position.add(d.setLength(step)); hero.rotation.y = Math.atan2(d.x, d.z); play('walk'); }
  } else if (busy > 0) busy -= dt; else play('idle');
  mixer.update(dt * (playing === 'work' ? 2.2 : 1));
  bits = bits.filter(b => { b.life -= dt; b.v.y -= 12 * dt; b.m.position.addScaledVector(b.v, dt); if (b.life <= 0) scene.remove(b.m); return b.life > 0; });
  anims.forEach(f => f(t));
  if (!dry) renderer.render(scene, camera);
}
function loop(ms) { requestAnimationFrame(loop); if (document.hidden || ms - last < 30) return; const dt = Math.min(.1, (ms - last) / 1000); last = ms; frame(ms / 1000, dt); }

const saved = R.load();
loadAll().then(() => {
  goHome(); refresh(); $('load').hidden = true; requestAnimationFrame(loop);
  if (!saved) sheet(() => '<h3>Du bist oben.</h3><p>Der Nebel hat alles verschluckt. Nur rund um deine Luke ist es klar.</p><p>Tippe auf <b>Dinge</b>, um sie zu nutzen, auf <b>freies Gras</b> zum Bauen und auf den <b>Nebel</b>, um Land zurückzuholen.</p><p><small>Unten trinkst, isst und schläfst du. Das Ziel oben zeigt dir den nächsten Schritt.</small></p>');
}).catch(e => { $('load').textContent = 'Laden fehlgeschlagen. Bitte neu öffnen.'; console.error(e); });
navigator.serviceWorker?.register('../sw.js').catch(() => {});
window.game = { renderer, R, tap, sleep, get look() { return look; }, refresh, goHome, frame }; // für Tests
