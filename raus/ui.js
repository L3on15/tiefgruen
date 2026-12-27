import * as L from './logic.js';
import { bake, figure, disc } from '../neu/art.js';
import { ICON } from '../neu/icons.js';

const $ = id => document.getElementById(id), KEY = 'ascheland';
let M; try { M = JSON.parse(localStorage.getItem(KEY)); } catch { /* kaputter Stand */ }
if (M?.v !== 1) M = L.newMeta();
const save = () => localStorage.setItem(KEY, JSON.stringify(M));

// ---------- Bilder ----------
const SKIN = { '#f2bd94': 0, '#8a4526': 1, '#b4603a': 1, '#3f8a5a': 2, '#2c6646': 3, '#46557a': 4, '#d8a43a': 3, '#f2c862': 2, '#e8917a': 0, '#ffffff': '#ffd23a', '#2a1a14': '#c22a1a' };
const LOOKS = { schlurfer: ['#93b274', '#3a382a', '#77685a', '#57483e', '#4a4a46'], renner: ['#c4bc6a', '#6a3a20', '#b8603a', '#8a4428', '#3e4a5e'], brocken: ['#8aa088', '#20201c', '#56606a', '#3c444c', '#3a3430'], spucker: ['#a6d048', '#4a2a5a', '#6a4a80', '#4e3460', '#3a3248'], koloss: ['#d0705a', '#1c1412', '#4a2a28', '#321a18', '#2a2224'] };
const url = c => `<img src="${c.toDataURL()}" alt="">`;
const zombie = kind => url(bake(14, 20, p => figure((c, ...a) => p(typeof SKIN[c] === 'number' ? LOOKS[kind][SKIN[c]] : SKIN[c] || c, ...a), 0), 3, true));
const art = {
  me: url(bake(14, 20, p => figure(p, 0), 1, true)),
  truhe: url(bake(16, 14, p => { p('#8a5a34', 2, 8, 28, 18); p('#a8733f', 2, 4, 28, 8); p('#e8c46a', 2, 12, 28, 3); p('#e8c46a', 13, 10, 6, 8); p('#3a2416', 15, 13, 2, 3); }, 2, true)),
  treppe: url(bake(16, 16, p => { for (let i = 0; i < 6; i++) { p(['#d8d0c0', '#c0b8a8', '#a49c8c', '#888070', '#6c6458', '#504a40'][i], 2 + i * 2, 3 + i * 5, 28 - i * 4, 5); } }, 4, true)),
  verband: url(bake(14, 14, p => { p('#f4efe4', 3, 6, 22, 16); p('#d8404a', 11, 8, 6, 12); p('#d8404a', 8, 11, 12, 6); }, 5, true)),
  brand: url(bake(12, 16, p => { disc(p, '#5a9a58', 12, 20, 7, 8); p('#5a9a58', 9, 8, 6, 8); p('#e8d8b0', 10, 5, 4, 4); disc(p, '#ff9a30', 12, 4, 3, 3); p('#ffe070', 11, 2, 2, 3); }, 6, true)),
  gift: url(bake(16, 16, p => { disc(p, '#6aa832', 15, 18, 13, 8); disc(p, '#a8e048', 11, 16, 5, 3); disc(p, '#d0f878', 21, 21, 3, 2); disc(p, '#a8e048', 20, 9, 2, 2); }, 7, true)),
};
for (const k of Object.keys(L.FOES)) art[k] = zombie(k);
const RES = { essen: ['essen', 'Essen'], schrott: ['metall', 'Schrott'], teile: ['teile', 'Teile'] };
const ic = r => ICON[RES[r][0]];

// ---------- Ton ----------
let ac;
function beep(f, d = .1, type = 'square', to = f, vol = .06, wait = 0) {
  ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
  const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
const SOUND = { open: () => beep(240, .06, 'triangle', 340), hit: () => beep(180, .09, 'square', 70), hurt: () => beep(110, .18, 'sawtooth', 50, .09), die: () => beep(300, .2, 'square', 60), loot: () => beep(660, .1, 'triangle', 990), item: () => beep(520, .12, 'triangle', 780), heal: () => beep(400, .25, 'sine', 800), horde: () => beep(90, .5, 'sawtooth', 140, .1), level: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, .14, 'triangle', f, .08, i * .09)), chest: () => beep(150, .2, 'square', 300) };

// ---------- Basis ----------
let screen = '';
const btnCost = c => `<div class="cost">${Object.entries(c).filter(([, v]) => v).map(([r, v]) => `<i class="${M.res[r] >= v ? '' : 'no'}">${ic(r)}${v}</i>`).join('')}</div>`;
function home() {
  screen = 'home';
  const top = $('app').querySelector('.scroll')?.scrollTop || 0;
  $('app').innerHTML = `<div class="top"><h1>Ascheland</h1><small>${M.kills} besiegt · ${M.runs} Beutezüge</small></div>
  <div class="goal">🎯 ${L.goal(M)}</div>
  <div class="res">${Object.keys(RES).map(r => `<span title="${RES[r][1]}">${ic(r)}${M.res[r]}</span>`).join('')}</div>
  <div class="scroll">
  <h3>Wohin gehst du?</h3>${Object.entries(L.PLACES).map(([k, p]) => { const open = p.radio <= M.up.radio; return `<button class="card" data-go="${k}" ${open ? '' : 'disabled'}><div><b>${open ? '' : '🔒 '}${p.name}</b><small>${open ? p.info : `Funkmast Stufe ${p.radio}`}</small></div><em>${M.best[k] ? 'Rekord<br>Stock ' + M.best[k] : open ? 'neu' : ''}</em></button>`; }).join('')}
  <h3>Waffe: ${L.WEAPONS[M.weapon].info}</h3><div class="weapons">${Object.entries(L.WEAPONS).map(([k, w]) => `<button data-w="${k}" class="${M.weapon === k ? 'on' : ''}" ${M.up.bench >= w.bench ? '' : 'disabled'}>${w.name}${M.up.bench >= w.bench ? '' : `<br><small>Bank ${w.bench}</small>`}</button>`).join('')}</div>
  <h3>Basis ausbauen</h3>${Object.entries(L.UPGRADES).map(([k, u]) => `<button class="card" data-up="${k}" ${L.canBuy(M, k) ? '' : 'style="opacity:.6"'}><div><b>${u.name} ${M.up[k]} → ${M.up[k] + 1}</b><small>${u.info}</small>${btnCost(u.cost(M.up[k]))}</div></button>`).join('')}
  </div>`;
  $('app').querySelector('.scroll').scrollTop = top;
}

// ---------- Beutezug ----------
function frame() {
  screen = 'run';
  const r = M.run;
  $('app').innerHTML = `<div class="top"><h2>${L.PLACES[r.place].name} · Stock <span id="depth"></span></h2><div id="bag" class="res"></div></div>
  <div class="meter"><u id="hp" style="background:#c0394a"></u><span id="hpt"></span></div>
  <div class="meter"><u id="xp" style="background:#7a55c8"></u><span id="xpt"></span></div>
  <div class="meter thin"><u id="noise" style="background:#e8a030"></u></div>
  <div id="board"><div id="grid">${r.cells.map((_, i) => `<button class="tile" data-i="${i}"></button>`).join('')}</div></div>
  <div id="hint"></div>
  <div class="bar"><button id="verband" data-use="verband"></button><button id="brand" data-use="brand"></button><button class="go" id="leave" data-home="1"></button></div>`;
  draw();
}
function tileHtml(r, c, i) {
  if (!c.open) return '';
  if (c.t === 'foe') return art[c.kind] + `<span class="hp">${c.hp}</span><span class="atk">⚔${c.atk}</span>`;
  if (art[c.t]) return art[c.t];
  return i === r.at ? art.me : '';
}
function hint(r) {
  if (r.cells.some(c => c.open && c.t === 'foe')) { const f = L.FOES[r.cells.find(c => c.open && c.t === 'foe').kind]; return `${f.name}${f.info ? ' – ' + f.info : ''}. Antippen zum Angreifen (${L.damage(M, r)} Schaden). Du musst ihn nicht bekämpfen.`; }
  if (r.cells.some(c => c.open && c.t === 'treppe')) return 'Treppe gefunden: antippen geht tiefer. Oder erst noch den Rest absuchen.';
  if (r.cells.some(c => c.open && c.t === 'truhe')) return 'Eine Truhe: viel Beute, aber das Aufbrechen macht Krach.';
  if (r.noise > 7) return 'Es wird laut … gleich kommt Verstärkung.';
  return r.turns < 3 && r.depth === 1 ? 'Tippe auf ein leuchtendes Feld. Finde die Treppe und entscheide, wann du heimgehst.' : 'Stirbst du, rettest du nur ein Viertel der Beute.';
}
function draw() {
  const r = M.run, tiles = $('grid').children, floor = L.PLACES[r.place].floor;
  r.cells.forEach((c, i) => {
    const t = tiles[i], html = tileHtml(r, c, i);
    if (t.dataset.h !== html) { t.innerHTML = html; t.dataset.h = html; }
    t.classList.toggle('shut', !c.open); t.classList.toggle('reach', L.reachable(r, i)); t.classList.toggle('here', i === r.at);
    t.style.setProperty('--f', floor[(i % 5 + (i / 5 | 0)) % 2]);
  });
  $('depth').textContent = r.depth;
  $('bag').innerHTML = Object.keys(RES).map(k => `<span>${ic(k)}${r.bag[k]}</span>`).join('');
  $('hp').style.width = Math.max(0, r.hp) / r.max * 100 + '%'; $('hpt').textContent = `${Math.max(0, r.hp)} / ${r.max} Leben`;
  const need = 3 + r.level * 2; $('xp').style.width = Math.min(1, r.xp / need) * 100 + '%'; $('xpt').textContent = `Stufe ${r.level}`;
  $('noise').style.width = Math.min(10, r.noise) * 10 + '%';
  $('verband').textContent = `Verband ×${r.verband}`; $('verband').disabled = !r.verband || r.hp >= r.max;
  $('brand').textContent = `Brandflasche ×${r.brand}`; $('brand').disabled = !r.brand || !r.cells.some(c => c.open && c.t === 'foe');
  const flee = L.fleeCost(r); $('leave').textContent = flee ? `Fliehen (−${flee})` : 'Heimkehren'; $('leave').style.background = flee ? '#7a3a24' : '';
  $('hint').textContent = hint(r);
}
function fly(i, html, color, delay = 0) {
  const at = $('grid').children[i]?.getBoundingClientRect(); if (!at) return;
  setTimeout(() => { const d = document.createElement('div'); d.className = 'fly'; d.innerHTML = html; d.style.cssText = `left:${at.left + at.width / 2}px;top:${at.top + at.height / 2}px;color:${color}`; document.body.append(d); setTimeout(() => d.remove(), 800); }, delay);
}
const anim = (el, c) => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function play(ev) {
  if (!ev.length) return;
  save(); draw();
  let late = 0;
  for (const e of ev) {
    SOUND[e.e]?.();
    const t = e.i === undefined ? null : $('grid').children[e.i];
    if (e.e === 'open') anim(t, 'flip');
    if (e.e === 'hit') { anim(t, 'hit'); fly(e.i, (e.crit ? '✨' : '') + e.n, '#fff'); }
    if (e.e === 'hurt') { anim($('board'), 'shake'); anim($('app'), 'flash'); fly(M.run.at, '−' + e.n, '#ff6a5a', 180); }
    if (e.e === 'loot') fly(e.i, `+${e.n} ${ic(e.res)}`, '#ffd27a', late += 90);
    if (e.e === 'item') fly(e.i, e.res === 'verband' ? '+Verband' : '+Brandflasche', '#9ee89a');
    if (e.e === 'heal') fly(M.run.at, '+' + e.n, '#8ef08a');
    if (e.e === 'horde') { anim(t, 'hit'); fly(e.i, 'Verstärkung!', '#ffa040'); }
  }
  if (ev.some(e => e.e === 'dead')) return setTimeout(() => end(true), 500);
  if (M.run.offer) setTimeout(offer, 350);
}

// ---------- Fenster ----------
const modal = html => { $('modal').innerHTML = `<div>${html}</div>`; $('modal').hidden = false; };
const close = () => { $('modal').hidden = true; };
function offer() {
  if (!M.run?.offer) return;
  modal(`<h2>Stufe ${M.run.level}!</h2><p>Such dir eine Stärke aus:</p>${M.run.offer.map(k => `<button class="card" data-perk="${k}"><div><b>${L.PERKS[k].name}${M.run.perks[k] ? ' ' + (M.run.perks[k] + 1) : ''}</b><small>${L.PERKS[k].info}</small></div></button>`).join('')}`);
}
const sums = o => `<div class="res">${Object.keys(RES).map(r => `<span>${ic(r)}+${o[r]}</span>`).join('')}</div>`;
function end(died) {
  if (!M.run) return;
  if (!died) M.run.hp -= L.fleeCost(M.run);
  died ||= M.run.hp <= 0; // wer beim Fliehen umfällt, ist gefallen
  const res = L.finish(M, died); save(); if (!died) SOUND.level();
  home();
  modal(`<h2>${died ? 'Du bist gefallen' : 'Heil zurück!'}</h2><p>${died ? 'Nur ein Viertel der Beute hat es nach Hause geschafft.' : `Stockwerk ${res.depth}, Stufe ${res.level}.`}</p>${sums(res.got)}${res.record ? '<p><b style="color:#ffb454">Neuer Rekord!</b></p>' : ''}<button class="big" data-close="1">Weiter</button>`);
}

// ---------- Antippen ----------
function tap(i) {
  const r = M.run; if (!r || r.hp <= 0) return;
  const c = r.cells[i];
  if (!c.open) return play(L.reveal(M, i));
  if (c.t === 'foe') return play(L.attack(M, i));
  if (c.t === 'truhe') return play(L.openChest(M, i));
  if (c.t === 'treppe') modal(`<h2>Tiefer gehen?</h2><p>Stock ${r.depth + 1}: mehr Beute, stärkere Gegner.${(r.depth + 1) % 5 ? '' : ' <b style="color:#ff7a6a">Dort wartet der Koloss!</b>'}</p><p>Dein Rucksack:</p>${sums(r.bag)}<button class="big" data-down="1">Tiefer</button><button class="big" style="background:#2f5a34" data-home="1">Mit der Beute heim</button><button class="big" style="background:#2a221c" data-close="1">Erst noch umsehen</button>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.i !== undefined) return tap(+d.i);
  if (d.go) { L.startRun(M, d.go); save(); SOUND.chest(); return frame(); }
  if (d.w) { M.weapon = d.w; save(); return home(); }
  if (d.up) { if (L.buy(M, d.up)) { save(); SOUND.level(); home(); } else SOUND.hit(); return; }
  if (d.use) return play(L.useItem(M, d.use));
  if (d.perk) { if (L.choose(M, d.perk)) { close(); save(); SOUND.item(); draw(); } return; }
  if (d.down) { close(); L.descend(M); save(); SOUND.chest(); return frame(); }
  if (d.home) { close(); return end(false); }
  if (d.close) return close();
});

if (M.run) { if (M.run.hp <= 0) end(true); else { frame(); if (M.run.offer) offer(); } } else home();
if (!M.runs) modal(`<h2>Die Welt liegt in Asche</h2>${art.me.replace('<img', '<img style="height:90px;object-fit:contain;image-rendering:pixelated"')}<p>Zieh los, durchsuche Gebäude Stockwerk für Stockwerk und bring die Beute heim. <b>Je tiefer du gehst, desto mehr findest du – und desto eher kommst du nicht zurück.</b></p><button class="big" data-close="1">Los</button>`);
navigator.serviceWorker?.register('../sw.js').catch(() => {});
window.game = { L, get M() { return M; } };
