import type { District } from './district';
import { Surface } from './district';
import { country, obstruction, wooded } from './geography';
import { palm } from './landmark-art';
import { type Sculpt, shade } from './mesh';
import { mapOffset, scene } from './road';
import { arena, bankWidth, brook, fork, ground, onLake, parcels, randomStream, river, road } from './world';

type Growth = { x: number; z: number; start: number; end: number };
type Shade = (x: number, z: number, w: number, d: number, alpha?: number) => void;

// All additions here are permeable edges to existing roads, crops,
// gardens and brooks. Solid walls and buildings belong in settlements.
export function verges(a: Sculpt, map: number, plan: District, ao: Shade, trees: Growth[]) {
  const { right, left, front } = arena(map);
  const rng = randomStream(3149 + map * 3817),
    winter = plan.season === 'winter';
  const southern = plan.south,
    sand = plan.season === 'desert';
  const cold = winter || (plan.frost && !plan.south);
  const floor = (x: number, z: number) => ground(x, z, map);
  const coast = country(map)?.coast;
  const clear = (x: number, z: number) => {
    if (
      (coast && coast.distance(x, z)<3) ||
      (plan.study?.ships && x>-95 && x<-27 && z>-95 && z<-37) ||
      x < left ||
      x > right ||
      z > -13 ||
      z < front ||
      Math.abs(x - road(z, map)) < 3.6 ||
      Math.abs(x - fork(z, map, x < 0 ? -1 : 1)) < 3.25 ||
      (river(map) && Math.abs(z - brook(x, map)) < bankWidth[map] + 0.9) ||
      onLake(x, z, map) ||
      obstruction(x, z, map, 1.7) ||
      wooded(x, z, map)
    )
      return false;
    return plan.surfaceAt(x, z) < Surface.Stream;
  };
  function tree(x: number, z: number, size: number, tall = false) {
    const y = floor(x, z),
      h = size;
    const start = a.indexCount;
    const dark = cold ? 0x63574e : southern ? 0x634a37 : 0x583c2c;
    if (sand) palm(a, x, y, z, h, rng() * 6.28);
    else {
      const bark = plan.region === 'russian' && rng() < 0.54 ? 0xd3cabc : dark;
      a.cone(x, y - 0.63, z, h * 0.052, h * 0.026, h * 0.95, 5, bark);
      a.tag = 4;
      if (tall && !cold) {
        const colour = southern ? 0x26452e : plan.leaves[0],
          r = h * (southern ? 0.119 : 0.188);
        a.cone(x, y + h * 0.18, z, r * 0.68, r, h * 0.33, 7, colour);
        a.cone(x, y + h * 0.5, z, r, r * 0.63, h * 0.32, 7, shade(colour, 1.25));
        a.cone(x, y + h * 0.815, z, r * 0.64, 0.03, h * 0.25, 7, southern ? 0x43653f : plan.leaves[1]);
      } else
        for (let j = 0; j < 4; j++) {
          const angle = 1.6 * j + 0.5 * rng(),
            radius = h * (0.16 + rng() * 0.15);
          const dx = radius * Math.cos(angle),
            dz = radius * Math.sin(angle),
            top = y + h * (0.52 + j * 0.093);
          a.beam(x, y + h * 0.31, z, x + dx, top, z + dz, h * 0.039, dark);
          if (cold) {
            a.beam(x + dx, top, z + dz, x + 1.39 * dx, top + 0.22 * h, z + 1.4 * dz, 0.094, dark);
            a.beam(x + dx, top, z + dz, x + 0.88 * dx, top + 0.27 * h, z + 0.86 * dz, 0.078, dark);
            a.beam(x + dx, top, z + dz, x + 1.64 * dx, top + 0.07 * h, z + 0.8 * dz, 0.08, dark);
          } else {
            const r = h * (southern ? 0.242 : 0.297);
            const colour = shade(plan.leaves[j === 0 ? 0 : 1], 0.85 + rng() * 0.32);
            a.cone(x + dx, top - r * 0.67, z + dz, r * 0.65, r, r * 0.94, 6, colour, angle);
            a.cone(
              x + dx,
              top + r * 0.25,
              z + dz,
              r,
              r * 0.34,
              r * 0.87,
              6,
              j === 3 ? plan.leaves[2] : shade(colour, 1.2),
              angle,
            );
            if (plan.spring && rng() < 0.33)
              a.cone(x + dx, top + r * 0.77, z + dz, r * 0.65, r * 0.32, r * 0.44, 6, 0xefdfb1, angle);
          }
        }
      a.tag = 0;
    }
    trees.push({ start, end: a.indexCount, x, z });
    ao(x, z, h * 0.44, h * 0.34, 0.47);
  }
  function hedge(x: number, z: number, h: number) {
    const start = a.indexCount;
    const y = floor(x, z),
      colour = cold ? 0x8e7c64 : plan.leaves[rng() < 0.5 ? 0 : 1];
    const r = h * (0.83 + rng() * 0.36);
    a.tag = 4;
    a.cone(x, y - 0.26, z, r, r * 0.78, h * 0.92, 6, shade(colour, 0.79), 0.4);
    a.cone(
      x,
      y + h * 0.9 - 0.26,
      z,
      r * 0.8,
      r * 0.44,
      h * 0.57,
      6,
      cold && !plan.frost ? 0xced3cf : shade(colour, 1.18),
      0.4,
    );
    a.tag = 0;
    trees.push({x,z,start,end:a.indexCount});
    ao(x, z, r * 1.6, r * 1.2, 0.45);
  }
  function reeds(x: number, z: number, n: number) {
    for (let j = 0; j < n; j++) {
      const u = x + rng() * 2 - 1,
        v = z + rng() * 1.5 - 0.75;
      const y = floor(u, v),
        h = 0.45 + rng() * 0.92,
        colour = cold || rng() < 0.55 ? 0xb99755 : 0x6d772d;
      const w = 0.09 + rng() * 0.095;
      a.quad(
        [
          [u - w, y - 0.16, v],
          [u + w, y - 0.16, v],
          [u + 0.61 * (rng() - 0.35), y + h, v + 0.21],
        ],
        colour,
      );
      a.quad(
        [
          [u, y - 0.17, v + w],
          [u, y - 0.17, v - w],
          [u + 0.1, y + h * 0.87, v + 0.21],
        ],
        shade(colour, 0.79),
      );
    }
  }
  // The same parcel boundaries used by the plough and movement cost.
  // Break a hedge at a gate, ditch, crossroads, or a stretch of common.
  const edges = parcels[map - mapOffset];
  if (!plan.urban && !sand)
    edges.edges(left + 4, right - 4, front + 7, -18, (x, z, r, c) => {
      const k = Math.imul(r * 277 + c * 17 + map * 95, 1103515245) >>> 0;
      const pattern = (k >> 11) & 15;
      if (pattern > (plan.region === 'irish' ? 11 : plan.region === 'flemish' ? 8 : 5) || !clear(x, z))
        return;
      const y = floor(x, z);
      if (k % 7 === 2 && x % 14 === 0) tree(x, z, 3.2 + rng() * 3.1, southern);
      if (pattern < 3) {
        if (rng() > 0.18) hedge(x, z, 0.67 + 0.52 * rng());
      } else if (pattern === 3 && !winter) {
        if (x % 8 === 0 && rng() < 0.58) {
          const h = 1.06 + rng() * 0.41;
          a.cone(x, y - 0.14, z, h * 0.88, h * 0.64, h * 0.83, 8, 0xbb802e);
          a.cone(x, y + h * 0.66, z, h * 0.76, 0.1, h * 0.77, 8, 0xe3b051);
          a.box(x, y + h * 1.41, z, 0.11, 0.88, 0.127, 0x63432b);
          ao(x, z, 1.87, 1.46);
        }
      } else if (x % 2 === 0 && rng() > 0.13 && clear(x + 2, z + edges.tilt * 2)) {
        const start = a.indexCount;
        a.box(x, y + 0.38, z, 0.168, 1.32, 0.162, 0x64492f);
        const v = z + edges.tilt * 2;
        for (const h of [0.43, 0.87])
          a.beam(x, y + h, z, x + 2, floor(x + 2, v) + h, v, 0.106, h > 0.7 && winter ? 0xd6e0dc : 0x806044);
        trees.push({x:x+1,z:(z+v)*.5,start,end:a.indexCount});
      }
    });
  for (const line of plan.streams)
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j],
        len = Math.hypot(u - x, v - z);
      for (let k = 0; k < len; k += 2.1 + rng() * 1.9) {
        const dx = (u - x) / len,
          dz = (v - z) / len;
        const s = (rng() < 0.45 ? -1 : 1) * (2.34 + 1.47 * rng());
        const X = x + k * dx - s * dz,
          Z = z + k * dz + s * dx;
        if (!clear(X, Z)) continue;
        const r = rng();
        if (r < 0.116) tree(X, Z, 3.8 + 3.7 * rng(), r < 0.04);
        else if (r < 0.42) hedge(X, Z, 0.59 + 0.65 * rng());
        else reeds(X, Z, plan.marsh ? 12 : 6);
      }
    }
  if (plan.marsh) {
    for (let j = 0; j < 520; j++) {
      const x = (rng() * 2 - 1) * right,
        z = -16 + (front + 16) * rng();
      if (clear(x, z)) reeds(x, z, 8);
    }
  }
  if (sand && coast) for(const bank of coast.shores) if(bank.bay.silt){
    for(let z=bank.from;z<bank.to;z+=1.53+rng()*1.7){
      const X=bank.at(z,-.79-rng()*1.82);
      if(Math.abs(X)<right && z<1 && z>front+6) reeds(X,z,13);
      for(let n=0;n<2;n++){
        const x=bank.at(z,-3.93-rng()*14);
        if(clear(x,z)&&rng()<.36)tree(x,z,5.43+rng()*3.72);
      }
    }
  }
  if (scene(map)?.name === 'The Pyramids') {
    // Date groves reach the village from irrigated strips beside the river.
    for (const [cx, cz] of [
      [-123, -51],
      [-69, -39],
      [-144, -81],
      [73, -57],
      [48, -72],
      [-181, -98],
    ])
      for (let i = 0; i < 9; i++) {
        const x = cx + (i % 3) * 4.1 + rng() * 2,
          z = cz + Math.floor(i / 3) * 5 + rng() * 2;
        if (clear(x, z)) tree(x, z, 5.7 + 3.3 * rng());
      }
  } else if (plan.pass || plan.region === 'alpine') {
    for (let i = 0; i < 210; i++) {
      const z = front + (Math.abs(front) - 18) * rng(),
        s = i % 2 ? -1 : 1;
      const x = road(z, map) + s * (32 + right * 0.73 * rng());
      if (!clear(x, z)) continue;
      const y = floor(x, z),
        r = 0.47 + rng() * 2.4;
      a.cone(x, y - 1, z, r, r * 0.76, r * 0.77 + 1, 5, 0x6e6563, i);
      a.cone(x, y + r * 0.77, z, r * 0.78, r * 0.39, r * 0.47, 5, winter ? 0xdce5ee : 0x958d79, i);
      ao(x, z, r * 1.45, r * 1.36);
    }
  } else if (plan.blocks) {
    const { streets, crossings } = plan.blocks;
    // Trees in public squares and street lamps at successive corners.
    for (const u of streets)
      for (const v of crossings)
        for (const sign of [-1, 1]) {
          const x = u + sign * 3.63,
            z = v + sign * 3.48;
          if (!clear(x, z)) continue;
          if (rng() < 0.48) tree(x, z, 4.47 + 1.72 * rng(), southern && rng() < 0.6);
          else {
            const y = floor(x, z),
              c = 0x343037;
            a.cone(x, y - 0.34, z, 0.43, 0.26, 1, 5, 0x766458);
            a.box(x, y + 1.93, z, 0.18, 3.24, 0.17, c);
            a.cone(x, y + 3.26, z, 0.18, 0.37, 0.65, 4, 0xfac365, 0.785);
            a.cone(x, y + 3.89, z, 0.53, 0.08, 0.5, 4, c, 0.785);
            ao(x, z, 0.85, 0.85);
          }
        }
  }
  if (!plan.pass && !plan.urban && !sand) {
    // Cypresses, poplars, pollards and scattered roadside trees. Leave
    // regular openings for a column to pass and avoid masking the camp.
    for (let i = 0; i < 4; i++) {
      const start = -29 - rng() * (Math.abs(front) - 75);
      const side = rng() < 0.5 ? -1 : 1;
      const offset = 4.7 + rng() * 2.92;
      for (let j = 0; j < (southern ? 8 : 6); j++) {
        const z = start + j * 5.75,
          x = road(z, map) + side * offset + rng() * 0.86;
        if (z > -18 || !clear(x, z)) continue;
        if (rng() < 0.55) tree(x, z, 4.38 + rng() * 3.65, southern || i % 2 === 1);
        else hedge(x, z, 0.98);
      }
    }
  }
}
