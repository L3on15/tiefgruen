// Oberfläche für Talente, Kochlabor, Weltbosse, Turm, Segelschiff und Dorfgeschichten
import * as D from './depth.js';

export function initDepth(c) {
  const { playerLevel, S, open, close, btn, row, refresh, save, hud, sound, toast, banner, coin, mpic, resPic, resName, cropPic, W, M, XT, X, earn, fight } = c;
  const item = it => it ? `<p class="good" style="color:${XT.RARITY[it.rar].color}"><b>${XT.RARITY[it.rar].name}: ${it.name}</b>${it.set ? ` · Set ${XT.SETS[it.set].name}` : ''}</p>` : '';
  const tag = e => `<u style="background:${M.TYPES[e].color};color:#1a1018">${M.TYPES[e].name}</u>`;

  // ---------- Talente ----------
  function talents(id) {
    open(() => {
      const p = S.pets[id];
      return `<h2>${M.petName(id, p.lvl, p.master)}</h2><p>${mpic(id, p.lvl, 64)}</p><p class="hint">Je Stufe wählst du eins von zwei. Die Wahl kannst du jederzeit ändern.</p>${D.TALENTS.map((t, i) => `<h3>Stufe ${t.at}</h3><div class="grid">${t.pick.map(([n, info], side) => { const on = p.tal?.[i] === side, ok = p.lvl >= t.at; return `<div class="tile ${on ? 'can' : ''}"><b>${n}</b><small>${info}</small>${btn(on ? '✓ Gewählt' : ok ? 'Wählen' : `🔒 ${t.at}`, () => { D.choose(S, id, i, side); save(); sound('level', .4); refresh(); }, 'violet', on || !ok)}</div>`; }).join('')}</div>`).join('')}${btn('Zurück zum Stall', c.stall, 'wide')}`;
    });
  }

  // ---------- Kochlabor ----------
  let pot = [], last = null;
  const ing = (k, s = 30) => k === 'fisch' || k === 'kraut' ? resPic(k, s) : cropPic(k, s);
  const ingName = k => k === 'fisch' || k === 'kraut' ? resName(k) : c.cropName(k);
  function lab() {
    pot = []; last = null;
    open(() => {
      const left = k => D.stockOf(S, k) - pot.filter(x => x === k).length, known = S.recipes || {};
      return `<h2>Kochlabor</h2><p class="hint">Wirf drei Zutaten in den Topf und finde neue Rezepte. Jede Entdeckung bringt 80 Gold.</p>
        <div class="pickrow">${[0, 1, 2].map(i => btn(pot[i] ? ing(pot[i]) : '?', () => { pot.splice(i, 1); refresh(); }, 'pick', !pot[i])).join('')}</div>
        <div class="grid">${D.INGREDIENTS.map(k => `<div class="tile"><i class="icon">${ing(k, 34)}</i><b>${ingName(k)}</b><small>noch ${left(k)}</small>${btn('In den Topf', () => { pot.push(k); sound('click', .3); refresh(); }, 'buy', pot.length >= 3 || left(k) < 1)}</div>`).join('')}</div>
        ${btn('Kochen', () => { const r = D.experiment(S, pot); if (r) { last = r; pot = []; save(); hud(); sound(r.fresh ? 'level' : 'plant'); earn('koch', 30); } refresh(); }, 'wide go', pot.length < 3)}
        ${last ? `<p class="good"><b>${last.fresh ? 'Neu entdeckt: ' : ''}${last.name}</b> · ${last.info}</p>` : ''}
        <h3>Rezeptbuch ${Object.keys(known).length}/${D.RECIPES.length}</h3>${D.RECIPES.map((r, i) => known[i] ? row(r.need.map(k => ing(k, 18)).join(''), r.name, r.info, btn('Nachkochen', () => { const x = D.experiment(S, r.need); if (x) { last = x; save(); hud(); sound('plant'); earn('koch', 30); } refresh(); }, 'buy', r.need.some(k => D.stockOf(S, k) < r.need.filter(y => y === k).length))) : '').join('')}`;
    });
  }

  // ---------- Weltbosse ----------
  function bosses() {
    open(() => `<h2>Weltbosse</h2><p class="hint">Jeder Boss hat drei Gestalten mit anderen Elementen. Stell dein Team passend auf. Du hast 3 Tränke.</p>${D.BOSSES.map((b, i) => { const ok = D.bossOpen(S, i); return `<div class="detail center"><b>${ok ? b.name : '🔒 ' + b.name}</b><small>Stufe ${b.lvl}${S.bossKills?.[i] ? ` · ${S.bossKills[i]}× besiegt` : ''}</small>${ok ? `<div>${b.phases.map(id => `${mpic(id, b.lvl, 40)}`).join(' → ')}</div><div>${b.phases.map(id => tag(M.SPECIES[id].type)).join(' → ')}</div>` : `<small>Erst den Boss von Welt ${b.need + 1} besiegen</small>`}${btn('Kämpfen', () => { close(); fight(D.startBoss(S, i)); }, 'go', !ok || !S.team.length)}</div>`; }).join('')}`);
  }

  // ---------- Endlosturm ----------
  function tower() {
    open(() => {
      const R = D.towerRun(S);
      return `<h2>Endlosturm</h2><p>Bestmarke: <b>Etage ${S.tower.best}</b></p>${R ? `<p class="big">Etage ${R.floor}${R.floor % 5 === 0 ? ' · Wächter' : ''}</p><div class="pickrow">${S.team.map(id => `<div>${mpic(id, S.pets[id].lvl, 40)}<br><small>${Math.round((R.hp[id] ?? 1) * 100)} %</small></div>`).join('')}</div><p class="hint">Tränke: ${R.heal}</p>${btn('Kämpfen', () => { close(); fight(D.towerFight(S)); }, 'wide go', !S.team.length || S.team.every(id => R.hp[id] === 0))}${btn('Aufstieg beenden', () => { S.tower.run = null; save(); refresh(); }, 'wide')}` : `<p class="hint">Dein Leben bleibt zwischen den Kämpfen so, wie es ist. Nach jeder 5. Etage wartet ein Wächter. Besiegst du ihn, wirst du voll geheilt und bekommst Ausrüstung.</p>${btn('Aufstieg beginnen', () => { D.towerStart(S); save(); refresh(); }, 'wide go', !S.team.length)}`}`;
    });
  }

  function fightEnd(B) {
    if (B.match === 'boss') {
      const r = D.finishBoss(S, B), name = D.BOSSES[B.boss].name; save(); hud(); sound(r.won ? 'win' : 'over');
      if (r.won) earn('trainer', 60);
      return open(() => r.won ? `<h2 class="gold">${name} besiegt!</h2><p class="big">+${r.gold} ${coin()} · +${r.ore} Mondstaub</p>${item(r.item)}<p>Dein Team bekommt ${r.xp} Erfahrung.</p>${btn('Zu den Weltbossen', bosses, 'wide go')}` : `<h2>Niederlage</h2><p>${name} war zu stark. Andere Elemente im Team helfen oft mehr als eine höhere Stufe.</p>${btn('Zu den Weltbossen', bosses, 'wide')}`);
    }
    const r = D.towerEnd(S, B); save(); hud(); sound(r.won ? 'win' : 'over');
    open(() => r.won ? `<h2 class="gold">Etage ${r.floor} geschafft</h2><p class="big">+${r.gold} ${coin()}${r.ore ? ` · +${r.ore} Mondstaub` : ''}</p>${item(r.item)}${btn('Weiter', tower, 'wide go')}` : `<h2>Der Aufstieg endet</h2><p>Du bist bis Etage ${r.floor} gekommen. Bestmarke: ${S.tower.best}.</p>${btn('Neuer Versuch', tower, 'wide go')}`);
  }

  // ---------- Segelschiff ----------
  const need = cost => `<span class="cost">${Object.entries(cost).map(([k, v]) => `<i class="${W.have(S, k) >= v ? '' : 'no'}">${resPic(k, 18)}${W.have(S, k)}/${v} <small>${resName(k)}</small></i>`).join('')}</span>`;
  const ICON = { gold: '💰', sand: '·', mats: '📦', ore: '✨', falle: '🦀', truhe: '👑' };
  function ship() {
    open(() => {
      const I = S.isle, lvl = S.ship || 0, next = D.SHIP[lvl];
      if (I && !I.done) return `<h2>${I.name}</h2><p>${I.log}</p><p><b>${I.digs}</b> Grabungen übrig</p><div class="isle">${I.cells.map((cell, i) => btn(cell.open ? `${ICON[cell.k]}<small>${cell.d}</small>` : '', () => { D.dig(S, i); save(); hud(); sound(I.done && cell.k === 'truhe' ? 'win' : 'plant'); if (I.done && cell.k === 'truhe') earn('entdecker', 80); refresh(); }, cell.open ? 'open' : '', cell.open)).join('')}</div>`;
      return `<h2>Segelschiff</h2>${I ? `<p class="good">${I.log}</p>` : ''}<p class="hint">Jede Fahrt führt zu einer neuen Insel mit einer vergrabenen Truhe.</p>
        ${lvl ? `<p>Schiff Stufe ${lvl} · ${D.digsFor(S)} Grabungen je Insel</p>${btn(`Lossegeln: ${D.VOYAGE} ${cropPic('sonne', 18)} Proviant (du hast ${S.crops.sonne})`, () => { if (D.sail(S)) { save(); hud(); sound('click'); } refresh(); }, 'wide go', (S.crops.sonne || 0) < D.VOYAGE)}` : ''}
        ${next ? `<div class="detail center"><b>${lvl ? 'Schiff ausbauen' : 'Schiff bauen'}</b>${need(next)}<small>${lvl ? 'Mehr Grabungen und bessere Schätze' : 'Danach kannst du lossegeln'}</small>${btn(lvl ? 'Ausbauen' : 'Bauen', () => { if (D.buildShip(S)) { save(); hud(); sound('chest'); banner(lvl ? 'Schiff ausgebaut!' : 'Dein Schiff ist fertig!'); } refresh(); }, 'go', !W.can(S, next))}</div>` : ''}`;
    });
  }

  // ---------- Dorfgeschichten (im Besuchsfenster) ----------
  function story(k, again) {
    const v = S.village[k], n = v.told || 0, at = D.GIFT_AT[n];
    const told = D.STORIES[k].slice(0, n).map(s => `<p>${s}</p>`).join('');
    if (at === undefined) return told;
    if (v.hearts < at) return told + `<p class="hint">Bei ${at} ${at === 1 ? 'Herz' : 'Herzen'} erzählt ${X.FOLK[k].name} mehr.</p>`;
    return told + btn('Zuhören', () => { const r = D.claimStory(S, k); if (r) { save(); hud(); sound('chest'); toast(`Geschenk: ${r.text}`); } again(); }, 'wide go');
  }

  // ---------- Aufgaben ----------
  let choosing = null;
  const gotText = got => Object.entries(got).map(([k, n]) => `+${n} ${['sonne', 'mohn', 'mond', 'kristall'].includes(k) ? c.cropName(k) : k}`).join(' · ');
  const grab = list => { const sum = {}; for (const a of list) for (const [k, n] of Object.entries(D.collect(S, a) || {})) sum[k] = (sum[k] || 0) + n; if (Object.keys(sum).length) { save(); hud(); sound('chest'); toast(gotText(sum)); } refresh(); };
  const waiting = () => D.posts(S).reduce((n, a) => n + D.ready(S, a), 0);
  function posts() {
    choosing = null;
    open(() => {
      const list = D.posts(S), max = D.postsOpen(playerLevel());
      if (choosing) {
        const J = D.JOBS[choosing], free = Object.keys(S.pets).filter(id => !S.team.includes(id) && !list.some(a => a.id === id)).sort((a, b) => D.fitness(S, b, choosing) - D.fitness(S, a, choosing));
        return `<h2>${J.icon} ${J.name}</h2><p class="hint">Am besten passen: ${J.fit.map(tag).join(' ')}. Höhere Stufe und Sterne helfen auch.</p>${free.map(id => row(mpic(id, S.pets[id].lvl, 40), `${M.petName(id, S.pets[id].lvl)} ${'⭐'.repeat(D.stars(D.fitness(S, id, choosing)))}`, `${tag(M.SPECIES[id].type)} Stufe ${S.pets[id].lvl} · etwa ${(D.JOBS[choosing].rate * D.fitness(S, id, choosing)).toFixed(1).replace('.', ',')} je Stunde`, btn('Schicken', () => { D.assign(S, id, choosing, playerLevel()); choosing = null; save(); sound('click'); refresh(); }, 'go'))).join('') || '<p>Alle deine Mondlinge sind im Team oder beschäftigt. Fange weitere oder nimm einen aus dem Team.</p>'}${btn('Zurück', () => { choosing = null; refresh(); }, 'wide')}`;
      }
      return `<h2>Aufgaben</h2><p class="hint">Mondlinge außerhalb des Teams sammeln nebenher ein wenig, auch wenn das Spiel zu ist. Nach ${D.CAP} Stunden ist Schluss.</p>
        ${list.map(a => { const J = D.JOBS[a.job], n = D.ready(S, a); return row(mpic(a.id, S.pets[a.id].lvl, 40), `${M.petName(a.id, S.pets[a.id].lvl)} · ${J.icon} ${J.name}`, `${'⭐'.repeat(D.stars(D.fitness(S, a.id, a.job)))} ${J.what} · bereit: ${n}`, `${btn('Abholen', () => grab([a]), 'go', !n)}${btn('Zurückrufen', () => { const got = D.recall(S, a.id); save(); hud(); if (got) toast(gotText(got)); refresh(); }, 'link')}`); }).join('')}
        ${list.length > 1 ? btn('Alles abholen', () => grab(list), 'wide go', !waiting()) : ''}
        <p>Plätze: ${list.length}/${max}${max < D.POSTS ? ` · mehr ab Stufe ${max * 3}` : ''}</p>
        ${list.length < max ? `<div class="grid">${Object.entries(D.JOBS).map(([k, J]) => `<div class="tile"><i class="icon" style="font-size:30px">${J.icon}</i><b>${J.name}</b><small>${J.what}</small>${btn('Mondling wählen', () => { choosing = k; refresh(); }, 'buy')}</div>`).join('')}</div>` : ''}`;
    });
  }

  const talentLabel = id => { const n = D.openTalents(S.pets[id]); return n ? `Talente (${n} neu)` : 'Talente'; };
  return { posts, waiting, talents, talentLabel, lab, bosses, tower, ship, story, fightEnd };
}
