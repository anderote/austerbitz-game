import { campRanks, towerCount } from './baggage';
import { type Campaign } from './regiment';
import { type Project, improvements, standing } from './baggage';
import { country } from './geography';
import { randomStream } from './world';

type Point = [number, number];
// Draw on the native pixel grid. The same tents, wagons and stores appear
// on the inventory stamps and in the landscape behind the camp buttons.
export function paintCamp(canvas: HTMLCanvasElement, c: Campaign, map: number, k?: Project) {
  const wide = !k,
    w = (canvas.width = wide ? 272 : 48),
    h = (canvas.height = wide ? 148 : 38);
  const a = canvas.getContext('2d')!;
  const next = randomStream(37 + map * 575),
    roll = (n: number) => Math.floor(next() * n);
  const winter = country(map)?.season === 'winter',
    sand = country(map)?.season === 'desert';
  const ink = '#222736',
    navy = '#254771',
    red = '#bf3a2d',
    cream = '#ffe8b1',
    white = '#fff7ce',
    sash = '#fffde7';
  const oak = '#844935',
    bark = '#4a3333',
    wood = '#b97a3f',
    wheat = '#ffc969',
    rust = '#a7382f';
  const grass = winter
    ? ['#6f88a1', '#a1b5c4', '#d4dbd6', '#fff5dc']
    : sand
      ? ['#854a36', '#bc7641', '#e1a95c', '#f9d280']
      : ['#445139', '#72793d', '#a29b48', '#c5b35a'];
  const shadow = winter ? '#65778d' : sand ? '#a5663c' : '#4c5332';
  function box(x: number, y: number, l: number, d: number, color: string) {
    a.fillStyle = color;
    a.fillRect(Math.floor(x), Math.floor(y), Math.round(l), Math.round(d));
  }
  function dot(x: number, y: number, color: string) {
    box(x, y, 1, 1, color);
  }
  function line(x: number, y: number, u: number, v: number, color: string) {
    const n = Math.max(Math.abs(u - x), Math.abs(v - y), 1);
    for (let i = 0; i <= n; i++)
      dot(x + Math.round(((u - x) * i) / n), y + Math.round(((v - y) * i) / n), color);
  }
  function poly(pts: Point[], color: string) {
    const lo = Math.min(...pts.map((p) => p[1])),
      hi = Math.max(...pts.map((p) => p[1]));
    for (let y = lo; y <= hi; y++) {
      let west = 1e4,
        east = -1;
      for (let i = 0; i < pts.length; i++) {
        const [x, z] = pts[i],
          [u, v] = pts[(i + 1) % pts.length];
        if (y < Math.min(z, v) || y > Math.max(z, v)) continue;
        const t = z === v ? x : x + ((y - z) / (v - z)) * (u - x);
        west = Math.min(west, t);
        east = Math.max(east, t);
      }
      if (west <= east) box(Math.round(west), y, Math.round(east) - Math.round(west) + 1, 1, color);
    }
  }
  function ellipse(x: number, y: number, u: number, v: number, color: string) {
    for (let i = -v; i <= v; i++) {
      const r = Math.round(Math.sqrt(1 - (i * i) / (v * v)) * u);
      box(x - r, y + i, 2 * r + 1, 1, color);
    }
  }
  function flag(x: number, y: number, medical = false) {
    box(x, y - 20, 1, 21, bark);
    dot(x, y - 21, wheat);
    for (let i = 1; i <= 13; i++) {
      const z = y - 19 + Math.round(Math.sin(i * 0.5));
      box(x + i, z, 1, 8, medical || (i > 4 && i < 10) ? white : i < 6 ? navy : red);
      dot(x + i, z + 7, medical || (i > 4 && i < 10) ? '#c3a682' : i < 6 ? ink : rust);
    }
    if (medical) {
      box(x + 6, y - 18, 2, 6, red);
      box(x + 4, y - 16, 6, 2, red);
    }
  }
  function fir(x: number, y: number, s: number) {
    ellipse(x + 1, y, Math.ceil(0.38 * s), 2, shadow);
    box(x - 1, y - s, 2, s, bark);
    for (const p of [0.6, 0.79, 1]) {
      const r = Math.round(((s * 0.3) / p) * 0.55),
        z = y - Math.round(s * p);
      poly(
        [
          [x, z],
          [x - r, z + Math.floor(s * 0.56)],
          [x + r, z + Math.floor(s * 0.55)],
        ],
        ink,
      );
      poly(
        [
          [x, z],
          [x - r, z + Math.floor(s * 0.49)],
          [x, z + Math.floor(s * 0.41)],
        ],
        winter ? '#bed0d5' : '#345641',
      );
      line(x, z, x + Math.round(0.8 * r), z + Math.floor(s * 0.41), winter ? '#7695ab' : '#3f5831');
    }
  }
  function tent(x: number, y: number, r: number, medical = false) {
    const left = x - r,
      d = r + 2,
      right = x + r,
      back = x + d,
      e = Math.floor(r * 0.53);
    poly(
      [
        [left - 3, y + 1],
        [right, y + 3],
        [back + r + 6, y - e + 1],
        [x + r, y - e - 4],
      ],
      shadow,
    );
    poly(
      [
        [left, y],
        [x, y - r - 2],
        [back, y - r - 2 - e],
        [back + r, y - e],
        [right, y],
      ],
      ink,
    );
    poly(
      [
        [x, y - r - 1],
        [back, y - r - 1 - e],
        [back + r - 1, y - e - 1],
        [right - 1, y - 1],
      ],
      '#987057',
    );
    poly(
      [
        [x, y - r - 1],
        [back, y - r - 1 - e],
        [back + r - 3, y - e - 3],
        [right - 2, y - 3],
      ],
      '#bf9973',
    );
    line(x, y - r - 1, back, y - r - 1 - e, white);
    for (const v of [2, d - 1])
      line(x + v, y - r - Math.floor(v * 0.45), x + v + r - 2, y - 2 - Math.floor(v * 0.45), '#e5c393');
    poly(
      [
        [left + 1, y - 1],
        [x, y - r - 1],
        [right - 1, y - 1],
      ],
      cream,
    );
    poly(
      [
        [x - 1, y - r + 3],
        [x - 4, y - 1],
        [x + 3, y - 1],
      ],
      bark,
    );
    poly(
      [
        [x, y - r + 3],
        [x + 2, y - 1],
        [x + 4, y - 1],
      ],
      '#f5d299',
    );
    line(left - 3, y, x, y - r - 1, white);
    dot(left - 3, y + 1, bark);
    line(x + r - 1, y - 3, x + r + 3, y + 1, cream);
    dot(right + 3, y + 2, ink);
    if (medical) {
      const u = x + Math.floor(d * 0.6) + Math.floor(r * 0.52),
        v = y - r;
      box(u - 4, v - 3, 8, 7, white);
      box(u - 3, v, 6, 2, red);
      box(u - 1, v - 2, 2, 6, red);
    }
  }
  function crate(x: number, y: number) {
    box(x, y - 6, 9, 7, bark);
    box(x + 1, y - 5, 7, 5, wood);
    box(x + 6, y - 5, 2, 5, oak);
    box(x + 1, y - 6, 7, 1, wheat);
    line(x + 1, y - 1, x + 5, y - 5, cream);
    line(x + 1, y - 5, x + 5, y - 1, wheat);
  }
  function wheel(x: number, y: number) {
    ellipse(x, y, 5, 5, ink);
    ellipse(x, y, 4, 4, wood);
    ellipse(x, y, 3, 3, bark);
    for (let i = 0; i < 4; i++)
      line(x, y, x + (i < 2 ? i * 8 - 4 : 0), y + (i >= 2 ? (i - 2) * 8 - 4 : 0), wheat);
    box(x - 1, y - 1, 3, 3, oak);
    dot(x, y, wheat);
  }
  function wagon(x: number, y: number) {
    ellipse(x + 1, y, 18, 3, shadow);
    box(x - 13, y - 12, 26, 9, bark);
    for (let i = 0; i < 3; i++) box(x - 12, y - 10 + i * 2, 24, 1, i ? wood : wheat);
    box(x - 18, y - 6, 7, 2, bark);
    box(x - 18, y - 7, 6, 1, wood);
    for (let i = 0; i < 5; i++) {
      const u = x - 7 + i * 4,
        z = y - 12 - Math.floor(i * 0.45);
      ellipse(u, z, 7, 7, ink);
      ellipse(u, z, 6, 7, cream);
      box(u - 6, z, 13, 3, '#cda77a');
      line(u - 4, z - 5, u + 1, z - 6, white);
      box(u + 2, z + 1, 4, 2, '#a87b58');
    }
    ellipse(x + 9, y - 13, 5, 6, bark);
    ellipse(x + 9, y - 12, 4, 5, ink);
    box(x + 4, y - 9, 11, 3, oak);
    box(x + 4, y - 9, 10, 1, wood);
    for (const d of [-8, 7]) wheel(x + d, y - 4);
  }
  function man(x: number, y: number, coat = navy, hat = true) {
    box(x - 2, y - 1, 6, 2, shadow);
    box(x - 2, y - 5, 4, 5, ink);
    box(x - 2, y - 5, 1, 3, cream);
    box(x, y - 5, 1, 3, cream);
    box(x - 3, y - 9, 6, 5, ink);
    box(x - 2, y - 9, 4, 4, coat);
    line(x - 2, y - 9, x + 1, y - 6, sash);
    box(x - 2, y - 12, 4, 3, oak);
    box(x - 1, y - 12, 3, 3, '#edac69');
    box(x - 3, y - 14, 6, 3, ink);
    if (hat) {
      box(x - 2, y - 16, 4, 4, ink);
      dot(x + 1, y - 14, wheat);
      box(x - 2, y - 17, 1, 2, red);
    } else box(x - 2, y - 14, 4, 2, white);
  }
  function campfire(x: number, y: number) {
    ellipse(x, y, 7, 3, bark);
    for (let i = -5; i <= 5; i += 3) box(x + i, y + 1 - (i === 4 ? 1 : 0), 2, 1, '#ad967b');
    for (let i = -3; i <= 3; i++) {
      const f = 4 + roll(5) - Math.abs(i);
      box(x + i, y - f, 1, f, red);
      box(x + i, y - f + 2, 1, f - 1, '#ff9c24');
      if (Math.abs(i) < 2) box(x + i, y - 3, 1, 4, '#fff39a');
    }
    for (let i = 0; i < 8; i++)
      box(x - 4 + Math.floor(i * 0.6) + roll(3), y - 10 - i * 2, 3 + roll(3), 2, '#f7f5cd88');
  }
  function guard(x: number, y: number) {
    ellipse(x, y, 13, 3, shadow);
    for (const d of [-8, 6]) {
      box(x + d, y - 17, 3, 17, bark);
      box(x + d, y - 16, 1, 16, wood);
    }
    line(x - 7, y - 1, x + 7, y - 13, ink);
    line(x + 7, y - 1, x - 7, y - 13, oak);
    box(x - 10, y - 23, 20, 10, ink);
    box(x - 9, y - 20, 18, 6, wood);
    box(x + 3, y - 20, 6, 6, oak);
    for (let i = -8; i <= 8; i += 3) box(x + i, y - 21, 1, 7, bark);
    poly(
      [
        [x - 12, y - 22],
        [x - 1, y - 29],
        [x + 12, y - 22],
      ],
      '#4a5264',
    );
    line(x - 12, y - 22, x - 1, y - 29, cream);
    box(x - 12, y - 22, 25, 2, ink);
    box(x - 2, y - 21, 3, 2, ink);
    dot(x - 1, y - 21, wheat);
  }
  function wall(x: number, y: number, n: number) {
    for (let j = 0; j < n; j++) {
      const i = x + j * 3,
        z = y + Math.floor(j / 2);
      box(i, z - 8, 3, 10, bark);
      box(i, z - 8, 2, 9, j % 3 ? wood : oak);
      dot(i + 1, z - 9, cream);
      box(i, z - 3, 3, 2, oak);
      box(i, z - 3, 3, 1, wheat);
    }
  }
  function workshop(x: number, y: number) {
    ellipse(x, y, 16, 3, shadow);
    box(x - 11, y - 12, 21, 12, bark);
    box(x - 10, y - 11, 19, 10, oak);
    box(x - 6, y - 8, 10, 8, ink);
    campfire(x - 1, y - 1);
    box(x + 5, y - 22, 4, 15, bark);
    box(x + 4, y - 22, 6, 2, ink);
    poly(
      [
        [x - 15, y - 11],
        [x - 7, y - 18],
        [x + 4, y - 18],
        [x + 14, y - 11],
      ],
      '#384458',
    );
    line(x - 14, y - 11, x - 7, y - 18, '#77818b');
    box(x - 14, y - 11, 29, 2, ink);
    crate(x + 7, y);
  }
  function cot(x: number, y: number) {
    box(x - 12, y - 7, 24, 7, bark);
    box(x - 11, y - 7, 22, 4, cream);
    box(x - 4, y - 7, 15, 4, navy);
    box(x - 10, y - 8, 6, 4, white);
    box(x - 10, y, 2, 2, ink);
    box(x + 8, y, 2, 2, ink);
  }

  if (k) {
    box(0, 0, w, h, '#a9bcc4');
    box(0, 15, w, 23, grass[1]);
    box(0, 23, w, 15, grass[2]);
    for (let i = 0; i < 55; i++) box(roll(w), 15 + roll(23), 1 + roll(4), 1, grass[roll(3) + 1]);
    switch (improvements[k].icon) {
      case 'water':
        for (const x of [11, 23, 35]) {
          box(x - 5, 19, 11, 12, bark);
          box(x - 4, 19, 9, 11, wood);
          for (const y of [22, 28]) box(x - 5, y, 11, 1, ink);
          ellipse(x, 18, 5, 3, bark);
          ellipse(x, 18, 4, 2, '#5eb1cc');
        }
        man(19, 35);
        break;
      case 'teamsters':
        wagon(19, 26);
        crate(32, 30);
        man(37, 33);
        break;
      case 'musicians':
        flag(29, 19);
        for (const x of [11, 22, 33]) {
          man(x, 30);
          box(x - 5, 23, 8, 6, rust);
          box(x - 5, 24, 8, 4, navy);
          for (const d of [-4, -1]) line(x + d, 24, x + d + 2, 27, cream);
          line(x - 6, 20, x - 3, 23, wheat);
        }
        break;
      case 'wrights':
        workshop(17, 28);
        for (let j = 0; j < 4; j++) box(16 + j, 31 - j * 2, 23 - j * 2, 2, j % 2 ? wood : bark);
        man(35, 26, cream, false);
        break;
      case 'gabions':
        for (const x of [12, 24, 36]) {
          for (let j = 0; j < 7; j++) box(x - 5, 18 + 2 * j, 11, 2, j % 2 ? wood : bark);
          ellipse(x, 17, 5, 3, wheat);
          ellipse(x, 17, 4, 2, oak);
          for (const off of [-4, 3]) box(x + off, 19, 1, 13, wood);
        }
        break;
      case 'bell':
        for (const x of [14, 30]) box(x, 9, 3, 23, bark);
        for (let i = 0; i < 9; i++) box(9 + i, 12 - i, 29 - i * 2, 1, i === 0 ? ink : navy);
        box(22, 11, 3, 6, bark);
        ellipse(23, 20, 5, 5, wheat);
        box(17, 21, 13, 3, wheat);
        box(16, 24, 15, 2, wood);
        box(22, 26, 3, 2, ink);
        break;
      case 'shelter':
        for (const x of [9, 34]) box(x, 11, 3, 22, bark);
        for (let j = 0; j < 10; j++) box(6 + j, 17 - j, 34 - j * 2, 1, j % 3 ? oak : wood);
        crate(17, 30);
        crate(27, 33);
        crate(23, 24);
        break;
      case 'palisade':
        for (let x = 6; x < 41; x += 5) {
          box(x, 13, 5, 19, bark);
          box(x, 12, 4, 17, wood);
          for (let j = 0; j < 3; j++) box(x + j, 12 - j, 5 - j * 2, 1, wheat);
        }
        for (const y of [17, 26]) box(5, y, 36, 3, oak);
        break;
      case 'remounts':
        for (const x of [6, 22, 38]) box(x, 13, 3, 19, oak);
        for (const y of [16, 23]) box(6, y, 34, 2, wood);
        ellipse(19, 19, 8, 4, bark);
        line(11, 18, 7, 25, ink);
        for (const x of [14, 23]) box(x, 21, 2, 8, bark);
        box(24, 12, 4, 8, bark);
        box(26, 11, 7, 4, bark);
        box(27, 9, 1, 3, ink);
        dot(28, 12, white);
        break;
      case 'mess':
        tent(12, 23, 8);
        campfire(30, 24);
        man(14, 31, cream, false);
        box(19, 29, 19, 3, wood);
        box(21, 32, 2, 3, bark);
        box(34, 32, 2, 3, bark);
        break;
      case 'wheels':
        workshop(20, 25);
        wheel(26, 29);
        wheel(36, 29);
        break;
      case 'laundry':
        for (const x of [7, 39]) box(x, 10, 2, 22, wood);
        box(7, 13, 34, 1, ink);
        for (const x of [10, 20, 30]) box(x, 13, 8, 12, x === 20 ? '#c5e3ee' : white);
        man(18, 34, cream, false);
        break;
      case 'dispensary':
        tent(18, 28, 10, true);
        box(20, 25, 21, 7, bark);
        for (const x of [23, 28, 33, 38]) {
          box(x, 19, 1, 7, ink);
          box(x - 1, 21, 3, 4, x === 28 ? white : '#4e8255');
        }
        man(11, 33, white, false);
        break;
      case 'academy':
        tent(18, 26, 11);
        flag(33, 20, false);
        box(10, 26, 19, 7, bark);
        box(11, 25, 17, 3, cream);
        man(34, 33);
        break;
      case 'market':
        box(11, 14, 2, 16, bark);
        box(33, 14, 2, 16, bark);
        box(9, 22, 28, 10, bark);
        for (let j = 0; j < 7; j++) {
          box(8 + j * 4, 10, 4, 8, j % 2 ? cream : '#ad352b');
          box(10 + j * 4, 22, 3, 3, j % 2 ? wheat : '#7fa440');
        }
        crate(37, 34);
        break;
      case 'recovery':
        flag(12, 21, true);
        man(25, 27, cream, false);
        for (const x of [6, 30]) {
          box(x, 28, 12, 6, bark);
          box(x, 26, 12, 5, '#527340');
          for (let j = 0; j < 3; j++) box(x + 2 + j * 3, 26 + (j % 2), 2, 2, j % 2 ? wheat : cream);
        }
        break;
      case 'guides':
        tent(15, 27, 9);
        flag(27, 22, false);
        man(36, 30);
        break;
      case 'ambulances':
        wagon(20, 28);
        flag(9, 21, true);
        man(37, 32, white, false);
        break;
      case 'pioneers':
        workshop(15, 24);
        wagon(29, 33);
        break;
      case 'wagon':
        wagon(24, 31);
        break;
      case 'kitchen':
        campfire(23, 32);
        box(14, 14, 2, 19, bark);
        box(32, 14, 2, 19, bark);
        box(14, 14, 20, 2, bark);
        box(23, 15, 1, 6, ink);
        ellipse(23, 22, 6, 4, ink);
        box(18, 20, 11, 1, '#878d86');
        break;
      case 'ward':
        tent(19, 32, 12, true);
        flag(13, 24, true);
        break;
      case 'barracks':
        if (k === 'school') {
          tent(12, 20, 7);
          flag(29, 22, false);
          for (let j = 0; j < 4; j++) man(8 + j * 10, 31);
          break;
        }
        tent(15, 20, 7);
        tent(27, 24, 8);
        tent(12, 32, 9);
        man(39, 32);
        break;
      case 'forge':
        workshop(23, 31);
        break;
      case 'bed':
        cot(28, 21);
        cot(19, 32);
        break;
      case 'stretcher':
        man(10, 29, white, false);
        man(37, 29, white, false);
        cot(23, 25);
        box(10, 24, 28, 1, wheat);
        break;
      case 'surgeon':
        flag(12, 27, true);
        man(27, 29, cream, false);
        man(34, 32, navy, false);
        crate(9, 32);
        break;
      case 'guard':
        if (k === 'guard') guard(25, 34);
        else {
          tent(14, 26, 9);
          for (let i = 24; i < 42; i += 6) man(i, 28 + (i - 24) / 3);
        }
        break;
      case 'walls':
        wall(4, 23, 7);
        wall(22, 27, 7);
        break;
    }
    return;
  }
  const bg = ['#638da9', '#81aec7', '#98c0cf', '#bdcece', '#ead2a5'];
  bg.forEach((color, i) => box(0, 9 * i, w, 10, color));
  const sun = 66 + roll(93);
  ellipse(sun, 19, 12, 12, '#ffd688');
  ellipse(sun, 19, 10, 10, '#fff2b2');
  for (let i = 0; i < 17; i++) {
    const x = roll(w) - 20,
      y = 6 + roll(24);
    box(x, y, roll(22) + 13, 2, '#c0c4bd');
    box(x + 10, y - 4, roll(16) + 6, 3, white);
    box(x + 2, y - 2, 12 + roll(32), 2, '#ffe7bb');
  }
  for (let i = 0; i < w; i++) {
    const d = Math.floor(Math.sin(i / 19 + map) * 3 + Math.cos(i / 12) * 2);
    box(i, 33 + d, 1, 20, winter ? '#8298aa' : sand ? '#bd8964' : '#638583');
    box(i, 41 + Math.floor(Math.sin(i * 0.04) * 4) - roll(4), 1, 15, shadow);
  }
  box(0, 48, w, h - 48, grass[1]);
  poly(
    [
      [0, 47],
      [w, 56],
      [w, h],
      [0, h],
    ],
    grass[2],
  );
  for (let i = 0; i < 1600; i++) {
    const x = roll(w),
      y = 47 + roll(100);
    box(x, y, roll(5) + 1, 1, grass[roll(4) === 0 ? 1 : roll(2) + 2]);
  }
  // Fork in the convoy road, with wheel ruts and a low sun behind the tents.
  for (let y = 41; y < h; y++) {
    const u = y - 41,
      x = 132 + Math.floor(12 * Math.cos(u * 0.078)),
      d = Math.floor(3 + u * 0.19);
    box(x - d - roll(4), y, d * 2 + roll(5), 1, winter ? '#98a29f' : '#c58e55');
    box(x - d + 2, y, d * 2 - 4, 1, winter ? '#b8b9a9' : '#dcaa68');
    for (const sign of [-1, 1]) box(x + d * 0.55 * sign, y, 1 + roll(2), 1, winter ? '#8b979a' : '#b78050');
  }
  for (let j = 0; j < 32; j++) {
    const x = roll(w);
    if (Math.abs(x - 133) > 25) fir(x, 49 + roll(8), 10 + roll(16));
  }
  for (let i = 0; i < 4; i++) {
    tent(25 + 25 * i, 55 + i * 2, 6);
    tent(158 + i * 23, 58 - i, 6);
  }
  for (let i = 0; i < 3; i++) {
    tent(12 + 32 * i, 72 + i * 3, 9);
    tent(164 + i * 33, 73 - i * 2, 10);
  }
  tent(103, 75, 11);
  flag(103, 55);
  for (let i = 0; i < 7; i++) man(137 + i * 6, 64 + 2 * i, navy);
  const rank = campRanks(c, true);
  function ruins(x: number, y: number) {
    ellipse(x, y, 18, 4, '#4b4040');
    for (let j = 0; j < 12; j++)
      box(x - 17 + roll(32), y - 3 - roll(3), 2 + roll(4), 2 + roll(6), roll(2) ? bark : ink);
    campfire(x, y);
  }
  if (standing(c, 'wagons')) {
    for (let j = 0; j < Math.min(3, rank.wagons); j++) wagon(12 + j * 34, 87);
    wagon(57, 99);
    crate(66, 104);
    crate(57, 104);
    crate(62, 98);
    man(40, 103);
  } else ruins(57, 99);
  if (standing(c, 'ward')) {
    for (let i = 0; i < rank.ward; i++) tent(173 + i * 31, 89, 10, true);
    tent(203, 100, 15, true);
    flag(199, 76, true);
    man(193, 100, white, false);
    cot(224, 103);
    man(237, 104, cream, false);
    if (rank.beds) cot(243, 111);
  } else ruins(205, 98);
  for (let i = 0; i < 4; i++) {
    fir(i * 5, 98 + i * 4, 33 + roll(6));
    fir(w - i * 4, 86 + i * 5, 26 + roll(12));
  }
  if (standing(c, 'billets'))
    for (let j = 0; j < Math.min(6, rank.billets + 2); j++) man(83 + 6 * j, 96 + 2 * j);
  else ruins(95, 96);
  campfire(132, 93);
  man(122, 94);
  man(143, 96);
  if (rank.forge) standing(c, 'forge') ? workshop(48, 132) : ruins(48, 132);
  else {
    tent(36, 137, 14);
    crate(61, 134);
    crate(66, 140);
  }
  const watch = [155, 120, 191, 78, 224];
  for (let i = 0; i < towerCount(c.baggage?.rank.guard ?? 0); i++) {
    const x = watch[i],
      y = i > 2 ? 137 : 128;
    if (standing(c, 'guard') && c.baggage!.towers?.[i] !== 0) guard(x, y);
    else ruins(x, y);
  }
  if (!c.baggage?.rank.guard) {
    box(155, 100, 2, 24, bark);
    flag(155, 101);
    man(159, 123);
  }
  man(105, 129);
  man(113, 132, red);
  man(169, 129);
  man(177, 132);
  if (rank.walls) {
    if (standing(c, 'west')) wall(43, 133, 25);
    else ruins(75, 141);
    if (standing(c, 'east')) wall(160, 127, 31);
    else ruins(197, 138);
  } else {
    for (let j = 0; j < 8; j++) crate(174 + j * 7, 137 + (j % 2) * 4);
    for (let j = 0; j < 6; j++) man(63 + j * 6, 135 + 2 * j);
  }
  for (let i = 0; i < 8; i++) {
    fir(i * 4, 137 + roll(20), 25 + roll(26));
    fir(w - i * 4, 139 + roll(19), 26 + roll(19));
  }
}
