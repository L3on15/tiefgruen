// Die Jagd: Horden, Waffen, die von selbst feuern, Stufenaufstiege und ein Boss
import { REGIONS, WEAPONS, PASSIVES, ELIXIRS } from './rules.js';
import * as M from './pets.js';
import { bonus } from './world.js';

// Welche Art die gewöhnlichen Gegner je Gebiet haben (für Vor- und Nachteile)
const FOE_TYPE = ['natur', 'stein', 'eis', 'feuer', 'schatten', 'blitz', 'schatten'];

export const BOSS_AT = 150;
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function startHunt(S, region, fx) {
  const R = REGIONS[region], rank = S.cleared[region], meal = S.meal;
  const B = bonus(S), hp = 100 + B.hp + 6 * S.elixir.leben + (meal === 'brot' ? 40 : 0);
  S.meal = null;
  const H = {
    region, rank, meal, hard: R.hard * (1 + rank * .7), time: 0, kills: 0, gold: 0, seeds: {}, hp, max: hp, level: 1, xp: 0, need: 4,
    x: 0, y: 0, face: 0, moving: false, inv: 0, weapons: { [S.weapon]: 1 }, passives: {}, meta: S.weapons, cool: {}, foes: [], shots: [], drops: [], fxs: [], texts: [],
    spawn: 0, elite: 30, nextWild: 10, wild: null, throwing: null, caught: [],
    pets: (S.team || []).map((id, i) => ({ id, ...S.pets[id], x: -14 + i * 14, y: 14, cool: 1 + i * .3, dash: 0 })), boss: null, won: false, over: false, shake: 0, offer: null, orbit: 0, dmgBase: (1 + .05 * S.elixir.kraft + B.dmg) * (meal === 'suppe' ? 1.3 : 1),
  };

  const P = k => H.passives[k] || 0;
  const damage = () => H.dmgBase * (1 + .12 * P('macht'));
  const extra = () => meal === 'mahl' ? 1 : 0;
  const evolved = k => H.weapons[k] >= 5 && Object.entries(PASSIVES).some(([p, d]) => d.evolves === k && H.passives[p]);
  H.evolved = evolved;

  function hurtFoe(f, n, kx = 0, ky = 0) {
    n = Math.round(n * rnd(.85, 1.15));
    f.hp -= n; f.flash = .1; if (!f.boss) { f.x += kx; f.y += ky; }
    if (H.texts.length < 40) H.texts.push({ x: f.x + rnd(-4, 4), y: f.y - 10, t: 0, s: String(n), c: n > 30 ? '#ffd23a' : '#fff' });
    if (f.hp <= 0 && !f.dead) die(f);
  }
  function die(f) {
    if (f.wild) { f.dead = false; f.hp = 1; return; } // wilde Monster kann man nur fangen
    f.dead = true; H.kills++; fx.sound('kill', .25);
    H.fxs.push({ img: 'fx_smoke', x: f.x, y: f.y, w: 32, h: 32, n: 6, t: 0, dur: .35, s: f.boss ? 3 : f.elite ? 1.5 : .8 });
    if (f.boss) { H.won = true; H.shake = 1; fx.sound('boom'); for (let i = 0; i < 40; i++) H.drops.push({ k: 'gold', x: f.x + rnd(-40, 40), y: f.y + rnd(-40, 40), v: 2 + H.region * 2 }); return; }
    H.drops.push({ k: 'xp', x: f.x, y: f.y, v: f.elite ? 12 : f.tank ? 3 : 1 });
    if (Math.random() < .07) H.drops.push({ k: 'gold', x: f.x + 6, y: f.y, v: 1 + H.region });
    if (Math.random() < .008) H.drops.push({ k: 'heal', x: f.x - 6, y: f.y });
    if (f.elite) H.drops.push({ k: 'chest', x: f.x, y: f.y });
  }
  function seedDrop() {
    const pool = ['sonne', 'sonne', 'mohn']; if (H.region >= 1) pool.push('mond', 'mond'); if (H.region >= 2) pool.push('kristall', 'kristall');
    return pool[Math.random() * pool.length | 0];
  }

  function spawnFoe(kind, elite, boss) {
    const a = rnd(0, TAU), d = boss ? 130 : rnd(150, 200), min = H.time / 60, i = R.foes.indexOf(kind);
    const tank = i === 3, fast = i === 1, base = (9 + i * 3 + min * 8) * H.hard * (tank ? 2.6 : 1) * (elite ? 9 : 1);
    const f = { kind, x: H.x + Math.cos(a) * d, y: H.y + Math.sin(a) * d, hp: base, speed: (fast ? 36 : tank ? 17 : 24) + min * 2, dmg: (5 + i + min * 1.5) * (1 + (H.hard - 1) * .25) * (elite ? 1.6 : 1), elite, tank, r: elite ? 11 : tank ? 8 : 6, size: elite ? 2 : tank ? 1.3 : 1, flash: 0, slow: 0, t: rnd(0, 9) };
    if (boss) Object.assign(f, { boss: true, hp: 2000 * H.hard, speed: 20, dmg: 22 * (1 + (H.hard - 1) * .25), r: 18, size: 1.4, atk: 3 });
    f.max = f.hp; H.foes.push(f); return f;
  }

  const nearest = (from, n, range = 150) => H.foes.filter(f => !f.dead && dist(from, f) < range).sort((a, b) => dist(from, a) - dist(from, b)).slice(0, n);
  const shot = (o) => H.shots.push({ t: 0, hit: new Set(), ...o });
  // Jede Waffe: Abklingzeit und was beim Auslösen passiert. l = Stufe in dieser Jagd, m = Schmiedestufe
  const ARMS = {
    kunai: { cd: l => .7 - l * .05, fire(l, k, e) { const n = 1 + Math.floor(l / 2) + extra() + (e ? 3 : 0), t = H.boss && !H.boss.dead && (H.volley = !H.volley) && dist(H, H.boss) < 170 ? H.boss : nearest(H, 1)[0]; if (!t) return false; const a = Math.atan2(t.y - H.y, t.x - H.x); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .17; shot({ img: 'p_Kunai', x: H.x, y: H.y, vx: Math.cos(b) * 190, vy: Math.sin(b) * 190, rot: b, dmg: (11 + l * 3) * k, pierce: l >= 4 || e ? 3 : 1, life: .9, r: 5 }); } fx.sound('slash', .15); } },
    klinge: { cd: l => 1.5 - l * .08, fire(l, k, e) { const range = 26 + l * 4 + (e ? 16 : 0) + extra() * 8; H.fxs.push({ img: 'fx_slash', x: H.x, y: H.y, w: 32, h: 32, n: 4, t: 0, dur: .22, s: range / 14, follow: true }); for (const f of H.foes) if (!f.dead && dist(H, f) < range + f.r) { const a = Math.atan2(f.y - H.y, f.x - H.x); hurtFoe(f, (16 + l * 7) * k * (e ? 1.6 : 1), Math.cos(a) * 7, Math.sin(a) * 7); if (e) H.hp = Math.min(H.max, H.hp + .4); } fx.sound('slash', .4); } },
    feuer: { cd: l => 1.9 - l * .12, fire(l, k, e) { const ts = nearest(H, 1 + extra() + (l >= 3 ? 1 : 0) + (e ? 2 : 0)); if (!ts.length) return false; for (const t of ts) { const a = Math.atan2(t.y - H.y, t.x - H.x); shot({ img: 'p_Fireball', fw: 16, x: H.x, y: H.y, vx: Math.cos(a) * 105, vy: Math.sin(a) * 105, dmg: (18 + l * 7) * k, pierce: 1, life: 1.6, r: 7, blast: 22 + l * 3 + (e ? 14 : 0) }); } fx.sound('fire', .3); } },
    eis: { cd: l => 1.4 - l * .07, fire(l, k, e) { const n = 2 + l + extra() * 2 + (e ? 6 : 0), o = rnd(0, TAU); for (let i = 0; i < n; i++) { const a = o + i / n * TAU; shot({ img: 'p_IceSpike', fw: 18, x: H.x, y: H.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, rot: a, dmg: (8 + l * 3) * k * (e ? 1.5 : 1), pierce: 4, life: .8, r: 6, slow: 1.6 }); } fx.sound('ice', .2); } },
    blitz: { cd: l => 1.8 - l * .14, fire(l, k, e) { const ts = H.foes.filter(f => !f.dead && dist(H, f) < 130).sort(() => Math.random() - .5).slice(0, 1 + Math.floor(l / 2) + extra() + (e ? 4 : 0)); if (!ts.length) return false; for (const t of ts) { H.fxs.push({ img: 'fx_thunder', x: t.x, y: t.y - 8, w: 20, h: 28, n: 8, t: 0, dur: .3, s: e ? 2 : 1.3 }); for (const f of H.foes) if (!f.dead && dist(t, f) < (e ? 30 : 16)) hurtFoe(f, (24 + l * 9) * k); } fx.sound('boom', .15); } },
    geist: { cd: () => .25, fire() { } }, // kreist, siehe unten
  };

  function levelUp() {
    H.level++; H.xp -= H.need; H.need = Math.round(3 + H.level * 2.5 + H.level ** 1.5);
    const pool = [];
    const owned = Object.keys(H.weapons).length, pas = Object.keys(H.passives).length;
    for (const k of Object.keys(WEAPONS)) { const l = H.weapons[k] || 0; if (l && l < 5) pool.push({ w: k, l: l + 1 }, { w: k, l: l + 1 }); else if (!l && H.meta[k] && owned < 4) pool.push({ w: k, l: 1 }); }
    for (const k of Object.keys(PASSIVES)) { const l = H.passives[k] || 0; if (l < 5 && (l || pas < 4)) pool.push({ p: k, l: l + 1 }); }
    const offer = [];
    while (offer.length < 3 && pool.length) { const c = pool.splice(Math.random() * pool.length | 0, 1)[0]; if (!offer.some(o => o.w === c.w && o.p === c.p)) offer.push(c); }
    if (!offer.length) offer.push({ heal: true });
    H.offer = offer; fx.sound('level');
  }
  H.choose = c => {
    if (c.w) H.weapons[c.w] = c.l;
    else if (c.p) { H.passives[c.p] = c.l; if (c.p === 'herz') { H.max += 20; H.hp = Math.min(H.max, H.hp + 40); } }
    else H.hp = H.max;
    H.offer = null;
  };

  H.update = (dt, dx, dy) => {
    if (H.over || H.offer) return;
    H.time += dt; H.inv -= dt; H.shake = Math.max(0, H.shake - dt * 2.5);
    const len = Math.hypot(dx, dy); H.moving = len > .1;
    if (H.moving) { const v = 52 * (1 + B.speed + .1 * P('stiefel')) * Math.min(1, len) / len; H.x += dx * v * dt; H.y += dy * v * dt; H.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0); }

    // Nachschub: immer mehr, je länger es dauert
    if ((H.spawn -= dt) <= 0) {
      H.spawn = Math.max(.4, 1.15 - H.time / 200) * (H.boss ? 2.5 : 1);
      const n = 1 + Math.floor(H.time / 50), unlocked = Math.min(4, 1 + Math.floor(H.time / 35));
      for (let i = 0; i < n && H.foes.length < 160; i++) spawnFoe(R.foes[Math.random() * unlocked | 0]);
    }
    if ((H.elite -= dt) <= 0 && !H.boss) { H.elite = 40; spawnFoe(R.foes[2], true); }
    if (!H.boss && H.time >= BOSS_AT) { H.foes = H.foes.filter((f, i) => f.elite || f.wild || i % 3 === 0); H.boss = spawnFoe(R.foes[0], false, true); H.shake = 1; fx.sound('boss'); fx.boss(R.bossName); }

    for (const f of H.foes) {
      if (f.dead) continue;
      f.t += dt; f.flash -= dt; f.slow -= dt;
      const a = Math.atan2(H.y - f.y, H.x - f.x), d = dist(H, f), v = f.speed * (f.slow > 0 ? .45 : 1) * dt;
      if (d > 260 && !f.boss) { f.x = H.x + Math.cos(a) * 180; f.y = H.y + Math.sin(a) * 180; continue; }
      if (d > f.r) { f.x += Math.cos(a) * v; f.y += Math.sin(a) * v; }
      if (f.boss && (f.atk -= dt) <= 0) { // Boss: Ring aus Geschossen, abwechselnd mit Ansturm
        f.atk = 2.6; f.turn = !f.turn;
        if (f.turn) for (let i = 0, n = 10 + H.region * 2; i < n; i++) { const b = i / n * TAU + f.t; shot({ enemy: true, img: 'p_EnergyBall', fw: 16, x: f.x, y: f.y, vx: Math.cos(b) * 62, vy: Math.sin(b) * 62, dmg: f.dmg * .7, life: 3.5, r: 5 }); }
        else f.dash = .55;
      }
      if (f.dash > 0) { f.dash -= dt; f.x += Math.cos(a) * 95 * dt; f.y += Math.sin(a) * 95 * dt; }
      if (d < f.r + 5 && H.inv <= 0) hurtHero(f.dmg);
    }
    // Gegner schieben sich etwas auseinander
    for (let i = 0; i < H.foes.length; i++) for (let j = i + 1; j < Math.min(H.foes.length, i + 14); j++) {
      const p = H.foes[i], q = H.foes[j], x = q.x - p.x, y = q.y - p.y, m = p.r + q.r - 2, d2 = x * x + y * y;
      if (d2 < m * m && d2 > .01) { const d = Math.sqrt(d2), s = (m - d) / d * .25; if (!p.boss) { p.x -= x * s; p.y -= y * s; } if (!q.boss) { q.x += x * s; q.y += y * s; } }
    }

    for (const [k, l] of Object.entries(H.weapons)) {
      if ((H.cool[k] = (H.cool[k] ?? .3) - dt) > 0) continue;
      const k2 = damage() * (1 + .12 * ((H.meta[k] || 1) - 1));
      if (ARMS[k].fire(l, k2, evolved(k)) !== false) H.cool[k] = ARMS[k].cd(l) * (1 - .08 * P('uhr'));
      else H.cool[k] = .1;
    }
    if (H.weapons.geist) {
      const l = H.weapons.geist, e = evolved('geist'), n = 1 + Math.ceil(l / 2) + extra() + (e ? 3 : 0), R2 = e ? 40 : 30;
      H.orbit += dt * (2.6 + .2 * l);
      H.orbs = Array.from({ length: n }, (_, i) => { const a = H.orbit + i / n * TAU; return { x: H.x + Math.cos(a) * R2, y: H.y + Math.sin(a) * R2 }; });
      const k2 = damage() * (1 + .12 * ((H.meta.geist || 1) - 1));
      for (const o of H.orbs) for (const f of H.foes) if (!f.dead && !(f.orb > H.time) && dist(o, f) < f.r + 6) { f.orb = H.time + .45; hurtFoe(f, (11 + l * 4) * k2); }
    }

    for (const s of H.shots) {
      s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.enemy) { if (dist(s, H) < s.r + 4 && H.inv <= 0) { hurtHero(s.dmg); s.dead = true; } }
      else for (const f of H.foes) {
        if (f.dead || s.hit.has(f) || dist(s, f) > f.r + s.r) continue;
        s.hit.add(f); if (s.slow) f.slow = s.slow;
        if (s.blast) { H.fxs.push({ img: 'fx_flam', x: s.x, y: s.y, w: 32, h: 32, n: 5, t: 0, dur: .3, s: s.blast / 14 }); for (const g of H.foes) if (!g.dead && dist(s, g) < s.blast + g.r) hurtFoe(g, s.dmg); }
        else hurtFoe(f, s.dmg, s.vx * .02, s.vy * .02);
        if (--s.pierce <= 0) { s.dead = true; break; }
      }
      if (s.t > s.life) s.dead = true;
    }

    const reach = 30 + 14 * P('magnet') + (meal === 'tee' ? 30 : 0);
    for (const d of H.drops) {
      const q = dist(d, H);
      if (q < reach || d.pull) { d.pull = (d.pull || 40) + 420 * dt; const a = Math.atan2(H.y - d.y, H.x - d.x); d.x += Math.cos(a) * d.pull * dt; d.y += Math.sin(a) * d.pull * dt; }
      if (dist(d, H) < 7) {
        d.dead = true;
        if (d.k === 'xp') { H.xp += d.v * (meal === 'tee' ? 1.3 : 1); fx.sound('coin', .12); }
        if (d.k === 'gold') { H.gold += d.v; fx.sound('gold', .2); }
        if (d.k === 'heal') { H.hp = Math.min(H.max, H.hp + 30); fx.sound('water'); }
        if (d.k === 'chest') { const k = seedDrop(), n = 2; H.seeds[k] = (H.seeds[k] || 0) + n; H.gold += 8 + H.region * 6; S.stones++; fx.sound('chest'); fx.loot(k, n); }
      }
    }
    updateWild(dt); updatePets(dt);
    for (const e of H.fxs) { e.t += dt; if (e.follow) { e.x = H.x; e.y = H.y; } }
    for (const t of H.texts) t.t += dt;
    H.foes = H.foes.filter(f => !f.dead); H.shots = H.shots.filter(s => !s.dead); H.drops = H.drops.filter(d => !d.dead);
    if (H.drops.length > 260) H.drops.splice(0, H.drops.length - 260);
    H.fxs = H.fxs.filter(e => e.t < e.dur); H.texts = H.texts.filter(t => t.t < .6);

    if (H.won) { H.wait = (H.wait || 0) + dt; for (const d of H.drops) d.pull ||= 60; for (const f of H.foes) if (!f.wild) die(f); if (H.wait > 2) { seedBonus(); H.over = true; } }
    else if (H.hp <= 0) H.over = true;
    else if (H.xp >= H.need) levelUp();
  };
  function hurtHero(n) { H.hp -= Math.max(1, n - 2 * P('panzer')); H.inv = .5; H.shake = .5; fx.sound('hurt', .5); fx.flash(); }
  function seedBonus() { for (let i = 0; i < 3 + H.region; i++) { const k = seedDrop(); H.seeds[k] = (H.seeds[k] || 0) + 1; } H.gold += 40 * (H.region + 1) * (1 + H.rank); }
  // ---------- Wilde Monster ----------
  function updateWild(dt) {
    if (H.wild && !H.foes.includes(H.wild) && !H.throwing) H.wild = null;
    if (!H.wild && !H.boss && (H.nextWild -= dt) <= 0) {
      H.nextWild = 28;
      const { id, shiny } = M.wildFor(H.region), a = rnd(0, TAU), sp = M.SPECIES[id], hp = 130 * H.hard * (sp.rare ? 1.6 : 1);
      H.wild = { wild: true, id, shiny, rare: sp.rare, kind: sp.sprites[0], x: H.x + Math.cos(a) * 110, y: H.y + Math.sin(a) * 110, hp, max: hp, speed: 26, dmg: 6 * H.hard ** .5, r: 9, size: 1.5, flash: 0, slow: 0, t: 0 };
      H.foes.push(H.wild); fx.wild(H.wild);
    }
    const t = H.throwing; if (!t) return;
    t.t += dt;
    if (t.t > 1.5) {
      H.throwing = null;
      if (t.ok) { H.caught.push({ id: t.f.id, shiny: t.f.shiny }); H.wild = null; H.fxs.push({ img: 'fx_smoke', x: t.f.x, y: t.f.y, w: 32, h: 32, n: 6, t: 0, dur: .4, s: 1.4 }); fx.sound('win'); fx.caught(t.f); }
      else { H.foes.push(t.f); t.f.dead = false; fx.sound('hurt'); fx.escaped(t.f); }
    }
  }
  H.catch = () => {
    const f = H.wild;
    if (!f || H.throwing || H.over || S.stones < 1 || dist(H, f) > 110) return false;
    S.stones--; H.throwing = { f, t: 0, x: H.x, y: H.y, ok: Math.random() < M.catchChance(f, f.rare) };
    H.foes = H.foes.filter(o => o !== f); fx.sound('plant'); return true;
  };
  // ---------- Deine Begleiter ----------
  function petHit(p, f, n) { const sp = M.SPECIES[p.id]; hurtFoe(f, n * damage() * (f.wild ? .35 : 1) * M.effect(sp.type, f.wild ? M.SPECIES[f.id].type : FOE_TYPE[H.region])); }
  function updatePets(dt) {
    H.pets.forEach((p, i) => {
      const sp = M.SPECIES[p.id], a = 2.2 + i * 1.7, hx = H.x + Math.cos(a) * 17, hy = H.y + Math.sin(a) * 14, pow = M.power(p.id, p);
      p.cool -= dt;
      let tx = hx, ty = hy, v = 70;
      if (p.dash > 0 && p.target && !p.target.dead) { p.dash -= dt; tx = p.target.x; ty = p.target.y; v = 190; if (Math.hypot(tx - p.x, ty - p.y) < p.target.r + 5) { for (const f of H.foes) if (!f.dead && dist(f, p.target) < 16) petHit(p, f, pow * 1.3); p.dash = 0; } }
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
      if (d > 220) { p.x = hx; p.y = hy; } else if (d > 2) { const s = Math.min(d, v * dt * (d > 50 ? 2 : 1)); p.x += dx / d * s; p.y += dy / d * s; p.left = dx < 0; p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0); }
      if (p.cool > 0) return;
      const t = nearest(p, 1, sp.style === 'pulse' ? 34 : 110).filter(f => !(f.wild && f.hp <= f.max * .12))[0];
      if (!t) return;
      p.cool = sp.style === 'pulse' ? 1.7 : 1.25;
      const power = sp.legend?.power;
      if (power === 'doppel') p.cool /= 2;
      if (power === 'sog') H.hp = Math.min(H.max, H.hp + 2);
      if (power === 'brand' || power === 'bann') { H.fxs.push({ ring: power === 'bann' ? '#bfe8ff' : '#ffb040', x: t.x, y: t.y, t: 0, dur: .45, s: 34 }); for (const f of H.foes) if (!f.dead && dist(t, f) < 34 + f.r) petHit(p, f, pow * .8); }
      if (sp.style === 'shot') { const b = Math.atan2(t.y - p.y, t.x - p.x); shot({ img: 'p_EnergyBall', fw: 16, tint: M.TYPES[sp.type].color, x: p.x, y: p.y, vx: Math.cos(b) * 150, vy: Math.sin(b) * 150, dmg: pow * damage() * M.effect(sp.type, FOE_TYPE[H.region]), pierce: p.master ? 4 : 1, life: 1, r: 6 }); }
      else if (sp.style === 'dash') { p.target = t; p.dash = .5; }
      else { H.fxs.push({ ring: M.TYPES[sp.type].color, x: p.x, y: p.y, t: 0, dur: .35, s: 36 }); for (const f of H.foes) if (!f.dead && dist(p, f) < 36 + f.r) petHit(p, f, pow); }
    });
  }
  H.spawnFoe = spawnFoe;
  return H;
}
