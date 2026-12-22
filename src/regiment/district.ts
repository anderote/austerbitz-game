import { studyOf, type Trace, type Disposition, type Tactic } from './battlefields';
import type { Dispatch } from './career';
import type { MarchRoute } from './march-routes';
import type { MarchStage } from './road';

type Bounds = { left: number; right: number; front: number; rear: number };
export type District = ReturnType<typeof district>;
export type Region =
  | 'flemish'
  | 'dutch'
  | 'rhine'
  | 'alpine'
  | 'irish'
  | 'russian'
  | 'italian'
  | 'iberian'
  | 'adriatic'
  | 'maltese'
  | 'egyptian'
  | 'french';
const regions: Record<string, Region> = {
  north: 'flemish',
  belgium: 'flemish',
  holland: 'dutch',
  rhine: 'rhine',
  danube: 'rhine',
  saxony: 'rhine',
  prussia: 'rhine',
  austria: 'rhine',
  dalmatia: 'adriatic',
  alps: 'alpine',
  spain: 'iberian',
  portugal: 'iberian',
  lines: 'iberian',
  castile: 'iberian',
  pyrenees: 'iberian',
  egypt: 'egyptian',
  ireland: 'irish',
  russia: 'russian',
  poland: 'russian',
  italy: 'italian',
  naples: 'italian',
  ionian: 'adriatic',
  malta: 'maltese',
  france: 'french',
};
function regionOf(f: Dispatch): Region {
  if (f.name === 'Valmy' || (f.y > 42 && f.chapter === 'pyrenees' && f.x > 0.7)) return 'french';
  if (f.chapter === 'alps' && f.index >= 4) return 'italian';
  if (f.chapter === 'italy' && f.type === 'Pass') return 'alpine';
  if (f.name === 'Eylau' || f.name === 'Friedland' || f.name === 'Heilsberg') return 'rhine';
  if (f.type === 'City' && f.chapter === 'poland') return 'rhine';
  return regions[f.chapter] ?? 'french';
}
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
// Piecewise roads use exact intersections. Round the turns for cart tracks,
// leaving sharp corners on the gridded streets.
export function along(route: Trace, z: number) {
  for (let i = 1; i < route.length; i++) {
    const [bx, bz] = route[i];
    if (z < bz) continue;
    const [ax, az] = route[i - 1];
    return ax + (bx - ax) * clamp01((az - z) / (az - bz));
  }
  return route[route.length - 1][0];
}

function palette(f: Dispatch, region: Region, winter: boolean, ash: boolean) {
  const month = f.date.slice(0, 3);
  const levant = f.name === 'Mount Tabor' || f.name === 'Acre';
  const sand = (region === 'egyptian' && !levant) || f.type === 'Desert';
  const spring = ['Mar', 'Apr', 'May'].includes(month);
  const south = levant || ['italian', 'iberian', 'adriatic', 'maltese'].includes(region);
  const dry = south && !spring && !['Nov', 'Jan', 'Feb', 'Dec'].includes(month);
  const wet = f.type === 'Marsh' || region === 'irish' || region === 'dutch';
  const harvest = dry || ['Aug', 'Sep'].includes(month) || f.name === 'Wagram';
  const autumn = !south && ['Oct', 'Nov'].includes(month);
  const frost = ['Austerlitz', 'Rivoli', 'Mantua'].includes(f.name);
  const season = sand
    ? 'desert'
    : winter
      ? 'winter'
      : ash
        ? 'ash'
        : autumn
          ? 'autumn'
          : harvest
            ? 'harvest'
            : 'summer';
  const tint = ((f.id * 7) % 13) - 6;
  const surface = (
    sand
      ? [222, 181, 111]
      : frost
        ? [181, 180, 147]
        : winter
          ? [199, 213, 223]
          : ash
            ? [141, 122, 101]
            : wet
              ? [102, 137, 83]
              : dry
                ? [192, 163, 94]
                : autumn
                  ? [151, 137, 77]
                  : harvest
                    ? [178, 160, 84]
                    : spring
                      ? [134, 166, 82]
                      : south
                        ? [157, 160, 81]
                        : [124, 153, 77]
  ).map((v) => v + tint);
  const track = sand
    ? [184, 128, 73]
    : winter
      ? [138, 127, 119]
      : south
        ? [191, 146, 91]
        : wet || autumn
          ? [132, 104, 75]
          : [168, 132, 87];
  const sky = sand
    ? [0.98, 0.83, 0.61]
    : winter
      ? [0.75, 0.81, 0.87]
      : ash
        ? [0.92, 0.58, 0.38]
        : dry
          ? [0.89, 0.84, 0.7]
          : autumn
            ? [0.8, 0.76, 0.65]
            : spring
              ? [0.7, 0.84, 0.9]
              : [0.79, 0.85, 0.87];
  const leaves = winter
    ? [0x566257, 0x747b62, 0x959379]
    : autumn
      ? [0x88472b, 0xc26c26, 0xe4a437]
      : south
        ? [0x486033, 0x78814c, 0x9ba460]
        : spring
          ? [0x467539, 0x78a348, 0xb6c861]
          : harvest
            ? [0x425828, 0x738135, 0x9d9b41]
            : [0x335b31, 0x537a36, 0x8aa145];
  const crops = sand ? [[99,142,49],[153,107,62],[163,154,54],[76,130,55]] : winter
    ? [
        [183, 189, 173],
        [175, 166, 150],
        [206, 196, 170],
        [171, 182, 170],
      ]
    : dry || autumn || harvest
      ? [
          [217, 183, 100],
          [145, 104, 62],
          [193, 145, 65],
          [136, 139, 76],
        ]
      : spring
        ? [
            [151, 183, 87],
            [140, 104, 71],
            [171, 182, 104],
            [96, 140, 65],
          ]
        : [
            [186, 187, 86],
            [145, 109, 64],
            [206, 160, 76],
            [105, 140, 57],
          ];
  return { season, spring, autumn, south, wet, dry, frost, leaves, crops, surface, sky, track } as const;
}

// Only the intersections with secondary roads and shallow water need a
// lookup. Keep only the active field and a few adjacent previews, even
// after visiting every campaign stop in the atlas.
const recentSurfaces: (() => void)[] = [];
export const enum Surface {
  Land,
  Bank,
  Stream,
  Lane,
  Street,
}
export function routeSurface(bounds: Bounds, lanes: Trace[], streams: Trace[], paved: boolean) {
  const { left, right, front, rear } = bounds;
  const width = Math.ceil(right - left),
    rows = rear - front;
  let grid: Uint8Array | undefined;
  const paint = (data: Uint8Array, route: Trace, radius: number, value: Surface) => {
    for (let k = 1; k < route.length; k++) {
      const [ax, az] = route[k - 1],
        [bx, bz] = route[k],
        dx = bx - ax,
        dz = bz - az;
      const inv = 1 / (dx * dx + dz * dz || 1);
      const maxZ = Math.min(rows, Math.ceil(Math.max(az, bz) + radius - front));
      const maxX = Math.min(width, Math.ceil(Math.max(ax, bx) + radius - left));
      for (let j = Math.max(0, Math.floor(Math.min(az, bz) - radius - front)); j < maxZ; j++)
        for (let i = Math.max(0, Math.floor(Math.min(ax, bx) - radius - left)); i < maxX; i++) {
          const x = i + left + 0.5 - ax,
            z = j + front + 0.5 - az,
            u = clamp01((x * dx + z * dz) * inv);
          if ((x - u * dx) ** 2 + (z - u * dz) ** 2 < radius * radius) data[j * width + i] = value;
        }
    }
  };
  return (x: number, z: number) => {
    if (x < left || x >= right || z < front || z >= rear) return Surface.Land;
    if (!grid) {
      if (recentSurfaces.length >= 4) recentSurfaces.shift()!();
      recentSurfaces.push(() => {
        grid = undefined;
      });
      grid = new Uint8Array(width * rows);
      for (const course of streams) {
        paint(grid, course, 4.1, Surface.Bank);
        paint(grid, course, 1.64, Surface.Stream);
      }
      for (const road of lanes) paint(grid, road, paved ? 2.5 : 1.7, paved ? Surface.Street : Surface.Lane);
    }
    return grid[Math.floor(z - front) * width + Math.floor(x - left)] as Surface;
  };
}
function cityBlocks(f: Dispatch, bounds: Bounds, main: Trace, city: boolean, river: boolean) {
  const arches = studyOf(f)?.aqueduct;
  const gap = arches ? 2 * arches[2] : city ? 28 + (f.id % 6) : 36 + (f.id % 7);
  const centre = arches
    ? arches[0] + arches[2] * (Math.round(-arches[0] / arches[2] - 0.5) + 0.5)
    : Math.round(along(main, -55) / 3) * 3;
  const extent = Math.min(bounds.right * 0.76, city ? 116 : 89);
  const streets = [centre];
  for (let j = 1; j * gap < extent; j++) {
    streets.unshift(centre - j * gap);
    streets.push(centre + j * gap);
  }
  const near = river ? -33 : -19;
  const far = bounds.front + (city ? 29 : 40);
  const blockLength = city ? 43 + (f.id % 13) : 53 + (f.id % 10);
  const crossings: number[] = [];
  for (let z = near - blockLength + (city ? 8 : 0); z > far + 14; z -= blockLength) crossings.push(z);
  if (!crossings.length) crossings.push(Math.round((near + far) / 2));
  const square = crossings[Math.floor((crossings.length - 1) * 0.5)];
  return { streets, crossings, square, near, far };
}

export function district(stage: MarchStage, bounds: Bounds, winter: boolean, march?: MarchRoute) {
  const f = stage.field!;
  const study = studyOf(f);
  const region = regionOf(f);
  const city = f.type === 'City',
    urban = city || f.type === 'Town';
  const pass = f.type === 'Pass',
    marsh = f.type === 'Marsh' || f.name === 'Medyn';
  const scale = (f.w * 19 + f.id * 53 + f.h * 13) % 193;
  const hand = scale % 2 ? -1 : 1;
  const { left, right, front, rear } = bounds;
  const depth = -front;
  const edges = 3 + (scale % 3);
  const road: Trace = [
    [hand * (scale % 13), rear + 16],
    [0, 12],
  ];
  for (let i = 1; i <= edges; i++) {
    const spread = pass ? right * 0.29 : urban ? 17 : right * (0.12 + (scale % 4) * 0.024);
    road.push([
      Math.round(Math.sin(scale * 0.5 + i * (pass ? 2.64 : 1.76)) * spread),
      -Math.round(((depth + 18) * i) / edges),
    ]);
  }
  const viaOpening = (path: Trace) => {
    if (!study?.aqueduct) return path;
    const [x, z, w, n] = study.aqueduct;
    const lane = along(path, z);
    if (lane < x - 2 || lane > x + w * n + 2) return path;
    const gate = x + w * (Math.max(0, Math.min(n - 1, Math.floor((lane - x) / w))) + 0.5);
    const near = z + 12,
      far = z - 12;
    return [
      ...path.filter((p) => p[1] > near),
      [along(path, near), near],
      [gate, z + 4],
      [gate, z - 4],
      [along(path, far), far],
      ...path.filter((p) => p[1] < far),
    ] as Trace;
  };
  let main = viaOpening(study?.route ?? road);
  if (stage.width && !march) {
    // The carriageway is straight through the bridge. Set it down in the
    // actual plan so the houses respect the approach as well as the deck.
    const x = stage.bridges[1];
    const near = study?.riverZ !== undefined ? study.riverZ + stage.width + 3 : -16;
    const far = study?.riverZ !== undefined ? study.riverZ - stage.width - 4 : -31;
    const approach = far - 23;
    const entrance = Math.min(4,near + 35);
    main = [
      ...main.filter((p) => p[1] > entrance),
      [along(main, entrance), entrance],
      [x, near],
      [x, far],
      [along(main, approach), approach],
      ...main.filter((p) => p[1] < approach),
    ];
  }
  const lanes: Trace[] = (study?.lanes ?? []).slice();
  const streams: Trace[] = (study?.streams ?? []).slice();
  const forks = ([-1, 1] as const).map((s, i): Trace => {
    if (march) return march.tracks[i];
    if (study?.branches) {
      const path = study.branches[i];
      // Some surveys follow the lateral roads all the way to the rear.
      // Keep those approaches instead of cutting diagonally across a lot.
      if (!stage.width || study.riverZ === undefined || path[0][1] <= 0) return path;
      const x = stage.bridges[1+s], reach=stage.width+3;
      const near=study.riverZ+reach, far=study.riverZ-reach;
      return [
        ...path.filter(p=>p[1]>near), [x,near], [x,far], ...path.filter(p=>p[1]<far),
      ];
    }
    const mouth = stage.width ? stage.bridges[1 + s] : along(main, -9) + 6 * s;
    const near = stage.width ? study?.riverZ !== undefined ? study.riverZ-stage.width-4 : -30 : -9;
    const j = -Math.round(depth * (0.32 + ((i + scale) % 4) * 0.046));
    const branch = Math.min(right * 0.69, Math.max(39, right * (0.23 + ((i + scale) % 4) * 0.089)));
    if (pass)
      return [
        [mouth, near],
        [s * 34, -63],
        [along(main, j), j],
        [s * 38, -depth * 0.72],
        [along(main, front), front],
      ];
    if (f.name === 'Arcole') return lanes[i];
    if (f.name === 'Waterloo' && s === 1)
      return [
        [mouth, near],
        [39, -48],
        [43, -94],
        [47, -117],
        [66, -212],
        [96, front - 10],
      ];
    return viaOpening([
      [mouth, near],
      [s * branch * 0.76, j],
      [s * branch + hand * 14, -depth * 0.73],
      [s * right * (0.32 + ((i + scale) % 5) * 0.109), front - 15],
    ]);
  });
  // Fronts of houses, gutters, artillery lanes and the convoy graph all
  // use these same rights of way. Leave one or two transverse streets open
  // all the way to a gate, even when the main road bends round a square.
  const blocks = urban && !march ? cityBlocks(f, bounds, main, city, !!stage.width) : undefined;
  if (blocks) {
    for (const x of blocks.streets) {
      // The inner Moscow streets stop against the Kremlin. Route the
      // vehicles round the precinct along the quays or Red Square.
      if (f.name === 'Moscow' && x>0 && x<75) {
        lanes.push([[x,blocks.near],[x,-70]], [[x,-160],[x,blocks.far]]);
      } else lanes.push([[x,blocks.near],[x,blocks.far]]);
    }
    for (const z of blocks.crossings) {
      const gate =
        z === blocks.square || (z === blocks.crossings[blocks.crossings.length - 1] && !study?.lanes);
      const a = blocks.streets[0],
        b = blocks.streets[blocks.streets.length - 1];
      if(f.name==='Moscow' && z === -115) {
        lanes.push([[a,z],[11,z]], [[64,z],[b,z]]);
        continue;
      }
      lanes.push(
        gate
          ? [
              [left, z + hand * 11],
              [a, z],
              [b, z],
              [right, z - 16 * hand],
            ]
          : [
              [a, z],
              [b, z],
            ],
      );
    }
  }
  if (!study?.lanes && !march && !pass && !urban) {
    const z = -Math.round(depth * (0.26 + (scale % 5) * 0.083));
    const a = hand * ((scale % 25) + 9);
    lanes.push([
      [left, z - a],
      [left * 0.48, z - 12],
      [along(main, z), z],
      [right * 0.4, z + 5],
      [right, z + a],
    ]);
    if (urban || f.type === 'Farms' || f.type === 'Village') {
      const m = z > -depth * 0.51 ? -depth * 0.71 : -depth * 0.29;
      const corner = f.name === 'Winter quarters' ? Math.min(-46, m - a) : m - a;
      lanes.push([
        [left, m + 17],
        [along(main, m), m],
        [right * 0.59, corner],
        [right, m - 3],
      ]);
    }
  }
  // Every through road has two identifiable gates. Where there is no
  // traverse, a side track joins the road at a switchback or saddle.
  if (
    !march &&
    !lanes.some((line) => line[0][0] <= left + 1 && line[line.length - 1][0] >= right - 1) &&
    (pass ||
      [
        'Wattignies',
        'Ettlingen',
        'Winter quarters',
        'Santarém',
        'Salamanca',
        'Elbe outposts',
        'Lahardane',
        'Campo Tenese',
      ].includes(f.name))
  ) {
    const z = Math.round(front * 0.41);
    lanes.push([
      [left, z + 11],
      [left * 0.58, z - 12],
      [along(main, z), z],
      [right * 0.44, z + 7],
      [right, z - 13],
    ]);
  }
  if (marsh && !study?.streams) {
    for (let i = 0; i < 3; i++) {
      const z = -depth * (0.27 + i * 0.25);
      streams.push([
        [left, z - 7],
        [left * 0.53, z + 9],
        [right * 0.17, z - 4],
        [right * 0.45, z + 7],
        [right, z + 11],
      ]);
    }
  }
  const formation: Disposition =
    study?.formation ??
    (stage.width
      ? 'bridgehead'
      : pass || marsh
        ? 'column'
        : urban
          ? hand > 0
            ? 'steps'
            : 'right'
          : f.type === 'Ridge'
            ? 'arc'
            : (['line', 'steps', 'arc', 'left', 'right', 'wings'] as const)[scale % 6]);
  const tactic: Tactic =
    study?.tactic ??
    (urban || f.type === 'Forest'
      ? 'ambush'
      : marsh || pass || stage.width
        ? 'columns'
        : f.type === 'Fortress'
          ? 'barrage'
          : (['overlap', 'envelop', 'counter', 'screen'] as const)[scale % 4]);
  return {
    region,
    city,
    blocks,
    urban,
    pass,
    marsh,
    formation,
    tactic,
    hand,
    study,
    main,
    forks,
    lanes,
    streams,
    // The standalone Russian saves have a slightly wider home sector
    // than the continental survey at Medyn. Paint to both sets of exits.
    surfaceAt: routeSurface(f.chapter==='russia' && right<153 ? {...bounds, left:-153, right:153} : bounds, lanes, streams, urban),
    ...palette(f, region, winter, stage.weather === 'Falling ash'),
  };
}
