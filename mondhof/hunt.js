// Die Jagd: zehn kurze Wellen in einer Arena, bis zu sechs Waffen, dazwischen Stufenaufstiege und ein Laden
import { REGIONS, WEAPONS } from './rules.js';
import * as Town from './town.js';
import { STATS, UPGRADES, ITEMS, TURRETS, SHOOTERS } from './arsenal.js';
import * as M from './pets.js';
import { bonus } from './world.js';

// Welche Art die gewöhnlichen Gegner je Gebiet haben (für Vor- und Nachteile)
const FOE_TYPE = ['natur', 'stein', 'eis', 'feuer', 'schatten', 'blitz', 'schatten'];

export const WAVES = 10, AW = 300, AH = 420, SLOTS = 6, TSLOTS = 6;
const DUR = [20, 22, 25, 27, 30, 32, 35, 38, 40];
export const TIER_NAME = ['', 'I', 'II', 'III', 'IV'];
const TMUL = [0, 1, 1.55, 2.2, 3.2], TCD = [0, 1, .92, .85, .75], TL = [0, 1, 2, 3, 5];
// So viel zäher wird es mit jeder Welle
const GROW = 1.23;
export const NEWS = { 2: 'Einschläge! Bleib in Bewegung!', 3: 'Stürmer greifen an!', 5: 'Spucker greifen an!', 7: 'Sprengköpfe greifen an!', 9: 'Alles auf einmal!' };
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), one = a => a[Math.random() * a.length | 0];

export function startHunt(S, region, fx) {
  const R = REGIONS[region], rank = S.cleared[region], meal = S.meal;
  const B = bonus(S), type = Town.huntType(S), train = S.train || {}, hp = Math.max(40, 100 + B.hp + 6 * S.elixir.leben + (meal === 'brot' ? 40 : 0) + (type.fx.hp || 0) + 10 * (train.hp || 0));
  // Mit jedem besiegten Boss wird die nächste Jagd härter
  const tier = S.cleared.reduce((a, n) => a + n, 0);
  S.meal = null;
  const H = {
    region, rank, meal, hard: R.hard * (1 + rank * .7), time: 0, kills: 0, gold: 0, seeds: {}, hp, max: hp, level: 1, xp: 0, need: 4, pending: 0, coins: 0,
    x: AW / 2, y: AH / 2, face: 0, moving: false, inv: 0, weapons: [{ k: S.weapon, t: 1, cd: .3 }], items: [], meta: S.weapons, foes: [], marks: [], shots: [], drops: [], fxs: [], texts: [], orbs: [],
    st: { ...Object.fromEntries(Object.keys(STATS).map(k => [k, 0])), crit: 3 }, turrets: [], revived: false, type, tier, shields: 0, strikes: [],
    wave: 0, left: 0, dur: 0, spawn: 0, nextWild: 0, wild: null, throwing: null, caught: [], shop: null,
    pets: (S.team || []).map((id, i) => ({ id, ...S.pets[id], x: AW / 2 - 14 + i * 14, y: AH / 2 + 14, cool: 1 + i * .3, dash: 0 })), boss: null, won: false, over: false, shake: 0, offer: null, orbit: 0, dmgBase: (1 + .05 * S.elixir.kraft + B.dmg) * (meal === 'suppe' ? 1.3 : 1),
  };
  const st = H.st;
  const damage = () => H.dmgBase * Math.max(.2, 1 + st.dmg / 100) * (H.hp < H.max / 2 ? 1 + st.rage / 100 : 1) * (H.moving ? 1 + st.runner / 100 : 1);
  const extra = () => meal === 'mahl' ? 1 : 0;
  const reachMul = () => Math.max(.4, 1 + st.range / 100);
  const smith = k => 1 + .12 * ((H.meta[k] || 1) - 1);
  // Wer dauerhaft stärker geworden ist, trifft auch auf zähere Gegner
  H.power = Math.max(1, H.dmgBase * smith(S.weapon));
  // Dein Charaktertyp und dein Training
  for (const [k, v] of Object.entries(type.fx)) if (k !== 'hp') st[k] += v;
  st.dmg += 3 * (train.dmg || 0); st.harvest += 6 * (train.harvest || 0); st.luck += 5 * (train.luck || 0); H.coins += 12 * (train.start || 0);
  if (type.turret) H.turrets.push({ k: type.turret, t: 1, cool: 0, x: 0, y: 0 });

  function hurtFoe(f, n, kx = 0, ky = 0) {
    const crit = Math.random() * 100 < st.crit;
    n = Math.round(n * rnd(.85, 1.15) * (crit ? 1.8 + st.critd / 100 : 1));
    if (f.boss) { n = Math.min(n, Math.floor(f.budget)); f.budget -= n; if (n <= 0) return; } // der Boss hält eine Weile durch
    f.hp -= n; f.flash = .1; if (!f.boss && !f.tree) { f.x += kx; f.y += ky; }
    if (st.execute > 0 && !f.boss && !f.tree && f.hp > 0 && f.hp < f.max * .2 && Math.random() * 100 < st.execute) f.hp = 0;
    if (st.chain > 0 && !H.chain && !f.tree && Math.random() * 100 < st.chain) { const g = H.foes.find(g => g !== f && !g.dead && !g.tree && dist(f, g) < 70); if (g) { H.chain = true; H.fxs.push({ img: 'fx_thunder', x: g.x, y: g.y - 8, w: 20, h: 28, n: 8, t: 0, dur: .25, s: 1 }); hurtFoe(g, n * .6); H.chain = false; } }
    if (H.texts.length < 40) H.texts.push({ x: f.x + rnd(-4, 4), y: f.y - 10, t: 0, s: crit ? n + '!' : String(n), c: crit ? '#ffd23a' : '#fff' });
    if (st.leech > 0 && Math.random() * 100 < st.leech) H.hp = Math.min(H.max, H.hp + 1);
    if (f.hp <= 0 && !f.dead) die(f);
  }
  function blast(x, y, r, dmg) {
    H.fxs.push({ img: 'fx_flam', x, y, w: 32, h: 32, n: 5, t: 0, dur: .3, s: r / 14 });
    for (const g of H.foes) if (!g.dead && Math.hypot(g.x - x, g.y - y) < r + g.r) hurtFoe(g, dmg);
  }
  function die(f) {
    if (f.wild) { f.dead = false; f.hp = 1; return; } // wilde Monster kann man nur fangen
    if (f.tree) { f.dead = true; H.drops.push({ k: 'fruit', x: f.x, y: f.y }); H.fxs.push({ img: 'fx_smoke', x: f.x, y: f.y, w: 32, h: 32, n: 6, t: 0, dur: .4, s: 1.6 }); S.stats.trees = (S.stats.trees || 0) + 1; fx.sound('chest', .4); return; }
    f.dead = true; H.kills++; fx.sound('kill', .25);
    H.fxs.push({ img: 'fx_smoke', x: f.x, y: f.y, w: 32, h: 32, n: 6, t: 0, dur: .35, s: f.boss ? 3 : f.elite ? 1.5 : .8 });
    if (f.boss) { H.won = true; H.shake = 1; fx.sound('boom'); for (let i = 0; i < 40; i++) H.drops.push({ k: 'gold', x: f.x + rnd(-40, 40), y: f.y + rnd(-40, 40), v: 2 + H.region * 2 }); return; }
    if (st.boom > 0 && !H.chain && Math.random() * 100 < st.boom) { H.chain = true; blast(f.x, f.y, 24, (10 + H.wave * 6) * damage()); H.chain = false; }
    H.drops.push({ k: 'xp', x: f.x, y: f.y, v: (f.elite ? 12 : f.tank ? 3 : f.ai ? 2 : 1) + (Math.random() * 100 < st.harvest ? 1 : 0) });
    if (Math.random() < .07) H.drops.push({ k: 'gold', x: f.x + 6, y: f.y, v: 1 + H.region });
    if (Math.random() < .006 * (1 + st.luck / 50)) H.drops.push({ k: 'heal', x: f.x - 6, y: f.y });
    if (f.elite) H.drops.push({ k: 'chest', x: f.x, y: f.y });
  }
  function seedDrop() {
    const pool = ['sonne', 'sonne', 'mohn']; if (H.region >= 1) pool.push('mond', 'mond'); if (H.region >= 2) pool.push('kristall', 'kristall');
    return one(pool);
  }

  // Gegner einer Welle: jede Welle deutlich zäher, ab Welle 3, 5 und 7 mit neuen Angriffen
  const tough = () => H.hard ** .5 * GROW ** (H.wave - 1) * H.power ** .85 * (1 + .14 * tier);
  const bite = () => (1 + (H.wave - 1) * .13) * (1 + (H.hard - 1) * .07) * (1 + .05 * tier);
  function spawnFoe(kind, elite, boss, x, y, ai) {
    const i = Math.max(0, R.foes.indexOf(kind)), tank = i === 3, fast = i === 1;
    const f = { kind, x, y, ai, hp: (11 + i * 4) * tough() * (tank ? 2.6 : 1) * (elite ? 14 : 1), speed: (fast ? 38 : tank ? 19 : 26) + H.wave * 2, dmg: (5 + i * 1.2) * bite() * (elite ? 1.6 : 1), elite, tank, r: elite ? 11 : tank ? 8 : 6, size: elite ? 2 : tank ? 1.3 : 1, flash: 0, slow: 0, t: rnd(0, 9), cool: rnd(1, 2.5), atk: 2 };
    if (boss) Object.assign(f, { boss: true, ai: null, hp: 1100 * H.hard ** .5 * GROW ** (WAVES - 1) * H.power ** .85 * (1 + .18 * tier) / 4, speed: 24, dmg: 12 * bite(), r: 18, size: 1.4, atk: 2.5, phase: 1, budget: 0 });
    f.max = f.hp; H.foes.push(f); return f;
  }
  // Erst eine Warnung am Boden, dann erscheint der Gegner
  function mark(kind, elite, ai) {
    let x, y, n = 0;
    do { x = rnd(14, AW - 14); y = rnd(14, AH - 14); } while (Math.hypot(x - H.x, y - H.y) < 80 && ++n < 20);
    H.marks.push({ kind, elite, ai, x, y, t: .8 });
  }

  const nearest = (from, n, range = 150) => H.foes.filter(f => !f.dead && dist(from, f) < range).sort((a, b) => dist(from, a) - dist(from, b)).slice(0, n);
  const shot = (o) => { if (H.shots.length < 250) H.shots.push({ t: 0, hit: new Set(), ...o }); };
  // Jede Waffe: Abklingzeit und was beim Auslösen passiert. l = Stärke aus der Waffenstufe, e = Stufe IV
  const ARMS = {
    kunai: { cd: l => .75 - l * .05, fire(l, k, e, o) { const n = 1 + Math.floor(l / 2) + extra() + (e ? 2 : 0), t = nearest(o, 1, 150 * reachMul())[0]; if (!t) return false; const a = Math.atan2(t.y - o.y, t.x - o.x); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .17; shot({ img: 'p_Kunai', x: o.x, y: o.y, vx: Math.cos(b) * 190, vy: Math.sin(b) * 190, rot: b, dmg: (10 + l * 2) * k, pierce: (l >= 4 ? 3 : 1) + st.pierce, life: .85 * reachMul(), r: 5 }); } fx.sound('slash', .12); } },
    klinge: { cd: l => 1.4 - l * .07, fire(l, k, e) { const range = (30 + l * 4 + (e ? 12 : 0) + extra() * 8) * reachMul(); if (!nearest(H, 1, range + 10).length) return false; H.fxs.push({ img: 'fx_slash', x: H.x, y: H.y, w: 32, h: 32, n: 4, t: 0, dur: .2, s: Math.min(2.6, range / 18), follow: true }); for (const f of H.foes) if (!f.dead && dist(H, f) < range + f.r) { const a = Math.atan2(f.y - H.y, f.x - H.x); hurtFoe(f, (15 + l * 5) * k, Math.cos(a) * 7, Math.sin(a) * 7); } fx.sound('slash', .3); } },
    feuer: { cd: l => 1.9 - l * .1, fire(l, k, e, o) { const ts = nearest(o, 1 + extra() + (e ? 1 : 0), 140 * reachMul()); if (!ts.length) return false; for (const t of ts) { const a = Math.atan2(t.y - o.y, t.x - o.x); shot({ img: 'p_Fireball', fw: 16, x: o.x, y: o.y, vx: Math.cos(a) * 105, vy: Math.sin(a) * 105, dmg: (16 + l * 5) * k, pierce: 1, life: 1.5 * reachMul(), r: 7, blast: 22 + l * 3 }); } fx.sound('fire', .25); } },
    eis: { cd: l => 1.5 - l * .07, fire(l, k, e, o) { if (!nearest(o, 1, 110 * reachMul()).length) return false; const n = 3 + l + extra() * 2 + (e ? 3 : 0), o0 = rnd(0, TAU); for (let i = 0; i < n; i++) { const a = o0 + i / n * TAU; shot({ img: 'p_IceSpike', fw: 18, x: o.x, y: o.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, rot: a, dmg: (7 + l * 2) * k, pierce: 3, life: .75 * reachMul(), r: 6, slow: 1.6 }); } fx.sound('ice', .18); } },
    blitz: { cd: l => 1.8 - l * .12, fire(l, k, e, o) { const ts = H.foes.filter(f => !f.dead && dist(o, f) < 130 * reachMul()).sort(() => Math.random() - .5).slice(0, 1 + Math.floor(l / 2) + extra() + (e ? 2 : 0)); if (!ts.length) return false; for (const t of ts) { H.fxs.push({ img: 'fx_thunder', x: t.x, y: t.y - 8, w: 20, h: 28, n: 8, t: 0, dur: .3, s: e ? 2 : 1.3 }); for (const f of H.foes) if (!f.dead && dist(t, f) < (e ? 28 : 16)) hurtFoe(f, (21 + l * 7) * k); } fx.sound('boom', .12); } },
    geist: { cd: () => 9, fire() { } }, // kreist, siehe unten
    bogen: { cd: l => 1.25 - l * .08, fire(l, k, e, o, w) { return volley(o, 'p_arrow', 1 + extra() + (e ? 2 : 0), 230, (22 + l * 7) * k, 3 + (e ? 3 : 0), 230, .1); } },
    stern: { cd: l => 1.1 - l * .07, fire(l, k, e, o) { return volley(o, 'p_shuriken', 1 + extra() + (e ? 1 : 0), 160, (11 + l * 3) * k, 1, 150, .5, { fw: 16, bounce: 2 + Math.floor(l / 2) }); } },
    dorn: { cd: l => 1.3 - l * .08, fire(l, k, e, o) { return volley(o, 'p_plant', 3 + Math.floor(l / 2) + extra() + (e ? 2 : 0), 150, (8 + l * 2) * k, 1, 100, .28, { fw: 24, slow: 1.2 }); } },
    kanone: { cd: l => 2.4 - l * .14, fire(l, k, e, o) { return volley(o, 'p_rock', 1 + extra() + (e ? 1 : 0), 95, (34 + l * 11) * k, 1, 150, .3, { fw: 16, blast: 30 + l * 3 + (e ? 16 : 0) }); } },
    stab: { cd: l => .95 - l * .05, fire(l, k, e, o) { return volley(o, 'p_EnergyBall', 1 + extra() + (e ? 2 : 0), 100, (13 + l * 4) * k, 1, 160, .9, { fw: 16, homing: true }); } },
    speer: { cd: l => 1.05 - l * .06, fire(l, k, e, o, w) { return melee(o, w, (58 + l * 6) * (e ? 1.3 : 1), .22, (17 + l * 6) * k, 6); } },
    katana: { cd: l => .55 - l * .035, fire(l, k, e, o, w) { return melee(o, w, 34 + l * 3, e ? 1.6 : .9, (9 + l * 3) * k, 2); } },
    keule: { cd: l => 1.15 - l * .07, fire(l, k, e, o, w) { return melee(o, w, 38 + l * 3, e ? 2 : 1, (15 + l * 6) * k, 18); } },
    gabel: { cd: l => .85 - l * .05, fire(l, k, e, o, w) { return melee(o, w, 40 + l * 3, .5, (10 + l * 4) * k, 3, { heal: .08 + l * .02 + (e ? .15 : 0) }); } },
    peitsche: { cd: l => 1.35 - l * .08, fire(l, k, e, o, w) { return melee(o, w, (68 + l * 6) * (e ? 1.25 : 1), .2, (13 + l * 5) * k, 4, { both: true }); } },
    axt: { cd: l => 1.9 - l * .1, fire(l, k, e, o, w) { return melee(o, w, 36 + l * 4 + (e ? 14 : 0), 7, (28 + l * 9) * k, 8); } },
    hammer: { cd: l => 2.3 - l * .14, fire(l, k, e, o, w) { const t = nearest(H, 1, 75 * reachMul())[0]; if (!t) return false; const r = (30 + l * 4 + (e ? 16 : 0)) * reachMul(); w.hit = { x: t.x, y: t.y, t: .2 }; H.fxs.push({ img: 'fx_smoke', x: t.x, y: t.y, w: 32, h: 32, n: 6, t: 0, dur: .3, s: r / 16 }); for (const f of H.foes) if (!f.dead && dist(t, f) < r + f.r) { f.slow = 1.8; hurtFoe(f, (30 + l * 10) * k); } H.shake = Math.max(H.shake, .25); fx.sound('boom', .1); } },
  };
  // Mehrere Geschosse in einem Fächer auf den nächsten Gegner
  function volley(o, image, n, v, dmg, pierce, range, spread, more = {}) {
    const t = nearest(o, 1, range * reachMul())[0]; if (!t) return false;
    const a = Math.atan2(t.y - o.y, t.x - o.x);
    for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * spread / Math.max(1, (n - 1) / 2); shot({ img: image, x: o.x, y: o.y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, rot: more.fw === 16 && !more.homing ? undefined : b, dmg, pierce: pierce + st.pierce, life: range / v * 1.2 * reachMul(), r: 6, speed: v, ...more }); }
    fx.sound('slash', .1);
  }
  // Schlag in Richtung des nächsten Gegners: alles im Bogen (width = halber Winkel) wird getroffen
  function melee(o, w, range, width, dmg, push, more = {}) {
    range *= reachMul() * (meal === 'mahl' ? 1.15 : 1);
    const t = nearest(H, 1, range + 6)[0]; if (!t) return false;
    const a = Math.atan2(t.y - H.y, t.x - H.x);
    for (const f of H.foes) {
      if (f.dead || dist(H, f) > range + f.r) continue;
      let d = Math.abs(Math.atan2(Math.sin(Math.atan2(f.y - H.y, f.x - H.x) - a), Math.cos(Math.atan2(f.y - H.y, f.x - H.x) - a)));
      if (more.both) d = Math.min(d, Math.PI - d);
      if (d > width && dist(H, f) > f.r + 6) continue;
      const b = Math.atan2(f.y - H.y, f.x - H.x);
      hurtFoe(f, dmg, Math.cos(b) * push, Math.sin(b) * push);
      if (more.heal && Math.random() < more.heal) H.hp = Math.min(H.max, H.hp + 1);
    }
    w.hit = { x: H.x + Math.cos(a) * range * .8, y: H.y + Math.sin(a) * range * .8, t: .2 };
    H.fxs.push({ img: 'fx_slash', x: H.x + Math.cos(a) * range * .6, y: H.y + Math.sin(a) * range * .6, w: 32, h: 32, n: 4, t: 0, dur: .15, s: Math.min(1.3, range / 45) });
    fx.sound('slash', .2);
  }
  H.weaponStats = w => ({ cd: ARMS[w.k].cd(TL[w.t]) * TCD[w.t] / Math.max(.3, 1 + st.aspd / 100), mul: Math.round(damage() * smith(w.k) * TMUL[w.t] * 100) });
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
  H.reshuffleCost = () => 3 + H.wave;
  H.reshuffle = () => { const c = H.reshuffleCost(); if (!H.offer || H.coins < c) return false; H.coins -= c; offerLevel(); return true; };

  // ---------- Laden ----------
  const price = base => Math.round(base * (1 + H.wave * .09) * Math.max(.5, 1 - st.discount / 100));
  const wPrice = t => price([0, 16, 34, 70, 140][t]);
  function rollTier() {
    const r = Math.random() - st.luck / 400;
    return H.wave >= 6 && r < .06 ? 4 : H.wave >= 4 && r < .04 + H.wave * .02 ? 3 : H.wave >= 2 && r < .1 + H.wave * .06 ? 2 : 1;
  }
  const have = item => H.items.filter(x => x === item).length;
  function roll() {
    const t = rollTier(), what = Math.random();
    if (what < .36) { // Waffe: manchmal eine, die du schon hast, damit du verschmelzen kannst
      const k = Math.random() < .25 && H.weapons.length ? one(H.weapons).k : one(Object.keys(WEAPONS));
      return { type: 'w', k, t, price: wPrice(t) };
    }
    if (what < .52) return { type: 't', k: one(Object.keys(TURRETS)), t: Math.min(3, t), price: price([0, 20, 40, 75][Math.min(3, t)]) };
    const tier = Math.min(3, t), item = one(ITEMS.filter(i => i.tier === tier && !(i.max && have(i) >= i.max)));
    return { type: 'i', item, t: tier, price: price([0, 14, 30, 56][tier]) };
  }
  function openShop() {
    const keep = (H.shop?.offers || H.held || []).filter(o => o.locked && !o.sold);
    H.shop = { offers: [...keep, ...Array.from({ length: 4 - keep.length }, roll)], rerolls: 0 };
  }
  const twin = (k, t, not) => H.weapons.findIndex((w, i) => i !== not && w.k === k && w.t === t);
  const tTwin = o => H.turrets.find(x => x.k === o.k && x.t === o.t && x.t < 4);
  H.fits = o => o.type === 'i' ? !(o.item.max && have(o.item) >= o.item.max) : o.type === 't' ? H.turrets.length < TSLOTS || !!tTwin(o) : H.weapons.length < SLOTS || (o.t < 4 && twin(o.k, o.t) >= 0);
  H.canBuy = o => !o.sold && H.coins >= o.price && H.fits(o);
  H.buy = i => {
    const o = H.shop?.offers[i]; if (!o || !H.canBuy(o)) return false;
    H.coins -= o.price; o.sold = true; o.locked = false;
    if (o.type === 'i') { H.items.push(o.item); for (const [k, v] of Object.entries(o.item.fx)) apply(k, v); }
    else if (o.type === 't') { if (H.turrets.length < TSLOTS) H.turrets.push({ k: o.k, t: o.t, cool: 0, x: 0, y: 0 }); else tTwin(o).t++; }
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
  H.turretValue = i => Math.round(price([0, 20, 40, 75, 140][H.turrets[i].t]) * .5);
  const tMatch = i => H.turrets.findIndex((t, j) => j !== i && t.k === H.turrets[i].k && t.t === H.turrets[i].t);
  H.canFuseTurret = i => !!H.turrets[i] && H.turrets[i].t < 4 && tMatch(i) >= 0;
  H.fuseTurret = i => { if (!H.canFuseTurret(i)) return false; const j = tMatch(i); H.turrets[i].t++; H.turrets.splice(j, 1); return true; };
  H.sellTurret = i => { if (!H.turrets[i]) return false; H.coins += H.turretValue(i); H.turrets.splice(i, 1); return true; };
  H.sellValue = i => Math.round(wPrice(H.weapons[i].t) * .5);
  H.sell = i => { if (H.weapons.length < 2 || !H.weapons[i]) return false; H.coins += H.sellValue(i); H.weapons.splice(i, 1); return true; };

  // ---------- Wellen ----------
  function startWave() {
    H.wave++; H.waveStart = H.time; H.held = H.shop?.offers; H.shop = null; H.hp = H.max; H.inv = 1;
    H.x = AW / 2; H.y = AH / 2;
    H.turrets.forEach((t, i) => { let n = 0; do { t.x = rnd(30, AW - 30); t.y = rnd(40, AH - 40); } while (++n < 30 && H.turrets.slice(0, i).some(o => dist(o, t) < 55)); t.cool = .5; });
    H.shields = st.shield; H.nextShield = 8; H.nextMeteor = 3;
    H.nextTrees = H.wave >= 2 && !H.boss ? Array.from({ length: (H.wave % 2 === 0 ? 1 : Math.random() < .35 ? 1 : 0) + st.trees }, () => rnd(2, 10)) : [];
    H.dur = H.left = DUR[H.wave - 1] || 0; H.spawn = .2; H.strikes = []; H.nextStrike = 3; H.marks = []; H.shots = []; H.foes = []; H.drops = []; H.fxs = []; H.texts = []; H.wild = null;
    H.nextWild = H.wave === 3 || H.wave === 7 ? 6 : Infinity;
    for (const w of H.weapons) w.cd = .4;
    if (H.wave === 3 || H.wave === 6 || H.wave === 9) for (let i = 0; i < H.wave / 3; i++) mark(R.foes[2], true, 'shoot');
    if (H.wave === WAVES) { H.boss = spawnFoe(R.foes[0], false, true, AW / 2, H.y > AH / 2 ? 60 : AH - 60); H.shake = 1; fx.sound('boss'); fx.boss(R.bossName); }
    else fx.wave(H.wave, NEWS[H.wave]);
  }
  H.nextWave = () => { if (H.shop) startWave(); };
  function collect(d) {
    d.dead = true;
    if (d.k === 'xp') { const v = d.v * (meal === 'tee' ? 1.3 : 1); H.xp += v; H.coins += d.v; fx.sound('coin', .12); while (H.xp >= H.need) levelUp(); }
    if (d.k === 'gold') { H.gold += d.v; fx.sound('gold', .2); }
    if (d.k === 'fruit') { H.hp = Math.min(H.max, H.hp + H.max * .3); for (const o of H.drops) if (o !== d) o.pull ||= 220; st.dmg += st.fruit; S.stats.fruits = (S.stats.fruits || 0) + 1; H.texts.push({ x: H.x, y: H.y - 14, t: 0, s: 'Mondfrucht!', c: '#7ee08a' }); fx.sound('level', .5); }
    if (d.k === 'heal') { H.hp = Math.min(H.max, H.hp + 30); fx.sound('water'); }
    if (d.k === 'chest') { const k = seedDrop(), n = 2; H.seeds[k] = (H.seeds[k] || 0) + n; H.gold += 8 + H.region * 6; H.coins += 10; S.stones++; fx.sound('chest'); fx.loot(k, n); }
  }
  function endWave() {
    S.stats.waves = (S.stats.waves || 0) + 1;
    for (const d of H.drops) collect(d);
    H.drops = []; H.foes = []; H.strikes = []; H.marks = []; H.shots = []; H.orbs = []; H.wild = null;
    H.gold += Math.round((8 + H.wave * 2) * (H.region + 1) * (1 + H.rank * .5));
    H.coins += Math.round(6 + H.wave * 2 + st.harvest / 10) + Math.min(40, Math.round(H.coins * st.interest / 100));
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
      H.spawn = Math.max(.55, 1.15 - H.wave * .06) * (H.boss ? 2.8 : 1);
      const n = 2 + Math.floor(H.wave * .4), unlocked = Math.min(4, 1 + Math.floor(H.wave / 2));
      for (let i = 0; i < n && H.foes.length + H.marks.length < 90; i++) {
        const r = Math.random(), ai = H.wave >= 7 && r < .12 ? 'bomb' : H.wave >= 5 && r < .24 ? 'shoot' : H.wave >= 3 && r < .42 ? 'charge' : null;
        mark(R.foes[Math.random() * unlocked | 0], false, ai);
      }
    }
    if (H.wave >= 2 && (H.nextStrike -= dt) <= 0) {
      H.nextStrike = Math.max(1.1, 4 - H.wave * .28) * Math.max(.6, 1 - .05 * tier);
      H.strikes.push({ x: H.x, y: H.y, t: 1, r: 20 });
      if (H.wave >= 6) H.strikes.push({ x: clamp(H.x + rnd(-55, 55), 8, AW - 8), y: clamp(H.y + rnd(-55, 55), 10, AH - 10), t: 1.2, r: 20 });
    }
    for (const k of H.strikes) if ((k.t -= dt) <= 0) { H.fxs.push({ img: 'fx_flam', x: k.x, y: k.y, w: 32, h: 32, n: 5, t: 0, dur: .3, s: 1.4 }); if (dist(H, k) < k.r && H.inv <= 0) hurtHero(H.max * (.07 + .006 * H.wave)); }
    H.strikes = H.strikes.filter(k => k.t > 0);
    H.nextTrees = H.nextTrees.filter(t => {
      if (H.time - H.waveStart < t) return true;
      const hp = 30 * tough(); H.foes.push({ tree: true, kind: R.foes[0], x: rnd(30, AW - 30), y: rnd(50, AH - 30), hp, max: hp, speed: 0, dmg: 0, r: 11, size: 1, flash: 0, slow: 0, t: 0 }); return false;
    });
    if (st.shield > 0 && (H.nextShield -= dt) <= 0) { H.nextShield = 8; H.shields = Math.min(st.shield, H.shields + 1); }
    if (st.meteor > 0 && (H.nextMeteor -= dt) <= 0) { H.nextMeteor = 4.5 / st.meteor; const t = one(H.foes.filter(f => !f.dead)); if (t) { blast(t.x, t.y, 30, (14 + H.wave * 7) * damage()); fx.sound('boom', .1); } }
    for (const m of H.marks) if ((m.t -= dt) <= 0) spawnFoe(m.kind, m.elite, false, m.x, m.y, m.ai);
    H.marks = H.marks.filter(m => m.t > 0);

    for (const f of H.foes) {
      if (f.dead) continue;
      f.t += dt; f.flash -= dt; f.slow -= dt;
      if (f.tree) continue;
      if (st.aura > 0 && dist(H, f) < 28 + st.aura * 7) f.slow = Math.max(f.slow, .2);
      const a = Math.atan2(H.y - f.y, H.x - f.x), d = dist(H, f), v = f.speed * (f.slow > 0 ? .45 : 1) * dt;
      const stay = f.ai === 'shoot' && d < 85;
      if (d > f.r && !stay && !(f.dash > 0)) { f.x += Math.cos(a) * v; f.y += Math.sin(a) * v; }
      if (f.ai === 'shoot' && (f.cool -= dt) <= 0 && d < 160) { f.cool = f.elite ? 1.6 : 2.8; for (let i = f.elite ? -2 : 0; i <= (f.elite ? 2 : 0); i++) shot({ enemy: true, img: 'p_EnergyBall', fw: 16, x: f.x, y: f.y, vx: Math.cos(a + i * .3) * 70, vy: Math.sin(a + i * .3) * 70, dmg: f.dmg * .8, life: 3, r: 4 }); }
      if (f.ai === 'charge') { // kurz zielen, dann losstürmen
        if (f.wind > 0) { if ((f.wind -= dt) <= 0) f.dash = .5; f.x -= Math.cos(a) * v; f.y -= Math.sin(a) * v; }
        else if ((f.cool -= dt) <= 0 && d < 110) { f.cool = 3.2; f.wind = .5; f.aim = a; }
      }
      if (f.ai === 'bomb') { // zündet in deiner Nähe
        if (f.fuse > 0) { if ((f.fuse -= dt) <= 0) { f.dead = true; H.fxs.push({ img: 'fx_flam', x: f.x, y: f.y, w: 32, h: 32, n: 5, t: 0, dur: .35, s: 2.4 }); if (dist(H, f) < 30) hurtHero(f.dmg * 2); fx.sound('boom', .2); continue; } }
        else if (d < 24) f.fuse = .7;
      }
      if (f.boss) bossAct(f, dt, a);
      if (f.dash > 0) { f.dash -= dt; const b = f.boss ? a : f.aim ?? a; f.x += Math.cos(b) * 120 * dt; f.y += Math.sin(b) * 120 * dt; }
      f.x = clamp(f.x, 6, AW - 6); f.y = clamp(f.y, 6, AH - 6);
      if (d < f.r + 5 && H.inv <= 0) { hurtHero(f.dmg); if (st.thorns > 0) hurtFoe(f, st.thorns * damage() * H.wave); }
    }
    // Gegner schieben sich etwas auseinander
    for (let i = 0; i < H.foes.length; i++) for (let j = i + 1; j < Math.min(H.foes.length, i + 14); j++) {
      const p = H.foes[i], q = H.foes[j], x = q.x - p.x, y = q.y - p.y, m = p.r + q.r - 2, d2 = x * x + y * y;
      if (d2 < m * m && d2 > .01) { const d = Math.sqrt(d2), s = (m - d) / d * .25; if (!p.boss && !p.tree) { p.x -= x * s; p.y -= y * s; } if (!q.boss && !q.tree) { q.x += x * s; q.y += y * s; } }
    }

    H.weapons.forEach((w, i) => {
      if (w.hit && (w.hit.t -= dt) <= 0) w.hit = null;
      if ((w.cd -= dt) > 0 || w.k === 'geist') return;
      const l = TL[w.t], ok = ARMS[w.k].fire(l, damage() * smith(w.k) * TMUL[w.t] * .85, w.t === 4, H.slotPos(i), w);
      w.cd = ok === false ? .1 : ARMS[w.k].cd(l) * TCD[w.t] / Math.max(.3, 1 + st.aspd / 100);
    });
    const ghosts = H.weapons.filter(w => w.k === 'geist');
    H.orbit += dt * (2.6 + st.aspd / 60);
    const balls = ghosts.flatMap(w => Array.from({ length: (w.t >= 3 ? 2 : 1) + extra() }, () => w)).slice(0, 10);
    H.orbs = balls.map((w, i) => { const a = H.orbit + i / balls.length * TAU, rad = 30 * reachMul(); return { x: H.x + Math.cos(a) * rad, y: H.y + Math.sin(a) * rad, big: w.t === 4, dmg: (12 + TL[w.t] * 3) * damage() * smith('geist') * TMUL[w.t] * .8 }; });
    for (const o of H.orbs) for (const f of H.foes) if (!f.dead && !(f.orb > H.time) && dist(o, f) < f.r + 6) { f.orb = H.time + .45; hurtFoe(f, o.dmg); }

    for (const s of H.shots) {
      s.t += dt;
      if (s.homing) { const t = nearest(s, 1, 120)[0]; if (t) { const a = Math.atan2(t.y - s.y, t.x - s.x); s.vx += (Math.cos(a) * s.speed - s.vx) * 6 * dt; s.vy += (Math.sin(a) * s.speed - s.vy) * 6 * dt; } }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.enemy) { if (dist(s, H) < s.r + 4 && H.inv <= 0) { hurtHero(s.dmg); s.dead = true; } }
      else for (const f of H.foes) {
        if (f.dead || s.hit.has(f) || dist(s, f) > f.r + s.r) continue;
        s.hit.add(f); if (s.slow) f.slow = s.slow;
        if (s.blast) blast(s.x, s.y, s.blast, s.dmg);
        else hurtFoe(f, s.dmg, s.vx * .02, s.vy * .02);
        if (s.bounce > 0) { const n = H.foes.find(g => !g.dead && !s.hit.has(g) && dist(s, g) < 80); if (n) { s.bounce--; const a = Math.atan2(n.y - s.y, n.x - s.x); s.vx = Math.cos(a) * s.speed; s.vy = Math.sin(a) * s.speed; s.t = 0; break; } }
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
    updateTurrets(dt); updateWild(dt); updatePets(dt);
    for (const e of H.fxs) { e.t += dt; if (e.follow) { e.x = H.x; e.y = H.y; } }
    for (const t of H.texts) t.t += dt;
    H.foes = H.foes.filter(f => !f.dead); H.shots = H.shots.filter(s => !s.dead); H.drops = H.drops.filter(d => !d.dead);
    if (H.fxs.length > 80) H.fxs.splice(0, H.fxs.length - 80);
    H.fxs = H.fxs.filter(e => e.t < e.dur); H.texts = H.texts.filter(t => t.t < .6);

    if (H.won) { H.wait = (H.wait || 0) + dt; H.marks = []; for (const d of H.drops) d.pull ||= 60; for (const f of H.foes) if (!f.wild) die(f); if (H.wait > 2) { seedBonus(); H.over = true; } }
    else if (H.hp <= 0) H.over = true;
    else if (H.dur && (H.left -= dt) <= 0 && !H.throwing) endWave();
  };
  function hurtHero(n) {
    if (Math.random() * 100 < Math.min(60, st.dodge)) { H.inv = .3; H.texts.push({ x: H.x, y: H.y - 14, t: 0, s: 'ausgewichen', c: '#8ae8ff' }); return; }
    if (H.shields > 0) { H.shields--; H.inv = .6; H.texts.push({ x: H.x, y: H.y - 14, t: 0, s: 'geblockt', c: '#8ae8ff' }); return; }
    n = Math.max(n, H.max * (.012 + .0042 * H.wave)); // jeder Treffer kostet mindestens einen Teil deines Lebens
    n = st.armor >= 0 ? n * 15 / (15 + st.armor) : n * (1 - st.armor / 15); H.hp -= Math.max(1, n); H.inv = .4; H.shake = .5; fx.sound('hurt', .5); fx.flash();
    if (H.hp <= 0 && !H.revived && H.items.some(x => x.name === 'Phönixfeder')) { H.revived = true; H.hp = H.max / 2; H.inv = 2; blast(H.x, H.y, 90, 100 * damage()); fx.sound('level'); }
  }
  // Der Boss hat drei Phasen und ruft Verstärkung
  function bossAct(f, dt, a) {
    f.budget = Math.min(f.max / 18, f.budget + f.max / 30 * dt);
    const phase = f.hp < f.max / 3 ? 3 : f.hp < f.max * 2 / 3 ? 2 : 1;
    if (phase > f.phase) { f.phase = phase; f.speed += 7; H.shake = 1; fx.sound('boss'); fx.boss(phase === 3 ? 'Der Boss rast!' : 'Der Boss wird wütend!'); for (let i = 0; i < 4 + phase * 2; i++) mark(R.foes[i % 4], false, i % 2 ? 'charge' : 'shoot'); }
    if ((f.atk -= dt) > 0) return;
    f.atk = 2.6 - phase * .45; f.turn = ((f.turn || 0) + 1) % 3;
    const ball = (b, v) => shot({ enemy: true, img: 'p_EnergyBall', fw: 16, x: f.x, y: f.y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, dmg: f.dmg * .75, life: 4, r: 5 });
    if (f.turn === 0) for (let i = 0, n = 10 + H.region * 2 + phase * 3 + Math.min(12, tier * 2); i < n; i++) ball(i / n * TAU + f.t, 55 + phase * 8);
    else if (f.turn === 1) f.dash = .6;
    else for (let i = -1 - phase; i <= 1 + phase; i++) ball(a + i * .2, 85);
  }
  // Turm-Mondlinge handeln von selbst
  function updateTurrets(dt) {
    const power = (1 + st.turret / 100) * damage() * GROW ** ((H.wave - 1) * .5);
    for (const t of H.turrets) {
      if ((t.cool -= dt) > 0) continue;
      const d = TURRETS[t.k], k = [0, 1, 1.7, 2.8, 4.3][t.t]; t.cool = d.cd;
      if (t.k === 'herz') { if (dist(H, t) < d.range && H.hp < H.max) { H.hp = Math.min(H.max, H.hp + 2 * k * (1 + st.turret / 100)); H.fxs.push({ img: 'fx_smoke', x: H.x, y: H.y, w: 32, h: 32, n: 6, t: 0, dur: .3, s: .6 }); } continue; }
      const list = nearest(t, t.k === 'frost' ? 20 : 1, d.range * reachMul());
      if (!list.length) { t.cool = .2; continue; }
      const f = list[0], dmg = d.dmg * k * power, a = Math.atan2(f.y - t.y, f.x - t.x);
      if (t.k === 'spore') shot({ img: 'p_plant', fw: 24, rot: a, x: t.x, y: t.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, dmg, pierce: 1 + st.pierce, life: 1, r: 5 });
      if (t.k === 'glut') shot({ img: 'p_Fireball', fw: 16, x: t.x, y: t.y, vx: Math.cos(a) * 100, vy: Math.sin(a) * 100, rot: a, dmg, pierce: 1, life: 1.4, r: 6, blast: 24 });
      if (t.k === 'eule') { H.fxs.push({ img: 'fx_thunder', x: f.x, y: f.y - 8, w: 20, h: 28, n: 8, t: 0, dur: .3, s: 1.2 }); hurtFoe(f, dmg); }
      if (t.k === 'frost') { H.fxs.push({ img: 'fx_ice', x: t.x, y: t.y, w: 32, h: 32, n: 8, t: 0, dur: .4, s: d.range * reachMul() / 20 }); for (const g of list) { g.slow = 1.4; hurtFoe(g, dmg); } }
    }
  }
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
