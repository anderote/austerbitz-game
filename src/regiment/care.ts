import type { Campaign, Soldier } from './regiment';
import { studied } from './studies';

export const coverage = 26;
export const wardOrders = {
  regular: 'Usual order',
  staff: 'Specialists',
  veteran: 'Most XP',
};
export type WardOrder = keyof typeof wardOrders;
export type Care = {
  priority: WardOrder;
  company?: number;
  inherited?: number;
};

// Older regiments already paid for these beds. Convert them just once when
// equipping the train. New studies change decisions rather than bed capacity.
export function inheritedBeds(c: Campaign) {
  return 8 * studied(c, 'nursing') + 5 * (c.tech?.lodging ?? 0);
}
export function validCare(c: Campaign, care?: Care) {
  if (care === undefined) return true;
  if (!care || typeof care.priority !== 'string' || !Object.hasOwn(wardOrders, care.priority)) return false;
  if (care.priority !== 'regular' && !studied(c, 'rounds')) return false;
  const { company, inherited } = care;
  if (
    company !== undefined &&
    !(studied(c, 'nursing') && Number.isInteger(company) && company >= 0 && company < c.companies?.length)
  )
    return false;
  return (
    inherited === undefined || ([0, 5, 8, 10, 13, 18].includes(inherited) && inherited <= inheritedBeds(c))
  );
}
export function wardOrder(c: Campaign) {
  return c.baggage?.care?.priority ?? 'regular';
}
export function precedence(a: Soldier, b: Soldier, order: WardOrder) {
  if (order === 'staff') return Number(a.role === 'private') - Number(b.role === 'private');
  return order === 'veteran' ? b.xp - a.xp : 0;
}
export function rounds(c: Campaign, a: Soldier, b: Soldier) {
  return precedence(a, b, wardOrder(c)) || b.returnDay - a.returnDay || b.xp - a.xp;
}
export type CareReport = {
  awaiting: number;
  carried: number;
  admitted: number;
  covered: number;
  rescued: number;
  renown: number;
  names: number[];
};
export function validCareReport(r: CareReport | undefined, hurt: number, returned: number, ids: Set<number>) {
  if (r === undefined) return true;
  return (
    !!r &&
    [r.awaiting, r.carried, r.admitted, r.covered, r.rescued, r.renown].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) &&
    r.awaiting + r.carried + r.admitted === hurt &&
    r.rescued <= returned &&
    r.covered <= returned + hurt &&
    r.renown <= 2 &&
    Array.isArray(r.names) &&
    r.names.length <= Math.min(3, r.rescued) &&
    new Set(r.names).size === r.names.length &&
    r.names.every((id) => Number.isSafeInteger(id) && ids.has(id))
  );
}
