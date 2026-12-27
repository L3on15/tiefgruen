// Zwei friedliche Schauplätze: die Welten zum Sammeln und dein Haus von innen
import { REGIONS, CROPS } from './rules.js';
import * as W from './world.js';
import * as M from './pets.js';
import * as X from './more.js';
import * as Town from './town.js';
import { AREAS } from './areas.js';
import * as P from './places.js';
import * as WL from './wildlands.js';
import * as BO from './bounty.js';
import { drawFurn, drawRoom, OY } from './furniture.js';

const T = 16, BASE = 46 * T;
export function initScenes(x) {
  const { S, g, img, tile, sprite, shadow, text, drawHero, ground, hero, sound, toast, float, burst, save, hud, view } = x;
  let E = null, house = false, SIZE = BASE;

  // ---------- Erkunden ----------
  // Die Wildlande: jede Zone wie ein kleines Gebiet für sich
  function roam() {
    SIZE = WL.SIZE; const rnd = Math.random, nodes = [], wild = [], places = [], deco = [], ponds = [], taken = [];
    for (const z of WL.ZONES) {
      const spot = r => { for (let i = 0; i < 40; i++) { const p = { x: z.x + 24 + rnd() * (WL.ZONE - 48), y: z.y + 36 + rnd() * (WL.ZONE - 60), r }; if (taken.every(o => Math.hypot(o.x - p.x, o.y - p.y) > o.r + r)) { taken.push(p); return p; } } return null; };
      const look = z.A || REGIONS[z.base], w = spot(46) || { x: z.x + 90, y: z.y + 90 }; ponds.push({ x: w.x, y: w.y, z });
      for (let i = 0; i < 80; i++) deco.push({ t: look.deco[rnd() * look.deco.length | 0], x: z.x + rnd() * (WL.ZONE - 16), y: z.y + rnd() * (WL.ZONE - 16) });
      if (!WL.zoneOpen(S, z)) continue;
      for (const [mat, t, wd, n] of z.A ? z.A.nodes : W.NODES[z.base]) for (let i = 0; i < n; i++) { const p = spot(wd === 2 ? 20 : 12); if (p) nodes.push({ kind: 'node', mat, t, w: wd, x: p.x, y: p.y, hp: 4, need: mat === 'kraut' ? 0 : W.regionTool(z.base), shake: 0 }); }
      if (z.A) for (let i = 0; i < 6; i++) { const p = spot(12); if (p) nodes.push({ kind: 'node', mat: z.A.find.id, t: z.A.find.tile, w: 1, x: p.x, y: p.y, hp: 4, need: W.regionTool(z.base), shake: 0, find: true }); }
      for (let i = 0; i < 2; i++) { const p = spot(12); if (p) nodes.push({ kind: 'chest', x: p.x, y: p.y }); }
      for (let i = 0; i < 5; i++) { const p = spot(14); if (p) wild.push({ ...WL.creature(z), x: p.x, y: p.y, hx: p.x, hy: p.y, t: rnd() * 6 }); }
      places.push(...P.makePlaces(spot, z.base, z.A?.find.id).filter(q => q.k !== 'schatz' || rnd() < .5));
    }
    // Ein Ereignis pro Ausflug: Meteorschauer oder ein Riesen-Mondling
    const zones = WL.ZONES.filter(z => WL.zoneOpen(S, z)), z = zones[rnd() * zones.length | 0], type = rnd() < .5 ? 'meteor' : 'riese';
    const at = () => ({ x: z.x + 50 + rnd() * (WL.ZONE - 100), y: z.y + 60 + rnd() * (WL.ZONE - 110) });
    if (type === 'meteor') for (let i = 0; i < 6; i++) places.push({ k: 'meteor', ...at(), done: false });
    else { const p = at(); wild.push({ ...WL.creature(z), x: p.x, y: p.y, hx: p.x, hy: p.y, t: 0, giant: true }); }
    const s = WL.START;
    E = { world: true, event: { type, zone: z, name: type === 'meteor' ? 'Meteorschauer' : 'Riesen-Mondling' }, region: 0, area: null, A: null, zone: s, places, nodes, wild, deco, ponds, pond: ponds[s.i], work: null, got: {} };
    placeTrack(); pal.last = null;
    Object.assign(hero, { x: s.x + WL.ZONE / 2, y: s.y + WL.ZONE - 60, to: null, then: null, face: 1 });
    S.seen_zones ||= {}; S.seen_zones[s.key] = 1;
  }
  function placeTrack() {
    const b = S.bounty; E.track = null; if (!b) return;
    const z = BO.zoneOf(b), x0 = z.x + 40 + Math.random() * (WL.ZONE - 80), y0 = z.y + 50 + Math.random() * (WL.ZONE - 90);
    if (b.stage < 3) E.track = { x: x0, y: y0 };
    else E.wild.push({ id: b.id, shiny: false, x: x0, y: y0, hx: x0, hy: y0, t: 0, bounty: true });
  }
  function readTrack() {
    E.track = null; if (!S.bounty) return;
    S.bounty.stage++; save(); sound('chest'); placeTrack();
    toast(S.bounty.stage < 3 ? `Spur gefunden! Die nächste ist in: ${BO.zoneOf(S.bounty).name}` : `Da ist „${S.bounty.name}“! In: ${BO.zoneOf(S.bounty).name}`);
  }
  // Der Begleiter läuft hinterher und stöbert beim Gehen Funde auf
  const pal = { x: 0, y: 0, last: null, walked: 0, face: 0 };
  function drawBuddy(list, dt, now, find) {
    const id = S.buddy && S.pets[S.buddy] ? S.buddy : null; if (!id) return;
    if (!pal.last || Math.hypot(hero.x - pal.x, hero.y - pal.y) > 150) { pal.x = hero.x - 14; pal.y = hero.y + 2; pal.last = [hero.x, hero.y]; }
    const step = Math.hypot(hero.x - pal.last[0], hero.y - pal.last[1]); pal.last = [hero.x, hero.y];
    const dx = hero.x - pal.x, dy = hero.y - pal.y, d = Math.hypot(dx, dy), move = d > 20;
    if (move) { const k = Math.min(1, dt * 4) * (d - 18) / d; pal.x += dx * k; pal.y += dy * k; pal.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0); }
    if (find && step < 20 && (pal.walked += step) > 260) { pal.walked = 0; const got = BO.sniff(S, E.region); if (got) { float(got, pal.x, pal.y - 12, '#b8ffb0'); sound('plant', .4); save(); hud(); } }
    list.push([pal.y + 7, () => { shadow(pal.x, pal.y + 6, 5); sprite('m_' + M.petSprite(id, S.pets[id].lvl), pal.face * 16, move ? (now * 7 | 0) % 4 * 16 : 0, 16, 16, pal.x, pal.y); text('♥', pal.x, pal.y - 9, '#ff8aa0', 6); }]);
  }
  function enterZone(z) {
    E.zone = z; E.region = z.base; E.A = z.A; E.area = z.area; E.pond = E.ponds[z.i];
    if (!S.seen_zones[z.key]) { S.seen_zones[z.key] = 1; S.gold += 50 + 40 * z.base; toast(`${z.name} entdeckt: +${50 + 40 * z.base} Gold`); save(); hud(); } else toast(z.name);
  }
  // Verschlossene Zonen halten dich auf
  const free = (px, py) => !E.world || WL.zoneOpen(S, WL.zoneAt(px, py));
  function explore(region, areaId = null) {
    SIZE = BASE;
    const A = AREAS[areaId] || null;
    const rnd = Math.random, taken = [{ x: SIZE / 2, y: SIZE - 40, r: 50 }], nodes = [];
    const spot = r => { for (let i = 0; i < 60; i++) { const p = { x: 24 + rnd() * (SIZE - 48), y: 40 + rnd() * (SIZE - 70), r }; if (taken.every(o => Math.hypot(o.x - p.x, o.y - p.y) > o.r + r)) { taken.push(p); return p; } } return null; };
    const pond = spot(46) || { x: 90, y: 90 };
    const places = P.makePlaces(spot, region, A?.find.id);
    for (const [mat, t, w, n] of A ? A.nodes : W.NODES[region]) for (let i = 0; i < n * 2.4; i++) { const p = spot(w === 2 ? 20 : 12); if (p) nodes.push({ kind: 'node', mat, t, w, x: p.x, y: p.y, hp: 4, need: mat === 'kraut' ? 0 : W.regionTool(region), shake: 0 }); }
    for (let i = 0; i < 4; i++) { const p = spot(12); if (p) nodes.push({ kind: 'chest', x: p.x, y: p.y }); }
    if (A) for (let i = 0; i < 11; i++) { const p = spot(12); if (p) nodes.push({ kind: 'node', mat: A.find.id, t: A.find.tile, w: 1, x: p.x, y: p.y, hp: 4, need: W.regionTool(region), shake: 0, find: true }); }
    const wild = []; for (let i = 0; i < 6; i++) { const p = spot(14); if (p) wild.push({ ...(A ? { id: A.pets[rnd() * A.pets.length | 0], shiny: rnd() < .06 } : X.wildNow(S, region)), x: p.x, y: p.y, hx: p.x, hy: p.y, t: rnd() * 6 }); }
    const deco = Array.from({ length: 260 }, () => ({ t: (A || REGIONS[region]).deco[rnd() * (A || REGIONS[region]).deco.length | 0], x: rnd() * SIZE, y: rnd() * SIZE }));
    E = { region, area: areaId, A, places, nodes, wild, deco, pond, work: null, got: {} };
    Object.assign(hero, { x: SIZE / 2, y: SIZE - 40, to: null, then: null, face: 1 });
  }
  const give = (k, n, at) => { n += Town.extra(S, 'bergmann') + (Math.random() < BO.helpChance(S) ? 1 : 0); S.mats[k] += n; E.got[k] = (E.got[k] || 0) + n; S.stats.gathered += n; float(`+${n} ${W.MATS[k].name}`, at.x, at.y - 14, '#ffe27a'); const gold = Town.tip(S, 'bergmann', E.region); if (gold) float(`+${gold} Gold`, at.x, at.y - 24, '#ffd23a'); };
  function use(n) {
    if (n.need > S.tool) return toast(`Dafür brauchst du ${W.TOOLS[n.need]}. Bau es an der Werkbank in deinem Haus.`);
    E.work = { n, t: 0 };
  }
  function callLegend() {
    const id = W.rollLegend(S, E.region); if (!id || E.wild.some(w => w.id === id)) return;
    const x0 = Math.max(40, Math.min(SIZE - 40, hero.x + (hero.x < SIZE / 2 ? 60 : -60))), y0 = Math.max(60, Math.min(SIZE - 40, hero.y - 40));
    E.wild.push({ id, shiny: false, x: x0, y: y0, hx: x0, hy: y0, t: 0 }); x.legendAppears(id);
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
  function visit(q) {
    const r = P.use(S, q, E.region); if (!r) return;
    if (r.cave) return x.cave();
    sound(q.done ? 'chest' : 'click'); if (q.done) burst(q.x, q.y - 8, '#ffe27a', 22);
    toast(r.bonus || r.text);
    if (q.done) { const gold = Town.tip(S, 'entdecker', E.region); if (gold) float(`+${gold} Gold (Beruf)`, q.x, q.y - 24, '#ffd23a'); }
    if (r.ambush) { E.wild.push({ ...X.wildNow(S, E.region), shiny: true, x: q.x + 26, y: q.y + 20, hx: q.x + 26, hy: q.y + 20, t: 0 }); toast(r.text + ' – etwas Schillerndes kriecht hervor!'); }
    save(); hud();
  }
  const nearPond = () => Math.hypot(hero.x - E.pond.x, hero.y - E.pond.y) < 50;
  function tapExplore(px, py) {
    E.work = null;
    if (E.track && Math.hypot(px - E.track.x, py - E.track.y) < 18) return x.walk(E.track.x, E.track.y + 4, readTrack);
    if (!free(px, py)) return toast(`${WL.zoneAt(px, py).name} ist noch versperrt.`);
    const w = E.wild.find(w => Math.hypot(px - w.x, py - w.y) < (M.SPECIES[w.id].legend || w.giant ? 28 : 16));
    if (w) return x.walk(w.x - 18, w.y + 2, () => x.meet(w, E));
    const n = E.nodes.find(n => n.kind === 'node' && n.w === 2 ? px > n.x - 18 && px < n.x + 18 && py > n.y - 26 && py < n.y + 10 : Math.hypot(px - n.x, py - n.y) < 14);
    if (n) return x.walk(n.x + (hero.x < n.x ? -14 : 14), n.y + 2, () => { hero.face = hero.x < n.x ? 3 : 2; n.kind === 'chest' ? openChest(n) : use(n); });
    const q = E.places.find(q => !q.done && (q.k !== 'schatz' || q.found) && Math.abs(px - q.x) < (q.k === 'ruine' || q.k === 'hoehle' ? 30 : 14) && py > q.y - (q.k === 'ruine' || q.k === 'hoehle' ? 34 : 22) && py < q.y + 14);
    if (q) return x.walk(q.x + (q.k === 'ruine' || q.k === 'hoehle' || q.k === 'schatz' ? 0 : hero.x < q.x ? -14 : 14), q.y + (q.k === 'schatz' ? 0 : 16), () => visit(q));
    const d = Math.hypot(px - E.pond.x, py - E.pond.y);
    if (d < 34) { const a = Math.atan2(hero.y - E.pond.y, hero.x - E.pond.x); return x.walk(E.pond.x + Math.cos(a) * 38, E.pond.y + Math.sin(a) * 30, () => x.fish(E.region)); }
    x.walk(Math.max(12, Math.min(SIZE - 12, px)), Math.max(24, Math.min(SIZE - 12, py)));
  }
  function drawExplore(dt, now) {
    const Rg = E.A || REGIONS[E.region], [cx, cy] = view.world(SIZE, SIZE);
    const near = o => o.x > cx - 60 && o.x < cx + 560 && o.y > cy - 70 && o.y < cy + 960;
    if (E.world) {
      const z = WL.zoneAt(hero.x, hero.y); if (z !== E.zone) enterZone(z);
      // Kachel für Kachel, mit ausgefransten Grenzen zwischen den Zonen
      for (let ty = Math.floor(cy / 16) - 1; ty * 16 < cy + 920; ty++) for (let tx = Math.floor(cx / 16) - 1; tx * 16 < cx + 480; tx++) {
        const h = ((tx * 7349 + ty * 9151) % 997 + 997) % 997, q = WL.zoneAt(tx * 16 + 8 + (h % 5 - 2) * 6, ty * 16 + 8 + ((h / 5 | 0) % 5 - 2) * 6), L = q.A || REGIONS[q.base], t = h % 97 < 12 ? L.alt[h % L.alt.length] : L.floor;
        g.drawImage(img.Floor, t[0] * 16, t[1] * 16, 16, 16, tx * 16, ty * 16, 16.5, 16.5);
        if (q.A?.tint) { g.fillStyle = q.A.tint; g.fillRect(tx * 16, ty * 16, 16, 16); }
      }
    } else ground(cx, cy, Rg.floor, Rg.alt);
    for (const d of E.deco) if (near(d)) tile('Nature', d.t[0], d.t[1], d.x, d.y);
    const p = E.pond; // Teich zum Angeln
    const [wx, wy] = E.A?.water || [[0, 6], [0, 0], [13, 0], [13, 6], [0, 6], [0, 0], [13, 6]][E.region];
    g.save(); g.beginPath();
    [14, 22, 26, 28, 30, 30, 30, 30, 28, 26, 22, 14].forEach((w, i) => g.rect(Math.round(p.x) - w, Math.round(p.y) - 24 + i * 4, w * 2, 4));
    g.clip(); g.drawImage(img.Water, wx * 16, wy * 16, 48, 48, p.x - 32, p.y - 32, 64, 64); g.restore();
    for (let i = 0; i < 3; i++) if ((now * 2 + i | 0) % 3 === 0) { g.fillStyle = '#fff'; g.fillRect(Math.round(p.x - 10 + i * 9), Math.round(p.y - 6 + i * 5), 4, 1); }
    text('Angeln', p.x, p.y - 28, '#bfe8ff', 7);
    if (E.work) {
      const k = E.work; k.t += dt;
      if (k.t > .42) {
        k.t = 0; const n = k.n; n.hp -= 1 + (S.tool > n.need ? 1 : 0) + (n.need === 0 ? 1 : 0); n.shake = .2; sound(n.w === 2 ? 'hit' : 'slash', .35); burst(n.x, n.y - 6, n.mat === 'holz' ? '#a8713f' : n.mat === 'kraut' ? '#7ac043' : '#cfd8e0', 6);
        if (n.hp <= 0) { E.nodes.splice(E.nodes.indexOf(n), 1); give(n.mat, 1 + (Math.random() < .5 ? 1 : 0) + Math.max(0, S.tool - n.need > 1 ? 1 : 0), n); sound('plant'); E.work = null; callLegend(); save(); hud(); }
      }
    }
    const list = [];
    for (const q of E.places) if (near(q)) list.push([q.k === 'schatz' ? q.y - 20 : q.y + 8, () => P.draw({ g, img, sprite, shadow, text }, q, hero, now)]);
    for (const n of E.nodes) if (near(n)) list.push([n.y + 8, () => {
      const sx = n.shake > 0 ? Math.sin(now * 60) * 1.5 : 0; n.shake -= dt;
      if (n.kind === 'chest') { shadow(n.x, n.y + 7, 8); return sprite('chest', 0, 0, 16, 16, n.x, n.y); }
      if (n.w === 2) tile('Nature', n.t[0], n.t[1], n.x - 16 + sx, n.y - 24, 2, 2); else tile('Nature', n.t[0], n.t[1], n.x - 8 + sx, n.y - 8);
      if ((now * 1.5 + n.x | 0) % 4 === 0) text('✦', n.x + 6, n.y - 8, '#fff6a0', 6);
    }]);
    for (const w of E.wild) if (near(w)) { w.t += dt; const ox = w.x; w.x = w.hx + Math.sin(w.t * .5) * 22; w.y = w.hy + Math.cos(w.t * .37) * 14; const dir = w.x < ox ? 2 : 3;
      const big = !!M.SPECIES[w.id].legend || !!w.giant; list.push([w.y + 7, () => { if (big) { g.fillStyle = `rgba(255,220,90,${.28 + Math.sin(now * 4) * .1})`; g.beginPath(); g.arc(w.x, w.y, 24 + Math.sin(now * 4) * 2, 0, 7); g.fill(); } shadow(w.x, w.y + (big ? 16 : 6), big ? 13 : 6); sprite('m_' + M.SPECIES[w.id].sprites[0], dir * 16, (now * 5 | 0) % 4 * 16, 16, 16, w.x, w.y, w.giant ? 2.4 : big ? 1 : 1.2); text((w.bounty ? '🎯 ' : big ? '★ ' : '') + (w.bounty && S.bounty ? S.bounty.name : M.SPECIES[w.id].names[0]) + (w.shiny ? ' ✨' : ''), w.x, w.y - (big ? 22 : 11), big || w.shiny ? '#ffe27a' : '#fff', big ? 8 : 6); }]); }
    if (E.track && near(E.track)) { const t = E.track; list.push([t.y, () => { g.fillStyle = `rgba(255,90,70,${.25 + Math.sin(now * 5) * .12})`; g.beginPath(); g.arc(t.x, t.y, 13, 0, 7); g.fill(); g.fillStyle = '#3a2218'; for (const [ox, oy] of [[-6, 3], [3, -5]]) { g.fillRect(t.x + ox, t.y + oy, 4, 4); for (const k of [-1, 1, 3]) g.fillRect(t.x + ox + k, t.y + oy - 2, 2, 2); } text('🎯 Spur', t.x, t.y - 15, '#ffb0a0', 6); }]); }
    drawBuddy(list, dt, now, true);
    list.push([hero.y + 8, () => { const ride = S.riding && S.pets[S.riding], moving = !!hero.to || E.moving; if (ride) { shadow(hero.x, hero.y + 8, 10); const fr = moving ? (hero.t * 10 | 0) % 4 : 0, side = { Ross: img.h_Ross, Rappe: img.h_Rappe }[M.petSprite(S.riding, S.pets[S.riding].lvl)];
        if (side) { const w = side.width / 2, flip = hero.face === 3; g.save(); g.translate(Math.round(hero.x), Math.round(hero.y + 4)); if (flip) g.scale(-1, 1); g.drawImage(side, (fr % 2) * w, 0, w, 16, -w * .75, -12, w * 1.5, 24); g.restore(); } else sprite('m_' + M.petSprite(S.riding, S.pets[S.riding].lvl), hero.face * 16, fr * 16, 16, 16, hero.x, hero.y + 3, 1.6); } drawHero(hero.x, hero.y - (ride ? 7 : 0), hero.face, !ride && moving, hero.t); if (E.work) { const n = E.work.n; const swing = Math.sin(E.work.t / .42 * Math.PI); g.save(); g.translate(hero.x + (hero.x < n.x ? 7 : -7), hero.y + 2); g.rotate((hero.x < n.x ? 1 : -1) * (swing * 1.6 - .6)); g.fillStyle = '#6a4428'; g.fillRect(-1, -10, 2, 11); g.fillStyle = '#c8d0d8'; g.fillRect(-4, -11, 8, 4); g.restore(); } }]);
    list.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
    if (E.A?.tint && !E.world) { g.fillStyle = E.A.tint; g.fillRect(cx - 8, cy - 8, 900, 1400); }
    if (E.A?.glow) for (let i = 0; i < 40; i++) { const gx = (i * 137.5) % SIZE, gy = (i * 91.3 + now * 6) % SIZE; if ((now * 2 + i | 0) % 3) { g.fillStyle = i % 2 ? '#bfe8ff' : '#ffe9a8'; g.fillRect(Math.round(gx), Math.round(gy), 1, 1); } }
    const next = E.places.filter(q => !q.done && q.k !== 'schatz').sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))[0];
    if (next && Math.hypot(next.x - hero.x, next.y - hero.y) > 130) { const a = Math.atan2(next.y - hero.y, next.x - hero.x), ax = hero.x + Math.cos(a) * 34, ay = hero.y + Math.sin(a) * 34;
      for (let i = 0; i < 4; i++) { g.fillStyle = i ? '#ffe27a' : '#3a2218'; const s = 5 - i; g.fillRect(Math.round(ax + Math.cos(a) * i * 2 - s / 2), Math.round(ay + Math.sin(a) * i * 2 - s / 2), s, s); }
      text(P.NAMES[next.k], ax, ay - 8, '#ffe27a', 6); }
    if (E.world) for (const z of WL.ZONES) if (!WL.zoneOpen(S, z)) { g.fillStyle = '#0c0818d8'; g.fillRect(z.x, z.y, WL.ZONE, WL.ZONE); text(`🔒 ${z.name}`, z.x + WL.ZONE / 2, z.y + WL.ZONE / 2, '#c8b8ff', 10); }
    x.sky(now);
  }

  // ---------- Das Haus von innen ----------
  const size = () => W.ROOMS[S.room.size];
  const hsize = () => [size().w * T + 16, size().h * T + OY + 8];
  let edit = false, sel = -1, held = null;
  function enter() { house = true; edit = false; sel = -1; held = null; const [w, h] = hsize(); Object.assign(hero, { x: w / 2, y: h - 16, to: null, then: null, face: 1 }); }
  const pos = it => [8 + it.x * T, W.FURN[it.k].wall ? 8 : OY + it.y * T - W.lift(it)];
  // Größe, wie das Stück zu sehen ist (zum Antippen und Markieren)
  const look = it => { const d = W.dim({ ...it, y: 1 }); return { ...W.FURN[it.k], w: d.w, h: d.h }; };
  const cell = (px, py) => [Math.floor((px - 8) / T), Math.floor((py - OY) / T)];
  // oberstes Stück an der Stelle: stehende Möbel und Wandschmuck vor Teppichen
  function pick(px, py) {
    return S.room.items.map((it, i) => ({ it, i, f: look(it) })).filter(o => { const [x, y] = pos(o.it); return px >= x && px < x + o.f.w * T && py >= y && py < y + o.f.h * T; })
      .sort((a, b) => (a.f.flat ? 1 : 0) - (b.f.flat ? 1 : 0) || (b.it.y + b.f.h) - (a.it.y + a.f.h))[0];
  }
  function bench() {
    const at = (n, x, y) => g.drawImage(img[n], Math.round(x), Math.round(y));
    g.fillStyle = '#6a4028'; g.fillRect(10, OY - 12, 32, 3); // Werkzeugleiste an der Wand
    at('t_hammer', 11, OY - 11); at('t_pickaxe', 20, OY - 11); at('t_axe', 31, OY - 11);
    g.drawImage(img.House, 29 * T, 8 * T, 32, 32, 9, OY + 4, 32, 32);
  }
  function outline(it, ok) { const f = look(it), [x, y] = pos(it); g.fillStyle = ok ? '#ffe27a40' : '#ff404060'; g.fillRect(x, y, f.w * T, f.h * T); g.strokeStyle = ok ? '#ffe27a' : '#ff5a4a'; g.lineWidth = 1.5; g.strokeRect(x, y, f.w * T, f.h * T); }
  function drawHouse(dt, now) {
    const [w, h] = hsize(), R = size(); view.room(w, h);
    drawRoom(g, w, R, S.room.floor, S.room.wall);
    for (const wx of [w * .36, w * .66]) { g.fillStyle = '#6a4028'; g.fillRect(wx - 9, 10, 18, 18); g.fillStyle = '#8ad0ff'; g.fillRect(wx - 7, 12, 14, 14); g.fillStyle = '#e8f8ff'; g.fillRect(wx - 5, 14, 4, 3); g.fillStyle = '#6a4028'; g.fillRect(wx - 1, 12, 2, 14); }
    const d = W.door(S), dx = 8 + d.x * T;
    g.fillStyle = '#3a2218'; g.fillRect(dx + 7, h - 22, 34, 11); g.fillStyle = '#4a7a3a'; g.fillRect(dx + 8, h - 21, 32, 9); g.fillStyle = '#1a1018'; g.fillRect(dx + 12, h - 8, 24, 8);
    if (edit) { g.fillStyle = '#ffffff22'; for (let x = 0; x <= R.w; x++) g.fillRect(8 + x * T, OY, .5, R.h * T); for (let y = 0; y <= R.h; y++) g.fillRect(8, OY + y * T, R.w * T, .5); }
    else text('Raus', w / 2, h - 14, '#ffe27a', 6);
    const shown = (it, i) => held && held.i === i ? held.it : it, list = [[OY + 26, bench]];
    S.room.items.forEach((item, i) => { const it = shown(item, i), f = W.dim(it), [x, y] = pos(it); list.push([f.wall ? -2 : f.flat ? -1 : OY + (it.y + f.h) * T - (W.lift(it) ? 12 : 4), () => drawFurn(g, img, it.k, x, y, now, it.r)]); });
    if (!edit) {
      S.team.forEach((id, i) => { const a = now * .3 + i * 2.1, bed = S.room.items.find(o => o.k === 'monsterbett'), nap = bed && !i, px = nap ? pos(bed)[0] + 16 : w / 2 + Math.cos(a) * (w * .28), py = nap ? pos(bed)[1] + 6 : OY + R.h * T * .62 + Math.sin(a * 1.3) * 22; list.push([nap ? pos(bed)[1] + 16 : py + 7, () => { if (!nap) shadow(px, py + 6, 6); sprite('m_' + M.petSprite(id, S.pets[id].lvl), nap ? 0 : (Math.sin(a) > 0 ? 2 : 3) * 16, nap ? 0 : (now * 4 + i | 0) % 4 * 16, 16, 16, px, py); if (nap) text('z', px + 9, py - 6 - (now % 1) * 4, '#cfe8ff', 7); }]); });
      list.push([hero.y + 8, () => drawHero(hero.x, hero.y, hero.face, !!hero.to, hero.t)]);
    }
    list.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
    text('Werkbank', 24, 12, '#fff', 6);
    if (edit && sel >= 0 && S.room.items[sel]) { const it = shown(S.room.items[sel], sel); outline(it, W.fits(S, it, sel)); }
  }
  function tapHouse(px, py) {
    const [w, h] = hsize(), d = W.door(S), dx = 8 + d.x * T;
    if (py > h - 26 && px > dx && px < dx + 48) return x.walk(w / 2, h - 14, () => x.leave());
    if (px < 42 && py < OY + 36) return x.walk(34, OY + 44, () => { sound('click'); x.workbench(); });
    const hit = pick(px, py);
    if (hit && hit.it.k === 'bett') return x.walk(8 + (hit.it.x + 1) * T, Math.min(h - 14, OY + (hit.it.y + 2) * T + 8), x.rest);
    if (px > 8 && px < w - 8 && py > OY) x.walk(px, Math.min(h - 14, Math.max(OY + 8, py)));
  }
  // Einrichten: anfassen, ziehen, loslassen
  function grab(px, py) {
    const hit = pick(px, py);
    if (hit) { sel = hit.i; const [x0, y0] = pos(hit.it); held = { i: hit.i, it: { ...hit.it }, ox: px - x0, oy: py - y0 - W.lift(hit.it), moved: false }; }
    else if (sel >= 0 && S.room.items[sel]) { const it = S.room.items[sel], f = W.dim(it), [tx, ty] = cell(px, py); held = { i: sel, it: { ...it }, ox: f.w * T / 2, oy: f.h * T / 2, moved: true }; held.it = W.snap(S, it.k, tx - ((f.w - 1) >> 1), ty - ((f.h - 1) >> 1), it.r); }
    x.houseBar();
  }
  function dragTo(px, py) {
    if (!held) return;
    const n = W.snap(S, held.it.k, Math.round((px - held.ox - 8) / T), Math.round((py - held.oy - OY) / T), held.it.r);
    if (n.x !== held.it.x || n.y !== held.it.y) { held.it = n; held.moved = true; }
  }
  function drop() {
    if (!held) return;
    const h = held; held = null;
    if (!h.moved) return;
    if (W.move(S, h.i, h.it.x, h.it.y)) { sound('plant'); save(); } else toast('Dort ist kein Platz.');
  }
  function add(k) {
    const spot = W.findSpot(S, k); if (!spot) return toast('Kein freier Platz. Räum etwas weg oder vergrößere dein Haus.');
    if (W.place(S, k, ...spot)) { sel = S.room.items.length - 1; sound('plant'); save(); }
    x.houseBar();
  }
  function turn() { if (sel < 0) return; if (W.turns(S.room.items[sel].k) < 2) toast('Das sieht von allen Seiten gleich aus.'); else if (W.rotate(S, sel)) { sound('click'); save(); } else toast('Zum Drehen ist hier zu wenig Platz.'); x.houseBar(); }
  function stash() { if (sel < 0) return; W.pickUp(S, sel); sel = -1; held = null; sound('click'); save(); x.houseBar(); }

  return {
    custom: e => { E = e; house = false; },
    explore, roam, enter, leave: () => { E = null; house = false; edit = false; sel = -1; held = null; },
    travel(z) { if (!E?.world) return; Object.assign(hero, { x: z.x + WL.ZONE / 2, y: z.y + WL.ZONE / 2, to: null, then: null }); E.work = null; },
    get exploring() { return E; }, get inHouse() { return house; },
    get editing() { return house && edit; }, set editing(v) { edit = v; sel = -1; held = null; if (v) hero.to = hero.then = null; },
    get selected() { return sel >= 0 ? S.room.items[sel] : null; }, grab, dragTo, drop, add, stash, turn,
    tap: (px, py) => E?.custom ? E.tap(px, py) : E ? tapExplore(px, py) : tapHouse(px, py),
    draw: (dt, now) => E?.custom ? E.draw(dt, now) : E ? drawExplore(dt, now) : drawHouse(dt, now),
    // Laufen mit dem Finger: bricht Ziel und Arbeit ab, der Teich und der Rand halten dich auf
    steer(dx, dy, dt) {
      if (E?.custom) return E.steer(dx, dy, dt);
      const m = Math.hypot(dx, dy); if (!E || m < .15) return false;
      const k = Math.min(1, m) / m, v = 90 * (1 + W.bonus(S).speed) * (S.riding && S.pets[S.riding] ? 1.8 : 1) * dt;
      E.work = null; hero.to = hero.then = null; hero.t += dt; const bx = hero.x, by = hero.y;
      hero.x = Math.max(12, Math.min(SIZE - 12, hero.x + dx * k * v)); hero.y = Math.max(24, Math.min(SIZE - 12, hero.y + dy * k * v));
      const ex = (hero.x - E.pond.x) / 36, ey = (hero.y - E.pond.y) / 27, d = Math.hypot(ex, ey);
      if (d < 1 && d > 0) { hero.x = E.pond.x + ex / d * 36; hero.y = E.pond.y + ey / d * 27; }
      if (!free(hero.x, hero.y)) { toast(`${WL.zoneAt(hero.x, hero.y).name} ist noch versperrt. Besiege mehr Bosse.`); hero.x = bx; hero.y = by; }
      hero.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
      return true;
    },
    drawBuddy: (list, dt, now) => drawBuddy(list, dt, now, false),
    removeWild: w => { E.wild.splice(E.wild.indexOf(w), 1); },
  };
}
