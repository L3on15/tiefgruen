// Eigene Symbole im gleichen Stil: dunkle Kontur, zwei Töne
const s = body => `<svg class="ic" viewBox="0 0 32 32" stroke="#14100c" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
export const ICON = {
  leben: s(p('M16 28C4 19 3 14 3 10a6.5 6.5 0 0 1 13-2 6.5 6.5 0 0 1 13 2c0 4-1 9-13 18z', '#e8485a') + p('M7 9a3 3 0 0 1 4-2', '#ffb0b8')),
  wasser: s(p('M12 4h8v4l3 4v15a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V12l3-4z', '#bfe6f5') + p('M10 17h12v9H10z', '#3fa7d6') + p('M12 3h8v3h-8z', '#2f6f95')),
  essen: s(p('M7 7h18v19c0 4-18 4-18 0z', '#c9cdd2') + p('M7 12h18v10H7z', '#d9642f') + `<ellipse cx="16" cy="7" rx="9" ry="3" fill="#e8ebee"/>` + p('M16 14l3 3-3 3-3-3z', '#f6d58b')),
  holz: s(p('M4 19l17-11 7 8-17 11z', '#a96f3d') + `<ellipse cx="7.6" cy="23" rx="4.2" ry="5" transform="rotate(-38 7.6 23)" fill="#e3b97c"/><ellipse cx="7.6" cy="23" rx="1.6" ry="2" transform="rotate(-38 7.6 23)" fill="none"/>` + p('M15 13l8 8', 'none')),
  metall: s(p('M4 22l5-9h14l5 9z', '#aab4c0') + p('M4 22h24v5H4z', '#6f7b89') + p('M9 13l3-6h9l2 6z', '#d3dae2')),
  stoff: s(p('M5 9c6-4 16 4 22 0v16c-6 4-16-4-22 0z', '#c65b6b') + p('M5 15c6-4 16 4 22 0', 'none') + p('M5 20c6-4 16 4 22 0', 'none')),
  teile: s(p('M14 3h4l1 4 3 1 4-2 3 3-2 4 1 3 4 1v4l-4 1-1 3 2 3-3 3-3-2-3 1-1 4h-4l-1-4-3-1-3 2-3-3 2-3-1-3-4-1v-4l4-1 1-3-2-4 3-3 4 2 3-1z', '#e0a63a') + `<circle cx="16" cy="17" r="4.5" fill="#3a2e1c"/>`),
  dreck: s(p('M12 4h8v4l3 4v15a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V12l3-4z', '#cfc9b4') + p('M10 17h12v9H10z', '#8a6a3c') + p('M12 3h8v3h-8z', '#5a4a30')),
  saat: s(p('M8 12h16l2 15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z', '#c9a36b') + p('M11 7l5 5 5-5z', '#a5834f') + p('M16 24c-5 0-5-6-5-6s5 0 5 6zm0 0c0-7 6-7 6-7s0 7-6 7z', '#5fae3f')),
  durst: s(p('M16 3c6 9 9 13 9 17a9 9 0 0 1-18 0c0-4 3-8 9-17z', '#3fa7d6')), hunger: s(p('M8 3v9a4 4 0 0 0 3 4v13h3V16a4 4 0 0 0 3-4V3h-2v8h-1.5V3h-2v8H10V3zM23 3c-4 2-5 8-4 14h3v12h3V3z', '#f29a3a')),
  schutz: s(p('M16 3l11 4v9c0 7-5 11-11 13C10 27 5 23 5 16V7z', '#a987f0') + p('M16 8l6 2v6c0 4-3 6-6 8z', '#d6c4ff')),
  rucksack: s(p('M11 8V6a5 5 0 0 1 10 0v2', 'none') + p('M7 13a7 7 0 0 1 7-6h4a7 7 0 0 1 7 6v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z', '#6d8a4e') + p('M11 19h10v7H11z', '#8aa867')),
  bauen: s(p('M5 27l13-13 3 3L8 30z', '#b07a45') + p('M13 8l6-5 10 10-5 6-3-3-2 1-5-5 1-2z', '#aab4c0')),
  heim: s(p('M3 16L16 5l13 11h-4v12H7V16z', '#e0a63a') + p('M13 28v-8h6v8z', '#3a2e1c')),
  ziel: s(`<circle cx="16" cy="16" r="12" fill="#e8583a"/><circle cx="16" cy="16" r="7" fill="#f6efe0"/><circle cx="16" cy="16" r="2.5" fill="#e8583a"/>`),
};
