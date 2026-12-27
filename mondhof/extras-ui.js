// Fenster und Zeichnen für Ausrüstung, Geschichte, Liga, Aquarium und Hofdeko
export const DECO = {
  zaun: { name: 'Zaun', cost: 15, src: ['House', 10, 5, 1, 1] }, blumen: { name: 'Blumen', cost: 20, src: ['Nature', 0, 11, 1, 1] }, sonnen: { name: 'Sonnenblume', cost: 25, src: ['Nature', 1, 11, 1, 1] },
  busch: { name: 'Busch', cost: 30, src: ['Nature', 1, 10, 1, 1] }, baum: { name: 'Baum', cost: 80, src: ['Nature', 0, 0, 2, 2] }, kirsche: { name: 'Kirschbaum', cost: 150, src: ['Nature', 14, 0, 2, 2] },
  kristall: { name: 'Kristall', cost: 250, src: ['Nature', 2, 14, 1, 1] }, statue: { name: 'Statue', cost: 500, src: ['House', 3, 15, 2, 2] },
};
export function initExtras(c) {
  const { resPic, resName, weapons, earn, S, open, close, btn, row, refresh, save, hud, sound, toast, banner, pic, mpic, coin, $, g, img, sprite, shadow, W, M, XT, X, roadFree, fight } = c;
  const tabBtn = (cur, k, n, set) => btn(n, () => { set(k); refresh(); }, cur === k ? 'on' : '');
  const tint = it => `style="color:${XT.RARITY[it.rar].color}"`;
  const stats = it => Object.entries(it.v).map(([k, v]) => `+${v}${XT.STATS[k][0]}`).join('<br>');
  const slotPic = s => `<img class="item" src="${img[XT.SLOTS[s].pic].src}" style="height:36px">`;
  // ---------- Ausrüstung ----------
  let slot = 'waffe';
  function bag() {
    open(() => {
      XT.setup(S); const t = XT.total(S), list = S.loot.filter(i => i.slot === slot).sort((a, b) => XT.score(b) - XT.score(a)), on = XT.worn(S, slot);
      return `<h2>Ausrüstung</h2><p class="hint">Beute von Bossen, Ruinen und Schätzen. Mondstaub: <b>${S.ore || 0}</b><br>Angelegt: +${t.dmg} % Schaden · +${t.hp} Leben · +${t.gold} % Gold · +${t.speed} % Tempo</p>

        <div class="tabs">${Object.entries(XT.SLOTS).map(([k, s]) => tabBtn(slot, k, s.name, v => slot = v)).join('')}</div>
        ${list.length ? `<div class="grid">${list.map(it => `<div class="tile ${on === it ? 'can' : ''}"><i class="icon">${slotPic(it.slot)}</i><b ${tint(it)}>${it.name}${it.up ? ' +' + it.up : ''}</b><small ${tint(it)}>${XT.RARITY[it.rar].name}</small><small>${stats(it)}${gemText(it)}${it.set ? `<br>Set: ${XT.SETS[it.set].name} (${XT.setCount(S, it.set)} angelegt)` : ''}</small>${btn(on === it ? '✓ Angelegt' : XT.score(it) > XT.score(on) ? 'Anlegen ▲' : 'Anlegen', () => { S.worn[it.slot] = it.id; save(); sound('click'); refresh(); }, on === it ? 'go' : 'buy')}${(it.up || 0) < 10 ? btn(`⚒ +1: ${XT.forgeCost(it).ore} Staub, ${XT.forgeCost(it).gold} ${coin()}`, () => { if (XT.forge(S, it.id)) { save(); hud(); sound('win'); refresh(); } }, 'violet', (S.ore || 0) < XT.forgeCost(it).ore || S.gold < XT.forgeCost(it).gold) : ''}${on === it ? '' : btn(`Zerlegen: ${XT.ORE[it.rar] + (it.up || 0)} Staub`, () => { XT.smelt(S, it.id); save(); sound('click'); refresh(); }, 'link')}${on === it ? '' : btn(`Verkaufen ${XT.worth(it)} ${coin()}`, () => { XT.sell(S, it.id); save(); hud(); sound('coin'); refresh(); }, 'link')}</div>`).join('')}</div>` : '<p>Noch nichts in diesem Fach. Besiege einen Boss!</p>'}
        <details class="sets"><summary>Set-Boni ansehen</summary><p class="hint">${Object.entries(XT.SETS).map(([k, x]) => { const n = XT.setCount(S, k), txt = v => Object.entries(v).map(([s, q]) => `+${q}${XT.STATS[s][0]}`).join(', '); return `<b>${x.name}</b> ${n}/3 · 2 Teile: ${txt(x.two)} · 3 Teile: ${txt(x.three)}`; }).join('<br>')}</p></details>`;
    });
  }
  // ---------- Die Schmiede ----------
  let smithTab = 'neu', tier = 0, pickId = null;
  const costs = cost => `<span class="cost">${Object.entries(cost).map(([k, v]) => `<i class="${(S.mats[k] || 0) >= v ? '' : 'no'}">${resPic(k, 18)}${S.mats[k] || 0}/${v} <small>${resName(k)}</small></i>`).join('')}</span>`;
  const has = cost => Object.entries(cost).every(([k, v]) => (S.mats[k] || 0) >= v);
  const gemText = it => it.gem ? `<br>◆ ${XT.GEMS[it.gem].name}: +${XT.GEMS[it.gem].n}${XT.STATS[XT.GEMS[it.gem].stat][0]}` : '';
  const line = it => `<b ${tint(it)}>${it.name}${it.up ? ' +' + it.up : ''}</b><small ${tint(it)}>${XT.RARITY[it.rar].name}</small><small>${stats(it)}${gemText(it)}${it.set ? `<br>Set: ${XT.SETS[it.set].name}` : ''}</small>`;
  const done_ = (ok, msg) => { if (ok) { save(); hud(); sound('chest'); if (msg) toast(msg); } refresh(); };
  function pages() {
    XT.setup(S);
    if (smithTab === 'waffen') return weapons();
    if (smithTab === 'neu') {
      const T = XT.TIERS[tier];
      return `<div class="tiers">${XT.TIERS.map((t, i) => btn(t.name.replace('schmiede', ''), () => { tier = i; refresh(); }, tier === i ? 'violet' : has(t.cost) ? 'go' : '')).join('')}</div>
        <div class="detail center"><b>${T.name}</b>${costs(T.cost)}<small>${has(T.cost) ? 'Alles da. Wähle unten, was du schmieden willst.' : 'Dir fehlt: ' + Object.entries(T.cost).filter(([k, v]) => (S.mats[k] || 0) < v).map(([k, v]) => `${v - (S.mats[k] || 0)} ${resName(k)}`).join(', ')}</small></div>
        <div class="grid">${Object.entries(XT.SLOTS).map(([k, s]) => `<div class="tile"><i class="icon">${slotPic(k)}</i><b>${s.name}</b><small>vor allem ${{ dmg: 'Schaden', hp: 'Leben', gold: 'Gold', speed: 'Tempo' }[s.stat]}</small>${btn('Schmieden', () => { const it = XT.craft(S, k, tier); if (it) { earn('handwerker', Object.values(T.cost).reduce((a, b) => a + b, 0)); done_(true, `${XT.RARITY[it.rar].name}: ${it.name}`); } }, 'go', !has(T.cost) || S.loot.length >= XT.BAG)}</div>`).join('')}</div>${S.loot.length >= XT.BAG ? '<p class="hint">Dein Beutel ist voll. Zerlege oder verkaufe etwas.</p>' : ''}`;
    }
    if (smithTab === 'fusion') {
      const groups = XT.fusable(S);
      return `<p class="hint">Drei Stücke desselben Fachs und derselben Seltenheit werden zu einem besseren. Die schwächsten drei werden genommen, angelegte nie. Kostet ${XT.FUSE} Mondstaub.</p>${groups.map(g => row(slotPic(g.slot), `3× ${XT.RARITY[g.rar].name} ${XT.SLOTS[g.slot].name}`, `ergibt ${XT.RARITY[g.rar + 1].name} · du hast ${g.list.length}`, btn('Verschmelzen', () => { const it = XT.fuse(S, g.slot, g.rar); if (it) done_(true, `${XT.RARITY[it.rar].name}: ${it.name}`); }, 'violet', (S.ore || 0) < XT.FUSE))).join('') || '<p>Noch keine drei gleichen. Schmiede oder sammle mehr.</p>'}`;
    }
    const list = [...S.loot].sort((a, b) => (S.worn[b.slot] === b.id) - (S.worn[a.slot] === a.id) || XT.score(b) - XT.score(a)), it = S.loot.find(i => i.id === pickId) || list[0];
    if (!it) return '<p>Noch nichts zum Veredeln. Schmiede zuerst ein Stück.</p>';
    pickId = it.id; const f = XT.forgeCost(it), up = it.up || 0;
    return `<div class="detail center"><i class="icon">${slotPic(it.slot)}</i>${line(it)}${S.worn[it.slot] === it.id ? '<small>angelegt</small>' : btn('Anlegen', () => { S.worn[it.slot] = it.id; done_(true); }, 'link')}
        ${up < 10 ? btn(`⚒ Stärken auf +${up + 1}: ${f.ore} Staub, ${f.gold} ${coin()}`, () => done_(XT.forge(S, it.id)), 'wide go', (S.ore || 0) < f.ore || S.gold < f.gold) : '<small>Höchste Stufe</small>'}
        ${btn(`🎲 Werte neu würfeln: ${XT.REROLL} Staub`, () => done_(XT.reroll(S, it.id)), 'wide buy', (S.ore || 0) < XT.REROLL)}</div>
      <h3>Edelstein einsetzen</h3><div class="grid">${Object.entries(XT.GEMS).map(([k, g]) => `<div class="tile ${it.gem === k ? 'can' : ''}"><i class="icon">${slotGem(g)}</i><b>${g.name}</b><small>+${g.n}${XT.STATS[g.stat][0]}</small>${costs(g.cost)}${btn(it.gem === k ? '✓ Sitzt' : 'Einsetzen', () => done_(XT.socket(S, it.id, k), `${g.name} eingesetzt`), 'violet', it.gem === k || !has(g.cost))}</div>`).join('')}</div>
      <h3>Anderes Stück wählen</h3><div class="pickrow">${list.map(i => btn(slotPic(i.slot), () => { pickId = i.id; refresh(); }, `pick ${i.id === it.id ? 'on' : ''}`)).join('')}</div>`;
  }
  const slotGem = g => `<img class="item" src="${img[g.pic].src}" style="height:34px">`;
  function smithy() {
    open(() => { XT.setup(S); return `<h2>Schmiede</h2><p class="hint">Mondstaub: <b>${S.ore || 0}</b> (durch Zerlegen, Meteore und Dungeons)</p><div class="tabs">${[['neu', 'Neu'], ['veredeln', 'Veredeln'], ['fusion', 'Fusion'], ['waffen', 'Waffen']].map(([k, n]) => btn(n, () => { smithTab = k; refresh(); }, smithTab === k ? 'on' : '')).join('')}</div>${pages()}`; });
  }

  // ---------- Geschichte ----------
  function story() {
    open(() => {
      XT.setup(S); const cur = XT.STORY[S.story];
      const done = XT.STORY.slice(0, S.story).map((s, i) => `<div class="row on"><span class="orb">${i + 1}</span><div><b>${s[0]}</b><small>${s[1]}</small></div></div>`).join('');
      let now;
      if (cur) { const [have, need] = cur[3](S); now = `<div class="detail"><b>Kapitel ${S.story + 1}: ${cur[0]}</b><p>${cur[1]}</p><small>${cur[2]} (${Math.min(have, need)}/${need})</small><span class="xpline"><i style="width:${Math.min(1, have / need) * 100}%"></i></span>${btn(`Kapitel abschließen: ${XT.storyGold(S.story)} ${coin()} + Beute`, () => { const r = XT.advance(S); if (r) { sound('win'); save(); hud(); banner(`${XT.RARITY[r.item.rar].name}: ${r.item.name}!`); refresh(); } }, 'wide go', have < need)}</div>`; }
      else now = `<div class="detail"><b>Finale: Der Mondthron</b><p>${S.king ? 'Der Mond leuchtet wieder. Der König kann jederzeit erneut herausgefordert werden.' : 'Der Mondkönig hält den letzten Splitter. Stufe 46 bis 50, bereite dich gut vor.'}</p>${btn('Den Mondkönig herausfordern', () => fight(XT.KING, 'king'), 'wide violet', !S.team.length)}</div>`;
      return `<h2>Die Geschichte</h2>${now}${done ? `<h3>Erlebt</h3>${done}` : ''}`;
    });
  }
  // ---------- Liga ----------
  function league() {
    open(() => `<h2>Liga</h2><p class="hint">Orden: ${S.badges} / ${XT.LEAGUE.length}. Jeder Orden gibt Beute und Gold. Ihr habt je zwei Heiltränke.</p>${XT.LEAGUE.map((m, i) => `<div class="row ${i < S.badges ? 'on' : ''}">${mpic(m.team[2][0], m.team[2][1], 44)}<div><b>${m.name}</b><small>${m.town} · Stufe ${m.team[0][1]}–${m.team[2][1]}</small></div>${btn(i < S.badges ? '✓ Nochmal' : 'Kämpfen', () => fight(m, i), 'buy', i > S.badges)}</div>`).join('')}`);
  }
  function matchEnd(B) {
    const won = B.over === 'won', king = B.match === 'king', foe = king ? XT.KING : XT.LEAGUE[B.match];
    const first = won && (king ? !S.king : B.match === S.badges), xp = won ? 40 + (king ? 200 : B.match * 20) : 10;
    for (const id of S.team) M.giveXp(S, id, xp);
    let prize = `Dein Team bekommt ${xp} Erfahrung.`;
    if (first) { const gold = king ? 5000 : 300 * (B.match + 1), it = XT.drop(S, king ? 6 : B.match + 1, king ? .9 : .15); S.gold += gold; if (king) S.king = true; else S.badges++; prize += `<br><b>+${gold} Gold</b><br><b ${tint(it)}>${XT.RARITY[it.rar].name}: ${it.name}</b>`; }
    else if (won) { S.gold += 100; prize += '<br>+100 Gold'; }
    save(); hud(); sound(won ? 'win' : 'over');
    open(() => `<h2 class="${won ? 'gold' : ''}">${won ? (king ? 'Der Mond erwacht!' : 'Sieg!') : 'Niederlage'}</h2><p>${won ? (king && first ? 'Der letzte Splitter kehrt zurück. Der Himmel wird hell, und alle Mondlinge singen.' : `${foe.name} verneigt sich.`) : `${foe.name}: „Komm wieder, wenn dein Team stärker ist.“`}</p><p class="good">${prize}</p>${btn('Weiter', close, 'wide go')}`, true);
  }
  // ---------- Fische ----------
  const fishImg = (f, seen, size = 40) => `<span style="display:inline-block;filter:${seen ? `hue-rotate(${f.hue}deg)` : 'brightness(0) opacity(.3)'}">${pic('m_Fish', 0, 0, 16, 16, size)}</span>`;
  function hooked(region, big) {
    const r = XT.hook(S, region, X.weather(S), big);
    if (r.first) setTimeout(() => toast(`Neue Art: ${r.f.name}! +${r.gold} Gold${r.crystal ? ' und 1 Meisterkristall' : ''}`), 400);
    save(); hud();
  }
  function aquarium() {
    open(() => { XT.setup(S); const n = Object.keys(S.fish).length; return `<h2>Aquarium</h2><p class="hint">${n} / ${XT.FISH.length} Arten. Angle in verschiedenen Welten, bei Nacht und Regen. Alle fünf neuen Arten: ein Meisterkristall.</p><div class="dex">${XT.FISH.map(f => { const c_ = S.fish[f.id]; return `<div>${fishImg(f, c_)}<small>${c_ ? `${f.name}<br>×${c_}` : ['Wiese', 'Dürrland', 'Frost', 'Asche', 'Geister', 'Sturm', 'Dämonen'][f.base] + (f.weather ? (f.weather === 'nacht' ? ' 🌙' : ' 🌧') : '')}</small></div>`; }).join('')}</div>`; });
  }
  // ---------- Hofdeko ----------
  let placing = null;
  const thumb = d => { const [s, x, y, w, h] = d.src; return pic(s, x * 16, y * 16, w * 16, h * 16, 36); };
  function stop() { placing = null; $('decodone')?.remove(); }
  function decoShop() {
    open(() => `<h2>Hof schmücken</h2><p class="hint">Wähle etwas und tippe auf freie Wiese. Tippst du ein Stück an, wandert es zurück (halber Preis). Deine Mondlinge laufen dabei frei herum.</p><div class="grid">${Object.entries(DECO).map(([k, d]) => `<div class="tile"><i class="icon">${thumb(d)}</i><b>${d.name}</b>${btn(`${d.cost} ${coin()}`, () => {
      close(); stop(); placing = k; const b = document.createElement('button'); b.id = 'decodone'; b.className = 'go'; b.textContent = '✓ Fertig'; b.onclick = stop; document.body.append(b); toast(`Tippe auf die Wiese, um ${d.name} aufzustellen.`);
    }, 'buy', S.gold < d.cost)}</div>`).join('')}</div>`);
  }
  function decoTap(x, y) {
    if (!placing) return false;
    XT.setup(S); const i = S.deco.findIndex(d => Math.hypot(d.x - x, d.y - y) < 9), D = DECO[placing];
    if (i >= 0) { S.gold += Math.floor(DECO[S.deco[i].k].cost / 2); S.deco.splice(i, 1); sound('click'); }
    else if (!roadFree(x, y)) toast('Dort ist kein Platz.');
    else if (S.gold < D.cost) toast('Dafür fehlt dir Gold.');
    else { S.gold -= D.cost; S.deco.push({ k: placing, x: Math.round(x), y: Math.round(y) }); sound('plant'); }
    save(); hud(); return true;
  }
  function farmThings(things, now) {
    XT.setup(S);
    for (const d of S.deco) { const [s, x, y, w, h] = DECO[d.k].src; things.push([d.y + 6, () => g.drawImage(img[s], x * 16, y * 16, w * 16, h * 16, d.x - w * 8, d.y - h * 16 + 8, w * 16, h * 16)]); }
    // bis zu sechs deiner Mondlinge streifen über den Hof
    const spots = [[30, 252], [160, 254], [32, 340], [166, 424], [160, 180], [28, 180]], own = [...S.team, ...Object.keys(S.pets).filter(i => !S.team.includes(i))].slice(0, spots.length);
    own.forEach((id, i) => { const a = now * .35 + i * 1.7, x = spots[i][0] + Math.sin(a) * 14, y = spots[i][1] + Math.cos(a * .7) * 4, dir = Math.cos(a) > 0 ? 3 : 2;
      things.push([y + 6, () => { shadow(x, y + 6, 5); sprite('m_' + M.petSprite(id, S.pets[id].lvl), dir * 16, (now * 4 + i | 0) % 4 * 16, 16, 16, x, y); }]); });
  }
  return { smithy, bag, story, league, matchEnd, hooked, aquarium, decoShop, decoTap, farmThings, stop };
}
