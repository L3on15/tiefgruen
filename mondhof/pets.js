// Eigene Monster: fangen, mitkämpfen lassen, leveln, entwickeln, sammeln
// Jedes Element ist gegen zwei andere stark
export const TYPES = {
  feuer: { name: 'Feuer', color: '#ff7a3a', strong: ['natur', 'eis'] },
  wasser: { name: 'Wasser', color: '#4ac0ff', strong: ['feuer', 'stein'] },
  natur: { name: 'Natur', color: '#7ad84a', strong: ['wasser', 'stein'] },
  eis: { name: 'Eis', color: '#b8ecff', strong: ['natur', 'blitz'] },
  blitz: { name: 'Blitz', color: '#ffe23a', strong: ['wasser', 'licht'] },
  stein: { name: 'Stein', color: '#c8a070', strong: ['feuer', 'blitz'] },
  licht: { name: 'Licht', color: '#fff2b0', strong: ['schatten', 'eis'] },
  schatten: { name: 'Schatten', color: '#b48aff', strong: ['licht', 'natur'] },
};
export const effect = (a, b) => TYPES[a].strong.includes(b) ? 1.6 : TYPES[b].strong.includes(a) ? .65 : 1;
export const STYLES = { shot: 'schießt', dash: 'stürmt los', pulse: 'trifft im Umkreis' };
const f = (id, a, b, sa, sb, type, style, region, rare = false) => ({ id, names: [a, b], sprites: [sa, sb], type, style, region, rare });
export const SPECIES = Object.fromEntries([
  f('zuendel', 'Zündel', 'Goldzündel', 'Racoon', 'GoldRacoon', 'feuer', 'shot', -1),
  f('blubbi', 'Blubbi', 'Axoflut', 'Axolot', 'AxolotBlue', 'wasser', 'pulse', -1),
  f('sprossi', 'Sprossi', 'Kapparok', 'KappaGreen', 'KappaRed', 'natur', 'dash', -1),
  f('glibber', 'Glibber', 'Glibberkönig', 'Slime', 'Slime3', 'wasser', 'dash', 0),
  f('falter', 'Flattri', 'Azurfalter', 'Butterfly', 'ButterflyBlue', 'natur', 'shot', 0),
  f('zischel', 'Zischel', 'Giftnatter', 'Snake', 'Snake3', 'natur', 'dash', 0),
  f('pilzling', 'Pilzling', 'Sporenfürst', 'Mushroom', 'Mushroom2', 'natur', 'pulse', 0),
  f('okto', 'Tentli', 'Krakatau', 'Octopus', 'Octopus2', 'wasser', 'pulse', 0, true),
  f('pieps', 'Pieps', 'Schattenmaus', 'Mouse', 'MouseBlack', 'natur', 'dash', 1),
  f('wuehli', 'Wühli', 'Erdwalze', 'Mole', 'Mole2', 'feuer', 'pulse', 1),
  f('echsi', 'Echsi', 'Dornechse', 'Lizard', 'Lizard2', 'feuer', 'dash', 1),
  f('knochi', 'Knochi', 'Frostschädel', 'Skull', 'SkullBlue', 'feuer', 'shot', 1),
  f('larvi', 'Raupi', 'Panzerraupe', 'Larva', 'Larva2', 'natur', 'pulse', 1, true),
  f('geistel', 'Geistel', 'Spukfürst', 'Spirit', 'Spirit2', 'wasser', 'shot', 2),
  f('eulin', 'Eulin', 'Sturmeule', 'Owl', 'Owl2', 'wasser', 'dash', 2),
  f('schuppi', 'Schuppi', 'Eisschuppe', 'Reptile', 'Reptile2', 'wasser', 'pulse', 2),
  f('glubsch', 'Glubsch', 'Seherauge', 'Eye', 'Eye2', 'wasser', 'shot', 2),
  f('flossi', 'Flossi', 'Glutflosse', 'Fish', 'FishRed', 'wasser', 'dash', 2, true),
  f('spinni', 'Krabbli', 'Glutspinne', 'SpiderYellow', 'SpiderRed', 'feuer', 'dash', 3),
  f('zyklo', 'Zyklo', 'Zyklopor', 'Cyclope', 'Cyclope2', 'feuer', 'pulse', 3),
  f('biest', 'Grimmi', 'Höllenbiest', 'Beast', 'Beast2', 'feuer', 'dash', 3),
  f('drako', 'Drakling', 'Sonnendrache', 'Dragon', 'DragonYellow', 'feuer', 'shot', 3, true),
  f('schale', 'Schalli', 'Riffpanzer', 'Mollusc', 'Mollusc2', 'wasser', 'pulse', 3, true),
  ...[['herzel', 'Herzli', 'Herzblume', 'HeartRed', 'HeartGreen', 'natur', 'pulse', 0], ['bambi', 'Bambi', 'Goldrohr', 'Bamboo', 'BambooYellow', 'natur', 'dash', 0],
    ['blob', 'Blubbo', 'Moorauge', 'Slime2', 'Slime4', 'wasser', 'pulse', 1], ['laterni', 'Laterni', 'Glutlaterne', 'LanternGreen', 'LanternRed', 'feuer', 'shot', 1],
    ['sandschlange', 'Dünli', 'Perlnatter', 'Snake2', 'Snake2', 'wasser', 'dash', 2], ['frostflamme', 'Frostfunke', 'Frostlohe', 'Flam2', 'Flam2', 'wasser', 'shot', 2],
    ['glutauge', 'Funzel', 'Feuerlaterne', 'LanternRed', 'LanternRed', 'feuer', 'pulse', 3], ['nachtnatter', 'Nachti', 'Sternnatter', 'Snake4', 'Snake4', 'feuer', 'dash', 3],
  ].map(a => ({ ...f(...a), area: true })),
].map(s => [s.id, s]));
// Legenden: eine je Welt, mit eigener Spezialattacke, nur mit Siegel zu fangen
const legend = (id, name, sprite, type, style, region, power, move, info) => { SPECIES[id] = { ...f(id, name, name, sprite, sprite, type, style, region), legend: { power, move, info } }; };
legend('moosgrimm', 'Moosgrimm', 'Moosgrimm', 'natur', 'pulse', 0, 'sog', 'Lebenssog', 'trifft hart und heilt sich um die Hälfte');
legend('goldpranke', 'Goldpranke', 'Goldpranke', 'feuer', 'dash', 1, 'brand', 'Sonnenbrand', 'sehr stark, durchbricht jeden Schutz');
legend('sturmfuerst', 'Sturmfürst', 'Sturmfuerst', 'wasser', 'shot', 2, 'bann', 'Frostbann', 'der Gegner setzt eine Runde aus');
legend('glutschwinge', 'Glutschwinge', 'Glutschwinge', 'feuer', 'shot', 3, 'doppel', 'Doppelsturm', 'schlägt zweimal zu');
// Tiere der Wildlande
for (const a of [['kueki', 'Küki', 'Glucke', 'Kueken', 'Glucke', 'natur', 'dash', 0], ['flausch', 'Flauschi', 'Nachthahn', 'Huhn', 'Hahn', 'feuer', 'dash', 1], ['mauzi', 'Mauzi', 'Tigerle', 'Katze', 'Baerchen', 'feuer', 'dash', 0],
  ['wuffel', 'Wuffel', 'Mondwolf', 'Hund', 'Wolf', 'natur', 'dash', 1], ['tapsi', 'Tapsi', 'Bandit', 'Teddy', 'Waschbaer', 'natur', 'pulse', 2], ['muhli', 'Muhli', 'Muhkönig', 'Kuh', 'Kuh', 'natur', 'pulse', 1],
  ['quaki', 'Quaki', 'Quakmeister', 'Frosch', 'Frosch', 'wasser', 'shot', 0], ['blinki', 'Blinki', 'Goldflosse', 'FischW', 'FischG', 'wasser', 'shot', 1], ['koi', 'Koi', 'Glücks-Koi', 'FischR', 'FischR', 'wasser', 'pulse', 2],
  ['fohli', 'Fohli', 'Nachtross', 'Ross', 'Rappe', 'feuer', 'dash', 2], ['kiki', 'Kiki', 'Silberaffe', 'Affe', 'Silberaffe', 'natur', 'shot', 2], ['schatti', 'Schatti', 'Schattenaffe', 'Nachtaffe', 'Nachtaffe', 'feuer', 'shot', 3],
  ['grunzi', 'Grunzi', 'Glutborste', 'Ferkel', 'Borste', 'feuer', 'pulse', 1], ['hauer', 'Hauer', 'Wildeber', 'Eber', 'Eber', 'natur', 'dash', 3]]) SPECIES[a[0]] = { ...f(...a), area: true, zone: true };
// Sternen-Mondlinge: seltene, stärkere Verwandte
for (const id of ['zuendel', 'blubbi', 'sprossi', 'glibber', 'falter', 'zischel', 'pilzling', 'pieps', 'wuehli', 'echsi', 'knochi', 'geistel', 'eulin', 'schuppi', 'glubsch', 'spinni', 'zyklo', 'biest', 'drako', 'okto']) {
  const s = SPECIES[id];
  SPECIES['k_' + id] = { ...s, id: 'k_' + id, names: s.names.map(n => 'Sternen-' + n), sprites: ['K' + s.sprites[0], 'K' + s.sprites[0]], type: { feuer: 'wasser', wasser: 'natur', natur: 'feuer' }[s.type], region: Math.max(0, s.region), rare: true, area: true, zone: true, star: true };
}
// Element passend zum Aussehen
for (const [type, ids] of Object.entries({ eis: 'knochi schuppi frostflamme sturmfuerst', blitz: 'eulin mauzi kiki', stein: 'wuehli larvi zyklo echsi hauer muhli', licht: 'falter drako herzel laterni goldpranke kueki wuffel blinki', schatten: 'pieps geistel glubsch nachtnatter tapsi fohli schatti' })) for (const id of ids.split(' ')) SPECIES[id] = { ...SPECIES[id], type };
// Sternen-Mondlinge tragen reihum andere Elemente
Object.values(SPECIES).filter(s => s.star).forEach((s, i) => { s.type = ['licht', 'blitz', 'eis', 'schatten', 'stein'][i % 5]; });
export const STARTERS = ['zuendel', 'blubbi', 'sprossi'];
export const EVOLVE = 6, MASTER = 15;
export const stage = l => l >= EVOLVE ? 1 : 0;
export const petName = (id, l, master) => SPECIES[id].names[stage(l)] + (master ? ' ✦' : '');
export const petSprite = (id, l) => SPECIES[id].sprites[stage(l)];
export const power = (id, p) => Math.round((8 + p.lvl * 2.5) * (stage(p.lvl) ? 1.35 : 1) * (p.master ? 1.4 : 1) * (p.shiny ? 1.25 : 1) * (SPECIES[id].rare ? 1.2 : 1) * (SPECIES[id].legend ? 1.35 : 1) * (1 + .08 * (p.stars || 0)) * (1 + .1 * (p.gear?.klaue || 0)) * (p.gear?.kern?.el === SPECIES[id].type ? 1 + .06 * p.gear.kern.lvl : 1));
export const needXp = l => 12 + l * 9;
export const slots = S => 1 + (S.cleared[0] > 0 ? 1 : 0) + (S.cleared[2] > 0 ? 1 : 0);

export function migrate(S) { S.pets ||= {}; S.team ||= []; S.stones ??= 10; S.stats.caught ||= 0; return S; }
export function addPet(S, id, shiny = false) {
  const had = S.pets[id];
  if (had) { const better = shiny && !had.shiny; if (better) had.shiny = true; return { dupe: true, better, up: giveXp(S, id, 25) }; }
  S.pets[id] = { lvl: 1, xp: 0, shiny }; if (S.team.length < slots(S)) S.team.push(id);
  return { dupe: false };
}
// Gibt zurück, was passiert ist: Stufen und Entwicklung
export function giveXp(S, id, n) {
  const p = S.pets[id], from = p.lvl; p.xp += n;
  while (p.xp >= needXp(p.lvl)) { p.xp -= needXp(p.lvl); p.lvl++; }
  return { from, to: p.lvl, evolved: !SPECIES[id].legend && stage(p.lvl) > stage(from) };
}
export function toggleTeam(S, id) {
  const i = S.team.indexOf(id);
  if (i >= 0) { if (S.team.length > 1) S.team.splice(i, 1); return; }
  S.team.push(id); while (S.team.length > slots(S)) S.team.shift();
}
// Füttern kostet Ernte: so hängen Hof und Monster zusammen
export function feed(S, id, crop) { const worth = { sonne: 6, mohn: 9, mond: 16, kristall: 28 }[crop]; if (!S.crops[crop]) return null; S.crops[crop]--; return giveXp(S, id, worth); }
// Die späten Welten: bekannte Arten, aber stärker und öfter schillernd
const LATE = { 4: ['geistel', 'pilzling', 'knochi', 'larvi'], 5: ['eulin', 'schuppi', 'flossi', 'okto'], 6: ['biest', 'zyklo', 'drako', 'glubsch'] };
export function wildFor(region, rnd = Math.random) {
  if (LATE[region]) return { id: LATE[region][rnd() * LATE[region].length | 0], shiny: rnd() < .08 };
  const all = Object.values(SPECIES).filter(s => !s.legend && !s.area), normal = all.filter(s => s.region === region && !s.rare), rare = all.filter(s => s.rare && s.region >= 0 && s.region <= region);
  const pool = rare.length && rnd() < .12 ? rare : normal;
  return { id: pool[rnd() * pool.length | 0].id, shiny: rnd() < .04 };
}
export const catchChance = (f, rare) => Math.min(.95, (rare ? .15 : .3) + (1 - f.hp / f.max) * .65);
export function crown(S, id) { const p = S.pets[id]; if (p.master || p.lvl < MASTER || !(S.crystals > 0)) return false; S.crystals--; p.master = true; return true; }
