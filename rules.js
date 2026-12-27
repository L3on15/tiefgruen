// Spielregeln. Keine Echtzeit: Die Welt bewegt sich nur, wenn du etwas tust („Takt“).
export const N = 12; // Felder je Seite und Ebene
const KEY = 'tiefgruen5';
export const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
export const MAT = { erde: 'Erde', stein: 'Stein', schrott: 'Schrott', holz: 'Holz', kupfer: 'Kupfer', kristall: 'Kristall', kern: 'Glutkern', teile: 'Teile', stoff: 'Stoff', wasser: 'Wasser' };
export const ROCK = { // name, Härte, Ausbeute, Farbe
  erde: ['Erde', 1, { erde: 2 }, '#4a3020'], stein: ['Stein', 2, { stein: 2 }, '#55555c'], schrott: ['Schrott', 2, { schrott: 2 }, '#5a3f34'],
  wurzel: ['Wurzeln', 1, { holz: 3 }, '#3f3f22'], wasser: ['Wasserader', 0, {}, '#1d4a66'], truhe: ['Verschütteter Vorrat', 2, {}, '#4a3020'],
  kupfer: ['Kupfer', 3, { kupfer: 2 }, '#5c3a28'], kristall: ['Kristall', 4, { kristall: 1 }, '#38305c'], kern: ['Glutkern', 6, { kern: 1 }, '#5a1f18'],
};
// Alles, was man aufstellen kann. model = Datei, lvl = Stufe zum Freischalten
const it = (cat, name, model, cost, lvl = 1, extra = {}) => ({ cat, name, model, cost, lvl, ...extra });
export const ITEMS = {
  beet: it('Nutzen', 'Beet', null, { erde: 4, holz: 2 }, 1, { bed: 1 }),
  becken: it('Nutzen', 'Wasserbecken', null, { stein: 8, schrott: 2 }, 1),
  werkbank: it('Nutzen', 'Werkbank', 'table_long_decorated_A', { holz: 8, stein: 4 }, 1),
  lampe: it('Nutzen', 'Wachstumslampe', null, { schrott: 3 }, 1, { light: '#ffc9e8', grow: 1 }),
  brunnen: it('Nutzen', 'Brunnen', 'barrel_large', { stein: 6, holz: 2 }, 2),
  kueche: it('Nutzen', 'Kochtisch', 'table_medium_decorated_A', { holz: 6, stein: 2 }, 2),
  handel: it('Nutzen', 'Handelskiste', 'box_stacked', { schrott: 8, holz: 4 }, 3),
  drohne: it('Nutzen', 'Erntedrohne', null, { kupfer: 10, schrott: 10 }, 6),
  bohrer: it('Nutzen', 'Förderbohrer', null, { kupfer: 16, stein: 30 }, 8),
  bett: it('Möbel', 'Matratzenlager', 'bed_floor', { holz: 4 }),
  stuhl: it('Möbel', 'Stuhl', 'chair_A_wood', { holz: 2 }),
  hocker: it('Möbel', 'Hocker', 'stool', { holz: 2 }),
  tisch: it('Möbel', 'Kleiner Tisch', 'table_small', { holz: 3 }),
  truhe: it('Möbel', 'Truhe', 'trunk_large_A', { holz: 4, schrott: 1 }),
  kisten: it('Möbel', 'Kistenstapel', 'crates_stacked', { holz: 4 }),
  faesser: it('Möbel', 'Fässer', 'barrel_small_stack', { holz: 4 }),
  regal: it('Möbel', 'Regal', 'shelf_A_big', { holz: 5 }, 2),
  liege: it('Möbel', 'Bett', 'bed_single_A', { holz: 8 }, 3),
  sessel: it('Möbel', 'Sessel', 'armchair_pillows', { holz: 8 }, 4),
  schrank: it('Möbel', 'Schrank', 'cabinet_medium_decorated', { holz: 10, schrott: 3 }, 4),
  tafel: it('Möbel', 'Lange Tafel', 'table_long_decorated_A', { holz: 12 }, 5),
  sofa: it('Möbel', 'Sofa', 'couch_pillows', { holz: 14 }, 6),
  doppelbett: it('Möbel', 'Doppelbett', 'bed_double_A', { holz: 18, kupfer: 4 }, 8),
  kerzen: it('Licht', 'Kerzen', 'candle_triple', { holz: 1 }, 1, { light: '#ffab45' }),
  fackel: it('Licht', 'Fackel (Wand)', 'torch_mounted', { holz: 2 }, 1, { light: '#ff8a2a', wall: 2.2 }),
  stehlampe: it('Licht', 'Stehlampe', 'lamp_standing', { schrott: 3 }, 2, { light: '#ffd9a0' }),
  tischlampe: it('Licht', 'Laterne', 'lamp_table', { schrott: 2, kupfer: 2 }, 4, { light: '#9fd8ff' }),
  teppich: it('Deko', 'Teppich', 'rug_rectangle_A', { holz: 3 }),
  laeufer: it('Deko', 'Streifenteppich', 'rug_rectangle_stripes_A', { holz: 4 }, 2),
  rund: it('Deko', 'Ovaler Teppich', 'rug_oval_A', { holz: 5 }, 3),
  kaktus: it('Deko', 'Kaktus', 'cactus_medium_A', { erde: 4 }, 2),
  buecher: it('Deko', 'Bücher', 'book_set', { holz: 2 }, 2),
  foto: it('Deko', 'Foto', 'pictureframe_standing_A', { schrott: 2 }, 2),
  teller: it('Deko', 'Geschirr', 'plate_stack', { stein: 2 }),
  bannerR: it('Deko', 'Rotes Banner', 'banner_red', { holz: 3 }, 3, { wall: 1.6 }),
  bannerG: it('Deko', 'Grünes Banner', 'banner_green', { holz: 3 }, 3, { wall: 1.6 }),
  bannerB: it('Deko', 'Blaues Banner', 'banner_blue', { holz: 3 }, 3, { wall: 1.6 }),
  schutt: it('Deko', 'Schutt', 'rubble_half', { stein: 3 }),
  barriere: it('Deko', 'Barriere', 'barrier_half', { stein: 6 }, 3),
  saeule: it('Deko', 'Säule', 'column', { stein: 10 }, 5),
  gold: it('Deko', 'Münzhaufen', 'coin_stack_large', { kristall: 3 }, 9),
};
export const FLOORS = [['Erde', 'floor_dirt_small_A', 1], ['Bretter', 'floor_wood_small_dark', 1], ['Helles Holz', 'floor_wood_small', 2], ['Steinfliese', 'floor_tile_small', 2], ['Moos', 'floor_dirt_small_weeds', 3], ['Rissig', 'floor_tile_small_broken_A', 3], ['Bewachsen', 'floor_tile_small_weeds_A', 4], ['Mosaik', 'floor_tile_small_decorated', 6]];
export const WALLS = [['Mauer', 'wall', 1], ['Rissig', 'wall_cracked', 1], ['Regalwand', 'wall_shelves', 2], ['Gerüst', 'wall_scaffold', 3], ['Pfeiler', 'wall_pillar', 4], ['Fenster', 'wall_window_closed', 5], ['Bogen', 'wall_arched', 6], ['Gitter', 'wall_gated', 7]];
export const BASE = {
  knoll: { name: 'Knollkraut', t: 12, e: 3, n: 8, hue: 95 }, bleich: { name: 'Bleichpilz', t: 9, e: 2, n: 7, hue: 285, pilz: 1 },
  bohne: { name: 'Aschebohne', t: 15, e: 4, n: 9, hue: 130 }, glut: { name: 'Glutbeere', t: 22, e: 5, n: 14, hue: 8 },
  frost: { name: 'Frostkohl', t: 20, e: 3, n: 20, hue: 185 }, sonne: { name: 'Sonnenwurz', t: 30, e: 3, n: 36, hue: 48 },
};
export const TRAITS = { gold: 'Golden (4× Wert)', leucht: 'Leuchtend (braucht kein Licht)', riese: 'Riesenwuchs (2× Ertrag)' };
const RANKS = ['Gewöhnlich', 'Gut', 'Selten', 'Episch', 'Legendär', 'Mythisch'];
export const score = p => p.e * 2 + p.n / 4 - p.t / 6 + (p.trait ? 12 : 0);
export const rank = p => Math.max(0, Math.floor((score(p) - 5) / 7));
export const rankName = p => { const r = rank(p); return r < 6 ? RANKS[r] : `Mythisch ${r - 4}`; };
export const price = p => Math.round(p.n / 3 * (1 + rank(p) * .5) * (p.trait === 'gold' ? 4 : 1));

export let S;
export const events = []; // Meldungen für die Oberfläche
const say = t => events.push(t);
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { say('Speichern fehlgeschlagen – der Speicher ist voll.'); } };
function rock(d) {
  const r = Math.random();
  if (d >= 9 && r < .05) return 'kern';
  if (d >= 5 && r > .91) return 'kristall';
  if (d >= 2 && r > .52 && r < .64) return 'kupfer';
  if (r < .22) return 'stein';
  if (r < .34) return 'schrott';
  if (r < .45) return 'wurzel';
  if (r < .49) return 'wasser';
  if (r < .515) return 'truhe';
  return 'erde';
}
function makeLevel(d) {
  const g = Array.from({ length: N * N }, () => ({ k: rock(d) }));
  for (let x = 4; x <= 7; x++) for (let z = 4; z <= 7; z++) g[z * N + x] = { f: 1, w: 0 };
  return g;
}
export function reset() {
  S = { v: 5, gear: {}, danger: {}, trip: null, levels: [makeLevel(0)], d: 0, takt: 0, xp: 0, pick: 1, marken: 0, satt: 100, name: 'Mein Bunker', stats: {}, orders: [], ms: {},
    mat: { erde: 12, stein: 6, schrott: 6, holz: 16, kupfer: 0, kristall: 0, kern: 0, teile: 0, stoff: 6, wasser: 10 }, sorten: structuredClone(BASE), saat: { knoll: 4, bleich: 2 }, essen: {} };
  const g = S.levels[0];
  g[4 * N + 4].i = { t: 'bett', r: 0 }; g[4 * N + 7].i = { t: 'fackel', r: 0 }; g[6 * N + 5].i = { t: 'beet', r: 0 }; g[6 * N + 7].i = { t: 'lampe', r: 0 };
  g[4 * N + 5].i = { t: 'kerzen', r: 0 }; g[7 * N + 4].i = { t: 'kisten', r: 0 }; g[5 * N + 4].i = { t: 'teppich', r: 0 }; g[7 * N + 7].i = { t: 'faesser', r: 0 }; g[4 * N + 6].i = { t: 'werkbank', r: 0 };
  g[4 * N + 3] = { k: 'erde' }; g[3 * N + 5] = { k: 'wurzel' };
}
export function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (S?.v !== 5) { reset(); return false; }
  return true;
}
export const grid = () => S.levels[S.d];
export const nb = i => [i % N > 0 && i - 1, i % N < N - 1 && i + 1, i >= N && i - N, i < N * N - N && i + N].filter(n => n !== false);
export const isOpen = c => !c.k;
export const reachable = i => nb(i).some(n => isOpen(grid()[n]));
export const level = () => Math.floor(Math.sqrt(S.xp / 20)) + 1;
export const xpFor = l => 20 * (l - 1) ** 2;
export const can = cost => Object.entries(cost).every(([k, v]) => S.mat[k] >= v);
const pay = (cost, f = 1) => { for (const k in cost) S.mat[k] -= f * cost[k]; };
const count = (k, n = 1) => { S.stats[k] = (S.stats[k] || 0) + n; };
const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
function xp(n) {
  const before = level(); S.xp += n;
  if (level() > before) { const neu = Object.values(ITEMS).filter(i => i.lvl === level()).map(i => i.name); say(`⬆️ Stufe ${level()}${neu.length ? ' – neu: ' + neu.join(', ') : ''}`); }
}
const bonus = () => S.satt > 50 ? 1.25 : 1;
const amount = n => Math.floor(n * bonus() + Math.random());

// Wie schnell wächst die Pflanze hier? Licht, Wasser und Wärme durch die Einrichtung zählen.
export function speed(g, i) {
  const c = g[i], p = S.sorten[c.i.p.s];
  const near = (test, r) => g.some((o, j) => o.i && test(o.i.t) && Math.abs(j % N - i % N) <= r && Math.abs((j / N | 0) - (i / N | 0)) <= r);
  const lit = near(t => ITEMS[t].light, 2), grow = near(t => ITEMS[t].grow, 2);
  let v = p.pilz ? (lit ? .6 : 1.5) : grow ? 2 : lit || p.trait === 'leucht' ? 1.2 : .5;
  if (near(t => t === 'brunnen', 3)) v *= 1.5;
  return v;
}
// Ein Takt: alles, was wächst oder arbeitet, rückt ein Stück weiter.
export function tick(n = 1) {
  for (let s = 0; s < n; s++) {
    S.takt++; S.satt = Math.max(0, S.satt - .4);
    S.levels.forEach((g, d) => g.forEach((c, i) => {
      const t = c.i?.t; if (!t) return;
      if (c.i.p && c.i.p.g < S.sorten[c.i.p.s].t) c.i.p.g += speed(g, i);
      if (t === 'brunnen' && S.takt % 5 === 0) S.mat.wasser++;
      if (t === 'becken' && S.takt % 8 === 0) S.mat.wasser++;
      if (t === 'bohrer' && S.takt % 8 === 0) { const k = d >= 9 ? pick(['kern', 'kristall', 'kupfer']) : d >= 5 ? pick(['kristall', 'kupfer', 'stein']) : d >= 2 ? pick(['kupfer', 'stein', 'schrott']) : pick(['stein', 'schrott', 'holz']); S.mat[k] += 1 + rnd(2); }
      if (t === 'drohne' && S.takt % 6 === 0) g.forEach((o, j) => {
        if (o.i?.p && o.i.p.g >= S.sorten[o.i.p.s].t && Math.abs(j % N - i % N) <= 2 && Math.abs((j / N | 0) - (i / N | 0)) <= 2) { const k = o.i.p.s; collect(o); if (S.saat[k] > 0) { S.saat[k]--; o.i.p = { s: k, g: 0 }; } }
      });
    }));
  }
}
const HARD = { erde: 1, wurzel: 1, schrott: 1, stein: 1, truhe: 1, wasser: 1, kupfer: 2, kristall: 3, kern: 4 };
export const TOOLS = ['Klappspaten', 'Spitzhacke', 'Stahlhacke', 'Presslufthammer', 'Kristallfräse', 'Glutschneider'];
export const toolName = n => TOOLS[n - 1] || `Glutschneider ${n - 4}`;
export const levelNeed = d => 1 + Math.floor(d / 3);
export const needTool = c => Math.max(HARD[c.k], levelNeed(S.d));
export const hits = c => Math.max(1, ROCK[c.k][1] + 1 - (S.pick - needTool(c)));
export function dig(i) {
  const c = grid()[i];
  if (c.k === 'wasser') { S.mat.wasser += 3 + S.d; say(`+${3 + S.d} Wasser`); tick(); return 'water'; }
  if (S.pick < needTool(c)) { say(`🔒 Zu hart. Du brauchst: ${toolName(needTool(c))}`); return 'locked'; }
  c.hit = (c.hit || 0) + 1; tick();
  if (c.hit < hits(c)) return 'hit';
  const k = c.k, deep = 1 + S.d * .15;
  for (const m in ROCK[k][2]) { const n = amount(ROCK[k][2][m] * deep); S.mat[m] += n; say(`+${n} ${MAT[m]}`); }
  grid()[i] = { f: 0, w: 0 }; count('dug'); xp(3 + S.d);
  if (k === 'truhe') {
    const s = pick(['bohne', 'glut', 'frost', 'sonne']), n = 1 + rnd(3); add(S.saat, s, n);
    const m = pick(S.d >= 5 ? ['kupfer', 'kristall'] : ['schrott', 'holz']); S.mat[m] += 5 + S.d; xp(15);
    say(`📦 ${n}× Saat ${S.sorten[s].name} und ${5 + S.d} ${MAT[m]}`);
  }
  return 'open';
}
// Wasserader trockenlegen: Danach ist es ein ganz normales Feld
export function drain(i) {
  if (!can({ stein: 4 })) return say('Zum Trockenlegen brauchst du 4 Stein.');
  S.mat.stein -= 4; grid()[i] = { f: 1, w: 0 }; count('dug'); xp(3); tick();
  say('Wasserader trockengelegt. Ein Wasserbecken kannst du hinstellen, wo du willst.');
}
export function goto(d) {
  if (d < 0) return;
  if (d >= S.levels.length) {
    if (S.pick < levelNeed(d)) return say(`🔒 Für Ebene ${d + 1} brauchst du: ${toolName(levelNeed(d))}`);
    const open = grid().filter(isOpen).length, need = 30;
    if (open < need) return say(`Für die nächste Ebene erst ${need} Felder auf dieser freigraben (${open}/${need}).`);
    S.levels.push(makeLevel(d)); xp(40 + d * 10); say(`🕳️ Ebene ${d + 1} entdeckt!`);
  }
  S.d = d;
}
export function place(i, t) {
  const c = grid()[i], item = ITEMS[t];
  if (!isOpen(c) || c.i || level() < item.lvl) return false;
  if (!can(item.cost)) { say('Dafür fehlt Material.'); return false; }
  pay(item.cost); c.i = { t, r: 0 }; count('built'); xp(2); return true;
}
export function remove(i) { const c = grid()[i]; pay(ITEMS[c.i.t].cost, -1); delete c.i; }
export function plant(i, s) {
  const c = grid()[i];
  if (!S.saat[s] || S.mat.wasser < 1) return say('Dafür brauchst du Saat und 1 Wasser. Tippe auf eine Wasserader.');
  S.saat[s]--; S.mat.wasser--; c.i.p = { s, g: 0 }; tick();
}
export function care(i) { const c = grid()[i]; c.i.p.g += 2 * speed(grid(), i); tick(); xp(1); }
const yieldOf = p => p.e * (p.trait === 'riese' ? 2 : 1);
function collect(c) {
  const k = c.i.p.s, p = S.sorten[k], n = amount(yieldOf(p));
  add(S.essen, k, n); add(S.saat, k, 1 + rnd(2)); S.mat.holz += 1; count('harvest'); xp(4 + rank(p) * 3); delete c.i.p;
  return n;
}
// Gibt eine neue Sorte zurück, wenn sich Nachbarn gekreuzt haben
export function harvest(i) {
  const g = grid(), c = g[i], p = S.sorten[c.i.p.s];
  const partner = nb(i).map(j => g[j].i?.p).find(q => q && q.g >= S.sorten[q.s].t / 2);
  const n = collect(c); say(`+${n} ${p.name}`); tick();
  if (partner && Math.random() < (S.sorten[partner.s] === p ? .12 : .4)) return cross(p, S.sorten[partner.s]);
}
function cross(a, b) {
  const gene = k => Math.random() < .5 ? a[k] : b[k], step = () => rnd(4) - 1;
  const inherited = gene('trait');
  const c = { name: a === b ? a.name.replace(/ \d+$/, '') + ' ' + (Math.max(a.gen || 1, 1) + 1) : a.name.slice(0, Math.ceil(a.name.length / 2)) + b.name.slice(b.name.length >> 1).toLowerCase(),
    t: Math.max(6, gene('t') - step()), e: Math.max(1, gene('e') + step()), n: Math.max(5, Math.round((a.n + b.n) / 2) + step() * 3), hue: (Math.round((a.hue + b.hue) / 2 + rnd(60) - 30) + 360) % 360,
    pilz: gene('pilz'), trait: inherited && Math.random() < .5 ? inherited : Math.random() < .08 ? pick(Object.keys(TRAITS)) : undefined, gen: Math.max(a.gen || 1, b.gen || 1) + 1 };
  const id = 'x' + S.takt + '_' + rnd(1e6);
  S.sorten[id] = c; S.saat[id] = 2; count('cross'); xp(20 + rank(c) * 10);
  return c;
}
export function eat(k) { S.essen[k]--; S.satt = Math.min(100, S.satt + S.sorten[k].n); }
export function cook(pot) {
  if (!pot.length || S.mat.wasser < 1) return say('Zum Kochen brauchst du Zutaten und 1 Wasser.');
  const mix = new Set(pot).size, v = Math.round(pot.reduce((s, k) => s + S.sorten[k].n, 0) * (1 + .3 * mix));
  pot.forEach(k => S.essen[k]--); S.mat.wasser--; S.satt = Math.min(100, S.satt + v); S.marken += mix * pot.length;
  count('cooked'); xp(4 + mix * 4); say(`🍲 +${v} satt, +${mix * pot.length} Marken`); tick(2);
}
export function orders() {
  while (S.orders.length < 3) {
    const s = pick(Object.keys(S.sorten).filter(k => BASE[k] ? (S.saat[k] || S.essen[k] || k === 'knoll') : true)), n = 3 + rnd(3 + level());
    S.orders.push({ s, n, pay: Math.round(n * price(S.sorten[s]) * 2.2) });
  }
  return S.orders;
}
export function deliver(j) { const o = S.orders[j]; if ((S.essen[o.s] || 0) < o.n) return; S.essen[o.s] -= o.n; S.marken += o.pay; S.orders.splice(j, 1); count('orders'); xp(15 + o.n); say(`+${o.pay} Marken`); }
export function sell(k) { S.marken += S.essen[k] * price(S.sorten[k]); S.essen[k] = 0; }
export const SHOP = [['10 Holz', 25, () => S.mat.holz += 10], ['4 Stoff', 30, () => S.mat.stoff += 4], ['10 Stein', 30, () => S.mat.stein += 10], ['5 Kupfer', 80, () => S.mat.kupfer += 5], ['2 Kristall', 160, () => S.mat.kristall += 2], ['Saatpaket', 90, () => add(S.saat, pick(['bohne', 'glut', 'frost', 'sonne']), 2)]];
export function buy(j) { const [, p, f] = SHOP[j]; if (S.marken >= p) { S.marken -= p; f(); } }
// ---------- Beutezüge: Die Umwelt ist der Gegner ----------
export const HAZ = { staub: '🌪️ Staub', gift: '☣️ Gift', kalt: '❄️ Kälte', hitze: '🔥 Hitze', strahlung: '☢️ Strahlung' };
export const SLOTS = { koerper: 'Anzug', kopf: 'Kopf', gurt: 'Gurt' };
const gr = (slot, name, cost, prot = [], info = '') => ({ slot, name, cost, prot, info });
export const GEAR = {
  regen: gr('koerper', 'Ölmantel', { stoff: 4, schrott: 4 }, ['staub']),
  gummi: gr('koerper', 'Gummianzug', { stoff: 6, holz: 6 }, ['gift']),
  thermo: gr('koerper', 'Thermoanzug', { stoff: 10, schrott: 6 }, ['kalt']),
  hitze: gr('koerper', 'Hitzeschild', { stoff: 8, stein: 16, teile: 3 }, ['hitze']),
  blei: gr('koerper', 'Bleimantel', { schrott: 20, kupfer: 8, teile: 5 }, ['strahlung'], 'schwer: 6 weniger Traglast'),
  tuch: gr('kopf', 'Staubmaske', { stoff: 3 }, ['staub']),
  filter: gr('kopf', 'Atemfilter', { stoff: 4, schrott: 8, teile: 2 }, ['gift']),
  muetze: gr('kopf', 'Isolierhelm', { stoff: 6, schrott: 4 }, ['kalt']),
  kuehl: gr('kopf', 'Kühlhaube', { stoff: 6, kupfer: 6, teile: 3 }, ['hitze']),
  visier: gr('kopf', 'Bleivisier', { schrott: 10, kristall: 2, teile: 4 }, ['strahlung']),
  sack: gr('gurt', 'Rucksack', { stoff: 5, holz: 4 }, [], '+12 Traglast je Stufe'),
  flick: gr('gurt', 'Flickzeug', { stoff: 6, holz: 2 }, [], 'Unterwegs einmal reparieren'),
  sonde: gr('gurt', 'Suchsonde', { schrott: 12, teile: 3 }, [], 'Mehr Beute je Abschnitt'),
};
// Jedes Gebiet hat eigene Gefahren und eigene Beute
export const ZONES = [
  { name: 'Trümmerfeld', haz: ['staub'], loot: ['schrott', 'stein', 'stoff'], seed: ['knoll'], sky: ['#8a6a48', '#2a1d14'] },
  { name: 'Toter Wald', haz: ['gift'], loot: ['holz', 'erde', 'stoff'], seed: ['bleich', 'bohne'], sky: ['#4c6a3a', '#111b10'] },
  { name: 'Frostbecken', haz: ['kalt', 'staub'], loot: ['teile', 'schrott', 'stoff'], seed: ['frost'], sky: ['#6f90b8', '#131c2c'] },
  { name: 'Glaswüste', haz: ['hitze', 'staub'], loot: ['kupfer', 'stein', 'teile'], seed: ['glut'], sky: ['#d08a3c', '#2c140a'] },
  { name: 'Giftsumpf', haz: ['gift', 'kalt'], loot: ['teile', 'kristall', 'holz'], seed: ['sonne', 'glut'], sky: ['#6f7a2a', '#14150a'] },
  { name: 'Reaktorruine', haz: ['strahlung', 'hitze', 'gift'], loot: ['kristall', 'kern', 'teile'], seed: ['sonne'], sky: ['#3f8a6a', '#0a1a16'] },
];
export const hasBench = () => S.levels.some(g => g.some(c => c.i?.t === 'werkbank'));
export const gearCost = k => { const l = S.gear[k] || 0, f = 1.7 ** l, c = Object.fromEntries(Object.entries(GEAR[k].cost).map(([m, v]) => [m, Math.round(v * f)])); if (l >= 1) c.teile = (c.teile || 0) + 2 * l; return c; };
export function craft(k) {
  if (!hasBench()) return say('Stell zuerst eine Werkbank auf.');
  const c = gearCost(k); if (!can(c)) return;
  pay(c); S.gear[k] = (S.gear[k] || 0) + 1; xp(12); say(`🧰 ${GEAR[k].name} Stufe ${S.gear[k]}`);
}
export const danger = z => S.danger[z] || 1;
export const protection = (load, h) => Object.values(load).reduce((s, k) => s + (GEAR[k]?.prot.includes(h) ? S.gear[k] : 0), 0);
// Verlust an Schutz pro Abschnitt: wenig, wenn die Ausrüstung mithält, sonst viel
export const wear = (z, load) => ZONES[z].haz.reduce((s, h) => s + 5 + 17 * Math.max(0, danger(z) - protection(load, h)), 0);
const capacity = load => 24 + (load.gurt === 'sack' ? 12 * S.gear.sack : 0) - (load.koerper === 'blei' ? 6 : 0);
export function startTrip(z, load) {
  if (!load.koerper && !load.kopf) return say('Ohne Schutzausrüstung gehst du nicht raus.');
  const food = Object.keys(S.essen).find(k => S.essen[k] > 0); if (food) S.essen[food]--;
  S.trip = { z, load: { ...load }, hp: food ? 120 : 100, max: food ? 120 : 100, step: 0, bag: {}, seeds: {}, cap: capacity(load), patch: load.gurt === 'flick' ? S.gear.flick : 0, text: food ? 'Gestärkt ziehst du los.' : 'Mit leerem Proviantbeutel ziehst du los.', event: null };
}
export const carried = () => Object.values(S.trip.bag).reduce((a, b) => a + b, 0);
function find(f) {
  const t = S.trip, z = ZONES[t.z], got = [];
  for (let k = 0; k < 2; k++) {
    const m = pick(z.loot), rare = ['teile', 'kristall', 'kern'].includes(m);
    const n = Math.min(t.cap - carried(), Math.max(1, Math.round((2 + rnd(3) + t.step * .5) * f * (1 + (danger(t.z) - 1) * .4) * (t.load.gurt === 'sonde' ? 1 + .2 * S.gear.sonde : 1) * (rare ? .4 : 1))));
    if (n > 0) { add(t.bag, m, n); got.push(`${n} ${MAT[m]}`); }
  }
  if (Math.random() < .15 * f) { const s = pick(z.seed); add(t.seeds, s, 1); got.push(`Saat ${S.sorten[s].name}`); }
  return got.length ? got.join(', ') : 'nichts mehr – dein Gepäck ist voll';
}
const EVENTS = {
  staub: ['Eine Staubwand rollt heran.', 'Unterschlupf suchen', 'Hindurchmarschieren'],
  gift: ['Gelber Nebel steht in einer Senke, darin glänzen Kisten.', 'Umgehen', 'Hinabsteigen'],
  kalt: ['Der Wind dreht, die Temperatur stürzt.', 'Feuer machen', 'Weiterlaufen'],
  hitze: ['Über einem Lagerhaus flimmert die Luft.', 'Im Schatten warten', 'Hineingehen'],
  strahlung: ['Dein Zähler knattert neben einem offenen Tresor.', 'Abstand halten', 'Tresor plündern'],
};
export function advance() {
  const t = S.trip; t.step++; tick(2);
  t.hp -= Math.round(wear(t.z, t.load) * (1 + t.step * .08));
  if (t.hp <= 0) return endTrip(false);
  t.text = `Du findest ${find(1)}.`;
  t.event = Math.random() < .35 ? pick(ZONES[t.z].haz) : null;
}
export const eventText = h => EVENTS[h];
export function choose(risky) {
  const t = S.trip, h = t.event; t.event = null;
  if (!risky) { t.hp -= 4; t.text = 'Du spielst auf Nummer sicher.'; }
  else { t.hp -= Math.max(3, 20 * (danger(t.z) + 1 - protection(t.load, h))); if (t.hp <= 0) return endTrip(false); t.text = `Gewagt und gewonnen: ${find(1.8)}.`; }
  if (t.hp <= 0) endTrip(false);
}
export function repair() { const t = S.trip; if (t.patch > 0) { t.patch--; t.hp = Math.min(t.max, t.hp + 40); t.text = 'Du flickst deinen Anzug.'; } }
export function endTrip(safe = true) {
  const t = S.trip, keep = safe ? 1 : .4, got = [];
  for (const m in t.bag) { const n = Math.floor(t.bag[m] * keep); if (n) { S.mat[m] += n; got.push(`${n} ${MAT[m]}`); } }
  for (const s in t.seeds) if (safe) add(S.saat, s, t.seeds[s]);
  if (safe && t.step >= 6 && danger(t.z) === (S.danger[t.z] || 1)) { S.danger[t.z] = danger(t.z) + 1; say(`⚠️ ${ZONES[t.z].name}: Gefahrenstufe ${S.danger[t.z]} freigeschaltet`); }
  count('trips'); xp(5 + t.step * 3 * danger(t.z));
  say(safe ? `Heil zurück: ${got.join(', ') || 'nichts'}` : `Dein Schutz hat versagt. Gerettet: ${got.join(', ') || 'nichts'}`);
  S.trip = null;
}
export const pickCost = () => {
  const p = S.pick;
  if (p === 1) return { stein: 14, schrott: 10, holz: 8 };
  if (p === 2) return { stein: 30, kupfer: 10, teile: 4 };
  if (p === 3) return { kupfer: 24, kristall: 6, teile: 10 };
  const f = 1.6 ** (p - 4);
  return { kupfer: Math.round(30 * f), kristall: Math.round(14 * f), teile: Math.round(18 * f), ...(p > 4 ? { kern: Math.round(5 * f) } : {}) };
};
export function upgrade() { const c = pickCost(); if (!can(c)) return; pay(c); S.pick++; xp(20); say(`⛏️ Neues Werkzeug: ${toolName(S.pick)}`); }
// Meilensteine ohne Ende: jedes Ziel wächst nach dem Abholen
export const GOALS = [['dug', 'Felder graben', 20], ['harvest', 'Pflanzen ernten', 10], ['cross', 'Sorten züchten', 2], ['built', 'Dinge aufstellen', 8], ['orders', 'Aufträge erfüllen', 3], ['trips', 'Ausflüge', 5], ['cooked', 'Mahlzeiten', 5]];
export const goal = ([k, name, base]) => { const step = S.ms[k] || 0; return { k, name, step, have: S.stats[k] || 0, need: base * (step + 1) * (step + 2) / 2, reward: 30 * (step + 1) }; };
export function claim(k) { const g = goal(GOALS.find(x => x[0] === k)); if (g.have >= g.need) { S.ms[k] = g.step + 1; S.marken += g.reward; xp(20); say(`🏆 +${g.reward} Marken`); } }
