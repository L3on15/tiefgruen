// Dungeon (Räume, Schlüssel, Rätsel), Tierhof und Tauschen
import * as R from './rules.js';
import * as M from './pets.js';
import * as XT from './extras.js';
const T = 16, COLS = 11, ROWS = 13, W_ = COLS * T, H_ = ROWS * T;
const RUNES = ['#ff6a5a', '#5ac8ff', '#7ad84a', '#ffd23a'];
export const ANIMALS = {
  huhn: { name: 'Huhn', pic: 'Huhn', cost: 200, max: 6, crop: 'sonne', n: 1, good: 'ei' },
  kuh: { name: 'Kuh', pic: 'Kuh', cost: 800, max: 4, crop: 'mohn', n: 2, good: 'milch' },
  schwein: { name: 'Schwein', pic: 'Ferkel', cost: 1500, max: 3, crop: 'mond', n: 1, good: 'trueffel' },
};
export const GOODS = { ei: ['Ei', '🥚'], milch: ['Milch', '🥛'], trueffel: ['Trüffel', '🍄'] };
export const goodPrice = k => { const a = Object.values(ANIMALS).find(a => a.good === k); return Math.round(R.CROPS[a.crop].price * a.n * 1.6 + 5); };

export function initAdventure(c) {
  const { S, g, img, sprite, shadow, text, drawHero, hero, view, walk, meet, toast, banner, sound, save, hud, open, close, btn, row, refresh, coin, mpic, scene, setMode } = c;
  const barHtml = (title, info, extra = '') => { document.getElementById('modebar').innerHTML = `<div class="wood info">${title}</div><div class="wood info">${info}</div><div class="actions">${extra}<button data-mode="leave" class="go">Zum Hof</button></div>`; };
  const floor = (tile, alt) => { for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const t = (x * 7 + y * 13) % 11 === 0 ? alt : tile; g.drawImage(img.Floor, t[0] * T, t[1] * T, T, T, x * T, y * T, T, T); } };
  const step = (dx, dy, dt) => { const m = Math.hypot(dx, dy); if (m < .15) return false; const k = Math.min(1, m) / m * 90 * dt; hero.to = hero.then = null; hero.t += dt; hero.x = Math.max(8, Math.min(W_ - 8, hero.x + dx * k)); hero.y = Math.max(20, Math.min(H_ - 8, hero.y + dy * k)); hero.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0); return true; };
  const enterScene = (E, x, y) => { close(); scene().custom(E); Object.assign(hero, { x, y, to: null, then: null, face: 1 }); setMode('explore'); E.bar(); };

  // ---------- Dungeon ----------
  const critters = () => Object.values(M.SPECIES).filter(s => !s.legend && !s.star);
  function level(depth) {
    const region = Math.min(6, (depth - 1) / 2 | 0, S.cleared.filter(Boolean).length + 1), rnd = Math.random, pool = critters().filter(s => !s.area && s.region <= Math.min(3, region));
    const beast = (x, y, extra = {}) => ({ id: pool[rnd() * pool.length | 0].id, shiny: rnd() < .05, x, y, t: rnd() * 6, ...extra });
    const rooms = Array.from({ length: 9 }, (_, i) => ({ i, kind: 'raum', wild: [], chests: [] }));
    const start = rooms[7], exit = rooms[1], rest = [0, 2, 3, 4, 5, 6, 8].sort(() => rnd() - .5);
    start.kind = 'start'; exit.kind = 'ausgang';
    const guard = rooms[rest[0]], rune = rooms[rest[1]], trove = rooms[rest[2]];
    guard.kind = 'waechter'; guard.wild.push(beast(W_ / 2, 76, { giant: true }));
    rune.kind = 'runen'; trove.kind = 'schatz'; trove.chests.push({ x: 56, y: 90 }, { x: 120, y: 90 });
    for (const j of rest.slice(3)) { const r = rooms[j]; for (let n = 0; n < 1 + (rnd() * 2 | 0); n++) r.wild.push(beast(40 + rnd() * 96, 50 + rnd() * 110)); if (rnd() < .5) r.chests.push({ x: 30 + rnd() * 116, y: 40 + rnd() * 130 }); }
    if (depth % 3 === 0) exit.wild.push(beast(W_ / 2, 110, { giant: true }));
    const order = [0, 1, 2, 3].sort(() => rnd() - .5);
    const E = { custom: true, name: 'Dungeon', region, depth, got: {}, A: null, area: null, room: start, wild: start.wild, rooms, key: false, seal: false, done: 0, order };
    E.bar = () => barHtml(`🏰 Dungeon · Ebene ${depth}`, `${E.key ? '🗝 Schlüssel' : '🗝 fehlt: besiege den Wächter'} · ${E.seal ? '🔷 Siegel offen' : '🔷 Runen ungelöst'}`, '<button data-mode="dmap">🗺 Räume</button>');
    E.draw = (dt, now) => drawDungeon(E, dt, now);
    E.tap = (px, py) => tapDungeon(E, px, py);
    E.steer = step;
    return E;
  }
  const doors = i => [i >= 3 && { to: i - 3, x: W_ / 2, y: 20, dx: 0, dy: -1 }, i < 6 && { to: i + 3, x: W_ / 2, y: H_ - 6, dx: 0, dy: 1 }, i % 3 > 0 && { to: i - 1, x: 6, y: H_ / 2, dx: -1, dy: 0 }, i % 3 < 2 && { to: i + 1, x: W_ - 6, y: H_ / 2, dx: 1, dy: 0 }].filter(Boolean);
  function goRoom(E, d) {
    E.room = E.rooms[d.to]; E.wild = E.room.wild; E.room.seen = true; E.done = 0;
    hero.x = d.dx ? (d.dx > 0 ? 22 : W_ - 22) : W_ / 2; hero.y = d.dy ? (d.dy > 0 ? 34 : H_ - 22) : H_ / 2; hero.to = hero.then = null; sound('click');
    if (E.room.kind === 'waechter' && E.wild.length) toast('Der Wächter hütet den Schlüssel.');
  }
  const RPOS = [[48, 70], [128, 70], [48, 140], [128, 140]];
  function rune(E, i) {
    if (E.seal) return;
    if (E.order[E.done] === i) { E.done++; sound('plant'); if (E.done === 4) { E.seal = true; sound('win'); toast('Das Siegel bricht!'); E.bar(); } }
    else { E.done = 0; sound('over'); toast('Falsche Reihenfolge. Die Lösung steht im Eingangsraum.'); }
  }
  function openChest(E, ch) {
    E.room.chests.splice(E.room.chests.indexOf(ch), 1); const gold = 40 + 30 * E.depth, ore = 1 + (Math.random() * (2 + E.depth / 3) | 0); S.gold += gold; S.ore = (S.ore || 0) + ore;
    const it = Math.random() < .45 ? XT.drop(S, Math.min(8, E.region + 1), E.depth * .006) : null;
    toast(`+${gold} Gold, +${ore} Mondstaub${it ? `, ${XT.RARITY[it.rar].name}: ${it.name}` : ''}`); sound('coin'); save(); hud();
  }
  function descend(E) {
    if (!E.key || !E.seal) return toast(E.key ? 'Ein Siegel hält die Treppe verschlossen.' : 'Die Treppe ist verschlossen. Du brauchst den Schlüssel.');
    if (E.wild.length) return toast('Erst den Hüter der Treppe besiegen.');
    const gold = 80 * E.depth; S.gold += gold; S.dungeon = Math.max(S.dungeon || 1, E.depth + 1);
    const it = E.depth % 3 === 0 ? XT.drop(S, Math.min(8, E.region + 2), .2) : null; save(); hud(); sound('win');
    enterScene(level(E.depth + 1), W_ / 2, H_ - 40); banner(`Ebene ${E.depth + 1}`); toast(`+${gold} Gold${it ? ` · ${XT.RARITY[it.rar].name}: ${it.name}` : ''}`);
  }
  function tapDungeon(E, px, py) {
    const near = (o, r = 18) => Math.hypot(px - o.x, py - o.y) < r, go = (o, then) => walk(o.x + (hero.x < o.x ? -14 : 14), o.y + 2, then);
    const w = E.wild.find(w => near(w, w.giant ? 28 : 16)); if (w) return go(w, () => meet(w, E));
    const ch = E.room.chests.find(o => near(o)); if (ch) return go(ch, () => openChest(E, ch));
    if (E.room.kind === 'runen') { const i = RPOS.findIndex(([x, y]) => near({ x, y })); if (i >= 0) return walk(RPOS[i][0], RPOS[i][1] + 8, () => rune(E, i)); }
    if (E.room.kind === 'ausgang' && near({ x: W_ / 2, y: 56 }, 24)) return walk(W_ / 2, 70, () => descend(E));
    const d = doors(E.room.i).find(d => near(d, 26)); if (d) return walk(d.x, d.y, () => goRoom(E, d));
    walk(Math.max(8, Math.min(W_ - 8, px)), Math.max(20, Math.min(H_ - 8, py)));
  }
  function drawDungeon(E, dt, now) {
    view.room(W_, H_);
    const tint = ['#20184055', '#40201855', '#10304855', '#30104055'][(E.depth - 1) % 4];
    floor([11, 12], [12, 12]); g.fillStyle = '#3a3348'; g.fillRect(0, 0, W_, H_); g.fillStyle = '#4a4260'; for (let y = 0; y < ROWS; y++) for (let x = y % 2; x < COLS; x += 2) g.fillRect(x * T, y * T, T, T);
    g.fillStyle = tint; g.fillRect(0, 0, W_, H_);
    g.fillStyle = '#1a1420'; g.fillRect(0, 0, W_, 12); g.fillRect(0, 0, 4, H_); g.fillRect(W_ - 4, 0, 4, H_); g.fillRect(0, H_ - 4, W_, 4);
    for (const d of doors(E.room.i)) { g.fillStyle = '#c8a060'; if (d.dx) g.fillRect(d.x - (d.dx > 0 ? 0 : 6), d.y - 16, 6, 32); else g.fillRect(d.x - 16, d.dy > 0 ? H_ - 5 : 7, 32, 5); }
    const r = E.room;
    if (r.kind === 'start') { text('Runenfolge', W_ / 2, 40, '#fff', 7); E.order.forEach((o, i) => { g.fillStyle = RUNES[o]; g.fillRect(W_ / 2 - 34 + i * 18, 46, 12, 12); text(String(i + 1), W_ / 2 - 28 + i * 18, 66, '#fff', 6); }); }
    if (r.kind === 'runen') RPOS.forEach(([x, y], i) => { const lit = E.seal || E.order.slice(0, E.done).includes(i); g.fillStyle = '#1a1420'; g.fillRect(x - 11, y - 11, 22, 22); g.fillStyle = RUNES[i]; g.globalAlpha = lit ? 1 : .45; g.fillRect(x - 8, y - 8, 16, 16); g.globalAlpha = 1; });
    if (r.kind === 'ausgang') { g.fillStyle = '#1a1420'; g.fillRect(W_ / 2 - 20, 36, 40, 30); for (let i = 0; i < 5; i++) { g.fillStyle = `rgb(${150 - i * 24},${130 - i * 22},${120 - i * 20})`; g.fillRect(W_ / 2 - 17 + i * 2, 39 + i * 5, 34 - i * 4, 4); } text(E.key && E.seal ? 'Treppe' : '🔒 Treppe', W_ / 2, 32, '#fff', 7); }
    if (r.kind === 'waechter' && !r.wild.length && !E.key) { E.key = true; sound('win'); toast('Du hast den Schlüssel!'); E.bar(); }
    for (const ch of r.chests) { shadow(ch.x, ch.y + 7, 8); sprite('chest', 0, 0, 16, 16, ch.x, ch.y); }
    for (const w of r.wild) { w.t += dt; const s = M.SPECIES[w.id]; shadow(w.x, w.y + (w.giant ? 14 : 7), w.giant ? 14 : 7); sprite('m_' + s.sprites[0], 0, (w.t * 4 | 0) % 4 * 16, 16, 16, w.x, w.y, w.giant ? 2 : 1); if (w.giant) text('Wächter', w.x, w.y - 20, '#ff9a8a', 7); }
    drawHero(hero.x, hero.y, hero.face, !!hero.to, hero.t);
    // durch Türen gehen, wenn man davorsteht
    const d = doors(r.i).find(d => Math.hypot(hero.x - d.x, hero.y - d.y) < 9); if (d && !hero.then) goRoom(E, d);
  }
  function roomMap() {
    const E = scene().exploring; if (!E?.rooms) return;
    open(() => `<h2>Räume</h2><div class="map three">${E.rooms.map(r => `<div class="${r === E.room ? 'here' : r.seen ? 'seen' : ''}">${r === E.room ? 'Du' : r.kind === 'ausgang' ? 'Treppe' : r.kind === 'start' ? 'Eingang' : r.seen ? { waechter: 'Wächter', runen: 'Runen', schatz: 'Schatz', raum: 'Raum' }[r.kind] : '?'}</div>`).join('')}</div>`);
  }
  function dungeon() {
    if (!S.team.length) return toast('Du brauchst zuerst einen Mondling.');
    const best = S.dungeon || 1, go = d => { enterScene(level(d), W_ / 2, H_ - 40); banner(`Dungeon · Ebene ${d}`); };
    open(() => `<h2>Dungeon</h2><p>Finde den Schlüssel beim Wächter und löse das Runenrätsel, dann führt die Treppe tiefer. Tiefer gibt es bessere Beute und Mondstaub.</p>${best > 1 ? btn(`Weiter ab Ebene ${best}`, () => go(best), 'wide go') : ''}${btn('Von Ebene 1 beginnen', () => go(1), best > 1 ? 'wide' : 'wide go')}`);
  }

  // ---------- Tierhof ----------
  const SPOTS = { huhn: [[34, 62], [60, 80], [28, 98], [66, 56], [48, 112], [70, 104]], kuh: [[118, 60], [150, 82], [112, 100], [146, 118]], schwein: [[48, 160], [96, 170], [140, 160]] };
  const farm = () => { S.ranch ||= { own: {}, goods: {} }; return S.ranch; };
  function ranch() {
    farm();
    const E = { custom: true, name: 'Tierhof', region: 0, got: {}, wild: [], drops: [], animals: [] };
    const fill = () => { E.animals = []; for (const k in ANIMALS) for (let i = 0; i < (S.ranch.own[k] || 0); i++) E.animals.push({ k, x: SPOTS[k][i][0], y: SPOTS[k][i][1], t: Math.random() * 6 }); };
    E.bar = () => barHtml('🐄 Tierhof', Object.entries(GOODS).map(([k, [, i]]) => `${i} ${S.ranch.goods[k] || 0}`).join(' &nbsp; ') + '<br>Tippe ein Tier an, um es zu füttern.', '<button data-mode="rshop">Kaufen</button>');
    E.shop = () => open(() => `<h2>Viehmarkt</h2>${Object.entries(ANIMALS).map(([k, a]) => row(mpicRaw(a.pic), `${a.name} (${S.ranch.own[k] || 0}/${a.max})`, `frisst ${a.n}× ${R.CROPS[a.crop].name}, gibt ${GOODS[a.good][0]}`, btn(`${a.cost} ${coin()}`, () => { S.gold -= a.cost; S.ranch.own[k] = (S.ranch.own[k] || 0) + 1; fill(); save(); hud(); sound('coin'); refresh(); }, 'buy', S.gold < a.cost || (S.ranch.own[k] || 0) >= a.max))).join('')}
      <h3>Lager</h3>${Object.entries(GOODS).map(([k, [n, i]]) => row(`<span class="orb">${i}</span>`, `${n} ×${S.ranch.goods[k] || 0}`, `${goodPrice(k)} Gold je Stück`, btn('Alle verkaufen', () => { S.gold += goodPrice(k) * S.ranch.goods[k]; S.ranch.goods[k] = 0; save(); hud(); E.bar(); sound('coin'); refresh(); }, 'buy', !S.ranch.goods[k]))).join('')}
      ${btn('Festmahl fürs Team: 3 🥚 + 2 🥛 + 1 🍄', () => { const q = S.ranch.goods; q.ei -= 3; q.milch -= 2; q.trueffel -= 1; const xp = 60 + 20 * Math.max(...S.team.map(id => S.pets[id].lvl)); for (const id of S.team) M.giveXp(S, id, xp); save(); E.bar(); sound('win'); toast(`Dein Team bekommt ${xp} Erfahrung.`); refresh(); }, 'wide go', !S.team.length || (S.ranch.goods.ei || 0) < 3 || (S.ranch.goods.milch || 0) < 2 || !(S.ranch.goods.trueffel > 0))}`);
    E.tap = (px, py) => {
      const d = E.drops.find(d => Math.hypot(px - d.x, py - d.y) < 12);
      if (d) return walk(d.x, d.y, () => { const i = E.drops.indexOf(d); if (i < 0) return; E.drops.splice(i, 1); S.ranch.goods[d.k] = (S.ranch.goods[d.k] || 0) + 1; S.ranchCount = (S.ranchCount || 0) + 1; save(); sound('coin'); E.bar(); });
      const a = E.animals.find(a => Math.hypot(px - a.x, py - a.y) < 13);
      if (a) return walk(a.x + (hero.x < a.x ? -14 : 14), a.y + 2, () => { const A = ANIMALS[a.k]; if ((S.crops[A.crop] || 0) < A.n) return toast(`${A.name} will ${A.n}× ${R.CROPS[A.crop].name}.`); S.crops[A.crop] -= A.n; E.drops.push({ k: A.good, x: a.x + (Math.random() * 16 - 8), y: a.y + 14 }); save(); hud(); sound('plant'); });
      walk(Math.max(8, Math.min(W_ - 8, px)), Math.max(20, Math.min(H_ - 8, py)));
    };
    E.steer = step;
    E.draw = (dt, now) => {
      view.room(W_, H_); floor([0, 7], [1, 7]); floor([0, 7], [0, 7]);
      for (let x = 0; x < COLS; x++) for (const y of [2, 140, H_ - 18]) if (y !== 140 || x < 4 || x > 6) g.drawImage(img.House, 10 * T, 5 * T, T, T, x * T, y, T, T);
      for (const a of E.animals) { a.t += dt; const x = a.x + Math.sin(a.t * .6) * 4; shadow(x, a.y + 7, 7); sprite('m_' + ANIMALS[a.k].pic, (Math.cos(a.t * .6) > 0 ? 3 : 2) * 16, (a.t * 3 | 0) % 4 * 16, 16, 16, x, a.y); }
      for (const d of E.drops) text(GOODS[d.k][1], d.x, d.y, '#fff', 9);
      if (!E.animals.length) text('Kauf dein erstes Huhn →', W_ / 2, H_ / 2 - 10, '#fff', 8);
      drawHero(hero.x, hero.y, hero.face, !!hero.to, hero.t);
    };
    fill(); enterScene(E, W_ / 2, 190);
  }
  const mpicRaw = name => `<span style="display:inline-block;width:40px;height:40px;background:url(a/m_${name}.png) 0 0/400% 400%;image-rendering:pixelated"></span>`;

  // ---------- Tauschen per Code ----------
  const sum = s => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 1000003, 7);
  const pack = o => { const b = btoa(unescape(encodeURIComponent(JSON.stringify(o)))); return `MONDGABE1:${b}:${sum(b)}`; };
  function read(code) {
    const [head, b, s] = code.trim().split(':'); if (head !== 'MONDGABE1' || sum(b || '') !== +s) return null;
    try { return JSON.parse(decodeURIComponent(escape(atob(b)))); } catch { return null; }
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || a));
  function receive(code) {
    const o = read(code); S.gifts ||= [];
    if (!o) return 'Das ist kein gültiger Geschenk-Code.';
    if (S.gifts.includes(o.n)) return 'Diesen Code hast du schon eingelöst.';
    let out;
    if (o.t === 'pet' && M.SPECIES[o.id]) {
      if (S.pets[o.id]) return 'Diesen Mondling hast du schon.';
      M.addPet(S, o.id, !!o.shiny); S.pets[o.id].lvl = clamp(o.lvl, 1, 60); out = `${M.petName(o.id, S.pets[o.id].lvl)} zieht bei dir ein!`;
    } else if (o.t === 'item' && XT.SLOTS[o.it?.slot]) {
      const v = {}; for (const k in XT.STATS) if (o.it.v?.[k]) v[k] = clamp(o.it.v[k], 1, 999);
      const rar = clamp(o.it.rar, 0, 4), name = XT.SLOTS[o.it.slot].names.includes(o.it.name) ? o.it.name : XT.SLOTS[o.it.slot].names[0];
      XT.setup(S); S.loot.push({ id: Math.random().toString(36).slice(2, 9), slot: o.it.slot, rar, v, name, up: clamp(o.it.up, 0, 10) }); out = `${XT.RARITY[rar].name}: ${name} ist in deiner Ausrüstung.`;
    } else return 'Dieser Code passt nicht zu deiner Spielversion.';
    S.gifts.push(o.n); save(); return out;
  }
  let tab = 'get', sure = null, made = '';
  function give(key, obj, remove) {
    if (sure !== key) { sure = key; return refresh(); }
    made = pack({ ...obj, n: Math.random().toString(36).slice(2) }); remove(); sure = null; S.sent = made; save(); refresh();
  }
  function trade() {
    sure = null; made = '';
    open(() => {
      XT.setup(S); const tabs = `<div class="tabs">${[['get', 'Einlösen'], ['pet', 'Mondling geben'], ['item', 'Ausrüstung geben']].map(([k, n]) => btn(n, () => { tab = k; sure = null; made = ''; refresh(); }, tab === k ? 'on' : '')).join('')}</div>`;
      let body;
      if (made || (tab === 'get' && false)) body = '';
      if (tab === 'get') body = `<textarea id="gift" rows="4" class="code" placeholder="Code hier einfügen"></textarea>${btn('Einlösen', () => { const msg = receive(document.getElementById('gift').value); toast(msg); sound('click'); hud(); }, 'wide go')}`;
      else if (tab === 'pet') body = Object.keys(S.pets).filter(id => !S.team.includes(id) && S.riding !== id).map(id => row(mpic(id, S.pets[id].lvl, 40), M.petName(id, S.pets[id].lvl), `Stufe ${S.pets[id].lvl}`, btn(sure === id ? 'Wirklich weggeben?' : 'Geben', () => give(id, { t: 'pet', id, lvl: S.pets[id].lvl, shiny: S.pets[id].shiny }, () => delete S.pets[id]), 'buy'))).join('') || '<p>Du hast keinen Mondling außerhalb des Teams.</p>';
      else body = S.loot.filter(i => S.worn[i.slot] !== i.id).map(it => row('<span class="orb">🎁</span>', `<span style="color:${XT.RARITY[it.rar].color}">${it.name}</span>`, XT.RARITY[it.rar].name, btn(sure === it.id ? 'Wirklich weggeben?' : 'Geben', () => give(it.id, { t: 'item', it }, () => S.loot.splice(S.loot.indexOf(it), 1)), 'buy'))).join('') || '<p>Nur nicht angelegte Stücke kannst du weggeben.</p>';
      const last = made || S.sent;
      return `<h2>Tauschen</h2><p class="hint">Was du gibst, verschwindet bei dir. Schick den Code deinem Freund, er löst ihn ein.</p>${tabs}${tab !== 'get' && last ? `<p><b>${made ? 'Dein Code:' : 'Dein letzter Code:'}</b></p><textarea rows="3" class="code" readonly>${last}</textarea>${btn('Code kopieren', () => { navigator.clipboard?.writeText(last).then(() => toast('Kopiert'), () => toast('Bitte markieren und kopieren')); }, 'wide')}` : ''}${body}`;
    });
  }
  return { dungeon, ranch, trade, roomMap, receive, pack, level };
}
