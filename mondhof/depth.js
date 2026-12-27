// Talente, Jahreszeiten, Koch-Experimente, Weltbosse, Endlosturm, Segelschiff: nur Regeln
import * as W from './world.js';
import * as M from './pets.js';
import * as XT from './extras.js';
import { FOLK } from './more.js';

const pickOf = (a, rnd) => a[rnd() * a.length | 0];
const reward = (S, { gold = 0, ore = 0 }) => {
  const s = season(S);
  if (s.id === 'herbst') gold = Math.round(gold * 1.3);
  if (s.id === 'winter') ore *= 2;
  S.gold += gold; S.ore = (S.ore || 0) + ore; return { gold, ore };
};

// ---------- Jahreszeiten: wechseln alle 7 Spieltage ----------
export const SEASONS = [
  { id: 'fruehling', name: 'Frühling', icon: '🌸', els: ['natur', 'licht'], info: 'Jede Ernte bringt 1 mehr.' },
  { id: 'sommer', name: 'Sommer', icon: '☀️', els: ['feuer', 'blitz'], info: 'Jeder Fang beim Angeln bringt 1 Fisch mehr.' },
  { id: 'herbst', name: 'Herbst', icon: '🍂', els: ['stein', 'schatten'], info: 'Weltbosse, Turm und Schatzinseln geben 30 % mehr Gold.' },
  { id: 'winter', name: 'Winter', icon: '❄️', els: ['eis', 'wasser'], info: 'Weltbosse, Turm und Schatzinseln geben doppelten Mondstaub.' },
];
export const season = S => SEASONS[Math.floor((Math.max(1, S.day) - 1) / 7) % 4];
export const seasonLeft = S => 7 - (Math.max(1, S.day) - 1) % 7;

// ---------- Talente: an vier Stufen eine von zwei ----------
export const TALENTS = [
  { at: 5, pick: [['Zäh', '+15 % Leben'], ['Wild', '+12 % Angriff']] },
  { at: 10, pick: [['Elementkraft', 'Eigene Kugeln +20 %'], ['Vielseitig', 'Fremde Kugeln +20 %']] },
  { at: 15, pick: [['Dickes Fell', 'Erleidet 15 % weniger Schaden'], ['Lebenssog', 'Heilt 10 % des Schadens']] },
  { at: 20, pick: [['Entfesselt', 'Entfesselungen +35 %'], ['Vorhut', 'Startet jeden Kampf mit Schild']] },
];
export function choose(S, id, tier, side) {
  const p = S.pets[id]; if (!p || p.lvl < TALENTS[tier].at) return false;
  p.tal = { ...p.tal, [tier]: side }; return true;
}
export const openTalents = p => TALENTS.filter((t, i) => p.lvl >= t.at && p.tal?.[i] === undefined).length;

// ---------- Koch-Experimente: drei Zutaten ----------
export const INGREDIENTS = ['sonne', 'mohn', 'mond', 'kristall', 'fisch', 'kraut'];
export const RECIPES = [
  { need: ['sonne', 'sonne', 'kraut'], name: 'Gartensuppe', info: 'Team +30 Erfahrung', fx: { xp: 30 } },
  { need: ['sonne', 'mohn', 'fisch'], name: 'Fischeintopf', info: '+120 Gold', fx: { gold: 120 } },
  { need: ['fisch', 'fisch', 'kraut'], name: 'Räucherfisch', info: '+6 Fangsteine', fx: { stones: 6 } },
  { need: ['mohn', 'mohn', 'kraut'], name: 'Mohnbrot', info: 'Team +55 Erfahrung', fx: { xp: 55 } },
  { need: ['mond', 'kraut', 'kraut'], name: 'Mondtee', info: '+4 Mondstaub', fx: { ore: 4 } },
  { need: ['mond', 'mohn', 'sonne'], name: 'Sternenkompott', info: '+3 Saat jeder Sorte', fx: { seeds: 3 } },
  { need: ['mond', 'fisch', 'fisch'], name: 'Gezeitenrolle', info: 'Team +90 Erfahrung', fx: { xp: 90 } },
  { need: ['mond', 'mond', 'sonne'], name: 'Traumkuchen', info: '+350 Gold', fx: { gold: 350 } },
  { need: ['kristall', 'mond', 'kraut'], name: 'Kristallelixier', info: '+10 Mondstaub', fx: { ore: 10 } },
  { need: ['kristall', 'fisch', 'mohn'], name: 'Königsplatte', info: 'Team +150 Erfahrung', fx: { xp: 150 } },
  { need: ['kristall', 'kristall', 'mond'], name: 'Mondtorte', info: '+1 Meisterkristall', fx: { crystals: 1 } },
  { need: ['kraut', 'kraut', 'kraut'], name: 'Kräuterquark', info: '+15 Kräutergold', fx: { gold: 15 } },
];
export const stockOf = (S, k) => k === 'fisch' || k === 'kraut' ? S.mats[k] || 0 : S.crops[k] || 0;
const key = l => [...l].sort().join();
export function experiment(S, list) {
  const need = {}; for (const k of list) need[k] = (need[k] || 0) + 1;
  if (list.length !== 3 || Object.entries(need).some(([k, n]) => stockOf(S, k) < n)) return null;
  for (const [k, n] of Object.entries(need)) { if (k === 'fisch' || k === 'kraut') S.mats[k] -= n; else S.crops[k] -= n; }
  const i = RECIPES.findIndex(r => key(r.need) === key(list)), r = RECIPES[i] || { name: 'Pampe', info: 'Team +4 Erfahrung', fx: { xp: 4 } };
  S.recipes ||= {}; const fresh = i >= 0 && !S.recipes[i]; if (fresh) { S.recipes[i] = 1; S.gold += 80; }
  const f = r.fx;
  if (f.xp) for (const id of S.team) M.giveXp(S, id, f.xp);
  if (f.gold) S.gold += f.gold; if (f.stones) S.stones += f.stones; if (f.ore) S.ore = (S.ore || 0) + f.ore; if (f.crystals) S.crystals += f.crystals;
  if (f.seeds) for (const k in S.seeds) S.seeds[k] += f.seeds;
  return { ...r, fresh };
}

// ---------- Kämpfe mit festen Gegnern ----------
const foeFighter = (id, lvl, hpMul = 1) => { const f = W.fighter(id, { lvl, master: lvl >= 25 }); f.max = f.hp = Math.round(f.max * hpMul); return f; };
const fight = (S, match, foes, rnd, heal) => W.field({ floor: 9, match, mine: S.team.map(i => W.fighter(i, S.pets[i])), foes, a: 0, b: 0, heal, events: [], over: null }, rnd);

export const BOSSES = [
  { name: 'Der Wurzelkönig', need: 0, lvl: 12, phases: ['sprossi', 'wuehli', 'pieps'] },
  { name: 'Die Sturmmutter', need: 1, lvl: 20, phases: ['eulin', 'okto', 'schuppi'] },
  { name: 'Der Glutkoloss', need: 2, lvl: 28, phases: ['zyklo', 'drako', 'larvi'] },
  { name: 'Der Schattenmond', need: 3, lvl: 38, phases: ['geistel', 'herzel', 'glubsch'] },
];
export const bossOpen = (S, i) => (S.cleared[BOSSES[i].need] || 0) > 0;
export const startBoss = (S, i, rnd = Math.random) => ({ ...fight(S, 'boss', BOSSES[i].phases.map(id => foeFighter(id, BOSSES[i].lvl, 2.2)), rnd, 3), boss: i });
export function finishBoss(S, B, rnd = Math.random) {
  if (B.over !== 'won') return { won: false };
  S.bossKills ||= {}; const i = B.boss, first = !S.bossKills[i]; S.bossKills[i] = (S.bossKills[i] || 0) + 1;
  const got = reward(S, { gold: (first ? 800 : 200) * (i + 1), ore: (first ? 12 : 4) + i * 2 });
  for (const id of S.team) M.giveXp(S, id, 40 + 30 * i);
  const item = XT.drop(S, 2 + i * 2, first ? .9 : .25, rnd);
  return { won: true, first, ...got, item, xp: 40 + 30 * i };
}

// ---------- Endlosturm: Leben bleibt, alle 5 Etagen volle Heilung ----------
export function towerRun(S) { S.tower ||= { best: 0, run: null }; return S.tower.run; }
export function towerStart(S) { towerRun(S); S.tower.run = { floor: 1, hp: {}, heal: 2 }; }
export function towerFight(S, rnd = Math.random) {
  const R = towerRun(S), pool = Object.values(M.SPECIES).filter(s => !s.legend), boss = R.floor % 5 === 0;
  const B = fight(S, 'tower', [foeFighter(pickOf(pool, rnd).id, 2 + R.floor * 2, boss ? 2 : 1)], rnd, R.heal);
  for (const f of B.mine) if (R.hp[f.id] !== undefined) f.hp = Math.min(f.max, Math.round(f.max * R.hp[f.id]));
  B.a = Math.max(0, B.mine.findIndex(f => f.hp > 0)); return B;
}
export function towerEnd(S, B, rnd = Math.random) {
  const R = towerRun(S);
  if (!R) return { won: false, floor: 0 };
  if (B.over !== 'won') { const floor = R.floor; S.tower.run = null; return { won: false, floor }; }
  const floor = R.floor, boss = floor % 5 === 0;
  for (const f of B.mine) R.hp[f.id] = f.hp / f.max; R.heal = B.heal;
  const got = reward(S, { gold: 20 + floor * 12, ore: boss ? 3 + (floor / 5 | 0) : 0 });
  for (const id of S.team) M.giveXp(S, id, 8 + floor * 2);
  const item = boss ? XT.drop(S, 1 + floor / 4, .1, rnd) : null;
  if (boss) { R.hp = {}; R.heal = 2; }
  S.tower.best = Math.max(S.tower.best, floor); R.floor++;
  return { won: true, floor, boss, ...got, item };
}

// ---------- Segelschiff: auf jeder Insel liegt eine Truhe, die Grabungen weisen den Weg ----------
export const SHIP = [{ holz: 60, kraut: 30 }, { holz: 80, stein: 40, kupfer: 20 }, { silber: 30, eis: 30, geisterholz: 10 }];
export const VOYAGE = 5;
export const SIDE = 5;
export const digsFor = S => 5 + (S.ship || 0);
export function buildShip(S) { const c = SHIP[S.ship || 0]; if (!c || !W.pay(S, c)) return false; S.ship = (S.ship || 0) + 1; return true; }
const ISLES = [['Kokos', 'Muschel', 'Nebel', 'Korallen', 'Möwen', 'Piraten', 'Mond', 'Krabben'], ['insel', 'riff', 'atoll', 'bucht', 'fels']];
export function sail(S, rnd = Math.random) {
  if (!S.ship || (S.crops.sonne || 0) < VOYAGE) return false;
  S.crops.sonne -= VOYAGE;
  const cells = Array.from({ length: SIDE * SIDE }, () => ({ open: false, k: pickOf(['gold', 'gold', 'sand', 'sand', 'sand', 'mats', 'mats', 'ore', 'falle'], rnd) }));
  const chest = rnd() * cells.length | 0; cells[chest].k = 'truhe';
  S.isle = { name: pickOf(ISLES[0], rnd) + pickOf(ISLES[1], rnd), cells, chest, digs: digsFor(S), log: 'Irgendwo liegt eine Truhe. Die Zahlen sagen, wie viele Schritte es noch sind.', done: false };
  return true;
}
export const steps = (a, b) => Math.abs(a % SIDE - b % SIDE) + Math.abs((a / SIDE | 0) - (b / SIDE | 0));
const LOOT_MATS = ['holz', 'kraut', 'stein', 'kupfer', 'eis', 'silber', 'obsidian', 'glut'];
export function dig(S, i, rnd = Math.random) {
  const I = S.isle, c = I?.cells[i]; if (!c || c.open || I.done || I.digs <= 0) return null;
  c.open = true; I.digs--; c.d = steps(i, I.chest);
  if (c.k === 'gold') I.log = `+${reward(S, { gold: 40 + 30 * S.ship + (rnd() * 60 | 0) }).gold} Gold`;
  else if (c.k === 'ore') I.log = `+${reward(S, { ore: S.ship }).ore} Mondstaub`;
  else if (c.k === 'mats') { const k = pickOf(LOOT_MATS.slice(0, 2 + S.ship * 2), rnd), n = 6 + (rnd() * 8 | 0); S.mats[k] = (S.mats[k] || 0) + n; I.log = `+${n} ${W.MATS[k].name}`; }
  else if (c.k === 'falle') { I.digs = Math.max(0, I.digs - 1); I.log = 'Eine Krabbe zwickt dich: eine Grabung weniger.'; }
  else if (c.k === 'truhe') {
    I.done = true; const got = reward(S, { gold: 250 * S.ship, ore: 3 * S.ship }), item = XT.drop(S, 1 + S.ship * 2, .15 * S.ship, rnd);
    S.chests = (S.chests || 0) + 1; I.log = `Die Truhe! +${got.gold} Gold, +${got.ore} Mondstaub${item ? ` und ${item.name} (${XT.RARITY[item.rar].name})` : ''}`;
  } else I.log = 'Nur Sand.';
  if (I.digs <= 0 && !I.done) { I.done = true; I.log += ' Die Flut kommt, du musst zurück.'; }
  return c;
}

// ---------- Dorfbewohner: Geschichten und Geschenke bei 1, 3 und 5 Herzen ----------
export const STORIES = {
  heiler: ['„Ich habe als Kind einen verletzten Mondling gefunden. Seitdem sammle ich Kräuter.“', '„Er ist eines Nachts zum Mond zurück. Ich warte immer noch auf ihn.“', '„Du erinnerst mich an ihn. Nimm das, es hat mir Glück gebracht.“'],
  haendler: ['„Ich war mal Seefahrer. Frag nicht, warum ich jetzt Holz verkaufe.“', '„Mein Schiff liegt auf irgendeinem Riff. Mit der ganzen Ladung.“', '„Für Freunde habe ich etwas zurückgelegt. Das letzte Stück von damals.“'],
  gaertnerin: ['„Pflanzen hören zu. Menschen selten.“', '„Meine erste Mondblume blühte, als mein Bruder heimkam.“', '„Du hast Geduld wie ein Gärtner. Das hier ist für dich.“'],
  schmied: ['„Stahl verzeiht nichts. Ich auch nicht. Meistens.“', '„Mein Meister hat mich rausgeworfen. Er hatte recht.“', '„Das ist mein Meisterstück. Trag es, sonst verstaubt es.“'],
  forscher: ['„Wusstest du, dass Mondlinge im Schlaf summen?“', '„Ich glaube, der Mond antwortet ihnen. Ich kann es nur nicht beweisen.“', '„Du hast mir beim Beweisen geholfen. Als Dank, aus meiner Sammlung.“'],
};
export const GIFT_AT = [1, 3, 5];
export function claimStory(S, k, rnd = Math.random) {
  const v = S.village[k]; if (!v || !FOLK[k]) return null;
  const n = v.told || 0; if (n >= GIFT_AT.length || v.hearts < GIFT_AT[n]) return null;
  v.told = n + 1;
  if (n === 0) { S.gold += 150; return { text: '+150 Gold' }; }
  if (n === 1) { S.ore = (S.ore || 0) + 10; return { text: '+10 Mondstaub' }; }
  const item = XT.drop(S, 7, 1, rnd); if (!item) { S.gold += 1000; return { text: '+1000 Gold' }; }
  return { text: `${item.name} (${XT.RARITY[item.rar].name})` };
}

// ---------- Aufgaben: Mondlinge, die nicht im Team sind, sammeln nebenher ein wenig (höchstens 8 Stunden) ----------
export const CAP = 8;
export const JOBS = {
  garten: { name: 'Gärtnern', icon: '🌱', fit: ['natur', 'wasser', 'licht'], rate: .7, what: 'Ernte' },
  mine: { name: 'Bergwerk', icon: '⛏️', fit: ['stein', 'feuer', 'blitz'], rate: 1, what: 'Rohstoffe' },
  angeln: { name: 'Angeln', icon: '🎣', fit: ['wasser', 'eis'], rate: .7, what: 'Fische' },
  reise: { name: 'Expedition', icon: '🧭', fit: ['schatten', 'blitz', 'licht'], rate: 12, what: 'Gold und etwas Mondstaub' },
};
export const POSTS = 3;
export const postsOpen = level => Math.min(POSTS, 1 + Math.floor(level / 3));
// Wer in der Zwischenzeit ins Team kam oder verschenkt wurde, arbeitet nicht mehr
export const posts = S => (S.posts = (S.posts || []).filter(a => S.pets[a.id] && !S.team.includes(a.id)));
export function fitness(S, id, job) {
  const p = S.pets[id];
  return (JOBS[job].fit.includes(M.SPECIES[id].type) ? 1.6 : 1) * (1 + p.lvl / 50) * (1 + .1 * (p.stars || 0));
}
export const stars = f => f >= 2.4 ? 3 : f >= 1.6 ? 2 : 1;
const HOUR = 3600000;
export const perHour = (S, a) => JOBS[a.job].rate * fitness(S, a.id, a.job);
export const ready = (S, a, now = Date.now()) => Math.floor(Math.max(0, Math.min(CAP, (now - a.since) / HOUR)) * perHour(S, a));
export function assign(S, id, job, level, now = Date.now()) {
  if (S.team.includes(id) || !S.pets[id] || posts(S).some(a => a.id === id) || S.posts.length >= postsOpen(level)) return false;
  S.posts.push({ id, job, since: now }); return true;
}
export function collect(S, a, rnd = Math.random, now = Date.now()) {
  const n = ready(S, a, now); if (!n) return null;
  const hours = (now - a.since) / HOUR; a.since = hours >= CAP ? now : a.since + n / perHour(S, a) * HOUR;
  const got = {}, add = (name, k) => got[name] = (got[name] || 0) + k;
  if (a.job === 'reise') { S.gold += n; add('Gold', n); const ore = Math.floor(n / 80 + rnd() * .5); if (ore) { S.ore = (S.ore || 0) + ore; add('Mondstaub', ore); } }
  else if (a.job === 'angeln') { S.mats.fisch = (S.mats.fisch || 0) + n; add('Fisch', n); }
  else {
    const list = a.job === 'garten' ? Object.keys(S.crops).filter((k, i) => i < 2 || S.cleared[i - 1] > 0) : ['holz', 'kraut', 'stein', 'kupfer', 'eis', 'silber', 'obsidian', 'glut'].slice(0, 2 + 2 * [0, 1, 2].filter(i => S.cleared[i] > 0).length);
    for (let i = 0; i < n; i++) { const k = list[rnd() * list.length | 0]; if (a.job === 'garten') { S.crops[k]++; add(k, 1); } else { S.mats[k] = (S.mats[k] || 0) + 1; add(W.MATS[k].name, 1); } }
  }
  return got;
}
export function recall(S, id) { const i = posts(S).findIndex(a => a.id === id); if (i < 0) return null; const got = collect(S, S.posts[i]); S.posts.splice(i, 1); return got; }
