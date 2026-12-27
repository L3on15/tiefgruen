// Zombies: streunen draußen und in manchen Häusern, verfolgen dich, Mauern halten sie ab
export function initZombies({ R, toast, beep }) {
  const out = [];
  let wait = 4, idleHit = 0;
  const max = () => 3 + R.threat() + (R.evening() ? 4 : 0);
  const make = (x, z) => { const hp = 2 + Math.ceil(R.threat() / 2); return { type: 'zombie', x, z, hp, max: hp, cool: 1, turn: 0, dir: Math.random() * 6.28, hurt: 0, step: 0, left: false, chase: false }; };
  // darf ein Zombie hier stehen? Nie auf der Mauer oder in deinem ummauerten Bereich
  const free = (G, x, z, outside) => { if (!G.free(x, z)) return false; if (!outside || !R.S.base) return true; const k = R.cell(x, z); return !R.S.base.walls[k] && !R.region().inside.has(k); };

  let warned = 0;
  function hit(list, z) {
    if (!R.S.weapon) { if (Date.now() - warned > 2500) { warned = Date.now(); toast('Ohne Waffe hast du keine Chance – lauf! Baue dir im Rucksack eine Keule.'); } return; }
    z.hp -= R.S.weapon; z.hurt = .25; beep(150, .08);
    if (z.hp > 0) return;
    list.splice(list.indexOf(z), 1);
    if (Math.random() < .4 && R.bagSize() < R.bagCap()) { const k = Math.random() < .7 ? 'stoff' : 'teile'; R.S.bag[k] = (R.S.bag[k] || 0) + 1; toast(`Zombie erledigt: +1 ${R.MAT[k]}`); } else toast('Zombie erledigt.');
  }
  function update(dt, { list, G, hx, hz, outside, idle }) {
    if (outside && (wait -= dt) <= 0) {
      wait = 1.5;
      if (list.length < max()) {
        const a = Math.random() * 6.28, d = 13 + Math.random() * 10, x = hx + Math.cos(a) * d, z = hz + Math.sin(a) * d;
        if (free(G, x, z, true) && !(R.S.base && Math.hypot(x - R.S.base.x, z - R.S.base.z) < 14)) list.push(make(x, z));
      }
    }
    const safe = outside && R.sheltered(hx, hz);
    idleHit -= dt;
    let attacked = false;
    for (let i = list.length - 1; i >= 0; i--) {
      const z = list[i], dx = hx - z.x, dz = hz - z.z, d = Math.hypot(dx, dz);
      if (d > 45) { list.splice(i, 1); continue; }
      z.cool -= dt; z.hurt -= dt; z.turn -= dt;
      z.chase = !safe && d < (R.evening() ? 12 : 8);
      if (z.turn <= 0) { z.turn = 2 + Math.random() * 3; z.dir = Math.random() * 6.28; }
      const a = z.chase ? Math.atan2(dz, dx) : z.dir, v = (z.chase ? 1.9 + (R.evening() ? .6 : 0) : .5) * dt;
      if (!z.chase || d > .9) {
        const mx = Math.cos(a) * v, mz = Math.sin(a) * v;
        const go = [[mx, mz], [mx, 0], [0, mz]].find(([p, q]) => (p || q) && free(G, z.x + p, z.z + q, outside));
        if (go) { z.x += go[0]; z.z += go[1]; z.step += dt; z.left = go[0] < 0; } else z.turn = 0;
      }
      if (z.chase && d < 1.1 && z.cool <= 0) { z.cool = 1.4; attacked = R.hurt(7 + R.threat()) || attacked; beep(90, .2); }
      // Stehst du still neben ihm, wehrst du dich von selbst
      if (idle && R.S.weapon && d < 1.3 && idleHit <= 0) { idleHit = .9; hit(list, z); }
    }
    return attacked; // true: du bist zusammengebrochen
  }
  return { out, update, hit, make };
}
