// Entdeckungsgebiete: zwei je Welt, nur zum Erkunden, mit eigenen Funden und Mondlingen
// base = Welt (Werkzeug und Stärke), boss = erst nach dem Boss dieser Welt
export const AREAS = {
  kirschhain: { name: 'Kirschhain', base: 0, floor: [11, 5], alt: [[12, 5], [13, 5]], water: [0, 0], tint: null,
    find: { id: 'bluete', name: 'Kirschblüte', tile: [3, 11] }, nodes: [['holz', [14, 0], 2, 9], ['kraut', [0, 11], 1, 8]], deco: [[3, 11], [6, 11], [1, 11]], pets: ['herzel'] },
  bambuswald: { name: 'Bambusdschungel', base: 0, boss: true, floor: [11, 12], alt: [[12, 12], [13, 12]], water: [0, 6], tint: '#0a4a3022',
    find: { id: 'bambus', name: 'Jadebambus', tile: [10, 8] }, nodes: [['holz', [2, 0], 2, 8], ['kraut', [6, 10], 1, 10]], deco: [[10, 10], [8, 10], [9, 11]], pets: ['bambi', 'herzel'] },
  pilzmoor: { name: 'Pilzmoor', base: 1, floor: [11, 19], alt: [[12, 19], [13, 19]], water: [13, 6], tint: '#3a105a30',
    find: { id: 'moorperle', name: 'Moorperle', tile: [2, 15] }, nodes: [['holz', [4, 0], 2, 7], ['kraut', [13, 11], 1, 9], ['kupfer', [4, 16], 1, 4]], deco: [[8, 11], [13, 12], [12, 11]], pets: ['blob'] },
  kristallgrotte: { name: 'Kristallgrotte', base: 1, boss: true, floor: [11, 19], alt: [[12, 19], [13, 19]], water: [13, 6], tint: '#0a1038a0', glow: true,
    find: { id: 'prisma', name: 'Prismastein', tile: [3, 15] }, nodes: [['stein', [13, 8], 2, 7], ['silber', [4, 14], 1, 5], ['kupfer', [4, 16], 1, 6]], deco: [[1, 14], [2, 14], [3, 14]], pets: ['laterni', 'blob'] },
  strand: { name: 'Korallenstrand', base: 2, floor: [0, 5], alt: [[1, 5], [2, 5]], water: [0, 0], sea: true, tint: null,
    find: { id: 'muschel', name: 'Perlmuschel', tile: [1, 15] }, nodes: [['holz', [4, 0], 2, 5], ['stein', [16, 8], 2, 6], ['eis', [1, 14], 1, 5]], deco: [[15, 18], [16, 18], [17, 18], [12, 11], [13, 11]], pets: ['sandschlange'] },
  gletscher: { name: 'Gletschergrund', base: 2, boss: true, floor: [0, 19], alt: [[1, 19], [2, 19]], water: [13, 0], tint: '#2060c028',
    find: { id: 'sternschnee', name: 'Sternenschnee', tile: [1, 14] }, nodes: [['eis', [1, 14], 1, 10], ['silber', [4, 14], 1, 7], ['holz', [10, 0], 2, 5]], deco: [[5, 12], [10, 12], [4, 12]], pets: ['frostflamme', 'sandschlange'] },
  aschewald: { name: 'Aschewald', base: 3, floor: [11, 19], alt: [[12, 19], [13, 19]], water: [13, 6], tint: '#80200830',
    find: { id: 'feder', name: 'Phönixfeder', tile: [0, 15] }, nodes: [['holz', [4, 0], 2, 11], ['glut', [0, 14], 1, 7], ['obsidian', [6, 14], 1, 5]], deco: [[7, 13], [12, 11], [12, 12]], pets: ['glutauge'] },
  sternengarten: { name: 'Sternengarten', base: 3, boss: true, floor: [11, 5], alt: [[12, 5], [13, 5]], water: [13, 0], tint: '#1a0a50a8', glow: true,
    find: { id: 'sternstaub', name: 'Sternstaub', tile: [2, 14] }, nodes: [['holz', [14, 0], 2, 6], ['glut', [0, 14], 1, 6], ['kristall_erz', [2, 14], 1, 0], ['silber', [4, 14], 1, 8]], deco: [[0, 14], [3, 11], [2, 14]], pets: ['nachtnatter', 'glutauge'] },
};
AREAS.sternengarten.nodes = AREAS.sternengarten.nodes.filter(n => n[3]);
export const open = (S, id) => { const a = AREAS[id]; return (a.base === 0 || S.cleared[a.base - 1] > 0) && (!a.boss || S.cleared[a.base] > 0); };
export const why = (S, id, regions) => { const a = AREAS[id]; return `Besiege zuerst ${regions[a.boss ? a.base : a.base - 1].bossName}`; };
// Expeditionsbuch: Funde abliefern, jede Stufe stärkt dich dauerhaft – ohne Ende
export const stageOf = (S, id) => S.book?.[id] || 0;
export const stages = S => Object.values(S.book || {}).reduce((a, b) => a + b, 0);
export const need = (S, id) => 8 + 6 * stageOf(S, id);
export const reward = (S, id) => ({ hp: 4, gold: 60 + 40 * stageOf(S, id) + 50 * AREAS[id].base, stones: 3 });
export function hand(S, id) {
  const a = AREAS[id], n = need(S, id);
  if (S.mats[a.find.id] < n) return null;
  const r = reward(S, id);
  S.mats[a.find.id] -= n; S.gold += r.gold; S.stones += r.stones; (S.book ||= {})[id] = stageOf(S, id) + 1;
  return r;
}
