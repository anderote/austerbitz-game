import { type Feature, country } from './geography';
import { Surface } from './district';
import { fork, randomStream, road, water } from './world';

export type Tree = { x: number; z: number; h: number; j: number; trunk: number };

// Keep the same trunk positions for independent simulations and the scene.
// Extra details on a single roof must never move every tree beyond it.
export function groveTrees(f: Feature, map: number) {
  const site = country(map);
  const { x, z, w, d } = f,
    local = site.district;
  const planted = !!(site.march || local);
  const orchard = f.finish === 'orchard';
  const rng = randomStream(Math.imul(Math.round(x * 18), 65537) ^ Math.imul(Math.round(z * 17), 937) ^ map);
  if(f.finish==='avenue')
    return [{x,z,h:5.65+rng()*.64,j:1,trunk: Math.round(x*100)*131072+Math.round(z*100)}];
  const cols = planted ? Math.max(2, Math.ceil(w / 2.44)) : 5;
  const rows = planted ? Math.max(2, Math.ceil(d / 2.65)) : 2;
  const result: Tree[] = [];
  for (let j = 0; j < cols * rows; j++) {
    const u =
      x +
      (planted
        ? ((((j % cols) + 0.5) / cols) * 2 - 1) * w + (rng() - 0.5) * (orchard ? 0.3 : 2.4)
        : ((j % 5) - 2) * w * 0.43 + rng() - 0.5);
    const v =
      z +
      (planted
        ? (((Math.floor(j / cols) + 0.5) / rows) * 2 - 1) * d + (rng() - 0.5) * (orchard ? 0.3 : 2.4)
        : ((j < 5 ? -1 : 1) * 0.53 + rng() * 0.22) * d);
    if (
      local &&
      (Math.abs(u - road(v, map)) < 2.6 ||
        Math.abs(u - fork(v, map, u < 0 ? -1 : 1)) < 1.85 ||
        local.surfaceAt(u, v) >= Surface.Lane ||
        water(u, v, map))
    )
      continue;
    const h = orchard ? 2.95 + 1.52 * rng() : 3.5 + 3.5 * rng();
    result.push({ x: u, z: v, h, j, trunk: Math.round(u * 100) * 131072 + Math.round(v * 100) });
  }
  return result;
}
