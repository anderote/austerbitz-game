import { inkCompass } from './destinations';
import earth from './shore.json';
// Paper maps use an equirectangular chart with local longitude scale.
// Insets describe the French approach from the lower edge.
const navy = '#193149',
  red = '#913927',
  paper = '#f1deb4',
  sea = '#99b4b4';
let seed = 1;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function context(canvas, wide, tall, detail = 2) {
  canvas.width = Math.round(wide * detail);
  canvas.height = Math.round(tall * detail);
  const p = canvas.getContext('2d');
  p.scale(detail, detail);
  p.lineJoin = p.lineCap = 'round';
  return p;
}
function line(p, a, b, c, d, color, width = 1) {
  p.beginPath();
  p.moveTo(a, b);
  p.lineTo(c, d);
  p.strokeStyle = color;
  p.lineWidth = width;
  p.stroke();
}
function pen(p, points, ink, w = 1, fill) {
  p.beginPath();
  for (const [x, y] of points) p.lineTo(x, y);
  if (fill) {
    p.fillStyle = fill;
    p.fill();
  }
  if (ink) {
    p.strokeStyle = ink;
    p.lineWidth = w;
    p.stroke();
  }
}
function oval(p, x, y, rx, ry, fill, stroke = null, w = 1) {
  p.beginPath();
  p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) {
    p.fillStyle = fill;
    p.fill();
  }
  if (stroke) {
    p.strokeStyle = stroke;
    p.lineWidth = w;
    p.stroke();
  }
}
function label(p, s, x, y, font, ink = navy, halo) {
  p.font = font;
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  if (halo) {
    p.lineWidth = 4;
    p.strokeStyle = halo;
    p.strokeText(s, x, y);
  }
  p.fillStyle = ink;
  p.fillText(s, x, y);
}
function wear(p, w, h) {
  const gradient = p.createRadialGradient(
    w * 0.47,
    h * 0.43,
    h * 0.19,
    w * 0.5,
    h * 0.5,
    Math.hypot(w, h) * 0.56,
  );
  gradient.addColorStop(0, '#fff7d91a');
  gradient.addColorStop(0.8, '#88471111');
  gradient.addColorStop(1, '#743a0b48');
  p.fillStyle = gradient;
  p.fillRect(0, 0, w, h);
  for (let j = 0; j < w * h * 0.095; j++) {
    p.fillStyle = random() < 0.6 ? '#6b421515' : '#fff8e734';
    p.fillRect(random() * w, random() * h, random() * 2 + 0.45, random() + 0.32);
  }
  for (let x = w / 4; x < w; x += w / 4) {
    const g = p.createLinearGradient(x - 14, 0, x + 16, 0);
    g.addColorStop(0, '#5f260600');
    g.addColorStop(0.45, '#5f260618');
    g.addColorStop(0.49, '#552c0c32');
    g.addColorStop(0.55, '#fff6d775');
    g.addColorStop(1, '#fff6d700');
    p.fillStyle = g;
    p.fillRect(x - 14, 0, 30, h);
  }
  line(p, 0, h * 0.5, w, h * 0.5, '#713f1729', 1.8);
  line(p, 0, h * 0.5 + 1.2, w, h * 0.5 + 1.2, '#fffff03f', 1);
}
function peak(p, x, y, s) {
  pen(
    p,
    [
      [x - s, y + s * 0.32],
      [x - s * 0.22, y - s * 0.8],
      [x, y - s],
      [x + s, y + s * 0.36],
    ],
    '#7a5736',
    0.83,
    '#ccb786',
  );
  for (let i = 0; i < 6; i++)
    line(
      p,
      x + 0.15 * i * s,
      y + (0.19 * i - 0.87) * s,
      x + (0.08 * i - 0.24) * s,
      y + 0.23 * s,
      '#86613f',
      0.72,
    );
}
function grove(p, x, y, s) {
  oval(p, x, y + s * 0.33, s * 0.7, s * 0.19, '#51432644');
  line(p, x, y + s * 0.42, x, y, '#413e27', 0.88);
  pen(
    p,
    [
      [x - s * 0.44, y],
      [x - s * 0.18, y - s * 0.49],
      [x - s * 0.34, y - s * 0.49],
      [x, y - s],
      [x + s * 0.38, y - s * 0.5],
      [x + s * 0.22, y - s * 0.5],
      [x + s * 0.47, y],
      [x, y + s * 0.21],
      [x - s * 0.44, y],
    ],
    '#3a5039',
    0.7,
    random() < 0.45 ? '#718157' : '#516f51',
  );
}
const ridges = [
  [
    [-7, 43],
    [-5.8, 43.2],
    [-3, 43],
  ],
  [
    [-1.65, 43.2],
    [0.83, 42.66],
    [2.5, 42.45],
  ],
  [
    [-7.4, 40.3],
    [-5.3, 40.3],
    [-3.7, 40.75],
    [-2.87, 41.06],
  ],
  [
    [2.4, 45.2],
    [3.3, 45.3],
    [4, 44.2],
  ],
  [
    [6.6, 44.2],
    [6.9, 45.6],
    [8, 46.5],
    [10, 47.12],
    [12, 47.18],
    [14.1, 46.93],
  ],
  [
    [8.55, 44.4],
    [10.6, 44.18],
    [12.8, 43.05],
    [13.8, 41.85],
    [16.2, 40.0],
  ],
  [
    [8.38, 48.84],
    [8.21, 47.89],
  ],
  [
    [10.3, 50.9],
    [12.5, 50.45],
    [14.3, 50.91],
    [16.3, 50.6],
  ],
  [
    [18.63, 49.6],
    [20.2, 49.3],
    [23, 48.83],
    [25.6, 47.15],
    [25.6, 45.38],
    [22.5, 45.2],
  ],
  [
    [15, 45],
    [17.8, 43.5],
    [20, 41.88],
    [21.4, 39.8],
  ],
  [
    [25, 42.5],
    [27.7, 42.8],
  ],
  [
    [31.7, 30.3],
    [33.1, 28.3],
  ],
  [
    [-4, 33.8],
    [-1.6, 34.86],
    [2, 35.5],
    [5.4, 35.7],
  ],
];
function chart(canvas, area, full) {
  const { width: w, height: h } = canvas.getBoundingClientRect();
  if (w < 1 || h < 1) return;
  const p = context(canvas, w, h);
  seed = 977;
  const [l, b, r, t] = area,
    cy = (t + b) * 0.5,
    cx = (l + r) * 0.5,
    scale = Math.min(w / (r - l) / 0.73, h / (t - b)),
    dx = scale * 0.73;
  const project = (x, y) => [(x - cx) * dx + w / 2, (cy - y) * scale + h / 2];
  p.fillStyle = sea;
  p.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h * 0.022; i++) {
    const x = random() * w,
      y = random() * h;
    line(p, x, y, x + random() * 12, y, '#406d7633', 0.77);
  }
  const draw = (collection, ink, sw, fill) => {
    p.beginPath();
    for (const shape of collection) {
      for (let i = 0; i < shape.length; i += 2) {
        const x = (shape[i] * 0.001 - cx) * dx + w / 2,
          y = (cy - shape[i + 1] * 0.001) * scale + h / 2;
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
    }
    if (fill) {
      p.fillStyle = fill;
      p.fill('evenodd');
    }
    if (ink) {
      p.strokeStyle = ink;
      p.lineWidth = sw;
      p.stroke();
    }
  };
  for (const n of [10, 6, 2]) draw(earth.land, '#27445430', n);
  draw(earth.land, '#665237', 1.2, '#e8d4a7');
  draw(earth.rivers, '#497a91', full ? 1.1 : 1.9);
  draw(earth.lakes, '#57838c', 0.9, '#95b0ac');
  for (let i = 1; i < 14; i++) line(p, (w * i) / 14, 0, (w * i) / 14, h, '#80592f27', 0.68);
  for (let i = 1; i < 9; i++) line(p, 0, (h * i) / 9, w, (h * i) / 9, '#80592f27', 0.68);
  for (const range of ridges) {
    for (let i = 1; i < range.length; i++) {
      const [x, y] = project(...range[i - 1]),
        [a, b] = project(...range[i]);
      const n = Math.min(85, Math.ceil(Math.hypot(a - x, b - y) / (full ? 6 : 11)));
      for (let j = 0; j < n; j++) {
        const q = j / n,
          c = x + (a - x) * q,
          d = y + (b - y) * q;
        if (c < -30 || c > w + 30 || d < -30 || d > h + 30) continue;
        peak(p, c + random() * 6, d + random() * 12, (4 + random() * 7) * (full ? 0.92 : 1.5));
      }
    }
  }
  wear(p, w, h);
  if (full) {
    for (const [x, y, s, rot] of [
      [-12, 49, 'A T L A N T I C', -1.33],
      [17, 35.3, 'M E D I T E R R A N E A N', 0],
      [33.6, 43, 'B L A C K   S E A', 0],
      [2, 56.1, 'N O R T H   S E A', 0],
      [28, 36.7, '', 0],
    ]) {
      p.save();
      p.translate(...project(x, y));
      p.rotate(rot);
      label(p, s, 0, 0, '700 ' + Math.max(12, Math.round(w * 0.012)) + 'px Marche', '#285868be');
      p.restore();
    }
    if (w > 500) inkCompass(p, w - 67, h - 65, 32);
  }
  return { p, project, w, h };
}

function tactical(canvas, f) {
  const w = 420,
    h = 255,
    p = context(canvas, w, h, canvas.classList.contains('thumb') ? 0.8 : 1.8);
  seed = 682 + f.id;
  const snow = ['Ice', 'Snow'].includes(f.type),
    sand = f.type === 'Desert';
  // A common paper frame keeps the index legible while preserving field proportions.
  const factor = Math.min(w / f.w, h / f.h);
  const rw = f.w * factor,
    rh = f.h * factor;
  p.fillStyle = '#cbba95';
  p.fillRect(0, 0, w, h);
  for (let i = -h; i < w; i += 8) line(p, i, 0, i + h, h, '#75623951', 0.68);
  p.save();
  p.translate((w - rw) / 2, (h - rh) / 2);
  p.scale(rw / w, rh / h);
  p.beginPath();
  p.rect(0, 0, w, h);
  p.clip();
  const s = w / 7,
    z = h / 5;
  const cell = (i, j) => f.layout[j]?.[i];
  const wet = (i, j) => ['~', '+', 'i'].includes(cell(i, j));
  const fill = snow ? '#e8e6d9' : sand ? '#e9c989' : '#e8d6ab';
  p.fillStyle = fill;
  p.fillRect(0, 0, w, h);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 7; i++) {
      const k = cell(i, j),
        x = (i + 0.5) * s,
        y = (j + 0.5) * z;
      if (i < 6) line(p, x + s / 2, 0, x + s / 2, h, '#91663744', 0.65);
      if (j < 4) line(p, 0, y + z / 2, w, y + z / 2, '#91663744', 0.65);
      if (wet(i, j)) {
        const c = k === 'i' ? '#b8d1d5' : '#70a0b2';
        oval(p, x, y, s * 0.54, z * 0.5, c, '#486a79');
        for (const [di, dj] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ])
          if (wet(i + di, j + dj)) line(p, x, y, x + di * s, y + dj * z, c, z * 0.88);
      }
      if ('.cgm'.includes(k)) {
        const c = { '.': '#9376423a', g: '#46603956', c: '#a17d36aa', m: '#55847796' }[k];
        for (let l = 0; l < (k === '.' ? 6 : 16); l++) {
          const u = (random() - 0.5) * s * 0.8,
            v = (random() - 0.5) * z * 0.8;
          if (k === 'c') line(p, x - 25 + l * 3, y - 16, x - 21 + l * 3, y + 16, c, 1.1);
          else if (k === 'g')
            oval(p, x - 20 + (l % 4) * 13, y - 16 + Math.floor(l / 4) * 11, 4, 4, '#7a8d56', '#536236');
          else line(p, x + u, y + v, x + u + 5, y + v - (k === 'm' ? 3 : 0), c, 1.3);
        }
      }
      if (k === 's' || k === '^') {
        for (let l = 0; l < 5; l++)
          oval(
            p,
            x + 1.5 * l,
            y - 0.8 * l,
            38 - 6 * l,
            28 - 4 * l,
            l === 0 ? '#af8c4b30' : null,
            k === 's' ? '#a27b3e74' : '#836138c4',
            1,
          );
        for (let l = 0; l < 36; l++) {
          const a = (l * Math.PI) / 18,
            d = 38 + random() * 6;
          line(
            p,
            x + Math.cos(a) * 32,
            y + Math.sin(a) * 24,
            x + Math.cos(a) * d,
            y + Math.sin(a) * (d - 9),
            '#866438bd',
            1,
          );
        }
      }
      if (k === 'X')
        for (let l = 0; l < 6; l++)
          peak(p, x + random() * 40 - 20, y + random() * 24 - 10, 11 + random() * 12);
      if (k === 'T')
        for (let l = 0; l < 18; l++) grove(p, x + random() * s - 30, y - 16 + l * 2.4, 8 + random() * 9);
    }
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 7; i++) {
      const k = cell(i, j),
        x = (i + 0.5) * s,
        y = (j + 0.5) * z;
      if (k === 'i')
        pen(
          p,
          [
            [x - 21, y + 12],
            [x - 7, y - 3],
            [x + 5, y - 5],
            [x + 18, y - 17],
          ],
          '#f9fbf3',
          2,
        );
      if (k === '=' || k === '+') {
        let count = 0;
        for (const [di, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          if (['=', '+', 'H', '#', 'A'].includes(cell(i + di, j + dj))) {
            count++;
            line(p, x, y, x + di * s * 0.61, y + dj * z * 0.61, '#856039', 8);
            line(p, x, y, x + di * s * 0.61, y + dj * z * 0.61, '#e5bf7d', 6);
          }
        if (!count) for (const k of [-3, 3]) line(p, x + k, y - z * 0.6, x + k, y + z * 0.6, '#7e5930');
        if (k === '+') {
          p.save();
          p.translate(x, y);
          if (wet(i, j + 1) && wet(i, j - 1)) p.rotate(Math.PI / 2);
          for (let l = -6; l <= 6; l++) line(p, -8, l * 4.1, 8, l * 4.1, l % 2 ? '#745337' : '#996d43', 4);
          for (const u of [-8, 8]) line(p, u, -27, u, 27, '#523b2c', 2);
          p.restore();
        }
      }
      if (k === '-' || k === 'A') {
        const len = k === 'A' ? 19 : 30;
        line(p, x - len, y, x + len, y, '#3c3b30', 7);
        for (let l = -len; l <= len; l += 9) line(p, x + l, y - 4, x + l, y, '#3c3b30', 4);
        if (k === 'A') {
          const a = Array.from({ length: 13 }, (_, n) => [
            x + Math.cos((n * Math.PI) / 6) * (n % 2 ? 14 : 24),
            y + Math.sin((n * Math.PI) / 6) * (n % 2 ? 14 : 24),
          ]);
          pen(p, a, '#443629', 3, '#b39969');
          oval(p, x, y, 6, 6, '#573721');
        }
      }
      if (k === 'H' || k === '#' || k === 'u') {
        for (let n = 0; n < (k === 'H' ? 5 : 14); n++) {
          const u = x + random() * 46 - 23,
            v = y + random() * 34 - 17;
          p.save();
          p.translate(u, v);
          p.rotate(k === '#' ? 0.18 : (random() - 0.5) * 1.3);
          p.fillStyle = '#73533a';
          p.fillRect(-6, -4, 13, 10);
          p.fillStyle = k === 'u' ? '#837165' : '#b7633c';
          p.fillRect(-5, -5, 11, 8);
          line(p, -6, 0, 6, 0, '#57351f');
          if (k === 'u') line(p, -6, 6, 4, -6, fill, 3);
          p.restore();
        }
      }
      if (k === 'p')
        pen(
          p,
          [
            [x - 20, y + 9],
            [x, y - 21],
            [x + 18, y + 12],
            [x - 20, y + 9],
          ],
          '#664b29',
          2,
          '#b58345',
        );
    }
  wear(p, w, h);
  // Opposing rolls enter from the top. A tricolour identifies the player.
  for (const [x, y, c] of [
    [84, 22, red],
    [300, 18, red],
    [205, 229, navy],
    [120, 224, '#527692'],
    [310, 232, '#527692'],
  ]) {
    p.fillStyle = c;
    p.strokeStyle = '#ffeac0';
    p.lineWidth = 1.5;
    p.fillRect(x - 19, y - 4, 38, 9);
    p.strokeRect(x - 19, y - 4, 38, 9);
  }
  for (let i = 0; i < 3; i++) line(p, 205 + i * 6, 214, 205 + i * 6, 202, [navy, '#fffdf1', red][i], 6);
  line(p, 201, 224, 201, 198, '#41291b', 2);
  p.strokeStyle = '#56391f';
  p.lineWidth = 1.5;
  p.strokeRect(3, 3, w - 6, h - 6);
  p.restore();
}

export { chart, tactical };
