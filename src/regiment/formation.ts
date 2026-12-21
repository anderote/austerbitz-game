import {
  arena,
  clamp,
  dist2,
  Formation,
  fromFrontLeft,
  MAX_FILES,
  order,
  Point,
  room,
  slot,
  SPACING,
} from './world';

// Assign the nearest practical place to each man when re-forming the line.
// Hungarian algorithm, O(n³), run only when a company receives an order.
export function assign(positions: Point[], f: Formation) {
  const n = positions.length;
  const targets = positions.map((_, i) => slot(f, i, n));
  if (n < 2) return targets;
  // For a straight march each man keeps his place. Test the actual feet,
  // since a soldier may still be arriving from an earlier order.
  const dx = positions[0].x - targets[0].x,
    dz = positions[0].z - targets[0].z;
  let unchanged = true,
    x = 0,
    z = 0;
  for (let i = 0; i < n; i++) {
    const a = positions[i].x - targets[i].x,
      b = positions[i].z - targets[i].z;
    if (Math.abs(a - dx) > 1e-8 || Math.abs(b - dz) > 1e-8) unchanged = false;
    x += a;
    z += b;
  }
  if (unchanged) return targets;
  // Centre the ranks and match their spread along each new axis. This
  // keeps the search short even when a wide line becomes a deep square.
  // Scaling opposite sides by k and 1/k preserves every dot product.
  // In |p-t|² only the row and column constants change, so the minimum
  // total squared march distance (including partial ranks) is identical.
  const px = new Float64Array(n),
    pz = new Float64Array(n),
    tx = new Float64Array(n + 1),
    tz = new Float64Array(n + 1);
  const cos = Math.cos(f.angle),
    sin = Math.sin(f.angle);
  let wx = 0,
    wz = 0,
    vx = 0,
    vz = 0;
  for (let i = 0; i < n; i++) {
    const a = positions[i].x - x / n - f.x,
      b = positions[i].z - z / n - f.z;
    const c = targets[i].x - f.x,
      d = targets[i].z - f.z;
    px[i] = a * cos + b * sin;
    pz[i] = b * cos - a * sin;
    tx[i + 1] = c * cos + d * sin;
    tz[i + 1] = d * cos - c * sin;
    wx += px[i] * px[i];
    wz += pz[i] * pz[i];
    vx += tx[i + 1] * tx[i + 1];
    vz += tz[i + 1] * tz[i + 1];
  }
  const scale = (a: number, b: number) => Math.sqrt(Math.sqrt((b + 1) / (a + 1)));
  const sx = scale(wx, vx),
    sz = scale(wz, vz);
  for (let i = 0; i < n; i++) {
    px[i] *= sx;
    pz[i] *= sz;
    tx[i + 1] /= sx;
    tz[i + 1] /= sz;
  }
  const u = new Float64Array(n + 1),
    v = new Float64Array(n + 1);
  const p = new Int32Array(n + 1),
    trail = new Int32Array(n + 1);
  const costs = new Float64Array(n + 1),
    used = new Uint8Array(n + 1);
  for (let i = 1; i <= n; i++) {
    p[0] = i;
    costs.fill(Infinity);
    used.fill(0);
    let j = 0;
    do {
      used[j] = 1;
      const man = p[j],
        mx = px[man - 1],
        mz = pz[man - 1],
        adjustment = u[man];
      let best = Infinity,
        next = 0;
      for (let k = 1; k <= n; k++) {
        if (used[k]) continue;
        const lx = mx - tx[k],
          lz = mz - tz[k];
        const cost = lx * lx + lz * lz - adjustment - v[k];
        if (cost < costs[k]) {
          costs[k] = cost;
          trail[k] = j;
        }
        if (costs[k] < best) {
          best = costs[k];
          next = k;
        }
      }
      for (let k = 0; k <= n; k++) {
        if (used[k]) {
          u[p[k]] += best;
          v[k] -= best;
        } else costs[k] -= best;
      }
      j = next;
    } while (p[j]);
    do {
      const prev = trail[j];
      p[j] = p[prev];
      j = prev;
    } while (j !== 0);
  }
  const result: Point[] = [];
  for (let j = 1; j <= n; j++) result[p[j] - 1] = targets[j - 1];
  return result;
}

export type Move = { id: number; to: Formation; anchor?: Point };
type Band = { id: number; order: Formation; men?: unknown[] };
export function orders(group: Band[], start: Point, end?: Point, map = 0): Move[] {
  if (!group.length) return [];
  if (group.length === 1) {
    const squad = group[0];
    return [
      {
        id: squad.id,
        to: order(start, squad.order, end, squad.men?.length, map),
        ...(end ? { anchor: start } : {}),
      },
    ];
  }
  if (end && dist2(start, end) > 0.0001) return frontage(group, start, end, map);
  // Move the group as one body. Clamping companies independently would pile
  // them up at the edges of the battlefield.
  const center = group.reduce(
    (p, s) => ({ x: p.x + s.order.x / group.length, z: p.z + s.order.z / group.length }),
    { x: 0, z: 0 },
  );
  const bounds = group.map((s) => room(s.order, s.men?.length, map));
  const dx = clamp(
    start.x - center.x,
    Math.max(...bounds.map((r, i) => r.left - group[i].order.x)),
    Math.min(...bounds.map((r, i) => r.right - group[i].order.x)),
  );
  const dz = clamp(
    start.z - center.z,
    Math.max(...bounds.map((r, i) => r.front - group[i].order.z)),
    Math.min(...bounds.map((r, i) => r.rear - group[i].order.z)),
  );
  return group.map((s) => ({
    id: s.id,
    to: order({ x: s.order.x + dx, z: s.order.z + dz }, s.order, undefined, s.men?.length, map),
  }));
}

// Pick a shared number of ranks. A depleted company gets fewer files,
// leaving every first rank level and the last short rank centred.
function frontage(group: Band[], start: Point, end: Point, map: number): Move[] {
  const length = Math.hypot(end.x - start.x, end.z - start.z);
  const ux = (end.x - start.x) / length,
    uz = (end.z - start.z) / length;
  const angle = Math.atan2(uz, ux);
  const sorted = group
    .slice()
    .sort((a, b) => (a.order.x - b.order.x) * ux + (a.order.z - b.order.z) * uz || a.id - b.id);
  const counts = sorted.map((s) => Math.max(1, s.men?.length ?? 20));
  const limits = arena(map);
  const spacing = sorted.map((s) => s.order.spread ?? 1);
  const maxSpan = Math.min(
    (limits.right - limits.left - 1) / Math.abs(ux || 0.00001),
    (limits.rear - limits.front - 1) / Math.abs(uz || 0.00001),
  );
  const span = Math.min(maxSpan, length);
  const line = sorted.map((_, i) => i).filter((i) => spacing[i] === 1);
  const cohort = line.length >= 2 ? line : sorted.map((_, i) => i);
  const average = cohort.reduce((s, i) => s + counts[i], 0) / cohort.length;
  const desired = span / sorted.length;
  let best = Infinity,
    layouts: Formation[] = [];
  // The outside files sit at the ends. Only the gaps *between* units
  // stretch. No gap or rounding error may travel back to the anchor.
  const interval = spacing.slice(1).map((p, i) => 0.64 + (spacing[i] + p) * 0.5 * SPACING);
  const gaps = interval.reduce((a, b) => a + b, 0);
  for (let rows = 1; rows <= Math.max(...counts); rows++) {
    const files = counts.map((n, i) => {
      const ranks = cohort.includes(i) ? rows : Math.max(1, Math.round((rows * n * spacing[i]) / average));
      return clamp(Math.ceil(n / ranks), 1, MAX_FILES);
    });
    const depths = counts.map((n, i) => Math.ceil(n / files[i]));
    const w = files.map((f, i) => (Math.min(f, counts[i]) - 1) * SPACING * spacing[i]);
    const occupied = w.reduce((sum, front) => sum + front, gaps);
    // Use the spare interval between companies before adding a full rank.
    // The closest two files always retain at least normal soldier spacing.
    const gap = Math.max(-0.64, (span - occupied) / (group.length - 1));
    let cursor = 0;
    let left = -Infinity,
      right = Infinity,
      front = -Infinity,
      rear = Infinity;
    const centres = w.map((width, i) => {
      const f = fromFrontLeft(
        { x: start.x + ux * cursor, z: start.z + uz * cursor },
        angle,
        files[i],
        counts[i],
        sorted[i].order.spread,
      );
      cursor += width + (interval[i] ?? 0) + gap;
      const r = room(f, counts[i], map);
      left = Math.max(left, r.left - f.x);
      right = Math.min(right, r.right - f.x);
      front = Math.max(front, r.front - f.z);
      rear = Math.min(rear, r.rear - f.z);
      return f;
    });
    if (left > right || front > rear) continue;
    const rankError = cohort.reduce((n, i) => n + Math.abs(depths[i] - rows), 0);
    const overflow = occupied - span;
    const dx = clamp(0, left, right),
      dz = clamp(0, front, rear);
    // A short drag explicitly requests columns. Across unequal companies,
    // avoid adding extra files merely to equalise the lengths of their tails.
    const narrow = span < gaps + 4 * SPACING * group.length;
    const score =
      (narrow ? 0.02 : 4) * Math.hypot(dx, dz) +
      Math.abs(overflow) * (overflow > 0 ? 2 : 1) +
      rankError * (narrow ? 0.001 : Math.max(8, desired * 1.6));
    if (score < best) {
      best = score;
      layouts = centres.map((f) => ({ ...f, x: f.x + dx, z: f.z + dz }));
    }
  }
  // At the very narrowest edge an oversized group may need to reform.
  return sorted.map(({ id, order: prior, men }, i) => ({
    id,
    ...(i === 0 ? { anchor: start } : {}),
    to:
      layouts[i] ??
      order(
        start,
        { ...prior, angle, files: Math.max(5, Math.ceil(Math.sqrt(men?.length ?? 20))) },
        undefined,
        men?.length,
        map,
      ),
  }));
}
