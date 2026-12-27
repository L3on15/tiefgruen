// Die Wildlande: eine große Welt aus 16 Zonen, die ineinander übergehen
import { REGIONS } from './rules.js';
import { AREAS, open as areaOpen } from './areas.js';
import * as M from './pets.js';
export const ZONE = 30 * 16, GRID = 4, SIZE = ZONE * GRID;
// unten beginnt es leicht, oben wird es gefährlich
const PLAN = [['r6', 'a:sternengarten', 'a:aschewald', 'r5'], ['r3', 'a:gletscher', 'r4', 'a:strand'], ['a:kristallgrotte', 'r2', 'a:pilzmoor', 'r1'], ['a:bambuswald', 'r0', 'wiese', 'a:kirschhain']];
export const ZONES = PLAN.flatMap((row, y) => row.map((key, x) => {
  const id = key.startsWith('a:') ? key.slice(2) : null, A = id ? AREAS[id] : null, base = A ? A.base : key === 'wiese' ? 0 : +key.slice(1);
  return { key, i: y * GRID + x, x: x * ZONE, y: y * ZONE, base, area: id, A, name: A ? A.name : key === 'wiese' ? 'Heimwiese' : REGIONS[base].name };
}));
export const START = ZONES.find(z => z.key === 'wiese');
export const zoneAt = (px, py) => ZONES[Math.max(0, Math.min(GRID - 1, py / ZONE | 0)) * GRID + Math.max(0, Math.min(GRID - 1, px / ZONE | 0))];
export const zoneOpen = (S, z) => z.area ? areaOpen(S, z.area) : z.base === 0 || S.cleared[z.base - 1] > 0;
// Wer in einer Zone lebt: die bekannten, dazu Tiere und ganz selten Sternen-Mondlinge
export function creature(z, rnd = Math.random) {
  const animals = Object.values(M.SPECIES).filter(s => s.zone && !s.star && s.region === Math.min(3, z.base)), stars = Object.values(M.SPECIES).filter(s => s.star && s.region <= z.base);
  if (stars.length && rnd() < .06) return { id: stars[rnd() * stars.length | 0].id, shiny: false };
  if (animals.length && rnd() < .55) return { id: animals[rnd() * animals.length | 0].id, shiny: rnd() < .05 };
  return z.A ? { id: z.A.pets[rnd() * z.A.pets.length | 0], shiny: rnd() < .06 } : M.wildFor(z.base, rnd);
}
// Reittiere: schneller unterwegs
export const MOUNTS = ['fohli', 'wuffel', 'muhli', 'hauer', 'mauzi', 'moosgrimm', 'goldpranke', 'sturmfuerst', 'glutschwinge', 'drako', 'biest'];
export const mounts = S => MOUNTS.filter(id => S.pets[id]);
