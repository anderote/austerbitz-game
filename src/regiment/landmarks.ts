import { isWinter, type Dispatch } from './career';

// Each chapter counter gets a tiny drawing of the destination. Its shape
// is the field's terrain, with local landmarks for a few named battles.
// Draw on a native pixel grid, then blit once with nearest-neighbour scaling.
const images = new Map<string, HTMLCanvasElement>();
export function landmark(f: Dispatch) {
  const key = f.chapter + '-' + f.index + '-' + f.name;
  const saved = images.get(key);
  if (saved) return saved;
  const tile = document.createElement('canvas');
  tile.width = 32;
  tile.height = 26;
  const p = tile.getContext('2d')!;
  const snow = isWinter(f),
    desert = f.chapter === 'egypt',
    clay = desert || ['portugal', 'castile', 'spain', 'lines'].includes(f.chapter);
  const ink = '#412729',
    dark = '#67432f',
    oak = '#945738',
    sun = '#f4b94e',
    gold = '#ffdf7c',
    white = '#fff7d5';
  const roof = snow ? '#a7c7d2' : clay ? '#db6430' : '#b23c22',
    roofSide = snow ? '#557893' : '#7d3126';
  const light = desert ? '#ffe29c' : '#ffecb6',
    stone = desert ? '#d6924c' : '#be8e59';
  const leaf = snow ? '#e4f5ee' : clay ? '#bbc059' : '#a9be4c',
    green = snow ? '#7596a7' : clay ? '#747c3e' : '#61803b',
    fir = '#324e3b';
  const loam = snow ? '#819693' : desert ? '#ca8f46' : '#807747',
    grass = snow ? '#d0e0df' : desert ? '#f4c076' : '#b3ab56';
  const block = (x: number, y: number, w: number, h: number, c: string) => {
    p.fillStyle = c;
    p.fillRect(x, y, w, h);
  };
  const row = (x: number, y: number, w: number, c: string) => block(x, y, w, 1, c);
  const dot = (x: number, y: number, c: string) => row(x, y, 1, c);
  function island() {
    for (let j = -4; j <= 4; j++) {
      const w = 15 - Math.abs(j) * 3;
      row(16 - w, 21 + j, 2 * w, j > 0 ? loam : grass);
      row(16 - w, 20 + j, 2 * w, grass);
      row(16 - w, 20 + j, Math.min(3, w), j > 0 ? loam : leaf);
    }
    row(11, 23, 8, loam);
    row(14, 22, 5, sun);
    row(20, 21, 4, loam);
  }
  function pine(x: number, y: number, r = 4) {
    block(x - 1, y - 7, 2, 8, dark);
    row(x - 2, y + 1, 6, loam);
    for (let k = 0; k < 3; k++) {
      const a = r - 2 + k;
      for (let i = 0; i <= a; i++) {
        const v = y - 3 * r + 3 * k + i;
        row(x - i, v, 2 * i + 1, fir);
        row(x - i, v, i + 1, i === a ? green : leaf);
        if (i === a) row(x - i, v + 1, 2 * i + 1, fir);
      }
    }
  }
  function palm(x: number, y: number) {
    for (let j = 0; j < 11; j++) {
      const u = x + Math.round(1.4 * Math.sin(j * 0.44));
      row(u, y - j, 2, dark);
      dot(u, y - j, j % 2 ? oak : stone);
    }
    for (const k of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        block(x - 1 + j * k, y - 11 + Math.floor((j - 3) ** 2 * 0.25), 2, 2, fir);
        dot(x - 1 + j * k, y - 12 + Math.floor((j - 3) ** 2 * 0.25), green);
        if (j < 4) block(x - 1 + j * k, y - 11 - j, 2, 2, green);
      }
    }
  }
  function house(x: number, y: number, h = 5) {
    block(x - 4, y - h - 1, 10, h + 2, ink);
    block(x - 3, y - h, 5, h, light);
    block(x + 2, y - h, 3, h, stone);
    block(x - 2, y - 2, 2, 3, dark);
    block(x + 3, y - 3, 1, 2, ink);
    for (let j = 1; j <= h - 3; j += 3) {
      row(x - 3, y - h + j, 2, ink);
      dot(x, y - h + j, ink);
      dot(x + 3, y - h + j, ink);
    }
    if (!desert)
      for (let k = 0; k < 4; k++) {
        row(x - 2 - k, y - h - 4 + k, 6 + k * 2, roofSide);
        row(x - 1 - k, y - h - 4 + k, 4 + k, roof);
        dot(x - 2 - k, y - h - 4 + k, k < 3 ? sun : stone);
      }
    else {
      row(x - 4, y - h - 2, 10, light);
      block(x + 2, y - h - 3, 2, 3, stone);
    }
  }
  function tower(x: number, y: number, h: number) {
    block(x - 4, y - h, 9, h + 1, ink);
    block(x - 3, y - h + 1, 5, h - 1, light);
    block(x + 2, y - h + 1, 2, h - 1, stone);
    row(x - 4, y - h + 2, 9, dark);
    for (let i = -4; i < 5; i += 3) {
      block(x + i, y - h - 2, 2, 3, dark);
      row(x + i, y - h - 2, 2, white);
    }
    for (let j = 4; j < h; j += 4) {
      block(x - 2, y - h + j, 1, 2, ink);
      block(x + 2, y - h + j, 1, 2, oak);
    }
  }
  function banner(x: number, y: number) {
    block(x, y, 1, 8, ink);
    dot(x, y - 1, sun);
    block(x + 1, y, 6, 4, ink);
    block(x + 1, y, 2, 3, '#2b5183');
    block(x + 3, y, 2, 3, white);
    block(x + 5, y + 1, 2, 3, '#c5412b');
  }
  function mill() {
    house(15, 22, 9);
    for (let i = 1; i < 9; i++)
      for (const d of [-1, 1]) {
        const v = Math.round(i * 0.65);
        block(15 + d * i, 11 - d * v, 2, 2, ink);
        dot(15 + d * i, 11 - d * v, white);
        block(15 + d * v, 11 + d * i, 2, 2, ink);
        dot(15 + d * v, 11 + d * i, white);
      }
    block(14, 10, 3, 3, dark);
    dot(15, 11, gold);
  }
  function pyramid(x: number, y: number, h: number) {
    for (let j = 0; j <= h; j++) {
      row(x - j, y - h + j, j + 1, gold);
      row(x + 1, y - h + j, j, oak);
      dot(x - j, y - h + j, stone);
      if (j % 3 === 0) row(x + 1, y - h + j, j, stone);
    }
    row(x - h, y + 1, h * 2 + 1, dark);
  }
  function water() {
    for (let j = -4; j <= 4; j++) {
      const w = 14 - Math.abs(j) * 2;
      row(16 - w, 20 + j, w * 2, snow ? '#aaceda' : '#5590a3');
      row(16 - w, 21 + j, w * 2, '#315875');
      row(11 + ((j * 5 + 10) % 7), 20 + j, 3 + ((j + 4) % 5), '#d8ede5');
    }
  }
  function peak(x: number, y: number, h: number) {
    for (let j = 0; j <= h; j++) {
      const u = Math.floor(j * 0.8);
      row(x - u, y - h + j, u + 1, j < 4 ? white : stone);
      row(x + 1, y - h + j, u, j < 4 ? '#afc1c4' : dark);
      if (j > 4 && j % 2) dot(x - u + 2, y - h + j, oak);
    }
    row(x - Math.floor(h * 0.8), y + 1, Math.floor(h * 1.6), loam);
  }
  function fields() {
    for (let n = 0; n <= 9; n++) {
      const x = 3 + n * 2;
      for (let j = 0; j < 4; j++) {
        row(x - j, 17 + j, 2, j % 2 ? sun : gold);
        dot(x - j + 1, 17 + j, oak);
      }
    }
  }
  island();
  if (f.name === 'The Pyramids') {
    pyramid(23, 17, 6);
    pyramid(12, 20, 10);
    palm(26, 22);
  } else if (f.name === 'Valmy') {
    fields();
    pine(5, 18, 3);
    mill();
    pine(25, 21, 3);
  } else
    switch (f.type) {
      case 'Pass':
        peak(18, 18, 16);
        peak(9, 19, 10);
        pine(26, 20, 3);
        pine(15, 22, 3);
        break;
      case 'Plateau':
      case 'Ridge':
        if (desert) {
          peak(17, 19, 11);
          palm(8, 22);
          break;
        }
        for (let j = 0; j < 10; j++) {
          const a = 3 + j;
          row(17 - a, 11 + j, a * 2, green);
          row(17 - a, 11 + j, a, leaf);
          if (j % 3 === 2) row(18, 11 + j, a - 3, loam);
        }
        pine(6, 20, 3);
        pine(26, 21, 3);
        if (f.name === 'Waterloo') house(15, 21, 5);
        else banner(17, 4);
        break;
      case 'Forest':
        for (const [x, y, h] of [
          [16, 15, 4],
          [8, 18, 4],
          [24, 18, 4],
          [13, 21, 4],
          [20, 22, 3],
        ])
          pine(x, y, h);
        break;
      case 'Snow':
        house(17, 17);
        pine(8, 19);
        pine(23, 22);
        break;
      case 'Town':
      case 'City':
        if (f.type === 'City') {
          tower(15, 16, 12);
          house(8, 18, 7);
          house(23, 18, 8);
        } else if (desert) palm(9, 19);
        else pine(6, 18);
        house(18, 17, 8);
        house(10, 21, 6);
        house(22, 22);
        break;
      case 'Village':
      case 'Farms':
        if (f.type === 'Farms') fields();
        else house(11, 15, 5);
        if (desert) palm(8, 18);
        else pine(7, 20);
        house(18, 18, 6);
        house(24, 21, 4);
        break;
      case 'Fortress':
        tower(15, 16, 12);
        block(7, 12, 17, 9, dark);
        block(8, 13, 15, 7, stone);
        block(14, 16, 4, 5, ink);
        row(15, 15, 2, ink);
        tower(8, 20, 11);
        tower(23, 20, 10);
        break;
      case 'Coast':
        water();
        block(15, 3, 1, 16, ink);
        for (let n = 0; n < 10; n++) {
          row(16, 6 + n, 1 + Math.floor(n * 0.8), white);
          row(14 - Math.floor(n * 0.6), 6 + n, 1 + Math.floor(n * 0.6), light);
        }
        row(15, 3, 6, roof);
        row(5, 17, 23, ink);
        row(6, 18, 20, oak);
        row(7, 19, 18, dark);
        row(9, 20, 14, ink);
        break;
      case 'Crossing':
        water();
        if (snow) pine(24, 16);
        else house(24, 15, 5);
        row(2, 16, 28, dark);
        row(2, 17, 28, light);
        row(3, 18, 26, oak);
        row(3, 19, 26, ink);
        for (const x of [4, 11, 19, 26]) {
          block(x, 14, 2, 9, dark);
          row(x, 14, 2, white);
        }
        break;
      case 'Ice':
      case 'Marsh':
        water();
        pine(12, 17, 4);
        pine(22, 16, 3);
        for (let j = 0; j < 5; j++) block(3 + j, 16 + (j % 3), 1, 4, green);
        break;
      case 'Desert':
        palm(9, 19);
        house(16, 20, 6);
        palm(25, 21);
        break;
      case 'Epilogue':
        water();
        tower(13, 17, 10);
        banner(15, 1);
        break;
      default:
        fields();
        pine(22, 16, 3);
        pine(26, 20, 3);
        banner(10, 10);
    }
  images.set(key, tile);
  return tile;
}
