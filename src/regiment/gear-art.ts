import type { KitKey } from './quartermaster';
import type { Company } from './regiment';
import { battery, mounted } from './units';

const sprites = new Map<string, string>();
// Draw each tier as a miniature on an integer grid. The icons are shared
// between the inventory, its progression strip and purchase previews.
export function gearIcon(co: Company, key: KitKey, rank: number) {
  const rider = mounted(co.arm),
    guns = battery(co.arm);
  const type = guns && key === 'muskets' ? 'battery' : rider && key === 'bayonets' ? 'blade' : key;
  const cacheKey = type + rank;
  const ready = sprites.get(cacheKey);
  if (ready) return ready;
  const paper = document.createElement('canvas');
  paper.width = 40;
  paper.height = 32;
  const g = paper.getContext('2d')!;
  const ink = '#191829',
    shade = '#3d2c32',
    oak = '#99542c',
    warm = '#c78443',
    steel = '#8eabc1',
    pale = '#d1e1e6',
    white = '#fff1ce',
    gold = '#ffba37',
    red = '#ce3c2a',
    navy = '#25395b',
    blue = '#385d8d';
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const line = (x: number, y: number, u: number, v: number, n: number, color: string) => {
    const steps = Math.max(Math.abs(x - u), Math.abs(y - v), 1);
    for (let i = 0; i <= steps; i++) box(x + ((u - x) * i) / steps, y + ((v - y) * i) / steps, n, n, color);
  };
  const disk = (x: number, y: number, r: number, color: string) => {
    for (let i = -r; i <= r; i++) {
      const length = Math.round(Math.sqrt(r * r - i * i));
      box(x - length, y + i, length * 2 + 1, 1, color);
    }
  };
  const rim = rank === 0 ? oak : rank === 1 ? pale : gold;
  if (type === 'torches') {
    line(10, 26, 23, 11, 5, ink);
    line(11, 27, 24, 12, 3, warm);
    line(17, 13, 25, 20, 3, ink);
    line(20, 10, 28, 17, 3, shade);
    if (rank) {
      disk(26, 10, 6, red);
      line(25, 8, 30, 1, 3, red);
      disk(26, 11, 4, gold);
      line(25, 10, 25, 5, 2, gold);
      disk(25, 12, 2, white);
    }
  } else if (type === 'armour') {
    const main = [navy, steel, '#41516d'][rank],
      bright = [blue, pale, '#91afd1'][rank];
    box(14, 3, 12, 6, ink);
    box(16, 4, 8, 4, shade);
    for (const b of [0, 1]) {
      const x = b ? 25 : 7;
      box(x, 6, 8, 8, ink);
      box(x + 1, 7, 6, 6, rim);
      box(x + 2, 8, 5, 2, white);
      box(x + (b ? 4 : -2), 11, 5, 11, ink);
      box(x + (b ? 5 : -1), 12, 3, 8, main);
    }
    for (let y = 6; y < 28; y++) {
      const width = y <= 7 ? 7 : y <= 14 ? 10 : y <= 20 ? 9 : y <= 23 ? 8 : 10;
      box(20 - width, y, width * 2, 1, ink);
      box(21 - width, y, width * 2 - 2, 1, main);
      box(22 - width, y, 2, 1, bright);
      if (y < 21) box(21, y, width - 3, 1, rank === 1 ? '#57718e' : navy);
    }
    line(14, 7, 19, 12, 2, ink);
    line(24, 7, 19, 12, 2, ink);
    for (const x of [12, 26]) line(x, 8, 19, 19, 2, rank === 0 ? white : rim);
    box(11, 21, 18, 4, shade);
    box(18, 21, 4, 4, gold);
    box(19, 22, 2, 2, warm);
    box(10, 27, 20, 1, ink);
    if (rank === 2) {
      box(17, 14, 6, 2, gold);
      box(19, 12, 2, 7, gold);
      box(19, 14, 2, 2, white);
    }
  } else if (type === 'boots') {
    for (const [x, y] of [
      [17, 2],
      [6, 5],
    ]) {
      const leather = rank === 0 ? oak : rank === 1 ? '#5c3828' : navy;
      const h = [9, 15, 19][rank];
      const top = y + 22 - h;
      box(x, top, 11, h, ink);
      box(x + 1, top + 1, 9, h - 1, leather);
      box(x + 1, top + 1, 2, h - 2, rank === 2 ? blue : warm);
      box(x + 7, y + 16, 7, 7, ink);
      box(x + 11, y + 18, 5, 5, ink);
      box(x + 7, y + 17, 5, 5, leather);
      box(x + 12, y + 19, 3, 3, leather);
      box(x, y + 22, 16, 3, ink);
      box(x + 1, y + 22, 14, 1, rim);
      box(x - 1, top, 13, 4, ink);
      box(x, top + 1, 11, 2, rank ? white : warm);
      if (rank === 2) {
        box(x + 1, top + 6, 9, 2, gold);
        box(x + 7, top + 5, 3, 4, rim);
      }
    }
  } else if (type === 'coats') {
    const base = [warm, blue, red][rank],
      dark = [oak, navy, '#751c28'][rank];
    if (rank === 0) {
      box(7, 9, 25, 16, ink);
      box(8, 10, 23, 14, base);
      box(8, 10, 22, 4, white);
      box(10, 16, 20, 2, oak);
      box(10, 20, 20, 2, white);
      disk(30, 17, 7, ink);
      disk(30, 17, 6, white);
      disk(30, 17, 4, dark);
      disk(30, 17, 2, white);
      for (const x of [12, 22]) {
        box(x, 9, 3, 16, shade);
        box(x, 15, 3, 3, gold);
      }
    } else {
      disk(20, 9, 7, ink);
      disk(20, 9, 6, base);
      disk(20, 10, 4, shade);
      for (let y = 10; y < 28; y++) {
        const w = 7 + Math.floor((y - 10) * 0.44);
        box(20 - w, y, w * 2, 1, ink);
        box(21 - w, y, w * 2 - 2, 1, dark);
        box(22 - w, y, w - 4, 1, base);
        if (y < 26) box(21, y, Math.floor(w * 0.44), 1, base);
        if (y > 24) box(21 - w, y, w * 2 - 2, 1, rank === 2 ? white : steel);
      }
      line(12, 9, 20, 14, 3, white);
      line(26, 9, 20, 14, 3, white);
      disk(20, 14, 2, gold);
    }
  } else if (type === 'battery') {
    const metal = rank < 2 ? steel : rank < 4 ? warm : gold;
    line(8, 20, 33, 8, 6, ink);
    line(9, 20, 33, 9, 4, metal);
    line(15, 17, 34, 8, 1, white);
    box(32, 7, 5, 7, ink);
    box(32, 8, 2, 6, metal);
    line(4, 25, 22, 18, 4, oak);
    disk(18, 22, 8, ink);
    disk(18, 22, 6, warm);
    disk(18, 22, 5, shade);
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 4;
      line(
        18 + Math.round(5 * Math.sin(a)),
        22 + Math.round(5 * Math.cos(a)),
        18 - Math.round(5 * Math.sin(a)),
        22 - Math.round(5 * Math.cos(a)),
        1,
        warm,
      );
    }
    disk(18, 22, 2, metal);
    for (let i = 0; i < rank; i++) box(3 + i * 4, 4, 3, 3, gold);
  } else if (type === 'muskets') {
    const metal = [steel, pale, gold, pale, steel, gold][rank];
    const stock = [shade, oak, oak, warm, shade, oak][rank];
    line(3, 24, 14, 17, 6, ink);
    line(4, 24, 15, 17, 4, stock);
    line(5, 24, 14, 18, 1, warm);
    line(11, 19, 33, 3, 4, ink);
    line(12, 19, 34, 3, 2, metal);
    line(11, 22, 26, 11, 2, stock);
    box(3, 25, 3, 5, metal);
    box(14, 16, 4, 4, gold);
    box(14, 13, 2, 4, shade);
    for (let i = 0; i < rank; i++) box(2 + i * 4, 3, 3, 3, gold);
    if (rank >= 3) line(24, 7, 29, 4, 2, navy);
    if (rank >= 4)
      for (let i = 0; i < rank - 2; i++) {
        box(26 + i * 4, 20, 4, 9, ink);
        box(27 + i * 4, 21, 2, 7, gold);
        box(27 + i * 4, 20, 2, 2, red);
      }
  } else {
    if (!rank && type === 'bayonets') {
      box(5, 14, 29, 6, ink);
      box(6, 15, 27, 4, oak);
      for (const x of [8, 27]) {
        box(x, 13, 4, 8, shade);
        box(x, 15, 4, 4, gold);
      }
      box(18, 15, 5, 4, pale);
    } else {
      const curve = type === 'blade' ? 6 : 0;
      line(6, 24, 31, 4, 5, ink);
      line(7, 24, 32, 4, 3, steel);
      line(9, 22, 34, 2, 1, white);
      if (curve) {
        line(27, 9, 34, 1, 3, pale);
        line(8, 22, 15, 27, 2, rim);
        line(15, 27, 18, 19, 2, rim);
      }
      line(4, 25, 12, 19, 4, shade);
      line(5, 25, 12, 20, 2, rank === 2 ? red : oak);
      line(9, 17, 17, 25, 3, ink);
      line(10, 17, 17, 24, 2, rim);
      disk(5, 27, 2, rim);
      if (rank === 2) {
        disk(14, 21, 2, gold);
        box(14, 21, 1, 1, red);
      }
    }
  }
  const img =
    '<img class="gear-art" data-item="' +
    cacheKey +
    '" draggable="false" alt="" src="' +
    paper.toDataURL() +
    '">';
  sprites.set(cacheKey, img);
  return img;
}
