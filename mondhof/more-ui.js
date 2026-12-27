// Fenster für Höhle, Nest, Duell, Dorf und Erfolge
import * as R from './rules.js';
import * as M from './pets.js';
import * as W from './world.js';
import * as X from './more.js';
import { openBattle } from './battle.js';

export function initMore(c) {
  const { S, open, close, btn, row, refresh, save, hud, sound, toast, banner, pic, mpic, badge, cropPic, coin, resPic, resName, need, $ } = c;
  const bar = f => `<span class="hpbar"><i style="width:${f.hp / f.max * 100}%"></i></span>`;
  const fight = (B, onEnd) => { close(); openBattle({ S, B, sound, pic, badge, cropPic, onEnd }); };

  // ---------- Höhle ----------
  let run = null;
  function cave() {
    if (!S.team.length) return toast('Du brauchst einen Mondling im Team.');
    open(() => `<h2>Höhle</h2><p>Jede Ebene wähl eine Tür. Die Beute gehört dir erst, wenn du <b>heil wieder rausgehst</b>. Fällt dein Team, ist sie weg. Alle 5 Ebenen wartet ein Wächter.</p>
      <p class="big">Start: Ebene ${X.caveStart(S)}</p><p>Rekord: Ebene ${S.cave.best}</p>${btn('Hinabsteigen', () => { run = X.startRun(S); sound('click'); floor(); }, 'wide go')}`);
  }
  const lootLine = () => `${run.loot.gold} ${coin()} ${Object.entries(run.loot.mats).map(([k, n]) => `${resPic(k)} ${n}`).join(' ')}${run.loot.stones ? ` · ◆ ${run.loot.stones}` : ''}${run.loot.crystals ? ` · 💠 ${run.loot.crystals}` : ''}`;
  function floor(message = '') {
    open(() => `<h2>Ebene ${run.depth}</h2>${message ? `<p class="good">${message}</p>` : ''}
      <p class="cost center">${run.mine.map(f => `<i class="cavepet">${mpic(f.id, f.lvl, 36)}${bar(f)}</i>`).join('')}</p>
      <p>Beute: ${lootLine()}</p>
      <div class="doors">${run.doors.map(d => btn(`<b>${X.DOORS[d][0]}</b>${X.DOORS[d][1]}<small>${X.DOORS[d][2]}</small>`, () => enter(d), d === 'boss' ? 'boss' : '')).join('')}</div>
      ${btn('Rausgehen und Beute sichern', () => leaveCave(true), 'wide go')}`, true);
  }
  function enter(door) {
    if (door === 'kampf' || door === 'boss') {
      const B = X.fightDoor(run, door === 'boss');
      return fight(B, () => {
        run.heal = B.heal;
        if (B.over !== 'won') return leaveCave(B.over === 'fled' ? 'flucht' : false);
        const r = X.caveWin(S, run); X.descend(S, run); save(); hud(); floor(r.text);
      });
    }
    const text = X.openDoor(run, door); sound(door === 'schatz' ? 'chest' : 'water', .6); X.descend(S, run); save(); floor(text);
  }
  function leaveCave(safe) {
    const depth = run.depth; X.endRun(S, run, safe); const summary = lootLine(); run = null; save(); hud(); sound(safe ? 'win' : 'over');
    open(() => `<h2 class="${safe ? 'gold' : ''}">${safe === 'flucht' ? 'Geflohen!' : safe ? 'Wieder draußen!' : 'Dein Team ist gefallen'}</h2><p>Bis Ebene ${depth}.</p><p>${safe === 'flucht' ? 'Du rettest die halbe Beute: ' + summary : safe ? 'Deine Beute: ' + summary : 'Die Beute bleibt in der Höhle.'}</p>${btn('Weiter', close, 'wide go')}`);
  }

  // ---------- Nest ----------
  let parents = [];
  function nest() {
    open(() => {
      const e = S.egg;
      if (e) return `<h2>Nest</h2><p class="egg">🥚</p>${e.left > 0 ? `<p>Das Ei schlüpft nach <b>${e.left}</b> Ausflügen (Jagd oder Höhle).</p>` : `<p>Es wackelt!</p>${btn('Schlüpfen lassen', () => {
        const h = X.hatch(S); save(); hud(); sound('win');
        open(() => `<h2 class="gold">Geschlüpft!</h2><p>${mpic(h.id, S.pets[h.id].lvl, 80)}</p><p>Dein ${M.petName(h.id, S.pets[h.id].lvl)} hat das Erbe übernommen: <b>${'★'.repeat(h.stars)}</b>${h.gained ? ` (+${h.gained})` : ''}${h.shiny ? '<br>Und es schimmert jetzt! ✨' : ''}</p>${btn('Weiter', nest, 'wide go')}`);
      }, 'wide go')}`}${btn('Zurück zum Stall', c.stall, 'wide')}`;
      const can = Object.keys(S.pets).filter(id => X.canBreed(S, id));
      parents = parents.filter(id => can.includes(id));
      return `<h2>Nest</h2><p>Wähle zwei Mondlinge ab Stufe ${M.EVOLVE}. Ein Junges schlüpft und vererbt einem von beiden <b>Sterne</b>: jeder Stern macht es dauerhaft 8 % stärker (höchstens 5).</p>
        <div class="dex">${can.map(id => `<div class="${parents.includes(id) ? 'on' : ''}">${btn(`${mpic(id, S.pets[id].lvl, 40)}<small>${M.petName(id, S.pets[id].lvl)} ${'★'.repeat(S.pets[id].stars || 0)}</small>`, () => { parents = parents.includes(id) ? parents.filter(p => p !== id) : [...parents, id].slice(-2); refresh(); }, 'pick')}</div>`).join('')}</div>
        ${can.length < 2 ? '<p>Du brauchst noch zwei Mondlinge auf Stufe 6.</p>' : ''}<p class="cost center">${need(X.EGG_COST)}</p>
        ${btn('Ei legen', () => { if (X.breed(S, ...parents)) { parents = []; save(); hud(); sound('plant'); refresh(); } else toast('Wähle zwei Mondlinge und hab genug Sonnenkraut und Gold.'); }, 'wide go', parents.length < 2 || !W.can(S, X.EGG_COST))}${btn('Zurück zum Stall', c.stall, 'wide')}`;
    });
  }

  // ---------- Duell ----------
  function duel() {
    const code = S.team.length ? X.duelCode(S) : '';
    open(() => `<h2>Duell mit Freunden</h2><p>Schick deinem Freund deinen Team-Code. Füg hier seinen ein und kämpf gegen sein Team.</p>
      <textarea id="mine" readonly rows="2">${code}</textarea>
      ${btn('Meinen Code kopieren', async () => { try { await navigator.clipboard.writeText(code); toast('✓ Kopiert.'); } catch { const t = $('mine'); t.focus(); t.setSelectionRange(0, code.length); } }, 'wide')}
      <textarea id="theirs" rows="2" placeholder="Code vom Freund: MONDDUELL:…"></textarea>
      ${btn('Kämpfen', () => {
        const d = X.readDuel($('theirs').value); if (!d) return toast('Das ist kein Duell-Code.');
        const B = X.duelBattle(S, d);
        fight(B, () => {
          const won = B.over === 'won', first = won && X.duelWin(S, d); save(); hud(); sound(won ? 'win' : 'over');
          open(() => `<h2 class="${won ? 'gold' : ''}">${won ? 'Duell gewonnen!' : 'Duell verloren'}</h2><p>${first ? '+100 Gold und 3 Fangsteine' : won ? 'Gegen dieses Team gab es schon eine Belohnung.' : 'Trainiere dein Team und versuch es wieder.'}</p>${btn('Weiter', close, 'wide go')}`);
        });
      }, 'wide go', !S.team.length)}`);
  }

  // ---------- Dorf ----------
  function village() {
    open(() => `<h2>Dorf</h2><p>Lade Leute ein. Ihre Häuser entstehen unten auf deinem Hof.</p>${Object.entries(X.FOLK).map(([k, f]) => { const v = S.village[k];
      return row(pic('House', f.house[0] * 16, f.house[1] * 16, f.house[2] * 16, f.house[3] * 16, 46), `${f.name}${v ? ' <u>' + '❤'.repeat(v.hearts) + '♡'.repeat(5 - v.hearts) + '</u>' : ''}`, `${f.perk}${v ? '' : need(f.cost)}`,
        v ? btn('Besuchen', () => person(k)) : btn('Einladen', () => { if (X.invite(S, k)) { save(); hud(); sound('win'); banner(`${f.name} zieht ein!`); refresh(); } }, 'buy go', !W.can(S, f.cost))); }).join('')}`);
  }
  function lot(k) {
    const f = X.FOLK[k];
    open(() => `<h2>Bauplatz</h2><p>${pic('House', f.house[0] * 16, f.house[1] * 16, f.house[2] * 16, f.house[3] * 16, 80)}</p><p>Hier könnte <b>${f.name}</b> wohnen.<br>${f.perk}</p><p class="cost center">${need(f.cost)}</p>
      ${btn('Haus bauen und einladen', () => { if (!X.invite(S, k)) return; save(); hud(); sound('win'); close(); banner(`${f.name} zieht ein!`); }, 'wide go', !W.can(S, f.cost))}`);
  }
  function person(k) {
    open(() => {
      const f = X.FOLK[k], v = S.village[k];
      let h = `<h2>${f.name}</h2><p>„${f.say}“</p><p class="big">${'❤'.repeat(v.hearts)}${'♡'.repeat(5 - v.hearts)}</p>`;
      if (v.hearts >= 5) h += '<p class="good">Ihr seid beste Freunde.</p>';
      else if (v.day === S.day) h += '<p>Heute schon beschenkt. Komm nach dem nächsten Ausflug wieder.</p>';
      else h += `<p>Ein Geschenk bringt ein Herz, Gold und Fangsteine.</p><p class="cost center">${Object.keys(R.CROPS).filter(x => S.crops[x] > 0).map(x => btn(`${cropPic(x, 20)} schenken`, () => { const r = X.gift(S, k, x); if (r) { save(); hud(); sound('win', .5); toast(`+${r.gold} Gold, +2 Fangsteine`); } refresh(); }, 'feed')).join('') || 'Du hast keine Ernte dabei.'}</p>`;
      if (k === 'haendler') h += `<h3>Handel (je 5 Stück)</h3>${Object.keys(X.PRICES).filter(m => W.MATS[m].region <= S.cleared.filter(Boolean).length).map(m => `<div class="row">${resPic(m, 30)}<div><b>${resName(m)}</b><small>du hast ${S.mats[m]}</small></div>${btn(`Kaufen<br>${X.PRICES[m] * 5} ${coin()}`, () => { const ok = X.buyMat(S, m); if (ok) { save(); hud(); sound('chest', .4); } refresh(); }, 'buy', S.gold < X.PRICES[m] * 5)}${btn(`Verkaufen<br>+${Math.round(X.PRICES[m] * 2.5)}`, () => { const ok = X.sellMat(S, m); if (ok) { save(); hud(); sound('chest', .4); } refresh(); }, 'buy', S.mats[m] < 5)}</div>`).join('')}`;
      return h + c.story(k, () => refresh()) + btn('Alle Bewohner', village, 'wide');
    });
  }

  // ---------- Erfolge ----------
  function awards() {
    const w = X.WEATHER[X.weather(S)];
    open(() => `<h2>Erfolge</h2><p>Dein Level: <b>${c.level()}</b> · noch ${c.toNext()} Erfahrung bis zum nächsten.<br>Jedes Level: +3 Leben und +1 % Schaden.</p><p>${w.icon} <b>${w.name}</b>: ${w.info}. Das Wetter wechselt nach jedem Ausflug.</p>${X.AWARDS.map(([id, name, text, progress, r]) => { const [have, n] = progress(S);
      return `<div class="row ${S.done[id] ? 'on' : ''}"><span class="orb">${S.done[id] ? '✓' : '🏆'}</span><div><b>${name}</b><small>${text} · ${Math.min(have, n)}/${n}</small><small>Lohn: ${[r.gold && r.gold + ' Gold', r.stones && r.stones + ' Fangsteine', r.trophy && 'Trophäe fürs Haus'].filter(Boolean).join(', ')}</small></div></div>`; }).join('')}`);
  }
  return { cave, nest, duel, village, person, lot, awards };
}
