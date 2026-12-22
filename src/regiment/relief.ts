import { seaChart } from './shore-art';
import { type Survey, type sheetFor } from './survey';
import {
  bankWidth,
  bridgeWidth,
  bridgeKind,
  brook,
  decks,
  fieldPlot,
  fork,
  ground,
  randomStream,
  river,
  road,
} from './world';

type Pen = CanvasRenderingContext2D;
type Sheet = ReturnType<typeof sheetFor>;
type GroundPlan = Pick<Survey, 'map' | 'bounds' | 'land'>;

// One plate is made on opening the desk. The tinted field parcels, etched
// slopes and contour lines are independent of both the 3D camera and clock.
function parcels(p: Pen, s: GroundPlan, page: Sheet) {
  const { map, land } = s,
    { x0, y0, w, h, toGround } = page;
  const wash = document.createElement('canvas');
  const cols = (wash.width = 664),
    rows = (wash.height = Math.ceil((h * cols) / w));
  const ctx = wash.getContext('2d')!,
    image = ctx.createImageData(cols, rows),
    rgba = image.data;
  const winter = land.season === 'winter',
    sand = land.season === 'desert';
  const tones = winter
    ? [
        [207, 221, 217],
        [211, 216, 191],
        [197, 209, 199],
        [191, 206, 213],
        [182, 203, 194],
      ]
    : [
        [239, 219, 172],
        [202, 167, 99],
        [173, 170, 91],
        [203, 147, 82],
        [172, 173, 102],
      ];
  const rand = randomStream(263 + map);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const { x, z } = toGround(x0 + (w * (i + 0.5)) / cols, y0 + (h * (j + 0.5)) / rows)!;
      const parcel = fieldPlot(x, z, map);
      const [r, g, b] = tones[parcel] ?? tones[0];
      const furrow =
        parcel > 0 && Math.abs(Math.round((parcel & 1 ? x + 0.224 * z : z - 0.178 * x) * 1.15)) % 3 === 0;
      const k = (j * cols + i) * 4;
      rgba[k] = r;
      rgba[k + 1] = g;
      rgba[k + 2] = b;
      rgba[k + 3] = (winter ? 56 : sand ? 6 : 3) + (parcel > 0 ? 43 : 0) + (furrow ? 30 : 0) + rand() * 25;
    }
  ctx.putImageData(image, 0, 0);
  p.drawImage(wash, x0, y0, w, h);
}

function hatch(p: Pen, s: GroundPlan, page: Sheet) {
  const { x0, y0, w, h, toGround } = page;
  const nx = Math.ceil(w / 4),
    ny = Math.ceil(h / 4),
    dx = w / nx,
    dy = h / ny;
  const lines = new Path2D(),
    ticks = new Path2D(),
    heavy = new Path2D();
  let a = new Float32Array(nx + 1),
    b = new Float32Array(nx + 1);
  const rand = randomStream(6113 + s.map);
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const q = toGround(x0 + Math.min(w, i * dx), y0 + Math.min(h, j * dy))!;
      b[i] = ground(q.x, q.z, s.map);
      if (!j || !i) continue;
      const x = x0 + (i - 1) * dx,
        y = y0 + (j - 1) * dy;
      const nw = a[i - 1],
        ne = a[i],
        sw = b[i - 1],
        se = b[i];
      // Every third metre is a darker index contour. Split a saddle into
      // two small segments instead of drawing a line across its centre.
      const high = Math.max(nw, ne, sw, se);
      for (let k = Math.floor(Math.min(nw, ne, sw, se)) + 1; k <= high; k++) {
        const pen = k % 3 === 0 ? heavy : lines;
        let next = false;
        const pt = (u: number, v: number) => {
          if (next) pen.lineTo(u, v);
          else pen.moveTo(u, v);
          next = !next;
        };
        if (nw < k !== ne < k) pt(x + (dx * (k - nw)) / (ne - nw), y);
        if (ne < k !== se < k) pt(x + dx, y + (dy * (k - ne)) / (se - ne));
        if (se < k !== sw < k) pt(x + (dx * (k - sw)) / (se - sw), y + dy);
        if (nw < k !== sw < k) pt(x, y + (dy * (k - nw)) / (sw - nw));
      }
      const gx = nw + sw - ne - se,
        gy = nw + ne - sw - se;
      const slope = (Math.hypot(gx, gy) * page.scale) / (2 * dx);
      if (slope > 0.142 && rand() < Math.min(0.91, (slope - 0.095) * 2.4)) {
        const length = Math.min(7, 1 + 10 * slope) * (0.85 + rand() * 0.32);
        const angle = Math.atan2(gy, gx) + (rand() - 0.5) * 0.18;
        const u = x + dx * rand(),
          v = y + dy * rand();
        ticks.moveTo(u, v);
        ticks.lineTo(u + Math.cos(angle) * length, v + Math.sin(angle) * length);
      }
    }
    [a, b] = [b, a];
  }
  p.lineWidth = 0.83;
  p.strokeStyle = '#8b613735';
  p.stroke(lines);
  p.lineWidth = 1.04;
  p.strokeStyle = '#794a2955';
  p.stroke(heavy);
  p.lineWidth = 0.88;
  p.strokeStyle = '#68462870';
  p.stroke(ticks);
}

function roads(p: Pen, s: GroundPlan, k: number) {
  const { front, rear } = s.bounds,
    m = s.map;
  const plan = s.land.district;
  function traces(lines: [number, number][][], edge: string, main: string, width: number) {
    p.beginPath();
    for (const line of lines) {
      p.moveTo(...line[0]);
      for (let i = 1; i < line.length; i++) p.lineTo(...line[i]);
    }
    p.lineJoin = 'round';
    p.lineWidth = width + 1 / k;
    p.strokeStyle = edge;
    p.stroke();
    p.lineWidth = width;
    p.strokeStyle = main;
    p.stroke();
  }
  if (plan) {
    traces(plan.streams, '#344e538c', '#759da6', 3.1);
    traces(plan.lanes, '#865c3688', plan.urban ? '#f4e5ca' : '#ecce98', plan.urban ? 4.5 : 2.8);
  }
  for (const side of [0, -1, 1]) {
    p.beginPath();
    for (let z = front; z <= rear + 7; z += 0.75) p.lineTo(side ? fork(z, m, side) : road(z, m), z);
    const width = side ? 2.6 : 3.85;
    p.strokeStyle = '#896444aa';
    p.lineWidth = width + 1.4 / k;
    p.stroke();
    p.strokeStyle = '#f8e8be';
    p.lineWidth = width;
    p.stroke();
    p.strokeStyle = '#96522ca1';
    p.lineWidth = 0.98 / k;
    p.setLineDash([6 / k, 3 / k]);
    p.stroke();
    p.setLineDash([]);
  }
}

function watercourses(p: Pen, s: GroundPlan, k: number) {
  const {
    bounds: { left, right },
    map,
    land,
  } = s;
  if (land.lakes?.length) {
    const ice = new Path2D();
    for (const l of land.lakes) {
      ice.moveTo(l.x + l.w, l.z);
      ice.ellipse(l.x, l.z, l.w, l.d, 0, 0, Math.PI * 2);
    }
    p.strokeStyle = '#476d72';
    p.lineWidth = 3.2 / k;
    p.stroke(ice);
    p.fillStyle = '#c8dcd8';
    p.fill(ice);
    p.save();
    p.clip(ice);
    p.beginPath();
    const rand = randomStream(map + 516);
    for (const l of land.lakes)
      for (let i = 0; i < Math.max(10, l.w * l.d * 0.33); i++) {
        const x = l.x + (rand() * 2 - 1) * l.w,
          z = l.z + (rand() * 2 - 1) * l.d;
        p.moveTo(x, z);
        p.lineTo(x + rand() * 3.2 + 1, z + 0.18);
      }
    p.lineWidth = 0.95 / k;
    p.strokeStyle = '#607f8777';
    p.stroke();
    p.restore();
  }
  if (!river(map)) return;
  const bank = bankWidth[map];
  const shore = (side: number, offset: number) => {
    const line = new Path2D();
    for (let x = left; x < right + 0.55; x += 0.5) line.lineTo(x, brook(x, map) + side * (bank + offset));
    return line;
  };
  p.beginPath();
  for (let x = left; x < right + 0.55; x += 0.5) p.lineTo(x, brook(x, map) - bank);
  for (let x = right; x > left - 0.55; x -= 0.5) p.lineTo(x, brook(x, map) + bank);
  p.closePath();
  p.fillStyle = '#94baba';
  p.fill();
  p.strokeStyle = '#35545a';
  p.lineWidth = 1.2 / k;
  p.stroke();
  for (const side of [-1, 1]) {
    p.lineWidth = 0.88 / k;
    p.strokeStyle = '#e9e6cb';
    p.stroke(shore(side, -0.45));
    p.strokeStyle = '#31566485';
    p.stroke(shore(side, -0.8));
    p.strokeStyle = '#73604384';
    p.stroke(shore(side, 0.64));
  }
  for (const x of decks[map]) {
    const z = brook(x, map),
      w = bridgeWidth(x),
      d = bank + 1.25;
    const bridge = bridgeKind(map, x);
    if (bridge === 'ford') {
      p.fillStyle = '#c5d4bc';
      p.fillRect(x - w / 2, z - d, w, d * 2);
      p.fillStyle = '#75665b';
      for (let i = -3; i <= 3; i++) p.fillRect(x + (i % 2) * w * 0.2 - 0.7, z + i * d * 0.29 - 0.48, 1.42, 1);
      continue;
    }
    p.fillStyle = bridge === 'roman' ? '#e2c9af' : '#dcc18b';
    p.fillRect(x - w / 2, z - d, w, d * 2);
    p.strokeStyle = '#774f33';
    p.lineWidth = 0.9 / k;
    p.beginPath();
    for (let j = -d; j < d; j += 0.78) {
      p.moveTo(x - w / 2, z + j);
      p.lineTo(x + w / 2, z + j);
    }
    p.stroke();
    for (const side of [-1, 1]) {
      p.beginPath();
      p.moveTo(x + side * (w / 2 + 0.65), z - d - 0.75);
      p.lineTo(x + (side * w) / 2, z - d);
      p.lineTo(x + (side * w) / 2, z + d);
      p.lineTo(x + side * (w / 2 + 0.65), z + d + 0.75);
      p.strokeStyle = '#432c1d';
      p.lineWidth = 2.35 / k;
      p.stroke();
    }
  }
}

function villages(p: Pen, s: GroundPlan, k: number) {
  const rand = randomStream(s.map + 3526);
  const span = s.land.district?.study?.aqueduct;
  if (span) {
    const [x, z, w, n] = span;
    p.strokeStyle = '#723b2a';
    p.lineWidth = 1.25 / k;
    for (const dz of [-0.96, 0.96]) {
      p.beginPath();
      p.moveTo(x, z + dz);
      p.lineTo(x + w * n, z + dz);
      p.stroke();
    }
  }
  for (const f of s.land.features) {
    const { x, z, w, d, kind } = f;
    p.save();
    p.translate(x, z);
    if (kind === 'grove') {
      p.fillStyle = '#77885649';
      p.fillRect(-w, -d, 2 * w, 2 * d);
      for (let i = 0; i < Math.ceil(w * d * 1.13); i++) {
        const u = (rand() * 2 - 1) * w,
          v = (rand() * 2 - 1) * d;
        const r = 0.63 + rand() * 0.61;
        p.beginPath();
        p.moveTo(u, v);
        p.lineTo(u, v + r * 1.52);
        p.strokeStyle = '#51452f';
        p.lineWidth = 1 / k;
        p.stroke();
        p.beginPath();
        p.arc(u, v, r, 0, Math.PI * 2);
        p.fillStyle = i % 3 === 0 ? '#a0a768' : '#879157';
        p.fill();
        p.strokeStyle = '#474c2f';
        p.stroke();
        p.beginPath();
        p.arc(u + 0.03, v, r * 0.57, -0.52, 1.95);
        p.strokeStyle = '#3f472ce0';
        p.stroke();
      }
    } else if (kind === 'quarry') {
      for (let j = 0; j < 22; j++) {
        p.beginPath();
        p.ellipse(
          (rand() * 2 - 1) * w,
          (rand() * 2 - 1) * d,
          rand() * 1.9 + 0.7,
          rand() + 0.5,
          rand() * 3.14,
          0,
          6.29,
        );
        p.fillStyle = '#a79273';
        p.fill();
        p.lineWidth = 1 / k;
        p.strokeStyle = '#594938';
        p.stroke();
      }
    } else {
      p.fillStyle = '#73452b48';
      p.fillRect(-w + 0.7, -d + 0.6, w * 2, d * 2);
      p.lineWidth = 1.35 / k;
      p.strokeStyle = '#442e21';
      p.fillStyle = kind === 'wall' || kind === 'fort' ? '#80634b' : kind === 'ruin' ? '#b5976e' : '#b66f4a';
      p.fillRect(-w, -d, w * 2, d * 2);
      p.strokeRect(-w, -d, w * 2, d * 2);
      if (kind === 'wall' || kind === 'fort') {
        p.fillStyle = '#e4ce9e';
        p.fillRect(-w + 0.7, -d + 0.7, Math.max(0.2, 2 * w - 1.4), Math.max(0.2, 2 * d - 1.4));
        if (kind === 'fort')
          for (const a of [-w, w])
            for (const b of [-d, d]) {
              p.fillStyle = '#59402d';
              p.fillRect(a - 1, b - 1, 2, 2);
            }
      } else if (kind === 'pyramid' || kind === 'ruin') {
        p.beginPath();
        p.moveTo(-w, -d);
        p.lineTo(w, d);
        p.moveTo(w, -d);
        p.lineTo(-w, d);
        p.stroke();
      } else {
        p.fillStyle = '#e6b177';
        p.fillRect(-w + 0.38, -d + 0.3, 2 * w - 0.76, d - 0.3);
        p.beginPath();
        p.moveTo(-w, 0);
        p.lineTo(w, 0);
        p.stroke();
        if (kind === 'mill') {
          p.rotate(0.5);
          p.fillStyle = '#46321f';
          p.fillRect(-w - 1, -0.5, 2 * w + 2, 1);
          p.fillRect(-0.5, -d - 1, 1, 2 * d + 2);
        }
      }
    }
    p.restore();
  }
}

export function worldPen(p: Pen, page: Sheet) {
  const zero = page.toPaper({ x: 0, z: 0 });
  p.translate(zero.x, zero.y);
  if (page.turn) p.rotate(Math.PI / 2);
  p.scale(page.scale, page.scale);
}
export function engraveRelief(p: Pen, s: GroundPlan, page: Sheet) {
  parcels(p, s, page);
  hatch(p, s, page);
  p.save();
  worldPen(p, page);
  roads(p, s, page.scale);
  watercourses(p, s, page.scale);
  if (s.land.coast) seaChart(p, s.land.coast, true);
  villages(p, s, page.scale);
  p.restore();
}
