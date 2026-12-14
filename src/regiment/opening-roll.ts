import { presentOn, rollWithGuard } from './guard';
import type { Campaign, Soldier } from './regiment';
import { itinerary } from './itinerary';
import { campaignLength, stageAt } from './road';
import { rolls } from './column';

export const russianChapter = (c: Campaign) => itinerary(c).chapters.findIndex((ch) => ch.key === 'russia');
export const fates = ['survived', 'battle', 'road', 'missing'] as const;
export type Fate = (typeof fates)[number];
export type Entry = { man: Soldier; fate: Fate };

export function outcome(m: Soldier, through: number): Fate {
  if (!m.fallen || m.fallen > through) return 'survived';
  if (!m.struck) return 'battle';
  return m.struck === 'desertion' ? 'missing' : 'road';
}

// The order of enlistment is permanent. Use that to separate soldiers
// already on the opening return from men bought on the same day, including
// reinforcements purchased during battle. Postings and medals may change.
export function openingRoll(c: Campaign, index = -1) {
  if (!c.route || c.route.custom || c.route.replay) return;
  const chapter = c.route.grand ? itinerary(c).chapters[index] : undefined;
  const first = chapter ? chapter.fields[0].id + 1 : 1;
  if (c.night < first) return;
  const last = Math.min(c.night, chapter ? chapter.fields.at(-1)!.id + 1 : campaignLength(c));
  const entry =
    c.history[first - 2]?.column?.next?.survivors ??
    c.history[first - 1]?.column?.survivors ??
    (c.night === first && c.status === 'camp' ? rolls(c).survivors : undefined);
  if (!entry) return;
  const men = presentOn(c, first).filter(
    (m) => m.joined <= first && (!m.fallen || m.fallen > first || (m.fallen === first && !m.struck)),
  );
  if (men.length < entry) return;
  if (men.length > entry) men.sort((a, b) => a.id - b.id);
  const members = men.slice(0, entry);
  const counts: Record<Fate, number> = { survived: 0, battle: 0, road: 0, missing: 0 };
  const list = members.map((man) => {
    const fate = outcome(man, last);
    counts[fate]++;
    return { man, fate };
  });
  return {
    first,
    last,
    entry,
    counts,
    list,
    start: stageAt(first, c).name,
    finish: stageAt(last, c).name,
  };
}

export type OpeningRoll = NonNullable<ReturnType<typeof openingRoll>> & { guard?: string };
export function guardRoll(c: Campaign, group = -1): OpeningRoll | undefined {
  const g = c.guard;
  if (!g || c.route?.replay) return;
  const groups = group < 0 ? g.groups : g.groups.slice(group, group + 1);
  const soldiers = new Map(rollWithGuard(c).map((m) => [m.id, m]));
  const counts: Record<Fate, number> = { survived: 0, battle: 0, road: 0, missing: 0 };
  const list = groups
    .flatMap((k) => k.ids)
    .map((n) => {
      const man = soldiers.get(n)!;
      const fate = outcome(man, c.night);
      counts[fate]++;
      return { man, fate };
    });
  if (!list.length) return;
  const first = g.since,
    last = c.night;
  return {
    first,
    last,
    entry: list.length,
    counts,
    list,
    start: c.route?.itinerary === 'belgium' ? 'The Hundred Days' : 'Early Republic',
    finish: g.returnDay ? stageAt(last, c).name : 'Guard service',
    guard: !g.returnDay
      ? 'On Guard service until 1815. These men will return at Charleroi.'
      : c.route?.itinerary === 'belgium'
        ? 'The Guard has joined the army. This separate campaign starts with its own veterans.'
        : 'Recalled at Charleroi. These men served with your regiment in the Early Republic.',
  };
}
export function searchKey(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replace(/[’'\s-]/g, '');
}
export function rollSearch(m: Soldier, input: string) {
  return (
    !input || searchKey(m.name).includes(input) || searchKey(m.home).includes(input) || String(m.id) === input
  );
}
