import returns from '../../docs/regiment/dispatches/strength.json';
import type { Campaign } from './regiment';
import type { DispatchOrders } from './orders-book';
import type { Point } from './world';
export type Estimate = {
  name: string;
  french: number | null;
  opponents: number | null;
  context: string;
  sources: string[][];
};
export const estimates: Record<number, Estimate> = returns;

// Historical figures describe an action, which can span days. Troops on
// the board are always individuals. Keep the scripted vanguard and the
// player's actual muster, filling out the wider front in formed battalions.
export const battalion = 120;
export type MainBody = {
  positions: Point[];
  attackers: number;
  living: boolean;
  mounted: number;
  approaches: number[];
  opening: number;
};
type Disposition = { waveCounts: number[]; regiments: number[]; total: number; wings: number[] };
const detached = new Set([
  'entry',
  'raid',
  'embarkation',
  'march',
  'breakout',
  'parley',
  'council',
  'salvageTrain',
  'accord',
  'landing',
  'withdrawal',
  'escape',
  'inferno',
  'causeway',
  'armistice',
  'salvage',
  'pursuit',
]);
export function pitched(id: number, orders: DispatchOrders) {
  const e = estimates[id];
  if (!e?.french || !e.opponents || detached.has(orders.engagement ?? '')) return false;
  // Jemappes has fixed finite reserves, the Berezina is a refugee crossing,
  // and the remaining special actions rely on a small force at a single gate.
  return (
    ![1, 9, 12, 15, 30, 53, 55, 69, 73, 74, 75, 80, 82, 86, 87, 94, 97, 107, 112, 124, 145, 166].includes(
      id,
    ) && Math.min(e.french, e.opponents) >= 2000
  );
}
export function withArmies(c: Campaign) {
  if (c.route && !c.route.custom && !c.coop && !c.wing) c.route.armies = true;
  return c;
}
export function bodyFor(
  plan: Disposition,
  id: number,
  width: number,
  opening: number,
  story: boolean,
  coast?: { distance(x: number, z: number): number },
  deployed?: MainBody,
): MainBody | undefined {
  const e = estimates[id];
  if (!e?.french || !e.opponents || !plan.waveCounts[0]) return;
  const living = plan.regiments[0] > 0;
  const larger = Math.max(e.french, e.opponents);
  // On narrow ground reserve the centre for the player's orders. Whole
  // ranks on each wing can deploy in supporting lines on the broader fields.
  const peak = Math.min(6200, Math.floor(21 * width), Math.round(2550 + 15 * Math.sqrt(larger)), larger);
  const own = opening + plan.wings.length * battalion;
  const friendly = Math.round((peak * e.french) / larger);
  const central = plan.waveCounts[0];
  const target = Math.round((peak * e.opponents) / larger);
  const columns: number[] = [],
    approaches: number[] = [];
  const dry = (x: number, from: number, to: number) => {
    if (!coast) return true;
    for (let z = from; z <= to; z += 4) if (coast.distance(x, z) < 15) return false;
    return true;
  };
  for (let offset = 51; offset <= width - 19; offset += 26) {
    for (const x of [-offset, offset]) {
      if (dry(x, -48, 12)) columns.push(x);
      if (dry(x, -260, -32)) approaches.push(x);
    }
  }
  if (!columns.length) return;
  if (!approaches.length) for (const x of [-26, 26]) if (dry(x, -220, -36)) approaches.push(x);
  if (!approaches.length) return;
  // Replacements can arrive while deploying. The battalions already on
  // the ground cannot silently change when the purchase updates the plan.
  const positions: Point[] = deployed?.positions ?? [];
  const targetPosts = Math.max(0, Math.round((friendly - own) / battalion));
  const rows = id === 27 ? [-32, -12, 10] : [-30, -20, -40, 7, 17];
  if (!deployed)
    for (const z of rows) {
      for (const [i, x] of columns.entries()) {
        if (positions.length === targetPosts) break;
        const at = z + Math.floor(i / 6) * 1.25;
        if (dry(x, at - 9, at + 9)) positions.push({ x, z: at });
      }
      if (positions.length === targetPosts) break;
    }
  const n = positions.length;
  const free = Math.max(0, Math.min(6250 - central, target - central));
  // Avoid throwing a second army into a depleted posting. Cap the extra
  // hostile frontage by the number available to contest it.
  const strength = Math.min(free, n * battalion * 1.36 + own * 0.36);
  const attackers = Math.floor(strength * (story ? 0.73 : 1));
  if (!n && !attackers) return;
  // Borodino has one timed Cossack raid. The scouts and the diversion
  // can delay it, so its supporting columns stay on foot.
  const mounted =
    living && id !== 104 ? Math.floor((attackers * ([26, 27, 29].includes(id) ? 0.24 : 0.065)) / 48) : 0;
  if (living) plan.regiments[0] += attackers;
  plan.waveCounts[0] += attackers;
  plan.total += attackers;
  return { positions, attackers, living, mounted, approaches, opening };
}

export function strengthLabel(id: number) {
  const info = estimates[id];
  if (!info?.french && !info?.opponents) return '';
  const count = (n: number) => n.toLocaleString('en');
  return [
    info.french ? 'French forces ' + count(info.french) : '',
    info.opponents ? 'Opposing forces ' + count(info.opponents) : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
