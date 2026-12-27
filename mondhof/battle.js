// Der Kampfbildschirm der Arena: Feld, Lebensbalken, Textfeld und Menü
import * as M from './pets.js';
import * as W from './world.js';

const SOUND = { hit: 'hit', element: 'boom', guard: 'water', heal: 'water' };
// Rückansicht: meist die zweite Spalte, nur die Kappas sind zeilenweise gezeichnet
const back = n => n.startsWith('Kappa') ? [0, 32] : [16, 0];
export function openBattle({ S, B, sound, pic, badge, cropPic, onEnd }) {
  const el = document.getElementById('battle');
  let busy = true, skip = null, menu = 'main';
  const look = f => M.petSprite(f.id, f.lvl), name = f => M.SPECIES[f.id].names[M.stage(f.lvl)];
  el.innerHTML = `<div class="arena">
      <div class="status foe"></div><div class="mon foe"></div>
      <div class="mon mine"></div><div class="status mine"></div>
    </div><div class="say"></div><div class="cmd"></div>`;
  const q = s => el.querySelector(s);

  // side: 'mine' von hinten (Blick nach oben), 'foe' von vorn
  function send(side, f) {
    const mon = q(`.mon.${side}`), size = (side === 'mine' ? 150 : 112) * (M.SPECIES[f.id].legend ? 1.3 : 1);
    mon.className = `mon ${side} enter`; mon.innerHTML = pic('m_' + look(f), ...(side === 'mine' ? back(look(f)) : [0, 0]), 16, 16, size);
    q(`.status.${side}`).innerHTML = `<b>${name(f)}${f.shiny ? ' ✨' : ''} <span>Lv. ${f.lvl}</span></b>${badge(f.id)}<span class="hpbar"><i></i></span><small></small>`;
    hp(side, f.shown ?? f.hp, f.max);
  }
  function hp(side, v, max) {
    const box = q(`.status.${side}`), bar = box.querySelector('i');
    bar.style.width = v / max * 100 + '%'; bar.style.background = v > max / 2 ? '#4ac04a' : v > max / 5 ? '#e8b82a' : '#e0483a';
    box.querySelector('small').textContent = side === 'mine' ? `${v} / ${max} KP` : '';
  }
  const anim = (side, c) => { const m = q(`.mon.${side}`); m.classList.remove('enter', 'lunge', 'struck', 'glow', 'faint', 'sucked'); void m.offsetWidth; m.classList.add(c); };
  const say = s => { q('.say').textContent = s; };
  // Jede Meldung bleibt kurz stehen, Antippen springt weiter
  const wait = ms => new Promise(ok => { const t = setTimeout(done, ms); function done() { clearTimeout(t); skip = null; ok(); } skip = done; });
  el.onclick = e => { if (busy && !e.target.closest('button')) skip?.(); };

  async function play(events) {
    busy = true; draw();
    for (const ev of events) {
      if (ev.text) say(ev.text);
      if (ev.kind === 'move') {
        sound(SOUND[ev.move], .5);
        if (ev.move === 'guard' || ev.move === 'heal') anim(ev.side, 'glow');
        else { anim(ev.side, 'lunge'); await wait(260); const other = ev.side === 'mine' ? 'foe' : 'mine'; anim(other, 'struck'); if (ev.move === 'element') flash(M.TYPES[ev.type].color); hp(other, ev.hp, ev.max); }
        if (ev.move === 'heal') hp(ev.side, ev.hp, ev.max);
      }
      if (ev.kind === 'faint') anim(ev.side, 'faint');
      if (ev.kind === 'stone') {
        sound('slash', .6); const d = document.createElement('div'); d.className = 'stone'; q('.arena').append(d); await wait(450);
        d.classList.add('wiggle'); anim('foe', 'sucked'); sound('water', .5); await wait(1300);
        if (ev.ok) sound('win', .6); else { d.remove(); anim('foe', 'enter'); }
      }
      if (ev.kind === 'send') send(ev.side, ev.f);
      await wait(ev.kind === 'move' ? 850 : 750);
    }
    if (B.over) { el.hidden = true; el.innerHTML = ''; return onEnd(); }
    busy = false; menu = 'main'; draw();
  }
  function flash(color) { const d = document.createElement('div'); d.className = 'burst'; d.style.background = color; q('.arena').append(d); setTimeout(() => d.remove(), 400); }
  const act = m => play(W.turn(S, B, m).events);

  function draw() {
    const cmd = q('.cmd'); cmd.replaceChildren(); cmd.classList.toggle('tight', !!B.wild);
    if (busy) return;
    const me = B.mine[B.a], type = M.SPECIES[me.id].type;
    const add = (html, fn, off, cls = '') => { const b = document.createElement('button'); b.innerHTML = html; b.disabled = !!off; b.className = cls; b.onclick = fn; cmd.append(b); };
    const go = m => () => act(m), to = m => () => { menu = m; sound('click', .4); draw(); };
    if (menu === 'main') {
      say(`Was soll ${name(me)} tun?`);
      add('⚔ Angriff', to('moves'), false, 'red'); add('🐾 Monster', to('team'), B.mine.filter(p => p.hp).length < 2, 'green');
      add(`✚ Trank<small>${B.heal ? B.heal + ' übrig' : 'leer'}</small>`, go('heal'), !B.heal, 'yellow'); if (B.wild) add(`◆ Fangen<small>${Math.round(W.chance(B) * 100)} % · ${S.stones} Steine</small>`, to('catch'), false, 'violet');
      add('➜ Flucht', () => { B.over = B.wild || B.cave ? 'fled' : 'lost'; play([{ text: 'Du bist geflohen.' }]); }, false, B.wild ? 'blue wide2' : 'blue');
    } else if (menu === 'catch') {
      const locked = B.wild.legend && !B.wild.sealed;
      say(locked ? `Eine Legende! Ohne ${W.SEALS[B.wild.legend].name} hält kein Stein sie fest.` : S.stones ? 'Je schwächer es ist, desto eher bleibt es im Stein.' : 'Keine Fangsteine. Bau welche an der Werkbank.');
      add(`Fangstein werfen<small>${locked ? W.SEALS[B.wild.legend].name + ' fehlt' : Math.round(W.chance(B) * 100) + ' % Chance'}</small>`, go('stone'), !S.stones || locked, 'violet wide2');
      for (const k of Object.keys(W.LURE)) if (S.crops[k] > 0) add(`${cropPic(k, 22)} füttern<small>+${Math.round(W.LURE[k] * 100)} % · du hast ${S.crops[k]}</small>`, go('feed:' + k), false, 'green');
      add('← Zurück', to('main'));
    } else if (menu === 'moves') {
      say(`Energie ${'◆'.repeat(me.energy)}${'◇'.repeat(3 - me.energy)}`);
      add('Rempler<small>lädt 1 Energie</small>', go('hit'));
      const eff = M.effect(type, M.SPECIES[B.foes[B.b].id].type);
      const special = M.SPECIES[me.id].legend;
      add(`${special ? '★ ' + special.move : W.ELEMENT[type]}<small>kostet 2 · ${eff > 1 ? 'sehr wirksam' : eff < 1 ? 'schwach' : 'normal'}</small>`, go('element'), me.energy < 2, type);
      add('Schutz<small>weniger Schaden, +1</small>', go('guard')); add('← Zurück', to('main'));
    } else {
      say('Wen schickst du los?');
      B.mine.forEach((p, i) => add(`${pic('m_' + look(p), 0, 0, 16, 16, 28)} ${name(p)}<small>${p.hp} / ${p.max} KP${i === B.a ? ' · kämpft' : ''}</small>`, go('swap' + i), !p.hp || i === B.a));
      add('← Zurück', to('main'));
    }
  }

  el.hidden = false;
  send('foe', B.foes[B.b]); send('mine', B.mine[B.a]);
  play([{ text: B.wild ? `Ein wildes ${name(B.foes[0])} erscheint!` : `Gegner-${name(B.foes[B.b])} fordert dich heraus!` }, { text: `Los, ${name(B.mine[B.a])}!` }]);
}
