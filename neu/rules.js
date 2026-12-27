// Spielregeln ohne Grafik. Zeit vergeht nur beim Schlafen. Was du brauchst, muss dort sein, wo du bist.
export const KEY = 'basis1';
export const MAT = { wasser: '💧 Wasser', essen: '🥫 Essen', holz: '🪵 Holz', metall: '🔩 Metall', stoff: '🧵 Stoff', teile: '⚙️ Teile', dreck: '🟤 Trübes Wasser', saat: '🌱 Saat' };
export const GEAR = { maske: { name: 'Atemschutz', zone: 'gift', icon: '' }, mantel: { name: 'Wärmemantel', zone: 'kalt', icon: '' }, blei: { name: 'Bleiweste', zone: 'strahlung', icon: '' } };
// Jedes Gebiet: eigene Funde, eigene Gefahr
export const ZONES = { stadt: { name: 'Altstadt', haz: null }, felder: { name: 'Ackerland', haz: null }, wald: { name: 'Sporenwald', haz: 'gift' }, see: { name: 'Seenland', haz: 'kalt' }, industrie: { name: 'Industriegebiet', haz: 'strahlung' } };
export const CITY = 62;
export const TOOLS = ['Bloße Hände', 'Brecheisen', 'Trennschleifer', 'Schneidbrenner', 'Hydraulikspreizer'];
export const toolName = n => TOOLS[n - 1] || `Spreizer ${n - 4}`;
export const WALLS = ['Keine Mauer', 'Holzzaun', 'Palisade', 'Blechwall', 'Betonmauer', 'Stahlwall'];
export const wallName = n => WALLS[n] || `Stahlwall ${n - 4}`;
export const LOOT = {
  box: { name: 'Kiste', tool: 1, time: .5, give: { holz: 3, stoff: 1, essen: 1 } }, trash: { name: 'Müll', tool: 1, time: .4, give: { stoff: 2, metall: 1 } },
  tree: { name: 'Toter Baum', tool: 1, time: .9, give: { holz: 5 } }, bush: { name: 'Strauch', tool: 1, time: .5, give: { saat: 2, essen: 1 } },
  dumpster: { name: 'Container', tool: 1, time: .9, give: { metall: 4, stoff: 2 } }, car: { name: 'Autowrack', tool: 1, time: 1.2, give: { metall: 5, stoff: 2 } },
  hydrant: { name: 'Hydrant', tool: 1, time: .7, give: { dreck: 4 } },
  haus: { name: 'Verlassenes Haus', tool: 1, time: 1.8, give: { essen: 2, stoff: 3, holz: 4, saat: 1, wasser: 1 } },
  laden: { name: 'Verrammelter Laden', tool: 2, time: 2.2, give: { essen: 5, wasser: 3, stoff: 4, metall: 3, teile: 1 } },
  werkhalle: { name: 'Werkhalle', tool: 3, time: 2.5, give: { metall: 10, teile: 4 } },
  kiefer: { name: 'Kiefer', tool: 1, time: 1, give: { holz: 8 } }, stapel: { name: 'Holzstapel', tool: 1, time: .7, give: { holz: 12 } },
  pilze: { name: 'Pilze', tool: 1, time: .4, give: { essen: 2, saat: 1 } }, huette: { name: 'Forsthütte', tool: 2, time: 2, give: { holz: 8, stoff: 4, essen: 3, teile: 1 } },
  fisch: { name: 'Angelstelle', tool: 1, time: 2.2, give: { essen: 4 } }, ufer: { name: 'Seeufer', tool: 1, time: .6, give: { dreck: 6 } },
  boot: { name: 'Bootswrack', tool: 2, time: 1.4, give: { stoff: 5, metall: 4, teile: 1 } },
  fass: { name: 'Fass', tool: 1, time: .6, give: { metall: 3, dreck: 2 } }, fracht: { name: 'Frachtcontainer', tool: 3, time: 2, give: { metall: 9, teile: 5, stoff: 3 } }, solar: { name: 'Solarfeld', tool: 3, time: 1.8, give: { teile: 4, metall: 4 } },
  acker: { name: 'Wildes Feld', tool: 1, time: .8, give: { essen: 3, saat: 2 } }, brunnen: { name: 'Alter Brunnen', tool: 1, time: 1, give: { wasser: 3 } }, scheune: { name: 'Scheune', tool: 1, time: 1.8, give: { essen: 5, holz: 5, saat: 2, stoff: 2 } },
  tresor: { name: 'Tresorgebäude', tool: 4, time: 3, give: { teile: 9, essen: 5, metall: 10 } },
};
// Bauwerke in deiner Basis
export const BUILD = {
  zelt: { name: '⛺ Schlafzelt', cost: { holz: 6, stoff: 3 }, info: 'Hier schläfst du und speicherst den Tag.' },
  filter: { name: '🚰 Wasserfilter', cost: { holz: 5, metall: 3 }, info: 'Macht trübes Wasser trinkbar.' },
  werkbank: { name: '🛠️ Werkbank', cost: { holz: 8, metall: 5 }, info: 'Werkzeug, Schutzkleidung, Rucksack.' },
  beet: { name: '🌱 Beet', cost: { holz: 4 }, info: 'Essen anbauen.' },
  regen: { name: '🛢️ Regentonne', cost: { holz: 6, metall: 4 }, info: '+2 trübes Wasser je Nacht.' },
  laterne: { name: '🏮 Laterne', cost: { metall: 2 }, info: 'Licht.' }, bank: { name: '🪑 Bank', cost: { holz: 4 }, info: 'Ein Stück Alltag.' }, baum: { name: '🌳 Baum', cost: { saat: 1 }, info: 'Grün.' },
};
export const NEAR = 9, BUNKER_COST = { holz: 14, metall: 12, stoff: 4 };
export let S; export const events = [];
const say = t => events.push(t);
export function reset(seed = 1 + Math.floor(Math.random() * 1e6)) {
  S = { v: 1, seed, day: 1, hunger: 85, durst: 85, schutz: 100, hp: 100, tool: 1, sack: 0, gear: {}, wear: null, bag: { holz: 6, wasser: 2, essen: 3 }, map: 2, base: null, bunkers: [], looted: {}, done: {}, x: 0, z: 2 };
  settle();
}
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ohne Speichern weiter */ } };
export function load() { cache = null; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; } if (S?.v !== 1) { reset(); return false; } migrate(); return true; }
// Die Hauptbasis legt das Spiel fest: in der Mitte der Karte. Eine früher anderswo gebaute zieht samt Mauer um
function settle() {
  const b = S.base;
  if (!b) S.base = { x: 0, z: 0, walls: {}, items: [], store: S.cstore || {} };
  else if (b.x || b.z) {
    b.walls = Object.fromEntries(Object.entries(b.walls || {}).map(([k, w]) => { const [i, j] = k.split(',').map(Number); return [(i - b.x / 2) + ',' + (j - b.z / 2), w]; }));
    for (const it of b.items) { it.x -= b.x; it.z -= b.z; }
    b.x = b.z = 0;
  }
  delete S.cstore; S.done.found ||= 1; cache = null;
}
// Alte quadratische Mauer in einzelne Stücke umwandeln, damit nichts verloren geht
function migrate() {
  migrateOld(); settle();
}
function migrateOld() {
  S.hp ??= 100;
  if (S.map !== 2) { S.map = 2; S.looted = {}; }
  for (const b of S.bunkers) b.furn = b.furn || furniture();
  const b = S.base; if (!b || b.walls) return; b.walls = {};
  if (b.wall) for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (Math.max(Math.abs(i), Math.abs(j)) === 5) b.walls[(b.x / 2 + i) + ',' + (b.z / 2 + j)] = { l: b.wall, g: !i || !j };
  b.items = b.items.filter(i => i.x !== b.x || i.z !== b.z); delete b.wall;
}
const count = k => { S.done[k] = (S.done[k] || 0) + 1; };

// ---------- Orte und Vorräte ----------
// Die Mauer liegt auf Feldern von 2 × 2. Geschützt ist, was sie rundum einschließt.
export const cell = (x, z) => Math.round(x / 2) + ',' + Math.round(z / 2);
let cache = null;
export const changedBase = () => { cache = null; };
export function region() {
  if (cache?.base === S.base) return cache;
  const b = S.base, inside = new Set(), border = new Set(); let closed = !!b;
  if (b) {
    const cx = b.x / 2, cz = b.z / 2, todo = [[cx, cz]]; inside.add(cx + ',' + cz);
    while (todo.length && closed) { const [i, j] = todo.pop(); for (const [a, c] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const k = a + ',' + c; if (b.walls[k]) border.add(k); else if (!inside.has(k)) { if (Math.abs(a - cx) > 14 || Math.abs(c - cz) > 14) { closed = false; break; } inside.add(k); todo.push([a, c]); } } }
  }
  const level = closed && border.size ? Math.min(...[...border].map(k => b.walls[k].l)) : 0;
  return cache = { base: b, closed, level, inside: closed ? inside : new Set() };
}
export const wallLevel = () => region().level;
export const inBase = (x, z) => !!S.base && (region().inside.has(cell(x, z)) || Math.hypot(x - S.base.x, z - S.base.z) <= NEAR);
export const bunkerAt = (x, z) => S.bunkers.find(b => Math.hypot(b.x - x, b.z - z) < 4.5);
export const storeAt = (x, z) => inBase(x, z) ? S.base.store : bunkerAt(x, z)?.store || null;
export const have = (k, x, z) => (S.bag[k] || 0) + (storeAt(x, z)?.[k] || 0);
export const can = (c, x, z) => Object.entries(c).every(([k, v]) => have(k, x, z) >= v);
export function pay(c, x, z) { const st = storeAt(x, z); for (let [k, v] of Object.entries(c)) { const a = Math.min(v, S.bag[k] || 0); if (a) S.bag[k] -= a; if (v > a && st) st[k] -= v - a; } }
export const bagCap = () => 30 + S.sack * 15;
export const bagSize = () => Object.values(S.bag).reduce((a, b) => a + b, 0);
export const room = () => Math.max(0, bagCap() - bagSize());
export const bunkerCap = b => 20 + b.lvl * 20;
const size = o => Object.values(o).reduce((a, b) => a + b, 0);
// n > 0: aus dem Lager einpacken, n < 0: abladen
export function move(store, k, n, cap = Infinity) {
  if (n > 0) n = Math.min(n, store[k] || 0, room()); else n = -Math.min(-n, S.bag[k] || 0, cap - size(store));
  if (!n) return 0; store[k] = (store[k] || 0) - n; S.bag[k] = (S.bag[k] || 0) + n; return n;
}
export function unload(store, cap = Infinity, keep = []) { let n = 0; for (const k in S.bag) if (!keep.includes(k)) n -= move(store, k, -S.bag[k], cap); if (n) { say(`📦 ${n} Teile abgeladen.`); count('unload'); } return n; }
export function consume(k, x, z) {
  const what = k === 'wasser' ? 'durst' : 'hunger';
  if (have(k, x, z) < 1) return say(k === 'wasser' ? 'Kein Wasser dabei.' : 'Kein Essen dabei.'), false;
  pay({ [k]: 1 }, x, z); if (k === 'essen') S.hp = Math.min(100, S.hp + 12); S[what] = Math.min(100, S[what] + (k === 'wasser' ? 40 : 35)); return true;
}
export const EVENING = 65;
export const evening = () => (S.time || 0) >= EVENING;
export const spend = n => { const before = evening(); S.time = Math.min(100, (S.time || 0) + n * .75); if (!before && evening()) say('Es wird Abend. Der Nebel zieht auf.'); S.durst = Math.max(0, S.durst - n); S.hunger = Math.max(0, S.hunger - n * .7); };
export const weak = () => S.durst <= 0 || S.hunger <= 0;

// ---------- Umwelt: wird mit den Tagen feindlicher ----------
export const threat = (day = S.day) => 1 + Math.floor((day - 1) / 4);
export const danger = (zone, dist) => ZONES[zone].haz ? 1 + Math.max(0, Math.floor((dist - CITY) / 45)) + Math.floor((threat() - 1) / 3) : Math.floor((threat() - 1) / 4);
export const protect = zone => !S.gear[S.wear] ? 0 : !ZONES[zone].haz || GEAR[S.wear].zone === ZONES[zone].haz ? S.gear[S.wear] : 0;
export const sheltered = (x, z) => !!bunkerAt(x, z) || region().inside.has(cell(x, z));
export function exposure(zone, x, z, dt) {
  const dist = Math.hypot(x, z), fog = evening(), need = danger(zone, dist) + (fog ? Math.max(1, Math.floor((threat() + 1) / 2)) : 0);
  if (sheltered(x, z) || !need) { S.schutz = Math.min(100, S.schutz + dt * 8); return 0; }
  const gap = need - protect(zone), rate = gap <= 0 ? .4 : gap === 1 ? 2.5 : 8;
  S.schutz = Math.max(0, S.schutz - rate * dt); return rate;
}
export function faint() {
  for (const k in S.bag) S.bag[k] = Math.floor(S.bag[k] / 3);
  const spots = [...S.bunkers, ...(S.base ? [S.base] : [])].sort((a, b) => Math.hypot(a.x - S.x, a.z - S.z) - Math.hypot(b.x - S.x, b.z - S.z));
  const to = spots[0] || { x: 0, z: 0 }; S.x = to.x; S.z = to.z + 3; S.schutz = 100; S.hp = 100; say('💫 Bewusstlos. Du hast einen Großteil deiner Sachen verloren.');
}

export function loot(id, type, x, z, rand = Math.random, share = 1) {
  const L = LOOT[type], dist = Math.hypot(x, z);
  if (S.looted[id]) return false;
  if (S.tool < L.tool) return say(`🔒 Dafür brauchst du: ${toolName(L.tool)}`), false;
  if (!room()) return say('🎒 Rucksack voll. Lade in der Basis oder einem Bunker ab.'), false;
  const got = [], bonus = 1 + dist / 160 + (S.tool - L.tool) * .15;
  for (const [k, v] of Object.entries(L.give)) { const n = Math.min(Math.floor(v * share * bonus * (.6 + rand() * .8) + rand()), room()); if (n > 0) { S.bag[k] = (S.bag[k] || 0) + n; got.push(`+${n} ${MAT[k]}`); } }
  if (rand() < (.03 + dist / 3000) * share && room() >= 3) { S.bag.teile = (S.bag.teile || 0) + 3; got.push('🎁 Versteck! +3 ⚙️'); }
  S.looted[id] = S.day; spend(1.5 * share); count('loot'); say(got.join('  ') || 'Leer.'); return true;
}

// ---------- Basis, Mauer, Bunker ----------
export function found(x, z) { if (S.base) return false; S.base = { x: Math.round(x / 2) * 2, z: Math.round(z / 2) * 2, walls: {}, items: [], store: {} }; changedBase(); count('found'); say('🚩 Hier entsteht dein Zuhause.'); return true; }
export function segmentCost(l) { const c = { holz: Math.ceil(2 * 1.4 ** (l - 1)) }; if (l >= 3) c.metall = Math.ceil(1.4 ** (l - 2)); if (l >= 5) c.teile = Math.ceil(.6 * 1.35 ** (l - 5)); return c; }
export const GATE_COST = { holz: 3, metall: 1 };
// Ein Mauerstück setzen (i, j sind Feldnummern). Bezahlt aus Rucksack und, wenn du zu Hause bist, aus der Kiste.
export function placeWall(i, j, gate, x, z) {
  const b = S.base, k = i + ',' + j, old = b.walls[k];
  if (Math.abs(i - b.x / 2) > 13 || Math.abs(j - b.z / 2) > 13) return say('Zu weit von deiner Fahne.'), false;
  if (cell(b.x, b.z) === k || b.items.some(it => cell(it.x, it.z) === k)) return false;
  if (old && (!gate || old.g)) return false;
  const c = old ? GATE_COST : { ...segmentCost(1) }; if (!old && gate) for (const m in GATE_COST) c[m] = (c[m] || 0) + GATE_COST[m];
  if (!can(c, x, z)) return say('Dafür fehlt dir Material.'), null;
  pay(c, x, z); b.walls[k] = { l: old?.l || 1, g: gate }; changedBase(); return true;
}
export function removeWall(k) { if (!S.base.walls[k]) return false; delete S.base.walls[k]; S.bag.holz = (S.bag.holz || 0) + Math.min(1, room()); changedBase(); return true; }
export function upgradeSegment(k, x, z) { const w = S.base.walls[k], c = segmentCost(w.l + 1); if (!can(c, x, z)) return false; pay(c, x, z); w.l++; changedBase(); return true; }
// Die schwächsten Stücke zuerst, so weit das Material reicht
export function upgradeWeakest(x, z) {
  const w = Object.keys(S.base.walls); if (!w.length) return 0;
  const low = Math.min(...w.map(k => S.base.walls[k].l)); let n = 0;
  for (const k of w) if (S.base.walls[k].l === low && upgradeSegment(k, x, z)) n++;
  if (n) { spend(4); say(`🧱 ${n} Stücke auf ${wallName(low + 1)} verstärkt.`); } else say('Dafür fehlt dir Material.');
  return n;
}
export function build(k, px, pz, x, z) {
  const c = BUILD[k].cost;
  if (!inBase(px, pz)) return say('Nur in deiner Mauer oder nah an der Fahne.'), false;
  if (S.base.walls[cell(px, pz)] || (px === S.base.x && pz === S.base.z)) return say('Da steht schon etwas.'), false;
  if (S.base.items.some(i => Math.abs(i.x - px) < 2 && Math.abs(i.z - pz) < 2)) return say('Da steht schon etwas.'), false;
  if (!can(c, x, z)) return say('Dafür fehlt dir Material.'), false;
  pay(c, x, z); S.base.items.push({ k, x: px, z: pz }); spend(2); return true;
}
export const has = k => !!S.base && S.base.items.some(i => i.k === k);
export function filter(x, z) { if (have('dreck', x, z) < 2) return say('Du brauchst 2 trübes Wasser (Hydranten).'); pay({ dreck: 2 }, x, z); const st = storeAt(x, z); st.wasser = (st.wasser || 0) + 2; count('filter'); say('+2 💧 in die Vorratskiste'); }
export const ripe = i => i.g >= 2;
export function plant(i, x, z) { if (!can({ saat: 1 }, x, z) || have('dreck', x, z) + have('wasser', x, z) < 1) return say('Du brauchst 1 Saat und 1 Wasser.'); pay({ saat: 1 }, x, z); pay(have('dreck', x, z) ? { dreck: 1 } : { wasser: 1 }, x, z); i.g = 0; }
export function harvest(i) { if (!ripe(i)) return; const st = S.base.store; st.essen = (st.essen || 0) + 3; st.saat = (st.saat || 0) + 1 + (Math.random() < .5 ? 1 : 0); delete i.g; count('harvest'); say('+3 🥫 in die Vorratskiste'); }
export function toolCost() { const f = 1.9 ** (S.tool - 1), c = { metall: Math.round(12 * f), holz: Math.round(5 * f) }; if (S.tool > 1) c.teile = Math.round(3 * f); return c; }
export const sackCost = () => ({ stoff: 8 * (S.sack + 1), metall: 3 * (S.sack + 1) });
export function gearCost(k) { const f = 1.7 ** (S.gear[k] || 0), c = { stoff: Math.round(8 * f), metall: Math.round(5 * f) }; if (S.gear[k]) c.teile = Math.round(2 * f); return c; }
export function craft(k, x, z) {
  const c = k === 'tool' ? toolCost() : k === 'sack' ? sackCost() : gearCost(k); if (!can(c, x, z)) return false; pay(c, x, z);
  if (k === 'tool') { S.tool++; say(`🛠️ ${toolName(S.tool)}!`); } else if (k === 'sack') { S.sack++; say('🎒 Größerer Rucksack!'); } else { S.gear[k] = (S.gear[k] || 0) + 1; S.wear = k; say(`🧰 ${GEAR[k].name} Stufe ${S.gear[k]}`); }
  return true;
}
export function buildBunker(x, z) {
  if (inBase(x, z)) return say('Bunker baust du außerhalb deiner Basis.'), false;
  if (S.bunkers.some(b => Math.hypot(b.x - x, b.z - z) < 14)) return say('Zu nah am nächsten Bunker.'), false;
  if (!can(BUNKER_COST, x, z)) return say('Für einen Bunker trägst du zu wenig Material.'), false;
  pay(BUNKER_COST, x, z); S.bunkers.push({ x: Math.round(x), z: Math.round(z), lvl: 1, store: {}, furn: furniture() }); count('bunker'); spend(10); say('🛡️ Bunker gebaut. Er ist leer – fülle ihn.'); return true;
}
// Einrichtung im Bunker: du stellst sie selbst
export const FURN = { bett: { name: 'Feldbett', cost: null }, regal: { name: 'Regal', cost: null }, spind: { name: 'Spind', cost: null }, kiste: { name: 'Kisten', cost: { holz: 4 } }, tisch: { name: 'Tisch', cost: { holz: 5 } }, stuhl: { name: 'Stuhl', cost: { holz: 2 } }, teppich: { name: 'Teppich', cost: { stoff: 3 } }, lampe: { name: 'Stehlampe', cost: { metall: 2 } }, pflanze: { name: 'Kaktus', cost: { saat: 1 } }, sessel: { name: 'Sessel', cost: { holz: 3, stoff: 3 } } };
export const furniture = () => [{ k: 'bett', x: -2.5, z: -2, r: 0 }, { k: 'regal', x: .5, z: -3, r: 0 }, { k: 'spind', x: 3, z: -3, r: 0 }];
export function addFurniture(b, k) { const c = FURN[k].cost; if (!c || !can(c, b.x, b.z)) return false; pay(c, b.x, b.z); b.furn.push({ k, x: 0, z: 1, r: 0 }); return true; }
export const bunkerCost = b => ({ metall: 10 * b.lvl, holz: 8 * b.lvl });
export function upgradeBunker(b) { const c = bunkerCost(b); if (!can(c, b.x, b.z)) return false; pay(c, b.x, b.z); b.lvl++; say(`🛡️ Bunker Stufe ${b.lvl}: mehr Platz`); return true; }

// ---------- Nacht ----------
export function sleep(x, z, home) {
  if (home && S.base) { x = S.base.x; z = S.base.z; }
  const b = bunkerAt(x, z); if (!home && !b && !inBase(x, z)) return false;
  // Abendessen: erst aus dem Vorrat hier, sonst aus dem Rucksack
  const st = storeAt(x, z) || (S.cstore ||= {}), meal = k => { if (st[k] > 0) st[k]--; else if (S.bag[k] > 0) S.bag[k]--; else return false; return true; };
  const w = meal('wasser'), e = meal('essen');
  S.durst = w ? Math.min(100, S.durst + 20) : Math.max(8, S.durst - 30); S.hunger = e ? Math.min(100, S.hunger + 15) : Math.max(8, S.hunger - 25);
  if (!w || !e) say('Du gehst hungrig schlafen.');
  const force = threat(); S.day++; S.time = 0; S.schutz = 100; S.hp = Math.min(100, S.hp + 60);
  cellarDay();
  if (S.base) {
    const base = S.base;
    for (const i of base.items) { if (i.k === 'regen') base.store.dreck = (base.store.dreck || 0) + 2; if (i.k === 'beet' && i.g !== undefined) i.g++; }
    if (S.day % 3 === 0) {
      if (wallLevel() >= force) say('🌪️ Sturm in der Nacht. Deine Mauer hat gehalten!');
      else if (S.day > 4) { for (const k in base.store) base.store[k] = Math.floor(base.store[k] * .75); const beds = base.items.filter(i => i.g !== undefined); for (const i of beds) delete i.g; say(`🌪️ Der Sturm (Stärke ${force}) hat deine Mauer durchbrochen: Vorräte und Ernte beschädigt!`); }
    }
  }
  for (const id in S.looted) if (S.day - S.looted[id] >= 2) delete S.looted[id];
  if (threat() > force) say(`⚠️ Die Umwelt wird feindlicher: Stärke ${threat()}.`);
  say(`☀️ Tag ${S.day}`); return true;
}
const GOALS = [
  ['Such dir einen Platz und gründe deine Basis', s => s.base ? 1 : 0, 1], ['Plündere 6 Dinge', s => s.done.loot || 0, 6], ['Schließe eine Mauer rund um deine Fahne', () => wallLevel(), 1], ['Stelle ein Schlafzelt auf', () => +has('zelt'), 1],
  ['Lade Beute in deine Vorratskiste', s => s.done.unload || 0, 1], ['Baue Wasserfilter und filtere', s => s.done.filter || 0, 1], ['Baue Werkbank und Brecheisen', s => s.tool, 2], ['Ganze Mauer auf Stufe 2', () => wallLevel(), 2],
  ['Ernte dein erstes Essen', s => s.done.harvest || 0, 1], ['Baue einen Bunker draußen', s => s.bunkers.length, 1], ['Lege 3 Wasser und 3 Essen in den Bunker', s => Math.min(s.bunkers[0]?.store.wasser || 0, 3) + Math.min(s.bunkers[0]?.store.essen || 0, 3), 6],
  ['Baue Schutzkleidung', s => Object.keys(s.gear).length, 1], ['Ganze Mauer auf Stufe 4', () => wallLevel(), 4], ['Ein Netz aus 3 Bunkern', s => s.bunkers.length, 3], ['Alle drei Schutzanzüge', s => Object.keys(s.gear).length, 3],
];
export function goal() {
  S.done.goal = S.done.goal || 0; const g = GOALS[S.done.goal];
  const [text, got, need] = g ? [g[0], g[1](S), g[2]] : ['Halte deine Mauer über der Umwelt', wallLevel(), threat() + 1 + (S.done.goal - GOALS.length)];
  if (got >= need) { S.done.goal++; S.bag.teile = (S.bag.teile || 0) + Math.min(2, room()); say('🏅 Ziel geschafft!'); return goal(); }
  return { text, have: got, need };
}

// ---------- Keller unter der Basis: Stockwerke mit je zwei Räumen, frei einrichtbar ----------
export const CELLAR = {
  beet: { name: 'Lampenbeet', cost: { holz: 8, saat: 2 }, info: '+2 Essen pro Tag', give: { essen: 2 } },
  tank: { name: 'Wassertank', cost: { metall: 8, stoff: 2 }, info: '+2 Wasser pro Tag', give: { wasser: 2 } },
  werk: { name: 'Werkbank', cost: { holz: 10, metall: 6 }, info: '+1 Teil pro Tag', give: { teile: 1 } },
  herd: { name: 'Herd', cost: { metall: 10 }, info: 'Gemütlichkeit 3', comfort: 3 },
  bett: { name: 'Bett', cost: { holz: 8, stoff: 4 }, info: 'Schlafen, Gemütlichkeit 3', comfort: 3 },
  sofa: { name: 'Sofa', cost: { holz: 6, stoff: 8 }, info: 'Gemütlichkeit 3', comfort: 3 },
  sessel: { name: 'Sessel', cost: { holz: 4, stoff: 4 }, info: 'Gemütlichkeit 2', comfort: 2 },
  tisch: { name: 'Esstisch', cost: { holz: 10 }, info: 'Gemütlichkeit 2', comfort: 2 },
  buecher: { name: 'Bücherregal', cost: { holz: 12 }, info: 'Gemütlichkeit 2', comfort: 2 },
  regal: { name: 'Vorratsregal', cost: { holz: 8 }, info: 'Gemütlichkeit 1', comfort: 1 },
  schrank: { name: 'Schrank', cost: { holz: 8 }, info: 'Gemütlichkeit 1', comfort: 1 },
  lampe: { name: 'Stehlampe', cost: { metall: 3 }, info: 'Gemütlichkeit 1', comfort: 1 },
  pflanze: { name: 'Zimmerpflanze', cost: { saat: 2 }, info: 'Gemütlichkeit 1', comfort: 1 },
};
// Der Keller ist von Anfang an da; sein Eingang liegt dort, wo du später die Basis gründest
const starter = () => [[{ items: { 0: 'regal', 1: 'regal', 3: 'lampe', 4: 'bett', 6: 'pflanze' } }, { items: { 0: 'schrank', 1: 'beet', 2: 'tank', 5: 'tisch' } }], [{ items: {} }, { items: {} }]];
export const floors = () => { if (!S.floors) S.floors = S.base?.floors?.length ? S.base.floors : starter(); return S.floors; };
export const digCost = () => { const n = Math.max(1, floors().length - 1); return { holz: 12 * n, metall: 6 * n }; };
export const digTool = () => Math.min(TOOLS.length, 1 + Math.max(0, Math.floor((floors().length - 2) / 2)));
export function dig(x, z) {
  if (S.tool < digTool()) return say('Der Fels hier unten braucht ein besseres Werkzeug.'), false;
  const c = digCost(); if (!can(c, x, z)) return say('Dafür fehlt dir Material.'), false;
  pay(c, x, z); floors().push([{ items: {} }, { items: {} }]); say('Neues Stockwerk ausgehoben.'); return true;
}
export function placeCellar(f, r, slot, k, x, z) {
  const room = floors()[f]?.[r]; if (!room || room.items[slot]) return false;
  if (!can(CELLAR[k].cost, x, z)) return say('Dafür fehlt dir Material.'), false;
  pay(CELLAR[k].cost, x, z); room.items[slot] = k; return true;
}
export function removeCellar(f, r, slot) {
  const room = floors()[f]?.[r], k = room?.items[slot]; if (!k) return false;
  for (const [m, v] of Object.entries(CELLAR[k].cost)) S.bag[m] = (S.bag[m] || 0) + Math.floor(v / 2);
  delete room.items[slot]; return true;
}
const placed = () => floors().flatMap(f => f.flatMap(r => Object.values(r.items)));
export const comfort = () => placed().reduce((n, k) => n + (CELLAR[k].comfort || 0), 0);
export const output = () => placed().reduce((o, k) => { for (const [m, v] of Object.entries(CELLAR[k].give || {})) o[m] = (o[m] || 0) + v; return o; }, {});
function cellarDay() {
  const st = S.base ? S.base.store : (S.cstore ||= {}), got = Object.entries(output());
  for (const [m, v] of got) st[m] = (st[m] || 0) + v;
  if (got.length) say('Dein Keller hat geliefert. Es liegt in der Vorratskiste.');
  const c = Math.min(30, comfort()); S.durst = Math.min(100, S.durst + c / 2); S.hunger = Math.min(100, S.hunger + c / 2);
}

// Ein Biss. Wahr, wenn du dabei zusammenbrichst
export function hurt(n) { S.hp -= n; if (S.hp > 0) return false; faint(); return true; }

// ---------- Möbel benutzen: jedes einmal pro Tag (id merkt sich, welches) ----------
export const USES = {
  beet: { label: 'Gießen', info: '1 Wasser, dafür +2 Essen', cost: { wasser: 1 }, get: { essen: 2 }, done: '🌱 Gegossen: +2 Essen' },
  herd: { label: 'Warm kochen', info: '2 Essen, macht ganz satt und heilt', cost: { essen: 2 }, hunger: 100, hp: 30, done: '🍲 Eine warme Mahlzeit.' },
  tisch: { label: 'In Ruhe essen', info: '1 Essen und 1 Wasser', cost: { essen: 1, wasser: 1 }, hunger: 55, durst: 55, hp: 10, done: 'Das tat gut.' },
  sofa: { label: 'Ausruhen', info: 'heilt 25 Leben', hp: 25, done: 'Ausgeruht.' },
  sessel: { label: 'Kurz sitzen', info: 'heilt 15 Leben', hp: 15, done: 'Kurz durchgeatmet.' },
  buecher: { label: 'Lesen und tüfteln', info: 'du findest eine Idee: +1 Teil', get: { teile: 1 }, done: '💡 Neue Idee: +1 Teil' },
  pflanze: { label: 'Pflegen', info: '1 Wasser, gibt Saat', cost: { wasser: 1 }, get: { saat: 1 }, done: '🌱 +1 Saat' },
  lampe: { label: 'Bei Licht flicken', info: '2 Stoff, dein Schutz ist wieder voll', cost: { stoff: 2 }, schutz: 100, done: 'Schutz geflickt.' },
  teppich: { label: 'Kurz hinlegen', info: 'heilt 10 Leben', hp: 10, done: 'Kurz die Augen zu.' },
};
USES.stuhl = USES.sessel;
export const usedToday = id => S.used?.[id] === S.day;
export function use(kind, id, x, z) {
  const u = USES[kind]; if (!u || usedToday(id)) return false;
  if (u.cost && !can(u.cost, x, z)) return say('Dafür fehlt dir etwas.'), false;
  if (u.cost) pay(u.cost, x, z);
  for (const [k, v] of Object.entries(u.get || {})) S.bag[k] = (S.bag[k] || 0) + v;
  for (const k of ['hunger', 'durst', 'hp']) if (u[k]) S[k] = Math.min(100, S[k] + u[k]);
  if (u.schutz) S.schutz = u.schutz;
  (S.used ||= {})[id] = S.day; say(u.done); return true;
}

// ---------- Waffen: ohne sie kannst du nur weglaufen ----------
const WEAPONS = ['Keule', 'Speer', 'Beil', 'Machete'];
export const weaponName = l => l <= 0 ? 'keine' : WEAPONS[l - 1] || `Machete +${l - 4}`;
export function weaponCost() { const l = (S.weapon || 0) + 1, f = 1.6 ** Math.max(0, l - 4); return l === 1 ? { holz: 8 } : l === 2 ? { holz: 10, metall: 6 } : l === 3 ? { holz: 8, metall: 14, teile: 2 } : { metall: Math.round(20 * f), teile: Math.round(5 * f), stoff: Math.round(6 * f) }; }
export function craftWeapon(x, z) { const c = weaponCost(); if (!can(c, x, z)) return say('Dafür fehlt dir Material.'), false; pay(c, x, z); S.weapon = (S.weapon || 0) + 1; say(`⚔️ Neue Waffe: ${weaponName(S.weapon)}`); return true; }
