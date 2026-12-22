import type { Feature } from './geography';
import type { MarchStage } from './road';
import type { Sculpt } from './mesh';

export type Silhouette =
  | 'balloon'
  | 'house'
  | 'barn'
  | 'chapel'
  | 'manor'
  | 'brick'
  | 'ward'
  | 'bivouac'
  | 'grave'
  | 'obelisk'
  | 'oven';
const measurements: Record<Silhouette, [number, number, number]> = {
  manor: [6.8, 3.42, 9.4],
  house: [3.7, 2.9, 5.9],
  barn: [4.55, 2.75, 5.1],
  chapel: [3.48, 2.64, 10.8],
  brick: [0.63, 5.8, 2.65],
  bivouac: [2.36, 3.25, 2.27],
  ward: [4.32, 2.53, 4.69],
  balloon: [2.48, 2.48, 1.35],
  grave: [4.4, 2.86, 1.7],
  obelisk: [2.45, 2.45, 13.8],
  oven: [3.74, 3, 5.56],
};
export const siteFeature = (design: Silhouette, x: number, z: number): Feature => {
  const [w, d, height] = measurements[design];
  return { kind: design === 'brick' ? 'wall' : 'house', x, z, w, d, height, design };
};
type Sketch = [Silhouette, number, number];
const plans: Record<string, Sketch[]> = {
  Fleurus: [['balloon', 9, -23]],
  Lodi: [
    ['house', -8, -36],
    ['house', -12, -46],
    ['house', 12, -41],
    ['house', 24, -45],
    ['brick', 32, -38],
    ['chapel', 40, -47],
  ],
  Arcole: [
    ['barn', -47, -39],
    ['chapel', 41, -38],
  ],
  Mantua: [
    ['ward', -27, -23],
    ['ward', 27, -23],
    ['brick', -37, -22],
    ['brick', 37, -22],
    ['chapel', -11, -33],
    ['house', 7, -31],
  ],
  'The Pyramids': [
    ['obelisk', -38, -24],
    ['obelisk', 37, -24],
  ],
  Austerlitz: [
    ['chapel', 38, -26],
    ['house', 25, -25],
    ['barn', 40, -37],
    ['house', 49, -20],
  ],
  Eylau: [
    ['chapel', -26, -32],
    ['grave', -14, -35],
    ['grave', -15, -26],
    ['house', 36, -28],
    ['barn', 47, -23],
  ],
  Borodino: [
    ['chapel', -42, -39],
    ['house', -58, -30],
    ['barn', -52, -43],
  ],
  Berezina: [
    ['house', -20, -45],
    ['barn', -5, -57],
  ],
  Waterloo: [
    ['manor', -68, -36],
    ['brick', -79, -31],
    ['brick', -55, -33],
    ['barn', -64, -46],
    ['barn', -7, -76],
    ['brick', 0, -77],
    ['brick', -19, -76],
    ['house', -13, -85],
    ['chapel', 61, -93],
    ['house', 72, -85],
    ['house', 56, -83],
    ['barn', 72, -99],
    ['house', 82, -91],
  ],
  'Paris · The Tuileries': [
    ['manor', -33, -29],
    ['manor', 33, -29],
    ['brick', -47, -28],
    ['brick', 47, -28],
    ['chapel', -59, -39],
    ['brick', 59, -39],
    ['house', -31, -50],
    ['house', 31, -50],
    ['brick', -15, -57],
    ['brick', 15, -57],
  ],
  'Last muster at the Loire': [
    ['chapel', 25, -25],
    ['ward', -27, -26],
    ['ward', 16, -36],
  ],
};
// Place the sites that give orders their names within the opening view.
// Bounds also enter navigation, sight tests, ground shading and the minimap.
export function fieldSites(stage: MarchStage): Feature[] {
  const f = stage.field!;
  let sketch = plans[stage.name];
  if (!sketch) {
    const dir = f.id % 2 === 0 ? 1 : -1;
    const z = stage.width ? -39 : -22 - (f.id % 3) * 3;
    const farms: Sketch[] = [
      ['barn', dir * 46, z],
      ['house', dir * 59, z - 4],
    ];
    const village: Sketch[] = [
      ['house', dir * 40, z],
      ['house', dir * 54, z - 4],
      ['chapel', dir * 51, z - 12],
    ];
    if (f.chapter === 'egypt') sketch = f.type === 'Desert' ? [['obelisk', dir * 26, z]] : [];
    else if (f.type === 'Village' || f.type === 'Town' || f.type === 'City') sketch = village;
    else if (f.type === 'Farms') sketch = farms;
    else if (f.type === 'Fortress')
      sketch = [
        ['brick', dir * 36, z],
        ['ward', dir * 48, z],
      ];
    else if (f.type === 'Crossing')
      sketch = [
        ['house', dir * 19, -39],
        ['barn', dir * 49, -40],
      ];
    else if (f.type === 'Pass') sketch = [['chapel', dir * 41, z - 4]];
    else if (f.type === 'Forest' && f.id % 3 === 1) sketch = [['barn', dir * 33, z - 3]];
    else sketch = [];
  }
  return sketch.map(([d, x, z]) => siteFeature(d, x, z));
}

const plaster = 0xead7a8,
  brick = 0x945444,
  slate = 0x40455c,
  oak = 0x794632,
  timber = 0x503532,
  brass = 0xfccb5d,
  dark = 0x2a2631;
function balloon(s: Sculpt) {
  s.box(0, 0.61, 0, 2.45, 1.26, 1.9, oak);
  for (const x of [-1, 1]) {
    for (const z of [-0.84, 0.84]) {
      s.beam(x, 0.1, z, 0, 14, 0, 0.069, timber);
      s.beam(x, 13, z, x * 3.44, 17.4, z * 3.81, 0.09, timber);
    }
    s.box(x, 1.13, 0, 0.15, 0.18, 2.11, brass);
  }
  for (let i = 0; i < 6; i++) s.box(0, 13.31 + i * 0.17, 0, 2.57, 0.165, 2.08, i % 2 ? 0x925332 : 0xbc793c);
  s.box(0, 14.44, 0, 0.46, 0.71, 0.47, 0x294369);
  s.box(0, 14.96, 0, 0.4, 0.43, 0.39, 0xfbb688);
  s.box(0, 15.29, -0.02, 0.51, 0.35, 0.55, dark);
  s.cone(0, 15, 0, 0.84, 3.8, 2.1, 12, 0xb38243);
  s.cone(0, 17.1, 0, 3.8, 4.79, 1.5, 12, 0xd8a657);
  s.cone(0, 18.6, 0, 4.79, 4.9, 1.22, 12, 0x233558);
  s.cone(0, 19.82, 0, 4.9, 4.9, 0.92, 12, plaster);
  s.cone(0, 20.74, 0, 4.9, 4.74, 0.96, 12, 0xbb3436);
  s.cone(0, 21.7, 0, 4.74, 3.6, 2.24, 12, 0xf8d384);
  s.cone(0, 23.94, 0, 3.6, 0.77, 1.32, 12, 0xeab362);
  for (let i = 0; i < 12; i++) {
    const x = Math.sin((i * Math.PI) / 6),
      z = Math.cos((i * Math.PI) / 6);
    s.beam(x * 0.86, 15, z * 0.86, x * 3.89, 17.2, z * 3.89, 0.086, oak);
    s.beam(x * 3.89, 17.2, z * 3.89, x * 4.92, 18.91, z * 4.92, 0.086, oak);
    s.beam(x * 4.92, 18.91, z * 4.92, x * 4.92, 21.77, z * 4.92, 0.088, oak);
    s.beam(x * 4.92, 21.77, z * 4.92, x * 3.71, 24, z * 3.71, 0.09, oak);
    s.beam(x * 3.71, 24, z * 3.71, x * 0.9, 25.35, z * 0.9, 0.09, oak);
  }
}
function bell(s: Sculpt, x: number, z: number, y: number) {
  s.box(x, y + 1.34, z, 2.6, 2.86, 2.6, plaster);
  for (const side of [-1, 1]) {
    s.box(x, y + 1.54, z + 1.31 * side, 1.07, 1.57, 0.054, dark);
    s.box(x + 1.31 * side, y + 1.54, z, 0.054, 1.57, 1.07, dark);
    s.box(x, y + 1.65, z + 1.35 * side, 0.12, 1.36, 0.055, oak);
  }
  s.box(x, y + 2.83, z, 2.89, 0.3, 2.89, timber);
  s.cone(x, y + 2.95, z, 2.16, 0.41, 2.3, 4, slate, Math.PI * 0.25);
  s.box(x, y + 5.62, z, 0.14, 1.06, 0.14, brass);
  s.box(x, y + 5.81, z, 0.76, 0.14, 0.14, brass);
}
export function drawSite(a: Sculpt, f: Feature, winter: boolean) {
  const { design, w, d, height } = f;
  if (design === 'bivouac') {
    // Low linen wedge with laced seams, half-open flap and stacked muskets.
    const canvas = winter ? 0xdacdbc : 0xbaa07e;
    a.box(0, -0.49, -0.66, 4.14, 1.23, 4.97, 0x614033);
    for (const k of [-1, 1]) {
      a.box(1.04 * k, 1.17, -0.65, 3.1, 0.105, 5.03, canvas, -k * 0.805);
      for (let i = 0; i < 4; i++)
        a.box(1.05 * k, 1.221, -3.08 + i * 1.61, 3.1, 0.044, 0.09, 0x977b5c, -k * 0.805);
      for (const z of [-3, 1.72]) {
        a.beam(0, 2.3, z, 2.32 * k, -0.16, z + 0.58, 0.035, plaster);
        a.box(2.28 * k, 0.02, z + 0.54, 0.107, 0.52, 0.108, timber);
      }
      a.box(0.1 * k, 0.9, -2.91, 0.15, 2.76, 0.15, timber);
      a.box(k * 1.19, 1.02, 1.76, 0.74, 2.78, 0.115, canvas, k * 0.55);
    }
    a.box(0, 2.28, -0.66, 0.134, 0.12, 5.35, oak);
    for (let i = 0; i < 9; i++) {
      a.box(0, 0.21 + i * 0.23, -3.07, 4.02 - 0.44 * i, 0.26, 0.126, canvas);
      a.box(0, 0.21 + i * 0.23, -2.97, 4 - 0.44 * i, 0.24, 0.09, dark);
    }
    a.box(0.38, 0.28, 1.33, 1, 0.31, 0.79, 0x683e2c);
    a.box(-0.32, 0.42, 1.55, 0.33, 0.51, 0.26, 0xffc46c);
    a.box(-0.32, 0.69, 1.55, 0.36, 0.081, 0.33, dark);
    for (let i = 0; i < 3; i++) {
      const angle = (Math.PI * 2 * i) / 3,
        u = Math.cos(angle),
        v = Math.sin(angle);
      a.beam(1.52 + 0.41 * u, -0.02, 2.41 + 0.41 * v, 1.52 - 0.07 * u, 1.74, 2.41 - 0.07 * v, 0.108, timber);
      a.beam(1.52 + 0.09 * u, 1.15, 2.41 + 0.09 * v, 1.52 - 0.15 * u, 2.17, 2.41 - 0.15 * v, 0.063, 0xa5a9b9);
    }
    for (let j = 0; j < 7; j++) {
      const a1 = (2 * Math.PI * j) / 7;
      a.box(-1.02 + 0.55 * Math.cos(a1), 0.15, 2.48 + 0.52 * Math.sin(a1), 0.36, 0.32, 0.38, slate, 0, 0, a1);
    }
    a.box(-1.02, 0.18, 2.48, 0.84, 0.2, 0.77, 0xe64d1a);
    a.box(-1.02, 0.34, 2.48, 0.89, 0.16, 0.21, timber, 0, 0, 0.42);
    return;
  }
  if (design === 'balloon') {
    balloon(a);
    return;
  }
  if (design === 'brick') {
    a.box(0, -0.4, 0, 1.12, 5.2, d * 2, brick);
    for (const z of [-d + 0.36, 0, d - 0.36]) {
      a.box(0, -0.31, z, 1.27, 5.68, 0.89, 0xb2694f);
      a.box(0, 2.55, z, 1.41, 0.22, 1.09, winter ? 0xe7e4d8 : plaster);
    }
    a.box(0, 2.27, 0, 1.21, 0.18, d * 2, winter ? 0xf3efef : slate);
    for (let i = 0; i < 18; i++)
      a.box(0, 0.58 + (i % 5) * 0.257, (i - 9) * 0.59, 1.14, 0.216, 0.49, 0xa7604c);
    return;
  }
  if (design === 'grave') {
    a.box(0, -1.15, 0, w * 2, 2.85, d * 2, 0x7c6f67);
    a.box(0, 0.297, 0, w * 2, 0.115, d * 2, winter ? 0xebe7de : 0x87804d);
    for (let i = 0; i < 10; i++) {
      const x = ((i % 5) - 2) * 1.81,
        z = Math.floor(i / 5) * 2.6 - 1.3;
      const h = i % 2 === 0 ? 0.99 : 0.87;
      a.box(x, 0.82, z, 0.18, h, 0.18, slate);
      a.box(x, 1.06, z, 0.67, 0.16, 0.15, slate);
      a.box(x, 0.54, z + 0.38, 0.64, 0.41, 1.56, 0x8f8a8d);
      a.box(x, 0.766, z + 0.38, 0.67, 0.05, 1.59, 0xd4d8dc);
    }
    return;
  }
  if (design === 'obelisk') {
    for (let i = 0; i < 3; i++)
      a.box(
        0,
        i * 0.47 - 0.74,
        0,
        2 * w - i * 0.65,
        2.17,
        2 * d - i * 0.65,
        [0xae6c43, 0xd49861, 0xe7b074][i],
      );
    a.cone(0, 1.17, 0, 1.93, 1.04, 11.42, 4, 0xc48f55, Math.PI / 4);
    a.cone(0, 12.59, 0, 1.04, 0, 1.21, 4, brass, Math.PI / 4);
    for (const j of [-1, 1])
      for (let i = 0; i < 11; i++) {
        a.box(0, 2 + 0.9 * i, (1.34 - i * 0.052) * j, ((i % 3) + 1) * 0.137, 0.31, 0.11, 0x996036);
      }
    return;
  }
  const villa = design === 'manor',
    church = design === 'chapel',
    barn = design === 'barn',
    ward = design === 'ward';
  const wall = church || ward ? plaster : barn ? 0xc49973 : villa ? 0x9f5141 : 0xdaba8d;
  const tile = winter ? 0xe1e2df : church || villa ? slate : barn ? 0x824032 : 0x99472d;
  const y = church ? 4.88 : villa ? 5.8 : height - 1.63;
  const half = w - 0.23,
    depth = d - 0.23;
  a.box(0, y * 0.5 - 1.7, 0, half * 2, y + 3.4, depth * 2, wall);
  a.box(0, -1.22, 0, 2 * half + 0.16, 3.43, depth * 2 + 0.16, 0x746866);
  a.box(0, y - 0.135, 0, half * 2 + 0.21, 0.24, depth * 2 + 0.21, barn ? oak : plaster);
  const roofRise = villa ? 2.6 : 1.53;
  for (const side of [-1, 1]) {
    const edge = depth * side;
    a.quad(
      [
        [side * half, y - 0.05, depth],
        [side * half, y - 0.05, -depth],
        [side * half, y + roofRise, 0],
      ],
      wall,
    );
    a.box(
      0,
      y + 0.5 * roofRise,
      side * d * 0.5,
      w * 2,
      0.21,
      Math.hypot(d, roofRise) + 0.13,
      tile,
      0,
      side * Math.atan2(roofRise, d),
    );
    if (villa) {
      a.box(0, 2.93, 0, w * 2 - 0.25, 0.18, depth * 2 + 0.22, plaster);
      const x = side * (half - 1.17);
      a.box(x, y * 0.5, 0, 2.43, y + 0.44, depth * 2 + 0.18, 0xb05942);
      a.cone(x, y + 0.12, 0, 2.22, 0.82, 2.67, 4, slate, Math.PI * 0.25);
      a.box(x, y + 2.96, 0, 0.56, 1.1, 0.56, brick);
      a.box(x, y + 3.5, 0, 0.71, 0.24, 0.7, plaster);
    }
    for (const k of [-1, 1]) {
      for (let j = 0; j < (villa ? 2 : 1); j++) {
        const x = k * (villa ? 2.49 + j * 2.7 : half * 0.64);
        if (barn) {
          a.box(x, 1.78, edge, 0.139, 3.12, 0.19, oak);
          a.box(x, 2.14, edge, 2.45, 0.135, 0.173, oak, 0.863 * k);
        } else
          for (let floor = 0; floor < (villa ? 2 : 1); floor++) {
            const windowY = 1.83 + floor * 2.28;
            a.box(x, windowY, edge, 1.19, 1.69, 0.21, 0x624038);
            a.box(x, windowY, edge + side * 0.11, 0.924, 1.42, 0.11, k === 1 || villa ? 0xeeac5d : 0x294358);
            a.box(x, windowY, edge + side * 0.146, 0.09, 1.41, 0.11, oak);
            a.box(x, windowY + 0.14, edge + side * 0.146, 0.94, 0.092, 0.11, oak);
            a.box(x, windowY - 0.86, edge + side * 0.09, 1.34, 0.11, 0.26, plaster);
          }
      }
    }
    const gap = barn ? 3.78 : 1.67;
    a.box(0, 1.28, edge, gap + 0.42, 2.84, 0.24, plaster);
    a.box(0, 1.136, edge + side * 0.08, gap, 2.56, 0.19, dark);
    for (const k of [-1, 1]) {
      a.box(k * gap * 0.26, 1.277, edge + side * 0.14, gap * 0.47, 2.26, 0.079, oak);
      a.box(k * 0.17, 1.22, edge + side * 0.19, 0.15, 0.21, 0.045, brass);
    }
    if (ward) {
      a.box(0, 3.44, edge + side * 0.12, 2.17, 1.35, 0.13, 0xfff3d9);
      a.box(0, 3.44, edge + side * 0.2, 0.28, 1.15, 0.09, 0xa93439);
      a.box(0, 3.44, edge + side * 0.2, 1.14, 0.27, 0.09, 0xa93439);
    }
    if (villa) {
      a.box(0, 4.72, edge, 1.46, 2.01, 0.23, plaster);
      a.box(0, 4.72, edge + side * 0.11, 0.93, 1.79, 0.17, 0x2d435b);
      for (const x of [-0.73, 0, 0.73]) a.box(x, 4.3, edge + side * 0.14, 0.12, 1.94, 0.214, plaster);
    }
  }
  if (church) bell(a, -1.25, 0, y);
  else if (!villa && !barn) {
    a.box(-2.1, y + 0.72, 0, 0.794, 2.66, 0.738, brick);
    a.box(-2.1, y + 1.97, 0, 0.926, 0.29, 0.873, slate);
  }
}
