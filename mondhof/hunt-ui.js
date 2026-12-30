// Die Fenster während der Jagd: Stufenwahl, Laden und Charakterübersicht im dunklen Pixel-Stil
import { WEAPONS } from './rules.js';
import { WAVES, SLOTS, TSLOTS, TIER_NAME } from './hunt.js';
import { STATS, STAT_ICON, TURRETS, SPECIAL, fxText } from './arsenal.js';

const st = (k, size = 18) => `<img class="px" src="a/st_${k}.png" width="${size}" height="${size}" alt="">`;
const itemImg = (i, size = 30) => `<img class="px" src="a/${i.icon}.png" style="max-width:${size}px;max-height:${size}px;width:${size}px;height:${size}px;object-fit:contain" alt="">`;
const BASE = { crit: 3 };

export function initHuntUi({ open, close, btn, refresh, sound, wpic, tpic, hero, hud }) {
  const shards = n => `<span class="pill">${st('shard', 16)}${n}</span>`;
  const up = () => sound('click', .4);

  const now = (H, k, add) => k === 'hp' ? `${H.max + add} Leben` : `${(H.st[k] || 0) + add}${STATS[k].startsWith('%') ? ' %' : ''}`;
  const effects = i => fxText(i.fx).map(t => `<span class="${t.good ? 'plus' : 'minus'}">${t.text}</span>`).join(' · ') || i.note;

  // ---------- Stufe ----------
  function level(H) {
    open(() => !H.offer ? '' : `<div class="hx"><div class="hx-top"><b class="hx-title">Stufe ${H.level - H.pending + 1}</b>${shards(H.coins)}</div><p class="hx-sub">Wähle eine Verbesserung</p>
      ${H.offer.map(o => btn(`<i class="hx-ic">${st(STAT_ICON[o.k], 28)}</i><span class="hx-mid"><b>+${o.v} ${STATS[o.k]}</b><small>${now(H, o.k, 0)} → <b class="plus">${now(H, o.k, o.v)}</b>${o.big ? ' · doppelt so stark' : ''}</small></span>`, () => { H.choose(o); close(); up(); hud(); }, `hx-row hx-pick ${o.big ? 'big' : ''}`)).join('')}
      <div class="hx-foot">${btn(`Neu würfeln ${st('shard', 14)}${H.reshuffleCost()}`, () => { if (H.reshuffle()) up(); refresh(); }, 'hx-b', H.coins < H.reshuffleCost())}</div></div>`, true);
  }

  // ---------- Charakter ----------
  function sheetHtml(H) {
    const counts = new Map(); for (const i of H.items) counts.set(i, (counts.get(i) || 0) + 1);
    const rows = Object.entries(STATS).filter(([k]) => !SPECIAL.includes(k) || H.st[k]).map(([k, n]) => {
      const v = k === 'hp' ? H.max : H.st[k], base = BASE[k] || 0, pct = n.startsWith('%');
      return `<div class="hx-stat">${st(STAT_ICON[k], 16)}<span>${k === 'hp' ? 'Max. Leben' : n.replace('% ', '')}</span><b class="${k !== 'hp' && v > base ? 'plus' : v < base ? 'minus' : ''}">${k !== 'hp' && v > 0 ? '+' : ''}${v}${pct ? ' %' : ''}</b></div>`;
    }).join('');
    return `<div class="hx-hero">${hero()}<div><b>Stufe ${H.level}</b><small>Leben ${Math.ceil(H.hp)} / ${H.max} · ${H.kills} Gegner besiegt</small></div></div>
      <div class="hx-type"><b>${H.type.name}</b><small class="plus">${H.type.good}</small><small class="minus">${H.type.bad}</small></div>
      <div class="hx-stats">${rows}</div>
      <h4>Waffen</h4>${H.weapons.map(w => { const s = H.weaponStats(w); return `<div class="hx-line">${wpic(w.k, 22)}<b class="t${w.t}">${WEAPONS[w.k].name} ${TIER_NAME[w.t]}</b><small>${WEAPONS[w.k].info} · ${s.mul} %</small></div>`; }).join('')}
      ${H.turrets.length ? `<h4>Turm-Mondlinge</h4>${H.turrets.map(t => `<div class="hx-line">${tpic(TURRETS[t.k].sprite, 22)}<b class="t${t.t}">${TURRETS[t.k].name} ${TIER_NAME[t.t]}</b><small>${TURRETS[t.k].info}</small></div>`).join('')}` : ''}
      ${H.pets.length ? `<h4>Dein Team</h4><p class="hx-sub">${H.pets.length} Mondling${H.pets.length > 1 ? 'e laufen' : ' läuft'} mit dir</p>` : ''}
      <h4>Gegenstände (${H.items.length})</h4>${counts.size ? [...counts].map(([i, n]) => `<div class="hx-line">${itemImg(i, 22)}<b class="t${i.tier}">${i.name}${n > 1 ? ` ×${n}` : ''}</b><small>${fxText(i.fx).map(t => `<span class="${t.good ? 'plus' : 'minus'}">${t.text}</span>`).join(', ') || i.note}</small></div>`).join('') : '<p class="hx-sub">Noch keine</p>'}`;
  }
  function character(H, back) {
    open(() => `<div class="hx"><div class="hx-top"><b class="hx-title">Charakter</b></div>${sheetHtml(H)}<div class="hx-foot">${btn('Zurück', () => { up(); close(); back(); }, 'hx-b go')}</div></div>`, true);
  }

  // ---------- Laden ----------
  function shop(H) {
    let sel = null, tab = 'shop';
    open(() => {
      const s = H.shop; if (!s) return '';
      const pick = (kind, i) => () => { sel = sel?.kind === kind && sel.i === i ? null : { kind, i }; up(); refresh(); };
      const on = (kind, i) => sel?.kind === kind && sel.i === i ? 'on' : '';
      const look = o => o.type === 'w' ? { icon: wpic(o.k, 30), name: `${WEAPONS[o.k].name} ${TIER_NAME[o.t]}`, info: `<em>Waffe</em> ${WEAPONS[o.k].info}` }
        : o.type === 't' ? { icon: tpic(TURRETS[o.k].sprite, 32), name: `${TURRETS[o.k].name} ${TIER_NAME[o.t]}`, info: `<em>Turm</em> ${TURRETS[o.k].info}` }
          : { icon: itemImg(o.item), name: o.item.name, info: effects(o.item) };
      const offer = (o, i) => {
        if (o.sold) return '<div class="hx-row sold">Gekauft</div>';
        const v = look(o);
        return `<div class="hx-row q${o.t} ${o.locked ? 'locked' : ''}">${btn(v.icon, pick('offer', i), 'hx-ic')}
          <span class="hx-mid"><b class="t${o.t}">${v.name}</b><small>${v.info}</small></span>
          <span class="hx-act">${btn(!H.fits(o) ? 'Voll' : `${st('shard', 14)}${o.price}`, () => { if (H.buy(i)) { sound('chest'); sel = null; } refresh(); }, 'hx-buy', !H.canBuy(o))}${btn(o.locked ? '🔒 gemerkt' : '🔓 merken', () => { o.locked = !o.locked; up(); refresh(); }, 'hx-lock')}</span></div>`;
      };
      const slot = i => { const w = H.weapons[i]; return w ? btn(`${wpic(w.k, 26)}<small>${TIER_NAME[w.t]}</small>`, pick('w', i), `hx-slot q${w.t} ${on('w', i)} ${H.canCombine(i) ? 'merge' : ''}`) : '<span class="hx-slot empty"></span>'; };
      const turret = i => { const t = H.turrets[i]; return t ? btn(`${tpic(TURRETS[t.k].sprite, 26)}<small>${TIER_NAME[t.t]}</small>`, pick('t', i), `hx-slot q${t.t} ${on('t', i)} ${H.canFuseTurret(i) ? 'merge' : ''}`) : '<span class="hx-slot empty"></span>'; };
      const owned = [...new Set(H.items)];
      const detail = () => {
        if (!sel) return '';
        let title, text, acts = '';
        if (sel.kind === 'w' && H.weapons[sel.i]) {
          const i = sel.i, w = H.weapons[i], v = H.weaponStats(w);
          title = `<b class="t${w.t}">${WEAPONS[w.k].name} ${TIER_NAME[w.t]}</b>`; text = `${WEAPONS[w.k].info}. ${v.mul} % Kraft${v.cd < 5 ? `, schlägt alle ${v.cd.toFixed(1)} s zu` : ''}.${H.canCombine(i) ? ' Du hast sie doppelt: verschmelzen macht sie stärker.' : ''}`;
          if (H.canCombine(i)) acts += btn('Verschmelzen', () => { if (H.combine(i)) { sel = null; sound('level'); } refresh(); }, 'hx-b go');
          if (H.weapons.length > 1) acts += btn(`Verkaufen ${st('shard', 14)}${H.sellValue(i)}`, () => { if (H.sell(i)) { sel = null; sound('gold'); } refresh(); }, 'hx-b');
        } else if (sel.kind === 't' && H.turrets[sel.i]) {
          const i = sel.i, t = H.turrets[i];
          title = `<b class="t${t.t}">${TURRETS[t.k].name} ${TIER_NAME[t.t]}</b>`; text = `Fester Turm: ${TURRETS[t.k].info}.`;
          if (H.canFuseTurret(i)) { text += ' Zwei gleiche kannst du verschmelzen.'; acts += btn('Verschmelzen', () => { if (H.fuseTurret(i)) { sel = null; sound('level'); } refresh(); }, 'hx-b go'); }
          acts += btn(`Verkaufen ${st('shard', 14)}${H.turretValue(i)}`, () => { if (H.sellTurret(i)) { sel = null; sound('gold'); } refresh(); }, 'hx-b');
        } else if (sel.kind === 'item' && owned[sel.i]) {
          const it = owned[sel.i], n = H.items.filter(x => x === it).length;
          title = `<b class="t${it.tier}">${it.name}${n > 1 ? ` ×${n}` : ''}</b>`; text = effects(it);
        } else if (sel.kind === 'offer' && s.offers[sel.i] && !s.offers[sel.i].sold) {
          const o = s.offers[sel.i], v = look(o);
          title = `<b class="t${o.t}">${v.name}</b>`; text = `${v.info}${H.fits(o) ? '' : '<br><span class="minus">Kein Platz: Verkaufe zuerst etwas.</span>'}`;
          if (H.fits(o)) acts = btn(`Kaufen ${st('shard', 14)}${o.price}`, () => { const i = sel.i; if (H.buy(i)) { sel = null; sound('chest'); } refresh(); }, 'hx-b go', !H.canBuy(o));
        } else return '';
        return `<div class="hx-detail"><div>${title}${btn('✕', () => { sel = null; refresh(); }, 'hx-x')}</div><p>${text}</p>${acts ? `<div class="hx-acts">${acts}</div>` : ''}</div>`;
      };
      const body = tab === 'me' ? sheetHtml(H) : `${detail() || s.offers.map(offer).join('')}
        <h4>Waffen ${H.weapons.length}/${SLOTS}</h4><div class="hx-slots">${Array.from({ length: SLOTS }, (_, i) => slot(i)).join('')}</div>
        <h4>Turm-Mondlinge ${H.turrets.length}/${TSLOTS}</h4><div class="hx-slots">${Array.from({ length: TSLOTS }, (_, i) => turret(i)).join('')}</div>
        ${owned.length ? `<h4>Gegenstände</h4><div class="hx-bag">${owned.map((it, i) => btn(itemImg(it, 24), pick('item', i), `hx-slot q${it.tier} ${on('item', i)}`)).join('')}</div>` : ''}`;
      return `<div class="hx"><div class="hx-top"><b class="hx-title">Welle ${H.wave} <i>/ ${WAVES}</i></b>${shards(H.coins)}</div>
        <div class="hx-tabs">${btn('Laden', () => { tab = 'shop'; up(); refresh(); }, tab === 'shop' ? 'on' : '')}${btn('Charakter', () => { tab = 'me'; up(); refresh(); }, tab === 'me' ? 'on' : '')}</div>
        ${body}
        <div class="hx-foot">${tab === 'shop' ? btn(`Würfeln ${st('shard', 14)}${H.rerollCost()}`, () => { if (H.reroll()) up(); refresh(); }, 'hx-b', H.coins < H.rerollCost()) : ''}${btn(H.wave + 1 === WAVES ? 'Zum Boss!' : `Welle ${H.wave + 1} ▶`, () => { close(); H.nextWave(); hud(); }, 'hx-b go start')}</div></div>`;
    }, true);
  }
  return { level, shop, character };
}
