// Alles, was es in der Jagd zu kaufen und zu steigern gibt: Werte, Waffen, Gegenstände, Turm-Mondlinge
export const STATS = { hp: 'Leben', dmg: '% Schaden', aspd: '% Angriffstempo', crit: '% Volltreffer', critd: '% Volltreffer-Schaden', range: '% Reichweite', move: '% Lauftempo', armor: 'Rüstung', dodge: '% Ausweichen', regen: 'Erholung', leech: '% Lebensraub', turret: '% Turmstärke', pierce: 'Durchschlag', thorns: 'Dornen', boom: '% Explosion beim Sieg', harvest: '% Ernte', interest: '% Zinsen', discount: '% Rabatt', luck: 'Glück', magnet: '% Sammelradius' };
export const STAT_ICON = { hp: 'hp', dmg: 'dmg', aspd: 'aspd', crit: 'crit', critd: 'crit', range: 'range', move: 'move', armor: 'armor', dodge: 'move', regen: 'regen', leech: 'leech', turret: 'range', pierce: 'dmg', thorns: 'armor', boom: 'dmg', harvest: 'harvest', interest: 'shard', discount: 'shard', luck: 'luck', magnet: 'magnet' };
export const UPGRADES = [['hp', 12], ['dmg', 8], ['aspd', 8], ['crit', 4], ['critd', 20], ['range', 12], ['move', 6], ['armor', 2], ['dodge', 4], ['regen', 2], ['leech', 3], ['turret', 15], ['harvest', 12], ['luck', 8], ['magnet', 30]];

// Jeder Gegenstand hat Stärken, die meisten auch einen Haken
const it = (name, icon, tier, fx, max) => ({ name, icon, tier, fx, max });
export const ITEMS = [
  it('Kräuterbeutel', 'it_saat', 1, { regen: 3, dmg: -3 }), it('Schleifstein', 't_hammer', 1, { dmg: 10, move: -3 }), it('Garnelenspieß', 'it_garnele', 1, { move: 8, armor: -1 }),
  it('Holzschild', 't_helm', 1, { armor: 3, move: -4 }), it('Reisbällchen', 'it_onigiri', 1, { hp: 18, aspd: -3 }), it('Glückskeks', 'it_keks', 1, { luck: 15, dmg: -2 }),
  it('Sichel', 'it_stempel', 1, { harvest: 20, crit: -2 }), it('Lockruf', 'it_brief', 1, { magnet: 60, range: -4 }), it('Honigtopf', 'it_honey', 1, { regen: 2, hp: 8, move: -3 }),
  it('Fischfilet', 'it_fish', 1, { aspd: 7, hp: -4 }), it('Nussmischung', 'it_nut', 1, { crit: 4, critd: 10, dodge: -2 }), it('Milchkanne', 'it_milch', 1, { hp: 14 }),
  it('Schraubensatz', 't_pickaxe', 1, { turret: 20, dmg: -3 }), it('Dornenweste', 'it_r_pflanze', 1, { thorns: 8, armor: 1, aspd: -3 }), it('Sparschwein', 'it_topf', 1, { interest: 8, hp: -5 }),
  it('Sanduhr', 't_scroll', 2, { aspd: 15, dmg: -6 }), it('Adlerauge', 't_gem_gelb', 2, { crit: 9, range: 15, hp: -8 }), it('Blutfangzahn', 'it_herz', 2, { leech: 6, regen: -2 }),
  it('Riesengurt', 'it_beaf', 2, { hp: 40, move: -6 }), it('Zauberlinse', 't_gem_blau', 2, { range: 30, aspd: -4 }), it('Kriegstrommel', 'it_stempel', 2, { dmg: 18, armor: -2 }),
  it('Nebelumhang', 'it_wasser', 2, { dodge: 10, dmg: -5 }), it('Durchschlagspitze', 't_sword', 2, { pierce: 1, dmg: -4 }, 3), it('Pulverfass', 'it_r_feuer', 2, { boom: 15, range: -6 }),
  it('Handelsbrief', 'it_brief', 2, { discount: 8, luck: 6, dmg: -4 }, 3), it('Werkbank-Plan', 't_axe', 2, { turret: 35, move: -4 }), it('Sushiplatte', 'it_sushi', 2, { regen: 4, hp: 15, crit: -3 }),
  it('Igelpanzer', 'it_kraken', 2, { thorns: 20, armor: 3, move: -6 }), it('Nudelsuppe', 'it_noodle', 2, { hp: 25, regen: 2, aspd: -5 }), it('Teeblatt', 'it_tea', 2, { aspd: 10, move: 6, hp: -8 }),
  it('Mondkrone', 't_gem_gruen', 3, { dmg: 25, aspd: 10, hp: -20 }), it('Drachenei', 'it_ei', 3, { armor: 8, hp: 30, aspd: -8 }), it('Sturmschriftrolle', 'it_r_blitz', 3, { aspd: 28, move: 10, armor: -3 }),
  it('Vampirtrank', 'it_leben', 3, { leech: 12, dmg: 10, hp: -25 }), it('Scharfrichter', 't_gem_rot', 3, { crit: 12, critd: 60, range: -10 }), it('Meisterbauplan', 't_boot', 3, { turret: 60, pierce: 1, dmg: -10 }, 2),
  it('Splitterbombe', 'it_r_stein', 3, { boom: 35, dmg: 8, armor: -3 }), it('Schattenmantel', 'it_r_eis', 3, { dodge: 20, move: 8, hp: -20 }), it('Goldener Spieß', 'it_spiess', 3, { harvest: 40, interest: 10, luck: 20, dmg: -8 }),
  { name: 'Phönixfeder', icon: 't_heart', tier: 3, fx: {}, max: 1, note: 'Einmal pro Jagd: Du stehst mit halbem Leben wieder auf.' },
];
export const fxText = fx => Object.entries(fx).map(([k, v]) => ({ key: k, good: v > 0, text: `${v > 0 ? '+' : '−'}${Math.abs(v)} ${STATS[k]}` }));

// Turm-Mondlinge: stehen fest und kämpfen mit
export const TURRETS = {
  spore: { name: 'Sporenpilz', sprite: 'Mushroom', info: 'schießt auf den nächsten Gegner', cd: .8, dmg: 9, range: 95 },
  frost: { name: 'Frostschädel', sprite: 'SkullBlue', info: 'verlangsamt alle in seiner Nähe', cd: 1.2, dmg: 5, range: 55 },
  eule: { name: 'Blitzeule', sprite: 'Owl2', info: 'trifft weit entfernte Gegner hart', cd: 2.2, dmg: 34, range: 190 },
  glut: { name: 'Glutlaterne', sprite: 'LanternRed', info: 'wirft Feuer, das Gruppen trifft', cd: 2, dmg: 18, range: 110 },
  herz: { name: 'Heilherz', sprite: 'HeartGreen', info: 'heilt dich, wenn du nah stehst', cd: 1, dmg: 0, range: 45 },
};

// Bild je Waffe: [Datei, x, y, Breite, Höhe] und wohin die Spitze im Bild zeigt (Winkel)
export const WICON = { kunai: ['p_Kunai', 0, 0, 14, 5], klinge: ['fx_slash', 32, 0, 32, 32], feuer: ['p_Fireball', 0, 0, 16, 16], eis: ['fx_ice', 160, 0, 32, 32], blitz: ['fx_thunder', 40, 0, 20, 28], geist: ['p_EnergyBall', 0, 0, 16, 16],
  bogen: ['wp_bogen', 0, 0, 15, 7], stern: ['p_shuriken', 0, 0, 16, 16], kanone: ['p_rock', 0, 0, 16, 16], dorn: ['p_plant', 0, 0, 24, 20], speer: ['wp_speer', 0, 0, 7, 21], katana: ['wp_katana', 0, 0, 6, 14],
  axt: ['wp_axt', 0, 0, 11, 13], hammer: ['wp_hammer', 0, 0, 9, 16], keule: ['wp_keule', 0, 0, 8, 14], gabel: ['wp_gabel', 0, 0, 7, 16], peitsche: ['wp_peitsche', 0, 0, 9, 13], stab: ['wp_stab', 0, 0, 5, 18] };
// Nahkampfwaffen, die beim Schlag nach vorne schnellen
export const SHOOTERS = ['kunai', 'bogen', 'stern', 'kanone', 'dorn', 'feuer', 'eis', 'blitz', 'geist', 'stab'];
