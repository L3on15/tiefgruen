// Wetter, Höhlen, Zucht, Duelle, Dorf und Erfolge (reine Regeln)
import * as R from './rules.js';
import * as M from './pets.js';
import * as W from './world.js';

export function migrate(S) {
  S.cave ||= { best: 0 }; S.egg ??= null; S.duels ||= {}; S.village ||= {}; S.done ||= {};
  S.stats.eggs ||= 0; S.stats.duels ||= 0;
  return S;
}

// ---------- Wetter: wechselt mit jedem Ausflug ----------
export const WEATHER = {
  sonne: { icon: '☀️', name: 'Sonnig', info: 'ein ganz normaler Tag' },
  regen: { icon: '🌧️', name: 'Regen', info: 'Beete sind gegossen, mehr Fische, mehr Wassermonster' },
  nacht: { icon: '🌙', name: 'Nacht', info: 'Schimmernde und legendäre Monster sind häufiger' },
};
export const weather = S => ['sonne', 'sonne', 'regen', 'sonne', 'nacht'][S.day % 5];
export function wildNow(S, region, rnd = Math.random) {
  const w = weather(S); let m = M.wildFor(region, rnd);
  for (let i = 0; w === 'regen' && i < 3 && M.SPECIES[m.id].type !== 'wasser'; i++) m = M.wildFor(region, rnd);
  if (w === 'nacht' && rnd() < .1) m.shiny = true;
  return m;
}
const water = S => { if (weather(S) === 'regen') for (const p of S.plots) if (p) p.wet = true; };

// Nach jedem Ausflug: das Ei brütet, die Gärtnerin bringt Saat, Regen gießt
export function expedition(S) {
  if (S.egg && S.egg.left > 0) S.egg.left--;
  if (S.village.gaertnerin) { S.seeds.sonne += 2; if (S.cleared[0]) S.seeds.mohn += 1; }
  water(S);
}

// ---------- Höhlen: Ebene für Ebene, Beute nur wer heil zurückkommt ----------
export const caveStart = S => Math.floor(S.cave.best / 10) * 10 + 1; // alle 10 Ebenen ein Rastpunkt
export function startRun(S) {
  const depth = caveStart(S);
  return { depth, mine: S.team.map(id => W.fighter(id, S.pets[id])), heal: (S.village.heiler ? 2 : 1) + (S.upgrades?.laterne ? 1 : 0), safe: !!S.upgrades?.laterne, loot: { gold: 0, stones: 0, crystals: 0, mats: {} }, doors: doors(depth) };
}
export const isBoss = d => d % 5 === 0;
export const DOORS = { kampf: ['⚔️', 'Knurren', 'ein Mondling'], schatz: ['💎', 'Glitzern', 'Beute'], rast: ['🔥', 'Wärme', 'dein Team erholt sich'], unklar: ['❓', 'Stille', 'Schatz oder Falle'], boss: ['👹', 'Beben', 'der Wächter dieser Ebene'] };
export function doors(depth, rnd = Math.random) {
  if (isBoss(depth)) return ['boss'];
  const pick = () => { const r = rnd(); return r < .5 ? 'kampf' : r < .7 ? 'schatz' : r < .8 ? 'rast' : 'unklar'; };
  return [pick(), pick(), pick()];
}
function treasure(run, rnd, factor = 1) {
  const d = run.depth, region = Math.min(3, (d - 1) / 8 | 0), keys = Object.keys(W.MATS).filter(k => W.MATS[k].region === region);
  const gold = Math.round((12 + d * 6) * factor), k = keys[rnd() * keys.length | 0], n = Math.round((2 + rnd() * 3) * factor);
  run.loot.gold += gold; run.loot.mats[k] = (run.loot.mats[k] || 0) + n;
  let text = `+${gold} Gold, +${n} ${W.MATS[k].name}`;
  if (rnd() < .2 * factor) { run.loot.stones += 2; text += ', +2 Fangsteine'; }
  return text;
}
export function fightDoor(run, boss, rnd = Math.random) {
  const all = Object.values(M.SPECIES).filter(s => !s.legend), sp = all[rnd() * all.length | 0], lvl = Math.max(1, Math.round(run.depth * 1.2 - (boss ? 0 : 1)));
  const f = W.fighter(sp.id, { lvl, master: run.depth >= 25 });
  if (boss) { f.max = f.hp = Math.round(f.max * 2.2); } else f.max = f.hp = Math.round(f.max * .8);
  for (const p of run.mine) { p.stun = false; p.shield = false; p.chain = null; }
  return W.field({ cave: true, mine: run.mine, foes: [f], a: Math.max(0, run.mine.findIndex(p => p.hp)), b: 0, heal: run.heal, events: [], over: null }, rnd);
}
// Türen ohne Kampf; gibt den Text zurück
export function openDoor(run, door, rnd = Math.random) {
  const heal = q => { for (const p of run.mine) if (p.hp) p.hp = Math.min(p.max, p.hp + Math.round(p.max * q)); };
  if (door === 'schatz') return `Eine Truhe: ${treasure(run, rnd)}`;
  if (door === 'rast') { heal(.35); return 'Ein warmes Feuer. Dein Team erholt sich.'; }
  if (run.safe || rnd() < .5) return `Glück gehabt: ${treasure(run, rnd, 1.5)}`;
  for (const p of run.mine) if (p.hp) p.hp = Math.max(1, p.hp - Math.round(p.max * .2));
  return 'Eine Falle! Dein Team verliert Kraft.';
}
export function caveWin(S, run, rnd = Math.random) {
  const boss = isBoss(run.depth), text = treasure(run, rnd, boss ? 3 : .6), xp = 4 + run.depth;
  if (boss && run.depth % 10 === 0) run.loot.crystals++;
  const up = S.team.map(id => ({ id, ...M.giveXp(S, id, xp) }));
  // Stufenaufstieg wirkt sofort: mehr Leben
  run.mine.forEach(f => { const n = W.fighter(f.id, S.pets[f.id]); if (n.max > f.max) { if (f.hp) f.hp += n.max - f.max; f.max = n.max; f.atk = n.atk; f.lvl = n.lvl; } });
  return { text: `${text} · +${xp} Erfahrung${boss && run.depth % 10 === 0 ? ' · +1 Meisterkristall' : ''}`, up };
}
export function descend(S, run) { S.cave.best = Math.max(S.cave.best, run.depth); run.depth++; run.doors = doors(run.depth); }
export function endRun(S, run, safe) {
  if (safe === 'flucht') { const l = run.loot; l.gold = l.gold / 2 | 0; l.stones = l.stones / 2 | 0; l.crystals = l.crystals / 2 | 0; for (const k in l.mats) l.mats[k] = l.mats[k] / 2 | 0; }
  if (safe) { S.gold += run.loot.gold; S.stones += run.loot.stones; S.crystals = (S.crystals || 0) + run.loot.crystals; for (const [k, n] of Object.entries(run.loot.mats)) S.mats[k] += n; }
  R.nextDay(S); expedition(S);
}

// ---------- Zucht ----------
export const EGG_COST = { sonne: 8, gold: 100 };
export const canBreed = (S, id) => !M.SPECIES[id].legend && S.pets[id].lvl >= M.EVOLVE;
export function breed(S, a, b, rnd = Math.random) {
  if (S.egg || a === b || !canBreed(S, a) || !canBreed(S, b) || !W.pay(S, EGG_COST)) return false;
  const pa = S.pets[a], pb = S.pets[b], rare = M.SPECIES[a].rare || M.SPECIES[b].rare;
  const id = rnd() < .5 ? a : b;
  const stars = Math.min(5, Math.max(S.pets[id].stars || 0, Math.max(pa.stars || 0, pb.stars || 0) - (rnd() < .3 ? 1 : 0)) + 1 + (rare && rnd() < .3 ? 1 : 0));
  S.egg = { id, stars, shiny: rnd() < (pa.shiny || pb.shiny ? .4 : .1), left: S.village.forscher ? 2 : 3 };
  return true;
}
export function hatch(S) {
  const e = S.egg; if (!e || e.left > 0) return null;
  const p = S.pets[e.id], before = p.stars || 0, shinyNew = e.shiny && !p.shiny;
  p.stars = Math.max(before, e.stars); if (e.shiny) p.shiny = true; M.giveXp(S, e.id, 40); S.egg = null; S.stats.eggs++;
  return { id: e.id, stars: p.stars, gained: p.stars - before, shiny: shinyNew };
}

// ---------- Duelle: Teams als Text tauschen ----------
const DUEL = 'MONDDUELL:';
export const duelCode = S => DUEL + btoa(JSON.stringify(S.team.map(id => { const p = S.pets[id]; return [id, p.lvl, p.master ? 1 : 0, p.shiny ? 1 : 0, p.stars || 0, p.gear?.klaue || 0, p.gear?.panzer || 0, p.gear?.kern?.el || '', p.gear?.kern?.lvl || 0]; })));
export function readDuel(text) {
  const t = String(text).replace(/\s+/g, ''), at = t.indexOf(DUEL); if (at < 0) return null;
  try {
    const list = JSON.parse(atob(t.slice(at + DUEL.length)));
    if (!Array.isArray(list) || !list.length || list.length > 3 || !list.every(x => Array.isArray(x) && Object.hasOwn(M.SPECIES, x[0]))) return null;
    const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v)) || lo));
    return { code: t.slice(at), team: list.map(([id, lvl, m, sh, st, k, pz, el, kl]) => ({ id, lvl: int(lvl, 1, 99), master: !!m, shiny: !!sh, stars: int(st, 0, 5), gear: { klaue: int(k, 0, 5), panzer: int(pz, 0, 5), kern: W.ELEMENTS.includes(el) ? { el, lvl: int(kl, 0, 5) } : null } })) };
  } catch { return null; }
}
export const duelBattle = (S, d) => W.field({ mine: S.team.map(id => W.fighter(id, S.pets[id])), foes: d.team.map(p => W.fighter(p.id, p)), a: 0, b: 0, heal: 1, events: [], over: null });
export function duelWin(S, d) {
  S.stats.duels++; if (S.duels[d.code]) return false;
  S.duels[d.code] = 1; S.gold += 100; S.stones += 3; return true;
}

// ---------- Dorf ----------
export const FOLK = {
  heiler: { name: 'Heilerin Ida', house: [16, 0, 3, 3], cost: { holz: 30, kraut: 20 }, perk: 'In Höhlen hast du 2 Heiltränke.', say: 'Pass in den Höhlen auf dich auf.' },
  haendler: { name: 'Händler Tom', house: [19, 0, 3, 3], cost: { holz: 40, stein: 10 }, perk: 'Verkauft und kauft Rohstoffe.', say: 'Alles hat seinen Preis!' },
  gaertnerin: { name: 'Gärtnerin Lene', house: [0, 0, 4, 3], cost: { holz: 35, sonne: 15 }, perk: 'Bringt nach jedem Ausflug Saat mit.', say: 'Deine Beete sehen gut aus.' },
  schmied: { name: 'Schmied Borin', house: [12, 0, 4, 3], cost: { stein: 40, kupfer: 20 }, perk: '+10 % Schaden auf der Jagd.', say: 'Guter Stahl, gute Jagd.' },
  forscher: { name: 'Forscher Falk', house: [29, 0, 4, 3], cost: { silber: 15, eis: 15 }, perk: 'Eier schlüpfen schneller.', say: 'Faszinierend, diese Mondlinge!' },
};
export function invite(S, k) { if (S.village[k] || !W.pay(S, FOLK[k].cost)) return false; S.village[k] = { hearts: 0, day: 0 }; return true; }
export function gift(S, k, crop) {
  const v = S.village[k]; if (!v || v.day === S.day || v.hearts >= 5 || !(S.crops[crop] > 0)) return null;
  S.crops[crop]--; v.day = S.day; v.hearts++; const gold = v.hearts * 60; S.gold += gold; S.stones += 2;
  return { hearts: v.hearts, gold };
}
export const PRICES = { holz: 6, kraut: 6, stein: 10, kupfer: 14, eis: 18, silber: 22, obsidian: 28, glut: 32, fisch: 8 };
export function buyMat(S, k) { const c = PRICES[k] * 5; if (S.gold < c || W.MATS[k].region > S.cleared.filter(Boolean).length) return false; S.gold -= c; S.mats[k] += 5; return true; }
export function sellMat(S, k) { if (S.mats[k] < 5) return false; S.mats[k] -= 5; S.gold += Math.round(PRICES[k] * 2.5); return true; }

// ---------- Erfolge: Gold, Steine und Trophäen fürs Haus ----------
const book = S => Object.keys(S.pets).length;
export const AWARDS = [
  ['jaeger', 'Mondjäger', 'Besiege 1000 Gegner', S => [S.stats.kills, 1000], { gold: 200 }],
  ['sammler', 'Sammler', 'Fülle 8 Einträge im Mondlingbuch', S => [book(S), 8], { stones: 8 }],
  ['forscher', 'Mondlingkenner', 'Fülle 18 Einträge im Mondlingbuch', S => [book(S), 18], { gold: 800, trophy: 'pokal_blau' }],
  ['hoehle5', 'Höhlengänger', 'Schaffe Höhlenebene 5', S => [S.cave.best, 5], { gold: 150, trophy: 'pokal_silber' }],
  ['hoehle20', 'Tiefentaucher', 'Schaffe Höhlenebene 20', S => [S.cave.best, 20], { gold: 600, trophy: 'pokal_gold' }],
  ['boss', 'Bossbezwinger', 'Besiege alle vier Bosse', S => [S.cleared.filter(Boolean).length, 4], { gold: 1000, trophy: 'wappen' }],
  ['legende', 'Sagenhaft', 'Fange eine Legende', S => [Object.keys(W.SEALS).filter(k => S.pets[k]).length, 1], { gold: 500, trophy: 'sternstatue' }],
  ['zucht', 'Züchter', 'Lass 3 Eier schlüpfen', S => [S.stats.eggs, 3], { stones: 10, trophy: 'nest' }],
  ['dorf', 'Dorfgründer', 'Hol alle 5 Bewohner ins Dorf', S => [Object.keys(S.village).length, 5], { gold: 1000, trophy: 'dorffahne' }],
  ['freund', 'Guter Nachbar', 'Erreiche 5 Herzen bei jemandem', S => [Math.max(0, ...Object.values(S.village).map(v => v.hearts)), 5], { gold: 300 }],
  ['arena', 'Champion', 'Schaffe Arenastufe 15', S => [S.arena, 15], { gold: 600 }],
  ['heim', 'Trautes Heim', 'Erreiche Gemütlichkeit 60', S => [W.comfort(S), 60], { gold: 300 }],
  ['duell', 'Herausforderer', 'Gewinne ein Duell', S => [S.stats.duels, 1], { stones: 6 }],
];
export function newAwards(S) {
  const got = [];
  for (const [id, name, , progress, reward] of AWARDS) {
    const [have, need] = progress(S); if (S.done[id] || have < need) continue;
    S.done[id] = 1; S.gold += reward.gold || 0; S.stones += reward.stones || 0; if (reward.trophy) S.furn[reward.trophy] = (S.furn[reward.trophy] || 0) + 1;
    got.push(name);
  }
  return got;
}
