// Seltene Ausrüstung, Fischsammlung und Geschichte (reine Regeln)
export const RARITY = [{ name: 'Gewöhnlich', color: '#8a7a66', mult: 1 }, { name: 'Gut', color: '#4a9a3a', mult: 1.6 }, { name: 'Selten', color: '#2a78d0', mult: 2.4 }, { name: 'Episch', color: '#8a46d8', mult: 3.6 }, { name: 'Legendär', color: '#e08a10', mult: 5.5 }];
export const SLOTS = { waffe: { name: 'Waffe', pic: 't_sword', stat: 'dmg', names: ['Dolch', 'Klinge', 'Speer', 'Großschwert'] }, ruestung: { name: 'Rüstung', pic: 't_heart', stat: 'hp', names: ['Wams', 'Harnisch', 'Mantel', 'Panzer'] }, amulett: { name: 'Amulett', pic: 't_scroll', stat: 'gold', names: ['Ring', 'Talisman', 'Siegel', 'Rune'] },
  helm: { name: 'Helm', pic: 't_helm', stat: 'hp', names: ['Kappe', 'Helm', 'Krone', 'Haube'] }, stiefel: { name: 'Stiefel', pic: 't_boot', stat: 'speed', names: ['Sandalen', 'Stiefel', 'Läufer', 'Sporen'] } };
export const STATS = { dmg: ['% Schaden', 4], hp: [' Leben', 12], gold: ['% Gold', 4], speed: ['% Tempo', 2] };
export const BAG = 30;
// Zwei oder drei angelegte Teile desselben Sets geben einen Bonus
export const SETS = {
  drache: { name: 'Drachen', two: { dmg: 12 }, three: { dmg: 28, hp: 40 } }, waechter: { name: 'Wächter', two: { hp: 60 }, three: { hp: 140, dmg: 10 } },
  glueck: { name: 'Glücks', two: { gold: 20 }, three: { gold: 45, speed: 8 } }, wind: { name: 'Wind', two: { speed: 10 }, three: { speed: 20, dmg: 14 } },
};
export const setCount = (S, k) => Object.keys(SLOTS).filter(slot => worn(S, slot)?.set === k).length;
export const ORE = [1, 2, 4, 8, 16];
export const forgeCost = it => ({ ore: 2 + 2 * (it.up || 0), gold: 50 * ((it.up || 0) + 1) });
export function forge(S, id) {
  const it = S.loot.find(x => x.id === id), c = it && forgeCost(it); if (!it || (it.up || 0) >= 10 || (S.ore || 0) < c.ore || S.gold < c.gold) return false;
  S.ore -= c.ore; S.gold -= c.gold; it.up = (it.up || 0) + 1; for (const k in it.v) it.v[k] = Math.ceil(it.v[k] * 1.1); return true;
}
export function smelt(S, id) { const i = S.loot.findIndex(x => x.id === id), it = S.loot[i]; if (!it || S.worn[it.slot] === id) return 0; S.loot.splice(i, 1); const n = ORE[it.rar] + (it.up || 0); S.ore = (S.ore || 0) + n; return n; }
export function makeItem(power, luck = 0, rnd = Math.random) {
  const keys = Object.keys(SLOTS), slot = keys[rnd() * keys.length | 0], x = rnd() - luck - power * .008;
  const rar = x < .02 ? 4 : x < .09 ? 3 : x < .24 ? 2 : x < .55 ? 1 : 0, R = RARITY[rar], D = SLOTS[slot];
  const val = k => Math.round(STATS[k][1] * R.mult * (1 + power * .18) * (.8 + rnd() * .4));
  const v = { [D.stat]: val(D.stat) };
  for (let i = 0; i < (rar >= 2) + (rar >= 4); i++) { const rest = Object.keys(STATS).filter(k => !v[k]), k = rest[rnd() * rest.length | 0]; v[k] = Math.round(val(k) * .6) || 1; }
  const it = { id: rnd().toString(36).slice(2, 9), slot, rar, v, name: D.names[rnd() * D.names.length | 0] };
  if (rar >= 1 && rnd() < .5) it.set = Object.keys(SETS)[rnd() * 4 | 0];
  return it;
}
export const score = it => !it ? 0 : Object.entries(it.v).reduce((a, [k, v]) => a + v / STATS[k][1], 0);
export const worth = it => Math.round(20 * RARITY[it.rar].mult * (1 + score(it) * .3));
export function setup(S) { S.loot ||= []; S.worn ||= {}; S.fish ||= {}; S.story ||= 0; S.badges ||= 0; S.deco ||= []; return S; }
// Neues Fundstück; ist der Beutel voll, wird das schwächste verkauft
export function drop(S, power, luck = 0, rnd = Math.random) {
  setup(S); const it = makeItem(power, luck, rnd); S.loot.push(it);
  if (S.loot.length > BAG) { const free = S.loot.filter(i => S.worn[i.slot] !== i.id).sort((a, b) => score(a) - score(b))[0]; sell(S, free.id); }
  return it;
}
export function sell(S, id) { const i = S.loot.findIndex(x => x.id === id), it = S.loot[i]; if (!it || S.worn[it.slot] === id) return 0; S.loot.splice(i, 1); const g = worth(it); S.gold += g; return g; }
export const worn = (S, slot) => (S.loot || []).find(i => i.id === S.worn?.[slot]);
export function total(S) { const t = { dmg: 0, hp: 0, gold: 0, speed: 0 }; for (const slot in SLOTS) { const it = worn(S, slot); for (const [k, v] of Object.entries(it?.v || {})) t[k] += v; if (it?.gem && GEMS[it.gem]) t[GEMS[it.gem].stat] += GEMS[it.gem].n; }
  for (const k in SETS) { const n = setCount(S, k); if (n >= 2) for (const [s, v] of Object.entries(SETS[k][n >= 3 ? 'three' : 'two'])) t[s] += v; }
  return t; }

// ---------- Fische: je Welt und Wetter andere ----------
const fish = (id, name, base, hue, rar = 0, weather = null) => ({ id, name, base, hue, rar, weather });
export const FISH = [fish('ukelei', 'Ukelei', 0, 0), fish('barsch', 'Wiesenbarsch', 0, 70), fish('karpfen', 'Mondkarpfen', 0, 200, 1, 'nacht'), fish('wels', 'Regenwels', 0, 160, 1, 'regen'),
  fish('sandgrundel', 'Sandgrundel', 1, 30), fish('glutbarbe', 'Glutbarbe', 1, 330, 1), fish('skorpion', 'Skorpionfisch', 1, 290, 2),
  fish('eisforelle', 'Eisforelle', 2, 180), fish('frosthecht', 'Frosthecht', 2, 220, 1), fish('kristall', 'Kristallsalmler', 2, 260, 2, 'nacht'),
  fish('asche', 'Aschenaal', 3, 15), fish('lava', 'Lavakoi', 3, 350, 2), fish('geist', 'Geisterfisch', 4, 120, 1), fish('nebel', 'Nebelrochen', 4, 240, 3, 'nacht'),
  fish('sturm', 'Sturmmakrele', 5, 190, 1), fish('blitz', 'Blitzaal', 5, 55, 3, 'regen'), fish('dunkel', 'Dämonenhai', 6, 310, 2), fish('mond', 'Der Mondfisch', 6, 45, 3, 'nacht')];
export function hook(S, base, weather, big, rnd = Math.random) {
  setup(S); const pool = FISH.filter(f => f.base <= base && (!f.weather || f.weather === weather));
  const weights = pool.map(f => [1, .45, .2, .08][f.rar] * (f.base === base ? 3 : 1) * (big && f.rar ? 2.5 : 1)); let x = rnd() * weights.reduce((a, b) => a + b, 0), f = pool[0];
  for (let i = 0; i < pool.length; i++) if ((x -= weights[i]) <= 0) { f = pool[i]; break; }
  const first = !S.fish[f.id]; S.fish[f.id] = (S.fish[f.id] || 0) + 1;
  let gold = first ? 60 + 50 * f.rar + 20 * f.base : 0, crystal = first && Object.keys(S.fish).length % 5 === 0;
  S.gold += gold; if (crystal) S.crystals = (S.crystals || 0) + 1;
  return { f, first, gold, crystal };
}

// ---------- Geschichte: Der schlafende Mond ----------
const bosses = S => S.cleared.filter(Boolean).length;
export const STORY = [
  ['Der erste Morgen', 'Im Brief deiner Großtante steht: „Der Mond wird blass. Halte den Hof am Leben, dann wirst du verstehen.“', 'Ernte 5 Pflanzen', S => [S.stats.harvest, 5]],
  ['Freunde in der Wildnis', 'Die Mondlinge sind unruhig. Nur wer ihr Vertrauen hat, erfährt, was sie sehen.', 'Fange 3 Mondlinge', S => [S.stats.caught, 3]],
  ['Die erste Splitterspur', 'Der Krötenkönig trägt etwas Leuchtendes im Bauch: einen Splitter des Mondes.', 'Besiege den Boss im Wiesenwald', S => [bosses(S), 1]],
  ['Hinaus in die Welt', 'Die Splitter sind weit verstreut. Geh in die Wildlande und sieh dich um.', 'Entdecke 6 Zonen der Wildlande', S => [Object.keys(S.seen_zones || {}).length, 6]],
  ['Nicht allein', 'Bürgermeister Alwin weiß mehr, hilft aber nur Freunden.', 'Erfülle eine Bitte in einem Ort', S => [Object.values(S.chains || {}).reduce((a, b) => a + b, 0), 1]],
  ['Drei Splitter', 'Mit drei Splittern beginnt der Mond zu flüstern: „Einer hält mich fest.“', 'Besiege 3 Weltbosse', S => [bosses(S), 3]],
  ['Die Orden', 'Die Meister der Orte hüten den Weg zum Thron. Beweise dich.', 'Gewinne 3 Orden in der Liga', S => [S.badges, 3]],
  ['Der letzte Splitter', 'Hinter der Dämonenfeste wartet der, der sich Mondkönig nennt.', 'Besiege alle 7 Weltbosse', S => [bosses(S), 7]],
];
export const storyGold = i => 150 * (i + 1);
export function advance(S, rnd = Math.random) {
  setup(S); const c = STORY[S.story]; if (!c) return null;
  const [have, need] = c[3](S); if (have < need) return null;
  const gold = storyGold(S.story), item = drop(S, Math.min(6, S.story), .05 + S.story * .03, rnd); S.gold += gold; S.story++;
  return { gold, item };
}
// Liga: vier Meister, dann der Champion; der Mondkönig erst am Ende der Geschichte
export const LEAGUE = [
  { name: 'Bürgermeister Alwin', town: 'Silberhafen', team: [['muhli', 10], ['falter', 11], ['sprossi', 12]] },
  { name: 'Kräuterfrau Mirla', town: 'Moorbach', team: [['blob', 17], ['okto', 18], ['koi', 19]] },
  { name: 'Runenschmied Kord', town: 'Felsenruh', team: [['wuehli', 24], ['grunzi', 25], ['zyklo', 26]] },
  { name: 'Sterndeuterin Nara', town: 'Sternwacht', team: [['geistel', 31], ['schatti', 32], ['nachtnatter', 33]] },
  { name: 'Champion Rubin', town: 'Liga', team: [['k_drako', 40], ['k_biest', 41], ['k_eulin', 42]] },
];
export const KING = { name: 'Der Mondkönig', town: 'Mondthron', team: [['sturmfuerst', 46], ['glutschwinge', 48], ['moosgrimm', 50]] };

// ---------- Die Schmiede ----------
export const TIERS = [
  { name: 'Holzschmiede', cost: { holz: 10, kraut: 6 } }, { name: 'Kupferschmiede', cost: { stein: 10, kupfer: 8 } }, { name: 'Silberschmiede', cost: { eis: 10, silber: 8 } },
  { name: 'Glutschmiede', cost: { obsidian: 10, glut: 8 } }, { name: 'Sturmschmiede', cost: { sturmglas: 10, titan: 8 } }, { name: 'Dämonenschmiede', cost: { daemonit: 10, sternerz: 8 } },
];
const afford = (S, cost) => Object.entries(cost).every(([k, v]) => (S.mats[k] || 0) >= v);
const take = (S, cost) => { for (const [k, v] of Object.entries(cost)) S.mats[k] -= v; };
export function craft(S, slot, tier, rnd = Math.random) {
  const T = TIERS[tier]; setup(S); if (!afford(S, T.cost) || S.loot.length >= BAG) return null;
  take(S, T.cost);
  let it; do it = makeItem(1 + tier * 1.6, tier * .03, rnd); while (it.slot !== slot);
  S.loot.push(it); S.stats.crafted++; return it;
}
// Werte neu würfeln: Seltenheit, Stufe und Edelstein bleiben
export const REROLL = 4;
export function reroll(S, id, rnd = Math.random) {
  const it = S.loot.find(x => x.id === id); if (!it || (S.ore || 0) < REROLL) return false;
  S.ore -= REROLL; const main = SLOTS[it.slot].stat, extra = Object.keys(it.v).length - 1, strength = Math.max(score(it) / (1 + extra * .6), 1) / 1.1 ** (it.up || 0);
  const roll = (k, f) => Math.max(1, Math.round(STATS[k][1] * strength * f * (.775 + rnd() * .45) * 1.1 ** (it.up || 0)));
  const v = { [main]: roll(main, 1) };
  for (let i = 0; i < extra; i++) { const rest = Object.keys(STATS).filter(k => !v[k]), k = rest[rnd() * rest.length | 0]; v[k] = roll(k, .6); }
  it.v = v; return true;
}
export const GEMS = {
  rubin: { name: 'Rubin', pic: 't_gem_rot', stat: 'dmg', n: 8, cost: { glut: 4, kupfer: 6 } },
  smaragd: { name: 'Smaragd', pic: 't_gem_gruen', stat: 'hp', n: 30, cost: { kraut: 12, silber: 4 } },
  topas: { name: 'Topas', pic: 't_gem_gelb', stat: 'gold', n: 8, cost: { kupfer: 8, stein: 8 } },
  saphir: { name: 'Saphir', pic: 't_gem_blau', stat: 'speed', n: 5, cost: { eis: 8, silber: 4 } },
};
export function socket(S, id, gem) {
  const it = S.loot.find(x => x.id === id), G = GEMS[gem]; if (!it || !G || it.gem === gem || !afford(S, G.cost)) return false;
  take(S, G.cost); it.gem = gem; return true;
}
// Drei gleiche (Fach und Seltenheit) werden zu einem der nächsten Seltenheit
export const FUSE = 3;
export const fusable = S => Object.keys(SLOTS).flatMap(slot => [0, 1, 2, 3].map(rar => ({ slot, rar, list: (S.loot || []).filter(i => i.slot === slot && i.rar === rar && S.worn[slot] !== i.id) }))).filter(g => g.list.length >= 3);
export function fuse(S, slot, rar, rnd = Math.random) {
  const g = fusable(S).find(g => g.slot === slot && g.rar === rar); if (!g || (S.ore || 0) < FUSE) return null;
  const use = g.list.sort((a, b) => score(a) - score(b)).slice(0, 3), power = use.reduce((a, i) => a + Math.max(1, score(i)), 0) / 3;
  S.ore -= FUSE; S.loot = S.loot.filter(i => !use.includes(i));
  let it; do it = makeItem(Math.min(12, power / RARITY[rar].mult), 0, rnd); while (it.slot !== slot);
  const scale = RARITY[rar + 1].mult / RARITY[it.rar].mult; it.rar = rar + 1; for (const k in it.v) it.v[k] = Math.max(1, Math.round(it.v[k] * scale));
  if (it.rar >= 2 && Object.keys(it.v).length < 2) { const k = Object.keys(STATS).find(k => !it.v[k]); it.v[k] = Math.round(STATS[k][1] * RARITY[it.rar].mult * .6); }
  S.loot.push(it); return it;
}
