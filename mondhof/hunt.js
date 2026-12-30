// Die Jagd: zehn kurze Wellen in einer Arena, bis zu sechs Waffen, dazwischen Stufenaufstiege und ein Laden
import { REGIONS, WEAPONS, ELIXIRS } from './rules.js';
import * as M from './pets.js';
import { bonus } from './world.js';

// Welche Art die gewöhnlichen Gegner je Gebiet haben (für Vor- und Nachteile)
const FOE_TYPE = ['natur', 'stein', 'eis', 'feuer', 'schatten', 'blitz', 'schatten'];

export const WAVES = 10, AW = 300, AH = 420, SLOTS = 6;
const DUR = [20, 21, 23, 25, 26, 28, 30, 32, 34];
// Die Gegner wachsen etwas langsamer als die Wellenzahl
const hardness = w => 1 + (w - 1) * .95;
export const TIER_NAME = ['', 'I', 'II', 'III', 'IV'];
const TMUL = [0, 1, 1.6, 2.4, 3.6], TCD = [0, 1, .92, .85, .75], TL = [0, 1, 2, 3, 5];
export const STATS = { hp: 'Leben', dmg: '% Schaden', aspd: '% Angriffstempo', crit: '% Volltreffer', range: '% Reichweite', move: '% Lauftempo', armor: 'Rüstung', regen: 'Erholung', leech: '% Lebensraub', harvest: '% Ernte', luck: 'Glück', magnet: '% Sammelradius' };
export const UPGRADES = [['hp', 12], ['dmg', 8], ['aspd', 8], ['crit', 4], ['range', 12], ['move', 6], ['armor', 2], ['regen', 2], ['leech', 3], ['harvest', 12], ['luck', 8], ['magnet', 30]];
// Gegenstände: fast jeder hat auch einen Haken
const it = (name, icon, tier, fx) => ({ name, icon, tier, fx });
export const ITEMS = [
  it('Kräuterbeutel', '🌿', 1, { regen: 3, dmg: -3 }), it('Schleifstein', '🪨', 1, { dmg: 10, move: -3 }), it('Federstiefel', '🪶', 1, { move: 10, armor: -1 }),
  it('Holzschild', '🛡️', 1, { armor: 3, move: -4 }), it('Apfelkorb', '🍎', 1, { hp: 18, aspd: -3 }), it('Glücksklee', '🍀', 1, { luck: 15, dmg: -2 }),
  it('Sichel', '🌾', 1, { harvest: 20, crit: -2 }), it('Magnetstein', '🧲', 1, { magnet: 60, range: -4 }),
  it('Sanduhr', '⏳', 2, { aspd: 15, dmg: -6 }), it('Adlerauge', '🦅', 2, { crit: 9, range: 15, hp: -8 }), it('Blutfangzahn', '🦷', 2, { leech: 6, regen: -2 }),
  it('Riesengurt', '🎗️', 2, { hp: 40, move: -6 }), it('Zauberlinse', '🔭', 2, { range: 30, aspd: -4 }), it('Kriegstrommel', '🥁', 2, { dmg: 18, armor: -2 }),
  it('Mondkrone', '👑', 3, { dmg: 25, aspd: 10, hp: -20 }), it('Drachenschuppe', '🐉', 3, { armor: 8, hp: 30, aspd: -8 }), it('Sturmherz', '⚡', 3, { aspd: 28, move: 10, armor: -3 }),
  it('Vampirmantel', '🦇', 3, { leech: 12, dmg: 10, hp: -25 }),
];
export const fxText = fx => Object.entries(fx).map(([k, v]) => ({ good: v > 0, text: `${v > 0 ? '+' : '−'}${Math.abs(v)} ${STATS[k]}` }));
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), one = a => a[Math.random() * a.length | 0];

export function startHunt(S, region, fx) {
  const R = REGIONS[region], rank = S.cleared[region], meal = S.meal;
  const B = bonus(S), hp = 100 + B.hp + 6 * S.elixir.leben + (meal === 'brot' ? 40 : 0);
  S.meal = null;
  const H = {
    region, rank, meal, hard: R.hard * (1 + rank * .7), time: 0, kills: 0, gold: 0, seeds: {}, hp, max: hp, level: 1, xp: 0, need: 4, pending: 0, coins: 0,
    x: AW / 2, y: AH / 2, face: 0, moving: false, inv: 0, weapons: [{ k: S.weapon, t: 1, cd: .3 }], items: [], meta: S.weapons, foes: [], marks: [], shots: [], drops: [], fxs: [], texts: [], orbs: [],
    st: { hp: 0, dmg: 0, aspd: 0, crit: 3, range: 0, move: 0, armor: 0, regen: 0, leech: 0, harvest: 0, luck: 0, magnet: 0 },
    wave: 0, left: 0, dur: 0, spawn: 0, nextWild: 0, wild: null, throwing: null, caught: [], shop: null,
    pets: (S.team || []).map((id, i) => ({ id, ...S.pets[id], x: AW / 2 - 14 + i * 14, y: AH / 2 + 14, cool: 1 + i * .3, dash: 0 })), boss: null, won: false, over: false, shake: 0, offer: null, orbit: 0, dmgBase: (1 + .05 * S.elixir.kraft + B.dmg) * (meal === 'suppe' ? 1.3 : 1),
  };
  const st = H.st;
  const damage = () => H.dmgBase * Math.max(.2, 1 + st.dmg / 100);
  const extra = () => meal === 'mahl' ? 1 : 0;
  const reachMul = () => Math.max(.4, 1 + st.range / 100);

  function hurtFoe(f, n, kx = 0, ky = 0) {
    const crit = Math.random() * 100 < st.crit;
    n = Math.round(n * rnd(.85, 1.15) * (crit ? 1.8 : 1));
    f.hp -= n; f.flash = .1; if (!f.boss) { f.x += kx; f.y += ky; }
    if (H.texts.length < 40) H.texts.push({ x: f.x + rnd(-4, 4), y: f.y - 10, t: 0, s: crit ? n + '!' : String(n), c: crit || n > 30 ? '#ffd23a' : '#fff' });
    if (st.leech > 0 && Math.random() * 100 < st.leech) H.hp = Math.min(H.max, H.hp + 1);
    if (f.hp <= 0 && !f.dead) die(f);
  }
  function die(f) {
    if (f.wild) { f.dead = false; f.hp = 1; return; } // wilde Monster kann man nur fangen
    f.dead = true; H.kills++; fx.sound('kill', .25);
    H.fxs.push({ img: 'fx_smoke', x: f.x, y: f.y, w: 32, h: 32, n: 6, t: 0, dur: .35, s: f.boss ? 3 : f.elite ? 1.5 : .8 });
    if (f.boss) { H.won = true; H.shake = 1; fx.sound('boom'); for (let i = 0; i < 40; i++) H.drops.push({ k: 'gold', x: f.x + rnd(-40, 40), y: f.y + rnd(-40, 40), v: 2 + H.region * 2 }); return; }
    H.drops.push({ k: 'xp', x: f.x, y: f.y, v: (f.elite ? 12 : f.tank ? 3 : 1) + (Math.random() * 100 < st.harvest ? 1 : 0) });
    if (Math.random() < .07) H.drops.push({ k: 'gold', x: f.x + 6, y: f.y, v: 1 + H.region });
    if (Math.random() < .008 * (1 + st.luck / 50)) H.drops.push({ k: 'heal', x: f.x - 6, y: f.y });
    if (f.elite) H.drops.push({ k: 'chest', x: f.x, y: f.y });
  }
  function seedDrop() {
    const pool = ['sonne', 'sonne', 'mohn']; if (H.region >= 1) pool.push('mond', 'mond'); if (H.region >= 2) pool.push('kristall', 'kristall');
    return one(pool);
  }

  function spawnFoe(kind, elite, boss, x, y) {
    const min = ((hardness(H.wave) - 1) * 24 + H.time % 60 * .3) / 60, i = R.foes.indexOf(kind);
    const tank = i === 3, fast = i === 1, base = (9 + i * 3 + min * 8) * H.hard * (tank ? 2.6 : 1) * (elite ? 9 : 1);
    const f = { kind, x, y, hp: base, speed: (fast ? 36 : tank ? 17 : 24) + min * 2, dmg: (5 + i + min * 1.5) * (1 + (H.hard - 1) * .25) * (elite ? 1.6 : 1), elite, tank, r: elite ? 11 : tank ? 8 : 6, size: elite ? 2 : tank ? 1.3 : 1, flash: 0, slow: 0, t: rnd(0, 9) };
    if (boss) Object.assign(f, { boss: true, hp: 1600 * H.hard, speed: 20, dmg: 22 * (1 + (H.hard - 1) * .25), r: 18, size: 1.4, atk: 3 });
    f.max = f.hp; H.foes.push(f); return f;
  }
  // Erst eine Warnung am Boden, dann erscheint der Gegner
  function mark(kind, elite) {
    let x, y, n = 0;
    do { x = rnd(14, AW - 14); y = rnd(14, AH - 14); } while (Math.hypot(x - H.x, y - H.y) < 80 && ++n < 20);
    H.marks.push({ kind, elite, x, y, t: .8 });
  }

  const nearest = (from, n, range = 150) => H.foes.filter(f => !f.dead && dist(from, f) < range).sort((a, b) => dist(from, a) - dist(from, b)).slice(0, n);
  const shot = (o) => H.shots.push({ t: 0, hit: new Set(), ...o });
  // Jede Waffe: Abklingzeit und was beim Auslösen passiert. l = Stärke aus der Waffenstufe, e = Stufe IV
  const ARMS = {
    kunai: { cd: l => .75 - l * .05, fire(l, k, e, o) { const n = 1 + Math.floor(l / 2) + extra() + (e ? 2 : 0), t = nearest(o, 1, 150 * reachMul())[0]; if (!t) return false; const a = Math.atan2(t.y - o.y, t.x - o.x); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .17; shot({ img: 'p_Kunai', x: o.x, y: o.y, vx: Math.cos(b) * 190, vy: Math.sin(b) * 190, rot: b, dmg: (10 + l * 2) * k, pierce: l >= 4 ? 3 : 1, life: .85 * reachMul(), r: 5 }); } fx.sound('slash', .12); } },
    klinge: { cd: l => 1.4 - l * .07, fire(l, k, e) { const range = (30 + l * 4 + (e ? 12 : 0) + extra() * 8) * reachMul(); if (!nearest(H, 1, range + 10).length) return false; H.fxs.push({ img: 'fx_slash', x: H.x, y: H.y, w: 32, h: 32, n: 4, t: 0, dur: .22, s: range / 14, follow: true }); for (const f of H.foes) if (!f.dead && dist(H, f) < range + f.r) { const a = Math.atan2(f.y - H.y, f.x - H.x); hurtFoe(f, (15 + l * 5) * k, Math.cos(a) * 7, Math.sin(a) * 7); } fx.sound('slash', .3); } },
    feuer: { cd: l => 1.9 - l * .1, fire(l, k, e, o) { const ts = nearest(o, 1 + extra() + (e ? 1 : 0), 140 * reachMul()); if (!ts.length) return false; for (const t of ts) { const a = Math.atan2(t.y - o.y, t.x - o.x); shot({ img: 'p_Fireball', fw: 16, x: o.x, y: o.y, vx: Math.cos(a) * 105, vy: Math.sin(a) * 105, dmg: (16 + l * 5) * k, pierce: 1, life: 1.5 * reachMul(), r: 7, blast: 22 + l * 3 }); } fx.sound('fire', .25); } },
    eis: { cd: l => 1.5 - l * .07, fire(l, k, e, o) { if (!nearest(o, 1, 110 * reachMul()).length) return false; const n = 3 + l + extra() * 2 + (e ? 3 : 0), o0 = rnd(0, TAU); for (let i = 0; i < n; i++) { const a = o0 + i / n * TAU; shot({ img: 'p_IceSpike', fw: 18, x: o.x, y: o.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, rot: a, dmg: (7 + l * 2) * k, pierce: 3, life: .75 * reachMul(), r: 6, slow: 1.6 }); } fx.sound('ice', .18); } },
    blitz: { cd: l => 1.8 - l * .12, fire(l, k, e, o) { const ts = H.foes.filter(f => !f.dead && dist(o, f) < 130 * reachMul()).sort(() => Math.random() - .5).slice(0, 1 + Math.floor(l / 2) + extra() + (e ? 2 : 0)); if (!ts.length) return false; for (const t of ts) { H.fxs.push({ img: 'fx_thunder', x: t.x, y: t.y - 8, w: 20, h: 28, n: 8, t: 0, dur: .3, s: e ? 2 : 1.3 }); for (const f of H.foes) if (!f.dead && dist(t, f) < (e ? 28 : 16)) hurtFoe(f, (21 + l * 7) * k); } fx.sound('boom', .12); } },
    geist: { cd: () => 9, fire() { } }, // kreist, siehe unten
  };
  const smith = k => 1 + .12 * ((H.meta[k] || 1) - 1);
  // Wo die Waffe um den Helden schwebt
  H.slotPos = i => { const a = -Math.PI / 2 + i / Math.max(1, H.weapons.length) * TAU; return { x: H.x + Math.cos(a) * 15, y: H.y + Math.sin(a) * 12 }; };

  // ---------- Stufen ----------
  function levelUp() { H.level++; H.xp -= H.need; H.need = Math.round(3 + H.level * 2.5 + H.level ** 1.5); H.pending++; fx.sound('level'); }
  function offerLevel() {
    const pool = [...UPGRADES], offer = [];
    while (offer.length < 4) { const [k, v] = pool.splice(Math.random() * pool.length | 0, 1)[0]; const big = Math.random() < .12 + st.luck / 300; offer.push({ k, v: big ? v * 2 : v, big }); }
    H.offer = offer;
  }
  function apply(k, v) {
    st[k] += v;
    if (k === 'hp') { H.max = Math.max(20, H.max + v); H.hp = clamp(H.hp + Math.max(0, v), 1, H.max); }
  }
  H.choose = c => { apply(c.k, c.v); H.offer = null; H.pending--; if (H.pending > 0) offerLevel(); else openShop(); };

  // ---------- Laden ----------
  const price = base => Math.round(base * (1 + H.wave * .07));
  const wPrice = t => price([0, 16, 34, 70, 140][t]);
  function rollTier() {
    const r = Math.random() - st.luck / 400;
    return H.wave >= 6 && r < .05 ? 4 : H.wave >= 4 && r < .04 + H.wave * .02 ? 3 : H.wave >= 2 && r < .1 + H.wave * .06 ? 2 : 1;
  }
  function roll() {
    const t = rollTier();
    if (Math.random() < .42) { // Waffe: oft eine, die du schon hast, damit du verschmelzen kannst
      const k = Math.random() < .25 && H.weapons.length ? one(H.weapons).k : one(Object.keys(WEAPONS));
      return { type: 'w', k, t, price: wPrice(t) };
    }
    const tier = Math.min(3, t), item = one(ITEMS.filter(i => i.tier === tier));
    return { type: 'i', item, t: tier, price: price([0, 14, 30, 56][tier]) };
  }
  function openShop() {
    const keep = (H.shop?.offers || H.held || []).filter(o => o.locked && !o.sold);
    H.shop = { offers: [...keep, ...Array.from({ length: 4 - keep.length }, roll)], rerolls: 0 };
  }
  const twin = (k, t, not) => H.weapons.findIndex((w, i) => i !== not && w.k === k && w.t === t);
  H.canBuy = o => !o.sold && H.coins >= o.price && (o.type === 'i' || H.weapons.length < SLOTS || (o.t < 4 && twin(o.k, o.t) >= 0));
  H.buy = i => {
    const o = H.shop?.offers[i]; if (!o || !H.canBuy(o)) return false;
    H.coins -= o.price; o.sold = true; o.locked = false;
    if (o.type === 'i') { H.items.push(o.item); for (const [k, v] of Object.entries(o.item.fx)) apply(k, v); }
    else if (H.weapons.length < SLOTS) H.weapons.push({ k: o.k, t: o.t, cd: .3 });
    else H.weapons[twin(o.k, o.t)].t++;
    return true;
  };
  H.rerollCost = () => 2 + H.wave + (H.shop?.rerolls || 0) * 2;
  H.reroll = () => {
    const c = H.rerollCost(); if (!H.shop || H.coins < c) return false;
    H.coins -= c; H.shop.rerolls++; H.shop.offers = H.shop.offers.map(o => o.locked && !o.sold ? o : roll()); return true;
  };
  H.canCombine = i => H.weapons[i].t < 4 && twin(H.weapons[i].k, H.weapons[i].t, i) >= 0;
  H.combine = i => {
    const w = H.weapons[i]; if (!w || !H.canCombine(i)) return false;
    const j = twin(w.k, w.t, i); w.t++; H.weapons.splice(j, 1); return true;
  };
  H.sellValue = i => Math.round(wPrice(H.weapons[i].t) * .5);
  H.sell = i => { if (H.weapons.length < 2 || !H.weapons[i]) return false; H.coins += H.sellValue(i); H.weapons.splice(i, 1); return true; };

  // ---------- Wellen ----------
  function startWave() {
    H.wave++; H.held = H.shop?.offers; H.shop = null; H.hp = H.max; H.inv = 1;
    H.dur = H.left = DUR[H.wave - 1] || 0; H.spawn = .2; H.marks = []; H.shots = []; H.foes = []; H.drops = []; H.fxs = []; H.texts = []; H.wild = null;
    H.nextWild = H.wave === 3 || H.wave === 7 ? 6 : Infinity;
    for (const w of H.weapons) w.cd = .4;
    if (H.wave === 4 || H.wave === 7) mark(R.foes[2], true);
    if (H.wave === WAVES) { H.boss = spawnFoe(R.foes[0], false, true, AW / 2, H.y > AH / 2 ? 60 : AH - 60); H.shake = 1; fx.sound('boss'); fx.boss(R.bossName); }
    else fx.wave(H.wave);
  }
  H.nextWave = () => { if (H.shop) startWave(); };
  function collect(d) {
    d.dead = true;
    if (d.k === 'xp') { const v = d.v * (meal === 'tee' ? 1.3 : 1); H.xp += v; H.coins += d.v; fx.sound('coin', .12); while (H.xp >= H.need) levelUp(); }
    if (d.k === 'gold') { H.gold += d.v; fx.sound('gold', .2); }
    if (d.k === 'heal') { H.hp = Math.min(H.max, H.hp + 30); fx.sound('water'); }
    if (d.k === 'chest') { const k = seedDrop(), n = 2; H.seeds[k] = (H.seeds[k] || 0) + n; H.gold += 8 + H.region * 6; H.coins += 10; S.stones++; fx.sound('chest'); fx.loot(k, n); }
  }
  function endWave() {
    for (const d of H.drops) collect(d);
    H.drops = []; H.foes = []; H.marks = []; H.shots = []; H.orbs = []; H.wild = null;
    H.gold += Math.round((8 + H.wave * 2) * (H.region + 1) * (1 + H.rank * .5));
    H.coins += Math.round(6 + H.wave * 2 + st.harvest / 10);
    fx.sound('win', .4);
    if (H.pending > 0) offerLevel(); else openShop();
  }

  H.update = (dt, dx, dy) => {
    if (H.over || H.offer || H.shop) return;
    H.time += dt; H.inv -= dt; H.shake = Math.max(0, H.shake - dt * 2.5);
    if (st.regen > 0) H.hp = Math.min(H.max, H.hp + st.regen * .18 * dt);
    const len = Math.hypot(dx, dy); H.moving = len > .1;
    if (H.moving) { const v = 58 * Math.max(.4, 1 + B.speed + st.move / 100) * Math.min(1, len) / len; H.x = clamp(H.x + dx * v * dt, 8, AW - 8); H.y = clamp(H.y + dy * v * dt, 10, AH - 10); H.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0); }

    // Nachschub: jede Welle dichter
    if ((H.spawn -= dt) <= 0) {
      H.spawn = Math.max(.55, 1.2 - hardness(H.wave) * .08) * (H.boss ? 2.6 : 1);
      const n = 1 + Math.floor(hardness(H.wave) / 2), unlocked = Math.min(4, 1 + Math.floor(hardness(H.wave) / 2));
      for (let i = 0; i < n && H.foes.length + H.marks.length < 90; i++) mark(R.foes[Math.random() * unlocked | 0]);
    }
    for (const m of H.marks) if ((m.t -= dt) <= 0) spawnFoe(m.kind, m.elite, false, m.x, m.y);
    H.marks = H.marks.filter(m => m.t > 0);

    for (const f of H.foes) {
      if (f.dead) continue;
      f.t += dt; f.flash -= dt; f.slow -= dt;
      const a = Math.atan2(H.y - f.y, H.x - f.x), d = dist(H, f), v = f.speed * (f.slow > 0 ? .45 : 1) * dt;
      if (d > f.r) { f.x += Math.cos(a) * v; f.y += Math.sin(a) * v; }
      if (f.boss && (f.atk -= dt) <= 0) { // Boss: Ring aus Geschossen, abwechselnd mit Ansturm
        f.atk = 2.6; f.turn = !f.turn;
        if (f.turn) for (let i = 0, n = 10 + H.region * 2; i < n; i++) { const b = i / n * TAU + f.t; shot({ enemy: true, img: 'p_EnergyBall', fw: 16, x: f.x, y: f.y, vx: Math.cos(b) * 62, vy: Math.sin(b) * 62, dmg: f.dmg * .7, life: 3.5, r: 5 }); }
        else f.dash = .55;
      }
      if (f.dash > 0) { f.dash -= dt; f.x += Math.cos(a) * 95 * dt; f.y += Math.sin(a) * 95 * dt; }
      f.x = clamp(f.x, 6, AW - 6); f.y = clamp(f.y, 6, AH - 6);
      if (d < f.r + 5 && H.inv <= 0) hurtHero(f.dmg);
    }
    // Gegner schieben sich etwas auseinander
    for (let i = 0; i < H.foes.length; i++) for (let j = i + 1; j < Math.min(H.foes.length, i + 14); j++) {
      const p = H.foes[i], q = H.foes[j], x = q.x - p.x, y = q.y - p.y, m = p.r + q.r - 2, d2 = x * x + y * y;
      if (d2 < m * m && d2 > .01) { const d = Math.sqrt(d2), s = (m - d) / d * .25; if (!p.boss) { p.x -= x * s; p.y -= y * s; } if (!q.boss) { q.x += x * s; q.y += y * s; } }
    }

    H.weapons.forEach((w, i) => {
      if ((w.cd -= dt) > 0 || w.k === 'geist') return;
      const l = TL[w.t], ok = ARMS[w.k].fire(l, damage() * smith(w.k) * TMUL[w.t] * .8, w.t === 4, H.slotPos(i));
      w.cd = ok === false ? .1 : ARMS[w.k].cd(l) * TCD[w.t] / Math.max(.3, 1 + st.aspd / 100);
    });
    const ghosts = H.weapons.filter(w => w.k === 'geist');
    H.orbit += dt * (2.6 + st.aspd / 60);
    const balls = ghosts.flatMap(w => Array.from({ length: (w.t >= 3 ? 2 : 1) + extra() }, () => w)).slice(0, 10);
    H.orbs = balls.map((w, i) => { const a = H.orbit + i / balls.length * TAU, rad = 30 * reachMul(); return { x: H.x + Math.cos(a) * rad, y: H.y + Math.sin(a) * rad, big: w.t === 4, dmg: (12 + TL[w.t] * 3) * damage() * smith('geist') * TMUL[w.t] * .8 }; });
    for (const o of H.orbs) for (const f of H.foes) if (!f.dead && !(f.orb > H.time) && dist(o, f) < f.r + 6) { f.orb = H.time + .45; hurtFoe(f, o.dmg); }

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

    const reach = 30 * (1 + st.magnet / 100) + (meal === 'tee' ? 30 : 0);
    for (const d of H.drops) {
      const q = dist(d, H);
      if (q < reach || d.pull) { d.pull = (d.pull || 40) + 420 * dt; const a = Math.atan2(H.y - d.y, H.x - d.x); d.x += Math.cos(a) * d.pull * dt; d.y += Math.sin(a) * d.pull * dt; }
      if (dist(d, H) < 7) collect(d);
    }
    updateWild(dt); updatePets(dt);
    for (const e of H.fxs) { e.t += dt; if (e.follow) { e.x = H.x; e.y = H.y; } }
    for (const t of H.texts) t.t += dt;
    H.foes = H.foes.filter(f => !f.dead); H.shots = H.shots.filter(s => !s.dead); H.drops = H.drops.filter(d => !d.dead);
    if (H.fxs.length > 80) H.fxs.splice(0, H.fxs.length - 80);
    H.fxs = H.fxs.filter(e => e.t < e.dur); H.texts = H.texts.filter(t => t.t < .6);

    if (H.won) { H.wait = (H.wait || 0) + dt; H.marks = []; for (const d of H.drops) d.pull ||= 60; for (const f of H.foes) if (!f.wild) die(f); if (H.wait > 2) { seedBonus(); H.over = true; } }
    else if (H.hp <= 0) H.over = true;
    else if (H.dur && (H.left -= dt) <= 0 && !H.throwing) endWave();
  };
  function hurtHero(n) { n = st.armor >= 0 ? n * 15 / (15 + st.armor) : n * (1 - st.armor / 15); H.hp -= Math.max(1, n); H.inv = .5; H.shake = .5; fx.sound('hurt', .5); fx.flash(); }
  function seedBonus() { for (let i = 0; i < 3 + H.region; i++) { const k = seedDrop(); H.seeds[k] = (H.seeds[k] || 0) + 1; } H.gold += 40 * (H.region + 1) * (1 + H.rank); }
  // ---------- Wilde Monster ----------
  function updateWild(dt) {
    if (H.wild && !H.foes.includes(H.wild) && !H.throwing) H.wild = null;
    if (!H.wild && !H.boss && (H.nextWild -= dt) <= 0) {
      H.nextWild = Infinity;
      const { id, shiny } = M.wildFor(H.region), a = rnd(0, TAU), sp = M.SPECIES[id], hp = 130 * H.hard * (sp.rare ? 1.6 : 1);
      H.wild = { wild: true, id, shiny, rare: sp.rare, kind: sp.sprites[0], x: clamp(H.x + Math.cos(a) * 110, 20, AW - 20), y: clamp(H.y + Math.sin(a) * 110, 30, AH - 20), hp, max: hp, speed: 26, dmg: 6 * H.hard ** .5, r: 9, size: 1.5, flash: 0, slow: 0, t: 0 };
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
  startWave();
  return H;
}
