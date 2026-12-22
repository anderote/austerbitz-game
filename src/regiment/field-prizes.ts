import type { AfterAction, Campaign } from './regiment';
import type { Battle } from './battle';
import { campaignLength } from './road';
import type { Calibre } from './gun-park';
import { russianStop } from './column';
import { ranks } from './world';

export type Disposal = 'keep' | 'sell' | 'lend' | 'ward';
export type PrizeGun = { man: number; company: number; arm: Calibre; order: Disposal };
export const valueOfPiece = { six: 36, twelve: 56, twentyFour: 78 };
export const aidFor = (c: Campaign) => (russianStop(c, c.night + 1) >= 0 ? 'ward' : 'lend');

export function validPrizes(c: Campaign, r: AfterAction, ids: Set<number>) {
  const a = r.prizes;
  if (a === undefined) return true;
  return (
    !!c.route &&
    r.won &&
    Array.isArray(a) &&
    a.length <= 180 &&
    new Set(a.map((q) => q?.man)).size === a.length &&
    a.every(
      (q) =>
        q &&
        ids.has(q.man) &&
        Number.isSafeInteger(q.company) &&
        q.company >= 0 &&
        q.company < c.companies.length &&
        ['six', 'twelve', 'twentyFour'].includes(q.arm) &&
        ['keep', 'sell', russianStop(c, r.night + 1) >= 0 ? 'ward' : 'lend'].includes(q.order),
    ) &&
    a.filter((q) => q.order === 'lend').length <= 1
  );
}
export function choosePrize(c: Campaign, index: number, order: string) {
  const r = c.history.at(-1);
  const q = r?.prizes?.[index];
  if (
    !q ||
    !r?.won ||
    r.night !== c.night ||
    c.status !== 'dawn' ||
    !c.route ||
    c.route.replay ||
    c.route.custom ||
    (order !== 'keep' && order !== 'sell' && order !== aidFor(c))
  )
    return false;
  if (order === 'lend') for (const gun of r.prizes!) if (gun.order === 'lend') gun.order = 'keep';
  q.order = order as Disposal;
  return true;
}
// This is a return of actual guns and volunteers, never a reward based on
// the number of cannon kills. A lost carriage has to be recovered first.
export function prizeReturn(b: Battle, won: boolean) {
  const { c } = b;
  if (!won || !c.route || c.route.replay || c.route.custom || c.night >= campaignLength(c)) return;
  const list: PrizeGun[] = [];
  for (const p of b.men) {
    const s = b.squads[p.man.company];
    if (!p.gun || !p.foreignGun || p.hp <= 0 || p.fled || p.wing || s.fleeing || s.routing) continue;
    list.push({ man: p.man.id, company: s.id, arm: p.gun, order: 'keep' });
  }
  return list.length ? list : undefined;
}

export function trainOf(c: Campaign) {
  const r = c.history.at(-1);
  if (!c.route || c.route.replay || c.route.custom || !r?.won || r.night !== c.night - 1) return [];
  return r.prizes ?? [];
}

// Settle only after a successful departure. Reopening the report or
// drawing up another march plan cannot collect the sale twice.
export function settlePrizes(c: Campaign) {
  const train = trainOf(c);
  if (!train.length) return 0;
  let value = 0,
    teams = 0;
  for (const p of train) {
    if (p.order === 'sell') value += valueOfPiece[p.arm];
    if (p.order === 'ward') teams++;
  }
  if (value) {
    c.stores += value;
    c.dispatch += ' • Captured guns sold for ' + value + ' crowns';
  }
  if (teams) c.dispatch += ' • ' + teams * 8 + ' additional treatment places';
  return teams * 8;
}

export function baggageOf(b: Battle) {
  return b.c.wing?.train ?? trainOf(b.c);
}

export function distributePrizes(b: Battle) {
  const awards = baggageOf(b);
  if (!awards.length) return;
  const { split } = b.c.wing ?? { split: b.squads.length };
  const served = new Set<number>();
  const parked: { x: number; z: number }[] = [];
  for (const prize of awards) {
    if (prize.order !== 'keep') continue;
    // Prefer the same gunner, then another man of his company, then
    // a volunteer from this commander's own field party.
    let crew;
    for (const p of b.men) {
      if (p.man.company < split !== prize.company < split || !b.guns.canTow(p)) continue;
      if (p.man.id === prize.man) {
        crew = p;
        break;
      }
      if (!crew || (p.man.company === prize.company && crew.man.company !== prize.company)) crew = p;
    }
    if (crew) {
      crew.gun = prize.arm;
      crew.foreignGun = true;
      crew.reach = b.guns.range(prize.arm);
      crew.recovery = crew.reloadSpan = 2.2;
      served.add(crew.man.company);
    } else {
      const spot = b.roads.space(
        { x: b.ward.x + 6 + (parked.length % 5) * 3, z: b.ward.z - 3 - 3 * Math.floor(parked.length / 5) },
        parked,
      );
      parked.push(spot);
      b.guns.pieces.push({ ...spot, arm: prize.arm, face: 0, spiked: false, foreign: true, working: 0 });
      b.guns.revision++;
    }
  }
  if (served.size) b.message('Captured guns · ' + [...served].map((i) => ranks[i]).join(', '));
}

export function forcedMarch(c: Campaign) {
  if (!c.route || c.route.custom || c.route.replay) return false;
  const r = c.history.at(-1);
  return !!(r?.won && r.night === c.night - 1 && r.orders?.lostCrossing);
}
