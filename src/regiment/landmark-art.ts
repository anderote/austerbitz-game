import type { Country, Feature } from './geography';
import { Sculpt, shade } from './mesh';

type Season = Country['season'];
const quarter = Math.PI / 2;
const iron = 0x332b32,
  snow = 0xf1f5fb,
  bronze = 0xf4b543;
const stone = (season: Season) =>
  season === 'desert'
    ? { block: 0xc38954, trim: 0xf6d490, foot: 0x945837, roof: 0x277474 }
    : { block: 0x918583, trim: 0xc7b9a2, foot: 0x615862, roof: 0x394463 };

// Scenery is baked into the same mesh as the fields. The origin is ground
// level at the centre of the obstacle, as in Cover. Extend the foundations
// below the lowest corner encountered on the steep mountain fields.
function parapet(a: Sculpt, span: number, height: number, season: Season, depth: number) {
  const { block, trim, foot } = stone(season);
  const n = Math.max(2, Math.round(span / 1.58));
  const cap = season === 'winter' ? snow : trim;
  a.box(0, height - 0.68, 0, span, 0.29, depth, foot);
  a.box(0, height - 0.52, 0, span, 0.15, depth + 0.05, cap);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * span;
    a.box(
      x,
      height - 0.27,
      0,
      (span / n) * 0.55,
      0.48,
      depth * 0.92,
      shade(block, i % 3 === 0 ? 1.09 : 0.98),
    );
    a.box(x, height - 0.065, 0, (span / n) * 0.61, 0.13, depth, cap);
  }
}

export function curtainWall(a: Sculpt, f: Feature, season: Season) {
  const { w, d, height: h } = f;
  const { block, trim, foot } = stone(season);
  a.box(0, (h - 4.6) / 2, 0, w * 2 - 0.18, h + 3.4, d * 1.36, block);
  a.box(0, -1.7, 0, w * 2 - 0.12, 4.24, d * 1.6, foot);
  const bays = Math.ceil(w / 2.9);
  for (let j = 0; j <= bays; j++) {
    const x = ((2 * j) / bays - 1) * (w - 0.56);
    a.box(x, -0.95, 0, 0.92, 6.06, d * 2, foot);
    a.box(x, 2.08, 0, 1.03, 0.26, d * 1.99, season === 'winter' ? snow : trim);
    if (j === bays) continue;
    // Small areas of exposed masonry on both faces.
    const centre = x + (w - 0.56) / bays;
    for (let k = 0; k < 4; k++) {
      const px = centre + Math.sin(k * 2 + j * 23) * 1.08;
      a.box(
        px,
        0.64 + k * 0.43,
        0,
        0.73 + (k % 2) * 0.36,
        0.32,
        d * 1.38,
        shade(block, (k + j) % 2 ? 0.86 : 1.12),
      );
    }
  }
  parapet(a, 2 * w, h, season, d * 1.5);
}

function gate(a: Sculpt, z: number, season: Season) {
  const { trim, foot } = stone(season);
  const wood = season === 'desert' ? 0x255659 : 0x713d2d;
  a.box(0, 1.83, z, 4.22, 3.87, 0.43, trim);
  a.box(0, 1.62, z + 0.24, 3.32, 3.49, 0.12, iron);
  for (let k = -3; k <= 3; k++) {
    const h = 3.87 - k * k * 0.094;
    a.box(k * 0.41, h / 2 - 0.16, z + 0.33, 0.38, h, 0.14, shade(wood, k % 2 ? 0.91 : 1.1));
  }
  for (const s of [-1, 1]) {
    a.box(s * 1.82, 1.42, z + 0.24, 0.54, 3.18, 0.36, foot);
    for (const y of [0.55, 2.45]) a.box(s * 0.8, y, z + 0.42, 1.27, 0.16, 0.15, iron);
    a.box(s * 0.29, 1.45, z + 0.47, 0.2, 0.26, 0.16, bronze);
  }
  for (let n = -4; n <= 4; n++) {
    const theta = n * 0.34;
    a.box(
      1.74 * Math.sin(theta),
      2.67 + 1.35 * Math.cos(theta),
      z + 0.33,
      0.61,
      n ? 0.59 : 0.91,
      0.55,
      !n ? bronze : n % 2 ? trim : shade(trim, 0.85),
      -theta,
    );
  }
}

function dome(a: Sculpt, r: number, color: number) {
  a.cone(0, 0, 0, r, r * 0.83, r * 0.48, 10, color);
  a.cone(0, r * 0.47, 0, r * 0.84, r * 0.41, r * 0.34, 10, shade(color, 1.12));
  a.cone(0, r * 0.81, 0, r * 0.43, 0, r * 0.14, 10, shade(color, 1.14));
  a.cone(0, r * 0.89, 0, r * 0.1, 0, r * 0.39, 6, bronze);
}

export function citadel(a: Sculpt, f: Feature, season: Season) {
  const { w, d, height: h } = f;
  const { block, trim, foot, roof } = stone(season);
  const winter = season === 'winter';
  const eaves = h - 2.43;
  const x = w - 1.62,
    z = d - 1.62;
  a.box(0, -1.85, 0, 2 * w - 0.46, 4.82, 2 * d - 0.46, foot);
  a.box(0, 2.35, 0, 2 * w - 0.96, 4.92, 2 * d - 0.96, block);
  a.box(0, 4.79, 0, 2 * x, 0.16, 2 * z, foot);
  for (const s of [-1, 1]) {
    a.local(0, 0, s * (d - 0.76), s === 1 ? 0 : Math.PI, () => parapet(a, 2 * x - 1.2, eaves, season, 0.94));
    a.local(s * (w - 0.73), 0, 0, quarter * s, () => parapet(a, 2 * z - 1.2, eaves, season, 0.94));
    for (const side of [-1, 1]) {
      const tx = s * x,
        tz = side * z;
      const turret = side === -1 && season !== 'desert';
      const height = turret ? h - 2.08 : h;
      a.local(tx, 0, tz, 0, () => {
        a.box(0, (height - 4.6) / 2, 0, 2.91, height + 3.42, 2.91, shade(block, s === side ? 0.94 : 1.04));
        a.box(0, -1.51, 0, 3.19, 5.11, 3.19, foot);
        a.box(0, 1.04, 0, 3.05, 0.24, 3.05, trim);
        a.box(0, height - 1.03, 0, 3.22, 0.33, 3.22, trim);
        a.box(0, height - 0.78, 0, 3.17, 0.21, 3.17, foot);
        for (const t of [2.14, height - 1.82]) {
          a.box(s * 1.462, t, 0, 0.11, 0.86, 0.29, iron);
          a.box(0, t, side * 1.462, 0.29, 0.86, 0.11, iron);
        }
        if (turret) {
          a.cone(0, height - 0.74, 0, 2.28, 0, h - height + 0.74, 4, winter ? snow : roof, quarter / 2);
        } else {
          for (let j = 0; j < 4; j++)
            a.local(0, 0, 0, j * quarter, () => {
              a.box(0, height - 0.65, 1.29, 3.12, 0.26, 0.56, winter ? snow : trim);
              for (const i of [-1, 0])
                a.box(i * 1.13, height - 0.29, 1.21, 0.78, 0.58, 0.78, winter ? snow : block);
            });
        }
      });
      for (const k of [0, 1, 2])
        a.box(
          s * (3.15 + k * 0.43),
          1.53 + k * 0.73,
          side * (d - 0.47),
          0.91,
          0.29,
          0.08,
          shade(block, k === 1 ? 1.17 : 0.83),
        );
    }
  }
  gate(a, d - 0.68, season);
  // Central hall. The front towers frame the gate from the deployment line.
  a.box(0, 5.24, -0.39, 7.02, 1.44, 4.39, shade(block, 1.14));
  for (let i = -2; i <= 2; i++) {
    a.box(i * 1.27, 5.46, 1.82, 0.56, 0.78, 0.16, iron);
    a.box(i * 1.27, 5.46, 1.91, 0.28, 0.54, 0.07, i % 2 ? foot : bronze);
  }
  a.box(0, 5.92, -0.39, 7.21, 0.29, 4.56, winter ? snow : trim);
  if (season === 'desert') {
    a.local(0, 6.01, -0.39, 0, () => dome(a, 1.56, roof));
    for (const s of [-1, 1]) a.local(s * 2.41, 6.01, -0.39, 0, () => dome(a, 0.72, roof));
  } else {
    for (const side of [-1, 1])
      a.box(0, 6.65, -0.39 + side * 1.17, 7.52, 0.29, 2.92, winter ? snow : roof, 0, side * 0.56);
    a.box(0, 7.42, -0.39, 7.6, 0.22, 0.3, winter ? snow : foot);
    for (const s of [-1, 1])
      a.quad(
        [
          [s * 3.51, 5.94, -2.58],
          [s * 3.51, 5.94, 1.8],
          [s * 3.51, 7.39, -0.39],
        ],
        block,
      );
  }
}

// Courses are tapered individually with a narrow lip between them. Large
// blocks of intact casing at the summit stand out from the eroded base.
export function pyramid(a: Sculpt, f: Feature) {
  const { w, d, height: h } = f;
  const courses = 23;
  const pitch = h / courses;
  a.box(0, -0.95, 0, 2 * w, 2, 2 * d, 0xad693d);
  // At Giza only Khafre has a large surviving cap of pale casing.
  const capped = !f.variant || f.variant === 2;
  for (let i = 0; i < (capped ? courses - 5 : courses); i++) {
    const span = w * (1 - i / courses);
    const color = f.variant===3 && i<6 ? [0x955741,0xb26c51,0xad5b43][i%3] :
      [0xd5944a, 0xe3b36d, 0xd9a058, 0xe2a454, 0xd39951][i % 5];
    a.cone(0, pitch * i, 0, span * Math.SQRT2, (span - 0.25) * Math.SQRT2, pitch, 4, color, quarter / 2);
    // A few raised facing stones per course. Use face quads rather than
    // building thousands of individually boxed stones.
    for (let j = 0; j < 4; j++)
      a.local(0, pitch * i, 0, j * quarter, () => {
        const n = Math.min(17, Math.ceil(span / 0.92));
        const step = ((span - 0.44) * 2) / n;
        for (let k = 0; k < n; k++) {
          const x = (k - n / 2) * step + 0.06;
          const offset = 0.031;
          const z = span + offset;
          const tint = shade(color, 0.81 + ((i * 23 + k * 17 + j * 13) % 19) / 54);
          a.quad(
            [
              [x, 0, z],
              [x + step - 0.09, 0, z],
              [x + step - 0.09, pitch * 0.94, z - 0.235],
              [x, pitch * 0.94, z - 0.235],
            ],
            tint,
          );
        }
      });
  }
  if (!capped) return;
  const cap = (w * 5) / courses;
  a.cone(0, 18 * pitch, 0, cap * Math.SQRT2, 0, 5 * pitch, 4, 0xffe8b4, quarter / 2);
  a.cone(0, 18 * pitch, 0, cap * Math.SQRT2 + 0.09, cap * Math.SQRT2 - 0.16, 0.18, 4, 0xeac080, quarter / 2);
}

export function palm(a: Sculpt, x: number, y: number, z: number, height: number, yaw: number) {
  // A swept, jointed trunk and two rings of low-poly, folded fronds.
  a.local(
    x,
    y,
    z,
    yaw,
    () => {
      a.beam(0, -0.36, 0, 0.39, 3.4, 0, 0.44, 0x78452c);
      a.beam(0.39, 3.3, 0, 0.29, 5.75, 0, 0.38, 0x96552f);
      for (let i = 0; i < 6; i++)
        a.box(i < 3 ? 0.08 + i * 0.1 : 0.4 - (i - 3) * 0.035, 0.63 + i * 0.86, 0, 0.49, 0.14, 0.51, 0xb5763a);
      a.cone(0.3, 5.26, 0, 0.24, 0.68, 0.75, 7, 0x7d542b);
      for (let i = 0; i < 13; i++)
        a.local(0.3, 5.86, 0, i * 2.4, () => {
          const r = i < 8 ? 2.67 : 1.83;
          const mid = 0.46 + (i % 4) * 0.12 + (i >= 8 ? 0.51 : 0);
          const tip = i < 8 ? -1.02 + (i % 3) * 0.27 : 0.46 + (i % 3) * 0.27;
          const color = [0x396238, 0x517a2c, 0x688636, 0x2c653f, 0x42733a][i % 5];
          for (const sign of [-1, 1]) {
            const width = sign * (i >= 8 ? 0.39 : 0.49);
            const tint = sign === 1 ? color : shade(color, 1.25);
            a.quad(
              [
                [0, 0, 0],
                [r * 0.54, mid, 0],
                [r * 0.58, mid - 0.28, width],
              ],
              tint,
            );
            a.quad(
              [
                [r * 0.54, mid, 0],
                [r, tip, sign * 0.13],
                [r * 0.58, mid - 0.28, width],
              ],
              tint,
            );
          }
        });
    },
    height / 7,
  );
}

function terrace(a: Sculpt, w: number, d: number, h: number, tint: number) {
  a.box(0, (h - 0.27) / 2, 0, w * 2, h - 0.27, d * 2, tint);
  a.box(0, h - 0.29, 0, w * 2 + 0.16, 0.23, d * 2 + 0.16, 0xf4d9a4);
  a.box(0, h - 0.17, 0, w * 2 - 0.27, 0.1, d * 2 - 0.27, shade(tint, 0.87));
  for (const s of [-1, 1]) {
    a.box(0, h - 0.075, s * (d - 0.14), w * 2, 0.36, 0.28, tint);
    a.box(s * (w - 0.14), h - 0.075, 0, 0.28, 0.36, d * 2 - 0.56, tint);
  }
}
export function desertHouse(a: Sculpt, w: number, d: number, h: number, variant: number) {
  const shadeCloth = [0x206562, 0xa43427, 0x234c64, 0x943922][variant % 4];
  const tint = [0xebc79b, 0xc58256, 0xd8a360, 0xe6b275, 0xf2d6a9][variant % 5];
  const side = variant % 2 === 0 ? -1 : 1;
  const level = h - 2.03,
    width = w - 0.25,
    depth = d - 0.54;
  a.box(0, -1.31, 0, width * 2 + 0.23, 3.6, depth * 2 + 0.25, shade(tint, 0.68));
  terrace(a, width, depth, level, tint);
  for (const sign of [-1, 1]) {
    a.box(0, 1.87, sign * depth, 0.89, 1.12, 0.1, iron);
    a.box(2.8 * sign, 2.01, depth, 0.73, 1.26, 0.09, iron);
    for (const z of [-1.41, 1.41]) {
      a.box(sign * width, 1.84, z, 0.13, 1.29, 0.86, iron);
      a.box(sign * (width + 0.04), 1.23, z, 0.26, 0.12, 1.14, 0xf9ddac);
      a.box(sign * (width + 0.08), 1.95, z + 0.64, 0.11, 1.16, 0.42, shadeCloth);
    }
  }
  a.box(side * 1.39, 1.32, depth, 1.52, 2.65, 0.21, 0x683830);
  a.box(side * 1.39, 1.19, depth + 0.12, 1.19, 2.44, 0.13, shadeCloth);
  a.box(side * 1.39, 0.24, depth + 0.15, 1.98, 0.44, 0.75, 0xcc945a);
  for (let i = 0; i < 7; i++)
    a.box(
      side * 1.39 + (i - 3) * 0.43,
      2.64,
      depth + 0.24,
      0.43,
      0.15,
      0.66,
      i % 2 ? 0xf7e6b9 : shadeCloth,
      0,
      0.24,
    );
  const rooftop = variant % 4;
  if (rooftop === 0) {
    a.local(side * 1.14, level - 0.09, -0.39, 0, () => dome(a, 1.73, 0xffeac6));
  } else {
    const x = -side * (width - 2.18);
    a.local(x, level - 0.16, -0.8, 0, () => terrace(a, 1.98, 1.61, 2.11, shade(tint, 1.12)));
    a.box(x, h - 1.13, 0.83, 1.16, 0.89, 0.1, shadeCloth);
    a.box(-side * (width - 0.2), h - 1.13, -1, 0.11, 1.12, 0.91, iron);
  }
  if (rooftop === 2 || rooftop === 1) {
    for (const i of [0, 1, 2])
      a.cone(side * 2.35, level - 0.15, i * 0.82 - 1, 0.38, 0.25, 0.77 - i * 0.08, 7, 0xad5737);
  }
}

// Two-storey street fronts replace scattered farmsteads in dense quarters.
export function townhouse(a: Sculpt, f: Feature, season: Season, variant: number) {
  const w = f.w - 0.27,
    d = f.d - 0.24;
  const h = f.height - 1.23 + 0.15 * (variant % 3);
  const plaster = [0xdca071, 0xe0c6a6, 0x9d574a, 0xd8b581, 0x9b9780, 0xcca994, 0xab6647][variant % 7];
  const trim = shade(0xf3dab7, variant % 3 ? 0.97 : 0.87);
  const tile = season === 'winter' ? snow : variant % 2 ? 0x914332 : 0x43465c;
  const frame = variant % 3 === 1 ? 0x2a4747 : 0x573b35;
  a.tag = 5;
  a.box(0, (h - 3) / 2, 0, 2 * w, h + 3, d * 2, plaster);
  a.tag = 2;
  a.box(0, -1.39, 0, 2 * w + 0.14, 3.64, d * 2 + 0.13, 0x746668);
  a.tag = 0;
  for (const level of [2.27, h - 0.18]) a.box(0, level, 0, 2 * w + 0.18, 0.21, 2 * d + 0.18, trim);
  for (const s of [-1, 1]) {
    a.local(0, 0, 0, s === 1 ? 0 : Math.PI, () => {
      for (const sign of [-1, 1]) {
        a.box(sign * (w - 0.18), h / 2, d, 0.37, h, 0.22, trim);
        for (const x of [-2.41, 0, 2.41]) {
          if (sign === -1 && x === 0) continue;
          const y = sign === -1 ? 1.35 : 3.25;
          a.box(x, y, d, 1.16, 1.52, 0.13, frame);
          a.box(x, y, d + 0.07, 0.82, 1.22, 0.11, variant % 2 ? 0xffc26d : 0x775544);
          a.box(x, y, d + 0.14, 0.1, 1.27, 0.09, frame);
          a.box(x, y + 0.13, d + 0.14, 0.86, 0.08, 0.09, frame);
          a.box(x, y - 0.76, d + 0.05, 1.42, 0.18, 0.29, trim);
        }
      }
      a.box(0, 1.04, d, 1.47, 2.32, 0.15, iron);
      a.box(0, 0.96, d + 0.11, 1.16, 2.03, 0.1, frame);
      a.box(0, 1.01, d + 0.18, 0.08, 2.01, 0.11, iron);
      if (variant % 2) {
        a.box(0, 2.5, d + 0.07, 2.12, 0.16, 0.37, frame);
        for (let i = -2; i <= 2; i++)
          a.box(i * 0.41, 2.38, d + 0.16, 0.4, 0.39, 0.17, i % 2 ? 0xf4d89a : 0x9c3929);
      }
    });
    for (const level of [1.33, 3.32]) {
      for (const i of [-1, 1]) {
        a.box(s * w, level, i * 1.21, 0.12, 1.44, 1.03, frame);
        a.box(s * (w + 0.07), level, i * 1.21, 0.08, 1.15, 0.78, variant % 3 ? 0x775544 : 0xffc26d);
      }
    }
    a.quad(
      [
        [s * w, h, -d],
        [s * w, h, d],
        [s * w, h + 1.21, 0],
      ],
      plaster,
    );
    a.tag = season === 'winter' ? 0 : 3;
    a.box(0, h + 0.51, (s * (d + 0.18)) / 2, 2 * w + 0.45, 0.21, d + 0.44, tile, 0, 0.36 * s);
    a.tag = 0;
    a.box(s * 0.69 * w, h + 0.69, -0.73, 0.71, 2.17, 0.69, 0x894f42);
    a.box(s * 0.69 * w, h + 1.74, -0.73, 0.91, 0.18, 0.85, season === 'winter' ? snow : frame);
  }
  a.box(0, h + 1.14, 0, w * 2 + 0.49, 0.2, 0.32, tile);
}

// Broken faces and scree around a low spine. Each course overlaps its
// neighbours and seats individually on the terrain, even in a steep pass.
export function outcrop(
  a: Sculpt,
  f: Feature,
  season: Season,
  floor: (x: number, z: number) => number,
  rng: () => number,
) {
  const winter = season === 'winter',
    sand = season === 'desert';
  const colors = sand ? [0x864932, 0xb5743c, 0xd29a59] : [0x454354, 0x655f68, 0x847870];
  const n = f.w > 8 ? 5 : 4;
  function ledge(x: number, z: number, rx: number, rz: number, h: number) {
    const y = floor(f.x + x, f.z + z);
    const spin = rng() * 2;
    const points = Array.from({ length: 7 }, (_, i) => {
      const theta = spin + (i * 2 * Math.PI) / 7,
        r = 0.84 + rng() * 0.18;
      return [Math.cos(theta) * r * rx, Math.sin(theta) * r * rz];
    });
    const sway = rng() * 0.46 - 0.23;
    const ring = (size: number, level: number, lean: number) => {
      return points.map(([u, v]): [number, number, number] => [
        f.x + x + u * size + lean * rx,
        y + level + u * sway + v * 0.04,
        f.z + z + v * size,
      ]);
    };
    const lip = 0.24 + rng() * 0.49;
    const rings = [
      ring(1, -Math.max(rx, rz) * 0.85, 0),
      ring(0.97, h * 0.42, 0),
      ring(lip + 0.22, h * 0.81, 0.05),
      ring(lip, h, 0.07),
    ];
    for (let j = 0; j < 7; j++) {
      const k = (j + 1) % 7;
      for (let i = 0; i < 3; i++) {
        const lo = rings[i],
          hi = rings[i + 1];
        const col = i === 2 && winter ? 0xcedbeb : shade(colors[i], 0.84 + rng() * 0.31);
        a.quad([lo[j], hi[j], hi[k], lo[k]], col);
      }
      a.quad(
        [rings[3][k], rings[3][j], [f.x + x, y + h + 0.08, f.z + z]],
        winter ? snow : shade(colors[2], 1.12),
      );
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = -1; j <= 1; j++) {
      const edge = i === 0 || i === n - 1;
      const col = (2 * f.w) / n;
      const x = (i - (n - 1) / 2) * col * 0.88 + (rng() - 0.5) * col * 0.12;
      const z = j * f.d * 0.55 + (rng() - 0.5) * 0.13 * f.d;
      const h = (j === 0 ? 1.02 : 0.67) * f.height * (0.62 + rng() * 0.44) * (edge ? 0.82 : 1);
      ledge(x, z, col * (edge ? 0.67 : 0.81), f.d * (j === 0 ? 0.59 : 0.46), h);
    }
  for (let i = 0; i < 13; i++) {
    const r = 0.31 + rng() * 0.83;
    ledge(
      (rng() * 2 - 1) * (f.w - r),
      (i % 2 ? 1 : -1) * (f.d - r * 0.8),
      r,
      r * 0.84,
      r * (0.69 + rng() * 0.46),
    );
  }
}
