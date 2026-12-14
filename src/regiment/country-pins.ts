// One selectable post per campaign. Keep the numbered tabs separate when
// the army returns to the same region in a later year.
type Spot = [number, number];
type Chapter = { index: number; key: string; name: string; dates: string };
type Anchor = [string, number, number, number, number];
// Name, longitude and latitude for the pin, then for its printed label.
export const anchors: Record<string, Anchor> = {
  north: ['Frontier', 4.45, 50.29, 1.2, 53.1],
  holland: ['Netherlands', 5.22, 51.9, 4.8, 57.1],
  italy: ['N. Italy', 9.64, 45.22, 8.9, 43.1],
  rhine: ['Rhine', 8.58, 48.5, 9.0, 50.9],
  malta: ['Malta', 14.5, 35.9, 11.4, 33.5],
  egypt: ['Egypt & Levant', 30.88, 30.18, 31.7, 30.7],
  ireland: ['Ireland', -9.3, 54, -10.2, 56.4],
  ionian: ['Ionian Islands', 20.05, 39.5, 22.4, 36.8],
  alps: ['Alps', 8.1, 46.9, 5.2, 45.2],
  danube: ['Austerlitz', 16.8, 49.1, 22.3, 49.2],
  naples: ['Naples', 15.04, 40.83, 13.7, 39.8],
  prussia: ['Prussia', 13.4, 52.5, 14.6, 55.9],
  poland: ['Poland', 20.54, 53.2, 24.1, 53.4],
  portugal: ['Portugal', -8.55, 39.89, -10.3, 41.2],
  spain: ['Spain', -3.66, 40.41, -2.5, 38],
  dalmatia: ['Dalmatia', 15.4, 44.5, 21.1, 43.6],
  austria: ['Austria', 16.5, 48.2, 18.4, 46.5],
  lines: ['Torres Vedras', -9.26, 39.1, -9.4, 36.2],
  castile: ['Castile', -5.67, 40.95, -3.3, 41.6],
  russia: ['Russia', 35.4, 55.35, 35.85, 55.45],
  saxony: ['Saxony', 12.46, 51.46, 15.9, 52],
  pyrenees: ['Pyrenees', -0.22, 43.06, 4, 40.9],
  france: ['France', 3.63, 48.76, -1, 46.6],
  belgium: ['Waterloo', 4.38, 50.68, 2.9, 50.1],
};
type Post = { left: number; top: number; width: number; height: number };
const crosses = (a: Post, b: Post) =>
  a.left < b.left + b.width &&
  b.left < a.left + a.width &&
  a.top < b.top + b.height &&
  b.top < a.top + a.height;

export function countryPins<T extends Chapter>(
  p: CanvasRenderingContext2D,
  project: (x: number, y: number) => Spot,
  w: number,
  h: number,
  chapters: T[],
  cartouche?: Post,
) {
  const condensed = w < 820 || h < 470;
  const compact = w < 620 || h < 330;
  const font = condensed ? 15 : 17;
  const tag = compact ? 26 : condensed ? 25 : 29;
  const height = compact ? 24 : condensed ? 26 : 29;
  p.save();
  p.font = '700 ' + font + 'px Marche';
  const entries = chapters.map((ch) => {
    const [text, x, y, l, t] = anchors[ch.key];
    const target = project(x, y),
      pos = project(l, t);
    return { ch, text, target, pos, full: tag + Math.ceil(p.measureText(text).width) + 15 };
  });
  const used: Post[] = [];
  if (cartouche) used.push(cartouche);
  if (w > 500) used.push({ left: w - 106, top: h - 117, width: 79, height: 92 });
  // Test the nearest clear position above, below and beside already printed
  // labels. Distances use screen pixels so zooming never covers a button.
  const locate = (pos: Spot, width: number): Post | undefined => {
    let best: Post | undefined,
      cost = Infinity;
    const x = pos[0] - width / 2,
      y = pos[1] - height / 2;
    const xs = [x, 7, w - width - 8],
      ys = [y, 7, h - height - 8];
    for (const b of used) {
      xs.push(b.left - width - 5, b.left + b.width + 5);
      ys.push(b.top - height - 5, b.top + b.height + 5);
    }
    for (const t of ys) {
      const top = Math.round(t);
      if (top < 6 || top + height > h - 7 || (top - y) ** 2 > cost) continue;
      for (const u of xs) {
        const left = Math.round(u),
          rank = (left - x) ** 2 + (top - y) ** 2;
        if (rank >= cost || left < 6 || left + width > w - 7) continue;
        const test = { left: left - 3, top: top - 3, width: width + 6, height: height + 6 };
        if (used.some((b) => crosses(test, b))) continue;
        best = { left, top, width, height };
        cost = rank;
      }
    }
    return best;
  };
  const results = entries.map(({ ch, text, pos, target, full }) => {
    let box = compact ? undefined : locate(pos, full);
    if (
      !box ||
      Math.hypot(box.left + full / 2 - pos[0], box.top + height / 2 - pos[1]) > Math.min(125, w * 0.18)
    )
      box = locate(pos, tag);
    if (!box)
      box = { left: Math.round(pos[0] - tag / 2), top: Math.round(pos[1] - height / 2), width: tag, height };
    used.push(box);
    const { left, top, width } = box;
    p.lineWidth = 1;
    p.strokeStyle = '#533723';
    p.beginPath();
    p.moveTo(...target);
    p.lineTo(left + width / 2, top + height / 2);
    p.stroke();
    p.fillStyle = '#fff1b7';
    p.fillRect(Math.round(target[0]) - 3, Math.round(target[1]) - 3, 7, 7);
    p.fillStyle = '#8e3426';
    p.fillRect(Math.round(target[0]) - 2, Math.round(target[1]) - 2, 5, 5);
    const style = `left:${left}px;top:${top}px;width:${width}px;height:${height}px;--number:${tag}px;--size:${font}px`;
    const caption = ch.index + 1 + ' · ' + ch.name + ' · ' + ch.dates;
    const face = '<b>' + (ch.index + 1) + '</b>' + (width > tag ? '<span>' + text + '</span>' : '');
    return { ch, style, caption, face };
  });
  p.restore();
  return results;
}

export function paperTitleBox(frame: Element, title: Element | null) {
  if (!title || !title.clientWidth) return;
  const edge = frame.getBoundingClientRect(),
    pos = title.getBoundingClientRect();
  return {
    left: pos.left - edge.left - 4,
    top: pos.top - edge.top - 4,
    width: pos.width + 8,
    height: pos.height + 8,
  };
}
