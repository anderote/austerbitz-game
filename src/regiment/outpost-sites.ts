import { arena, onLake, road, water, type Point } from './world';
import { lineLimit } from './deployment';
import { country, obstruction } from './geography';
import { scene } from './road';

// Put optional parties beside the approach, outside the deployment zone.
// Stage.dispatch remains the title and the survey for the old save and
// workshop formats. The tactical plate and the live mission share this pin.
const pin = new Map<number, Point>();
const rendezvous: Partial<Record<string, [number, number]>> = {
  Jemappes: [-42, -30],
  Neerwinden: [-11, -21],
  Smolensk: [-41, -47],
  Dorogobuzh: [47, -65],
  Vyazma: [28, -52],
  Borodino: [5, -66],
  Mozhaisk: [-36, -54],
  Moscow: [27, -44],
  Maloyaroslavets: [-37, -57],
  Medyn: [-31, -84],
  Yelnya: [71, -73],
  Krasny: [-26, -47],
  Orsha: [48, -56],
  Berezina: [-48, -43],
  Lodi: [48, -67],
  Zaragoza: [-60, -72],
  Austerlitz: [35, -66],
  Waterloo: [37, -60],
  Acre: [58, -164],
  Valmy: [-28, -45],
};
export function outpostSite(map: number): Point {
  const stage = scene(map)!;
  const [x, z] = stage.dispatch;
  const f = stage.field;
  if (!f || stage.design) return { x, z };
  const cached = pin.get(map);
  if (cached) return cached;
  const district = country(map)?.district;
  const bounds = arena(map);
  const hand = district?.hand ?? 1;
  const depth = -45 - ((f.id * 17) % 27);
  const point = rendezvous[f.name] ?? [
    Math.max(-83, Math.min(83, Math.round(road(depth, map)) + hand * (13 + ((f.id * 23) % 31)))),
    depth,
  ];
  const eligible = (x: number, z: number) => {
    if (Math.abs(x) > bounds.right - 10 || z < bounds.front + 18 || z > Math.min(lineLimit(map,false,x),lineLimit(map,false,x-6),lineLimit(map,false,x+6)) - 8.5)
      return false;
    if (obstruction(x, z, map, 3) || water(x, z, map, 2) || onLake(x, z, map)) return false;
    for (const d of [-3, 3]) if (onLake(x + d, z, map) || onLake(x, z + d, map)) return false;
    return true;
  };
  for (let radius = 0; radius < 100; radius += 2) {
    const sides = radius ? Math.ceil(radius * 3) : 1;
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides;
      const x = Math.round(point[0] + radius * Math.sin(a));
      const z = Math.round(point[1] - radius * Math.cos(a));
      if (eligible(x, z)) {
        pin.set(map, { x, z });
        return { x, z };
      }
    }
  }
  return { x, z };
}
