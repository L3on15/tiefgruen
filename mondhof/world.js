// Materialien, Werkbank, Möbel, Aufträge und Arena (reine Regeln)
import { AREAS, stages } from './areas.js';
import * as XT from './extras.js';
import * as M from './pets.js';
import * as T from './town.js';
import { CROPS } from './rules.js';

export const MATS = {
  holz: { name: 'Holz', tile: [4, 8], region: 0 }, kraut: { name: 'Kräuter', tile: [1, 10], region: 0 },
  stein: { name: 'Stein', tile: [18, 9], region: 1 }, kupfer: { name: 'Kupfer', tile: [4, 17], region: 1 },
  eis: { name: 'Ewiges Eis', tile: [1, 14], region: 2 }, silber: { name: 'Silber', tile: [5, 14], region: 2 },
  obsidian: { name: 'Obsidian', tile: [6, 14], region: 3 }, glut: { name: 'Glutstein', tile: [0, 14], region: 3 },
  fisch: { name: 'Fisch', fish: true, region: 0 },
  geisterholz: { name: 'Geisterholz', tile: [12, 12], region: 4 }, nebelerz: { name: 'Nebelerz', tile: [6, 16], region: 4 },
  sturmglas: { name: 'Sturmglas', tile: [1, 16], region: 5 }, titan: { name: 'Titan', tile: [5, 16], region: 5 },
  daemonit: { name: 'Dämonit', tile: [0, 16], region: 6 }, sternerz: { name: 'Sternerz', tile: [2, 16], region: 6 },
  // Funde aus den Entdeckungsgebieten: nur fürs Expeditionsbuch
  ...Object.fromEntries(Object.values(AREAS).map(a => [a.find.id, { name: a.find.name, tile: a.find.tile, region: -1 }])),
};
// Sammelstellen je Gebiet: was, woraus, wie oft
export const NODES = [
  [['holz', [0, 0], 2, 7], ['holz', [2, 0], 2, 4], ['kraut', [1, 10], 1, 9]],
  [['stein', [13, 8], 2, 8], ['kupfer', [4, 16], 1, 6], ['holz', [4, 0], 2, 4], ['kraut', [13, 11], 1, 4]],
  [['eis', [1, 14], 1, 7], ['silber', [4, 14], 1, 6], ['holz', [8, 0], 2, 5], ['stein', [16, 8], 2, 3]],
  [['obsidian', [6, 14], 1, 8], ['glut', [0, 14], 1, 6], ['holz', [4, 0], 2, 4], ['kupfer', [4, 16], 1, 3]],
  [['geisterholz', [4, 0], 2, 8], ['nebelerz', [6, 16], 1, 7], ['holz', [2, 0], 2, 4], ['kraut', [13, 11], 1, 4]],
  [['sturmglas', [1, 16], 1, 7], ['titan', [5, 16], 1, 7], ['holz', [10, 0], 2, 5], ['stein', [16, 8], 2, 4]],
  [['daemonit', [0, 16], 1, 7], ['sternerz', [2, 16], 1, 7], ['holz', [4, 0], 2, 5], ['glut', [0, 14], 1, 3]],
];

export function migrate(S) {
  while (S.cleared.length < 7) S.cleared.push(0);
  XT.setup(S);
  S.mats ||= {}; for (const k of Object.keys(MATS)) S.mats[k] ||= 0;
  S.tool ||= 1; S.gear ||= {}; S.furn ||= {}; S.room ||= { size: 0, items: [] }; S.orders ||= []; S.arena ||= 0;
  S.seals ||= {}; S.pity ||= {};
  S.stats.gathered ||= 0; S.stats.crafted ||= 0; S.stats.orders ||= 0;
  S.room.owned ||= {}; S.room.floor ||= 'dielen'; S.room.wall ||= 'holz';
  S.room.items = S.room.items.filter(it => FURN[it.k]); for (const it of S.room.items) if (FURN[it.k].wall) it.y = 0;
  clearDoor(S);
  return S;
}
export const have = (S, k) => k in MATS ? S.mats[k] : k in CROPS ? S.crops[k] : S.gold;
export const can = (S, cost) => Object.entries(cost).every(([k, v]) => have(S, k) >= v);
export function pay(S, cost) { if (!can(S, cost)) return false; for (const [k, v] of Object.entries(cost)) { if (k in MATS) S.mats[k] -= v; else if (k in CROPS) S.crops[k] -= v; else S.gold -= v; } return true; }

// ---------- Werkbank ----------
const TOOL = [{ holz: 8, kraut: 4 }, { stein: 8, kupfer: 6, holz: 10 }, { eis: 8, silber: 6, kupfer: 6 }, { obsidian: 8, glut: 6, silber: 8 }, { geisterholz: 10, nebelerz: 8, glut: 8 }, { sturmglas: 10, titan: 8, nebelerz: 8 }, { daemonit: 10, sternerz: 10, titan: 10 }];
export const TOOLS = ['', 'Holzwerkzeug', 'Kupferwerkzeug', 'Silberwerkzeug', 'Obsidianwerkzeug', 'Glutwerkzeug', 'Mondwerkzeug', 'Sturmwerkzeug', 'Sternwerkzeug'];
export const toolCost = S => TOOL[S.tool - 1] || null;
export const regionTool = r => r + 1; // welches Werkzeug die Bäume und Erze dort brauchen
export function craftTool(S) { const c = toolCost(S); if (!c || !pay(S, c)) return false; S.tool++; S.stats.crafted++; return true; }
export const GEAR = {
  amulett: { name: 'Wolfsamulett', info: '+8 % Schaden je Stufe', icon: '⚔', color: '#a83248' },
  weste: { name: 'Waldläuferweste', info: '+25 Leben je Stufe', icon: '♥', color: '#3f7a2a' },
  schuhe: { name: 'Windschuhe', info: '+6 % Tempo je Stufe', icon: '»', color: '#2a6a9a' },
};
const GCOST = { amulett: [{ kraut: 6, fisch: 2 }, { kupfer: 8, fisch: 4 }, { silber: 8, eis: 4 }, { glut: 8, obsidian: 4 }], weste: [{ holz: 10, kraut: 6 }, { kupfer: 10, stein: 8 }, { silber: 10, holz: 20 }, { obsidian: 10, silber: 6 }], schuhe: [{ kraut: 10, holz: 4 }, { stein: 10, fisch: 4 }, { eis: 12, silber: 4 }, { glut: 6, eis: 12 }] };
export const gearCost = (S, k) => GCOST[k][S.gear[k] || 0] || null;
export function craftGear(S, k) { const c = gearCost(S, k); if (!c || !pay(S, c)) return false; S.gear[k] = (S.gear[k] || 0) + 1; S.stats.crafted++; return true; }
export const ITEMS = {
  steine: { name: 'Fangsteine ×3', info: 'zum Fangen wilder Mondlinge', cost: { holz: 3, kraut: 2 }, give: S => S.stones += 3 },
  kristall: { name: 'Meisterkristall', info: 'ab Stufe 15: letzte Entwicklung eines Mondlings', cost: { kupfer: 8, silber: 6, fisch: 4 }, give: S => S.crystals = (S.crystals || 0) + 1 },
};
export function craftItem(S, k) { if (!pay(S, ITEMS[k].cost)) return false; ITEMS[k].give(S); S.stats.crafted++; return true; }

// ---------- Legenden ----------
export const SEALS = {
  moosgrimm: { name: 'Moossiegel', cost: { holz: 25, kraut: 25, fisch: 8 } },
  goldpranke: { name: 'Sonnensiegel', cost: { stein: 25, kupfer: 20, mohn: 6 } },
  sturmfuerst: { name: 'Sturmsiegel', cost: { eis: 25, silber: 20, mond: 6 } },
  glutschwinge: { name: 'Glutsiegel', cost: { obsidian: 20, glut: 15, kristall: 6 } },
};
export const sealOpen = (S, id) => S.cleared[M.SPECIES[id].region] > 0;
export function craftSeal(S, id) { if (S.seals[id] || S.pets[id] || !sealOpen(S, id) || !pay(S, SEALS[id].cost)) return false; S.seals[id] = 1; S.stats.crafted++; return true; }
// Bei jedem abgebauten Rohstoff: ganz selten zeigt sich die Legende der Welt. Mit Siegel öfter und spätestens nach 60 Mal.
export function rollLegend(S, region, rnd = Math.random) {
  const id = Object.keys(SEALS).find(k => M.SPECIES[k].region === region);
  if (S.pets[id]) return null;
  const sealed = !!S.seals[id]; if (sealed) S.pity[id] = (S.pity[id] || 0) + 1;
  if (rnd() < (sealed ? .025 : .004) * (S.day % 5 === 4 ? 2 : 1) * (S.upgrades?.kompass ? 2 : 1) || (sealed && S.pity[id] >= 60)) { S.pity[id] = 0; return id; }
  return null;
}

// ---------- Ausrüstung: jeder Mondling trägt seine eigene ----------
export const PGEAR = {
  klaue: { name: 'Klaue', icon: '🗡️', info: l => `+${l * 10} % Angriff` },
  panzer: { name: 'Panzer', icon: '🛡️', info: l => `+${l * 12} % Leben` },
  kern: { name: 'Elementkern', icon: '🔮', info: l => `Kugeln seines Elements +${l * 15} %` },
};
const PCOST = [{ holz: 10, kraut: 8 }, { holz: 20, stein: 15 }, { stein: 20, kupfer: 20 }, { eis: 20, silber: 20 }, { obsidian: 15, glut: 10 }];
export const gearLvl = (p, k) => k === 'kern' ? p.gear?.kern?.lvl || 0 : p.gear?.[k] || 0;
export const pgearCost = (p, k) => PCOST[gearLvl(p, k)] || null;
export function upgradeGear(S, id, k, el) {
  const p = S.pets[id], cost = p && pgearCost(p, k);
  if (!cost || (k === 'kern' && !p.gear?.kern && !['feuer', 'wasser', 'natur'].includes(el)) || !pay(S, cost)) return false;
  p.gear ||= {};
  if (k === 'kern') p.gear.kern = { el: p.gear.kern?.el || el, lvl: gearLvl(p, k) + 1 }; else p.gear[k] = gearLvl(p, k) + 1;
  S.stats.crafted++; return true;
}
export const SWAP_COST = { fisch: 5, gold: 100 };
export function swapKern(S, id, el) { const k = S.pets[id]?.gear?.kern; if (!k || k.el === el || !pay(S, SWAP_COST)) return false; k.el = el; return true; }

// ---------- Haus ----------
// layer: flat = Teppich unter allem, wall = hängt an der Wand, sonst steht es auf dem Boden
export const FURN = {
  bett: { name: 'Bett', w: 2, h: 2, comfort: 3, cost: { holz: 6, kraut: 4 } },
  tisch: { name: 'Esstisch', w: 3, h: 2, comfort: 3, cost: { holz: 8 } },
  sofa: { name: 'Sofa', w: 3, h: 2, comfort: 4, cost: { holz: 10, kraut: 10 } },
  regal: { name: 'Bücherregal', w: 2, h: 2, comfort: 3, cost: { holz: 12 } },
  kommode: { name: 'Kommode', w: 2, h: 1, comfort: 2, cost: { holz: 7 } },
  herd: { name: 'Teetisch', w: 2, h: 2, comfort: 3, cost: { stein: 8, kupfer: 3 } },
  kamin: { name: 'Kamin', w: 3, h: 2, comfort: 6, cost: { stein: 20, kupfer: 5 } },
  teppich: { name: 'Teppich', w: 3, h: 2, comfort: 2, cost: { kraut: 8 }, flat: true },
  rund: { name: 'Rundteppich', w: 2, h: 2, comfort: 2, cost: { kraut: 6 }, flat: true },
  blume: { name: 'Blumentopf', w: 1, h: 1, comfort: 1, cost: { kraut: 3 } },
  palme: { name: 'Zimmerpalme', w: 1, h: 2, comfort: 2, cost: { kraut: 6, holz: 3 } },
  fass: { name: 'Tonkrug', w: 1, h: 1, comfort: 1, cost: { holz: 3 } },
  korb: { name: 'Erntekorb', w: 1, h: 1, comfort: 1, cost: { kraut: 3, sonne: 2 } },
  monsterbett: { name: 'Mondlingkissen', w: 2, h: 1, comfort: 3, cost: { kraut: 10, mohn: 3 } },
  staender: { name: 'Waffenständer', w: 2, h: 2, comfort: 3, cost: { kupfer: 6, holz: 6 } },
  aquarium: { name: 'Aquarium', w: 2, h: 1, comfort: 4, cost: { fisch: 6, stein: 4 } },
  glutlampe: { name: 'Glutlampe', w: 1, h: 1, comfort: 5, cost: { glut: 4, obsidian: 6 } },
  saeule: { name: 'Säule', w: 1, h: 3, comfort: 2, cost: { stein: 10 } },
  statue: { name: 'Goldstatue', w: 2, h: 3, comfort: 7, cost: { stein: 12, silber: 6 } },
  wache: { name: 'Jadewächter', w: 2, h: 3, comfort: 7, cost: { stein: 12, eis: 8 } },
  bild: { name: 'Gemälde', w: 2, h: 2, comfort: 3, cost: { holz: 5, mohn: 3 }, wall: true },
  banner: { name: 'Wandbanner', w: 1, h: 2, comfort: 2, cost: { kraut: 4, holz: 2 }, wall: true },
  uhr: { name: 'Wanduhr', w: 1, h: 2, comfort: 3, cost: { holz: 6, kupfer: 4 }, wall: true },
  geweih: { name: 'Geweih', w: 2, h: 2, comfort: 3, cost: { holz: 8, stein: 4 }, wall: true },
};
// Trophäen gibt es nur für Erfolge (kein Preis)
for (const [k, name] of [['pokal_silber', 'Silberpokal'], ['pokal_gold', 'Goldpokal'], ['pokal_blau', 'Kristallpokal'], ['sternstatue', 'Sternstatue'], ['nest', 'Zuchtnest'], ['wappen', 'Bosswappen'], ['dorffahne', 'Dorfwappen']])
  FURN[k] = { name, w: k === 'sternstatue' ? 2 : 1, h: 2, comfort: 6, wall: k === 'wappen' || k === 'dorffahne', cost: null };
export const ROOMS = [{ w: 9, h: 8 }, { w: 11, h: 10, cost: { holz: 30, stein: 20 } }, { w: 13, h: 12, cost: { stein: 40, silber: 15, eis: 15 } }];
export function craftFurn(S, k) { if (!FURN[k].cost || !pay(S, FURN[k].cost)) return false; S.furn[k] = (S.furn[k] || 0) + 1; S.stats.crafted++; return true; }
export function grow(S) { const n = ROOMS[S.room.size + 1]; if (!n || !pay(S, n.cost)) return false; S.room.size++; clearDoor(S); return true; }
export const door = S => ({ x: (ROOMS[S.room.size].w - 3) >> 1, y: ROOMS[S.room.size].h - 1 });
// Wie viele Stellungen ein Stück hat und wie groß es gerade ist
const QUARTER = ['bett', 'teppich', 'sofa', 'regal', 'kommode', 'kamin', 'aquarium', 'staender', 'monsterbett'];
const ROUND = ['rund', 'fass', 'korb', 'blume', 'palme', 'glutlampe', 'saeule', 'statue', 'wache', 'pokal_silber', 'pokal_gold', 'pokal_blau', 'sternstatue'];
// Grundfläche, wenn das Stück quer (90 Grad) steht
const SIDEWAYS = { sofa: [2, 3], tisch: [2, 3], teppich: [2, 3], regal: [1, 2], kommode: [1, 2], kamin: [1, 3], aquarium: [1, 2], staender: [1, 2], monsterbett: [1, 2] };
export const turns = k => QUARTER.includes(k) ? 4 : ROUND.includes(k) ? 1 : 2;
const TALL = ['regal', 'kommode', 'kamin', 'staender', 'aquarium', 'saeule', 'statue', 'wache', 'palme', 'pokal_silber', 'pokal_gold', 'pokal_blau', 'sternstatue'];
export const lift = it => it.y !== 0 || (it.r % 2 && SIDEWAYS[it.k]) || FURN[it.k].wall || FURN[it.k].flat ? 0 : TALL.includes(it.k) ? Math.max(8, FURN[it.k].h * 16 - 16) : 7;
export const dim = it => { const f = FURN[it.k], side = it.r % 2 && SIDEWAYS[it.k]; if (side) return { ...f, w: side[0], h: side[1] }; return it.y === 0 && TALL.includes(it.k) ? { ...f, h: 1 } : f; };
const layer = k => FURN[k].wall ? 'wall' : FURN[k].flat ? 'flat' : 'floor';
export const onDoor = (S, it) => { const d = door(S), f = dim(it); return layer(it.k) === 'floor' && it.x < d.x + 3 && d.x < it.x + f.w && it.y + f.h > d.y; };
const overlap = (a, b) => a.x < b.x + dim(b).w && b.x < a.x + dim(a).w && a.y < b.y + dim(b).h && b.y < a.y + dim(a).h;
// Wunschstelle auf den Raum begrenzen; Wandschmuck bleibt an der Wand
export function snap(S, k, x, y, r = 0) {
  const R = ROOMS[S.room.size], f = dim({ k, r });
  return { k, ...(r && { r }), x: Math.max(0, Math.min(R.w - f.w, x)), y: f.wall ? 0 : Math.max(0, Math.min(R.h - f.h, y)) };
}
// Werkbank (oben links) und Tür bleiben frei, Gleiches darf sich nicht überschneiden
export function fits(S, it, skip = -1) {
  if (it.x < 2 && (FURN[it.k].wall || it.y < 2) && layer(it.k) !== 'flat') return false;
  if (onDoor(S, it)) return false;
  return !S.room.items.some((o, i) => i !== skip && layer(o.k) === layer(it.k) && overlap(it, o));
}
export function place(S, k, x, y) {
  const it = snap(S, k, x, y); if (!S.furn[k] || !fits(S, it)) return false;
  S.furn[k]--; S.room.items.push(it); return true;
}
export function move(S, i, x, y) { const it = snap(S, S.room.items[i].k, x, y, S.room.items[i].r); if (!fits(S, it, i)) return false; S.room.items[i] = it; return true; }
// Freier Platz möglichst in der Raummitte
export function findSpot(S, k) {
  const R = ROOMS[S.room.size], f = FURN[k], mx = (R.w - f.w) / 2, my = f.wall ? 0 : (R.h - f.h) / 2, all = [];
  for (let y = 0; y <= (f.wall ? 0 : R.h - f.h); y++) for (let x = 0; x <= R.w - f.w; x++) all.push([x, y]);
  return all.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my)).find(([x, y]) => fits(S, { k, x, y })) || null;
}
// Weiterdrehen; passt es nicht an die Stelle, rückt es ein wenig
export function rotate(S, i) {
  const old = S.room.items[i], r = ((old.r || 0) + 1) % turns(old.k);
  for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1], [-1, -1], [-2, 0], [0, -2]]) { const it = snap(S, old.k, old.x + dx, old.y + dy, r); if (fits(S, it, i)) { S.room.items[i] = it; return true; } }
  return false;
}
export function pickUp(S, i) { const it = S.room.items.splice(i, 1)[0]; if (it) S.furn[it.k] = (S.furn[it.k] || 0) + 1; return it; }
// Böden und Wände: einmal bezahlen, danach beliebig wechseln
export function setStyle(S, kind, id, def) {
  const key = kind + ':' + id;
  if (def.cost && !S.room.owned[key]) { if (!pay(S, def.cost)) return false; S.room.owned[key] = 1; S.stats.crafted++; }
  S.room[kind] = id; return true;
}
// Beim Umbau des Hauses: was nicht mehr passt, wandert ins Lager
function clearDoor(S) {
  const keep = []; const old = S.room.items; S.room.items = keep;
  for (const it of old) { const n = snap(S, it.k, it.x, it.y, it.r); if (n.x === it.x && n.y === it.y && fits(S, n)) keep.push(it); else S.furn[it.k] = (S.furn[it.k] || 0) + 1; }
}
export const comfort = S => S.room.items.reduce((a, i) => a + FURN[i.k].comfort, 0);
const base_ = S => ({ hp: 4 * stages(S) + Math.floor(comfort(S) / 5) * 8 + 25 * (S.gear.weste || 0) + T.levelBonus(S).hp, dmg: .08 * (S.gear.amulett || 0) + (S.village?.schmied ? .1 : 0) + T.levelBonus(S).dmg + .1 * T.extra(S, 'jaeger') + (S.upgrades?.runenklinge ? .2 : 0), speed: .06 * (S.gear.schuhe || 0), gold: T.HUNT_GOLD * T.extra(S, 'jaeger') + Math.floor(comfort(S) / 5) * .03 });
export const bonus = S => { const b = base_(S), t = XT.total(S); return { ...b, hp: b.hp + t.hp, dmg: b.dmg + t.dmg / 100, gold: b.gold + t.gold / 100, speed: (b.speed || 0) + t.speed / 100 }; };
// Feste Gegner (Liga und Mondkönig)
export function startMatch(S, foe, id, rnd = Math.random) {
  return field({ floor: 9, match: id, mine: S.team.map(i => fighter(i, S.pets[i])), foes: foe.team.map(([i, lvl]) => fighter(i, { lvl, master: lvl >= 25 })), a: 0, b: 0, heal: 2, events: [], over: null }, rnd);
}

// ---------- Aufträge ----------
const WHO = ['Alte Mira', 'Fischer Tom', 'Schmied Borin', 'Kräuterfrau Ida', 'Wirtin Lene', 'Jäger Falk'];
const reached = S => S.cleared.filter(Boolean).length;
export function newOrder(S, rnd = Math.random) {
  const region = Math.min(6, reached(S));
  const pool = [...Object.keys(MATS).filter(k => MATS[k].region >= 0 && MATS[k].region <= region), ...Object.keys(CROPS).filter(k => CROPS[k].region <= region)];
  const free = pool.filter(p => !S.orders.some(o => o.k === p)), k = (free.length ? free : pool)[rnd() * (free.length || pool.length) | 0], n = 3 + (rnd() * 6 | 0) + Math.min(10, S.stats.orders >> 1);
  const worth = k in CROPS ? CROPS[k].price : 8 + MATS[k].region * 7;
  return { who: WHO[rnd() * WHO.length | 0], k, n, gold: Math.round(n * worth * 1.4 + 10), stones: rnd() < .35 ? 3 : 0 };
}
export function orders(S) { while (S.orders.length < 3) S.orders.push(newOrder(S)); return S.orders; }
export function deliver(S, i) { const o = S.orders[i]; if (!o || !pay(S, { [o.k]: o.n })) return null; S.gold += o.gold; S.stones += o.stones; S.stats.orders++; S.orders[i] = newOrder(S); return o; }
export function skip(S, i) { if (S.gold < 10) return false; S.gold -= 10; S.orders[i] = newOrder(S); return true; }

// ---------- Arena: rundenweise Kämpfe, endlose Leiter ----------
export const fighter = (id, p) => { const max = Math.round((45 + p.lvl * 9) * (M.stage(p.lvl) ? 1.3 : 1) * (p.master ? 1.3 : 1) * (1 + .05 * (p.stars || 0)) * (1 + .12 * (p.gear?.panzer || 0)) * (p.tal?.[0] === 0 ? 1.15 : 1)); const tal = p.tal || {}; return { tal, id, lvl: p.lvl, master: p.master, shiny: p.shiny, hp: max, max, atk: M.power(id, p) * (tal[0] === 1 ? 1.12 : 1), kern: p.gear?.kern || null, chain: null, shield: tal[3] === 1 }; };
let boost = [];
export const setSeason = els => { boost = els; };
export const ELEMENTS = ['feuer', 'wasser', 'natur', 'eis', 'blitz', 'stein', 'licht', 'schatten'];
export const ORB = {
  feuer: { icon: '🔥', name: 'Glut', side: 'kräftig' }, wasser: { icon: '💧', name: 'Flut', side: 'Schild' }, natur: { icon: '🌿', name: 'Ranke', side: 'heilt' }, eis: { icon: '❄️', name: 'Frost', side: 'stoppt Kette' },
  blitz: { icon: '⚡', name: 'Funke', side: '2 Treffer' }, stein: { icon: '🪨', name: 'Fels', side: 'bricht Schild' }, licht: { icon: '✨', name: 'Strahl', side: 'blendet' }, schatten: { icon: '🌑', name: 'Schatten', side: 'saugt Leben' },
};
// Im Feld liegen die Elemente der Kämpfer, deine am häufigsten
const orb = (rnd, B) => B.pool[rnd() * B.pool.length | 0];
function pool(B) {
  const of = list => [...new Set(list.map(f => M.SPECIES[f.id].type))], p = [...of(B.mine), ...of(B.mine), ...of(B.mine), ...of(B.foes), ...of(B.foes)];
  for (const e of ELEMENTS) if (new Set(p).size < 3 && !p.includes(e)) p.push(e);
  return p;
}
// Fünf Kugeln offen, zwei als Vorschau: beide Seiten bedienen sich daraus
export const field = (B, rnd = Math.random) => { B.pool ||= pool(B); B.field ||= Array.from({ length: 5 }, () => orb(rnd, B)); B.next ||= [orb(rnd, B), orb(rnd, B)]; return B; };
const take = (B, i, rnd) => { const el = B.field[i]; B.field[i] = B.next.shift(); B.next.push(orb(rnd, B)); return el; };
export const CHAIN = [1, 1.3, 1.6];
export const BURST = { feuer: 'Feuersturm', wasser: 'Flutwelle', natur: 'Lebensblüte', eis: 'Eisfessel', blitz: 'Gewitter', stein: 'Bergsturz', licht: 'Sonnenblitz', schatten: 'Finsternis' };
// Was eine Kugel bewirken würde (ohne Zufall), für Anzeige und Gegner
export function preview(me, foe, el) {
  const sp = M.SPECIES[me.id], n = me.chain?.el === el ? me.chain.n + 1 : 1, burst = n >= 3, own = el === sp.type, eff = M.effect(el, M.SPECIES[foe.id].type);
  const special = burst && own ? sp.legend?.power : null;
  let mult = .85 * eff * (own ? 1.35 : 1) * CHAIN[Math.min(n, 3) - 1] * (el === 'feuer' ? 1.25 : 1) * (me.kern?.el === el ? 1 + .15 * me.kern.lvl : 1);
  if (burst) mult *= ({ brand: 2.4, bann: 1.6, doppel: 1.2 }[special] || (el === 'feuer' || el === 'stein' ? 2 : 1.4));
  if (el === 'blitz') mult *= .55;
  if (el === 'eis') mult *= 1.12;
  if (me.blind) mult *= .75;
  if (boost.includes(el)) mult *= 1.15;
  if (me.tal?.[1] === (own ? 0 : 1)) mult *= 1.2;
  if (burst && me.tal?.[3] === 0) mult *= 1.35;
  if (foe.tal?.[2] === 0) mult *= .85;
  const hits = (special === 'doppel' ? 2 : 1) * (el === 'blitz' ? 2 : 1), dmg = Math.max(1, Math.round(me.atk * mult * (foe.shield && special !== 'brand' && el !== 'stein' ? .55 : 1)));
  return { el, n, burst, own, eff, special, hits, dmg, name: burst ? special ? '★ ' + sp.legend.move : BURST[el] : ORB[el].name };
}
export function startBattle(S, rnd = Math.random) {
  const floor = S.arena + 1, all = Object.values(M.SPECIES).filter(s => !s.legend), n = Math.min(3, 1 + Math.floor(S.arena / 3));
  const foes = Array.from({ length: n }, (_, i) => { const sp = all[rnd() * all.length | 0]; return fighter(sp.id, { lvl: Math.max(1, Math.round(floor * 1.1 - (n - 1 - i))), master: floor * 1.1 >= 18 }); });
  return field({ floor, mine: S.team.map(id => fighter(id, S.pets[id])), foes, a: 0, b: 0, heal: 1, events: [], over: null }, rnd);
}
// Wilde Begegnung beim Erkunden: ein Gegner, den du fangen oder vertreiben kannst
const WILD_LVL = [1, 5, 10, 15, 21, 27, 33];
export const LURE = { sonne: .1, mohn: .15, mond: .2, kristall: .35 };
export function startWild(S, w, region, rnd = Math.random) {
  const boss = !!M.SPECIES[w.id].legend, lvl = boss ? 7 * (region + 1) : WILD_LVL[region] + (M.SPECIES[w.id].area && !boss ? 2 : 0) + (rnd() * (region ? 3 : 2) | 0), f = fighter(w.id, { lvl, shiny: w.shiny });
  if (boss || w.giant) { f.max = f.hp = Math.round(f.max * 2.4); f.atk = Math.round(f.atk * 1); }
  return field({ wild: { kompass: !!S.upgrades?.kompass, rare: M.SPECIES[w.id].rare, lure: 0, legend: boss ? w.id : null, sealed: boss && !!S.seals[w.id] }, mine: S.team.map(id => fighter(id, S.pets[id])), foes: [f], a: 0, b: 0, heal: 1, events: [], over: null }, rnd);
}
export const chance = B => B.wild.legend ? B.wild.sealed ? Math.min(.85, .08 + (1 - B.foes[0].hp / B.foes[0].max) * .5 + B.wild.lure) : 0 : Math.min(.95, M.catchChance(B.foes[0], B.wild.rare) + B.wild.lure + (B.wild.kompass ? .15 : 0));
export function finishWild(S, B) {
  const f = B.foes[0], res = { over: B.over, id: f.id, lvl: f.lvl, up: [], xp: 0, dupe: false };
  if (B.over === 'won' || B.over === 'caught') { res.xp = 6 + f.lvl * 2; res.up = S.team.map(id => ({ id, ...M.giveXp(S, id, res.xp) })); }
  if (B.over === 'caught') { // Neue Monster behalten ihre wilde Stufe
    res.dupe = M.addPet(S, f.id, f.shiny).dupe; if (!res.dupe) S.pets[f.id].lvl = f.lvl; S.stats.caught++; delete S.seals[f.id];
  }
  return res;
}
const title = (f, foe) => (foe ? 'Gegner-' : '') + M.SPECIES[f.id].names[M.stage(f.lvl)];
// Eine Kugel verbrauchen; jeder Schritt hinterlässt Ereignisse für den Kampfbildschirm
function act(B, side, me, foe, el, rnd) {
  const nm = title(me, side === 'foe' && !B.wild), p = preview(me, foe, el), other = side === 'mine' ? 'foe' : 'mine';
  me.chain = p.burst ? null : { el, n: p.n }; me.blind = false;
  B.events.push({ text: `${nm} greift sich ${ORB[el].icon} ${p.burst ? '– ' + p.name + '!' : p.n === 2 ? '– Kette ×2!' : ''}`, chains: true });
  for (let i = 0; i < p.hits && foe.hp > 0; i++) {
    const dmg = Math.max(1, Math.round(p.dmg * (.9 + rnd() * .2)));
    foe.hp = Math.max(0, foe.hp - dmg); foe.shield = false;
    B.events.push({ kind: 'move', side, move: p.burst ? 'element' : 'hit', type: el, hp: foe.hp, max: foe.max, text: `${dmg} Schaden${p.eff > 1 ? ' – sehr wirksam!' : p.eff < 1 ? ' – schwach …' : '!'}` });
  }
  const heal = q => { me.hp = Math.min(me.max, me.hp + Math.round(q)); B.events.push({ kind: 'move', side, move: 'heal', hp: me.hp, max: me.max, text: `${nm} heilt sich.` }); };
  if (me.tal?.[2] === 1 && me.hp < me.max) heal(p.dmg * .1);
  if (el === 'natur' && me.hp < me.max) heal(me.max * (p.burst ? .3 : .13));
  if (el === 'wasser') { me.shield = true; B.events.push({ kind: 'move', side, move: 'guard', text: `${nm} hüllt sich in einen Schild.` }); }
  if (p.special === 'sog' && me.hp < me.max) heal(p.dmg / 2);
  if (el === 'wasser' && p.burst && me.hp < me.max) heal(me.max * .15);
  if (el === 'licht') { if (foe.hp > 0) { foe.blind = true; B.events.push({ text: `${title(foe, other === 'foe' && !B.wild)} ist geblendet.`, chains: true }); } }
  if (el === 'schatten' && me.hp < me.max) heal(p.dmg * (p.burst ? .5 : .22));
  if (el === 'eis' && foe.chain && foe.hp > 0) { foe.chain = null; B.events.push({ text: 'Die Kette des Gegners ist eingefroren!', chains: true }); }
  if (p.burst && (el === 'eis' || p.special === 'bann') && foe.hp > 0) { foe.stun = true; foe.chain = null; B.events.push({ text: `${title(foe, other === 'foe' && !B.wild)} erstarrt im Eis!`, chains: true }); }
}
// Der Gegner wählt: viel Schaden, heilen wenn nötig, und dir die Kette wegschnappen
function pick(B, foe, mine, rnd) {
  if (rnd() < (B.wild?.legend ? .1 : B.floor > 4 ? .2 : .45)) return rnd() * 5 | 0;
  let best = 0, top = -1;
  B.field.forEach((el, i) => {
    const p = preview(foe, mine, el);
    let v = p.dmg * p.hits + (el === 'natur' ? Math.min(foe.max - foe.hp, foe.max * .08) : 0) + (el === 'wasser' || el === 'licht' ? mine.atk * .3 : 0) + (el === 'schatten' && foe.hp < foe.max ? p.dmg * .3 : 0) + (el === 'eis' && mine.chain ? mine.atk * .4 : 0) + (p.n === 2 ? foe.atk * .4 : 0);
    if (mine.chain?.el === el && mine.chain.n === 2) v += mine.atk;
    if (v > top) { top = v; best = i; }
  });
  return best;
}
// Ein Zug: du wählst, der Gegner antwortet
export function turn(S, B, move, rnd = Math.random) {
  B.events = [];
  if (B.over) return B;
  const me = B.mine[B.a], foe = B.foes[B.b];
  if (move.startsWith('feed:')) { // Füttern kostet keinen Zug
    const k = move.slice(5); if (!B.wild || !(S.crops[k] > 0)) return B;
    S.crops[k]--; B.wild.lure += LURE[k]; B.events.push({ kind: 'move', side: 'foe', move: 'guard', text: `${title(foe)} frisst und wird zutraulicher.` }); return B;
  }
  if (move === 'stone') {
    if (!B.wild || S.stones < 1 || (B.wild.legend && !B.wild.sealed)) return B;
    const ok = rnd() < chance(B); S.stones--;
    B.events.push({ kind: 'stone', ok, text: 'Du wirfst einen Fangstein …' });
    if (ok) { B.over = 'caught'; B.events.push({ text: `Geschafft! ${title(foe)} ist gefangen!` }); return B; }
    B.events.push({ text: `${title(foe)} hat sich befreit!` });
  } else if (move.startsWith('swap')) {
    const i = +move.slice(4); if (i === B.a || !B.mine[i]?.hp) return B;
    B.events.push({ text: `Komm zurück, ${title(me)}!` }); B.a = i; B.events.push({ kind: 'send', side: 'mine', f: { ...B.mine[i] }, text: `Los, ${title(B.mine[i])}!` });
  } else if (move === 'heal') { if (!B.heal) return B; B.heal--; me.hp = Math.min(me.max, me.hp + Math.round(me.max * .6)); B.events.push({ kind: 'move', side: 'mine', move, hp: me.hp, max: me.max, text: `${title(me)} trinkt einen Heiltrank.` }); }
  else if (move.startsWith('orb:')) {
    const i = +move.slice(4); if (!B.field[i]) return B;
    act(B, 'mine', me, foe, take(B, i, rnd), rnd);
  } else return B;
  if (foe.hp > 0) {
    const mine = B.mine[B.a];
    const reply = () => { if (foe.stun) { foe.stun = false; B.events.push({ text: `${title(foe, !B.wild)} ist erstarrt und setzt aus!` }); } else act(B, 'foe', foe, mine, take(B, pick(B, foe, mine, rnd), rnd), rnd); };
    reply();
    // Bist du erstarrt, darf der Gegner noch einmal
    if (mine.stun && mine.hp) { mine.stun = false; B.events.push({ text: `${title(mine)} ist erstarrt und setzt aus!` }); reply(); mine.stun = false; }
    if (!mine.hp) {
      B.events.push({ kind: 'faint', side: 'mine', text: `${title(mine)} ist erschöpft!` });
      const i = B.mine.findIndex(p => p.hp); if (i < 0) B.over = 'lost'; else { B.a = i; B.events.push({ kind: 'send', side: 'mine', f: { ...B.mine[i] }, text: `Los, ${title(B.mine[i])}!` }); }
    }
  } else {
    B.events.push({ kind: 'faint', side: 'foe', text: `${title(foe, !B.wild)} ist besiegt!` });
    if (B.b + 1 < B.foes.length) { B.b++; B.events.push({ kind: 'send', side: 'foe', f: { ...B.foes[B.b] }, text: `${title(B.foes[B.b], true)} kommt ins Feld!` }); } else B.over = 'won';
  }
  return B;
}
export function finishBattle(S, B) {
  const won = B.over === 'won', xp = won ? 14 + B.floor * 4 : 4 + B.floor;
  const up = S.team.map(id => ({ id, ...M.giveXp(S, id, xp) }));
  let gold = 0, extra = null;
  if (won) {
    S.arena++; gold = 20 + B.floor * 10; S.gold += gold;
    if (B.floor % 5 === 0) { S.crystals = (S.crystals || 0) + 1; extra = 'Meisterkristall'; } else if (B.floor % 2 === 0) { S.stones += 3; extra = '3 Fangsteine'; }
  }
  return { won, gold, xp, extra, up };
}
