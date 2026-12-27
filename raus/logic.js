// Ascheland: alle Spielregeln ohne Darstellung (auch in Node testbar)
export const W = 5, H = 6;
export const PLACES = {
  markt: { name: 'Supermarkt', info: 'viel Essen', radio: 0, loot: { essen: 3, schrott: 1 }, floor: ['#5b6b52', '#4f5e48'] },
  werk: { name: 'Werkstatt', info: 'viel Schrott', radio: 1, loot: { schrott: 3, essen: 1, teile: 1 }, floor: ['#6b5c4c', '#5e5042'] },
  klinik: { name: 'Klinik', info: 'Teile und Verbände · Gift im Boden', radio: 2, loot: { teile: 1, essen: 1, schrott: 1 }, floor: ['#56707a', '#4a626c'], toxic: true, meds: 2 },
  kaserne: { name: 'Kaserne', info: 'viele Teile · harte Gegner', radio: 4, loot: { teile: 2, schrott: 2 }, floor: ['#5c5a66', '#504e59'], hard: 1 },
};
export const WEAPONS = {
  keule: { name: 'Keule', info: 'solide, keine Besonderheit', dmg: 2, bench: 0 },
  messer: { name: 'Messer', info: 'du triffst immer zuerst, wenig Schaden', dmg: 1, bench: 1, first: true },
  armbrust: { name: 'Armbrust', info: 'kein Gegenschlag, aber sehr laut', dmg: 2, bench: 3, ranged: true },
  axt: { name: 'Axt', info: 'trifft auch Nachbarn, du bist langsam', dmg: 2, bench: 5, cleave: true },
};
export const FOES = {
  schlurfer: { name: 'Schlurfer', hp: 3, atk: 2, xp: 1 },
  renner: { name: 'Renner', hp: 2, atk: 3, xp: 2, first: true, info: 'schlägt zuerst' },
  brocken: { name: 'Brocken', hp: 9, atk: 4, xp: 4, info: 'zäh' },
  spucker: { name: 'Spucker', hp: 3, atk: 1, xp: 3, spit: true, info: 'spuckt jede dritte Aktion' },
  koloss: { name: 'Koloss', hp: 18, atk: 5, xp: 10, info: 'bewacht die Treppe' },
};
export const PERKS = {
  kraft: { name: 'Harter Schlag', info: '+1 Schaden', max: 9 },
  zaeh: { name: 'Zäh', info: '+4 maximales Leben, sofort geheilt', max: 9 },
  biss: { name: 'Adrenalin', info: 'jeder besiegte Gegner heilt 1', max: 2 },
  leise: { name: 'Leise Sohlen', info: 'Lärm steigt viel langsamer', max: 3 },
  haut: { name: 'Lederjacke', info: 'jeder Treffer gegen dich −1', max: 3 },
  finder: { name: 'Spürnase', info: '+40 % Beute', max: 5 },
  krit: { name: 'Glückstreffer', info: '25 % Chance auf doppelten Schaden', max: 3 },
  brand: { name: 'Vorrat an Brandflaschen', info: '+2 Brandflaschen', max: 9 },
  verband: { name: 'Sanitäter', info: '+2 Verbände', max: 9 },
};
export const UPGRADES = {
  bench: { name: 'Werkbank', info: 'neue Waffen · jede 2. Stufe +1 Schaden', cost: l => ({ schrott: Math.round(10 * 2 ** l), teile: l < 2 ? 0 : Math.round(3 * 1.8 ** (l - 2)) }) },
  kueche: { name: 'Küche', info: '+3 Leben beim Start', cost: l => ({ essen: Math.round(10 * 1.9 ** l), schrott: Math.round(3 * 1.9 ** l) }) },
  lager: { name: 'Lager', info: 'jede Stufe +1 Verband oder Brandflasche', cost: l => ({ schrott: Math.round(9 * 2 ** l), essen: Math.round(7 * 2 ** l) }) },
  radio: { name: 'Funkmast', info: 'neue Orte · +10 % Beute', cost: l => ({ schrott: Math.round(12 * 2.1 ** l), teile: l < 1 ? 0 : Math.round(4 * 1.9 ** (l - 1)) }) },
};
export const newMeta = () => ({ v: 1, res: { essen: 0, schrott: 0, teile: 0 }, up: { bench: 0, kueche: 0, lager: 0, radio: 0 }, best: {}, kills: 0, runs: 0, weapon: 'keule', run: null });
export const canBuy = (m, k) => Object.entries(UPGRADES[k].cost(m.up[k])).every(([r, v]) => m.res[r] >= v);
export function buy(m, k) { if (!canBuy(m, k)) return false; for (const [r, v] of Object.entries(UPGRADES[k].cost(m.up[k]))) m.res[r] -= v; m.up[k]++; return true; }

export function startRun(m, place, rnd = Math.random) {
  const hp = 16 + 3 * m.up.kueche;
  m.runs++;
  m.run = { place, depth: 1, hp, max: hp, xp: 0, level: 1, perks: {}, bag: { essen: 0, schrott: 0, teile: 0 }, verband: 1 + Math.ceil(m.up.lager / 2), brand: Math.floor(m.up.lager / 2), noise: 0, turns: 0, weapon: m.weapon, offer: null };
  floor(m, rnd); return m.run;
}
const P = (r, k) => r.perks[k] || 0;
export const damage = (m, r) => WEAPONS[r.weapon].dmg + Math.floor(m.up.bench / 2) + P(r, 'kraft');
export const around = i => { const x = i % W, y = (i / W) | 0; return [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H).map(([a, b]) => b * W + a); };

function foe(kind, depth, place) {
  const f = FOES[kind], d = depth - 1 + (PLACES[place].hard || 0) * 3;
  const hp = Math.round(f.hp * 1.17 ** d + d * .3), atk = Math.round(f.atk * 1.09 ** d + d * .35);
  return { t: 'foe', kind, hp, max: hp, atk };
}
const pickFoe = (depth, rnd) => { const r = rnd(); return depth >= 4 && r < .13 ? 'brocken' : depth >= 3 && r < .28 ? 'spucker' : depth >= 2 && r < .5 ? 'renner' : 'schlurfer'; };
function floor(m, rnd) {
  const r = m.run, n = W * H, start = (H - 1) * W + 2;
  const cells = Array.from({ length: n }, () => ({ open: false, t: 'leer' }));
  const free = [...Array(n).keys()].filter(i => i !== start && !around(start).includes(i));
  const take = () => free.splice((rnd() * free.length) | 0, 1)[0];
  const boss = r.depth % 5 === 0;
  // Treppe liegt in der oberen Hälfte
  const tops = free.filter(i => i < W * 3), exit = tops[(rnd() * tops.length) | 0]; free.splice(free.indexOf(exit), 1);
  cells[exit] = boss ? { open: false, ...foe('koloss', r.depth, r.place), exit: true } : { open: false, t: 'treppe' };
  const foes = Math.min(9, 3 + Math.floor(r.depth / 2));
  for (let k = 0; k < foes; k++) cells[take()] = { open: false, ...foe(pickFoe(r.depth, rnd), r.depth, r.place) };
  for (let k = 0; k < 6; k++) { const i = take(), keys = Object.entries(PLACES[r.place].loot).flatMap(([a, w]) => Array(w).fill(a)); cells[i] = { open: false, t: 'beute', res: keys[(rnd() * keys.length) | 0] }; }
  cells[take()] = { open: false, t: 'truhe' };
  for (let k = 0; k < (PLACES[r.place].meds || 1); k++) if (rnd() < .6) cells[take()] = { open: false, t: 'verband' };
  if (rnd() < .45) cells[take()] = { open: false, t: 'brand' };
  if (PLACES[r.place].toxic) for (let k = 0; k < 3; k++) cells[take()] = { open: false, t: 'gift' };
  cells[start] = { open: true, t: 'leer' };
  r.cells = cells; r.at = start; r.noise = 0;
}
// Aufdecken darf man neben jedem offenen Feld ohne Gegner; Gegner versperren den Weg
export const reachable = (r, i) => !r.cells[i].open && around(i).some(j => r.cells[j].open && r.cells[j].t !== 'foe');

function hurt(r, n, ev, i) { n = Math.max(1, n - P(r, 'haut')); r.hp -= n; ev.push({ e: 'hurt', n, i }); }
function gain(m, r, res, n, ev, i) { n = Math.max(1, Math.round(n * (1 + .4 * P(r, 'finder') + .1 * m.up.radio))); r.bag[res] += n; ev.push({ e: 'loot', res, n, i }); }
function killed(m, r, i, ev) {
  const c = r.cells[i], f = FOES[c.kind]; m.kills++; r.xp += f.xp; ev.push({ e: 'die', i });
  if (P(r, 'biss')) r.hp = Math.min(r.max, r.hp + P(r, 'biss'));
  if (c.kind === 'koloss') { gain(m, r, 'teile', 3 + r.depth / 3, ev, i); }
  else if (Math.random() < .25) gain(m, r, 'schrott', 1 + r.depth / 4, ev, i);
  r.cells[i] = { open: true, t: c.exit ? 'treppe' : 'leer' };
}
// Nach jeder Aktion: Lärm, Spucker, Verstärkung, Stufenaufstieg, Tod
function after(m, r, ev, loud, rnd) {
  r.turns++;
  r.noise += loud * (1 - .22 * P(r, 'leise'));
  if (r.turns % 3 === 0) r.cells.forEach((c, i) => { if (c.open && c.t === 'foe' && FOES[c.kind].spit) hurt(r, c.atk, ev, i); });
  if (r.noise >= 10) {
    r.noise -= 10;
    const spots = [...r.cells.keys()].filter(i => r.cells[i].open && r.cells[i].t === 'leer' && i !== r.at);
    if (spots.length) { const i = spots[(rnd() * spots.length) | 0]; r.cells[i] = { open: true, ...foe(pickFoe(r.depth, rnd), r.depth, r.place) }; ev.push({ e: 'horde', i }); }
  }
  const need = 3 + r.level * 2;
  if (r.xp >= need && !r.offer) { r.xp -= need; r.level++; const pool = Object.keys(PERKS).filter(k => P(r, k) < PERKS[k].max), o = []; while (o.length < 3 && pool.length) o.push(pool.splice((rnd() * pool.length) | 0, 1)[0]); r.offer = o; ev.push({ e: 'level' }); }
  if (r.hp <= 0) ev.push({ e: 'dead' });
  return ev;
}
export function reveal(m, i, rnd = Math.random) {
  const r = m.run; if (!reachable(r, i) || r.offer || r.hp <= 0) return [];
  const c = r.cells[i], ev = [{ e: 'open', i }]; c.open = true; r.at = i;
  if (c.t === 'beute') { gain(m, r, c.res, 1 + r.depth * .45, ev, i); c.t = 'leer'; }
  else if (c.t === 'verband') { r.verband++; ev.push({ e: 'item', res: 'verband', i }); c.t = 'leer'; }
  else if (c.t === 'brand') { r.brand++; ev.push({ e: 'item', res: 'brand', i }); c.t = 'leer'; }
  else if (c.t === 'gift') { hurt(r, 1 + Math.floor(r.depth / 4), ev, i); c.t = 'leer'; }
  else if (c.t === 'foe') { ev.push({ e: 'foe', i }); if (FOES[c.kind].first && !WEAPONS[r.weapon].first) hurt(r, c.atk, ev, i); }
  return after(m, r, ev, 1, rnd);
}
export function attack(m, i, rnd = Math.random) {
  const r = m.run, c = r.cells[i]; if (!c?.open || c.t !== 'foe' || r.offer || r.hp <= 0) return [];
  const w = WEAPONS[r.weapon], ev = [], crit = P(r, 'krit') && rnd() < .25 * P(r, 'krit'), d = damage(m, r) * (crit ? 2 : 1);
  const strike = (j, n) => { const t = r.cells[j]; t.hp -= n; ev.push({ e: 'hit', i: j, n, crit }); };
  const targets = w.cleave ? around(i).filter(j => r.cells[j].open && r.cells[j].t === 'foe') : [];
  strike(i, d); for (const j of targets) strike(j, Math.ceil(d / 2));
  if (c.hp > 0 && !w.ranged) hurt(r, c.atk + (w.cleave ? 1 : 0), ev, i);
  for (const j of [i, ...targets]) if (r.cells[j].t === 'foe' && r.cells[j].hp <= 0) killed(m, r, j, ev);
  return after(m, r, ev, w.ranged ? 3 : 1, rnd);
}
export function openChest(m, i, rnd = Math.random) {
  const r = m.run, c = r.cells[i]; if (!c?.open || c.t !== 'truhe' || r.offer) return [];
  const ev = [{ e: 'chest', i }]; c.t = 'leer';
  for (const res of Object.keys(PLACES[r.place].loot)) gain(m, r, res, 1 + r.depth * .5, ev, i);
  if (rnd() < .4) { r.verband++; ev.push({ e: 'item', res: 'verband', i }); }
  return after(m, r, ev, 4, rnd); // Aufbrechen macht Krach
}
export function useItem(m, kind, rnd = Math.random) {
  const r = m.run, ev = []; if (r.offer || !r[kind] || r.hp <= 0) return ev;
  if (kind === 'verband') { if (r.hp >= r.max) return ev; r.verband--; const n = Math.min(r.max - r.hp, 7 + Math.floor(r.max / 6)); r.hp += n; ev.push({ e: 'heal', n }); return after(m, r, ev, 0, rnd); }
  const foes = [...r.cells.keys()].filter(i => r.cells[i].open && r.cells[i].t === 'foe'); if (!foes.length) return ev;
  r.brand--; for (const i of foes) { const n = 4 + Math.floor(r.depth / 2); r.cells[i].hp -= n; ev.push({ e: 'hit', i, n }); if (r.cells[i].hp <= 0) killed(m, r, i, ev); }
  return after(m, r, ev, 3, rnd);
}
export function choose(m, k) { const r = m.run; if (!r.offer?.includes(k)) return false; r.offer = null; r.perks[k] = P(r, k) + 1; if (k === 'zaeh') { r.max += 4; r.hp = Math.min(r.max, r.hp + 4); } if (k === 'brand') r.brand += 2; if (k === 'verband') r.verband += 2; return true; }
export function descend(m, rnd = Math.random) { const r = m.run; r.depth++; r.hp = Math.min(r.max, r.hp + 2); floor(m, rnd); }
// Sind Gegner aufgedeckt, ist der Heimweg eine Flucht: jeder schlägt noch einmal zu
export const fleeCost = r => r.cells.filter(c => c.open && c.t === 'foe').reduce((a, c) => a + Math.max(1, c.atk - P(r, 'haut')), 0);
// Heimkehren sichert alles, wer stirbt rettet nur ein Viertel
export function finish(m, died) {
  const r = m.run, got = {}; for (const [k, v] of Object.entries(r.bag)) { got[k] = died ? Math.floor(v / 4) : v; m.res[k] += got[k]; }
  const reached = died ? r.depth - 1 : r.depth, record = reached > (m.best[r.place] || 0); if (record) m.best[r.place] = reached;
  m.run = null; return { got, depth: r.depth, record, died, level: r.level };
}
// Immer ein klares nächstes Ziel
export function goal(m) {
  if (!m.runs) return 'Geh in den Supermarkt und bring Essen heim.';
  for (const [k, p] of Object.entries(PLACES)) if (p.radio > m.up.radio) return `Funkmast auf Stufe ${p.radio}: ${p.name} wird erreichbar.`;
  const deepest = Math.max(0, ...Object.values(m.best)); return `Erreiche Stockwerk ${Math.floor(deepest / 5) * 5 + 5} und besiege den Koloss.`;
}
