import { isWinter, type Dispatch, outbreak, grandLength } from './career';
import { randomStream } from './world';

// A tiny lithograph made at native pixel size for the dispatch window.
export function postcard(canvas: HTMLCanvasElement, f: Dispatch) {
  const w = (canvas.width = 208),
    h = (canvas.height = 74),
    p = canvas.getContext('2d')!;
  const rand = randomStream(f.id * 7921 + 1773),
    roll = (n: number) => Math.floor(rand() * n);
  const art = f.layout.join(''),
    snow = isWinter(f),
    sand = f.chapter === 'egypt',
    night = f.id >= outbreak - 1 && f.id < grandLength;
  const ink = '#282d39',
    stone = sand ? '#b5733f' : '#825043',
    lit = sand ? '#ffe89b' : '#ffe7b4';
  const colors = snow
    ? ['#dae4e9', '#a2bace', '#7487a2', '#435371']
    : sand
      ? ['#ffdc8c', '#efb360', '#bb6d40', '#824339']
      : night
        ? ['#e89754', '#b55e43', '#714447', '#403142']
        : ['#eed370', '#b4ac54', '#728445', '#3e6039'];
  const block = (x: number, y: number, a: number, b: number, c: string) => {
    p.fillStyle = c;
    p.fillRect(Math.floor(x), Math.floor(y), a, b);
  };
  const dot = (x: number, y: number, c: string) => block(x, y, 1, 1, c);
  const ball = (x: number, y: number, r: number, c: string) => {
    for (let i = -r; i <= r; i++) {
      const a = Math.round(Math.sqrt(r * r - i * i));
      block(x - a, y + i, 2 * a + 1, 1, c);
    }
  };
  const sky = night
    ? ['#393952', '#5a4960', '#a55d5c', '#d17a5a', '#e69e64']
    : ['#638caf', '#80b0cb', '#9cc9d9', '#bcdcd8', '#ffdf9d'];
  sky.forEach((c, i) => block(0, i * 9, w, 9, c));
  const sun = 72 + roll(85);
  ball(sun, 21, 9, '#ffce72');
  ball(sun, 21, 7, '#fff1b4');
  for (let i = 0; i < 15; i++) {
    let x = roll(w + 25) - 15,
      y = roll(30) + 3;
    for (let j = 0; j < 6; j++)
      block(x + roll(20), y - roll(4), 4 + roll(20), 1 + roll(3), night ? '#a9625a' : '#ffe6bf');
    block(x + 4, y + 1, 29, 2, night ? '#744758' : '#dad4be');
  }
  const mountains = ['Pass', 'Ridge', 'Plateau'].includes(f.type);
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < w; i++) {
      const n = Math.cos((i + f.id * 13) * 0.048 + r) * 4 + Math.sin(i * 0.089 + r * 0.56) * 3;
      const top = 30 + r * 9 + Math.floor(n * (r === 0 && mountains ? 2.5 : 0.7));
      block(i, top, 1, h - top, r === 0 ? (night ? '#7c4351' : '#8190a0') : colors[4 - r]);
      if (mountains && r === 0 && top < 24) block(i, top, 1, 24 - top + roll(4), '#f9ecd7');
      if (r >= 2 && !(i % 3)) block(i, top + roll(7) + 4, roll(8), 1, colors[5 - r]);
    }
  }
  if (art.includes('~') || art.includes('i')) {
    for (let y = 46; y < 75; y++) block(0, y, w, 1, roll(4) === 0 ? '#a1bfd1' : snow ? '#e3f2ee' : '#5b909c');
    for (let i = 0; i < 62; i++) block(roll(w), 46 + roll(26), roll(14), 1, '#e9e5cf');
    if (art.includes('+')) {
      for (let x = 52; x < 168; x += 16) block(x, 44, 4, 13, stone);
      block(50, 43, 120, 4, ink);
      block(50, 43, 119, 1, lit);
    }
  }
  function pine(x: number, y: number, s: number) {
    block(x - 1, y - s, 2, s, ink);
    for (let j = 0; j < 3; j++) {
      const a = Math.ceil(s * (0.18 + j * 0.07)),
        dy = y - s + j * a - 2;
      for (let i = 0; i < a; i++) {
        block(x - i, dy + i, 2 * i + 2, 1, ink);
        block(x - i, dy + i, i + 1, 1, snow ? '#d9e6ec' : '#50714a');
      }
    }
  }
  for (let j = 0; j < (f.type === 'Forest' ? 110 : 35) && !sand; j++)
    pine(roll(w), 43 + roll(7), 5 + roll(f.type === 'Forest' ? 15 : 8));
  function house(x: number, y: number) {
    block(x - 6, y - 5, 12, 6, stone);
    block(x - 6, y - 5, 7, 5, lit);
    block(x - 3, y - 3, 2, 4, ink);
    if (!sand)
      for (let k = 0; k < 4; k++) block(x - k - 4, y + k - 9, 9 + k * 2, 1, snow ? '#eae4ca' : '#a6452b');
    block(x + 3, y - 4, 2, 2, night ? '#ffbc5c' : ink);
  }
  for (let i = 0; i < art.split(/[#H]/).length - 1; i++) house(20 + roll(150), 46 + roll(6));
  const tower = 135 + roll(22);
  if (sand) {
    for (let i = 0; i < 3; i++) {
      const x = 69 + 36 * i,
        r = i === 1 ? 32 : 19;
      for (let y = 0; y < r; y++) {
        block(x - y, 46 - r + y, y + 1, 1, '#f4c471');
        block(x, 46 - r + y, y + 1, 1, '#b77244');
      }
    }
  } else if (f.id === 0 || f.type === 'Farms') {
    const x = tower;
    block(x - 7, 30, 15, 23, stone);
    block(x - 6, 30, 8, 23, lit);
    for (let j = 0; j < 9; j++) block(x - j, 21 + j, j * 2 + 1, 1, ink);
    block(x - 4, 44, 3, 9, ink);
    block(x + 3, 38, 2, 5, ink);
    for (const s of [-1, 1])
      for (let k = -15; k <= 15; k++) {
        const d = Math.sign(k) * 3;
        if (Math.abs(k) > 5) block(x + k, 32 + k * s, 1 + d, 1, lit);
        block(x + k, 32 + k * s, 2, 1, ink);
      }
  } else if (art.includes('A') || art.includes('#')) {
    block(tower - 21, 33, 41, 16, '#9b7661');
    for (const d of [-19, 0, 19]) {
      const t = d ? 25 : 17,
        x = tower + d;
      block(x - 5, t, 12, 48 - t, stone);
      block(x - 6, t, 7, 48 - t, '#d4ac78');
      block(x - 6, t, 13, 3, lit);
      for (let k = -6; k < 7; k += 5) block(x + k, t - 3, 3, 4, lit);
      for (let k = 0; k < 2; k++) block(x - 3, t + 5 + k * 6, 2, 4, ink);
    }
  }
  for (let x = 0; x < w; x++) {
    const y = 62 + Math.round(4 * Math.sin(x / 29) + 2 * Math.cos(x / 10)) - roll(2);
    block(x, y, 1, 18, colors[3]);
    block(x, y, 1, 2, colors[0]);
    if (roll(5) === 0) block(x, y + roll(7), 3, 1, colors[2]);
  }
  if (!sand) for (let j = 0; j < 7; j++) pine(184 + roll(27), 64 + roll(8), 16 + roll(20));
  for (let i = 0; i < 9; i++) {
    const x = 9 + i * 10,
      y = 64 + Math.round(4 * Math.sin(x / 29) + 2 * Math.cos(x / 10));
    block(x - 2, y - 9, 5, 9, ink);
    block(x - 2, y - 8, 4, 5, '#334b78');
    block(x - 2, y - 4, 4, 3, '#e1d7bc');
    block(x - 1, y - 12, 3, 3, '#e29963');
    block(x - 2, y - 16, 5, 5, ink);
    block(x - 1, y - 14, 4, 1, '#db9a4e');
    for (let n = 0; n < 6; n++) dot(x - 2 + n * 0.66, y - 9 + n, '#fff3d5');
    block(x + 4, y - 18, 1, 15, stone);
    block(x + 4, y - 21, 1, 4, lit);
  }
  block(23, 14, 2, 48, ink);
  block(23, 13, 2, 4, '#fdd272');
  for (let x = 0; x < 29; x++)
    block(
      25 + x,
      17 + Math.round(Math.sin(x * 0.25) * 1.6),
      1,
      16,
      ['#284779', '#fff6cf', '#bf3534'][Math.floor(x / 10)],
    );
  for (let i = 0; i < 90; i++) dot(roll(w), 68 + roll(7), ink);
}
