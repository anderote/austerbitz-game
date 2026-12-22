import { seaLevel, type Coast, type Shore, type Pond, type Bay } from './coast';
import { frigate } from './fleet';
import type { Sculpt } from './mesh';
import { randomStream } from './world';
import { country } from './geography';

type Pen = CanvasRenderingContext2D;
type Ensign = NonNullable<NonNullable<Bay['ships']>[number][4]>;
const flags: Record<Ensign, [number, number, number]> = {
  navy: [0xab2529, 0xa82e2e, 0xb62d28],
  russian: [0xeee9d3, 0x304782, 0xaf3128],
  ottoman: [0xb62d27, 0xba3026, 0xb62d27],
  spanish: [0xb22d20, 0xeebe3c, 0xae2c23],
};

function coastline(p: Pen, s: Shore, extent: number, off = 0) {
  p.beginPath();
  p.moveTo(s.at(-extent, off), -extent);
  for (let z = s.from; z <= s.to; z += 0.5) p.lineTo(s.at(z, off), z);
  p.lineTo(s.at(extent, off), extent);
}
function sea(p: Pen, s: Shore, extent: number, off = 0) {
  coastline(p, s, extent, off);
  p.lineTo(extent * s.side, extent);
  p.lineTo(extent * s.side, -extent);
  p.closePath();
}
function stroke(p: Pen, width: number, c: string) {
  p.lineWidth = width;
  p.strokeStyle = c;
  p.stroke();
}

// This is baked once in the same texture as the plough marks and roads.
function millpond(p: Pen, pond: Pond, paper?: boolean, random = Math.random, winter = false) {
  p.save();
  p.beginPath();
  p.moveTo(pond.at(pond.front, 0), pond.front);
  for (let z = pond.front; z <= pond.rear; z += 0.5) p.lineTo(pond.at(z, 0), z);
  for (let z = pond.rear; z >= pond.front; z -= 0.5) p.lineTo(pond.at(z, 1), z);
  p.closePath();
  p.lineJoin = 'round';
  if (paper === undefined) {
    stroke(p, 4.8, winter ? '#8f928759' : '#58643682');
    stroke(p, 2.2, winter ? '#c8ccbd' : '#76754d');
    stroke(p, 1, winter ? '#dadcd2' : '#776741');
  }
  p.fillStyle = paper === undefined ? (winter ? '#465d6b' : '#35585a') : paper ? '#8ab9bb' : '#417f9d';
  p.fill();
  p.clip();
  if (paper === undefined) {
    stroke(p, 12, winter ? '#48606d' : '#3d6057');
    stroke(p, 5, winter ? '#64777e' : '#56705a');
    stroke(p, 1.7, winter ? '#acb9c0' : '#75805c');
    for (let i = pond.front; i < pond.rear; i += 0.25) {
      const a = pond.at(i, 0),
        d = pond.at(i, 1) - a;
      p.fillStyle = random() < 0.68 ? '#c3eadd57' : '#cce6e176';
      p.fillRect(a + random() * d, i, random() * 2.14 + 0.23, 0.061 + random() * 0.093);
    }
    p.globalCompositeOperation = 'destination-out';
    p.fillStyle = 'rgba(0,0,0,.4)';
    p.fillRect(pond.left - 1, pond.front - 1, pond.right - pond.left + 2, pond.rear - pond.front + 2);
  } else stroke(p, paper ? 0.75 : 2, paper ? '#daeee0' : '#87c4d3');
  p.restore();
}

// Reserve alpha below 0.8 for open water. It keeps ripples off the land
// without another per-frame texture lookup or a transparent water mesh.
export function seaColour(p: Pen, coast: Coast, extent: number, map: number) {
  const random = randomStream(8137 + map * 158);
  for (const pond of coast.ponds) millpond(p, pond, undefined, random, country(map)?.season === 'winter');
  for (const s of coast.shores) {
    p.save();
    p.lineJoin = 'round';
    const quay = s.bay.quay;
    if (!quay) {
      coastline(p, s, extent);
      stroke(p, 15, s.bay.silt ? '#70813c' : '#d5bb7969');
      stroke(p, 10, '#dfc995a6');
      stroke(p, 5, '#eed5a1');
      for (let i = 0; i < 910; i++) {
        const z = s.from + (s.to - s.from) * random();
        const d = 3 * random();
        p.fillStyle = random() < 0.46 ? '#8d724e69' : '#fff2bf9e';
        p.fillRect(s.at(z, -d), z, 0.12 + random() * 0.27, 0.16 + random() * 0.31);
      }
    }
    sea(p, s, extent);
    p.fillStyle = s.bay.silt ? '#426864' : '#286c82';
    p.fill();
    p.clip();
    coastline(p, s, extent);
    for (const [n, c] of [
      [92, '#207993'],
      [62, '#2086a0'],
      [42, '#248e9d'],
      [26, '#319ca1'],
      [14, '#51aeb1'],
      [6, '#7cc6b9'],
    ] as const)
      stroke(p, n, s.bay.silt ? (n > 40 ? '#517d73' : n > 10 ? '#759680' : '#acb481') : c);
    for (let i = 0; i < 10500; i++) {
      const z = extent * (random() * 2 - 1);
      const d = (extent - s.width(z)) * random();
      p.fillStyle = random() < 0.35 ? '#1c485d4a' : random() < 0.22 ? '#fcffd49a' : '#c3f1dc4e';
      const x = s.at(z, d);
      p.fillRect(x, z, 0.31 + random() ** 2 * 2.1, 0.12 + random() * 0.22);
    }
    if (!quay && !s.bay.silt)
      for (let i = 0; i < 3; i++) {
        p.beginPath();
        for (let z = s.from; z < s.to; z += 0.33) {
          const x = s.at(z, 0.41 + i * 1.92 + Math.sin(0.326 * z + i) * 0.36 + random() * 0.42);
          if (i && random() > 0.83) p.moveTo(x, z);
          else p.lineTo(x, z);
        }
        stroke(p, i ? 0.29 : 0.71, i ? '#e7ffef9e' : '#edf9e5');
      }
    p.globalCompositeOperation = 'destination-out';
    p.fillStyle = 'rgba(0,0,0,.44)';
    p.fillRect(-extent, -extent, 2 * extent, 2 * extent);
    p.restore();
    if (quay) {
      coastline(p, s, extent, -0.55);
      stroke(p, 1.85, '#735e47');
      stroke(p, 1.3, '#e1ce9e');
    }
  }
}

export function seaChart(p: Pen, coast: Coast, paper: boolean) {
  p.save();
  for (const pond of coast.ponds) millpond(p, pond, paper);
  for (const s of coast.shores) {
    p.save();
    const e = s.edge + 510;
    sea(p, s, e);
    p.fillStyle = paper ? '#8ab9bb' : '#417f9d';
    p.fill();
    p.clip();
    for (const d of paper ? [0.6, 1.8, 3.5, 6.4, 11, 17] : [1.8]) {
      coastline(p, s, e, d);
      stroke(p, paper ? 0.38 : 2, paper ? '#daeee0' : '#87c4d3');
    }
    for (const [z, d, ratio, angle] of s.bay.ships ?? []) {
      p.save();
      p.translate(s.at(z, d), z);
      p.rotate(-angle);
      p.scale(ratio, ratio);
      p.fillStyle = paper ? '#384d53' : '#ede3c2';
      p.beginPath();
      p.moveTo(-13, -2.7);
      p.lineTo(5, -3.7);
      p.lineTo(14, 0);
      p.lineTo(5, 3.7);
      p.lineTo(-13, 2.7);
      p.fill();
      if (paper) for (const x of [-8, -1, 6]) p.fillRect(x, -5, 0.8, 10);
      p.restore();
    }
    p.restore();
  }
  p.restore();
}

export function launch(a: Sculpt, loaded = false) {
  const oak = 0x855030,
    tar = 0x49352e;
  const ribs = [
    [-4.95, 0.11, 0.34],
    [-3.73, 1.05, 0.13],
    [-1.71, 1.25, 0],
    [1.57, 1.25, 0],
    [3.81, 1.02, 0.17],
    [5.01, 0.1, 0.58],
  ];
  for (let i = 1; i < ribs.length; i++) {
    const [x, r, y] = ribs[i - 1],
      [u, w, v] = ribs[i];
    for (const side of [-1, 1]) {
      a.quad(
        [
          [x, -0.1, 0],
          [x, -0.1, r * 0.88 * side],
          [u, -0.1, w * 0.88 * side],
          [u, -0.1, 0],
        ],
        tar,
      );
      a.quad(
        [
          [x, -0.16, r * 0.81 * side],
          [x, y + 0.63, r * side],
          [u, v + 0.63, w * side],
          [u, -0.16, w * 0.81 * side],
        ],
        i % 2 ? oak : 0x975a37,
      );
      a.beam(x, y + 0.63, r * side, u, v + 0.63, w * side, 0.14, tar);
      a.beam(x, y + 0.46, r * side, u, v + 0.46, w * side, 0.086, 0xeac886);
    }
  }
  for (let i = -3; i <= 3; i++) {
    a.box(i, 0.13, 0, 0.97, 0.26, 1.93, 0xb47d49);
    if (i % 2 === 0) continue;
    a.box(i, 0.51, 0, 0.35, 0.13, 2, 0xdfad6a);
    for (const side of [-1, 1])
      a.beam(i - 0.31, 0.69, side * 0.87, i + 0.85, 0.05, side * 2.42, 0.1, 0x814928);
  }
  if (loaded)
    for (let j = -1; j <= 1; j++) {
      a.box(j, 0.62, 0, 0.85, 0.7, 1.53, 0xbd8750);
      for (const sign of [-1, 1]) a.box(j + 0.28 * sign, 0.62, 0, 0.08, 0.73, 1.56, tar);
    }
}

export function moorings(a: Sculpt, coast: Coast, winter = false) {
  // Broken clumps of reeds, not a wall around the water. They remain
  // inside the waterline so there is no hidden obstruction on either bank.
  for (const pond of coast.ponds) {
    const r = randomStream(94 + Math.abs(pond.front) * 3);
    for (const side of [0, 1] as const) {
      for (let z = pond.front + 1; z < pond.rear - 3; z += 2.5 + r() * 9.2) {
        const n = 3 + Math.floor(r() * 13);
        for (let i = 0; i < n; i++) {
          const u = z + r() * 2.9;
          if (pond.at(u, 1) - pond.at(u, 0) < 3.5) continue;
          const x = pond.at(u, side) + (side ? -1 : 1) * (0.23 + r() * 1.03);
          const h = 0.56 + r() * 1.24;
          a.beam(
            x,
            seaLevel - 0.1,
            u,
            x + 0.42 * r() - 0.21,
            seaLevel + h,
            u + 0.25 * r(),
            0.12,
            winter ? 0x928263 : r() < 0.5 ? 0x58622d : 0x8c872e,
          );
          if (i % 4 === 0) a.box(x, seaLevel + h - 0.14, u, 0.17, 0.48, 0.18, 0x68402a);
        }
      }
    }
  }
  for (const s of coast.shores) {
    for (const [z, d, ratio, angle, ensign] of s.bay.ships ?? []) {
      a.local(
        s.at(z, d),
        seaLevel - 0.07,
        z,
        angle,
        () => frigate(a, false, ensign ? flags[ensign] : [0x273e82, 0xf3e7d4, 0xc02c24], !ensign),
        ratio,
      );
    }
    for (const [i, [z, d, angle]] of (s.bay.boats ?? []).entries())
      a.local(s.at(z, d), seaLevel, z, angle, () => launch(a, i % 3 === 0));
    for (const [berth, z] of (s.bay.jetties ?? []).entries()) {
      // Timber sheers and a working quay, on the water side of the
      // collision line so wagons can still turn along the waterfront.
      const mast = s.at(z, 0.36),
        tip = s.at(z, 5.6),
        lash = 0xe6ca8c;
      const u = z + 6.4;
      a.box(mast, seaLevel + 3.52, u, 0.39, 7.9, 0.44, 0x573320);
      a.beam(mast, seaLevel + 1.91, u, tip, seaLevel + 6.18, u, 0.35, 0x805535);
      a.beam(mast, seaLevel + 7.16, u, tip, seaLevel + 6.18, u, 0.084, lash);
      a.beam(tip, seaLevel + 6.36, u, tip, seaLevel + 3.74, u, 0.081, lash);
      a.box(tip, seaLevel + 3.56, u, 0.23, 0.39, 0.22, 0x433825);
      for (const sign of [-1, 1])
        a.beam(mast, seaLevel + 4.1, u, mast, seaLevel + 0.95, u + sign * 1.61, 0.19, 0x8d5935);
      if (berth === 2) {
        a.box(tip, seaLevel + 2.65, u, 1.61, 1.42, 1.43, 0x925732);
        for (const side of [-1, 1]) a.box(tip + 0.61 * side, seaLevel + 2.64, u, 0.13, 1.51, 1.45, 0x332922);
      }
      for (let n = 0; n < 4; n++) {
        const v = z - 4 - n * 1.27,
          x = s.at(v, -0.47);
        a.box(x, seaLevel + 1.87, v, 0.97, 0.8, 1.2, n === 1 ? 0xe5cc9f : 0xbb8946);
        a.box(x, seaLevel + 1.87, v, 0.99, 0.86, 0.14, 0x4d3625);
      }
      // The lip of the deck meets the stern. Leave a clear loading lane
      // between the two lines of piles for the stretcher and wagon crews.
      for (let i = 0; i < 12; i++) {
        const x = s.at(z, i * 0.64 - 0.52);
        a.box(x, seaLevel + 0.98, z, 0.627, 0.22, 3.35, i % 3 ? 0x95613c : 0xae7747);
        if (i % 4 === 3)
          for (const sign of [-1, 1]) {
            a.box(x, seaLevel + 0.84, z + 1.5 * sign, 0.33, 1.68, 0.33, 0x412a20);
            a.box(x, seaLevel + 1.42, z + 1.5 * sign, 0.37, 0.27, 0.37, 0xe6cb94);
          }
      }
    }
    if (s.bay.quay)
      for (let z = s.from; z < s.to; z += 1.5) {
        const x = s.at(z, -0.55),
          xx = s.at(z + 1.5, -0.55);
        a.beam(x, seaLevel + 0.44, z, xx, seaLevel + 0.44, z + 1.5, 1.13, 0x877563);
        a.beam(x, seaLevel + 1, z, xx, seaLevel + 1, z + 1.5, 1.04, 0xb6a17e);
        if ((z - s.from) % 6 === 0 && !s.bay.jetties?.some((q) => Math.abs(q - z) < 2))
          a.box(x, seaLevel + 1.72, z, 0.55, 0.85, 0.51, 0x332f29);
      }
  }
}

// Wignacourt's thick tower at the tip of the peninsula. A battered
// limestone base, raised entrance and four projecting corner turrets.
export function coastalTower(a: Sculpt, w: number, d: number, h: number) {
  const stone = 0xd1a66e,
    light = 0xe7c587,
    shadow = 0x916446,
    slit = 0x392823;
  a.box(0, h * 0.4, 0, w * 1.61, h * 1.2, d * 1.71, stone);
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.047;
    a.box(0, i * 1.16 - 0.34, 0, w * 1.88 * k, 1.29, d * 1.94 * k, i === 0 ? shadow : stone);
  }
  for (const y of [4.04, h - 0.92, h - 0.26]) a.box(0, y, 0, w * 1.74, 0.24, d * 1.85, light);
  a.box(0, h - 0.035, 0, w * 1.51, 0.15, d * 1.64, 0x917649);
  for (const i of [-1, 1]) {
    a.box(w * 0.805 * i, h + 0.29, 0, 0.64, 1.12, d * 1.83, stone);
    a.box(0, h + 0.29, d * 0.833 * i, w * 1.71, 1.12, 0.59, stone);
    for (let n = -2; n <= 2; n++) {
      a.box(w * 0.817 * i, h - 2.16, 1.19 * n, 0.25, 1.23, 0.23, slit);
      a.box(w * 0.817 * i, h - 1.47, 1.19 * n, 0.34, 0.16, 0.54, light);
      a.box(1.92 * n, h - 2.32, d * 0.854 * i, 0.49, 1.43, 0.16, slit);
      a.box(1.92 * n, h - 1.49, d * 0.89 * i, 1.13, 0.25, 0.32, light);
    }
    for (const j of [-1, 1]) {
      const x = w * 0.765 * i,
        z = d * 0.758 * j;
      a.box(x, h * 0.43, z, 2.94, h * 1.46, 2.58, stone);
      a.box(x, h + 0.2, z, 3.27, 0.22, 2.9, light);
      a.box(x, h + 1.32, z, 3.31, 0.19, 2.8, light);
      a.box(x, h - 0.43, z + 1.32 * j, 0.32, 1.04, 0.16, slit);
      a.box(x + 1.47 * i, h - 0.66, z, 0.18, 0.98, 0.31, slit);
    }
  }
  a.box(0, 4.66, d * 0.879, 2.13, 2.77, 0.51, light);
  a.box(0, 4.61, d * 0.94, 1.47, 2.32, 0.37, slit);
  for (let i = 0; i < 9; i++) a.box(-3.72 + i * 0.47, i * 0.41 - 0.39, d * 1.09, 1.08, 0.49, 1.72, 0xa67c52);
  a.beam(0, h, 0, 0, h + 6, 0, 0.16, 0x4e3a28);
  a.box(1.4, h + 4.9, 0, 2.8, 1.9, 0.14, 0xb11d19);
  a.box(1.05, h + 4.9, 0, 0.49, 1.94, 0.19, 0xf7f0d2);
  a.box(1.4, h + 4.9, 0, 2.8, 0.44, 0.19, 0xf7f0d2);
}
