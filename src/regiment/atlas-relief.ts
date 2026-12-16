// A compiled elevation grid, coastline and hydrography from scripts/atlas-terrain.py.
// Keep the atlas self-contained and decode the survey only when the player opens it.
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import survey from './atlas-terrain.json';
type Dot = [number, number];
type Pen = CanvasRenderingContext2D;
type Project = (x: number, y: number) => Dot;
type Gazetteer = {
  terrain: number[][];
  lakes: number[][];
  rivers: [number, string, number[]][];
  towns: [number, number, string, number][];
};
type Label = { pos: Dot; name: string; river: boolean };
type Tile = [number, number, number, number, number, string];
type Box = { x: number; y: number; w: number; h: number };
const unzip = (src: string) => unzlibSync(Uint8Array.from(atob(src), (v) => v.charCodeAt(0)));
let book: Gazetteer;
const cache = new Map<Tile, HTMLCanvasElement>();

// Light from the upper left. Colour and narrow engraved bands use the same
// elevations as the route planner. Ocean and lake outlines come from vectors.
function shade(tile: Tile) {
  const cached = cache.get(tile);
  if (cached) return cached;
  const [, , res, w, h, src] = tile;
  const heights = unzip(src);
  const paper = document.createElement('canvas');
  paper.width = w;
  paper.height = h;
  const pen = paper.getContext('2d')!;
  const img = pen.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        j = i * 4,
        z = heights[i];
      const a = heights[i + (x < w - 1 ? 1 : 0)] - heights[i - (x ? 1 : 0)];
      const b = heights[i + (y < h - 1 ? w : 0)] - heights[i - (y ? w : 0)];
      const sun = 49 * Math.tanh((a + b) / (res === 60 ? 32 : 48));
      const line = z >> 4 !== heights[i - (x ? 1 : 0)] >> 4 ? 6 : 0;
      const high = Math.max(0, Math.min(1, (z - 92) / 92));
      const tree = Math.max(0, 1 - Math.abs(z - 61) / 43);
      const tint = sun - line;
      img.data[j] = 239 + tint - 36 * tree - 43 * high;
      img.data[j + 1] = 218 + tint - 15 * tree - 55 * high;
      img.data[j + 2] = 175 + tint - 29 * tree - 40 * high;
      img.data[j + 3] = 255;
    }
  pen.putImageData(img, 0, 0);
  cache.set(tile, paper);
  return paper;
}
export function relief(p: Pen, w: number, h: number, project: Project, full: boolean) {
  book ??= JSON.parse(new TextDecoder().decode(unzip(survey.ink)));
  const labels: Label[] = [];
  const [ox, oy] = project(0, 0),
    [ux, uy] = project(1, 1);
  const dx = ux - ox,
    dy = oy - uy;
  const show = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h;
  const lines = (path: Path2D, geo: number[]) => {
    let spot: Dot | undefined;
    for (let j = 0; j < geo.length; j += 2) {
      const x = ox + geo[j] * dx * 0.001,
        y = oy - geo[j + 1] * dy * 0.001;
      if (!j) path.moveTo(x, y);
      else path.lineTo(x, y);
      if (!spot && j >= geo.length / 3 && show(x, y)) spot = [x, y];
    }
    return spot;
  };
  const draw = (path: Path2D, ink: string, width: number) => {
    p.strokeStyle = ink;
    p.lineWidth = width;
    p.stroke(path);
  };
  const coast = new Path2D();
  for (const points of book.terrain) lines(coast, points);
  p.save();
  for (const n of [11, 6, 3]) draw(coast, '#31556239', n);
  p.clip(coast, 'evenodd');
  p.fillStyle = '#e7d6af';
  p.fillRect(0, 0, w, h);
  p.imageSmoothingEnabled = true;
  for (const t of survey.tiles as Tile[]) {
    const [lon, lat, res, n, m] = t;
    if (full && res > 10) continue;
    const [x, y] = project(lon, lat);
    if (x > w || y > h || x + (n * dx) / res < 0 || y + (m * dy) / res < 0) continue;
    p.drawImage(shade(t), x - dx / res / 2, y - dy / res / 2, (n * dx) / res, (m * dy) / res);
  }
  p.restore();
  draw(coast, '#64523d', full ? 0.85 : 1.45);
  const water = [new Path2D(), new Path2D(), new Path2D()];
  const seen = new Set<string>();
  for (const [rank, name, v] of book.rivers) {
    if (rank > (full ? 6 : 12)) continue;
    const spot = lines(water[rank < 5 ? 0 : rank < 8 ? 1 : 2], v);
    if (!full && spot && name && v.length >= 16 && !seen.has(name)) {
      labels.push({ pos: spot, name, river: true });
      seen.add(name);
    }
  }
  for (let i = 2; i >= 0; i--) {
    const size = (full ? 0.55 : 1) * [2.7, 1.75, 0.98][i];
    if (i <= 1) draw(water[i], '#fff3c799', size + 1.4);
    draw(water[i], ['#456f80', '#5b8290', '#6b9190cd'][i], size);
  }
  const lakes = new Path2D();
  for (const v of book.lakes) lines(lakes, v);
  p.fillStyle = '#87aaaa';
  p.fill(lakes, 'evenodd');
  draw(lakes, '#496e7d', 1);
  if (!full)
    for (const [a, b, name] of book.towns) {
      const pos = project(a / 1000, b / 1000);
      if (show(...pos)) labels.push({ pos, name, river: false });
    }
  return labels;
}
export function annotate(
  p: Pen,
  w: number,
  h: number,
  labels: Label[],
  fits: (r: Box) => boolean,
  taken: Box[],
  km: number,
) {
  if (w < 380 || h < 230) return;
  const scale =
    [1, 2, 5, 10, 20, 25, 50, 75, 100, 150, 200, 250, 500]
      .filter((k) => k / km < Math.min(150, w * 0.2))
      .at(-1) ?? 1;
  const len = Math.round(scale / km);
  p.save();
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  for (const y of [h - 23, 24]) {
    const rect = { x: len * 0.5 + 27, y, w: len + 40, h: 32 };
    if (!fits(rect)) continue;
    taken.push(rect);
    p.fillStyle = '#fff0cdad';
    p.fillRect(10, y - 15, len + 32, 30);
    p.fillStyle = '#442d20';
    p.fillRect(26, y + 4, len + 2, 6);
    for (let i = 0; i < 4; i += 2) {
      p.fillStyle = '#fff3d1';
      p.fillRect(27 + (len * i) / 4, y + 5, len / 4, 4);
    }
    p.font = 'bold 15px Marche';
    p.fillStyle = '#422d21';
    p.fillText(scale + ' km', rect.x, y - 5);
    break;
  }
  let towns = 0,
    streams = 0;
  for (const {
    name,
    pos: [x, y],
    river,
  } of labels) {
    if (river ? streams >= 5 : towns >= 12) continue;
    p.font = river ? 'italic bold 14px Georgia' : '15px Marche';
    const width = p.measureText(name).width;
    const r = { x: x + (river ? 0 : width * 0.5 + 6), y, w: width + 20, h: 26 };
    if (!fits(r)) continue;
    taken.push(r);
    p.lineWidth = 3.5;
    p.strokeStyle = '#f6e7c0dd';
    p.strokeText(name, r.x, y);
    p.fillStyle = river ? '#355f70' : '#685133';
    p.fillText(name, r.x, y);
    if (river) streams++;
    else {
      p.fillStyle = '#5a4129';
      p.fillRect(x - 2.5, y - 2.5, 5, 5);
      p.fillStyle = '#f4dc9f';
      p.fillRect(x - 1, y - 1, 2, 2);
      towns++;
    }
  }
  p.restore();
}

type Chapter = { key: string; fields: { x: number; y: number; id: number }[] };
export function marchTracks(
  p: Pen,
  project: Project,
  ch: Chapter,
  today: number,
  selected: number,
  wide = false,
) {
  const road = survey.roads[ch.key as keyof typeof survey.roads];
  if (!road) return;
  p.save();
  for (let i = 0; i < road.length; i++) {
    const line = road[i],
      dots: Dot[] = [];
    for (let j = 0; j < line.length; j += 2) dots.push(project(line[j] / 1000, line[j + 1] / 1000));
    const path = new Path2D();
    path.moveTo(...dots[0]);
    let distance = 0;
    const lens = dots.map(([x, y], k) => {
      if (k) {
        const [a, b] = dots[k - 1];
        distance += Math.hypot(x - a, y - b);
        path.quadraticCurveTo(a, b, (a + x) / 2, (b + y) / 2);
      }
      return distance;
    });
    path.lineTo(...dots.at(-1)!);
    const now = ch.fields[i + 1].id + 1,
      active = selected === now || (!i && ch.fields[i].id + 1 === selected);
    const sea = ch.key === 'ionian' && i < 3;
    const ink = sea ? '#214b72' : active ? '#a72516' : now < today ? '#335735' : '#824027';
    const weight = wide ? (active ? 2.1 : 1.55) : active ? 4.3 : 3;
    p.setLineDash([]);
    p.strokeStyle = '#fff3c9dc';
    p.lineWidth = weight + (wide ? 1 : 3.5);
    p.stroke(path);
    p.lineWidth = weight;
    p.strokeStyle = ink;
    if (!wide && now > today && !active) p.setLineDash([5, 4]);
    p.stroke(path);
    p.setLineDash([]);
    if (wide || distance < 66) continue;
    // Direction of march along the surveyed route, independent of the label offsets.
    for (let d = (distance * 0.5) % 108; d < distance - 28; d += 108) {
      if (d < 28) continue;
      const k = lens.findIndex((v) => v >= d);
      const [x, y] = dots[k],
        [a, b] = dots[k - 1],
        f = (d - lens[k - 1]) / (lens[k] - lens[k - 1]);
      p.save();
      p.translate(a + (x - a) * f, b + (y - b) * f);
      p.rotate(Math.atan2(y - b, x - a));
      p.fillStyle = ink;
      p.strokeStyle = '#ffedba';
      p.lineWidth = 1.2;
      const arrow = new Path2D('M9 0L-7 -6L-4 0L-7 6Z');
      p.stroke(arrow);
      p.fill(arrow);
      p.restore();
    }
  }
  p.restore();
}

// Use the same surveyed waypoints on the camp map and the full atlas.
export function legWaypoints(key: string, index: number) {
  const path = survey.roads[key as keyof typeof survey.roads]?.[index - 1] ?? [];
  const points: Dot[] = [];
  for (let j = 0; j < path.length; j += 2) points.push([path[j] / 1000, path[j + 1] / 1000]);
  return points;
}

// A field itinerary, not a claim about a documented historical distance.
export function marchDistance(key: string, index: number) {
  const path = survey.roads[key as keyof typeof survey.roads]?.[index - 1];
  if (!path) return 0;
  let metres = 0;
  for (let j = 2; j < path.length; j += 2) {
    const dx = (path[j] - path[j - 2]) * Math.cos(((path[j - 1] + path[j + 1]) * Math.PI) / 360000);
    metres += 111.195 * Math.hypot(dx, path[j + 1] - path[j - 1]);
  }
  return Math.round(metres / 1000);
}
