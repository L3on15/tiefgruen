// Besondere Orte auf den Erkundungskarten: Ruinen, Höhlen, Wanderer, Schreine und vergrabene Schätze
import * as W from './world.js';
import { MEALS } from './rules.js';
import * as XT from './extras.js';

const PEOPLE = [['n_OldMan', 'Wanderer Bo'], ['n_OldWoman', 'Sammlerin Ute'], ['n_Hunter', 'Spurenleser Kai'], ['n_Villager', 'Händlerin Pia']];
export function makePlaces(spot, region, areaFind, rnd = Math.random) {
  const list = [], add = (k, r, extra = {}) => { const p = spot(r); if (p) list.push({ k, x: p.x, y: p.y, done: false, ...extra }); };
  add('ruine', 40, { v: rnd() * 2 | 0 }); add('ruine', 40, { v: rnd() * 2 | 0 }); add('hoehle', 40); add('schrein', 24);
  const who = PEOPLE[rnd() * PEOPLE.length | 0], mats = Object.keys(W.MATS).filter(k => W.MATS[k].region === region && !W.MATS[k].fish), want = areaFind || mats[rnd() * mats.length | 0];
  add('wanderer', 20, { who, want, n: 3 + (rnd() * 4 | 0) });
  for (let i = 0; i < 4; i++) add('schatz', 12, { found: false });
  return list;
}
export const NAMES = { ruine: 'Ruine', hoehle: 'Höhle', schrein: 'Schrein', wanderer: 'Wanderer', schatz: 'Schatz' };
export function draw(c, p, hero, now) {
  const { g, img, sprite, shadow, text } = c;
  if (p.k === 'meteor') { if (p.done) return; shadow(p.x, p.y + 5, 9); g.fillStyle = '#3a2a4a'; g.fillRect(p.x - 7, p.y - 6, 14, 11); g.fillStyle = '#c060ff'; g.fillRect(p.x - 4, p.y - 4, 5, 4); g.fillStyle = '#ffd86a'; g.fillRect(p.x + 2, p.y, 3, 3); if ((now * 4 + p.x | 0) % 3 === 0) text('✦', p.x + 6, p.y - 8, '#fff6a0', 8); return text('Meteor', p.x, p.y - 12, '#e0b8ff', 6); }
  if (p.k === 'ruine') { const [sx, w] = p.v ? [11, 3] : [0, 4]; g.globalAlpha = p.done ? .6 : 1; g.drawImage(img.Ruins, sx * 16, 0, w * 16, 48, p.x - w * 8, p.y - 34, w * 16, 48); g.globalAlpha = 1; }
  else if (p.k === 'hoehle') { g.drawImage(img.Nature, 17 * 16, 14 * 16, 64, 48, p.x - 32, p.y - 34, 64, 48); g.fillStyle = '#141b1b'; for (const [w, y] of [[10, 24], [16, 27], [20, 31], [22, 36]]) g.fillRect(p.x - 2 - w / 2, p.y - 34 + y, w, 46 - y); }
  else if (p.k === 'schrein') { g.drawImage(img.House, 3 * 16, 15 * 16, 32, 32, p.x - 16, p.y - 22, 32, 32); if (!p.done && (now * 3 | 0) % 2) { g.fillStyle = '#bfe8ff'; g.fillRect(p.x - 1, p.y - 30, 2, 2); } }
  else if (p.k === 'wanderer') { shadow(p.x, p.y + 6, 6); sprite(p.who[0], 0, 0, 16, 16, p.x, p.y); if (!p.done) text('!', p.x, p.y - 20, '#ffe27a', 10); }
  else { // Schatz: erst aus der Nähe zu sehen
    if (!p.found && Math.hypot(hero.x - p.x, hero.y - p.y) < 70) p.found = true;
    if (p.found && !p.done) { g.fillStyle = '#6a4428'; g.fillRect(p.x - 5, p.y - 1, 10, 4); g.fillRect(p.x - 3, p.y - 3, 6, 2); if ((now * 4 | 0) % 2) text('✦', p.x, p.y - 8, '#ffe27a', 8); }
    return;
  }
  if (!p.done) text(p.k === 'wanderer' ? p.who[1] : NAMES[p.k], p.x, p.y - (p.k === 'wanderer' ? 12 : p.k === 'schrein' ? 34 : 42), '#fff', 6);
}
// Jeder neue Ort zählt; alle zehn gibt es einen Meisterkristall
function count(S, out) { S.stats.places = (S.stats.places || 0) + 1; if (S.stats.places % 10 === 0) { S.crystals = (S.crystals || 0) + 1; out.bonus = `${S.stats.places} Orte entdeckt: +1 Meisterkristall!`; } return out; }
// Gibt zurück, was passiert; null = nichts mehr zu holen
export function use(S, p, region, rnd = Math.random) {
  if (p.done) return null;
  const mats = Object.keys(W.MATS).filter(k => W.MATS[k].region === region && !W.MATS[k].fish), some = () => mats[rnd() * mats.length | 0];
  if (p.k === 'hoehle') return { cave: true };
  if (p.k === 'meteor') { p.done = true; const n = 2 + (rnd() * 3 | 0); S.ore = (S.ore || 0) + n; const gold = 40 + 20 * region; S.gold += gold; return { text: `Meteor: +${n} Mondstaub, +${gold} Gold` }; }
  if (p.k === 'wanderer') {
    if (S.mats[p.want] < p.n) return { text: `${p.who[1]}: „Bring mir ${p.n}× ${W.MATS[p.want].name}.“ Du hast ${S.mats[p.want]}.` };
    const gold = 60 + 45 * region + 12 * p.n; S.mats[p.want] -= p.n; S.gold += gold; S.stones += 2; p.done = true;
    return count(S, { text: `${p.who[1]} dankt dir: +${gold} Gold, +2 Fangsteine` });
  }
  p.done = true;
  if (p.k === 'schrein') { const keys = Object.keys(MEALS), k = keys[rnd() * keys.length | 0]; S.meal = k; return count(S, { text: `Der Schrein stärkt dich für die nächste Jagd: ${MEALS[k].name}` }); }
  if (p.k === 'ruine') {
    const m = some(), n = 4 + (rnd() * 4 | 0), gold = 30 + 25 * region; S.mats[m] += n; S.gold += gold;
    const it = rnd() < .3 ? XT.drop(S, region, 0, rnd) : null;
    return count(S, { text: `In der Ruine: ${n}× ${W.MATS[m].name}, ${gold} Gold${it ? ` und ${XT.RARITY[it.rar].name}: ${it.name}` : ''}`, ambush: rnd() < .35 });
  }
  const gold = 50 + 40 * region; S.gold += gold;
  if (rnd() < .12) { S.crystals = (S.crystals || 0) + 1; return count(S, { text: `Vergraben: ${gold} Gold und ein Meisterkristall!` }); }
  const m = some(); S.mats[m] += 3;
  return count(S, { text: `Vergraben: ${gold} Gold, 3× ${W.MATS[m].name}` });
}
