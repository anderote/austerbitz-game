import type { FieldOrders } from './field-orders';
import { approachRoad } from './opening-lines';
import type { Station } from './orders-book';
import type { Point } from './world';

export type Approach = Point & { side: -1 | 1; label: string };
// Show broad approaches, never formation strengths or exact arrival times.
// Sample the same road mouths used when the column is released.
export function entryRoads(o: FieldOrders) {
  const b = o.b;
  const sides: Approach[] = [];
  const add = (site: Station | Point, side: -1 | 1, label = 'Flank road') => {
    const p = approachRoad(b, typeof site === 'string' ? o.sites[site] : site, side)(0, 0);
    if (!sides.some((u) => u.side === side && Math.abs(u.z - p.z) < 23)) sides.push({ ...p, side, label });
  };
  switch (o.script.engagement) {
    case 'parley':
      add('upper', -1, 'Old Helder road');
      break;
    case 'ridge':
      add('gate', 1, 'Prussian approach');
      break;
    case 'causeway':
      add('line', 1);
      add('line', -1);
      break;
    case 'escape':
      add('line', -1);
      add('road', 1);
      break;
    case 'camp':
      add({ x: 0, z: -56 }, 1);
      add({ x: 0, z: -56 }, -1);
      break;
    case 'defence':
      add({ x: 0, z: -55 }, o.number % 2 ? 1 : -1);
      break;
  }
  if (o.movements) {
    if (o.number === 105) add('west', -1, 'Cavalry approach');
    if (o.number === 113) {
      add('ford', -1);
      add('bridge', 1);
    }
  }
  return { front: o.script.engagement !== 'parley', sides };
}
