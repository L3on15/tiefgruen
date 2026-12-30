// Mondhof: Spielstand, Hof, Küche, Schmiede, Ziele (ohne Darstellung, in Node testbar)
export const CROPS = {
  sonne: { name: 'Sonnenkraut', days: 1, give: 2, region: 0, price: 6, tile: [0, 11] },
  mohn: { name: 'Blutmohn', days: 2, give: 2, region: 0, price: 12, tile: [3, 11] },
  mond: { name: 'Mondblume', days: 2, give: 2, region: 1, price: 25, tile: [6, 11] },
  kristall: { name: 'Kristallfrucht', days: 3, give: 2, region: 2, price: 45, tile: [0, 14] },
};
// Gerichte wirken nur in der nächsten Jagd, Tränke für immer
export const MEALS = {
  brot: { name: 'Sonnenbrot', info: '+40 Leben', icon: 'i_Onigiri', cost: { sonne: 3 } },
  suppe: { name: 'Mohnsuppe', info: '+30 % Schaden', icon: 'i_Noodle', cost: { mohn: 3 } },
  tee: { name: 'Mondtee', info: '+30 % Erfahrung, großer Magnet', icon: 'i_TeaLeaf', cost: { mond: 2, sonne: 2 } },
  mahl: { name: 'Sternenmahl', info: '+1 Geschoss für jede Waffe', icon: 'i_Sushi', cost: { kristall: 2, mohn: 2, mond: 2 } },
};
export const ELIXIRS = {
  leben: { name: 'Lebenselixier', info: '+6 Leben, für immer', cost: l => ({ sonne: 4 + l * 2 }) },
  kraft: { name: 'Krafttrank', info: '+5 % Schaden, für immer', cost: l => ({ mohn: 4 + l * 2 }) },
  glueck: { name: 'Glückstrank', info: '+8 % Gold, für immer', cost: l => ({ mond: 3 + l * 2 }) },
};
export const WEAPONS = {
  kunai: { name: 'Wurfmesser', info: 'fliegt zum nächsten Gegner', unlock: 0 },
  klinge: { name: 'Mondklinge', info: 'Rundschlag um dich herum', unlock: 120 },
  feuer: { name: 'Feuerball', info: 'explodiert und trifft Gruppen', unlock: 300 },
  eis: { name: 'Eissplitter', info: 'durchbohrt und verlangsamt', unlock: 500 },
  blitz: { name: 'Blitz', info: 'schlägt aus dem Himmel ein', unlock: 800 },
  geist: { name: 'Geisterlichter', info: 'kreisen um dich', unlock: 1200 },
  speer: { name: 'Speer', info: 'sticht weit durch eine Reihe', unlock: 150 },
  bogen: { name: 'Jagdbogen', info: 'langer Schuss, durchbohrt', unlock: 200 },
  katana: { name: 'Katana', info: 'sehr schnelle Hiebe', unlock: 250 },
  keule: { name: 'Keule', info: 'schleudert Gegner zurück', unlock: 300 },
  stern: { name: 'Wurfstern', info: 'springt zum nächsten Gegner weiter', unlock: 350 },
  gabel: { name: 'Blutgabel', info: 'jeder Stich kann dich heilen', unlock: 400 },
  dorn: { name: 'Dornenschleuder', info: 'Fächer aus Dornen, verlangsamt', unlock: 450 },
  axt: { name: 'Kriegsaxt', info: 'wuchtiger Rundschlag', unlock: 500 },
  peitsche: { name: 'Peitsche', info: 'trifft eine lange Linie nach beiden Seiten', unlock: 550 },
  hammer: { name: 'Donnerhammer', info: 'Schockwelle, die bremst', unlock: 650 },
  kanone: { name: 'Steinkanone', info: 'großer Einschlag, lädt langsam', unlock: 700 },
  stab: { name: 'Zauberstab', info: 'Kugeln, die ihr Ziel verfolgen', unlock: 900 },
};
export const PASSIVES = {
  macht: { name: 'Macht', info: '+12 % Schaden', evolves: 'kunai' },
  uhr: { name: 'Eile', info: 'Waffen 8 % schneller', evolves: 'klinge' },
  herz: { name: 'Herz', info: '+20 Leben und Heilung', evolves: 'feuer' },
  stiefel: { name: 'Stiefel', info: '+10 % Tempo', evolves: 'eis' },
  magnet: { name: 'Magnet', info: 'größerer Sammelradius', evolves: 'blitz' },
  panzer: { name: 'Panzer', info: 'jeder Treffer −2', evolves: 'geist' },
};
export const REGIONS = [
  { name: 'Wiesenwald', type: 'natur', floor: [0, 12], alt: [[1, 12], [2, 12]], props: [[0, 0], [2, 0], [0, 0]], deco: [[0, 11], [1, 11], [3, 10], [6, 11]], foes: ['Slime', 'Butterfly', 'Snake', 'Mushroom'], boss: 'frog', bossName: 'Krötenkönig', music: 'hunt', hard: 1 },
  { name: 'Dürrland', floor: [0, 5], alt: [[1, 5], [2, 5]], props: [[4, 0], [0, 8], [4, 0]], deco: [[12, 10], [13, 11], [4, 13]], foes: ['Mouse', 'Mole', 'Lizard', 'Skull'], boss: 'racoon', bossName: 'Alter Grimm', music: 'hunt', hard: 2.8 },
  { name: 'Frostfeld', floor: [0, 19], alt: [[1, 19], [2, 19]], props: [[8, 0], [10, 0], [8, 0]], deco: [[5, 12], [10, 12], [10, 13]], foes: ['Spirit', 'Owl', 'Reptile', 'Eye'], boss: 'spirit', bossName: 'Frostgeist', music: 'dark', hard: 4.2 },
  { name: 'Aschenschlucht', floor: [11, 19], alt: [[12, 19], [13, 19]], props: [[4, 0], [4, 0], [0, 8]], deco: [[7, 13], [12, 12], [4, 13]], foes: ['Flam', 'SpiderRed', 'Cyclope', 'Beast'], boss: 'flam', bossName: 'Glutherz', music: 'dark', hard: 6.5 },
  { name: 'Geisterwald', type: 'natur', floor: [11, 12], alt: [[12, 12], [13, 12]], props: [[2, 0], [4, 0], [2, 0]], deco: [[8, 11], [13, 11], [9, 10]], foes: ['Spirit2', 'Mushroom2', 'SkullBlue', 'Cyclope2'], boss: 'tengu', bossName: 'Nebelfürst', music: 'dark', hard: 8 },
  { name: 'Sturmklippen', type: 'wasser', floor: [0, 5], alt: [[1, 5], [2, 5]], props: [[10, 0], [0, 8], [10, 0]], deco: [[12, 11], [13, 11], [15, 18]], foes: ['Reptile2', 'Owl2', 'FishRed', 'Octopus2'], boss: 'samurai', bossName: 'Sturmritter', music: 'hunt', hard: 9.8 },
  { name: 'Dämonenfeste', type: 'feuer', floor: [11, 19], alt: [[12, 19], [13, 19]], props: [[4, 0], [4, 0], [0, 8]], deco: [[0, 14], [7, 13], [12, 12]], foes: ['Eye2', 'Beast2', 'SpiderRed', 'Flam2'], boss: 'demon', bossName: 'Einaug der Alte', music: 'dark', hard: 11.5 },
];
export const PLOTS = 16;
export const fresh = () => ({
  v: 1, gold: 0, crops: { sonne: 0, mohn: 0, mond: 0, kristall: 0 }, seeds: { sonne: 4, mohn: 0, mond: 0, kristall: 0 },
  plots: Array.from({ length: PLOTS }, () => null), open: 4, seed: 'sonne', meal: null, elixir: { leben: 0, kraft: 0, glueck: 0 },
  weapons: { kunai: 1 }, weapon: 'kunai', cleared: [0, 0, 0, 0], day: 1, stats: { harvest: 0, kills: 0, hunts: 0, meals: 0, bosses: 0, best: 0 }, quest: 0,
});

export const pay = (S, c) => { if (!can(S, c)) return false; for (const [k, v] of Object.entries(c)) S.crops[k] -= v; return true; };
export const can = (S, c) => Object.entries(c).every(([k, v]) => S.crops[k] >= v);
export const plotCost = S => Math.round(30 * 1.45 ** (S.open - 4));
export const levelCost = l => Math.round(60 * 1.6 ** (l - 1));
export function buyPlot(S) { const c = plotCost(S); if (S.open >= PLOTS || S.gold < c) return false; S.gold -= c; S.open++; return true; }
export function buySeed(S, k) { const c = CROPS[k]; if (S.gold < c.price || !seedOpen(S, k)) return false; S.gold -= c.price; S.seeds[k]++; return true; }
export const seedOpen = (S, k) => CROPS[k].region === 0 || S.cleared[CROPS[k].region - 1] > 0;
export function buyWeapon(S, k) {
  const l = S.weapons[k], c = l ? levelCost(l) : WEAPONS[k].unlock; if (S.gold < c) return false;
  S.gold -= c; S.weapons[k] = (l || 0) + 1; S.weapon = k; return true;
}
export function cook(S, k) { if (S.meal || !pay(S, MEALS[k].cost)) return false; S.meal = k; S.stats.meals++; return true; }
export function brew(S, k) { if (!pay(S, ELIXIRS[k].cost(S.elixir[k]))) return false; S.elixir[k]++; return true; }

// Ein Antippen auf dem Beet macht immer das Richtige
export function tend(S, i) {
  if (i >= S.open) return null;
  const p = S.plots[i];
  if (!p) {
    const k = S.seeds[S.seed] > 0 ? S.seed : Object.keys(CROPS).find(k => S.seeds[k] > 0);
    if (!k) return null;
    S.seeds[k]--; S.plots[i] = { k, g: 0, wet: true }; return { what: 'plant', k };
  }
  if (p.g >= CROPS[p.k].days) {
    const n = CROPS[p.k].give; S.crops[p.k] += n; S.stats.harvest++;
    if (Math.random() < .75) S.seeds[p.k]++;
    S.plots[i] = null; return { what: 'harvest', k: p.k, n };
  }
  if (!p.wet) { p.wet = true; return { what: 'water', k: p.k }; }
  return { what: 'wait', k: p.k };
}
// Nach jeder Jagd vergeht ein Tag: gegossene Pflanzen wachsen
export function nextDay(S) {
  S.day++;
  for (const p of S.plots) if (p && p.wet) { p.g = Math.min(CROPS[p.k].days, p.g + 1); p.wet = false; }
}
export function finishHunt(S, r) {
  const keep = r.won ? 1 : r.quit ? .7 : .5, gold = Math.round(r.gold * keep * (1 + .08 * S.elixir.glueck + (r.bonus || 0)));
  S.gold += gold; const seeds = {};
  for (const [k, n] of Object.entries(r.seeds)) { const got = Math.floor(n * keep + (r.won ? 0 : .4)); if (got) { S.seeds[k] += got; seeds[k] = got; } }
  S.stats.hunts++; S.stats.kills += r.kills; S.stats.best = Math.max(S.stats.best, Math.floor(r.time));
  const first = r.won && !S.cleared[r.region];
  if (r.won) { S.cleared[r.region]++; S.stats.bosses++; }
  nextDay(S);
  return { gold, seeds, first };
}
export const regionOpen = (S, i) => i === 0 || S.cleared[i - 1] > 0;

// Immer ein Ziel vor Augen; nach der Liste geht es endlos weiter
const Q = [
  ['Säe 4 Sonnenkraut auf dein Beet', S => S.plots.filter(Boolean).length + S.stats.harvest, 4, 20],
  ['Geh durch das Tor auf deine erste Jagd', S => S.stats.hunts, 1, 30],
  ['Ernte 4 Pflanzen', S => S.stats.harvest, 4, 40],
  ['Koche ein Gericht in der Küche', S => S.stats.meals, 1, 50],
  ['Sammle beim Erkunden 10 Rohstoffe (Tor → Erkunden)', S => S.stats.gathered || 0, 10, 60],
  ['Bau etwas an der Werkbank in deinem Haus', S => S.stats.crafted || 0, 1, 60],
  ['Gewinne einen Kampf in der Arena (unten auf dem Hof)', S => S.arena || 0, 1, 80],
  ['Erfülle einen Auftrag vom Auftragsbrett', S => S.stats.orders || 0, 1, 80],
  ['Besiege 150 Gegner', S => S.stats.kills, 150, 80],
  ['Besiege den Krötenkönig im Wiesenwald', S => S.cleared[0], 1, 150],
  ['Schalte eine zweite Waffe in der Schmiede frei', S => Object.keys(S.weapons).length, 2, 100],
  ['Vergrößere dein Feld auf 8 Beete', S => S.open, 8, 150],
  ['Braue einen Trank', S => S.elixir.leben + S.elixir.kraft + S.elixir.glueck, 1, 120],
  ['Besiege den Alten Grimm im Dürrland', S => S.cleared[1], 1, 300],
  ['Ernte 40 Pflanzen', S => S.stats.harvest, 40, 250],
  ['Besiege den Frostgeist', S => S.cleared[2], 1, 500],
  ['Bringe eine Waffe auf Stufe 5', S => Math.max(...Object.values(S.weapons)), 5, 500],
  ['Besiege Glutherz in der Aschenschlucht', S => S.cleared[3], 1, 1000],
];
export function quest(S) {
  if (S.quest < Q.length) { const [text, f, need, gold] = Q[S.quest]; return { text, have: Math.min(need, f(S)), need, gold }; }
  const n = S.quest - Q.length, kind = n % 3;
  const [text, have, need] = kind === 0 ? [`Besiege insgesamt ${(n + 3) * 1000} Gegner`, S.stats.kills, (n + 3) * 1000]
    : kind === 1 ? [`Besiege insgesamt ${8 + n} Bosse`, S.stats.bosses, 8 + n] : [`Ernte insgesamt ${60 + n * 25} Pflanzen`, S.stats.harvest, 60 + n * 25];
  return { text, have: Math.min(need, have), need, gold: 400 + n * 100 };
}
export function claim(S) { const q = quest(S); if (q.have < q.need) return null; S.gold += q.gold; S.quest++; return q; }
