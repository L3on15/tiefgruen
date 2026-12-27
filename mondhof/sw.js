// Mondhof ohne Internet: beim ersten Start wird alles gespeichert.
// Online kommt der Code frisch aus dem Netz (damit Updates ankommen), Bilder und Töne aus dem Speicher.
const C = 'mondhof-v16';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'rules.js', 'pets.js', 'hunt.js', 'game.js', 'areas.js', 'a/m_Snake2.png', 'a/m_Snake4.png', 'a/m_Slime2.png', 'a/m_Slime4.png', 'a/m_Bamboo.png', 'a/m_BambooYellow.png', 'a/m_Flam2.png', 'a/m_HeartGreen.png', 'a/m_HeartRed.png', 'a/m_LanternGreen.png', 'a/m_LanternRed.png', 'paths.js', 'a/Water.png', 'more.js', 'more-ui.js', 'town.js', 'town-ui.js', 'a/n_OldMan.png', 'a/n_OldWoman.png', 'a/n_Villager.png', 'a/n_Hunter.png', 'a/m_Moosgrimm.png', 'a/m_Goldpranke.png', 'a/m_Sturmfuerst.png', 'a/m_Glutschwinge.png', 'backup.js', 'furniture.js', 'battle.js', 'a/pickaxe.png', 'world.js', 'scenes.js', '../nunito.woff2', '../nunito-bold.woff2', '../fraunces.woff2', 'a/Field.png', 'a/Floor.png', 'a/House.png', 'a/Nature.png', 'a/b_flam.png', 'a/b_frog.png', 'a/b_racoon.png', 'a/b_spirit.png', 'a/chest.png', 'a/coin.png', 'a/fx_flam.png', 'a/fx_ice.png', 'a/fx_slash.png', 'a/fx_smoke.png', 'a/fx_thunder.png', 'a/hero.png', 'a/i_Honey.png', 'a/i_Noodle.png', 'a/i_Onigiri.png', 'a/i_Seed1.png', 'a/i_Sushi.png', 'a/i_TeaLeaf.png', 'a/m_Axolot.png', 'a/m_AxolotBlue.png', 'a/m_Beast.png', 'a/m_Beast2.png', 'a/m_Butterfly.png', 'a/m_ButterflyBlue.png', 'a/m_Cyclope.png', 'a/m_Cyclope2.png', 'a/m_Dragon.png', 'a/m_DragonYellow.png', 'a/m_Eye.png', 'a/m_Eye2.png', 'a/m_Fish.png', 'a/m_FishRed.png', 'a/m_Flam.png', 'a/m_GoldRacoon.png', 'a/m_KappaGreen.png', 'a/m_KappaRed.png', 'a/m_Larva.png', 'a/m_Larva2.png', 'a/m_Lizard.png', 'a/m_Lizard2.png', 'a/m_Mole.png', 'a/m_Mole2.png', 'a/m_Mollusc.png', 'a/m_Mollusc2.png', 'a/m_Mouse.png', 'a/m_MouseBlack.png', 'a/m_Mushroom.png', 'a/m_Mushroom2.png', 'a/m_Octopus.png', 'a/m_Octopus2.png', 'a/m_Owl.png', 'a/m_Owl2.png', 'a/m_Racoon.png', 'a/m_Reptile.png', 'a/m_Reptile2.png', 'a/m_Skull.png', 'a/m_SkullBlue.png', 'a/m_Slime.png', 'a/m_Slime3.png', 'a/m_Snake.png', 'a/m_Snake3.png', 'a/m_SpiderRed.png', 'a/m_SpiderYellow.png', 'a/m_Spirit.png', 'a/m_Spirit2.png', 'a/p_EnergyBall.png', 'a/p_Fireball.png', 'a/p_IceSpike.png', 'a/p_Kunai.png', 's/boom.mp3', 's/boss.mp3', 's/chest.mp3', 's/click.mp3', 's/coin.mp3', 's/dark.mp3', 's/farm.mp3', 's/fire.mp3', 's/gold.mp3', 's/hit.mp3', 's/hunt.mp3', 's/hurt.mp3', 's/ice.mp3', 's/kill.mp3', 's/level.mp3', 's/over.mp3', 's/plant.mp3', 's/slash.mp3', 's/water.mp3', 's/win.mp3', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('mondhof') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));

async function answer(req) {
  const c = await caches.open(C), media = /\.(png|mp3|woff2)$/.test(new URL(req.url).pathname);
  let res = media ? await c.match(req.url, { ignoreSearch: true }) : null;
  if (!res) {
    try { res = await fetch(req.url, { cache: 'no-cache' }); if (res.status === 200) c.put(req.url, res.clone()); }
    catch (err) { res = await c.match(req.url, { ignoreSearch: true }); if (!res) throw err; }
  }
  // Das iPhone fragt Musik stückweise an und erwartet genau das Stück
  const range = req.headers.get('range')?.match(/bytes=(\d+)-(\d*)/);
  if (!range || res.status !== 200) return res;
  const data = await res.arrayBuffer(), from = +range[1], to = range[2] ? Math.min(+range[2], data.byteLength - 1) : data.byteLength - 1;
  return new Response(data.slice(from, to + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${data.byteLength}`, 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith(self.location.origin)) e.respondWith(answer(e.request)); });
