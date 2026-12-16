import type { Dispatch } from './career';
import { inkCompass } from './destinations';
import { landmark } from './landmarks';

type XY = [number, number];
// A route diagram rather than a projection. The six June fields are only a
// few miles apart. The fictional last muster is hundreds of miles south.
const june: XY[] = [
  [45, 86],
  [44, 58],
  [73, 66],
  [41, 41],
  [78, 18],
  [36, 20],
  [15.3, 84],
];
const seals = ['15 June', '16 June', '16 June', '17 June', '18–19 June', '18 June', 'July'];
export function hundredDays(
  canvas: HTMLCanvasElement,
  fields: Dispatch[],
  active: number,
  fate: 'empire' | 'loire' | 'open' = 'open',
) {
  const city = fate === 'empire',
    unsettled = fate === 'open';
  const { width: w, height: h } = canvas.getBoundingClientRect();
  const compact = w < 505 || h < 332;
  const tiny = w < 350 || h < 226;
  const big = w >= 690 && h >= 421;
  canvas.width = Math.round(2 * w);
  canvas.height = Math.round(2 * h);
  const p = canvas.getContext('2d')!;
  p.scale(2, 2);
  p.imageSmoothingEnabled = false;
  p.lineCap = 'round';
  p.lineJoin = 'round';
  let seed = 1815;
  const rnd = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const at = ([x, y]: XY): XY => [Math.round(x * w * 0.01), Math.round(y * h * 0.01)];
  const pins = june.map(at);
  const fill = (ink: string, x: number, y: number, a: number, b: number) => {
    p.fillStyle = ink;
    p.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
  };
  const line = (ps: XY[], ink: string, r = 1, colour = '') => {
    p.beginPath();
    for (const v of ps) p.lineTo(...v);
    if (colour) {
      p.closePath();
      p.fillStyle = colour;
      p.fill();
    }
    if (ink) {
      p.strokeStyle = ink;
      p.lineWidth = r;
      p.stroke();
    }
  };
  const stroke = (ps: XY[], ink: string, r = 1) => line(ps.map(at), ink, r);
  const text = (
    copy: string,
    x: number,
    y: number,
    size: number,
    ink = '#644028',
    bold = false,
    align: CanvasTextAlign = 'center',
  ) => {
    p.font = (bold ? '700 ' : '400 ') + size + 'px Marche';
    p.textAlign = align;
    p.textBaseline = 'middle';
    p.strokeStyle = '#f6e7c4';
    p.lineWidth = 3;
    p.strokeText(copy, Math.round(x), Math.round(y));
    p.fillStyle = ink;
    p.fillText(copy, Math.round(x), Math.round(y));
  };
  fill('#eedbb0', 0, 0, w, h);
  // Cropped fields, old survey grid, fold shadows and flecks in the rag paper.
  for (let i = 0; i < 200; i++) {
    const x = rnd() * w,
      y = rnd() * h,
      u = 9 + rnd() * w * 0.078,
      v = 5 + rnd() * h * 0.045,
      skew = (rnd() - 0.5) * u;
    line(
      [
        [x, y],
        [x + u, y - 4],
        [x + u + skew, y + v],
        [x + skew, y + v + 3],
      ],
      '#87654026',
      0.5,
      ['#a6aa692e', '#b5b96025', '#c6924a23', '#fff1b649'][i % 4],
    );
  }
  for (let i = 0; i < Math.floor((w * h) / 56); i++)
    fill(rnd() > 0.5 ? '#7b582223' : '#fffbcea5', rnd() * w, rnd() * h, rnd() * 3 + 1, 1);
  for (let i = 1; i < 8; i++) {
    stroke(
      [
        [i * 12.5, 0],
        [i * 12.5, 100],
      ],
      '#7a562425',
    );
    stroke(
      [
        [0, i * 12.5],
        [100, i * 12.5],
      ],
      '#7a562425',
    );
  }
  fill('#a6885a2a', w * 0.5 - 2, 0, 2, h);
  fill('#fff6db64', w * 0.5, 0, 1, h);
  // Ridge hachures on the Mont-Saint-Jean plateau, the heights above
  // Fleurus and the broken country either side of the chaussée.
  function ridge(x: number, y: number, length: number, angle: number) {
    p.save();
    p.translate(...at([x, y]));
    p.rotate(angle);
    const d = (length * w) / 100;
    for (let i = 0; i < d; i += 3 + rnd() * 3) {
      const a = Math.sin((i / d) * 5.8),
        height = Math.sin((i / d) * Math.PI) * (rnd() * 6 + 4);
      line(
        [
          [i, a * 3],
          [i + height * 0.39, a * 3 + height],
        ],
        '#8c613777',
        0.9,
      );
      if (i % 2 < 1)
        line(
          [
            [i, a * 3 - 4],
            [i - 2, a * 3 - 7],
          ],
          '#8c61374d',
        );
    }
    p.restore();
  }
  ridge(11, 23, 26, -0.15);
  ridge(28, 29, 21, -0.03);
  ridge(56, 48, 19, -0.39);
  ridge(68, 57, 23, 0.18);
  ridge(59, 84, 28, -0.29);
  ridge(5, 55, 21, -0.32);
  ridge(81, 30, 17, -0.1);
  ridge(82, 94, 23, -0.43);
  const grove = (x: number, y: number, sx: number, sy: number) => {
    const n = Math.round((sx * sy * w * h) / 149000),
      u = big ? 2 : 1;
    const clump: XY[] = [];
    for (let k = 0; k < n; k++) {
      const a = rnd() * Math.PI * 2,
        r = Math.sqrt(rnd());
      clump.push(at([x + Math.cos(a) * sx * r, y + Math.sin(a) * sy * r]));
    }
    for (const [l, t] of clump.sort((a, b) => a[1] - b[1])) {
      fill('#654632a3', l, t + u, u, 2 * u);
      fill('#455834bb', l - 2 * u, t - u, 4 * u, 3 * u);
      fill(rnd() < 0.46 ? '#879247' : '#637b48', l - 2 * u, t - 2 * u, 4 * u, 3 * u);
      fill('#aeb967', l - u, t - 3 * u, 2 * u, 2 * u);
    }
  };
  grove(48, 3, 18, 8);
  grove(92, 16, 10, 7);
  grove(9, 31, 10, 7);
  grove(28, 53, 7, 8);
  grove(65, 36, 11, 7);
  grove(85, 49, 10, 6);
  grove(7, 62, 11, 5);
  grove(62, 93, 6, 10);
  grove(97, 77, 7, 11);
  const river = (ps: XY[], s = 2.7) => {
    stroke(ps, '#566856b0', s + 1.6);
    stroke(ps, '#6e9fa2', s);
    stroke(ps, '#cae1c8', 0.76);
  };
  river(
    [
      [0, 96],
      [14, 91],
      [25, 95],
      [33, 91],
      [38, 92],
      [45, 86],
      [51, 88],
      [56, 85],
      [64, 87],
      [71, 82],
      [82, 84],
      [89, 81],
      [100, 83],
    ],
    4,
  );
  river([
    [34, 45],
    [41, 41],
    [48, 40],
    [53, 43],
    [56, 40],
    [61, 41],
    [67, 35],
    [71, 34],
    [72, 27],
    [78, 18],
    [77, 15],
    [81, 9],
    [79, 5],
    [82, 0],
  ]);
  river(
    [
      [56, 61],
      [62, 64],
      [67, 63],
      [73, 66],
      [76, 65],
      [81, 69],
      [89, 68],
      [95, 73],
      [100, 73],
    ],
    1.45,
  );
  river(
    [
      [28, 26],
      [35, 28],
      [39, 27],
      [45, 31],
      [52, 29],
    ],
    1.4,
  );
  const road = (ps: XY[], size = 2.3) => {
    stroke(ps, '#8b673e', size + 1.5);
    stroke(ps, '#fff2cb', size);
  };
  const trunk: XY[] = [
    [46, 100],
    june[0],
    [43, 74],
    [45, 69],
    june[1],
    june[3],
    [39, 32],
    june[5],
    [35, 9],
    [32, 0],
  ];
  const east: XY[] = [[45, 69], [55, 65], [63, 69], june[2], [81, 62], [89, 60], [100, 58]];
  const eastRoad: XY[] = [june[2], [71, 55], [74, 46], [73, 38], [79, 29], june[4], [87, 6], [90, 0]];
  const brabant: XY[] = [[0, 59], [17, 57], [26, 56], june[1], [58, 56], [71, 55], [84, 58], [100, 58]];
  for (const path of [trunk, east, eastRoad, brabant]) road(path, big ? 3 : 2);
  road([[0, 16], [14, 20], june[5], [49, 18], [58, 20], [64, 16], june[4], [100, 28]], 1.35);
  road([[17, 57], [21, 40], [30, 35], june[3], [56, 40], [62, 30], [78, 18]], 1.22);
  road([[100, 88], [84, 92], [65, 89], june[0], [29, 79], [17, 57], [6, 38]], 1.2);

  // Small hamlets sit on the roads. Major stops get separate, selectable art.
  function town(x: number, y: number, n: number) {
    const [l, t] = at([x, y]);
    const k = big ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const u = l + Math.cos(i * 1.82) * i * k * 1.29,
        v = t + Math.sin(i * 1.82) * i * k * 0.83;
      fill('#80533a', u - 2 * k, v - k, 4 * k, 3 * k);
      fill('#fff0c2', u - 2 * k, v - k, 3 * k, 2 * k);
      fill('#aa462a', u - 2 * k, v - 2 * k, 4 * k, k);
    }
    fill('#582b26', l - 2, t - 6, 4, 7);
    fill('#fef3cf', l - 1, t - 5, 2, 6);
  }
  const villages: XY[] = [
    [17, 57],
    [55, 65],
    [63, 69],
    [49, 18],
    [45, 69],
    [64, 16],
    [39, 32],
    [89, 60],
    [71, 55],
    [56, 40],
    [62, 30],
    [35, 9],
    [79, 29],
    [21, 40],
    [30, 35],
    [29, 79],
  ];
  for (const [x, y] of villages) town(x, y, 3 + Math.floor(rnd() * 5));
  function arrow(ps: XY[], ink: string) {
    const xs = ps.map(at);
    const selected = ps.at(-1) === june[active];
    if (selected) line(xs, '#ffdc78cd', big ? 12 : 8);
    line(xs, '#fff0c991', big ? 7 : 5);
    p.setLineDash(big ? [8, 4] : [5, 3]);
    line(xs, ink, big ? 3.6 : 2.45);
    p.setLineDash([]);
    const [u, v] = xs.at(-2)!,
      [x, y] = xs.at(-1)!;
    p.save();
    p.translate(x, y);
    p.rotate(Math.atan2(y - v, x - u));
    p.translate(-19, 0);
    line(
      [
        [0, 0],
        [-10, -6],
        [-8, 0],
        [-10, 6],
        [0, 0],
      ],
      '#ffefcb',
      1,
      ink,
    );
    p.restore();
  }
  arrow([june[0], [43, 74], [45, 69], june[1]], '#a4301f');
  arrow([[45, 69], [55, 65], [63, 69], june[2]], '#9d3922');
  arrow([june[1], [41, 53], [42, 47], june[3]], '#99321d');
  arrow([june[3], [41, 37], [39, 32], [36, 28], june[5]], '#99321d');
  arrow([june[2], [71, 55], [74, 46], [73, 38], [79, 29], june[4]], '#334f73');
  if (!compact) {
    const small = big ? 16 : 14;
    text('BRUXELLES ↑', ...at([34, 4]), small, '#283c4a', true);
    text('Sambre', ...at([72, 87]), small, '#295c6c', true);
    text('Dyle', ...at([56, 45]), small, '#295c6c', true);
    text('Nivelles', ...at([16, 61]), small);
    text('Fleurus', ...at([60, 74.8]), small);
    const pennant = (x: number, y: number, colour: string, dir: number) => {
      const [a, b] = at([x, y]),
        k = big ? 2 : 1;
      fill('#3b3020', a, b, 2, k * 9);
      fill('#51331c', a + (dir === 1 ? 1 : -k * 10), b, 10 * k, 6 * k);
      fill(colour, a + (dir === 1 ? 2 : -k * 10 + 1), b + 1, 10 * k - 2, 6 * k - 2);
      fill('#f2d583', a + dir * 3 * k, b + 2 * k, 2 * k, k * 2);
      for (let j = 0; j < 4; j++) fill('#533921', a + dir * j * 4 * k, b + 10 * k, 3 * k, k * 2);
    };
    pennant(13, 34 - (big ? 6 : 5), '#aa3524', 1);
    pennant(90, 34 - (big ? 6 : 5), '#20436c', -1);
    text('Wellington', ...at([14, 34]), small, '#813526', true);
    text('Blücher', ...at([88, 34]), small, '#303e60', true);
    text('Charleroi – Bruxelles', ...at([51, 96]), small);
    text('Bois de Bossu', ...at([23, 48]), small);
    if (big) {
      text('Forêt de Soignes', ...at([53, 8]), 16, '#374d33');
      text('Vieux-Genappe', ...at([49, 32]), 15);
      text('Sombreffe', ...at([86, 56]), 15);
      text('Gosselies', ...at([36, 73]), 15);
      text('Lasne', ...at([61, 27]), 15);
      text('Plancenoit', ...at([46, 24]), 15);
    }
    inkCompass(p, w * 0.915, h * 0.897, Math.min(29, w * 0.043, h * 0.063));
  }
  const box = (x: number, y: number, b: number, d: number) => {
    fill('#49372855', x + 3, y + 4, b, d);
    fill('#624635', x, y, b, d);
    fill('#eed29e', x + 1, y + 1, b - 2, d - 2);
    fill('#99724c', x + 3, y + 3, b - 6, d - 6);
    fill('#f9ebc6', x + 4, y + 4, b - 8, d - 8);
  };
  if (!compact) {
    const bw = Math.min(w * 0.267, 225),
      bh = big ? 68 : 51;
    box(9, 9, bw, bh);
    text('BELGIQUE', 9 + bw / 2, big ? 33 : 27, big ? 25 : 19, '#202e46', true);
    text('15–19 JUIN 1815', 9 + bw / 2, big ? 55 : 45, big ? 16 : 14, '#843527', true);
  } else if (w >= 300) text('JUIN 1815', ...at([15, 6.5]), 14, '#702f22', true);
  // South of the sheet, with its own frame, river, farms and withdrawal.
  const left = Math.round(w * 0.02),
    top = Math.round(h * 0.687),
    bw = Math.round(w * 0.27),
    bh = Math.round(h * 0.29);
  box(left, top, bw, bh);
  p.save();
  p.beginPath();
  p.rect(left + 5, top + 5, bw - 10, bh - 10);
  p.clip();
  river(
    [
      [0, 86],
      [5, 83],
      [10, 84],
      [15, 84],
      [20, 86],
      [28, 81],
      [32, 79],
    ],
    3.5,
  );
  town(6, 88, city ? 11 : 5);
  town(24, 80, city ? 15 : 5);
  if (city) {
    town(19, 86, 8);
    town(10, 84, 6);
  }
  if (!compact) {
    road(
      [
        [9, 98],
        [14, 85],
        [25, 69],
      ],
      1.5,
    );
    text('VII  ·  JUILLET', ...at([15, 72]), big ? 16 : 14, '#943b28', true);
    text(city ? 'Seine' : unsettled ? 'France' : 'Orléans', ...at([8, 80]), big ? 15 : 13);
  }
  p.restore();
  // Keep the badges on the actual intersections. Lettering is cut to the
  // sides of the pins so Genappe never runs into either neighbouring field.
  const hits: string[] = fields.map(() => '');
  const areas: { l: number; t: number; w: number; h: number }[] = [];
  const mark = (i: number, l: number, t: number, width: number, height: number, kind: string) => {
    const [x, y] = pins[i];
    hits[i] +=
      '<span aria-hidden="true" class="map-target map-' +
      kind +
      '" style="left:calc(50% + ' +
      Math.round(l - x) +
      'px);top:calc(50% + ' +
      Math.round(t - y) +
      'px);width:' +
      width +
      'px;height:' +
      height +
      'px"></span>';
    areas.push({ l, t, w: width, h: height });
  };
  const nudge = [1, -1, 1, -1, -1, 1, 0];
  for (const [i, [x, y]] of pins.entries()) {
    const s =
      i === 6
        ? city
          ? 'Paris'
          : unsettled
            ? compact
              ? 'Finale'
              : 'Paris / Loire'
            : compact
              ? 'Loire'
              : 'La Loire'
        : fields[i].name;
    let sign = nudge[i];
    if (tiny && (i === 1 || i === 3 || i === 5)) sign = -1;
    if (compact && i === 2) sign = -1;
    if (compact && i === 5) sign = -1;
    if (compact && i === 4) sign = 1;
    const dates = !compact && i !== 6 && h >= 355;
    const a = dates ? 16 : 0;
    let size = big ? 20 : compact ? 15 : 17;
    const margin = compact ? 19 : 23;
    const measure = () => {
      p.font = '700 ' + size + 'px Marche';
      return Math.ceil(p.measureText(s).width) + 6;
    };
    const available = sign > 0 ? w - x - margin - 2 : sign < 0 ? x - margin - 2 : bw - 6;
    while (measure() > available && size > 12) size--;
    let width = measure();
    if (dates) width = Math.max(88, width);
    if (sign > 0 && x + margin + width > w - 1) sign = -1;
    const l = sign > 0 ? x + margin : sign < 0 ? x - margin - width : x - width / 2;
    const top = i === 6 ? Math.min(h * 0.97 - size - 3, y + 18) : Math.round(y - (size + a) * 0.5 - 2);
    mark(i, l, top, width, size + a + 4, 'name');
    const cx = l + width * 0.5;
    text(s, cx, top + size * 0.5 + 2, size, i === active ? '#a52518' : '#15283b', true);
    if (dates) text(seals[i], cx, top + size + 10, 15, '#7e301a', true);
  }
  const all = [active, 5, 0, 3, 1, 2, 4, 6];
  for (const i of new Set(all)) {
    const [x, y] = pins[i];
    for (const scale of tiny ? [] : big ? [2, 1.5, 1] : compact ? [1] : [1.5, 1]) {
      const width = 32 * scale,
        height = 26 * scale;
      const u = Math.round(x - width * 0.5),
        v = Math.round(y - 18 - height);
      if (
        i === 6 ||
        v < 4 ||
        areas.some((a) => a.l < u + width && a.l + a.w > u && a.t < v + height && a.t + a.h > v) ||
        pins.some(([a, b]) => a - 18 < u + width && a + 18 > u && b - 17 < v + height && b + 17 > v)
      )
        continue;
      mark(i, u, v, width, height, 'art');
      p.drawImage(landmark(fields[i]), u, v, width, height);
      break;
    }
  }
  p.strokeStyle = '#684b30';
  p.lineWidth = 1;
  p.strokeRect(2.5, 2.5, Math.round(w) - 5, Math.round(h) - 5);
  return { pts: pins, hits, w, h };
}
