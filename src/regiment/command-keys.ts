import type { Battle } from './battle';
import type { Arm } from './regiment';
import { cardOrder } from './units';

// Keep slots stable after losses. Reinforcements of a new type take the next slot.
const slots = new WeakMap<Battle, Arm[]>();
export function commandGroups(b: Battle, custom: Map<number, number[]>) {
  let types = slots.get(b);
  if (!types) slots.set(b, (types = []));
  const byType = new Map<Arm, number[]>();
  for (const id of cardOrder(b.c.companies)) {
    if (!b.onField(id) || !b.squads[id]?.men.some((m) => m.hp > 0 && !m.fled)) continue;
    const arm = b.c.companies[id].arm;
    if (!types.includes(arm) && types.length < 10) types.push(arm);
    if (!byType.has(arm)) byType.set(arm, []);
    byType.get(arm)!.push(id);
  }
  const result = new Map<number, number[]>();
  types.forEach((arm, i) => result.set((i + 1) % 10, byType.get(arm) ?? []));
  for (const [key, ids] of custom) {
    result.set(
      key,
      ids.filter((id) => b.squads[id]?.men.some((m) => m.hp > 0 && !m.fled) && b.onField(id)),
    );
  }
  return result;
}

export const rates = [0, 0.5, 1, 2];
export function timeKey(e: KeyboardEvent, current: number) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  if (e.key === ';' || e.key === 'Pause') return 'pause';
  const delta = e.key === ',' ? -1 : e.key === '.' ? 1 : 0;
  if (!delta) return;
  const speed = rates[rates.indexOf(current) + delta];
  return speed === undefined ? '' : speed === 0 ? 'pause' : 'speed:' + speed;
}

// Start at the anchor so another Shift-click can extend or shrink either way.
export function cardSpan(cards: number[], anchor: number | undefined, end: number) {
  const a = anchor === undefined ? -1 : cards.indexOf(anchor);
  const b = cards.indexOf(end);
  if (a < 0 || b < 0) return [end];
  return a <= b ? cards.slice(a, b + 1) : cards.slice(b, a + 1).reverse();
}
