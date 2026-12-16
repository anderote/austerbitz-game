import type { Campaign } from './regiment';

// Each branch has a foundation, two independent studies and a final
// project requiring both. The same edges drive the camp and the save checks.
const topics = {
  ledger: ['Stores ledger', 'book', 'Collect 5 more supplies per victory with an intact train.'],
  carpentry: ['Joinery', 'hammer', 'Save 20% on facility repairs.'],
  packing: ['Pack frames', 'wagon', 'Carry 30 more supplies.'],
  contracts: ['Bulk contracts', 'tent', 'Save 8% on building and crew upgrades.'],
  nursing: ['Field nursing', 'medic', 'Mark a stretcher post. Prioritise nearby wounded on 2 of 3 trips.'],
  relays: ['Bearer relays', 'people', 'Add 3 stretcher teams.'],
  rounds: ['Ward rounds', 'sun', 'Choose patient priority. Discharge 4 more at dawn.'],
  triage: ['Triage stations', 'medic', 'Treat each patient 2 seconds faster.'],
  signals: ['Field signals', 'flag', 'Start each battle with 3 extra morale.'],
  survey: ['Route survey', 'scout', 'Move 4% faster in battle.'],
  drill: ['Company drill', 'star', 'Recover a charge in 14 seconds instead of 18.'],
  instructors: ['Officer school', 'book', 'Reserves earn 2 more XP per victory up to grade III.'],
} as const;
export type Study = keyof typeof topics;
export type Research = { points: number; learned: Study[] };
function branch(title: string, keys: [Study, Study, Study, Study]) {
  const [root, left, right] = keys;
  return {
    title,
    nodes: keys.map((key, i) => {
      const [name, icon, effect] = topics[key];
      const needs: Study[] = i === 0 ? [] : i === 3 ? [left, right] : [root];
      return { key, name, icon, effect, needs, cost: [3, 7, 9, 18][i] };
    }),
  };
}
export const branches = [
  branch('Quartermaster', ['ledger', 'carpentry', 'packing', 'contracts']),
  branch('Medical corps', ['nursing', 'relays', 'rounds', 'triage']),
  branch('Field command', ['signals', 'survey', 'drill', 'instructors']),
];
const nodes = branches.flatMap((b) => b.nodes);
export const findStudy = (key: unknown) => nodes.find((n) => n.key === key);
export function validResearch(r: Research | undefined) {
  if (r === undefined) return true;
  if (
    !r ||
    !Number.isSafeInteger(r.points) ||
    r.points < 0 ||
    !Array.isArray(r.learned) ||
    r.learned.length > nodes.length
  )
    return false;
  const seen = new Set<Study>();
  for (const key of r.learned) {
    const node = findStudy(key);
    if (!node || seen.has(key) || !node.needs.every((k) => seen.has(k))) return false;
    seen.add(key);
  }
  return true;
}
export const studied = (c: Campaign, key: Study) => Number(!!c.baggage?.research?.learned.includes(key));
export const startingPoints = 3;
export function researchPoints(c: Campaign) {
  // Existing regiments get credit for previous victories once, on first use.
  return c.baggage?.research?.points ?? startingPoints + 2 * c.history.filter((r) => r.won).length;
}
export function researchBook(c: Campaign) {
  return (c.baggage!.research ??= { points: researchPoints(c), learned: [] });
}
