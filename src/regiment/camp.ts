import { arena } from './world';
import { mapOffset, grandBook } from './road';

// All positions use the battle's own world coordinates, including the edge
// used by routed men, the head of the wagon train and the medical tents.
export const campDepth = 33;
export const convoyLine = (map: number, walls = 0) => arena(map).rear + (walls >= 15 ? campDepth + 1.5 : 5.5);

type Position = [number, number];
type Camp = {
  title: string;
  ward: number;
  rows: [number, number, number, number, number][]; // x, depth, count, step, heading
  village?: Position;
  mill?: Position;
  towers?: number[];
  train: Position;
};
const camps: Camp[] = [
  {
    title: 'The tented field',
    ward: 1,
    rows: [
      [-10, 5, 5, -5.4, 0],
      [-10, 12, 5, -5.4, 0],
      [9, 12, 5, 5.4, 0],
    ],
    train: [5, 21],
  },
  {
    title: 'Mill yard',
    ward: -1,
    rows: [
      [10, 5, 3, 5.5, -0.2],
      [-8, 12, 4, -5.6, 0.12],
    ],
    mill: [33, 9],
    village: [48, 8],
    train: [8, 16],
  },
  {
    title: 'Orchard billets',
    ward: 1,
    rows: [
      [-8, 6, 3, -5.5, 0],
      [8, 14, 4, 5.5, 0],
    ],
    village: [-33, 5],
    train: [-8, 16],
  },
  {
    title: 'Headquarters on the heights',
    ward: -1,
    rows: [
      [10, 4, 6, 5.6, 0],
      [10, 11, 6, 5.6, 0],
      [-9, 12, 6, -5.6, 0],
      [-9, 19, 6, -5.6, 0],
    ],
    towers: [-48, 48],
    train: [8, 19],
  },
  {
    title: 'Forest bivouac',
    ward: -1,
    rows: [
      [9, 5, 4, 5.6, 0.25],
      [9, 13, 3, 5.6, -0.12],
    ],
    towers: [-29],
    train: [-7, 14],
  },
  { title: 'The burned quarter', ward: 1, rows: [[-10, 6, 3, -5.6, 0]], village: [29, 5], train: [-5, 15] },
  {
    title: 'Stonecutters’ yard',
    ward: 1,
    rows: [
      [-9, 8, 3, -5.6, 0.28],
      [10, 13, 3, 5.6, 0],
    ],
    towers: [31],
    village: [-51, 10],
    train: [-7, 16],
  },
  {
    title: 'Winter quarters',
    ward: -1,
    rows: [
      [10, 6, 4, 5.7, 0],
      [-8, 12, 4, -5.6, 0],
    ],
    village: [37, 4],
    mill: [-39, 6],
    train: [7, 15],
  },
  {
    title: 'Birch clearing',
    ward: 1,
    rows: [
      [-10, 4, 4, -5.5, 0],
      [-10, 12, 3, -5.6, 0],
    ],
    train: [7, 12],
  },
  {
    title: 'Lakeside cantonment',
    ward: -1,
    rows: [
      [9, 5, 4, 5.7, 0],
      [9, 12, 5, 5.7, 0],
    ],
    towers: [34, -41],
    train: [-6, 14],
  },
  {
    title: 'The customs post',
    ward: 1,
    rows: [
      [-9, 6, 4, -5.6, 0],
      [8, 13, 3, 5.7, 0],
    ],
    village: [-40, 5],
    towers: [32],
    train: [-6, 16],
  },
  {
    title: 'Pontoon park',
    ward: -1,
    rows: [
      [10, 5, 3, 5.6, 0],
      [10, 12, 3, 5.6, 0],
    ],
    towers: [-29, 29],
    train: [-6, 13],
  },
];
const templates = camps.length;
for (const stage of grandBook) {
  const f = stage.field!;
  const base = camps[f.chapter === 'russia' ? f.index : (f.w + f.h + f.id * 7) % templates];
  const civic = ['Town', 'Village', 'Farms', 'City'].includes(f.type);
  const cam: Camp = {
    ...base,
    title: f.name + ' · ' + base.title,
    rows: base.rows.map(([x, z, n, step, a], j) => [
      x,
      z + (j ? f.id % 4 : 0),
      n + (j ? f.index % 2 : 0),
      step,
      a,
    ]),
    village: civic ? [f.id % 2 ? -49 : 48, 9] : undefined,
    mill: f.type === 'Farms' || f.id === 0 ? [f.id % 2 ? 38 : -37, 11] : undefined,
    towers: f.type === 'Fortress' ? [-37, 36] : undefined,
  };
  camps.push(cam);
}
export function setCamp(map: number, index: number, name: string) {
  const base = camps[index];
  camps[map - mapOffset] = { ...base, title: name + ' · ' + base.title };
}
export const bivouac = (map: number): Camp | undefined => camps[map - mapOffset];
export function medicalTent(map: number, index = 0) {
  const yard = bivouac(map);
  const x = yard ? yard.ward * (8 + 5.45 * index) : ([8, 12.9, 17.8, -8][index] ?? -8 - 5.45 * (index - 3));
  return { x, z: arena(map).rear + 3.75, angle: Math.PI + Math.sign(x) * (yard ? 0.045 : 0.2) };
}
// Keep the three lanes from the dressing station to the field clear.
export function clinicGate(ward: { x: number; z: number }, index: number) {
  const x = ward.x + ((index % 3) - 1) * 0.62;
  return { entrance: { x, z: ward.z - 4.75 }, door: { x, z: ward.z - 2.28 } };
}
export function millSite(map: number) {
  if (map === mapOffset + templates) return { x: -16, z: -38 };
  if (map === 1) return { x: -36, z: 19 };
  const site = bivouac(map)?.mill;
  if (site) return { x: site[0], z: arena(map).rear + site[1] };
}
export function fires(map: number) {
  const camp = bivouac(map);
  if (!camp)
    return [
      [-19, 8],
      [17, 9],
      [-4, 15],
      [4, 15],
      [-27, -4],
      [27, -4],
      [-10, -13],
      [11, -13],
    ];
  const line = arena(map).rear;
  return [
    [-4, line + 2],
    [4, line + 2],
    [-4, line + 10],
    [4, line + 10],
    [-28, line - 1],
    [28, line - 1],
    [-25, 18],
    [25, 18],
  ];
}
