import { studyOf } from './battlefields';
import { along as traceX } from './district';
import type { Country } from './geography';
import type { Point } from './world';
import type { MarchStage } from './road';
import { lakeLevel } from './ice';

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// Compact smooth shoulder with a rounded summit and zero gradient at the foot.
const shoulder = (x: number) => (Math.abs(x) < 1 ? (1 - x * x) ** 2 : 0);
const lowlands = ['Marsh', 'Crossing', 'Ice', 'Coast'];
const built = ['Town', 'City', 'Village', 'Fortress'];
const roadForms = [
  'Plain',
  'Farms',
  'Village',
  'Ridge',
  'Pass',
  'City',
  'Plateau',
  'Crossing',
  'Forest',
  'Ice',
  'Snow',
  'Crossing',
];

// Campaign relief is continuous across the front and arrival zone. Each field
// has one dominant shape, with the surveyed points on its map forming smaller
// spurs. The two near posts are also referenced by existing campaign saves.
export function landscapeSampler(stage: MarchStage, land: Country, id: number, posts: Point[]) {
  const plan = land.district,
    // Resolve optional entries once. These slopes are sampled for
    // thousands of foot positions, projectiles and sight lines per frame.
    folds = plan?.study?.relief?.map(([x, z, w, d, rise, slope = 0, top = 0]) => ({
      x,
      z,
      w,
      d,
      rise,
      slope,
      top,
    }));
  const kind = stage.field?.type ?? roadForms[id];
  const open = kind === 'Plain',
    wet = lowlands.includes(kind),
    builtUp = built.includes(kind);
  const angle = (((id * 37 + 5) % 31) - 15) * 0.032;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const phase = id * 0.87,
    side = id % 2 ? 1 : -1;
  const relief = land.relief;
  const wave = open ? 0.24 : wet ? 0.16 : builtUp ? 0.28 : 0.46 + 0.18 * relief;
  const height = kind === 'Pass' ? 5.35 : kind === 'Plateau' ? 3.4 : kind === 'Ridge' ? 3 : 0;
  const width = 38 + (id % 5) * 4.8;
  const bend = kind === 'Pass' ? 19 : 9;
  const range = stage.field?.w ?? 278;
  const outposts = posts.map((p, i) => {
    const start = i < 2;
    return {
      ...p,
      width: (start ? 19 : i > 4 ? 39 : 26) + ((i + id * 7) % 6),
      length: (start ? 16 : i > 4 ? 32 : 21) + ((id + i * 5) % 6),
      gain:
        (start ? 0.58 : i > 4 ? 0.88 : 0.72) *
          (open ? 0.74 : wet ? 0.49 : builtUp ? 0.74 : 0.85 + relief * 0.48) +
        (start && stage.forts.includes(i) ? 0.32 : 0),
    };
  });
  return (x: number, z: number) => {
    const u = x * cos + z * sin,
      v = z * cos - x * sin;
    const fold = Math.sin(u * 0.035 + phase);
    const along = v + 37 + fold * bend;
    const roll =
      wave *
      (0.7 * fold + 0.56 * Math.cos(v * 0.049 - phase) + 0.3 * Math.sin(u * 0.027 - v * 0.059 + phase * 0.5));
    let y = roll;
    if (folds && kind !== 'Pass') y *= 0.52;
    else
      switch (kind) {
        case 'Pass': {
          const trough = plan
            ? x - traceX(plan.main, z)
            : x + side * range * 0.09 + bend * Math.sin(0.029 * z + phase);
          y += height * (plan ? 1.48 : 1) * ease((Math.abs(trough) - 17) / width);
          if (plan) y += 4.2 * ease(-z / 230);
          break;
        }
        case 'Ridge':
          y += height * shoulder(along / width) + 1.45 * shoulder((along + 113) / (width * 1.4));
          break;
        case 'Plateau':
          y +=
            height *
            ease((14 - along) / 47) *
            ease((along + 146) / 54) *
            ease((range * 0.44 - Math.abs(u + side * 20)) / 53);
          break;
        case 'Forest':
          y += 1.25 * shoulder((u + side * 24 + fold * 10) / 51) + 0.48 * Math.cos(v * 0.065);
          break;
        case 'Fortress':
          y += 1.55 * shoulder((z + 40) / 40) * shoulder(x / (range * 0.36));
          break;
        case 'Desert':
          y += 0.62 * Math.cos(v * 0.086 + u * 0.023 + fold);
          break;
        case 'Coast':
          y += 1.48 * ease(0.52 + (side * x) / (range * 0.68));
          break;
        case 'Snow':
        case 'Farms':
          y += 0.74 * Math.sin(0.033 * u + v * 0.022 + phase);
          break;
        case 'Plain':
          y += (0.32 * side * x) / range;
          break;
      }
    if (folds)
      for (let i = 0; i < folds.length; i++) {
        const { x: cx, z: cz, w, d, rise, slope, top } = folds[i];
        const dx = x - cx,
          dz = z - cz - dx * slope;
        if (Math.abs(dx) > w || Math.abs(dz) > d) continue;
        const q = Math.sqrt((dx / w) ** 2 + (dz / d) ** 2);
        y += rise * ease((1 - q) / (1 - top));
      }
    if (plan?.marsh && z < 0) {
      const path = Math.min(
        Math.abs(x - traceX(plan.main, z)),
        Math.abs(x - traceX(plan.forks[x < 0 ? 0 : 1], z)),
      );
      y += 0.75 * ease((6 - path) / 4) * ease(-z / 18);
    }
    // Smoothly combine nearby knolls, so adding another landmark never
    // creates accidental high spikes or a flat side clipped by a map edge.
    let rise = 0;
    for (let i = 0; i < outposts.length; i++) {
      const h = outposts[i],
        dx = x - h.x,
        dz = z - h.z;
      if (Math.abs(dx) > h.width || Math.abs(dz) > h.length) continue;
      rise += h.gain * shoulder(dx / h.width) * shoulder(dz / h.length);
    }
    y += ((folds?.length ? 0.28 : 1) * rise) / (1 + 0.14 * rise);
    return y;
  };
}

// A cadastral patchwork. Different districts keep their own plough direction.
// Parcels are staggered within broad strips and some remain common pasture.
export function farmland(stage: MarchStage, id: number) {
  const form = stage.field?.type ?? roadForms[id];
  const irrigated = studyOf(stage.field)?.watered;
  const width = irrigated ? 24 : form === 'Farms' ? 26 : form === 'Plain' ? 56 : form === 'Village' ? 21 : 37;
  const rate =
    irrigated ? (form==='Desert'?69:81) : stage.name === 'Valmy'
      ? 39
      : stage.name === 'Wagram'
        ? 90
        : ((
            {
              Plain: 52,
              Forest: 12,
              Farms: 86,
              Coast: 29,
              Ridge: 56,
              Marsh: 0,
              Plateau: 38,
              Village: 56,
              Fortress: 29,
              Pass: 0,
              Ice: 0,
              City: 13,
              Snow: 22,
              Town: 25,
              Desert: 0,
            } as Record<string, number>
          )[form] ?? 39);
  const tilt = (((id * 43) % 29) - 14) * 0.038 + 0.11;
  const depth = width * 0.48 + (id % 5) * 1.9;
  const xOffset = 1733 + id * 13,
    zOffset = 1921 + id * 57;
  const plot = (x: number, z: number) => {
    if (!rate) return 0;
    const v = (z - tilt * x + zOffset + Math.sin(x * 0.039 + id) * 2.4) / depth;
    const row = Math.floor(v);
    if ((v - row) * depth < 1.5) return 0;
    const breadth = width * (0.84 + (row % 6) * 0.071);
    const u = (x + tilt * z + xOffset + Math.sin(z * 0.065 + row) * 1.5 + row * 15.27) / breadth;
    const col = Math.floor(u);
    if ((u - col) * width < 1.7) return 0;
    if (irrigated) {
      // Keep an entire plot on one side of the cultivated margin. Test
      // its centre in the parcel grid before cutting paths and ditches.
      const a = (col + .5) * breadth - xOffset - row * 15.27;
      const b = (row + .5) * depth - zOffset;
      const cx = (a - tilt*b)/(1+tilt*tilt);
      if (cx>traceX(irrigated,b+tilt*cx)) return 0;
    }
    let hash = Math.imul(row * 811 + col * 233 + id * 17, 0x45d9f3b);
    hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
    if ((hash >>> 4) % 100 >= rate) return 0;
    return 1 + ((hash >>> 18) & 3);
  };
  const track = (z: number) => {
    const across = form === 'Pass' ? 19 : form === 'City' || form === 'Town' ? 5 : 7 + (id % 5) * 3;
    const bend = (Math.sin((z - 8) * 0.039 + id * 0.87) - Math.sin(id * 0.87)) * across;
    return bend * 0.81 + Math.sin(z * 0.081 + id * 3) * 2.08;
  };
  function edges(
    left: number,
    right: number,
    front: number,
    near: number,
    mark: (x: number, z: number, row: number, col: number) => void,
  ) {
    if (!rate) return;
    const spread = Math.abs(tilt) * right + 4;
    for (
      let row = Math.ceil((front + zOffset - spread) / depth);
      row < (near + zOffset + spread) / depth;
      row++
    )
      for (let x = Math.floor(left); x <= right; x += 2) {
        const z = row * depth - zOffset + tilt * x - Math.sin(x * 0.039 + id) * 2.4 + 0.73;
        if (z >= front && z <= near && (plot(x, z - 2.4) || plot(x, z + 2.4)))
          mark(x, z, row, Math.floor(x / 39));
      }
  }
  return { plot, tilt, track, edges };
}

export function freezeLakes(land: Country) {
  const lakes = land.lakes;
  if (!lakes) return;
  const shoulder = land.relief >= 1 ? 38 : 19;
  const basins = lakes.map((l) => ({
    ...l,
    scale: Math.min(l.w, l.d),
    outer: Math.max(l.w, l.d) * (1 + shoulder / Math.min(l.w, l.d)),
  }));
  return (x: number, z: number, y: number) => {
    for (const l of basins) {
      const dx = x - l.x,
        dz = z - l.z;
      if (Math.abs(dx) > l.outer || Math.abs(dz) > l.outer) continue;
      const dist = Math.hypot(dx / l.w, dz / l.d);
      if (dist <= 1) return lakeLevel;
      const metres = (dist - 1) * l.scale;
      y += (lakeLevel - y) * ease(1 - metres / shoulder);
    }

    return y;
  };
}
