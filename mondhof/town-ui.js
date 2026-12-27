// Die begehbaren Dörfer, Beruf, Schicht-Spiel und Wegweiser
import * as R from './rules.js';
import * as M from './pets.js';
import * as T from './town.js';

export const TOWN_W = 12 * 16, TOWN_H = 26 * 16;
export function initTown(c) {
  const { S, open, close, btn, row, refresh, save, hud, sound, toast, banner, pic, mpic, need, $, g, img, tile, sprite, shadow, text, drawHero, ground, hero, walk, camera, setMode, goFarm, sky } = c;
  let id = null;
  const HOUSES = {
    silberhafen: [['elder', 'Rathaus', 64, 56, [12, 0, 4, 3]], ['job', 'Arbeitsamt', 8, 150, [16, 0, 3, 3]], ['work', 'Werkplatz', 124, 150, [19, 0, 3, 3]], ['deco', '', 14, 270, [0, 0, 4, 3]], ['deco', '', 116, 280, [29, 0, 4, 3]]],
    moorbach: [['elder', 'Kräuterhaus', 64, 80, [16, 0, 3, 3]], ['deco', '', 10, 200, [0, 0, 4, 3]], ['deco', '', 122, 240, [29, 0, 4, 3]]],
    felsenruh: [['elder', 'Schmiede', 66, 80, [19, 0, 3, 3]], ['deco', '', 12, 220, [29, 0, 4, 3]], ['deco', '', 120, 190, [0, 0, 4, 3]]],
    sternwacht: [['elder', 'Sternwarte', 62, 70, [12, 0, 4, 3]], ['deco', '', 12, 230, [16, 0, 3, 3]], ['deco', '', 124, 220, [19, 0, 3, 3]]],
  };
  // Bewohner, die umherlaufen und etwas zu sagen haben
  const PEOPLE = {
    silberhafen: [['n_Villager', 'Die Fischer zahlen gut – wenn man das Netz trifft.'], ['n_OldWoman', 'Ein Beruf ist fürs Leben. Wähl mit Bedacht.']],
    moorbach: [['n_Villager', 'Nachts hört man es aus dem Moor blubbern.'], ['n_Hunter', 'Ohne Laterne gehe ich in keine Höhle.']],
    felsenruh: [['n_OldMan', 'Kord schmiedet nur für Leute, die anpacken.'], ['n_Villager', 'Frisch hier? Zieh dich warm an.']],
    sternwacht: [['n_OldWoman', 'Legenden mögen die Nacht.'], ['n_Hunter', 'Von hier sieht man bis zu deinem Hof.']],
  };
  const spot = (i, now) => { const a = now * .22 + i * 3; return [i ? 134 + Math.sin(a) * 22 : 54 + Math.sin(a) * 24, i ? 340 : 246, Math.cos(a) > 0 ? 3 : 2]; };
  let last = 0;
  const house = h => ({ kind: h[0], name: h[1], x: h[2], y: h[3], src: h[4], w: h[4][2] * 16, h: h[4][3] * 16 });
  const bar = () => { const t = T.TOWNS[id]; $('modebar').innerHTML = `<div class="got">${t.name} · tippe auf Häuser und Leute</div><div class="actions"><button data-mode="leave" class="go">Zurück zum Hof</button></div>`; };

  function enter(town) { close(); id = town; setMode('town'); Object.assign(hero, { x: 96, y: 372, to: null, then: null, face: 1 }); bar(); hud(); banner(T.TOWNS[town].name); }
  function exit() { id = null; }

  function draw(now) {
    const t = T.TOWNS[id], [cx, cy, K] = camera(TOWN_W, TOWN_H);
    g.setTransform(K, 0, 0, K, -cx * K, -cy * K); g.imageSmoothingEnabled = false;
    ground(cx, cy, t.floor, t.alt);
    g.fillStyle = '#d9a066aa'; g.fillRect(88, 112, 16, 280); g.fillRect(24, 204, 144, 14);
    let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { const x = 8 + rnd() * 168, y = 30 + rnd() * 372, d = t.deco[rnd() * t.deco.length | 0]; if (!(x > 74 && x < 104) && !(y > 192 && y < 220)) tile('Nature', d[0], d[1], x, y); }
    if (t.water) { g.fillStyle = '#4a7ac8'; g.beginPath(); g.ellipse(34, 374, 30, 17, 0, 0, 7); g.fill(); g.fillStyle = '#6aa0e8'; g.beginPath(); g.ellipse(34, 372, 24, 12, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff88'; for (let i = 0; i < 4; i++) g.fillRect(18 + i * 9 + Math.sin(now * 2 + i) * 3, 366 + (i % 2) * 9, 5, 1); }
    const things = [];
    last = now;
    PEOPLE[id].forEach(([npc], i) => { const [x, y, dir] = spot(i, now); things.push([y + 8, () => { shadow(x, y + 6, 6); sprite(npc, dir * 16, (now * 5 | 0) % 4 * 16, 16, 16, x, y); }]); });
    for (let y = -10; y < TOWN_H; y += 30) for (const x of [-20, TOWN_W - 12]) things.push([y + 30, () => tile('Nature', id === 'felsenruh' ? 8 : id === 'silberhafen' || id === 'sternwacht' ? 4 : 0, 0, x, y, 2, 2)]);
    for (const h of HOUSES[id].map(house)) things.push([h.y + h.h, () => { g.drawImage(img.House, h.src[0] * 16, h.src[1] * 16, h.w, h.h, h.x, h.y, h.w, h.h); }]);
    things.push([150, () => { shadow(96, 144, 6); sprite(t.elder, 0, 0, 16, 16, 96, 136); }]);
    const p = id === 'silberhafen' && T.partner(S);
    if (p) things.push([232, () => { shadow(146, 230, 6); sprite('m_' + M.petSprite(p, S.pets[p].lvl), 0, (now * 4 | 0) % 4 * 16, 16, 16, 146, 224); }]);
    things.push([hero.y + 8, () => drawHero(hero.x, hero.y, hero.face, !!hero.to, hero.t)]);
    things.sort((a, b) => a[0] - b[0]).forEach(x => x[1]());
    for (const h of HOUSES[id].map(house)) if (h.name) text(h.name, h.x + h.w / 2, h.y - 1, '#fff', 7);
    text(t.who.split(' ').pop(), 96, 124, '#ffe27a', 7);
    if (T.step(S, id) < 3) text('!', 96, 116 + Math.sin(now * 5) * 1.5, '#ffd23a', 11);
    sky(now);
  }
  function tap(x, y) {
    const hit = Math.abs(x - 96) < 14 && y > 118 && y < 156 ? { kind: 'elder', at: [96, 164] } : HOUSES[id].map(house).filter(h => h.name).map(h => ({ ...h, at: [h.x + h.w / 2, h.y + h.h + 10] })).find(h => x >= h.x - 4 && x <= h.x + h.w + 4 && y >= h.y - 8 && y <= h.y + h.h + 6);
    const who = PEOPLE[id].find((_, i) => { const [px, py] = spot(i, last); return Math.hypot(x - px, y - py) < 14; });
    if (who && !hit) { sound('click'); return toast(`„${who[1]}“`); }
    if (hit) return walk(...hit.at, () => { sound('click'); hit.kind === 'elder' ? elder() : hit.kind === 'job' ? jobCentre() : work(); });
    walk(Math.max(10, Math.min(TOWN_W - 10, x)), Math.max(48, Math.min(TOWN_H - 20, y)));
  }

  // ---------- Bitte und Meisterwerk ----------
  function elder() {
    open(() => {
      const t = T.TOWNS[id], i = T.step(S, id), s = t.steps[i];
      if (!s) return `<h2>${t.who}</h2><p class="good">Du hast ${t.name} gerettet.</p><p>Dein Meisterwerk: <b>${t.upgrade.name}</b><br>${t.upgrade.info}</p>`;
      const ok = Object.entries(s[1]).every(([k, v]) => (k === 'gold' ? S.gold : k in S.mats ? S.mats[k] : S.crops[k]) >= v);
      return `<h2>${t.who}</h2><p>Bitte ${i + 1} von 3: „${s[0]}“</p><p class="cost center">${need(s[1])}</p><p>Nach der dritten Bitte: <b>${t.upgrade.name}</b> – ${t.upgrade.info}</p>
        ${btn('Helfen', () => { const r = T.helpTown(S, id); if (!r) return; save(); hud(); sound('win'); banner(r.done ? `★ ${t.upgrade.name}!` : `+${r.gold} Gold, +${r.stones} Fangsteine`); refresh(); }, 'wide go', !ok)}`;
    });
  }

  // ---------- Beruf ----------
  function jobCentre() {
    open(() => {
      if (!S.job) return `<h2>Arbeitsamt</h2><p>Wähle deinen Beruf. <b>Du kannst nur einmal wählen.</b></p>${Object.entries(T.JOBS).map(([k, j]) => row(`<span class="orb">${j.icon}</span>`, j.name, `${j.perk}<br>Helfer: ${j.helpers.map(h => M.SPECIES[h].names[0]).join(', ')}`, btn('Wählen', () => confirmJob(k)))).join('')}`;
      const j = T.JOBS[S.job.id], mine = j.helpers.filter(h => S.pets[h]), p = T.partner(S);
      return `<h2>${j.icon} ${j.name}</h2><p>Rang ${T.rank(S)} von 10 · ${S.shifts.n} Schichten</p><p class="good">Dein Buff: ${{ gaertner: `+${T.power(S)} Pflanzen pro Ernte`, bergmann: `+${T.power(S)} Rohstoffe pro Abbau`, fischer: `+${T.power(S)} Fisch pro Fang`, jaeger: `+${T.power(S) * 10} % Schaden und Gold` }[S.job.id]}</p>
        <h3>Arbeitspartner</h3><p>Er verstärkt deinen Buff und macht die Arbeit leichter.</p>${mine.map(h => row(mpic(h, S.pets[h].lvl, 40), M.petName(h, S.pets[h].lvl), '', btn(p === h ? '✓ Partner' : 'Mitnehmen', () => { T.setPartner(S, h); save(); sound('click'); refresh(); }, p === h ? 'go' : ''))).join('') || `<p>Noch keiner. Fang ${j.helpers.map(h => M.SPECIES[h].names[0]).join(' oder ')}.</p>`}`;
    });
  }
  function confirmJob(k) {
    const j = T.JOBS[k];
    open(() => `<h2>${j.icon} ${j.name}?</h2><p>Diese Wahl ist <b>endgültig</b>.</p>${btn(`Ja, ich werde ${j.name}`, () => { T.chooseJob(S, k); save(); hud(); sound('win'); banner(`Du bist jetzt ${j.name}!`); jobCentre(); }, 'wide go')}${btn('Noch überlegen', jobCentre, 'wide')}`);
  }

  // ---------- Schicht: fünfmal im richtigen Moment tippen ----------
  let game = null;
  function work() {
    if (!S.job) return toast('Hol dir zuerst im Arbeitsamt einen Beruf.');
    const j = T.JOBS[S.job.id];
    open(() => `<h2>${j.icon} ${j.work}</h2><p>Tippe fünfmal genau dann, wenn der Zeiger im grünen Feld ist. Je mehr Treffer, desto mehr Lohn.</p><p>Heute noch ${T.shiftsLeft(S)} von ${T.SHIFTS_PER_DAY} Schichten · bis ${T.wage(S, 5)} Gold</p>
      ${btn(T.shiftsLeft(S) ? 'Schicht beginnen' : 'Feierabend – komm nach dem nächsten Ausflug', () => { game = { t: 0, n: 0, hits: 0, at: .2 + Math.random() * .6, w: T.zone(S), speed: .7 }; play(); }, 'wide go', !T.shiftsLeft(S))}`);
  }
  function play() {
    open(() => `<h2>${T.JOBS[S.job.id].work}</h2><p class="big">${'●'.repeat(game.hits)}${'✕'.repeat(game.n - game.hits)}${'○'.repeat(5 - game.n)}</p><div class="meter"><i style="left:${(game.at - game.w / 2) * 100}%;width:${game.w * 100}%"></i><b id="pin"></b></div><button id="strike" class="wide go">Jetzt!</button>`, true);
    $('strike').addEventListener('pointerdown', strike);
  }
  function strike(e) {
    e.preventDefault(); if (!game) return;
    const pos = Math.abs((game.t * game.speed) % 2 - 1), ok = Math.abs(pos - game.at) <= game.w / 2 + .01;
    game.n++; if (ok) game.hits++; sound(ok ? 'chest' : 'click', ok ? .5 : .3);
    if (game.n < 5) { game.at = .15 + Math.random() * .7; game.speed += .09; return play(); }
    const hits = game.hits, r = T.finishShift(S, hits); game = null; save(); hud(); sound('win', .6);
    open(() => `<h2 class="gold">Feierabend!</h2><p>${hits} von 5 Treffern</p><p class="big">+${r.gold} Gold</p>${r.rankUp ? `<p class="good">Beförderung: Rang ${r.rankUp}!</p>` : ''}${btn('Weiter', work, 'wide go')}`);
  }
  function tick(dt) { const pin = game && $('pin'); if (!pin) return; game.t += dt; pin.style.left = Math.abs((game.t * game.speed) % 2 - 1) * 100 + '%'; }

  // ---------- Wegweiser ----------
  function signpost() {
    open(() => `<h2>Wegweiser</h2><p>Du bist <b>Level ${T.level(S)}</b> (${T.xp(S) - T.xpFor(T.level(S))} / ${T.xpFor(T.level(S) + 1) - T.xpFor(T.level(S))} Erfahrung).<br>Alles, was du tust, bringt Erfahrung. Jedes Level: +3 Leben und +1 % Schaden.</p>${Object.entries(T.TOWNS).map(([k, t]) => { const why = T.townLocked(S, k);
      return row(`<span class="orb">${why ? '🔒' : '🏘️'}</span>`, t.name, why || `${T.step(S, k) >= 3 ? '✓ ' : ''}${t.upgrade.name}: ${t.upgrade.info}${k === 'silberhafen' ? '<br>Hier gibt es Berufe.' : ''}`, why ? '' : btn('Hinreisen', () => enter(k), 'go')); }).join('')}`);
  }
  return { get id() { return id; }, enter, exit, draw, tap, tick, signpost, work, jobCentre, elder };
}
