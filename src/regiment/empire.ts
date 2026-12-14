// An original little panorama to head the Waterloo and Paris dispatches.
// Draw once at its native pixel resolution. No extra WebGL context or RAF.
let plate = '';
export function palace() {
  if (plate) return plate;
  const canvas = document.createElement('canvas');
  canvas.width = 318;
  canvas.height = 54;
  const p = canvas.getContext('2d')!;
  function box(x: number, y: number, w: number, h: number, ink: string) {
    p.fillStyle = ink;
    p.fillRect(Math.round(x), Math.round(y), w, h);
  }
  const night = '#182238',
    blue = '#233e67',
    azure = '#456083',
    cream = '#ffe9ac',
    gold = '#ffc73b',
    brick = '#942535',
    red = '#ed5439';
  const flag = (x: number, y: number, size: number) => {
    box(x, y, 1, 40, night);
    box(x - 1, y - 1, 3, 2, gold);
    for (let j = 0; j < 3; j++) {
      let u = x + 1 + size * j,
        v = y + (j === 1 ? 2 : 1);
      box(u, v, size, size * 2, [blue, '#fff5d9', red][j]);
      box(u, v + size * 2 - 1, size, 1, [night, '#ceb98f', brick][j]);
    }
  };
  for (const [i, c] of [
    '#6d799c',
    '#938ca4',
    '#bda4a0',
    '#e5b498',
    '#ecbf88',
    '#ffdc94',
    '#ffe8ac',
    '#ffd485',
    '#f3b46e',
    '#de9160',
    '#bd6f51',
  ].entries())
    box(0, i * 5, 318, 5, c);
  for (let j = 0; j < 38; j++) {
    const x = (j * 83) % 318,
      y = (j * 71) % 25;
    box(x, y, 2 + (j % 20), 1, '#fff0c056');
    box(x + 4, y - 1, 2 + (j % 8), 1, '#ffdbb652');
  }
  for (let j = 0; j < 318; j += 3) box(j, 35 - ((j * 77) % 10), 3, 20, '#b06c58');
  flag(158, 1, 4);
  for (let d = 0; d < 2; d++) {
    p.save();
    if (d) {
      p.translate(318, 0);
      p.scale(-1, 1);
    }
    // Sandstone arcades, slate mansards and skylights.
    box(36, 26, 123, 17, '#7f4d3e');
    box(36, 27, 123, 14, '#e0a565');
    box(36, 32, 123, 1, cream);
    for (let x = 41; x < 148; x += 6) {
      box(x, 27, 2, 4, blue);
      box(x + 2, 28, 1, 3, gold);
      box(x - 1, 35, 4, 7, night);
      box(x, 34, 2, 1, night);
      box(x - 2, 34, 1, 7, cream);
    }
    box(35, 21, 124, 5, blue);
    box(35, 26, 124, 1, cream);
    for (let x = 40; x < 145; x += 10) {
      box(x, 18, 2, 4, '#8c5043');
      box(x - 1, 18, 3, 1, night);
      box(x + 5, 22, 2, 3, cream);
    }
    for (const [x, y, w] of [
      [37, 16, 20],
      [91, 17, 16],
      [143, 11, 16],
    ]) {
      const mid = x === 143;
      box(x, y + 6, w, 36 - y, '#eebd77');
      box(x, y + 6, w, 1, cream);
      for (let j = 0; j < 7; j++)
        box(
          x + 3 - Math.floor(j / 2),
          y + j,
          w - (mid ? 3 : 6) + (mid ? 1 : 2) * Math.floor(j / 2),
          1,
          j < 2 ? azure : blue,
        );
      for (let j = x + 2; j < x + w - 1; j += 5) {
        box(j, y + 8, 2, 6, blue);
        box(j + 2, y + 9, 1, 4, gold);
        box(j - 1, y + 7, 1, 34 - y, cream);
        box(j, 34, 3, 7, night);
      }
      box(x - 1, 30, w + 1, 2, '#ab693e');
      box(x - 1, 30, w + 1, 1, cream);
    }
    box(154, 31, 5, 12, night);
    box(156, 29, 3, 3, night);
    for (let j = 0; j < 32; j++) {
      const x = (j * 49) % 47,
        y = 19 + ((j * 73) % 16);
      box(x, y, 5, 22, night);
      box(x - 2, y + 3, 9, 14, '#273733');
      box(x + 1, y - 1, 4, 3, '#826346');
    }
    box(0, 42, 159, 12, '#aa7446');
    box(0, 44, 159, 6, '#e4ad68');
    box(0, 45, 159, 1, '#ffdc87');
    for (let j = 0; j < 19; j++) {
      const x = 3 + j * 7,
        y = 42 + Math.floor((19 - j) * 0.32);
      box(x - 2, y + 3, 7, 1, '#725034');
      box(x, y - 2, 1, 6, night);
      box(x + 2, y - 2, 1, 6, night);
      box(x, y - 1, 3, 3, cream);
      box(x - 1, y - 5, 5, 5, blue);
      box(x - 1, y - 3, 5, 1, cream);
      box(x, y - 7, 3, 3, '#ea9a66');
      box(x - 1, y - 10, 5, 4, night);
      box(x + 2, y - 9, 1, 2, gold);
      box(x - 1, y - 12, 2, 3, red);
      box(x + 3, y - 4, 1, 1, gold);
      if (j === 5 || j === 14) flag(x + 4, y - 23, 3);
    }
    p.restore();
  }
  box(153, 21, 12, 7, cream);
  box(156, 20, 6, 9, cream);
  box(156, 22, 6, 5, blue);
  box(158, 21, 2, 6, gold);
  box(159, 24, 2, 1, night);
  plate = canvas.toDataURL();
  return plate;
}
