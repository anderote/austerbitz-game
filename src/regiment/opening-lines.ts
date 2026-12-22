import type { Appearance, Battle } from './battle';
import { roadGate } from './carriageways';
import type { FieldOrders } from './field-orders';
import type { Detachment } from './columns';
import { arena, clamp, type Point } from './world';

// The first line may be in position before the fight. Later detachments
// enter at the end of a road. Rotate their files across the lane so they
// cannot materialise on top of a company that has reached the original post.
export function approachRoad(b: Pick<Battle, 'map' | 'roads'>, post: Point, wing = 0) {
  const { right, front } = arena(b.map);
  const gate = roadGate(b.roads, post, wing === 0 ? 'front' : wing < 0 ? 'left' : 'right');
  const x = wing ? Math.sign(wing) * right : clamp(gate.x, -right + 16, right - 16);
  const z = wing ? clamp(gate.z, front + 16, -18) : front;
  return (file: number, row: number): Point => {
    const depth = .5 + row * 1.29;
    return wing
      ? { x: x - Math.sign(wing) * depth, z: z + Math.sign(wing) * file }
      : { x: x + file, z: z + depth };
  };
}

// Move whole formations from the opening echelon. Preserve the existing
// total, leaders, standards, scheduled reserves and normal navigation.
export function stageWave(o: FieldOrders, entries: Appearance[]) {
  const kind = o.script.engagement;
  const b = o.b;
  if (
    !kind ||
    (b.wave > 1 && kind !== 'camp' && kind !== 'defence' && kind !== 'heights' && kind !== 'breakout')
  )
    return;
  const { right, front } = arena(b.map);
  const sites = o.sites;
  const side = o.number % 2 ? 1 : -1;
  const posts: (Point & { delay?: number })[] = [];
  switch (kind) {
    case 'ambush':
    case 'colours':
      posts.push(o.marks[0]);
      break;
    case 'breakout':
      if (b.wave === 1) for (const p of o.marks) posts.push({ x: p.x, z: p.z - 12 });
      else if (o.rallying) posts.push({ x: sites.seat.x * 0.54, z: sites.seat.z - 15 });
      else posts.push({ x: 0, z: front * 0.54 });
      break;
    case 'wings':
      for (const p of [sites.west, sites.east]) posts.push({ x: p.x, z: p.z - 34 });
      break;
    case 'heights':
      posts.push({
        x: b.wave === 1 ? sites.crest.x : side * right * 0.48,
        z: sites.crest.z - (b.wave === 1 ? 39 : 59),
      });
      break;
    case 'assault':
      for (const m of o.marks) if (!m.goal && !m.waypost && m.z < -20) posts.push(m);
      if (!posts.length) posts.push(sites.upper);
      break;
    case 'camp': {
      const wing = (b.wave % 2 ? 1 : -1) * side;
      posts.push(
        { x: wing * right * 0.75, z: -41 },
        { x: -wing * right * 0.72, z: -56, delay: 14 },
        { x: 0, z: front * 0.6, delay: 25 },
      );
      break;
    }
    case 'defence':
      if (b.wave === 1)
        posts.push(
          { x: sites.west.x, z: -63 },
          { x: sites.east.x, z: -63 },
          { x: side * right * 0.78, z: -55, delay: 18 },
        );
      else posts.push({ x: side * right * 0.83, z: -42 }, { x: side * right * 0.83, z: -78 });
      break;
    case 'withdrawal':
      posts.push({ x: side * right * 0.73, z: -53 });
      break;
    case 'relief':
      posts.push({ x: side * right * 0.32, z: -85 }, { x: side * right * 0.59, z: -99 });
      break;
  }
  const entriesByPost = new Map<Point, ReturnType<typeof approachRoad>>();
  const entry = (p: (typeof posts)[number]) => {
    if (b.wave === 1 && !p.delay) return;
    let lane = entriesByPost.get(p);
    if (!lane) {
      lane = approachRoad(b, p, Math.abs(p.x) > right * .42 ? Math.sign(p.x) : 0);
      entriesByPost.set(p, lane);
    }
    return lane;
  };
  const units = new Map<Detachment, (typeof posts)[number]>();
  let dead = 0;
  for (const a of entries) {
    const t = a.troop;
    if (a.time > 3 || a.emerge || a.guard) continue;
    if (!t) {
      // The late retreat has no formed enemies. Send a file of the risen
      // from the side roads while leaving the main horde intact.
      if (
        (kind === 'camp' || kind === 'defence' || kind === 'withdrawal') &&
        a.kind === 'lost' &&
        dead < 64
      ) {
        const p = posts[dead % posts.length];
        const file = ((Math.floor(dead / posts.length) % 12) - 5.5) * 1.38;
        const row = Math.floor(dead / (12 * posts.length));
        const point = entry(p)?.(file, row);
        a.x = point?.x ?? p.x + file;
        a.z = point?.z ?? p.z - row * 1.5;
        a.goal = kind === 'camp' ? Math.sign(p.x || side) * 8 : p.x * 0.4;
        a.time += p.delay ?? 0;
        dead++;
      }
      continue;
    }
    if (t.unit.cavalry || t.unit.flankGuard || t.role === 'crew') continue;
    if (!units.has(t.unit) && units.size < posts.length) units.set(t.unit, posts[units.size]);
    const post = units.get(t.unit);
    if (!post) continue;
    t.unit.axis = undefined;
    t.unit.approach = post.x;
    const column = kind === 'ambush';
    const direction = post.x < 0 ? 1 : -1;
    const point = entry(post)?.(t.flank, t.row);
    const x = column ? post.x - direction * t.row * 1.43 : post.x + t.flank;
    const z = column ? post.z + t.flank : post.z - t.row * 1.43;
    a.x = point?.x ?? clamp(x, -right + 2, right - 2);
    a.z = point?.z ?? clamp(z, front + 2, -20);
    // Attack the two entrances instead of walking past the outer wall.
    a.goal = kind === 'camp' ? Math.sign(post.x || side) * 8 + t.flank * 0.45 : post.x + t.flank;
    a.time = post.delay ?? 0;
  }
}
