// Zwei friedliche Schauplätze: die Welten zum Sammeln und dein Haus von innen
import { REGIONS, CROPS } from './rules.js';
import * as W from './world.js';
import * as M from './pets.js';

const T = 16, SIZE = 26 * T;
export function initScenes(x) {
  const { S, g, img, tile, sprite, shadow, text, drawHero, ground, hero, sound, toast, float, burst, save, hud, view } = x;
  let E = null, house = false, placing = null;

  // ---------- Erkunden ----------
  function explore(region) {
    const rnd = Math.random, taken = [{ x: SIZE / 2, y: SIZE - 40, r: 50 }], nodes = [];
    const spot = r => { for (let i = 0; i < 60; i++) { const p = { x: 24 + rnd() * (SIZE - 48), y: 40 + rnd() * (SIZE - 70), r }; if (taken.every(o => Math.hypot(o.x - p.x, o.y - p.y) > o.r + r)) { taken.push(p); return p; } } return null; };
    const pond = spot(46) || { x: 90, y: 90 };
    for (const [mat, t, w, n] of W.NODES[region]) for (let i = 0; i < n; i++) { const p = spot(w === 2 ? 20 : 12); if (p) nodes.push({ kind: 'node', mat, t, w, x: p.x, y: p.y, hp: 4, need: mat === 'kraut' ? 0 : W.regionTool(region), shake: 0 }); }
    for (let i = 0; i < 2; i++) { const p = spot(12); if (p) nodes.push({ kind: 'chest', x: p.x, y: p.y }); }
    const wild = []; for (let i = 0; i < 3; i++) { const p = spot(14); if (p) wild.push({ ...M.wildFor(region), x: p.x, y: p.y, hx: p.x, hy: p.y, t: rnd() * 6 }); }
    const deco = Array.from({ length: 90 }, () => ({ t: REGIONS[region].deco[rnd() * REGIONS[region].deco.length | 0], x: rnd() * SIZE, y: rnd() * SIZE }));
    E = { region, nodes, wild, deco, pond, work: null, got: {} };
    Object.assign(hero, { x: SIZE / 2, y: SIZE - 40, to: null, then: null, face: 1 });
  }
  const give = (k, n, at) => { S.mats[k] += n; E.got[k] = (E.got[k] || 0) + n; S.stats.gathered += n; float(`+${n} ${W.MATS[k].name}`, at.x, at.y - 14, '#ffe27a'); };
  function use(n) {
    if (n.need > S.tool) return toast(`Dafür brauchst du ${W.TOOLS[n.need]}. Bau es an der Werkbank in deinem Haus.`);
    E.work = { n, t: 0 };
  }
  function openChest(n) {
    E.nodes.splice(E.nodes.indexOf(n), 1); sound('chest'); burst(n.x, n.y, '#ffe27a', 20);
    const roll = Math.random(), mats = Object.keys(W.MATS).filter(k => W.MATS[k].region === E.region);
    if (roll < .35) { const g = 25 + E.region * 30; S.gold += g; float(`+${g} Gold`, n.x, n.y - 14, '#ffd23a'); }
    else if (roll < .6) { S.stones += 3; float('+3 Fangsteine', n.x, n.y - 14, '#c8a0ff'); }
    else if (roll < .72) { const keys = Object.keys(W.FURN), k = keys[Math.random() * keys.length | 0]; S.furn[k] = (S.furn[k] || 0) + 1; float(`Fund: ${W.FURN[k].name}!`, n.x, n.y - 14, '#9ef0ff'); }
    else give(mats[Math.random() * mats.length | 0], 4, n);
    save(); hud();
  }
  const nearPond = () => Math.hypot(hero.x - E.pond.x, hero.y - E.pond.y) < 50;
  function tapExplore(px, py) {
    E.work = null;
    const w = E.wild.find(w => Math.hypot(px - w.x, py - w.y) < 16);
    if (w) return x.walk(w.x - 18, w.y + 2, () => x.meet(w, E));
    const n = E.nodes.find(n => n.kind === 'node' && n.w === 2 ? px > n.x - 18 && px < n.x + 18 && py > n.y - 26 && py < n.y + 10 : Math.hypot(px - n.x, py - n.y) < 14);
    if (n) return x.walk(n.x + (hero.x < n.x ? -14 : 14), n.y + 2, () => { hero.face = hero.x < n.x ? 3 : 2; n.kind === 'chest' ? openChest(n) : use(n); });
    const d = Math.hypot(px - E.pond.x, py - E.pond.y);
    if (d < 34) { const a = Math.atan2(hero.y - E.pond.y, hero.x - E.pond.x); return x.walk(E.pond.x + Math.cos(a) * 38, E.pond.y + Math.sin(a) * 30, () => x.fish(E.region)); }
    x.walk(Math.max(12, Math.min(SIZE - 12, px)), Math.max(24, Math.min(SIZE - 12, py)));
  }
  function drawExplore(dt, now) {
    const Rg = REGIONS[E.region], [cx, cy] = view(SIZE, SIZE);
    ground(cx, cy, Rg.floor, Rg.alt);
    for (const d of E.deco) tile('Nature', d.t[0], d.t[1], d.x, d.y);
    const p = E.pond; // Teich zum Angeln
    for (const [rx, ry, c] of [[36, 27, '#6a4a36'], [33, 24, '#e8f8ff'], [31, 22, '#58b8e0'], [20, 13, '#3f9ac8']]) { g.fillStyle = c; g.beginPath(); g.ellipse(p.x, p.y, rx, ry, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 3; i++) { const t = (now * .4 + i / 3) % 1; g.strokeStyle = `rgba(255,255,255,${.6 - t * .6})`; g.lineWidth = 1; g.beginPath(); g.ellipse(p.x - 14 + i * 14, p.y - 6 + i * 6, 2 + t * 7, 1 + t * 4, 0, 0, 7); g.stroke(); }
    text('Angeln', p.x, p.y - 28, '#bfe8ff', 7);
    if (E.work) {
      const k = E.work; k.t += dt;
      if (k.t > .42) {
        k.t = 0; const n = k.n; n.hp -= 1 + (S.tool > n.need ? 1 : 0) + (n.need === 0 ? 1 : 0); n.shake = .2; sound(n.w === 2 ? 'hit' : 'slash', .35); burst(n.x, n.y - 6, n.mat === 'holz' ? '#a8713f' : n.mat === 'kraut' ? '#7ac043' : '#cfd8e0', 6);
        if (n.hp <= 0) { E.nodes.splice(E.nodes.indexOf(n), 1); give(n.mat, 1 + (Math.random() < .5 ? 1 : 0) + Math.max(0, S.tool - n.need > 1 ? 1 : 0), n); sound('plant'); E.work = null; save(); hud(); }
      }
    }
    const list = [];
    for (const n of E.nodes) list.push([n.y + 8, () => {
      const sx = n.shake > 0 ? Math.sin(now * 60) * 1.5 : 0; n.shake -= dt;
      if (n.kind === 'chest') { shadow(n.x, n.y + 7, 8); return sprite('chest', 0, 0, 16, 16, n.x, n.y); }
      if (n.w === 2) tile('Nature', n.t[0], n.t[1], n.x - 16 + sx, n.y - 24, 2, 2); else tile('Nature', n.t[0], n.t[1], n.x - 8 + sx, n.y - 8);
      if ((now * 1.5 + n.x | 0) % 4 === 0) text('✦', n.x + 6, n.y - 8, '#fff6a0', 6);
    }]);
    for (const w of E.wild) { w.t += dt; const ox = w.x; w.x = w.hx + Math.sin(w.t * .5) * 22; w.y = w.hy + Math.cos(w.t * .37) * 14; const dir = w.x < ox ? 2 : 3;
      list.push([w.y + 7, () => { shadow(w.x, w.y + 6, 6); sprite('m_' + M.SPECIES[w.id].sprites[0], dir * 16, (now * 5 | 0) % 4 * 16, 16, 16, w.x, w.y, 1.2); text(M.SPECIES[w.id].names[0] + (w.shiny ? ' ✨' : ''), w.x, w.y - 11, w.shiny ? '#ffe27a' : '#fff', 6); }]); }
    list.push([hero.y + 8, () => { drawHero(hero.x, hero.y, hero.face, !!hero.to || E.moving, hero.t); if (E.work) { const n = E.work.n; const swing = Math.sin(E.work.t / .42 * Math.PI); g.save(); g.translate(hero.x + (hero.x < n.x ? 7 : -7), hero.y + 2); g.rotate((hero.x < n.x ? 1 : -1) * (swing * 1.6 - .6)); g.fillStyle = '#6a4428'; g.fillRect(-1, -10, 2, 11); g.fillStyle = '#c8d0d8'; g.fillRect(-4, -11, 8, 4); g.restore(); } }]);
    list.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
  }

  // ---------- Das Haus von innen ----------
  const size = () => W.ROOMS[S.room.size];
  const hsize = () => [size().w * T + 16, size().h * T + 40];
  function enter() { house = true; placing = null; const [w, h] = hsize(); Object.assign(hero, { x: w / 2, y: h - 16, to: null, then: null, face: 1 }); }
  function drawFurn(k, px, py, now) {
    const f = W.FURN[k], w = f.w * T, h = f.h * T;
    if (f.sheet) return tile('House', f.sheet[0], f.sheet[1], px, py, f.sheet[2], f.sheet[3]);
    const r = (c, a, b, cw, ch) => { g.fillStyle = c; g.fillRect(px + a, py + b, cw, ch); };
    if (k === 'bett') { r('#3a2218', 2, 0, 28, 31); r('#8a5a34', 3, 1, 26, 29); r('#f6f0e0', 6, 4, 20, 8); r('#d0485a', 4, 13, 24, 16); r('#f0c060', 4, 13, 24, 3); r('#a83248', 4, 25, 24, 2); }
    if (k === 'teppich') { r('#8a3050', 1, 2, w - 2, h - 4); r('#e8b860', 4, 5, w - 8, h - 10); r('#3a7a8a', 7, 8, w - 14, h - 16); for (let i = 3; i < w - 3; i += 4) { r('#e8d8b0', i, 0, 2, 2); r('#e8d8b0', i, h - 2, 2, 2); } }
    if (k === 'tisch') { for (const [a, b] of [[4, 18], [w - 8, 18]]) r('#3a2218', a, b, 4, 12); r('#3a2218', 1, 6, w - 2, 18); r('#c98c58', 2, 7, w - 4, 13); r('#8a5a34', 2, 20, w - 4, 3); r('#f6f0e0', 14, 7, w - 28, 13); r('#d0485a', 14, 12, w - 28, 3); for (const a of [6, w - 12]) { r('#3a2218', a, 9, 7, 7); r('#e8e0d0', a + 1, 10, 5, 5); } r('#3a2218', 21, 2, 6, 9); r('#58b8e0', 22, 3, 4, 7); }
    if (k === 'blume') { r('#3a2218', 3, 8, 10, 8); r('#c0603a', 4, 9, 8, 6); tile('Nature', 6, 11, px, py - 6); }
    if (k === 'aquarium') { r('#3a2218', 0, 0, 32, 16); r('#58b8e0', 2, 2, 28, 10); r('#e8c87a', 2, 10, 28, 3); for (let i = 0; i < 3; i++) { const a = (now * .6 + i * .37) % 1; r(['#ff8a3a', '#ffe27a', '#e85a8a'][i], 3 + Math.abs(a * 2 - 1) * 22, 3 + i * 2, 4, 2); } r('#ffffff80', 3, 3, 1, 7); }
    if (k === 'glutlampe') { g.fillStyle = `rgba(255,150,60,${.22 + Math.sin(now * 5) * .06})`; g.beginPath(); g.arc(px + 8, py + 6, 16, 0, 7); g.fill(); r('#3a2218', 4, 3, 8, 12); r('#ffb040', 5, 4, 6, 8); r('#fff0a0', 7, 6, 2, 4); }
  }
  function drawHouse(dt, now) {
    const [w, h] = hsize(), R = size(), [cx, cy] = view(w, h);
    g.fillStyle = '#1a1018'; g.fillRect(cx, cy, 999, 999);
    // Wände und Boden
    g.fillStyle = '#3a2218'; g.fillRect(2, 0, w - 4, h - 4); g.fillStyle = '#c98c58'; g.fillRect(4, 2, w - 8, 30); g.fillStyle = '#a86a40'; for (let i = 10; i < w - 6; i += 12) g.fillRect(i, 2, 1, 30); g.fillStyle = '#6a4028'; g.fillRect(4, 28, w - 8, 4);
    for (const wx of [w * .3, w * .7]) { g.fillStyle = '#6a4028'; g.fillRect(wx - 9, 6, 18, 16); g.fillStyle = '#8ad0ff'; g.fillRect(wx - 7, 8, 14, 12); g.fillStyle = '#6a4028'; g.fillRect(wx - 1, 8, 2, 12); }
    for (let row = 0; row < R.h * 2; row++) for (let a = -((row * 19) % 40), n = row; a < R.w * T; a += 40, n++) { // Dielen
      const from = Math.max(0, a), len = Math.min(40, a + 40 - from, R.w * T - from), py = 32 + row * 8;
      if (len <= 0) continue;
      g.fillStyle = ['#b9784a', '#c28253', '#b27246'][(n % 3 + 3) % 3]; g.fillRect(8 + from, py, len, 8);
      g.fillStyle = '#8a5432'; g.fillRect(8 + from, py + 7, len, 1); g.fillRect(8 + from + len - 1, py, 1, 8);
    }
    g.fillStyle = '#00000026'; g.fillRect(8, 32, R.w * T, 4);
    g.fillStyle = '#3a2218'; g.fillRect(w / 2 - 17, h - 19, 34, 11); g.fillStyle = '#4a7a3a'; g.fillRect(w / 2 - 16, h - 18, 32, 9); g.fillStyle = '#1a1018'; g.fillRect(w / 2 - 12, h - 8, 24, 8);
    text('Raus', w / 2, h - 11, '#ffe27a', 6);
    const list = [];
    // Werkbank steht fest oben links: Werkzeugwand und Tisch
    list.push([32 + 26, () => {
      const r = (c, a, b, cw, ch) => { g.fillStyle = c; g.fillRect(a, b, cw, ch); };
      r('#3a2218', 9, 22, 30, 24); r('#8a5a34', 10, 23, 28, 22);
      r('#d8c8a0', 14, 27, 2, 13); r('#9aa4b0', 12, 26, 6, 4); // Hammer
      r('#c8d0d8', 21, 27, 4, 14); r('#6a4428', 21, 25, 4, 4); // Säge
      r('#d8c8a0', 31, 30, 2, 12); r('#9aa4b0', 28, 27, 8, 3); // Spitzhacke
      r('#3a2218', 11, 56, 4, 10); r('#3a2218', 33, 56, 4, 10); r('#3a2218', 7, 44, 34, 14); r('#d29a62', 8, 45, 32, 8); r('#8a5a34', 8, 53, 32, 4);
      r('#9aa4b0', 12, 46, 7, 4); r('#f6dfb4', 24, 47, 10, 3);
    }]);
    S.room.items.forEach(it => { const f = W.FURN[it.k]; list.push([f.flat ? -1 : 32 + (it.y + f.h) * T - 4, () => drawFurn(it.k, 8 + it.x * T, 32 + it.y * T, now)]); });
    S.team.forEach((id, i) => { const a = now * .3 + i * 2.1, px = w / 2 + Math.cos(a) * (w * .28), py = 32 + R.h * T * .62 + Math.sin(a * 1.3) * 22; list.push([py + 7, () => { shadow(px, py + 6, 6); sprite('m_' + M.petSprite(id, S.pets[id].lvl), (Math.sin(a) > 0 ? 2 : 3) * 16, (now * 4 + i | 0) % 4 * 16, 16, 16, px, py); }]); });
    list.push([hero.y + 8, () => drawHero(hero.x, hero.y, hero.face, !!hero.to, hero.t)]);
    list.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
    text('Werkbank', 24, 20, '#fff', 6);
    if (placing) { g.strokeStyle = '#ffe27a'; g.lineWidth = 1; g.setLineDash([3, 2]); g.strokeRect(8, 32, R.w * T, R.h * T); g.setLineDash([]); }
  }
  function tapHouse(px, py) {
    const R = size(), [w, h] = hsize(), tx = Math.floor((px - 8) / T), ty = Math.floor((py - 32) / T);
    if (placing) {
      const f = W.FURN[placing];
      if (W.place(S, placing, tx - (f.w >> 1), ty - (f.h >> 1))) { sound('plant'); burst(px, py, '#e8d8b0'); save(); if (!S.furn[placing]) placing = null; } else toast('Dort ist kein Platz.');
      return x.houseBar();
    }
    if (py > h - 20 && Math.abs(px - w / 2) < 24) return x.walk(w / 2, h - 12, () => x.leave());
    if (px < 44 && py < 68) return x.walk(34, 76, () => { sound('click'); x.workbench(); });
    // oberstes Möbelstück zuerst, Teppiche zuletzt
    const hit = S.room.items.map((it, i) => ({ it, i, f: W.FURN[it.k] })).filter(o => tx >= o.it.x && tx < o.it.x + o.f.w && ty >= o.it.y && ty < o.it.y + o.f.h).sort((a, b) => (a.f.flat ? 1 : 0) - (b.f.flat ? 1 : 0))[0];
    if (hit) return x.furniture(hit.i);
    if (px > 8 && px < w - 8 && py > 32 && py < h) x.walk(px, Math.min(h - 14, Math.max(40, py)));
  }

  return {
    explore, enter, leave: () => { E = null; house = false; placing = null; },
    get exploring() { return E; }, get inHouse() { return house; },
    get placing() { return placing; }, set placing(k) { placing = k; },
    tap: (px, py) => E ? tapExplore(px, py) : tapHouse(px, py),
    draw: (dt, now) => E ? drawExplore(dt, now) : drawHouse(dt, now),
    // Laufen mit dem Finger: bricht Ziel und Arbeit ab, der Teich und der Rand halten dich auf
    steer(dx, dy, dt) {
      const m = Math.hypot(dx, dy); if (!E || m < .15) return false;
      const k = Math.min(1, m) / m, v = 90 * (1 + W.bonus(S).speed) * dt;
      E.work = null; hero.to = hero.then = null; hero.t += dt;
      hero.x = Math.max(12, Math.min(SIZE - 12, hero.x + dx * k * v)); hero.y = Math.max(24, Math.min(SIZE - 12, hero.y + dy * k * v));
      const ex = (hero.x - E.pond.x) / 36, ey = (hero.y - E.pond.y) / 27, d = Math.hypot(ex, ey);
      if (d < 1 && d > 0) { hero.x = E.pond.x + ex / d * 36; hero.y = E.pond.y + ey / d * 27; }
      hero.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
      return true;
    },
    removeWild: w => { E.wild.splice(E.wild.indexOf(w), 1); },
  };
}
