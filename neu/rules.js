// Nebelland – Spielregeln ohne Grafik. Keine Echtzeit: Nur deine Taten bewegen die Welt.
export const KEY = 'nebelland2';
export let rand = Math.random;
export const setRand = f => { rand = f; };
const rnd = n => Math.floor(rand() * n), pick = a => a[rnd(a.length)];
export const events = [];
const say = t => events.push(t);

export const MAT = { holz: '🪵 Holz', stein: '🪨 Stein', schrott: '🔩 Schrott', stoff: '🧵 Stoff', teile: '⚙️ Teile', probe: '🧪 Proben', dreck: '🟤 Trübes Wasser', wasser: '💧 Wasser', saat: '🌱 Saat', knollen: '🥔 Knollen', kohl: '🥬 Kohl', beeren: '🫐 Beeren', heil: '🌿 Heilsaat', jod: '💊 Jodtablette' };
export const FOOD = { knollen: { hunger: 22, durst: 0 }, kohl: { hunger: 35, durst: 6 }, beeren: { hunger: 18, durst: 22 } };

// ---------- Umwelt ----------
export const HAZ = { sturm: { name: 'Staubsturm', icon: '🌪️', fog: '#e8cf9a', ground: '#c9ab6b' }, gift: { name: 'Gift', icon: '☣️', fog: '#c6e56a', ground: '#9aa548' }, kalt: { name: 'Kälte', icon: '❄️', fog: '#cfe9ff', ground: '#dfeaf2' }, hitze: { name: 'Hitze', icon: '🔥', fog: '#ffbf8a', ground: '#d9985a' }, strahlung: { name: 'Strahlung', icon: '☢️', fog: '#d8b4f8', ground: '#a98fb8' } };
export const HEAL = { sturm: 'Windgras', gift: 'Klärmoos', kalt: 'Glutwurz', hitze: 'Schattenfarn', strahlung: 'Strahlenblume' };
const gear = (slot, name, haz, cost) => ({ slot, name, haz, cost });
export const GEAR = {
  regen: gear('anzug', 'Ölmantel', ['sturm'], { stoff: 6, schrott: 3 }), gummi: gear('anzug', 'Gummianzug', ['gift'], { stoff: 8, holz: 6 }),
  thermo: gear('anzug', 'Thermoanzug', ['kalt'], { stoff: 12, schrott: 6 }), hitze: gear('anzug', 'Hitzeschild', ['hitze'], { stoff: 10, stein: 12 }), blei: gear('anzug', 'Bleimantel', ['strahlung'], { schrott: 30, teile: 8 }),
  brille: gear('kopf', 'Staubbrille', ['sturm'], { stoff: 3, schrott: 3 }), maske: gear('kopf', 'Atemmaske', ['gift'], { stoff: 6, schrott: 6 }),
  muetze: gear('kopf', 'Isolierhelm', ['kalt'], { stoff: 8, schrott: 4 }), kuehl: gear('kopf', 'Kühlhaube', ['hitze'], { stoff: 8, teile: 2 }), visier: gear('kopf', 'Bleivisier', ['strahlung'], { schrott: 16, teile: 6 }),
  sack: gear('gurt', 'Rucksack', [], { stoff: 5, holz: 6 }),
};
export const TOOLS = ['Bloße Hände', 'Steinaxt', 'Eisenwerkzeug', 'Stahlwerkzeug', 'Motorsäge', 'Presslufthammer'];
export const toolName = n => TOOLS[n - 1] || `Presslufthammer ${n - 5}`;

// ---------- Was in der Welt liegt ----------
const th = (name, m, s, hp, tier, give) => ({ name, m, s, hp, tier, give });
export const THINGS = {
  tree: th('Baum', 'tree', 1.6, 3, 1, { holz: 4 }), dead: th('Toter Baum', 'dead', 1.7, 2, 1, { holz: 3 }), grove: th('Gehölz', 'grove', 1.85, 5, 2, { holz: 11 }),
  rock: th('Geröll', 'rock', 1.3, 3, 1, { stein: 3 }), boulder: th('Felsblock', 'rock2', 1.7, 5, 2, { stein: 9 }),
  car: th('Autowrack', 'car', 1.6, 4, 1, { schrott: 4, stoff: 2 }), box: th('Verlassene Kiste', 'box', .9, 1, 1, { stoff: 3, saat: 1 }), bin: th('Müllcontainer', 'bin', 1.2, 2, 1, { schrott: 3, stoff: 2 }),
  bush: th('Wilder Strauch', 'bush', 1, 1, 1, { saat: 2, knollen: 1 }), cargo: th('Frachtcontainer', 'cargo', 1.7, 6, 3, { teile: 3, schrott: 6, probe: 2 }),
  ruin: th('Ruine', 'ruin', 1.85, 5, 2, { holz: 5, schrott: 4, stein: 4, stoff: 3 }), tower: th('Alter Wasserturm', 'tower', 1.9, 8, 4, { teile: 6, schrott: 10, probe: 3 }),
  pond: { name: 'Tümpel', s: 1, water: true },
};
const b = (cat, name, stage, cost, info, extra = {}) => ({ cat, name, stage, cost, info, ...extra });
export const BUILD = {
  feuer: b('Leben', 'Feuerstelle', 1, { holz: 5 }, 'Wasser abkochen, einfach kochen.'),
  beet: b('Leben', 'Beet', 1, { holz: 4 }, 'Pflanzen wachsen über Nacht, wenn sie Wasser haben.'),
  bett: b('Leben', 'Schlafzelt', 1, { holz: 8, stoff: 4 }, 'Erholsame Nächte.'),
  werkbank: b('Arbeit', 'Werkbank', 1, { holz: 10, schrott: 4 }, 'Werkzeug und Schutzkleidung herstellen.'),
  zaun: b('Arbeit', 'Windzaun', 1, { holz: 3 }, 'Vier Stück schützen deine Beete vor Sturm.'),
  regen: b('Leben', 'Regensammler', 2, { holz: 6, schrott: 4 }, 'Jede Nacht 2 trübes Wasser.'),
  ofen: b('Leben', 'Ofen', 2, { stein: 12, schrott: 4 }, 'Warme Nächte: weniger Hunger und Durst.'),
  lager: b('Arbeit', 'Lagerkiste', 2, { holz: 12, schrott: 4 }, '+8 Platz im Gepäck.'),
  forschung: b('Arbeit', 'Forschungstisch', 2, { holz: 12, schrott: 8, stoff: 4 }, 'Heilpflanzen und bessere Sorten erforschen.'),
  brunnen: b('Leben', 'Brunnen', 3, { stein: 30, holz: 10 }, 'Jede Nacht 3 sauberes Wasser.'),
  glas: b('Leben', 'Gewächshaus', 3, { holz: 15, schrott: 15, teile: 3 }, 'Beete daneben wachsen ohne Gießen.'),
  wind: b('Arbeit', 'Windrad', 3, { schrott: 20, teile: 5 }, 'Strom: Jede Nacht 1 Probe aus deinen Messungen.'),
  haus: b('Leben', 'Wohnhaus', 4, { holz: 60, stein: 40, stoff: 20 }, 'Ein richtiges Bett. +20 Kraft.'),
  kueche: b('Leben', 'Küche', 4, { holz: 25, stein: 20, teile: 4 }, 'Festessen aus drei Zutaten.'),
  funk: b('Arbeit', 'Funkturm', 5, { schrott: 40, teile: 15 }, 'Andere Überlebende hören dich.'),
  huette: b('Leben', 'Gästehütte', 5, { holz: 40, stein: 20, stoff: 10 }, 'Platz für eine weitere Person.'),
  weg: b('Schönes', 'Gehweg', 1, { stein: 1 }, 'Ordnung im Alltag.', { comfort: .2 }),
  blumen: b('Schönes', 'Blumenbeet', 1, { saat: 1, holz: 1 }, 'Farbe.', { comfort: 1 }),
  bank: b('Schönes', 'Bank', 1, { holz: 6 }, 'Kurz durchatmen.', { comfort: 2 }),
  laterne: b('Schönes', 'Laterne', 2, { schrott: 4, holz: 2 }, 'Licht am Abend.', { comfort: 2 }),
  tisch: b('Schönes', 'Esstisch', 2, { holz: 10 }, 'Essen wie früher.', { comfort: 3 }),
  baum: b('Schönes', 'Junger Baum', 3, { saat: 2, wasser: 1 }, 'Etwas, das bleibt.', { comfort: 3 }),
  stand: b('Schönes', 'Marktstand', 4, { holz: 20, stoff: 10 }, 'Wie auf dem Wochenmarkt.', { comfort: 6 }),
};
export const WEATHER = {
  klar: { icon: '☀️', name: 'Klar', hint: 'Nichts zu befürchten.' },
  regen: { icon: '🌧️', name: 'Regen', hint: 'Beete werden gegossen, Regensammler laufen über.' },
  sturm: { icon: '🌪️', name: 'Sturm', hint: 'Ohne 4 Windzäune verlierst du ein Beet.' },
  frost: { icon: '❄️', name: 'Frost', hint: 'Ohne Ofen frieren Pflanzen ohne Gewächshaus ein und du verbrauchst mehr.' },
  hitze: { icon: '🥵', name: 'Hitzewelle', hint: 'Alles trocknet aus: Du wirst viel durstiger. Ein Brunnen hilft.' },
};
export const PERKS = {
  holz: { name: 'Holzfäller', info: '+1 Holz pro Baum und Rang' }, sammler: { name: 'Spürnase', info: 'Fundstücke und Teile häufiger' },
  packer: { name: 'Lastenträger', info: '+8 Gepäck pro Rang' }, zaeh: { name: 'Zäh', info: 'Schutz verbraucht sich 12 % langsamer' },
  gruen: { name: 'Grüner Daumen', info: '+1 Ertrag pro Ernte' }, spar: { name: 'Genügsam', info: 'Hunger und Durst sinken 10 % langsamer' },
  stark: { name: 'Ausdauer', info: '+12 maximale Kraft' },
};
const perk = k => S.perks[k] || 0;
function rollWeather() { const r = rand(); if (S.day < 3) return 'klar'; return r < .5 ? 'klar' : r < .66 ? 'regen' : r < .78 ? 'sturm' : r < .9 ? 'frost' : 'hitze'; }
export function choosePerk(k) { if (S.points < 1 || !S.choices.includes(k)) return; S.points--; S.perks[k] = perk(k) + 1; S.choices = S.points ? draw3() : []; say(`⭐ ${PERKS[k].name} Rang ${S.perks[k]}`); }
function draw3() { const l = Object.keys(PERKS).filter(k => !((k === 'zaeh' || k === 'spar') && perk(k) >= 5)), out = []; while (out.length < 3) out.push(...l.splice(rnd(l.length), 1)); return out; }

export const RELICS = ['Kaffeekanne', 'Familienfoto', 'Schallplatte', 'Kinderbuch', 'Wecker', 'Fahrradklingel', 'Gitarre', 'Schachspiel', 'Postkarte', 'Teddybär', 'Armbanduhr', 'Kochbuch', 'Fußball', 'Kamera', 'Globus', 'Geburtstagskerze', 'Hausschlüssel', 'Lesebrille', 'Skizzenheft', 'Spieluhr'];

// ---------- Stand ----------
export let S;
export function reset(seed = rnd(1e6)) {
  S = { v: 2, seed, tiles: {}, b: {}, day: 1, durst: 80, hunger: 80, kraft: 100, schutz: 100, out: false, stage: 1, xp: 0, tool: 1, wear: {}, gear: {}, inv: Object.fromEntries(Object.keys(MAT).map(k => [k, 0])), bag: {}, research: {}, relics: [], people: [], perks: {}, points: 0, choices: [], weather: 'klar', forecast: 'klar', today: {}, streak: 0, ms: {}, task: null, offer: null, n: {}, rebuild: 1 };
  Object.assign(S.inv, { holz: 4, wasser: 2, knollen: 3 });
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) Object.assign(tile(x, z), { o: true, t: null });
  tile(-1, -1).t = 'box'; tile(1, -1).t = 'dead'; tile(-1, 1).t = 'pond'; tile(1, 1).t = 'bush';
  Object.assign(tile(0, -2), { t: 'car' }); Object.assign(tile(2, 0), { t: 'tree' });
}
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { say('Speichern nicht möglich.'); } };
export function load() { try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; } if (S?.v !== 2) { reset(); return false; } return true; }

export const key = (x, z) => x + ',' + z;
export const xz = k => k.split(',').map(Number);
export const dist = (x, z) => Math.max(Math.abs(x), Math.abs(z));
const hash = (x, z, n) => { const s = Math.sin(x * 127.1 + z * 311.7 + n * 74.7 + S.seed * .013) * 43758.5453; return s - Math.floor(s); };
export function hazards(x, z) {
  const d = dist(x, z); if (d <= 3) return [];
  const main = Math.abs(x) > Math.abs(z) ? (x > 0 ? 'hitze' : 'sturm') : (z > 0 ? 'gift' : 'kalt');
  const list = [main];
  if (d >= 10 && hash(x >> 1, z >> 1, 5) < .4) list.push('strahlung');
  if (d >= 16 && hash(x >> 1, z >> 1, 6) < .4) list.push(main === 'kalt' || main === 'gift' ? 'sturm' : 'gift');
  return list;
}
export const danger = (x, z) => 1 + Math.floor(Math.max(0, dist(x, z) - 4) / 5);
function generate(x, z) {
  const d = dist(x, z), r = hash(x, z, 1);
  const pool = ['tree', 'tree', 'dead', 'rock', 'rock', 'car', 'box', 'bin', 'bush', 'bush', 'pond', null, null, null];
  if (d >= 3) pool.push('grove', 'ruin', 'boulder', 'car');
  if (d >= 6) pool.push('cargo', 'cargo', 'ruin', 'boulder');
  if (d >= 9) pool.push('tower', 'cargo');
  return { o: false, t: pool[Math.floor(r * pool.length)] };
}
export const tile = (x, z) => S.tiles[key(x, z)] || (S.tiles[key(x, z)] = generate(x, z));
export const peek = (x, z) => S.tiles[key(x, z)] || generate(x, z);
export const near = (x, z) => [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]];
export const reachable = (x, z) => near(x, z).some(([a, c]) => peek(a, c).o);
export const unsafe = (x, z) => hazards(x, z).length > 0 && !peek(x, z).healed;

export const count = k => Object.values(S.b).filter(o => o.k === k).length;
export const has = k => count(k) > 0;
export const level = () => Math.floor(Math.sqrt(S.xp / 30)) + 1;
export const comfort = () => Math.floor(Object.values(S.b).reduce((s, o) => s + (BUILD[o.k].comfort || 0), 0) + S.relics.length * 3);
export const maxKraft = () => 100 + (has('haus') ? 20 : 0) + Math.min(40, comfort()) + (level() - 1) * 2 + perk('stark') * 12;
export const bagCap = () => 24 + (S.gear.sack || 0) * 10 + count('lager') * 8 + perk('packer') * 8;
export const bagSize = () => Object.values(S.bag).reduce((a, c) => a + c, 0);
export const can = c => Object.entries(c).every(([k, v]) => S.inv[k] >= v);
const pay = c => { for (const k in c) S.inv[k] -= c[k]; };
const add = (k, n = 1) => { S.n[k] = (S.n[k] || 0) + n; };
function xp(n) { const l = level(); S.xp += n; if (level() > l) { S.points += level() - l; if (!S.choices.length) S.choices = draw3(); say(`⬆️ Erfahrung Stufe ${level()}: Wähle eine Fähigkeit!`); S.kraft = maxKraft(); } }
// Unterwegs landet Beute im Gepäck, zu Hause direkt im Vorrat
function gain(k, n) {
  if (S.out) { n = Math.min(n, bagCap() - bagSize()); if (n <= 0) return say('🎒 Gepäck voll – geh heim!'); S.bag[k] = (S.bag[k] || 0) + n; }
  else S.inv[k] += n;
  say(`+${n} ${MAT[k]}`);
}

// ---------- Kraft, Hunger, Durst ----------
function spend(kraft) {
  const f = 1 - perk('spar') * .1;
  S.kraft = Math.max(0, S.kraft - kraft); S.durst = Math.max(0, S.durst - kraft * .4 * f); S.hunger = Math.max(0, S.hunger - kraft * .27 * f);
  if (!S.durst || !S.hunger) collapse(!S.durst ? 'verdurstet fast' : 'brichst vor Hunger zusammen');
}
function collapse(why) {
  say(`💫 Du ${why}. Beute verloren.`); S.bag = {}; S.out = false; S.schutz = 100;
  for (const k of ['holz', 'stein', 'schrott']) S.inv[k] = Math.ceil(S.inv[k] * .8);
  S.durst = Math.max(S.durst, 35); S.hunger = Math.max(S.hunger, 35); add('collapse'); night();
}
export const pillCost = { probe: 2, heil: 2, wasser: 1 };
export function makePill() { if (!has('forschung') || !can(pillCost)) return; pay(pillCost); S.inv.jod++; spend(3); say('💊 Jodtablette hergestellt.'); }
export function takePill() { if (S.pill || S.inv.jod < 1) return; S.inv.jod--; S.pill = true; say('💊 Geschützt gegen Strahlung bis zum Schlafen.'); }
export function home() {
  for (const k in S.bag) S.inv[k] += S.bag[k];
  if (bagSize()) { add('trips'); say(`🏠 ${bagSize()} Teile sicher verstaut.`); xp(Math.ceil(bagSize() / 3)); }
  S.bag = {}; S.out = false; S.schutz = 100;
}

// ---------- Schutz ----------
export const protection = h => Object.values(S.wear).reduce((s, k) => s + (GEAR[k]?.haz.includes(h) ? S.gear[k] : 0), h === 'strahlung' && S.pill ? 4 : 0);
export function exposure(x, z) {
  if (!unsafe(x, z)) return { drain: 0, blocked: null };
  const need = danger(x, z); let drain = 0, blocked = null;
  for (const h of hazards(x, z)) { const p = protection(h); if (p < need - 1 || (p < 1 && h !== 'strahlung')) blocked = blocked || h; drain += p >= need ? 3 : 14; }
  return { drain, blocked, need };
}
function venture(x, z) {
  const e = exposure(x, z);
  if (e.blocked) { say(`${HAZ[e.blocked].icon} ${HAZ[e.blocked].name}: Dafür brauchst du Schutz Stufe ${Math.max(1, e.need - 1)}.`); return false; }
  if (!e.drain) { if (S.out) home(); return true; }
  S.out = true; S.schutz -= Math.ceil(e.drain * (1 - perk('zaeh') * .12));
  if (S.schutz <= 0) { collapse('verlierst draußen das Bewusstsein'); return false; }
  return true;
}
export function wear(slot, k) {
  if (S.out) return say('Umziehen kannst du dich nur zu Hause.');
  if (S.wear[slot] === k) delete S.wear[slot]; else S.wear[slot] = k;
}

// ---------- Handeln in der Welt ----------
export const toolNeed = (x, z, t) => Math.max(THINGS[t].tier || 1, 1 + Math.floor(Math.max(0, dist(x, z) - 3) / 5));
export const hitsLeft = (x, z) => { const t = tile(x, z); return Math.max(1, THINGS[t.t].hp - (S.tool - toolNeed(x, z, t.t))) - (t.hit || 0); };
export const tired = () => S.kraft < 4;
export function reveal(x, z) {
  const t = tile(x, z);
  if (t.o || !reachable(x, z)) return false;
  if (tired()) { say('Du bist erschöpft. Schlaf dich aus.'); return false; }
  if (!venture(x, z)) return false;
  t.o = true; spend(5); add('frei'); xp(3 + Math.floor(dist(x, z) / 3)); S.n.far = Math.max(S.n.far || 0, dist(x, z));
  if (t.t) say(`Entdeckt: ${THINGS[t.t].name}`);
  return true;
}
export function work(x, z) {
  const t = tile(x, z), o = THINGS[t.t];
  if (!t.o || !o) return false;
  if (tired()) { say('Du bist erschöpft. Schlaf dich aus.'); return false; }
  if (!o.water && S.tool < toolNeed(x, z, t.t)) { say(`🔒 Du brauchst: ${toolName(toolNeed(x, z, t.t))}`); return false; }
  if (!venture(x, z)) return false;
  if (o.water) { gain('dreck', 2); add('schoepfen'); spend(4); return 'water'; }
  if (S.out && bagSize() >= bagCap()) { say('🎒 Gepäck voll – geh heim!'); return false; }
  t.hit = (t.hit || 0) + 1; spend(4);
  if (t.hit < Math.max(1, o.hp - (S.tool - toolNeed(x, z, t.t)))) return 'hit';
  const d = dist(x, z), bonus = 1 + Math.max(0, d - 3) * .06 + (rand() < .08 ? 1 : 0);
  for (const k in o.give) gain(k, Math.max(1, Math.round(o.give[k] * bonus)) + (k === 'holz' ? perk('holz') : 0));
  if (d >= 4 && rand() < .25) gain('probe', 1);
  if (d >= 4 && ['car', 'ruin', 'bin', 'box'].includes(t.t) && rand() < .35 + perk('sammler') * .1) gain('teile', 1);
  if (['box', 'car', 'ruin', 'cargo', 'tower', 'bin'].includes(t.t) && rand() < .08 + d * .008 + perk('sammler') * .03 && S.relics.length < RELICS.length) { const r = pick(RELICS.filter(r => !S.relics.includes(r))); S.relics.push(r); say(`✨ Fundstück: ${r}`); xp(25); }
  if (t.t === 'box') add('box');
  if (d >= 3 && rand() < .035 + perk('sammler') * .01) { say('🎁 Ein vergrabenes Vorratslager!'); for (const k of ['holz', 'stein', 'schrott', 'stoff']) gain(k, 6 + d); gain('teile', 2 + Math.floor(d / 4)); gain('probe', 2); add('jackpot'); xp(40); }
  t.t = null; t.hit = 0; add('cleared'); xp(4);
  return 'done';
}
export function fill(x, z) { if (!can({ stein: 2 })) return say('Zum Zuschütten brauchst du 2 Stein.'); pay({ stein: 2 }); tile(x, z).t = null; spend(5); }
export function heal(x, z) {
  const t = tile(x, z), h = hazards(x, z);
  if (!t.o || t.healed || !h.length || t.t) return false;
  const missing = h.find(a => !S.research['heil_' + a]);
  if (missing) return say(`Erforsche zuerst: ${HEAL[missing]}`), false;
  if (S.inv.heil < h.length) return say(`Du brauchst ${h.length} Heilsaat.`), false;
  if (!venture(x, z)) return false;
  S.inv.heil -= h.length; t.healed = true; spend(4); add('healed'); xp(8 + h.length * 4); return true;
}

// ---------- Bauen ----------
export const buildable = (x, z) => { const t = peek(x, z); return t.o && !t.t && !S.b[key(x, z)] && !unsafe(x, z) && !(x === 0 && z === 0); };
export function build(x, z, k) {
  const o = BUILD[k];
  if (!buildable(x, z) || S.stage < o.stage || !can(o.cost)) return false;
  if (S.out) home();
  pay(o.cost); S.b[key(x, z)] = { k, r: 0 }; spend(6); add('built'); xp(5); return true;
}
export const rotate = id => { S.b[id].r = (S.b[id].r + 1) % 4; };
export function demolish(id) { const o = BUILD[S.b[id].k]; for (const k in o.cost) S.inv[k] += Math.floor(o.cost[k] / 2); delete S.b[id]; }
export function move(from, x, z) { if (!buildable(x, z)) return false; S.b[key(x, z)] = S.b[from]; delete S.b[from]; return true; }

// ---------- Versorgung ----------
export function drink() { if (S.inv.wasser < 1) return say('Kein sauberes Wasser. Koch trübes Wasser am Feuer ab.'); S.inv.wasser--; S.durst = Math.min(100, S.durst + 40); add('drink'); S.today.drink = true; }
export function eat(k = Object.keys(FOOD).find(k => S.inv[k] > 0)) { if (!k || S.inv[k] < 1) return say('Nichts zu essen. Such Sträucher oder ernte Beete.'); S.inv[k]--; S.hunger = Math.min(100, S.hunger + FOOD[k].hunger); S.durst = Math.min(100, S.durst + FOOD[k].durst); }
export const boilCost = { dreck: 2, holz: 1 };
export function boil() { if (!can(boilCost)) return; pay(boilCost); S.inv.wasser += 2; add('boil'); spend(2); }
export const stewCost = { knollen: 2, wasser: 1, holz: 1 };
export function stew() { if (!can(stewCost)) return; pay(stewCost); S.hunger = 100; S.durst = Math.min(100, S.durst + 20); S.kraft = Math.min(maxKraft(), S.kraft + 30); add('meals'); S.today.meal = true; xp(5); say('🍲 Warmer Eintopf!'); }
export const feastCost = { knollen: 2, kohl: 1, beeren: 1, wasser: 1 };
export function feast() { if (!can(feastCost)) return; pay(feastCost); S.hunger = 100; S.durst = 100; S.kraft = maxKraft() + 30; add('meals'); add('feasts'); S.today.meal = true; xp(20); say('🍽️ Ein Festessen wie früher!'); }
export const CROPS = { knollen: { name: 'Knollen', days: 2, n: 3 }, kohl: { name: 'Kohl', days: 3, n: 3, research: 'kohl' }, beeren: { name: 'Beeren', days: 3, n: 4, research: 'beeren' } };
const water = () => S.inv.dreck ? 'dreck' : 'wasser';
export function plant(id, c) { if (!S.inv.saat || !(S.inv.dreck || S.inv.wasser)) return say('Du brauchst 1 Saat und 1 Wasser.'); S.inv.saat--; S.inv[water()]--; Object.assign(S.b[id], { c, g: 0, wet: true }); spend(4); add('planted'); }
export function pour(id) { if (!(S.inv.dreck || S.inv.wasser)) return say('Kein Wasser.'); S.inv[water()]--; S.b[id].wet = true; spend(2); }
export const ripe = o => o.c && o.g >= CROPS[o.c].days;
export function harvest(id) {
  const o = S.b[id]; if (!ripe(o)) return;
  const n = CROPS[o.c].n + (S.research['sorte_' + o.c] || 0) + (rand() < .2 ? 1 : 0) + perk('gruen');
  S.inv[o.c] += n; S.inv.saat += 1 + (rand() < .5 ? 1 : 0); say(`+${n} ${MAT[o.c]}`); delete o.c; delete o.g; spend(3); add('harvest'); xp(6);
}
export function seeds() { if (!can({ knollen: 1 })) return; pay({ knollen: 1 }); S.inv.saat += 2; }

// ---------- Werkzeug, Kleidung, Forschung ----------
export function toolCost() {
  const n = S.tool;
  if (n === 1) return { holz: 10, stein: 6 };
  if (n === 2) return { holz: 20, stein: 18, schrott: 14 };
  if (n === 3) return { schrott: 40, stein: 30, teile: 6 };
  const f = 1.65 ** (n - 4);
  return { schrott: Math.round(60 * f), stein: Math.round(50 * f), teile: Math.round(16 * f), probe: Math.round(6 * f) };
}
export function upgradeTool() { const c = toolCost(); if (!has('werkbank') || !can(c)) return; pay(c); S.tool++; spend(8); xp(30); say(`🛠️ Neues Werkzeug: ${toolName(S.tool)}`); }
export function gearCost(k) { const l = S.gear[k] || 0, c = Object.fromEntries(Object.entries(GEAR[k].cost).map(([m, v]) => [m, Math.round(v * 1.6 ** l)])); if (l) c.teile = (c.teile || 0) + 2 * l; if (l > 1) c.probe = l; return c; }
export function craft(k) { const c = gearCost(k); if (!has('werkbank') || !can(c)) return; pay(c); S.gear[k] = (S.gear[k] || 0) + 1; spend(6); xp(20); say(`🧰 ${GEAR[k].name} Stufe ${S.gear[k]}`); if (!S.out && !S.wear[GEAR[k].slot]) S.wear[GEAR[k].slot] = k; }
export function researchList() {
  const list = Object.keys(HAZ).map(h => ({ id: 'heil_' + h, name: `${HEAL[h]} (heilt ${HAZ[h].name})`, cost: h === 'sturm' || h === 'gift' ? { probe: 2, saat: 2 } : h === 'strahlung' ? { probe: 20, teile: 8 } : { probe: 6, saat: 4 }, done: !!S.research['heil_' + h] }));
  list.push({ id: 'kohl', name: 'Kohl anbauen', cost: { probe: 3, saat: 4 }, done: !!S.research.kohl }, { id: 'beeren', name: 'Beeren anbauen', cost: { probe: 5, saat: 6 }, done: !!S.research.beeren });
  for (const c in CROPS) if (c === 'knollen' || S.research[c]) { const l = S.research['sorte_' + c] || 0; list.push({ id: 'sorte_' + c, name: `Bessere ${CROPS[c].name}-Sorte ${l + 1} (+1 Ertrag)`, cost: { probe: 3 + l * 3, saat: 3 + l * 2 }, done: false }); }
  return list;
}
export function research(id) { const r = researchList().find(r => r.id === id); if (!has('forschung') || !r || r.done || !can(r.cost)) return; pay(r.cost); S.research[id] = (S.research[id] || 0) + 1; add('research'); spend(6); xp(30); say(`🔬 Erforscht: ${r.name}`); }
export const healSeedCost = { saat: 1, dreck: 1 };
export function healSeed() { if (!can(healSeedCost)) return; pay(healSeedCost); S.inv.heil += 2; spend(2); }

// ---------- Ein neuer Tag ----------
export const JOBS = { sammler: 'sammelt Holz und Stein', gaertner: 'gießt und erntet', koch: 'kocht und holt Wasser' };
// Über Nacht treibt Neues an: So gehen dir nahe am Zuhause nie die Rohstoffe aus
function regrow() {
  const spots = [], things = [];
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) {
    const t = peek(x, z); if (!t.o || (x === 0 && z === 0) || S.b[key(x, z)] || unsafe(x, z)) continue;
    if (t.t) things.push(t.t); else spots.push([x, z]);
  }
  const wish = [['bush', 2], ['box', 1], ['dead', 1], ['tree', 1], ['rock', 1], ['car', 1]].filter(([k, n]) => things.filter(t => t === k).length < n).map(w => w[0]);
  for (const k of wish.slice(0, 4)) { if (!spots.length) break; const [x, z] = spots.splice(rnd(spots.length), 1)[0]; tile(x, z).t = k; }
  if (!things.includes('pond') && !has('regen') && !has('brunnen')) S.inv.dreck += 2; // Morgentau
}
// Das angekündigte Wetter schlägt in der Nacht zu
function weatherStrikes(warm) {
  const w = S.forecast, beds = Object.entries(S.b).filter(([, o]) => o.c);
  const glass = Object.entries(S.b).filter(([, o]) => o.k === 'glas').map(([id]) => xz(id));
  if (w === 'regen') { S.inv.dreck += 3 + count('regen') * 2; for (const [, o] of beds) o.wet = true; say('🌧️ Regen: Die Beete sind gegossen.'); }
  if (w === 'sturm') { if (count('zaun') >= 4) say('🌪️ Sturm – deine Zäune haben gehalten!'); else if (beds.length) { const [, o] = pick(beds); delete o.c; delete o.g; say('🌪️ Sturm! Ein Beet ist verwüstet.'); } }
  if (w === 'frost') { if (warm) say('❄️ Frost – der Ofen hält euch warm.'); else { let lost = 0; for (const [id, o] of beds) { const [x, z] = xz(id); if (!glass.some(([a, c]) => dist(a - x, c - z) <= 1) && lost < 2) { delete o.c; delete o.g; lost++; } } S.durst = Math.max(8, S.durst - 8); S.hunger = Math.max(8, S.hunger - 14); say(lost ? `❄️ Frost! ${lost} Beet(e) erfroren.` : '❄️ Eine eiskalte Nacht.'); } }
  if (w === 'hitze') { S.durst = Math.max(8, S.durst - (has('brunnen') ? 8 : 25)); for (const [, o] of beds) o.wet = false; say('🥵 Hitzewelle: Die Beete sind ausgetrocknet.'); }
}
export function night() {
  if (S.out) home();
  const bed = has('haus') ? 2 : has('bett') ? 1 : 0, warm = has('ofen');
  if (S.today.drink && S.today.meal && bed) {
    S.streak++; add('routine'); const bonus = Math.min(10, S.streak);
    S.inv.saat += 1; S.inv.stoff += Math.ceil(bonus / 2); S.inv.holz += bonus; xp(10 + bonus * 3);
    say(`🏡 Ein guter Tag! Alltag ×${S.streak}: +${bonus} Holz, +${Math.ceil(bonus / 2)} Stoff, +1 Saat`);
  } else if (S.streak) { say('Die Routine ist gerissen.'); S.streak = 0; }
  S.today = {}; S.pill = false;
  S.day++; S.kraft = bed ? maxKraft() : 70;
  const cook = S.people.includes('koch');
  S.durst = Math.max(8, S.durst - (cook ? 4 : warm ? 8 : bed ? 12 : 20)); S.hunger = Math.max(8, S.hunger - (cook ? 3 : warm ? 7 : bed ? 10 : 18));
  S.inv.dreck += count('regen') * 2; S.inv.wasser += count('brunnen') * 3; S.inv.probe += count('wind');
  const glass = Object.entries(S.b).filter(([, o]) => o.k === 'glas').map(([id]) => xz(id));
  for (const [id, o] of Object.entries(S.b)) if (o.c) { const [x, z] = xz(id); if (o.wet || glass.some(([a, c]) => dist(a - x, c - z) <= 1)) o.g++; o.wet = false; }
  if (S.people.includes('gaertner')) for (const [id, o] of Object.entries(S.b)) if (o.k === 'beet' && o.c) { if (ripe(o)) { const c = o.c; harvest(id); S.kraft = bed ? maxKraft() : 70; if (S.inv.saat) { S.inv.saat--; Object.assign(o, { c, g: 0 }); } } o.wet = true; }
  if (S.people.includes('sammler')) { S.inv.holz += 6; S.inv.stein += 4; S.inv.schrott += 2; }
  if (cook) S.inv.wasser += 2;
  weatherStrikes(warm);
  S.weather = S.forecast; S.forecast = rollWeather();
  S.offer = S.day >= 3 && rand() < .35 ? makeOffer() : null;
  if (S.offer) say('🧳 Ein Händler wartet an deiner Luke.');
  if (has('funk') && S.people.length < Math.min(3, count('huette'))) { const j = Object.keys(JOBS).find(j => !S.people.includes(j)); S.people.push(j); say(`🧍 Jemand hat deinen Funk gehört und ${JOBS[j]} jetzt für dich!`); xp(50); }
  S.schutz = 100; regrow(); checkStage();
}
function makeOffer() {
  const give = pick(['holz', 'stein', 'schrott']), get = pick(['teile', 'probe', 'saat', 'stoff']);
  return { give: { [give]: 10 + rnd(10) }, get: { [get]: 2 + rnd(3) } };
}
export function trade() { const o = S.offer; if (!o || !can(o.give)) return; pay(o.give); for (const k in o.get) S.inv[k] += o.get[k]; S.offer = null; add('trades'); }
// Tagesauftrag: immer einer da, wächst mit dir – für den nächsten kleinen Schritt
export function task() {
  if (!S.task) {
    const kinds = [['cleared', 'Räume Fundorte ab', 5], ['frei', 'Lege Nebelfelder frei', 5], ['harvest', 'Ernte Beete', 2], ['meals', 'Koche Mahlzeiten', 1], ['built', 'Baue etwas', 2]].filter(k => S.stage > 1 || k[0] !== 'meals');
    const [k, name, n] = pick(kinds), need = n + Math.floor(S.stage / 2);
    S.task = { k, name, need, from: S.n[k] || 0, reward: { [pick(S.stage > 1 ? ['teile', 'probe', 'saat', 'stoff'] : ['holz', 'stoff', 'saat'])]: 2 + S.stage } };
  }
  return { ...S.task, have: Math.min(S.task.need, (S.n[S.task.k] || 0) - S.task.from) };
}
export function claimTask() { const t = task(); if (t.have < t.need) return; for (const k in t.reward) S.inv[k] += t.reward[k]; S.task = null; add('tasks'); xp(20 + S.stage * 5); say(`📻 Auftrag erledigt: ${Object.entries(t.reward).map(([k, v]) => `+${v} ${MAT[k]}`).join(', ')}`); }

// ---------- Der Weg zurück zum Alltag ----------
const g = (text, have, need) => ({ text, have, need });
const gearCount = () => Object.keys(S.gear).filter(k => k !== 'sack').length;
export const STAGES = [
  ['Überleben', () => [g('Feuerstelle bauen', count('feuer'), 1), g('Sauberes Wasser abkochen', S.n.boil || 0, 1), g('Erste Ernte einholen', S.n.harvest || 0, 1), g('Schlafzelt bauen', count('bett') + count('haus'), 1)]],
  ['Sicherheit', () => [g('Werkbank bauen', count('werkbank'), 1), g('Windzäune aufstellen', count('zaun'), 4), g('Besseres Werkzeug', S.tool - 1, 1), g('Erste Schutzkleidung', gearCount(), 1), g('Nebelfelder freilegen', S.n.frei || 0, 30), g('Fundorte abräumen', S.n.cleared || 0, 40)]],
  ['Versorgung', () => [g('Forschungstisch bauen', count('forschung'), 1), g('Regensammler aufstellen', count('regen'), 2), g('Krankes Land heilen', S.n.healed || 0, 15), g('Weit hinaus (Entfernung 8)', S.n.far || 0, 8), g('Werkzeug Stufe 3', S.tool, 3), g('Ernten einholen', S.n.harvest || 0, 25)]],
  ['Zuhause', () => [g('Wohnhaus bauen', count('haus'), 1), g('Küche bauen', count('kueche'), 1), g('Gemütlichkeit', comfort(), 65), g('Fundstücke von früher', S.relics.length, 10), g('Festessen kochen', S.n.feasts || 0, 8), g('Tagesaufträge', S.n.tasks || 0, 15), g('Schutzkleidung sammeln', gearCount(), 5), g('Werkzeug Stufe 4', S.tool, 4), g('Gute Alltagstage', S.n.routine || 0, 5)]],
  ['Neuanfang', () => [g('Funkturm bauen', count('funk'), 1), g('Menschen aufnehmen', S.people.length, 3), g('Krankes Land heilen', S.n.healed || 0, 90), g('Weit hinaus (Entfernung 16)', S.n.far || 0, 16), g('Werkzeug Stufe 5', S.tool, 5), g('Fundstücke von früher', S.relics.length, 14)]],
];
export function goals() {
  if (S.stage <= STAGES.length) return [STAGES[S.stage - 1][0], STAGES[S.stage - 1][1]()];
  const r = S.rebuild; // ohne Ende: jede Runde verlangt mehr
  return [`Wiederaufbau ${r}`, [g('Krankes Land heilen', S.n.healed || 0, 90 + 60 * r), g('Weit hinaus', S.n.far || 0, 16 + 3 * r), g('Gemütlichkeit', comfort(), 25 + 15 * r), g('Werkzeugstufe', S.tool, 3 + r), g('Tagesaufträge', S.n.tasks || 0, 10 * r)]];
}
export function checkStage() {
  const [name, list] = goals();
  if (list.some(x => x.have < x.need)) return false;
  if (S.stage <= STAGES.length) S.stage++; else S.rebuild++;
  for (const k of ['holz', 'stein', 'schrott', 'stoff', 'saat']) S.inv[k] += 8;
  S.inv.teile += 3; S.inv.probe += 3; xp(100); say(`🏅 „${name}“ geschafft! Neue Möglichkeiten.`); return true;
}

// Meilensteine ohne Ende: Jedes Ziel wächst, sobald du es abholst
export const MILES = [['cleared', 'Fundorte geräumt', 20], ['frei', 'Felder erkundet', 20], ['harvest', 'Ernten', 10], ['healed', 'Land geheilt', 10], ['built', 'Gebautes', 10], ['routine', 'Gute Alltagstage', 3], ['trips', 'Sicher heimgekehrt', 5], ['meals', 'Warme Mahlzeiten', 5]];
export function mile([k, name, base]) { const step = S.ms[k] || 0; return { k, name, step, have: S.n[k] || 0, need: base * (step + 1) * (step + 2) / 2, reward: { teile: 2 + step, probe: 1 + step } }; }
export function claimMile(k) { const m = mile(MILES.find(x => x[0] === k)); if (m.have < m.need) return; S.ms[k] = m.step + 1; for (const r in m.reward) S.inv[r] += m.reward[r]; xp(30); say(`🏆 ${m.name} – Rang ${S.ms[k]}`); }
