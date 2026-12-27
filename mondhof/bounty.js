// Kopfgeldjagd (drei Spuren führen zum Ziel) und der Begleiter: Regeln und Fenster
import * as M from './pets.js';
import * as WL from './wildlands.js';
import * as XT from './extras.js';
import { MATS } from './world.js';

const NICK = ['Narbenauge', 'Der Nimmersatt', 'Alte Glut', 'Krummzahn', 'Die Flüsterin', 'Eisenpelz', 'Der Mondräuber', 'Silberklaue', 'Der Sumpfschreck', 'Donnerschweif'];
const pickOf = (a, rnd) => a[rnd() * a.length | 0];
// Drei Steckbriefe, bis einer angenommen oder erledigt ist
export function offers(S, rnd = Math.random) {
  if (S.offers?.length) return S.offers;
  const zones = WL.ZONES.filter(z => WL.zoneOpen(S, z));
  return S.offers = [0, 1, 2].map(i => {
    const zone = pickOf(zones, rnd), c = WL.creature(zone, rnd);
    return { id: c.id, name: pickOf(NICK, rnd), tier: 1 + i, zones: [pickOf(zones, rnd).key, pickOf(zones, rnd).key, zone.key], stage: 0 };
  });
}
export function accept(S, i) { if (S.bounty || !S.offers?.[i]) return false; S.bounty = S.offers[i]; S.offers = null; return true; }
export const zoneOf = b => WL.ZONES.find(z => z.key === b.zones[Math.min(b.stage, 2)]);
export const prize = b => ({ gold: 250 * b.tier + 150 * zoneOf(b).base, ore: 3 * b.tier });
// Der Gesuchte ist zäher als seine Artgenossen
export function toughen(B, b) { const f = B.foes[0]; f.max = f.hp = Math.round(f.max * (1.4 + .5 * b.tier)); f.atk = Math.round(f.atk * (1 + .08 * b.tier)); }
export function claim(S, rnd = Math.random) {
  const b = S.bounty; if (!b) return null;
  const p = prize(b); S.gold += p.gold; S.ore = (S.ore || 0) + p.ore; const item = XT.drop(S, b.tier * 2 + zoneOf(b).base, .12 * b.tier, rnd);
  S.bounty = null; S.bounties = (S.bounties || 0) + 1; return { ...p, item, name: b.name };
}

// ---------- Begleiter ----------
export const BOND = 10;
export const bondOf = (S, id = S.buddy) => S.bond?.[id]?.n || 0;
export const helpChance = S => S.buddy ? .15 + bondOf(S) * .03 : 0;
export function pet(S) {
  if (!S.buddy) return false; S.bond ||= {}; const b = S.bond[S.buddy] ||= { n: 0, day: 0 };
  if (b.day === S.day || b.n >= BOND) return false; b.n++; b.day = S.day; return true;
}
// Was der Begleiter unterwegs aufstöbert
export function sniff(S, region, rnd = Math.random) {
  if (rnd() >= .25 + bondOf(S) * .03) return null;
  if (rnd() < .5) { const g = 8 + region * 8 + (rnd() * 10 | 0); S.gold += g; return `+${g} Gold`; }
  const k = pickOf(Object.keys(MATS).filter(k => MATS[k].region === region && !MATS[k].fish), rnd) || 'holz', n = 1 + (rnd() * 2 | 0);
  S.mats[k] = (S.mats[k] || 0) + n; return `+${n} ${MATS[k].name}`;
}

export function initBounty({ S, open, close, btn, row, refresh, save, hud, sound, toast, coin, mpic, roam }) {
  const nameOf = id => M.SPECIES[id].names[0];
  const tag = e => `<u style="background:${M.TYPES[e].color};color:#1a1018">${M.TYPES[e].name}</u>`;
  function board() {
    open(() => {
      const b = S.bounty;
      const card = (o, foot) => `<div class="detail center"><div>${mpic(o.id, 10, 56)}</div><b>„${o.name}“ ${'⭐'.repeat(o.tier)}</b><small>${nameOf(o.id)} ${tag(M.SPECIES[o.id].type)}</small><small>Lohn: ${prize(o).gold} ${coin()}, ${prize(o).ore} Mondstaub und Ausrüstung</small>${foot}</div>`;
      return `<h2>Kopfgeldjagd</h2><p class="hint">Erledigt: ${S.bounties || 0}. Folge drei Spuren 🎯 durch die Wildlande, dann stellst du das Ziel. Besiegen oder fangen zählt.</p>${b
        ? card(b, `<small>${b.stage < 3 ? `Spur ${b.stage + 1} von 3 in: <b>${zoneOf(b).name}</b>` : `Lauert in: <b>${zoneOf(b).name}</b>`}</small>${btn('In die Wildlande', roam, 'go')}${btn('Aufgeben', () => { S.bounty = null; save(); refresh(); }, 'link')}`)
        : offers(S).map((o, i) => card(o, `<small>Erste Spur: ${zoneOf(o).name}</small>${btn('Annehmen', () => { accept(S, i); save(); sound('click'); refresh(); }, 'go')}`)).join('')}`;
    });
  }
  function buddy() {
    open(() => {
      const own = Object.keys(S.pets).sort((a, b) => (b === S.buddy) - (a === S.buddy) || S.pets[b].lvl - S.pets[a].lvl), id = S.buddy && S.pets[S.buddy] ? S.buddy : null;
      return `<h2>Begleiter</h2><p class="hint">Er läuft auf dem Hof und in der Wildnis mit, stöbert Funde auf und hilft beim Abbauen. Einmal am Tag streicheln stärkt eure Bindung.</p>
        ${id ? `<div class="detail center"><div>${mpic(id, S.pets[id].lvl, 72)}</div><b>${M.petName(id, S.pets[id].lvl)}</b><big>${'❤'.repeat(Math.ceil(bondOf(S) / 2))}${'♡'.repeat(5 - Math.ceil(bondOf(S) / 2))}</big><small>Bindung ${bondOf(S)}/${BOND} · hilft beim Abbauen zu ${Math.round(helpChance(S) * 100)} %</small>${btn(S.bond?.[id]?.day === S.day ? 'Heute schon gestreichelt' : '🤚 Streicheln', () => { if (pet(S)) { save(); sound('level', .4); toast(`${M.petName(id, S.pets[id].lvl)} freut sich!`); } refresh(); }, 'go', S.bond?.[id]?.day === S.day || bondOf(S) >= BOND)}${btn('Hier lassen', () => { S.buddy = null; save(); refresh(); }, 'link')}</div>` : ''}
        ${own.filter(k => k !== id).map(k => row(mpic(k, S.pets[k].lvl, 40), M.petName(k, S.pets[k].lvl), `Stufe ${S.pets[k].lvl}${bondOf(S, k) ? ` · Bindung ${bondOf(S, k)}` : ''}`, btn('Mitnehmen', () => { S.buddy = k; save(); sound('click'); refresh(); }, 'buy'))).join('') || (id ? '' : '<p>Fange zuerst einen Mondling.</p>')}`;
    });
  }
  return { board, buddy };
}
