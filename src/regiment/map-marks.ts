// Small, original map symbols. The same pixel rows are used by the canvas
// survey, SVG campaign print, and the moving return in the atlas.
const inks: Record<string, string> = {
  k: '#432e26',
  o: '#976030',
  e: '#b18754',
  y: '#e5ae4f',
  g: '#ffda74',
  p: '#ffefc1',
  r: '#9a3826',
  t: '#d75930',
  b: '#234569',
  a: '#3977a6',
  w: '#fff9de',
  f: '#4b6447',
  h: '#8a9357',
  s: '#787345',
  c: '#b4ad64',
};
const marks = {
  house: [
    '.....kk...',
    '....rkk...',
    '...rtrr...',
    '..rttttr..',
    '.rtttttrr.',
    'rrrrrrrrrr',
    '.pppeppee.',
    '.pkkepkee.',
    '.pkkeppee.',
    '.kkkkkkkk.',
  ],
  wood: [
    '...f...........',
    '...hf.....s....',
    '..hhff...hhs...',
    '.hchfff..hhs...',
    '...hf...hchss..',
    '..hhff.hchhsss.',
    '.hchfff..hhs...',
    'hchhffffhchss..',
    '..hhff.hchhhss.',
    '.hchfffhhhhhsss',
    'hchhffff..o....',
    '...o.....esoo..',
    '..oos..........',
  ],
  colour: [
    '..k..............',
    '.kgk.............',
    '..k..kkkkkkk.....',
    '.ko.kbaaawwwkkkk.',
    '.kookaaawwwwttrrk',
    '.kookaaawwwwtttrk',
    '.kookaaawwwwtttrk',
    '.kookabbbwwwttrrk',
    '.kookkkkkkkwwttrk',
    '.ko........kkkkkk',
    '.ko..............',
    '.ko..............',
    '.ko..............',
    '.ko..............',
    '.ko..............',
    '.ko..............',
  ],
  tack: [
    '..kkkkk..',
    '.kgggggk.',
    'kggppgyyk',
    'kgppggyyk',
    'kggggyyok',
    'kggyyyook',
    'kyyyyookk',
    '.kkoookk.',
    '..kkkkk..',
  ],
  rose: [
    '..........k..........',
    '..........k..........',
    '.........kbk.........',
    '.........kbk.........',
    '....k....kbk....k....',
    '.....kk.kpbak.kk.....',
    '.....kpk.pbk.kbk.....',
    '......kpkpbkkbk......',
    '.....k.kppbbkk.k.....',
    '..kkkgggkppbbaakkkk..',
    'kkkppppppkykbbbbbbkkk',
    '..kkkkabbbrkggggkkk..',
    '.....k.kkbbrpk.k.....',
    '......kbkbrgkpk......',
    '.....kbk.brg.kpk.....',
    '.....kk.kbrgk.kk.....',
    '....k....krk....k....',
    '.........krk.........',
    '.........krk.........',
    '..........k..........',
    '..........k..........',
  ],
} as const;
type Sign = keyof typeof marks;
type Tile = [string, number, number, number];
function raster(key: Sign) {
  const rows = marks[key],
    pixels: Tile[] = [];
  for (const [y, line] of rows.entries()) {
    for (let x = 0; x < line.length; ) {
      const code = line[x];
      let end = x + 1;
      while (line[end] === code) end++;
      if (code !== '.') pixels.push([inks[code], x, y, end - x]);
      x = end;
    }
  }
  return pixels;
}
const tiles = Object.fromEntries(Object.keys(marks).map((k) => [k, raster(k as Sign)])) as Record<
  Sign,
  Tile[]
>;
const paths = new Map<Sign, string>();
export function stamp(key: Sign, x: number, y: number, size: number) {
  if (!paths.has(key)) {
    const parts = new Map<string, string>();
    for (const [color, u, v, width] of tiles[key])
      parts.set(color, (parts.get(color) ?? '') + 'M' + u + ' ' + v + 'h' + width + 'v1h-' + width + 'Z');
    paths.set(
      key,
      Array.from(parts.entries(), ([color, d]) => '<path fill="' + color + '" d="' + d + '"/>').join(''),
    );
  }
  return (
    '<g shape-rendering="crispEdges" transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    size +
    ')" stroke="none">' +
    paths.get(key) +
    '</g>'
  );
}
export function markPaper(p: CanvasRenderingContext2D, key: Sign, x: number, y: number, size: number) {
  for (const [color, u, v, w] of tiles[key]) {
    p.fillStyle = color;
    p.fillRect(x + u * size, y + v * size, w * size, size);
  }
}
const cut = 'M-13 -16H13V-13H16V13H13V16H-13V13H-16V-13H-13Z';
export function mapCounter(index: number, fill: string, ink: string, selected = false) {
  return `<g class="map-counter" shape-rendering="crispEdges">
    <path d="${cut}" transform="translate(2 3)" fill="#3d231971"/>
    <path d="${cut}" class="map-face" fill="${fill}" stroke="#493021" stroke-width="2"/>
    <path d="M-12 -14H12V-11H-11V-8H-14V-12H-12Z M-14 -8H-11V12H-14Z" fill="#fff9cd" opacity=".65"/>
    <path d="M-12 14H12V12H14V-12H11V10H-12Z" fill="#311f146e"/>
    ${selected ? stamp('colour', -16, -42, 1.75) : ''}
   </g><text class="pin-number" y="6" fill="${ink}" font-size="18" text-anchor="middle" font-weight="700">${index + 1}</text>`;
}
