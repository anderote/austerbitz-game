import { course, edges, type Dot } from './russian-chart';
import type { Campaign } from './regiment';
import { degrees, russianNames, type Itinerary } from './column';
import { strengthAccount, printed } from './russian-print';

const paces = { steady: 'Steady march', forced: 'Forced march', rest: 'Rest day' };
const loads = {
  balanced: 'Shared wagons',
  patients: 'Wounded first',
  stores: 'Kit first',
  relief: 'Aid to neighbours',
};
export const describeLeg = (leg: Itinerary) =>
  paces[leg.pace] + ' · ' + loads[leg.load] + (leg.coats ? ' · Winter kit issued' : '');

// A frame is a filed return. Never infer a battle from the difference
// between two camps, since the hospital and sick list can move both ways.
export type MarchFrame = {
  moment: 'start' | 'battle' | 'travel' | 'camp';
  index: number;
  heading: string;
  orders?: string;
  detail: string;
  fit: number;
  living: number;
  fallen: number;
  deadOnRoad: number;
  missing: number;
};
export type HaltRecord = {
  ready: number;
  survivors: number;
  battle?: {
    ended: number;
    living: number;
    won: boolean;
    wounded: number;
    returned: number;
    escorted?: number;
  };
  next?: Itinerary & {
    died: number;
    left: number;
    sick: number;
    recovered: number;
    ready: number;
    survivors: number;
  };
};
// No names or save state are needed to animate an archived march.
export function recordedHalts(c: Campaign): HaltRecord[] {
  const { first, last, complete, rows } = strengthAccount(c);
  if (!last || !complete || !first.q) return [];
  return rows.slice(0, last.i + 1).map(({ q, leg, report, ready, survivors }) => ({
    ready: ready!,
    survivors: survivors!,
    battle: q
      ? {
          ended: q.ended,
          living: q.living,
          won: report.won,
          wounded: report.hurt?.length ?? 0,
          returned: report.supply?.returned ?? 0,
          escorted: report.orders?.crossing ? report.orders.saved : undefined,
        }
      : undefined,
    next: leg
      ? {
          pace: leg.pace,
          load: leg.load,
          coats: leg.coats,
          died: leg.died,
          left: leg.left,
          sick: leg.sick,
          recovered: leg.recovered,
          ready: leg.ready,
          survivors: leg.survivors,
        }
      : undefined,
  }));
}
export const marchHistory = (c: Campaign) => traceHalts(recordedHalts(c));
export function traceHalts(records: HaltRecord[]): MarchFrame[] {
  if (!records.length) return [];
  const first = records[0];
  const frames: MarchFrame[] = [];
  let fallen = 0,
    deadOnRoad = 0,
    missing = 0;
  function entry(
    index: number,
    moment: MarchFrame['moment'],
    heading: string,
    detail: string,
    fit: number,
    living: number,
    orders?: string,
  ) {
    frames.push({ index, moment, heading, detail, fit, living, fallen, deadOnRoad, missing, orders });
  }
  entry(
    0,
    'start',
    russianNames[0] + ' · Opening roll',
    'The advance begins at ' + degrees[0] + ' °C.',
    first.ready,
    first.survivors,
  );
  for (const [i, { ready, survivors, battle: q, next: leg }] of records.entries()) {
    const name = russianNames[i],
      arrival = records[i - 1]?.next,
      care = arrival ? ready - arrival.ready : 0;
    if (i && arrival && care) {
      entry(
        i,
        'camp',
        name + ' · Camp',
        care > 0
          ? printed(care) + ' returned to duty before deployment.'
          : printed(-care) + ' left the ranks at camp.',
        ready,
        survivors,
      );
    }
    if (!q) break;
    const lost = survivors - q.living;
    fallen += lost;
    const changes = [printed(lost) + ' fallen'];
    changes.push(printed(q.wounded + q.returned) + ' wounded');
    if (q.returned) changes.push(printed(q.returned) + ' returned to duty');
    if (q.escorted !== undefined) changes.push(printed(q.escorted) + ' escorted across');
    entry(
      i,
      'battle',
      name + ' · ' + (q.won ? 'After battle' : 'Withdrawal'),
      changes.join('  ·  '),
      q.ended,
      q.living,
    );
    if (!leg) break;
    deadOnRoad += leg.died;
    missing += leg.left;
    const details = [printed(leg.died) + ' died', printed(leg.left) + ' missing'];
    if (leg.sick) details.push(printed(leg.sick) + ' fell ill');
    if (leg.recovered) details.push(printed(leg.recovered) + ' recovered');
    entry(
      i + 1,
      'travel',
      name + ' → ' + russianNames[i + 1],
      details.join('  ·  '),
      leg.ready,
      leg.survivors,
      describeLeg(leg),
    );
  }
  return frames;
}

// Two distinct measurements can share a town. The first is on arrival,
// the second a short distance out along the road after battle. Camp
// discharges widen the band on the last few metres into town.
type Vertex = { at: Dot; fit: number };
const interpolate = (a: Dot, b: Dot, t: number): Dot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const p = (u: Dot) => u.map((n) => Math.round(n * 10) / 10).join(',');
export const marchTurn: Dot[] = [
  [1073, 221],
  [1058, 311],
];
export const entryRoad: Dot[] = [
  [49, 258],
  [134, 271],
  [207, 257],
];
export const departure: Dot = [46, 412];
export function drawProgress(steps: MarchFrame[]) {
  const peak = Math.max(1, ...steps.map((q) => q.fit));
  const path: Vertex[] = entryRoad.map((at) => ({ at, fit: steps[0].fit })),
    markers: number[] = [];
  let pivot = Infinity;
  for (const [j, q] of steps.entries()) {
    const city = course[q.index],
      after = q.moment === 'battle';
    if (q.index === 6 && q.moment === 'travel') {
      const last = path.at(-1)!;
      for (const [i, point] of marchTurn.entries())
        path.push({ at: point, fit: last.fit + (q.fit - last.fit) * (0.23 + 0.38 * i) });
    }
    if (after && q.index === 5) pivot = path.length - 1;
    const dest = q.index === 5 ? marchTurn[0] : course[q.index + 1];
    const at = after
      ? dest
        ? interpolate(city, dest, Math.min(0.33, 29 / Math.hypot(city[0] - dest[0], city[1] - dest[1])))
        : departure
      : steps[j + 1]?.moment === 'camp'
        ? interpolate(city, path.at(-1)!.at, 0.18)
        : city;
    markers.push(path.length);
    path.push({ at, fit: q.fit });
  }
  const boundary = edges(
    path.map((q) => q.at),
    path.map((q) => (84 * q.fit) / peak),
  );
  const length = path.map(({ at }, i) =>
    i ? Math.hypot(at[0] - path[i - 1].at[0], at[1] - path[i - 1].at[1]) : 0,
  );
  function ink(index: number, t: number) {
    let i = markers[index],
      end = markers[index + 1];
    if (t > 0 && end !== undefined) {
      let distance = 0;
      for (let k = i + 1; k <= end; k++) distance += length[k];
      distance *= t;
      while (i + 1 < end && distance >= length[i + 1]) distance -= length[++i];
      t = Math.min(1, distance / length[i + 1]);
    } else t = 0;
    const side = (k: number) => (t ? interpolate(boundary[i][k], boundary[i + 1][k], t) : boundary[i][k]);
    function ribbon(start: number, stop: number) {
      if (start > i || (start === i && t === 0)) return '';
      const edge = boundary.slice(start, Math.min(stop, i) + 1);
      if (t > 0 && i < stop) edge.push([side(0), side(1)]);
      return (
        'M' +
        edge.map(([a]) => p(a)).join('L') +
        'L' +
        edge
          .reverse()
          .map(([, b]) => p(b))
          .join('L') +
        'Z'
      );
    }
    const at = t ? interpolate(path[i].at, path[i + 1].at, t) : path[i].at;
    return {
      out: ribbon(0, pivot),
      home: ribbon(pivot, Infinity),
      position: at,
      line: 'M' + p(side(0)) + 'L' + p(side(1)),
    };
  }
  return { peak, ink };
}
