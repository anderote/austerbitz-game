import type { Squad } from './battle';
import { dist2, formationPitch, LINE_GAP, SPACING, type Formation } from './world';

function extent(order: Pick<Formation, 'files' | 'station' | 'spread'>, n: number) {
  const pitch = formationPitch(order);
  return {
    width: ((Math.min(n, order.files) - 1) * SPACING * pitch) / 2,
    depth: ((Math.ceil(n / order.files) - 1) * LINE_GAP * pitch) / 2,
  };
}

// Use the infantry's present centre, not a queued destination across the map.
// Align the front edges even when the companies have different depths.
export function rallyPlaces(s: Squad, line: Squad, horse: boolean) {
  const angle = line.wheel?.angle ?? line.order.angle;
  const facing = { angle, files: s.order.files, spread: s.order.spread };
  const own = extent(facing, s.men.length);
  const other = extent(line.order, line.men.length);
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const at = (side: number, back: number): Formation => ({
    ...facing,
    x: line.at.x + side * cos - back * sin,
    z: line.at.z + side * sin + back * cos,
  });
  const gap = own.width + other.width + 2.5;
  const rear = own.depth + other.depth + 4;
  const flanks = (back: number) =>
    [at(-gap, back), at(gap, back)].sort((a, b) => dist2(s.at, a) - dist2(s.at, b));
  return horse ? [at(0, rear), ...flanks(rear)] : flanks(own.depth - other.depth);
}
