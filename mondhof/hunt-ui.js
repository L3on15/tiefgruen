// Die Fenster während der Jagd: Stufenwahl und Laden zwischen den Wellen
import { WEAPONS } from './rules.js';
import { UPGRADES, ITEMS, STATS, WAVES, SLOTS, TIER_NAME, fxText } from './hunt.js';

const UP_ICON = { hp: '❤️', dmg: '⚔️', aspd: '⏩', crit: '🎯', range: '📏', move: '👟', armor: '🛡️', regen: '💚', leech: '🦷', harvest: '🌾', luck: '🍀', magnet: '🧲' };
const TIER_COLOR = ['', '#8a7a66', '#2a78d0', '#8a46d8', '#e0502a'];

export function initHuntUi({ open, close, btn, row, refresh, sound, wpic, hud }) {
  let picked = -1;
  const shard = n => `<b class="shard">◆ ${n}</b>`;
  const statLine = H => Object.entries(STATS).filter(([k]) => k !== 'hp' && H.st[k]).map(([k, n]) => `${H.st[k] > 0 ? '+' : ''}${H.st[k]} ${n}`).join(' · ');

  function level(H) {
    open(() => `<h2 class="gold">Stufe ${H.level - H.pending + 1}!</h2><p>Wähle eine Verbesserung.</p>${H.offer.map(o => btn(row(`<span class="orb">${UP_ICON[o.k]}</span>`, `+${o.v} ${STATS[o.k]}`, o.big ? '✨ Doppelt so stark' : '', ''), () => { H.choose(o); close(); sound('click'); hud(); }, `card ${o.big ? 'big' : ''}`)).join('')}`, true);
  }

  function shop(H) {
    picked = -1;
    open(() => {
      const s = H.shop; if (!s) return '';
      const offer = (o, i) => {
        const w = o.type === 'w', name = w ? `${WEAPONS[o.k].name} ${TIER_NAME[o.t]}` : o.item.name;
        const info = w ? WEAPONS[o.k].info : fxText(o.item.fx).map(t => `<span class="${t.good ? 'plus' : 'minus'}">${t.text}</span>`).join('<br>');
        const full = w && !H.canBuy(o) && H.coins >= o.price && !o.sold;
        return `<div class="tile offer" style="border-color:${TIER_COLOR[o.t]}">${o.sold ? '<b class="sold">Gekauft</b>' : `<i class="icon">${w ? wpic(o.k) : `<span class="emo">${o.item.icon}</span>`}</i><b style="color:${TIER_COLOR[o.t]}">${name}</b><small>${info}</small>
          ${btn(full ? 'Kein Platz' : `◆ ${o.price}`, () => { if (H.buy(i)) { sound('chest'); picked = -1; } refresh(); }, 'go', !H.canBuy(o))}${btn(o.locked ? '🔒 gemerkt' : '🔓 merken', () => { o.locked = !o.locked; sound('click', .3); refresh(); }, 'link')}`}</div>`;
      };
      const slot = i => { const w = H.weapons[i]; return w ? btn(`${wpic(w.k, 28)}<small>${TIER_NAME[w.t]}</small>`, () => { picked = picked === i ? -1 : i; refresh(); }, `slot t${w.t} ${picked === i ? 'on' : ''} ${H.canCombine(i) ? 'merge' : ''}`) : '<span class="slot empty"></span>'; };
      const w = H.weapons[picked];
      return `<h2>Laden</h2><p class="how">Kaufe Waffen und Gegenstände mit Splittern ◆. Zwei gleiche Waffen kannst du zu einer stärkeren verschmelzen.</p>
        <p class="shopbar">Welle ${H.wave} von ${WAVES} geschafft · ${shard(H.coins)}</p>
        <div class="grid">${s.offers.map(offer).join('')}</div>
        ${btn(`🎲 Neue Angebote · ◆ ${H.rerollCost()}`, () => { if (H.reroll()) sound('click'); refresh(); }, 'wide violet', H.coins < H.rerollCost())}
        <h3>Deine Waffen ${H.weapons.length}/${SLOTS}</h3><div class="slots">${Array.from({ length: SLOTS }, (_, i) => slot(i)).join('')}</div>
        ${w ? `<div class="detail center"><b>${WEAPONS[w.k].name} ${TIER_NAME[w.t]}</b><small>${WEAPONS[w.k].info}</small>${H.canCombine(picked) ? btn('✨ Verschmelzen', () => { if (H.combine(picked)) { picked = -1; sound('level'); } refresh(); }, 'go') : ''}${H.weapons.length > 1 ? btn(`Verkaufen · ◆ ${H.sellValue(picked)}`, () => { if (H.sell(picked)) { picked = -1; sound('gold'); } refresh(); }, 'buy') : ''}</div>` : '<p class="hint">Tippe auf eine Waffe zum Verschmelzen oder Verkaufen. Gelber Rand = verschmelzbar.</p>'}
        ${H.items.length ? `<p class="items_">${H.items.map(x => `<span title="${x.name}">${x.icon}</span>`).join('')}</p>` : ''}${statLine(H) ? `<p class="hint">${statLine(H)}</p>` : ''}
        ${btn(H.wave + 1 === WAVES ? '⚔️ Zum Boss!' : `▶ Welle ${H.wave + 1} starten`, () => { close(); H.nextWave(); hud(); }, 'wide go start')}`;
    }, true);
  }
  return { level, shop };
}
