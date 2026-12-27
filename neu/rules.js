// Spielregeln ohne Grafik. Nichts läuft nach der Uhr: Nur Laufen und Handeln kosten Hunger und Durst.
export const KEY = 'bunkerstadt1';
export const MAT = { holz: '🪵 Holz', metall: '🔩 Metall', stoff: '🧵 Stoff', teile: '⚙️ Teile', elektro: '🔌 Elektronik', dreck: '🟤 Trübes Wasser', wasser: '💧 Wasser', saat: '🌱 Saat', essen: '🥫 Essen' };
export const ROOMS = {
  wohn: { name: 'Wohnraum', icon: '🛏️', info: 'Schlafen. Jede Stufe: weiter laufen, weniger Hunger über Nacht.', open: { } },
  wasser: { name: 'Wasserraum', icon: '💧', info: 'Trübes Wasser filtern. Jede Stufe: mehr pro Durchgang und Tropfwasser über Nacht.', open: {} },
  werk: { name: 'Werkstatt', icon: '🛠️', info: 'Werkzeug und Schutzkleidung. Jede Stufe erlaubt bessere.', open: { metall: 8, holz: 6 } },
  anbau: { name: 'Anbauraum', icon: '🌱', info: 'Pflanzen unter Lampen. Jede Stufe: ein Beet mehr und mehr Ertrag.', open: { holz: 14, metall: 6 } },
  lager: { name: 'Lager', icon: '📦', info: 'Jede Stufe: größerer Rucksack.', open: { holz: 20, metall: 14, stoff: 6 } },
  strom: { name: 'Generator', icon: '⚡', info: 'Licht und Strom. Jede Stufe: mehr Ertrag aus Filter und Beeten.', open: { metall: 30, teile: 6, elektro: 4 } },
};
export const GEAR = {
  maske: { name: 'Atemschutz', zone: 'gift', icon: '☣️' }, mantel: { name: 'Wärmemantel', zone: 'kalt', icon: '❄️' }, blei: { name: 'Bleiweste', zone: 'strahlung', icon: '☢️' },
};
export const ZONES = { stadt: { name: 'Altstadt', icon: '🏚️' }, gift: { name: 'Chemieviertel', icon: '☣️' }, kalt: { name: 'Frostfelder', icon: '❄️' }, strahlung: { name: 'Sperrgebiet', icon: '☢️' } };
export const TOOLS = ['Bloße Hände', 'Brecheisen', 'Trennschleifer', 'Schneidbrenner', 'Hydraulikspreizer'];
export const toolName = n => TOOLS[n - 1] || `Spreizer ${n - 4}`;
// Was man durchsuchen kann
export const LOOT = {
  box: { name: 'Kiste', tool: 1, time: .5, give: { holz: 3, stoff: 1, essen: 1 } }, trash: { name: 'Müll', tool: 1, time: .4, give: { stoff: 2, metall: 1 } },
  tree: { name: 'Toter Baum', tool: 1, time: .9, give: { holz: 5 } }, bush: { name: 'Strauch', tool: 1, time: .5, give: { saat: 2, essen: 1 } },
  dumpster: { name: 'Container', tool: 1, time: .9, give: { metall: 4, stoff: 2 } }, car: { name: 'Autowrack', tool: 1, time: 1.2, give: { metall: 5, stoff: 2, elektro: .4 } },
  hydrant: { name: 'Hydrant', tool: 1, time: .7, give: { dreck: 4 } },
  haus: { name: 'Verlassenes Haus', tool: 1, time: 1.8, give: { essen: 2, stoff: 3, holz: 4, saat: 1, dreck: 2 } },
  laden: { name: 'Verrammelter Laden', tool: 2, time: 2.2, give: { essen: 5, stoff: 4, metall: 3, teile: 1 } },
  werkhalle: { name: 'Werkhalle', tool: 3, time: 2.5, give: { metall: 10, teile: 4, elektro: 2 } },
  tresor: { name: 'Tresorgebäude', tool: 4, time: 3, give: { teile: 8, elektro: 6, essen: 4, metall: 8 } },
};
export let S; export const events = [];
const say = t => events.push(t);
export function reset(seed = 1 + Math.floor(Math.random() * 1e6)) {
  S = { v: 1, seed, day: 1, hunger: 85, durst: 85, schutz: 100, tool: 1, gear: {}, wear: null, inv: Object.fromEntries(Object.keys(MAT).map(k => [k, 0])), bag: {}, rooms: { wohn: 1, wasser: 1, werk: 0, anbau: 0, lager: 0, strom: 0 }, beds: [], deko: [], looted: {}, done: {}, task: null, x: 0, z: 0, out: false };
  Object.assign(S.inv, { wasser: 2, essen: 3, dreck: 2, saat: 2 });
}
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* weiter ohne Speichern */ } };
export function load() { try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; } if (S?.v !== 1) { reset(); return false; } return true; }

export const can = c => Object.entries(c).every(([k, v]) => S.inv[k] >= v);
const pay = c => { for (const k in c) S.inv[k] -= c[k]; };
const count = (k, n = 1) => { S.done[k] = (S.done[k] || 0) + n; };
export const comfort = () => S.deko.length;
export const bagCap = () => 30 + S.rooms.lager * 15;
export const bagSize = () => Object.values(S.bag).reduce((a, b) => a + b, 0);
export const stamina = () => 1 / (1 + (S.rooms.wohn - 1) * .15 + Math.min(20, comfort()) * .01); // Anteil Verbrauch
export function spend(n) {
  S.durst = Math.max(0, S.durst - n * stamina()); S.hunger = Math.max(0, S.hunger - n * .7 * stamina());
}
export const weak = () => S.durst <= 0 || S.hunger <= 0; // dann läufst du langsam

// ---------- Draußen ----------
export const protect = zone => zone === 'stadt' || zone === 'bunker' ? 99 : (S.gear[S.wear] && GEAR[S.wear].zone === zone ? S.gear[S.wear] : 0);
// Gefahr wächst mit der Entfernung: Stufe 1 ab Zonenrand, dann alle 25 Meter mehr
export const danger = (zone, dist) => zone === 'stadt' ? 0 : 1 + Math.max(0, Math.floor((dist - 30) / 18));
export function exposure(zone, dist, dt) {
  if (zone === 'stadt') { S.schutz = Math.min(100, S.schutz + dt * 6); return 0; }
  const p = protect(zone), need = danger(zone, dist), rate = p >= need ? .5 : p > 0 && p === need - 1 ? 3 : 14;
  S.schutz = Math.max(0, S.schutz - rate * dt); return rate;
}
export function faint() { for (const k in S.bag) S.bag[k] = Math.floor(S.bag[k] / 3); say('💫 Du bist zusammengebrochen. Ein Teil der Beute ist weg.'); home(); S.schutz = 100; }
export function home() {
  let n = 0; for (const k in S.bag) { S.inv[k] += S.bag[k]; n += S.bag[k]; }
  S.bag = {}; S.out = false; S.schutz = 100; if (n) { say(`🏠 ${n} Teile ins Lager gebracht.`); count('trips'); }
}
export function loot(id, type, dist, rand = Math.random) {
  const L = LOOT[type];
  if (S.looted[id]) return false;
  if (S.tool < L.tool) return say(`🔒 Dafür brauchst du: ${toolName(L.tool)}`), false;
  if (bagSize() >= bagCap()) return say('🎒 Rucksack voll – bring alles in den Bunker.'), false;
  const got = [], bonus = 1 + dist / 80 + (S.tool - L.tool) * .15;
  for (const [k, v] of Object.entries(L.give)) {
    let n = Math.floor(v * bonus * (.6 + rand() * .8) + rand());
    n = Math.min(n, bagCap() - bagSize()); if (n > 0) { S.bag[k] = (S.bag[k] || 0) + n; got.push(`+${n} ${MAT[k]}`); }
  }
  if (rand() < .03 + dist / 1500) { S.bag.teile = (S.bag.teile || 0) + 3; got.push('🎁 Vorratsversteck! +3 ⚙️'); }
  S.looted[id] = S.day; spend(1.5); count('loot'); say(got.join('  ') || 'Leer.'); return true;
}

// ---------- Bunker ----------
export function roomCost(k) {
  const l = S.rooms[k]; if (!l) return ROOMS[k].open;
  const f = 1.6 ** (l - 1), c = { holz: Math.round(12 * f), metall: Math.round(12 * f) };
  if (l >= 2) c.teile = Math.round(3 * f);
  if (l >= 3) c.elektro = Math.round(2 * f);
  if (k === 'wohn') c.stoff = Math.round(8 * f);
  return c;
}
export function upgrade(k) { const c = roomCost(k); if (!can(c)) return false; pay(c); S.rooms[k]++; count('upgrade'); spend(5); say(S.rooms[k] === 1 ? `🔨 ${ROOMS[k].name} freigeräumt!` : `⬆️ ${ROOMS[k].name} Stufe ${S.rooms[k]}`); return true; }
const power = () => S.rooms.strom;
export const filterYield = () => 1 + S.rooms.wasser + Math.floor(power() / 2);
export function filter() { if (S.inv.dreck < 2) return say('Du brauchst 2 trübes Wasser (Hydranten in der Stadt).'); S.inv.dreck -= 2; S.inv.wasser += filterYield(); count('filter'); }
export const bedCount = () => S.rooms.anbau ? S.rooms.anbau + 1 : 0;
export function plant(i) { if (S.inv.saat < 1 || S.inv.dreck + S.inv.wasser < 1) return say('Du brauchst 1 Saat und 1 Wasser.'); S.inv.saat--; S.inv[S.inv.dreck ? 'dreck' : 'wasser']--; S.beds[i] = { g: 0 }; }
export const ripe = i => S.beds[i]?.g >= 2;
export function harvest(i) { if (!ripe(i)) return; const n = 2 + S.rooms.anbau + Math.floor(power() / 2); S.inv.essen += n; S.inv.saat += 1 + (Math.random() < .5 ? 1 : 0); S.beds[i] = null; count('harvest'); say(`+${n} 🥫 Essen`); }
export function toolCost() { const f = 1.9 ** (S.tool - 1), c = { metall: Math.round(14 * f), holz: Math.round(6 * f) }; if (S.tool > 1) c.teile = Math.round(3 * f); if (S.tool > 2) c.elektro = Math.round(2 * f); return c; }
export const workLimit = () => S.rooms.werk + 1;
export function upgradeTool() { const c = toolCost(); if (S.tool >= workLimit() || !can(c)) return; pay(c); S.tool++; say(`🛠️ ${toolName(S.tool)} gebaut!`); }
export function gearCost(k) { const f = 1.8 ** (S.gear[k] || 0), c = { stoff: Math.round(8 * f), metall: Math.round(5 * f) }; if (S.gear[k]) c.teile = Math.round(2 * f); if (k === 'blei') c.elektro = Math.round(3 * f); return c; }
export function craft(k) { const c = gearCost(k); if ((S.gear[k] || 0) >= S.rooms.werk || !can(c)) return; pay(c); S.gear[k] = (S.gear[k] || 0) + 1; S.wear = k; say(`🧰 ${GEAR[k].name} Stufe ${S.gear[k]}`); }
export function drink() { if (S.inv.wasser < 1) return say('Kein sauberes Wasser. Filtere welches im Wasserraum.'); S.inv.wasser--; S.durst = Math.min(100, S.durst + 40); }
export function eat() { if (S.inv.essen < 1) return say('Kein Essen. Durchsuche Häuser oder ernte Beete.'); S.inv.essen--; S.hunger = Math.min(100, S.hunger + 35); }
export function sleep() {
  S.day++; S.schutz = 100;
  S.hunger = Math.max(10, S.hunger - 10 * stamina()); S.durst = Math.max(10, S.durst - 12 * stamina());
  S.inv.dreck += S.rooms.wasser; for (const b of S.beds) if (b) b.g++;
  for (const id in S.looted) if (S.day - S.looted[id] >= 2) delete S.looted[id]; // die Stadt füllt sich wieder
  say(`☀️ Tag ${S.day}`);
}
export function placeDeko(k, x, z) { const c = { holz: 3, stoff: 1 }; if (!can(c)) return say('Braucht 3 Holz und 1 Stoff.'), false; pay(c); S.deko.push({ k, x, z, r: 0 }); return true; }

// ---------- Ziele: immer ein nächster Schritt, ohne Ende ----------
const GOALS = [
  ['Geh nach oben und durchsuche 4 Dinge', s => s.done.loot || 0, 4], ['Bring deine Beute in den Bunker', s => s.done.trips || 0, 1], ['Filtere Wasser im Wasserraum', s => s.done.filter || 0, 1],
  ['Räume die Werkstatt frei', s => s.rooms.werk, 1], ['Baue ein Brecheisen', s => s.tool, 2], ['Räume den Anbauraum frei', s => s.rooms.anbau, 1], ['Ernte dein erstes Essen', s => s.done.harvest || 0, 1],
  ['Baue Schutzkleidung', s => Object.keys(s.gear).length, 1], ['Räume das Lager frei', s => s.rooms.lager, 1], ['Richte deinen Bunker ein (8 Möbel)', s => s.deko.length, 8], ['Bring den Generator in Gang', s => s.rooms.strom, 1],
  ['Baue einen Schneidbrenner', s => s.tool, 4], ['Alle drei Schutzanzüge', s => Object.keys(s.gear).length, 3],
];
export function goal() {
  S.done.goal = S.done.goal || 0;
  const g = GOALS[S.done.goal];
  const [text, have, need] = g ? [g[0], g[1](S), g[2]] : (() => { const r = S.done.goal - GOALS.length + 1; return [`Baue deinen Bunker aus (Raumstufen gesamt)`, Object.values(S.rooms).reduce((a, b) => a + b, 0), 14 + r * 3]; })();
  if (have >= need) { S.done.goal++; S.inv.teile += 2; S.inv.saat += 1; say('🏅 Ziel geschafft: +2 ⚙️ +1 🌱'); return goal(); }
  return { text, have, need };
}
