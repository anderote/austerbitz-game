import type { Session } from './state';
import type { Table } from './view';
import { country } from './geography';

// These are cartographic labels. Clicks, waypoints and troop badges always
// take precedence. Suppress a name that would obscure an order or regiment.
export function fieldNames(g: Session, table: Table, art: CanvasRenderingContext2D) {
  const b = g.b;
  const names = country(b.map)?.district?.study?.places;
  if (!names?.length || table.width < 65 || g.tool || g.preview.length || (g.fighting && !g.tactical)) return;
  const { w, h } = table;
  const small = w < 740;
  const used: { x: number; y: number; half: number; height: number }[] = [];
  for (const m of b.orders?.marks ?? []) {
    const p = table.screen(m.x, m.z, 3.1);
    used.push({ x: p.x, y: p.y - 15, half: 76, height: 41 });
  }
  for (const s of b.squads)
    if (s.men.length) {
      const p = table.screen(s.at.x, s.at.z, 2.2);
      used.push({ x: p.x, y: p.y - 9, half: g.tactical ? 19 : 62, height: 23 });
    }
  if (!small) {
    used.push({ x: w - 134, y: 100, half: 155, height: 92 }, { x: 202, y: 56, half: 224, height: 61 });
  }
  art.save();
  art.font = (small ? 'italic bold 13px' : 'italic bold 16px') + ' Georgia, serif';
  art.textAlign = 'center';
  art.textBaseline = 'middle';
  art.lineJoin = 'round';
  art.setLineDash([]);
  art.lineWidth = 3.1;
  let printed = 0;
  for (const [name, x, z, kind] of names) {
    if (!name || printed >= (small ? 3 : g.tactical ? 12 : 6)) continue;
    const pos = table.screen(
      x,
      z,
      kind === 'cathedral' || kind === 'church' || kind === 'tower'
        ? 10
        : kind === 'hamlet' || kind === 'farm' || kind === 'wood'
          ? 5
          : 1.6,
    );
    const px = Math.round(pos.x),
      py = Math.round(pos.y) - 10;
    if (py < (small ? 111 : 61) || py > h * (g.tactical ? 0.76 : 0.666) || px < 12 || px > w - 12) continue;
    const half = art.measureText(name).width * 0.5 + 9;
    if (
      px < half ||
      px > w - half ||
      used.some((r) => Math.abs(r.x - px) < half + r.half && Math.abs(r.y - py) < 15 + r.height)
    )
      continue;
    const river =
      /^(Dnieper|Danube|Adda|Desna|Goldbach|Kolocha|Alpone|Rhine|Elbe|Berezina|Moskva|Ebro|Waal|Adige)\b/.test(
        name,
      );
    art.strokeStyle = river ? '#102e43dc' : '#241c18d4';
    art.fillStyle = river ? '#c8ecfd' : '#fff0cd';
    art.strokeText(name, px, py);
    art.fillText(name, px, py);
    used.push({ x: px, y: py, half, height: 15 });
    printed++;
  }
  art.restore();
}
