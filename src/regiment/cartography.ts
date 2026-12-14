import { randomStream } from './world';
import { roadBook } from './road';

export const sheetWidth = 960,
  sheetHeight = 570;
const paths = [
  'M275 207 C304 205 330 286 386 292',
  'M386 292 C412 257 477 275 511 194',
  'M511 194 C561 198 567 269 620 263',
  'M620 263 Q648 191 691 206 T739 185',
  'M739 185 C781 173 788 100 863 105',
  'M863 105 C942 215 852 222 810 327',
  'M810 327 C802 387 726 360 696 444',
  'M696 444 C640 453 629 374 559 381',
  'M559 381 Q452 357 393 444',
  'M393 444 C342 445 303 354 247 365',
  'M247 365 Q213 314 183 309 T102 270',
];
const rivers = [
  'M-4 413 C52 375 29 275 87 258 S175 179 132 118 Q90 57 164 -8',
  'M205 576 Q156 509 203 462 T227 364 Q181 281 204 228 T300 190 Q354 216 406 169 C503 108 454 73 537 -5',
  'M404 168 C416 197 344 228 397 281 S495 290 518 228',
  'M573 574 Q601 465 743 483 T855 419 C853 344 937 353 902 265 T878 87 Q873 20 948 -8',
  'M869 365 Q801 310 756 351 T623 316 Q573 298 632 240',
  'M935 233 C890 136 857 142 812 147 S776 96 697 98 T572 61',
  'M101 79 C133 86 199 38 255 70 Q339 146 413 57',
];
let paper: HTMLCanvasElement | undefined;
// Make the parchment once. The roads, tokens and earned honours sit above it.
function paint() {
  const el = document.createElement('canvas');
  el.width = sheetWidth;
  el.height = sheetHeight;
  const a = el.getContext('2d')!,
    r = randomStream(181212);
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    a.fillStyle = color;
    a.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const line = (path: string, w: number, c: string) => {
    a.strokeStyle = c;
    a.lineWidth = w;
    a.stroke(new Path2D(path));
  };
  const poly = (path: string, c: string) => {
    a.fillStyle = c;
    a.fill(new Path2D(path));
  };
  const dot = (x: number, y: number, w: number, h: number, c: string) => {
    a.fillStyle = c;
    a.beginPath();
    a.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    a.fill();
  };
  const data = a.createImageData(el.width, el.height);
  const tex = Array.from({ length: 40000 }, () => r() - 0.5);
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j;
    const k = i + 200 * j;
    return (tex[k] * (1 - u) + tex[k + 1] * u) * (1 - v) + (tex[k + 200] * (1 - u) + tex[k + 201] * u) * v;
  }
  for (let y = 0; y < el.height; y++)
    for (let x = 0; x < el.width; x++) {
      const n = noise(x / 115, y / 110) * 36 + noise(x / 46, y / 39) * 21 + noise(x / 11, y / 10) * 8;
      const wet = noise((x + 85) / 84, (y + 51) / 74) * 67 + noise(x / 32, y / 28) * 21;
      const grain = n + 15 * (r() - 0.5) + (r() > 0.985 ? -18 : 0);
      const shade = Math.max(0, -wet - 4);
      const i = 4 * (x + y * el.width);
      data.data[i] = 221 + grain - 1.91 * shade;
      data.data[i + 1] = 204 + grain - shade;
      data.data[i + 2] = 164 + grain - 0.58 * shade;
      data.data[i + 3] = 255;
    }
  a.putImageData(data, 0, 0);
  // Old field boundaries, visible through the ink.
  for (let j = 0; j < 35; j++) {
    const x = r() * 964,
      y = r() * 564;
    a.save();
    a.translate(x, y);
    a.rotate((r() - 0.5) * 0.98);
    for (let k = 0; k < 8; k++) {
      const px = (k % 4) * 14,
        py = Math.floor(k / 4) * 13;
      box(px, py, 13, 12, ['#b7995c35', '#bb81302b', '#78803e26', '#f5d9974f'][Math.floor(r() * 4)]);
      for (let q = 0; q < 6; q++) box(px + q * 2, py, 1, 12, '#573f2421');
    }
    a.restore();
  }
  // Fine meridians and folds.
  for (let x = 76; x < 960; x += 133) box(x, 0, 1, 570, '#4c442628');
  for (let y = 68; y < 570; y += 108) box(0, y, 960, 1, '#4c442625');
  for (let j = 0; j < 16; j++) {
    const x = 10 + r() * 925,
      y = 25 + r() * 512;
    const path = 'M' + x + ' ' + y + 'q33 -26 73 -7 t85 10';
    line(path, 2, '#93704957');
    a.setLineDash([3, 2]);
    line(path, 1, '#fff4bdad');
    a.setLineDash([]);
  }
  a.lineCap = 'round';
  for (const [i, path] of rivers.entries()) {
    const w = i === 1 ? 9 : i < 4 ? 6 : 3;
    line(path, w + 11, '#d7f0d653');
    line(path, w + 6, '#81755888');
    line(path, w + 3, '#f1deb3');
    line(path, w + 1, '#4d6b74');
    line(path, w - 1, '#7899a0');
    a.setLineDash([4, 7, 19, 5, 12]);
    line(path, 1.25, '#c0dbcf');
    a.setLineDash([]);
  }
  // Faceted relief with short engraved shadows.
  const hill = (x: number, y: number, w: number, h: number) => {
    a.save();
    a.translate(x, y);
    a.scale(w, h);
    poly('M-1 0L-.2 -.56L.02 -1L.51 -.52L1 .01L.32 .15Z', '#8d735361');
    poly('M-1 0L-.2 -.56L.02 -1L.23 -.41L-.32 -.12Z', '#ebd7a8');
    poly('M-1 0L.01 -1L-.24 -.5L-.35 -.55Z', '#fff3ca');
    poly('M.02 -1L.38 -.45L.33 -.46L.7 0L.32 -.31Z', '#90775885');
    a.restore();
    for (let q = 0; q < 5; q++) {
      const u = x + q * 3 + 1,
        v = y - h + q * 3.25 + 3;
      line('M' + u + ' ' + v + 'l' + (3 + q * 1.2) + ' ' + (5 + q * 0.63), 1, '#704f3356');
    }
  };
  for (const [cx, cy, n] of [
    [36, 67, 8],
    [258, 126, 11],
    [501, 61, 9],
    [683, 138, 6],
    [820, 256, 6],
    [284, 514, 15],
    [602, 539, 9],
    [884, 547, 12],
    [579, 326, 6],
    [24, 359, 6],
  ]) {
    for (let i = 0; i < n; i++) hill(cx + r() * 120, cy + r() * 29, 14 + r() * 23, 12 + r() * 31);
  }
  const pine = (x: number, y: number, h: number) => {
    const k = Math.ceil(h / 4),
      hi = r() < 0.22 ? '#788560' : '#52664e';
    dot(x + 3, y + 1, h * 0.52, 1.9, '#4634233a');
    box(x - 1, y - 4, 2, 5, '#785536');
    for (let i = 0; i < 3; i++) {
      const w = Math.max(2, k - i),
        v = y - h * (0.23 + 0.3 * i);
      box(x - w, v, w * 2 + 1, 3, '#33483f');
      box(x - w + 1, v - 2, w * 2 - 1, 3, hi);
      box(x - w + 1, v - 2, w, 1, '#bdc494');
      box(x + 1, v - 2, Math.max(1, w - 1), 2, '#3e5142');
    }
    box(x - 1, y - h - 1, 2, 4, '#475a43');
    box(x - 1, y - h - 1, 1, 2, '#f0eabe');
  };
  for (const [cx, cy, rx, ry, n] of [
    [45, 199, 69, 76, 92],
    [164, 148, 37, 87, 67],
    [326, 63, 102, 52, 107],
    [453, 187, 47, 38, 29],
    [580, 134, 71, 49, 67],
    [757, 49, 64, 41, 65],
    [684, 297, 59, 36, 43],
    [484, 333, 46, 25, 22],
    [603, 474, 65, 38, 45],
    [812, 489, 64, 43, 45],
    [934, 272, 48, 58, 59],
    [326, 351, 35, 33, 27],
    [128, 465, 83, 57, 60],
    [35, 528, 42, 48, 52],
    [256, 461, 46, 26, 20],
    [451, 515, 67, 39, 58],
  ]) {
    const pts = [];
    for (let j = 0; j < n; j++) {
      const u = r() * 6.2832,
        t = Math.sqrt(r());
      pts.push([cx + Math.cos(u) * t * rx, cy + Math.sin(u) * t * ry, 9 + r() * 10]);
    }
    pts.sort((u, v) => u[1] - v[1]);
    for (const [x, y, h] of pts) pine(x, y, h);
  }
  for (let j = 0; j < 640; j++) {
    const x = 8 + r() * 946,
      y = 8 + r() * 552;
    box(x, y, 1 + Math.round(r() * 3), 1, r() < 0.52 ? '#794f3343' : '#fff2c884');
  }
  // Small settlements in profile. The roofs, shutters and domes are built
  // from a common pixel vocabulary, with a different skyline at each stop.
  function house(x: number, y: number, w: number, h: number, roof: string) {
    box(x + 4, y - 1, w + 3, 3, '#51392255');
    box(x, y - h, w, h, '#75513a');
    box(x + 1, y - h, w - 6, h - 1, '#e9c392');
    box(x + w - 5, y - h, 4, h - 1, '#aa7754');
    for (let i = 0; i < 5; i++) {
      box(x - 2 + i, y - h - i, w + 4 - 2 * i, 1, roof);
      box(x - 2 + i, y - h - i, 3, 1, '#ffe6b0');
    }
    box(x + 3, y - 5, 3, 5, '#5b3e33');
    box(x + w - 5, y - 5, 2, 2, '#3d3435');
  }
  function dome(x: number, y: number, h: number, color: string) {
    box(x - 5, y - h, 11, h, '#8e573c');
    box(x - 4, y - h, 7, h - 1, '#fddfb0');
    box(x + 2, y - h, 2, h - 1, '#c65643');
    for (let j = 0; j < 2; j++) box(x - 3 + j * 4, y - h + 3, 2, 4, '#3e3e39');
    box(x - 6, y - h, 13, 2, '#693d2b');
    box(x - 5, y - h - 5, 11, 5, color);
    box(x - 6, y - h - 7, 12, 4, color);
    for (let j = 0; j < 6; j++) box(x - 5 + j, y - h - 7 - j, 11 - j * 2, 1, color);
    box(x - 3, y - h - 8, 2, 5, '#ffc979');
    box(x - 2, y - h - 9, 2, 2, '#fff0a0');
    box(x, y - h - 18, 1, 7, '#6b4d26');
    box(x - 2, y - h - 16, 5, 1, '#6b4d26');
  }
  function castle(x: number, y: number, h: number) {
    box(x - 4, y - h, 9, h, '#8c5145');
    box(x - 4, y - h, 5, h, '#c5714b');
    for (let j = 0; j < 7; j++) box(x - 6 + j, y - h - j * 2, 13 - 2 * j, 2, '#324f48');
    box(x - 2, y - h + 3, 2, 4, '#3c3632');
    box(x, y - h - 17, 1, 6, '#452f28');
    box(x + 1, y - h - 17, 5, 3, '#ba3f26');
  }
  for (const [i, stage] of roadBook.entries()) {
    const x = stage.xy[0],
      y = stage.xy[1] - 7;
    dot(x, y - 3, 37, 9, '#66503b4f');
    house(x - 28, y, 14, 9, '#a24f35');
    house(x + 12, y - 6, 15, 9, '#53544d');
    if (i === 5 || i === 0 || i === 10) {
      for (let j = -1; j <= 1; j++)
        dome(
          x + j * 12,
          y - 8,
          j === 0 ? (i === 5 ? 39 : 28) : 18,
          j === 0 ? '#ba7818' : j === 1 ? '#287465' : '#ad4d39',
        );
      castle(x - 24, y, 19);
      castle(x + 23, y - 1, 17);
    } else if (i === 3 || i === 6 || i === 2) {
      box(x - 20, y - 17, 40, 17, '#a35a43');
      box(x - 18, y - 16, 34, 9, '#ce7b4b');
      for (let n = 0; n < 9; n++) box(x - 20 + 5 * n, y - 19, 3, 4, '#773a30');
      castle(x - 18, y, 23);
      castle(x + 18, y, 21);
      castle(x, y - 6, 31);
    } else if (i === 11) {
      for (let j = -4; j <= 4; j++) {
        box(x + j * 7, y - 7, 6, 10, '#875439');
        box(x + j * 7, y - 8, 6, 2, '#ebc685');
      }
      castle(x - 23, y - 4, 15);
      castle(x + 23, y - 4, 15);
    } else {
      dome(x - 3, y - 6, 18, '#526866');
      house(x - 20, y - 1, 13, 10, '#8d312c');
      house(x + 8, y - 3, 15, 9, '#653c2d');
    }
  }
  // Compass inset in the untracked southwest.
  a.save();
  a.translate(84, 460);
  for (const radius of [32, 35, 39]) {
    a.beginPath();
    a.arc(0, 0, radius, 0, Math.PI * 2);
    a.strokeStyle = '#705439a8';
    a.lineWidth = 1;
    a.stroke();
  }
  for (let j = 0; j < 16; j++) {
    a.rotate(Math.PI / 8);
    const h = j % 2 ? 19 : j % 4 ? 30 : 45;
    poly('M0 0L-5 -6L0 -' + h + 'Z', j === 15 ? '#8e3326' : '#523d2e');
    poly('M0 0L5 -6L0 -' + h + 'Z', '#fff0bd');
  }
  dot(0, 0, 5, 5, '#774329');
  dot(0, 0, 3, 3, '#edc277');
  a.restore();
  a.font = 'bold 13px Marche';
  a.fillStyle = '#644426';
  a.textAlign = 'center';
  a.fillText('N', 84, 405);
  const worn = a.createRadialGradient(500, 278, 255, 480, 285, 583);
  worn.addColorStop(0, '#ffeec000');
  worn.addColorStop(0.78, '#923d1419');
  worn.addColorStop(1, '#5026029c');
  a.fillStyle = worn;
  a.fillRect(0, 0, sheetWidth, sheetHeight);
  return el;
}

export function chart(canvas: HTMLCanvasElement, day: number, current: number) {
  paper ??= paint();
  canvas.width = sheetWidth;
  canvas.height = sheetHeight;
  const a = canvas.getContext('2d')!;
  a.drawImage(paper, 0, 0);
  for (let i = 0; i < paths.length; i++) {
    const active = i < current - 1;
    const path = new Path2D(paths[i]);
    a.lineCap = 'round';
    a.strokeStyle = active ? '#66391e' : '#755332a1';
    a.lineWidth = active ? 7 : 5;
    a.stroke(path);
    a.strokeStyle = active ? '#ffe4a3' : '#f3ddb3';
    a.lineWidth = active ? 5 : 3.5;
    a.stroke(path);
    a.setLineDash([4, 6]);
    a.lineWidth = 2.5;
    a.strokeStyle = active ? '#9f2d21' : '#655337';
    a.stroke(path);
    a.setLineDash([]);
  }
  for (const [i, stage] of roadBook.entries()) {
    const [x, y] = stage.xy;
    if (i === day - 1 || i === current - 1) {
      const g = a.createRadialGradient(x, y, 15, x, y, 69);
      g.addColorStop(0, i === current - 1 ? '#ffc347cc' : '#ffd24b6e');
      g.addColorStop(1, '#ffe07d00');
      a.fillStyle = g;
      a.fillRect(x - 69, y - 69, 138, 138);
    }
  }
}
