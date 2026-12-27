// Blutmond-Expedition (heimkehren oder tiefer gehen?) und die Tagestafel
import * as W from './world.js';
import * as M from './pets.js';
import * as XT from './extras.js';

const OMENS = [
  { id: 'gier', name: 'Fluch der Gier', text: 'Doppeltes Gold und Erz, aber keine Heiltränke.' },
  { id: 'jagd', name: 'Wilder Mond', text: 'Gegner sind stärker, Fundstücke viel besser.' },
  { id: 'quell', name: 'Segen der Quelle', text: 'Nach jedem Kampf heilt dein Team etwas, dafür weniger Gold.' },
  { id: 'vorrat', name: 'Voller Beutel', text: 'Du startest mit vier Heiltränken.' },
];
const WAYS = {
  kampf: ['Kampf', 'Sichere Beute'], elite: ['Elite', 'Schwer, aber ein Fundstück'], lager: ['Lager', 'Team erholt sich'],
  schrein: ['Blutschrein', 'Beute verdoppeln oder verlieren'], haendler: ['Händler', 'Trank für Beutegold'], unbekannt: ['Unbekannt', 'Schatz, Falle oder Hinterhalt'],
};
export function initBlood(c) {
  const { S, open, close, btn, row, refresh, save, hud, sound, toast, coin, mpic, fight } = c;
  const run = () => S.blood;
  const foesPool = () => Object.values(M.SPECIES).filter(s => !s.legend);
  const level = () => Math.max(3, Math.round(S.team.reduce((a, id) => a + S.pets[id].lvl, 0) / S.team.length * .75));
  const mult = r => (1 + r.depth * .25) * (r.omen === 'gier' ? 2 : r.omen === 'quell' ? .75 : 1);
  // Nach einer Station ohne Kampf gibt es keine zweite zum Durchschlendern
  function ways(r, safe = false) {
    const pool = (safe ? ['elite', 'unbekannt'] : ['elite', 'lager', 'schrein', 'haendler', 'unbekannt', 'unbekannt']).sort(() => Math.random() - .5);
    r.ways = ['kampf', ...pool.filter((w, i) => pool.indexOf(w) === i).slice(0, 2)];
  }
  function start() {
    const omen = OMENS[Math.random() * OMENS.length | 0].id;
    S.blood = { depth: 0, omen, hp: {}, potions: omen === 'gier' ? 0 : omen === 'vorrat' ? 4 : 2, gold: 0, ore: 0, items: [], log: 'Der Blutmond geht auf.' };
    for (const id of S.team) S.blood.hp[id] = 1;
    ways(S.blood); save(); show();
  }
  function loot(r, gold, ore, item) {
    const g = Math.round(gold * mult(r)), o = Math.round(ore * (r.omen === 'gier' ? 2 : 1)); r.gold += g; r.ore += o;
    let out = `+${g} Gold${o ? `, +${o} Mondstaub` : ''}`;
    if (item) { const it = XT.makeItem(Math.min(9, 1 + r.depth / 2), r.depth * .02 + (r.omen === 'jagd' ? .15 : 0)); r.items.push(it); out += `, ${XT.RARITY[it.rar].name}: ${it.name}`; }
    return out;
  }
  function next(r, msg, safe) { r.depth++; r.log = msg; S.bloodStations = (S.bloodStations || 0) + 1; S.bloodBest = Math.max(S.bloodBest || 0, r.depth); ways(r, safe); save(); show(); }
  function battle(r, elite) {
    const pool = foesPool(), lvl = level() + Math.floor(r.depth * 1.5) + (r.omen === 'jagd' ? 3 : 0) + (elite ? 4 : 0), n = Math.min(3, 1 + (r.depth > 2) + (r.depth > 6));
    const team = Array.from({ length: n }, () => [pool[Math.random() * pool.length | 0].id, lvl]);
    r.fighting = elite ? 'elite' : 'kampf'; save();
    const B = W.startMatch(S, { team }, 'blood');
    for (const f of B.mine) f.hp = Math.round(f.max * (r.hp[f.id] ?? 1));
    B.mine = B.mine.filter(f => f.hp > 0); B.heal = r.potions;
    close(); fight(B);
  }
  function fightEnd(B) {
    const r = run(); if (!r) return; const elite = r.fighting === 'elite'; r.fighting = null; r.potions = B.heal;
    for (const id in r.hp) { const f = B.mine.find(f => f.id === id); r.hp[id] = f ? f.hp / f.max : 0; }
    if (B.over !== 'won') { if (B.mine.some(f => f.hp > 0)) { r.gold >>= 1; r.ore >>= 1; return next(r, 'Du bist geflohen und hast die halbe Beute verloren.'); } return fallen(); }
    if (r.omen === 'quell') for (const id in r.hp) if (r.hp[id] > 0) r.hp[id] = Math.min(1, r.hp[id] + .2);
    for (const id of S.team) M.giveXp(S, id, 10 + r.depth * 4);
    next(r, 'Sieg! ' + loot(r, elite ? 140 : 70, elite ? 3 : 1, elite || Math.random() < .2));
  }
  function choose(way) {
    const r = run(), rnd = Math.random();
    if (way === 'kampf' || way === 'elite') return battle(r, way === 'elite');
    if (way === 'lager') { for (const id in r.hp) r.hp[id] = Math.min(1, r.hp[id] + .45); sound('water'); return next(r, 'Ihr ruht am Feuer. Dein Team erholt sich.', true); }
    if (way === 'schrein') { if (rnd < .55) { r.gold = r.gold * 2 + 50; r.ore = r.ore * 2 + 1; sound('win'); return next(r, 'Der Schrein verdoppelt deine Beute!', true); } r.gold >>= 1; r.ore >>= 1; sound('over'); return next(r, 'Der Schrein verschlingt die halbe Beute.', true); }
    if (way === 'haendler') { const price = 60 + r.depth * 10; if (r.omen !== 'gier' && r.gold >= price) { r.gold -= price; r.potions++; sound('coin'); return next(r, `Du kaufst einen Heiltrank für ${price} Beutegold.`, true); } return next(r, r.omen === 'gier' ? 'Der Händler meidet Verfluchte.' : 'Du hast zu wenig Beutegold. Er zieht weiter.', true); }
    if (rnd < .45) { sound('chest'); return next(r, 'Eine vergessene Truhe! ' + loot(r, 110, 2, Math.random() < .5)); }
    if (rnd < .72) { for (const id in r.hp) if (r.hp[id] > 0) r.hp[id] = Math.max(.05, r.hp[id] - .25); sound('hurt'); return next(r, 'Eine Dornenfalle! Dein Team wird verletzt.'); }
    toast('Hinterhalt!'); battle(r, true);
  }
  function home() {
    const r = run(); XT.setup(S); S.gold += r.gold; S.ore = (S.ore || 0) + r.ore; for (const it of r.items) S.loot.push(it);
    while (S.loot.length > XT.BAG) XT.sell(S, S.loot.filter(i => S.worn[i.slot] !== i.id).sort((a, b) => XT.score(a) - XT.score(b))[0].id);
    const text = `${r.depth} Stationen · +${r.gold} Gold · +${r.ore} Mondstaub · ${r.items.length} Fundstücke`; S.blood = null; save(); hud(); sound('win');
    open(() => `<h2 class="gold">Heil zurück!</h2><p>${text}</p><p class="hint">Deine tiefste Tour: ${S.bloodBest || 0} Stationen</p>${btn('Weiter', close, 'wide go')}`, true);
  }
  function fallen() {
    const r = run(), keep = it => { if (it) { XT.setup(S); S.loot.push(it); } S.blood = null; save(); close(); };
    sound('over');
    open(() => `<h2>Gefallen</h2><p>Nach ${r.depth} Stationen ist der Rucksack verloren.${r.items.length ? ' Ein Fundstück kannst du retten:' : ''}</p>${r.items.map(it => btn(`<span style="color:${XT.RARITY[it.rar].color}">${XT.RARITY[it.rar].name}: ${it.name}</span>`, () => keep(it), 'card')).join('')}${r.items.length ? '' : btn('Zurück zum Hof', () => keep(null), 'wide go')}`, true);
  }
  function show() {
    const r = run(); if (!r) return intro(); if (r.fighting) { r.fighting = null; r.gold >>= 1; r.ore >>= 1; r.log = 'Der Kampf wurde abgebrochen. Die halbe Beute ist weg.'; ways(r); save(); }
    if (Object.values(r.hp).every(h => h <= 0)) return fallen();
    const O = OMENS.find(o => o.id === r.omen);
    open(() => `<h2>Station ${r.depth + 1}</h2><p class="hint"><b>${O.name}:</b> ${O.text}</p><div class="moon">${Array.from({ length: 10 }, (_, i) => `<i class="${i < r.depth ? 'on' : ''}"></i>`).join('')}</div>
      <p class="good">${r.log}</p>
      <div class="teamrow">${Object.entries(r.hp).filter(([id]) => S.pets[id]).map(([id, h]) => `<div>${mpic(id, S.pets[id].lvl, 36)}<span class="xpline"><i style="width:${h * 100}%"></i></span></div>`).join('')}<div><b>${r.potions}</b><small>Tränke</small></div></div>
      <div class="detail center"><small>Rucksack</small><b>${r.gold} ${coin()} · ${r.ore} Mondstaub · ${r.items.length} Fundstücke</b></div>
      <h3>Tiefer gehen</h3>${r.ways.map(w => btn(`<b>${WAYS[w][0]}</b><small>${WAYS[w][1]}</small>`, () => choose(w), `wide ${w === 'elite' ? 'violet' : ''}`)).join('')}
      ${btn('Heimkehren und Beute sichern', home, 'wide go', !r.depth)}`);
  }
  function intro() {
    if (!S.team.length) return toast('Du brauchst zuerst einen Mondling.');
    open(() => `<h2>Blutmond-Expedition</h2><p>Sammle Beute in deinem Rucksack. Sie gehört dir erst, wenn du <b>heil zurückkommst</b>. Jede Station wird gefährlicher und lohnender.</p><p class="hint">Deine Mondlinge heilen unterwegs nicht von selbst. Tiefste Tour: ${S.bloodBest || 0} Stationen</p>${btn('Losziehen', start, 'wide go')}`);
  }

  // ---------- Tagestafel ----------
  const TASKS = {
    ernte: ['Ernte Pflanzen', 6, () => S.stats.harvest || 0], fang: ['Fange Mondlinge', 2, () => S.stats.caught || 0], orte: ['Entdecke besondere Orte', 3, () => S.stats.places || 0],
    fisch: ['Angle Fische', 4, () => Object.values(S.fish || {}).reduce((a, b) => a + b, 0)], blut: ['Schaffe Blutmond-Stationen', 4, () => S.bloodStations || 0],
    arena: ['Gewinne in der Arena', 2, () => S.arena || 0], tier: ['Sammle auf dem Tierhof', 4, () => S.ranchCount || 0],
  };
  function board() {
    if (S.board?.list.every(t => t.done)) S.board = null;
    if (!S.board) {
      const keys = Object.keys(TASKS).filter(k => (k !== 'tier' || Object.keys(S.ranch?.own || {}).length) && (k !== 'blut' || S.bloodBest)).sort(() => Math.random() - .5).slice(0, 3);
      S.board = { list: keys.map(k => ({ k, from: TASKS[k][2](), done: false })) }; save();
    }
    return S.board.list.map(t => { const [name, need, value] = TASKS[t.k]; return { ...t, t, name, need, have: Math.min(need, value() - t.from) }; });
  }
  const ready = () => board().filter(x => !x.done && x.have >= x.need).length;
  function claim(x) {
    const gold = 120 + 40 * (Math.min(20, S.boards || 0)); x.t.done = true; S.gold += gold; S.ore = (S.ore || 0) + 2; let msg = `+${gold} Gold, +2 Mondstaub`;
    if (S.board.list.every(t => t.done)) { S.boards = (S.boards || 0) + 1; const it = XT.drop(S, Math.min(8, 2 + S.boards / 3), .15); msg = `Tafel geschafft! ${XT.RARITY[it.rar].name}: ${it.name}`; }
    save(); hud(); sound('win'); toast(msg); refresh();
  }
  function tasks() {
    open(() => `<h2>Tagestafel</h2><p class="hint">Schaffst du alle drei, gibt es ein Fundstück und sofort eine neue Tafel. Erledigt: ${S.boards || 0}</p>${board().map(x => row(`<span class="orb">${x.done ? '✓' : `${x.have}/${x.need}`}</span>`, x.name, 'Belohnung: Gold und Mondstaub', btn(x.done ? '✓' : 'Abholen', () => claim(x), 'go', x.done || x.have < x.need))).join('')}`);
  }
  return { expedition: show, fightEnd, choose, home, tasks, ready, board, claim };
}
