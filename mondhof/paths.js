// Wege aus den Kacheln des Grafikpakets: jede 16er-Zelle wird aus vier Vierteln passend zu den Nachbarn gesetzt
export function cells(rects) { // [spalte, zeile, breite, höhe]
  const s = new Set();
  for (const [x, y, w, h] of rects) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) s.add((x + i) + ',' + (y + j));
  return s;
}
export function drawPath(g, floor, set, [ox, oy]) {
  const has = (x, y) => set.has(x + ',' + y);
  for (const key of set) {
    const [x, y] = key.split(',').map(Number);
    for (let q = 0; q < 4; q++) {
      const qx = q & 1, qy = q >> 1, side = has(x + (qx ? 1 : -1), y), end = has(x, y + (qy ? 1 : -1));
      const tx = side ? 1 : qx * 2, ty = end ? 1 : qy * 2;
      g.drawImage(floor, (ox + tx) * 16 + qx * 8, (oy + ty) * 16 + qy * 8, 8, 8, x * 16 + qx * 8, y * 16 + qy * 8, 8, 8);
    }
  }
}

// Nie hinter Häuser laufen: Gebäude sind fest, der Umweg führt über die Straße in der Mitte
export function walkAround(walk, hero, boxes, x, y, then, road = 96) {
  const inside = (px, py) => boxes.find(([x0, y0, x1, y1]) => px > x0 && px < x1 && py > y0 && py < y1);
  const clear = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3); for (let i = 1; i <= n; i++) if (inside(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false; return true; };
  for (let box; (box = inside(x, y));) y = box[3] + 6;
  if (clear(hero.x, hero.y, x, y)) return walk(x, y, then);
  if (!clear(road, y, x, y)) x = road;
  walk(road, hero.y, () => walk(road, y, () => walk(x, y, then)));
}
