import { type CanvasField, type Album } from './workshop-data';
import {
  arena,
  ground,
  randomStream,
  brook,
  bridgeWidth,
  decks,
  bankWidth,
  road,
  fork,
  ranks,
  type Point,
} from './world';
import { country, type Feature } from './geography';
import { customOffset } from './road';
import { battery, mounted } from './units';
import { bivouac } from './camp';
import { colours } from './regiment';

type Ctx = CanvasRenderingContext2D;
type Corner = [number, number];
export type Overlay = {
  company?: number;
  objective?: number;
  wave?: number;
  position?: Point[];
  hideTroops?: boolean;
};
export const sheetPoint = (x: number, y: number, f: CanvasField): Point => ({
  x: Math.round((x - 0.5) * f.w),
  z: Math.round(52 - f.h + y * f.h),
});
const dark = '#473422',
  light = '#fff2ca';
function line(c: Ctx, points: Corner[], tint: string, size: number, fill = false) {
  c.beginPath();
  for (const [x, z] of points) c.lineTo(x, z);
  if (fill) {
    c.fillStyle = tint;
    c.fill();
  } else {
    c.strokeStyle = tint;
    c.lineWidth = size;
    c.stroke();
  }
}
function wash(c: Ctx, x: number, z: number, w: number, d: number, paint: string, stroke?: string) {
  c.beginPath();
  c.ellipse(x, z, w, d, 0, 0, Math.PI * 2);
  c.fillStyle = paint;
  c.fill();
  if (stroke) {
    c.lineWidth = 0.5;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function type(c: Ctx, t: string, x: number, z: number, size: number, color: string, spot = false) {
  c.font = '600 ' + size + 'px Marche,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (!spot) {
    c.strokeStyle = light;
    c.lineWidth = 1.35;
    c.strokeText(t, x, z);
  }
  c.fillStyle = color;
  c.fillText(t, x, z);
}
const localRelief = new WeakMap<HTMLCanvasElement, { key: string; plate: HTMLCanvasElement }>();
function terrain(c: Ctx, f: CanvasField, map: number) {
  const { left, right, front, rear } = arena(map);
  const r = randomStream(183 + map);
  const dry = f.season === 'desert',
    snow = f.season === 'winter';
  c.fillStyle = snow ? '#e8e2cc' : dry ? '#ebce90' : f.season === 'ash' ? '#dbccb2' : '#efe2b9';
  c.fillRect(left, front, f.w, f.h);
  c.save();
  for (let i = 0; i < 330; i++) {
    const x = left + r() * f.w,
      z = front + r() * f.h;
    c.save();
    c.translate(x, z);
    c.rotate(-0.46 + r() * 0.75);
    c.fillStyle = r() < 0.5 ? '#9a70250d' : '#fff5c723';
    c.fillRect(0, 0, 7 + r() * 24, 5 + r() * 11);
    if (r() < 0.32) {
      c.strokeStyle = '#8f61281a';
      c.lineWidth = 0.21;
      for (let a = 0; a < 9; a++) c.strokeRect(a * 1.6, 0, 1, 9);
    }
    c.restore();
  }
  const spacing = 1.5;
  // Scan actual terrain elevations, including authored ridges. Each cut
  // through a grid edge belongs to one contour on this sheet.
  const cols = Math.ceil(f.w / spacing) + 1,
    rows = Math.ceil(f.h / spacing) + 1;
  const field = new Float32Array(cols * rows);
  for (let i = 0; i < field.length; i++)
    field[i] = ground(left + (i % cols) * spacing, front + Math.floor(i / cols) * spacing, map);
  c.beginPath();
  for (let y = 0; y < rows - 1; y++)
    for (let x = 0; x < cols - 1; x++) {
      const id = x + y * cols,
        s = field[id],
        t = field[id + 1],
        u = field[id + cols + 1],
        v = field[id + cols];
      const floor = Math.floor(Math.min(s, t, u, v) / 1.08) * 1.08,
        max = Math.max(s, t, u, v);
      for (let stripe = floor + 1.08; stripe <= max; stripe += 1.08) {
        let start = true;
        const cross = (x1: number, y1: number) => {
          const px = left + (x + x1) * spacing,
            pz = front + (y + y1) * spacing;
          if (start) c.moveTo(px, pz);
          else c.lineTo(px, pz);
          start = !start;
        };
        if (s < stripe !== t < stripe) cross((stripe - s) / (t - s), 0);
        if (t < stripe !== u < stripe) cross(1, (stripe - t) / (u - t));
        if (u < stripe !== v < stripe) cross((stripe - v) / (u - v), 1);
        if (v < stripe !== s < stripe) cross(0, (stripe - s) / (v - s));
      }
    }
  c.strokeStyle = snow ? '#726c5844' : '#95622e42';
  c.lineWidth = 0.26;
  c.stroke();
  c.strokeStyle = '#644f2a39';
  c.lineWidth = 0.22;
  c.beginPath();
  for (let x = 0; x < right; x += 25)
    for (const k of [-1, 1]) {
      c.moveTo(x * k, front);
      c.lineTo(x * k, rear);
    }
  for (let z = 50; z > front; z -= 25) {
    c.moveTo(left, z);
    c.lineTo(right, z);
  }
  c.stroke();
  for (let i = 0; i < Math.floor((f.w * f.h) / 4); i++) {
    c.fillStyle = i % 2 ? '#654a2915' : '#fffac351';
    const w = r() * 0.5 + 0.12;
    c.fillRect(left + r() * f.w, front + r() * f.h, w, w);
  }
  for (const k of [-1, 1, 0]) {
    const points = Array.from(
      { length: f.h + 1 },
      (_, j): Corner => [k ? fork(front + j, map, k) : road(front + j, map), front + j],
    );
    line(c, points, '#a8763e99', k ? 1.7 : 2.9);
    line(c, points, '#fff0bf', k ? 1.15 : 2.15);
    c.setLineDash([2.2, 1.2]);
    line(c, points, '#85532ebb', 0.29);
    c.setLineDash([]);
  }
  if (f.river) {
    const points = Array.from({ length: f.w + 1 }, (_, j): Corner => [left + j, brook(left + j, map)]);
    line(c, points, '#486469', bankWidth[map] * 2 + 0.8);
    line(c, points, '#80a5aa', bankWidth[map] * 2);
    for (const offset of [-1, 0.65])
      line(
        c,
        points.map(([x, z]) => [x, z + offset]),
        '#c3ded276',
        0.54,
      );
    for (const x of decks[map]) {
      const z = brook(x, map),
        w = bridgeWidth(x);
      c.fillStyle = '#553f2a';
      c.fillRect(x - w / 2, z - 4.3, w, 8.6);
      c.fillStyle = '#d4a574';
      c.fillRect(x - w / 2 + 0.53, z - 4.3, w - 1.06, 8.6);
      for (let j = -4; j <= 4; j++)
        line(
          c,
          [
            [x - w / 2, z + j],
            [x + w / 2, z + j],
          ],
          '#5f4434',
          0.23,
        );
    }
  }
  const land = country(map);
  for (const l of land.lakes ?? []) {
    wash(c, l.x, l.z, l.w, l.d, '#b0cdd2', '#64808a');
    for (let j = -4; j <= 4; j++)
      line(
        c,
        [
          [l.x + j * 1.74 - 3, l.z + j * 0.61 + 1.2],
          [l.x + j * 1.74 + 1, l.z + j * 0.61 - 1.3],
        ],
        '#f3f4e4',
        0.45,
      );
  }
  for (const h of land.heights ?? []) {
    const w = 13 * (h.rise ?? 1);
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18,
        dx = w * Math.cos(a),
        dz = w * Math.sin(a) * 0.66 - dx * 0.2;
      line(
        c,
        [
          [h.x + dx * 0.59, h.z + dz * 0.59],
          [h.x + dx, h.z + dz],
        ],
        '#79532e80',
        0.45,
      );
    }
    type(c, ground(h.x, h.z, map).toFixed(1) + ' m', h.x, h.z, 4.6, '#7d4b27');
  }
  for (const v of land.features) feature(c, v, r, dry);
  c.fillStyle = '#326b8a24';
  c.fillRect(left, -1, f.w, 53);
  c.fillRect(-80, f.river ? -17 : -25, 160, f.river ? 16 : 24);
  c.setLineDash([3, 2]);
  line(
    c,
    [
      [left, -1],
      [-80, -1],
      [-80, f.river ? -17 : -25],
      [80, f.river ? -17 : -25],
      [80, -1],
      [right, -1],
    ],
    '#32506eae',
    0.52,
  );
  c.setLineDash([]);
  for (const i of [0, 1])
    if (f.forts & (1 << i)) {
      const x = i ? 26 : -26;
      line(
        c,
        [
          [x - 9, -5],
          [x - 9, -10],
          [x, -13],
          [x + 9, -10],
          [x + 9, -5],
        ],
        '#453a2b',
        2.7,
      );
      line(
        c,
        [
          [x - 9, -5],
          [x - 9, -10],
          [x, -13],
          [x + 9, -10],
          [x + 9, -5],
        ],
        '#97502b',
        1.42,
      );
    }
  const camp = bivouac(map);
  if (camp)
    for (const [x, , n, step] of camp.rows.slice(0, 2)) {
      for (let i = 0; i < n; i++) {
        const u = x + i * step,
          z = 50 - Math.sign(step) * 1.3;
        line(
          c,
          [
            [u - 2, z],
            [u, z - 3.4],
            [u + 2, z],
            [u - 2, z],
          ],
          '#6d492c',
          0.52,
        );
        line(
          c,
          [
            [u - 1.8, z],
            [u, z - 3.1],
            [u + 1.8, z],
          ],
          '#fff1c9',
          0,
          true,
        );
      }
    }
  c.restore();
}
function feature(c: Ctx, p: Feature, r: () => number, dry: boolean) {
  const { x, z, w, d, kind } = p;
  if (kind === 'grove') {
    wash(c, x, z, w, d, dry ? '#8f854659' : '#5972424d');
    for (let j = 0; j < 22; j++) {
      const a = r() * 6.28,
        t = Math.sqrt(r()) * 0.9,
        u = x + w * t * Math.cos(a),
        v = z + d * t * Math.sin(a),
        size = 0.9 + r();
      line(
        c,
        [
          [u, v - 1],
          [u, v + 1.8],
        ],
        '#493d20',
        0.36,
      );
      wash(c, u, v - 0.6, size, size * 1.18, r() > 0.45 ? '#7d9149' : '#54673e', '#435532');
      wash(c, u - 0.39, v - 1, size * 0.44, size * 0.55, '#d3cd727a');
    }
    return;
  }
  c.fillStyle = '#5d3f2d45';
  c.fillRect(x - w + 1, z - d + 1, 2 * w, 2 * d);
  c.fillStyle =
    kind === 'fort' || kind === 'wall' || kind === 'quarry'
      ? '#78644a'
      : kind === 'ruin'
        ? '#9c8866'
        : '#aa4b2b';
  c.strokeStyle = dark;
  c.lineWidth = 0.62;
  c.fillRect(x - w, z - d, 2 * w, 2 * d);
  c.strokeRect(x - w, z - d, 2 * w, 2 * d);
  if (kind === 'quarry' || kind === 'pyramid') {
    line(
      c,
      [
        [x - w, z - d],
        [x + w, z - d],
        [x, z],
        [x - w, z + d],
      ],
      '#e2b778',
      0,
      true,
    );
    line(
      c,
      [
        [x - w, z + d],
        [x, z],
        [x + w, z + d],
      ],
      '#a07544',
      0,
      true,
    );
  } else if (kind === 'fort') {
    c.fillStyle = '#efe4c4';
    c.fillRect(x - w + 2, z - d + 2, 2 * w - 4, 2 * d - 4);
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        c.fillStyle = '#675439';
        c.fillRect(x + side * w - 1.8, z + end * d - 1.8, 3.6, 3.6);
        c.fillStyle = '#dbab78';
        c.fillRect(x + side * w - 1, z + end * d - 1, 2, 2);
      }
  } else if (kind === 'mill') {
    for (const k of [-1, 1]) {
      const ends: Corner[] = [
        [x - w * 1.5, z - d * 1.5 * k],
        [x + w * 1.5, z + d * 1.5 * k],
      ];
      line(c, ends, dark, 1.65);
      line(c, ends, light, 1);
    }
  } else if (kind === 'ruin') {
    line(
      c,
      [
        [x - w + 1, z + d],
        [x - w + 1, z - d + 1],
        [x + w, z - d + 1],
      ],
      '#d7ba80',
      1.45,
    );
  } else if (kind === 'house') {
    c.fillStyle = '#e2a166';
    c.fillRect(x - w + 0.3, z - d + 0.3, 2 * w - 0.6, d - 0.3);
    line(
      c,
      [
        [x - w, z],
        [x + w, z],
      ],
      '#5c321d',
      0.41,
    );
  } else
    line(
      c,
      [
        [x - w, z],
        [x + w, z],
      ],
      '#e6d2a6',
      0.81,
    );
}
export function mapSheet(canvas: HTMLCanvasElement, album: Album, index: number, over: Overlay = {}) {
  const f = album.fields[index],
    map = customOffset + index;
  const { front, left } = arena(map);
  const scale = 5;
  const key = JSON.stringify([
    map,
    f.w,
    f.season,
    f.river,
    f.bridges,
    f.terrain,
    f.forts,
    f.encampment,
    f.marks,
  ]);
  let old = localRelief.get(canvas);
  if (!old || old.key !== key) {
    const plate = document.createElement('canvas');
    plate.width = f.w * scale;
    plate.height = f.h * scale;
    const c = plate.getContext('2d')!;
    c.scale(scale, scale);
    c.translate(-left, -front);
    c.lineJoin = 'round';
    terrain(c, f, map);
    old = { key, plate };
    localRelief.set(canvas, old);
  }
  const { plate } = old;
  canvas.width = plate.width;
  canvas.height = plate.height;
  const c = canvas.getContext('2d')!;
  c.drawImage(plate, 0, 0);
  c.scale(scale, scale);
  c.translate(-left, -front);
  c.lineJoin = 'round';
  const labelSize = Math.max(5.2, f.w / 69);
  // Entry sectors and first-wave direction.
  const wave = f.waves[over.wave ?? 0];
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * f.w * 0.29,
      z = front + 8;
    const color = wave?.side === j ? '#962c1c' : '#7b483597';
    type(c, ['WEST', 'CENTRE', 'EAST'][j], x, z, labelSize, color);
    if (wave?.side === j)
      line(
        c,
        [
          [x - 1, z + 3],
          [x + 1, z + 3],
          [x + 1, z + 8],
          [x + 3, z + 8],
          [x, z + 12],
          [x - 3, z + 8],
          [x - 1, z + 8],
        ],
        color,
        0,
        true,
      );
  }
  for (let a = 1; a <= f.allies; a++)
    for (const k of [-1, 1]) {
      const x = k * (101 + (a - 1) * 43);
      c.fillStyle = '#20584d';
      c.fillRect(x - 10, 4, 20, 4);
      c.fillRect(x - 10, 9, 20, 1);
      type(c, 'ALLY', x, 6, 3.5, light, true);
    }
  if (!over.hideTroops) {
    const tint = colours[album.livery].coat.toString(16).padStart(6, '0');
    for (const [i, u] of album.units.entries()) {
      const { x, z } = (over.position ?? f.positions)[i];
      const size = Math.min(u.count, u.files),
        w = Math.max(9, size * (battery(u.arm) ? 2.3 : mounted(u.arm) ? 1.66 : 1.24)),
        d = Math.max(5, Math.min(14, Math.ceil(u.count / u.files) * 1.32));
      const focus = i === over.company;
      c.fillStyle = focus ? '#fbc450' : '#' + tint;
      c.strokeStyle = focus ? '#682214' : '#1a2b41';
      c.lineWidth = focus ? 1.22 : 0.47;
      c.fillRect(x - w / 2, z - d / 2, w, d);
      c.strokeRect(x - w / 2, z - d / 2, w, d);
      if (mounted(u.arm))
        line(
          c,
          [
            [x - w / 2, z - d / 2],
            [x + w / 2, z + d / 2],
          ],
          '#b1c4d761',
          0.64,
        );
      if (battery(u.arm))
        for (let k = 0; k < size; k++)
          wash(c, x - (size - 1) * 1.15 + k * 2.3, z - d / 2 - 0.7, 0.76, 0.76, dark);
      type(c, ranks[i], x, z, Math.min(5.6, Math.max(labelSize * 0.8, d * 0.6)), focus ? dark : light, true);
    }
  }
  const q = f.outpost;
  line(
    c,
    [
      [q.x, q.z],
      [q.x, q.z - 10],
    ],
    dark,
    0.65,
  );
  line(
    c,
    [
      [q.x, q.z - 10],
      [q.x + 8, q.z - 8],
      [q.x, q.z - 6],
    ],
    '#c69713',
    0,
    true,
  );
  for (const [i, m] of f.orders.entries()) {
    const hit = over.objective === i;
    wash(c, m.x, m.z, labelSize * 0.9, labelSize * 0.9, hit ? '#a72e1f' : '#56362a', light);
    type(c, ' ' + (i + 1) + ' ', m.x, m.z, labelSize * 1.22, light, true);
  }
  const x = left + f.w - 12,
    z = front + 19;
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(x, z);
    c.rotate((i * Math.PI) / 2);
    line(
      c,
      [
        [-1.4, -1.4],
        [0, -7],
        [1.4, -1.4],
        [0, 0],
      ],
      i === 0 ? '#9b311e' : dark,
      0,
      true,
    );
    c.restore();
  }
  type(c, 'N', x, z - 10, labelSize, dark);
  const start = left + 7;
  line(
    c,
    [
      [start, 44],
      [start, 46],
      [start + 25, 46],
      [start + 25, 44],
    ],
    dark,
    0.68,
  );
  type(c, '25 m', start + 12, 41, labelSize * 0.81, dark);
  c.strokeStyle = '#523c26';
  c.lineWidth = 0.75;
  c.strokeRect(left + 1, front + 1, f.w - 2, f.h - 2);
  c.lineWidth = 0.22;
  c.strokeRect(left + 2, front + 2, f.w - 4, f.h - 4);
}
