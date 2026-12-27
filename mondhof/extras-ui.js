// Fenster und Zeichnen für Ausrüstung, Geschichte, Liga, Aquarium und Hofdeko
export const DECO = {
  zaun: { name: 'Zaun', cost: 15, src: ['House', 10, 5, 1, 1] }, blumen: { name: 'Blumen', cost: 20, src: ['Nature', 0, 11, 1, 1] }, sonnen: { name: 'Sonnenblume', cost: 25, src: ['Nature', 1, 11, 1, 1] },
  busch: { name: 'Busch', cost: 30, src: ['Nature', 1, 10, 1, 1] }, baum: { name: 'Baum', cost: 80, src: ['Nature', 0, 0, 2, 2] }, kirsche: { name: 'Kirschbaum', cost: 150, src: ['Nature', 14, 0, 2, 2] },
  kristall: { name: 'Kristall', cost: 250, src: ['Nature', 2, 14, 1, 1] }, statue: { name: 'Statue', cost: 500, src: ['House', 3, 15, 2, 2] },
};
export function initExtras(c) {
  const { S, open, close, btn, row, refresh, save, hud, sound, toast, banner, pic, mpic, coin, $, g, img, sprite, shadow, W, M, XT, X, roadFree, fight } = c;
  const tabBtn = (cur, k, n, set) => btn(n, () => { set(k); refresh(); }, cur === k ? 'on' : '');
  const tint = it => `style="color:${XT.RARITY[it.rar].color}"`;
  const stats = it => Object.entries(it.v).map(([k, v]) => `+${v}${XT.STATS[k][0]}`).join('<br>');
  const slotPic = s => `<img class="item" src="${img[XT.SLOTS[s].pic].src}" style="height:36px">`;
  // ---------- Ausrüstung ----------
  let slot = 'waffe';
  function bag() {
    open(() => {
      XT.setup(S); const t = XT.total(S), list = S.loot.filter(i => i.slot === slot).sort((a, b) => XT.score(b) - XT.score(a)), on = XT.worn(S, slot);
      return `<h2>Ausrüstung</h2><p class="hint">Beute von Bossen, Ruinen und Schätzen. Sternerz: <b>${S.ore || 0}</b><br>Angelegt: +${t.dmg} % Schaden · +${t.hp} Leben · +${t.gold} % Gold · +${t.speed} % Tempo</p>
        <div class="tabs">${Object.entries(XT.SLOTS).map(([k, s]) => tabBtn(slot, k, s.name, v => slot = v)).join('')}</div>
        ${list.length ? `<div class="grid">${list.map(it => `<div class="tile ${on === it ? 'can' : ''}"><i class="icon">${slotPic(it.slot)}</i><b ${tint(it)}>${it.name}${it.up ? ' +' + it.up : ''}</b><small ${tint(it)}>${XT.RARITY[it.rar].name}</small><small>${stats(it)}</small>${btn(on === it ? '✓ Angelegt' : XT.score(it) > XT.score(on) ? 'Anlegen ▲' : 'Anlegen', () => { S.worn[it.slot] = it.id; save(); sound('click'); refresh(); }, on === it ? 'go' : 'buy')}${(it.up || 0) < 10 ? btn(`⚒ +1: ${XT.forgeCost(it).ore} Erz, ${XT.forgeCost(it).gold} ${coin()}`, () => { if (XT.forge(S, it.id)) { save(); hud(); sound('win'); refresh(); } }, 'violet', (S.ore || 0) < XT.forgeCost(it).ore || S.gold < XT.forgeCost(it).gold) : ''}${on === it ? '' : btn(`Zerlegen: ${XT.ORE[it.rar] + (it.up || 0)} Erz`, () => { XT.smelt(S, it.id); save(); sound('click'); refresh(); }, 'link')}${on === it ? '' : btn(`Verkaufen ${XT.worth(it)} ${coin()}`, () => { XT.sell(S, it.id); save(); hud(); sound('coin'); refresh(); }, 'link')}</div>`).join('')}</div>` : '<p>Noch nichts in diesem Fach. Besiege einen Boss!</p>'}`;
    });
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
  return { bag, story, league, matchEnd, hooked, aquarium, decoShop, decoTap, farmThings, stop };
}
