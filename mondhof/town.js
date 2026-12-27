// Persönliches Level, Beruf, Arbeitspartner und die Dörfer (reine Regeln, ohne world.js)

export function migrate(S) {
  S.job ??= null; S.shifts ||= { n: 0, day: 0, today: 0 }; S.chains ||= {}; S.upgrades ||= {}; S.seen ||= 1;
  return S;
}

// ---------- Dein Level: alles, was du tust, zählt (auch was du schon getan hast) ----------
export const xp = S => { const t = S.stats; return Math.round((t.harvest || 0) * 4 + (t.kills || 0) * .5 + (t.gathered || 0) * 2 + (t.crafted || 0) * 8 + (t.caught || 0) * 25 + (t.bosses || 0) * 100 + (t.orders || 0) * 20 + (t.eggs || 0) * 40 + (S.shifts?.n || 0) * 30 + (S.cave?.best || 0) * 15 + (S.arena || 0) * 15); };
export const xpFor = l => 40 * (l - 1) * l;
export const level = S => Math.floor((1 + Math.sqrt(1 + xp(S) / 10)) / 2);
export const levelBonus = S => ({ hp: 3 * (level(S) - 1), dmg: .01 * (level(S) - 1) });

// ---------- Berufe: nur einmal wählbar ----------
export const JOBS = {
  gaertner: { name: 'Gärtner', icon: '🌱', work: 'Setzlinge ziehen', perk: 'pro Ernte mehr Pflanzen und Gold', helpers: ['sprossi', 'falter', 'pilzling'] },
  bergmann: { name: 'Bergmann', icon: '⛏️', work: 'Erz schlagen', perk: 'pro Abbau mehr Rohstoffe und Gold', helpers: ['wuehli', 'knochi', 'zyklo'] },
  fischer: { name: 'Fischer', icon: '🎣', work: 'Netze einholen', perk: 'pro Fang mehr Fisch und Gold', helpers: ['blubbi', 'okto', 'flossi'] },
  jaeger: { name: 'Jäger', icon: '🏹', work: 'Fährten lesen', perk: 'mehr Schaden und Gold auf der Jagd', helpers: ['zuendel', 'geistel', 'drako'] },
  koch: { name: 'Koch', icon: '🍲', work: 'Suppe abschmecken', perk: 'Gold beim Kochen und Brauen', helpers: ['pilzling', 'glibber', 'larvi'] },
  handwerker: { name: 'Handwerker', icon: '🔨', work: 'Nägel einschlagen', perk: 'Gold für alles, was du an der Werkbank baust', helpers: ['bambi', 'wuehli', 'larvi'] },
  entdecker: { name: 'Entdecker', icon: '🧭', work: 'Karten zeichnen', perk: 'Gold für jeden entdeckten Ort', helpers: ['eulin', 'pieps', 'falter'] },
  trainer: { name: 'Trainer', icon: '🥊', work: 'Kämpfe vormachen', perk: 'Gold für gewonnene Kämpfe und Fänge', helpers: ['echsi', 'biest', 'spinni'] },
  haendler: { name: 'Händler', icon: '💰', work: 'Ware feilschen', perk: 'mehr Gold für Aufträge', helpers: ['zischel', 'glubsch', 'okto'] },
};
export const rank = S => Math.min(10, 1 + Math.floor(S.shifts.n / 5));
// Arbeitspartner: ein passendes Monster, das du besitzt
export const partner = S => { const j = S.job && JOBS[S.job.id]; return j && S.job.helper && j.helpers.includes(S.job.helper) && S.pets[S.job.helper] ? S.job.helper : null; };
export function chooseJob(S, id) { if (S.job || !JOBS[id]) return false; S.job = { id, helper: null }; return true; }
export function setPartner(S, pet) { if (!S.job || !JOBS[S.job.id].helpers.includes(pet) || !S.pets[pet]) return false; S.job.helper = pet; return true; }
// Stärke des Buffs: 1, mit Partner 2, ab Rang 5 eins mehr
export const power = S => S.job ? 1 + (partner(S) ? 1 : 0) + (rank(S) >= 5 ? 1 : 0) : 0;
export const extra = (S, id) => S.job?.id === id ? power(S) : 0;

// Jeder Beruf verdient bei seiner eigenen Arbeit: Gold pro Ernte, Abbau oder Fang
const TIP = { gaertner: price => price * .3, bergmann: region => 1 + region * .5, fischer: region => 2 + region,
  koch: value => value, handwerker: parts => parts, entdecker: region => 8 + 5 * region, trainer: level => 5 + level * 1.5, haendler: gold => gold * .2 };
export function tip(S, id, value) { if (S.job?.id !== id) return 0; const gold = Math.round(power(S) * TIP[id](value)); S.gold += gold; return gold; }
export const HUNT_GOLD = .06; // Jäger: Anteil zusätzliches Gold je Buff-Stufe

// ---------- Schichten ----------
export const SHIFTS_PER_DAY = 3;
export const shiftsLeft = S => SHIFTS_PER_DAY - (S.shifts.day === S.day ? S.shifts.today : 0);
export const zone = S => .16 + (partner(S) ? .08 : 0); // Breite der grünen Zone
export const wage = (S, hits) => Math.round((40 + rank(S) * 20) * (.4 + hits * .2) * (S.upgrades.meisterbrief ? 1.5 : 1));
export function finishShift(S, hits) {
  if (!S.job || shiftsLeft(S) < 1) return null;
  const before = rank(S), gold = wage(S, hits);
  if (S.shifts.day !== S.day) { S.shifts.day = S.day; S.shifts.today = 0; }
  S.shifts.today++; S.shifts.n++; S.gold += gold;
  return { gold, rankUp: rank(S) > before ? rank(S) : 0 };
}

// ---------- Dörfer: jedes hat eine Bitte in drei Schritten und danach ein dauerhaftes Meisterwerk ----------
export const TOWNS = {
  silberhafen: { name: 'Silberhafen', level: 3, boss: 0, floor: [0, 5], alt: [[1, 5], [2, 5]], deco: [[12, 11], [13, 11], [13, 12]], water: true, path: [0, 0], elder: 'n_OldMan', who: 'Bürgermeister Alwin',
    upgrade: { id: 'meisterbrief', name: 'Meisterbrief', info: '+50 % Lohn bei jeder Schicht' },
    steps: [['Der Kai ist morsch.', { holz: 30 }], ['Die Stadt hat Hunger.', { sonne: 20, fisch: 8 }], ['Der Leuchtturm braucht neue Beschläge.', { kupfer: 15, gold: 500 }]] },
  moorbach: { name: 'Moorbach', level: 5, boss: 1, floor: [0, 12], alt: [[1, 12], [2, 12]], deco: [[0, 11], [1, 11], [3, 10], [6, 11]], water: true, path: [0, 7], elder: 'n_OldWoman', who: 'Kräuterfrau Mirla',
    upgrade: { id: 'laterne', name: 'Moorlaterne', info: 'In Höhlen nie wieder Fallen und ein Heiltrank mehr' },
    steps: [['Mein Kessel ist leer.', { kraut: 30 }], ['Das Fieber geht um.', { mohn: 12, fisch: 10 }], ['Für die Laterne fehlt das Licht.', { kupfer: 25, mond: 6 }]] },
  felsenruh: { name: 'Felsenruh', level: 8, boss: 2, floor: [0, 19], alt: [[1, 19], [2, 19]], deco: [[4, 12], [9, 12]], path: [0, 14], elder: 'n_Hunter', who: 'Runenschmied Kord',
    upgrade: { id: 'runenklinge', name: 'Runenklinge', info: '+20 % Schaden auf der Jagd' },
    steps: [['Die Esse ist kalt.', { holz: 60, stein: 30 }], ['Ohne Erz keine Klinge.', { kupfer: 30, silber: 15 }], ['Die Runen brauchen ewiges Eis.', { eis: 30, gold: 2000 }]] },
  sternwacht: { name: 'Sternwacht', level: 12, boss: 3, floor: [11, 19], alt: [[12, 19], [13, 19]], deco: [[1, 14], [2, 14], [6, 12]], path: [11, 14], elder: 'n_Villager', who: 'Sterndeuterin Nara',
    upgrade: { id: 'kompass', name: 'Sternenkompass', info: 'Legenden doppelt so oft, +15 % Fangchance' },
    steps: [['Die Kuppel ist eingestürzt.', { stein: 80, silber: 25 }], ['Die Linse muss geschliffen werden.', { eis: 40, mond: 15 }], ['Nur Sternenglut weckt den Kompass.', { obsidian: 30, glut: 20, kristall: 8 }]] },
};
export const ORDER = ['silberhafen', 'moorbach', 'felsenruh', 'sternwacht'];
export const townLocked = (S, id) => { const t = TOWNS[id]; return t.boss && !S.cleared[t.boss - 1] ? `Besiege zuerst den Boss in Welt ${t.boss}.` : level(S) < t.level ? `Ab Level ${t.level} (du bist ${level(S)}).` : ''; };
export const step = (S, id) => S.chains[id] || 0;
const stock = (S, k) => k === 'gold' ? S.gold : k in (S.mats || {}) ? S.mats[k] : S.crops[k] || 0;
export function helpTown(S, id) {
  const t = TOWNS[id], i = step(S, id), s = t.steps[i];
  if (!s || townLocked(S, id) || Object.entries(s[1]).some(([k, v]) => stock(S, k) < v)) return null;
  for (const [k, v] of Object.entries(s[1])) { if (k === 'gold') S.gold -= v; else if (k in S.mats) S.mats[k] -= v; else S.crops[k] -= v; }
  S.chains[id] = i + 1; const gold = 150 * (i + 1) * t.level / 3 | 0; S.gold += gold; S.stones += 3 + i;
  const done = S.chains[id] === t.steps.length; if (done) S.upgrades[t.upgrade.id] = 1;
  return { gold, stones: 3 + i, done };
}
