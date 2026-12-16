import type { Campaign } from './regiment';
export const roots = {
  maintenance: {
    name: 'Auto-repair',
    effect:
      'After 8 seconds without damage, engineers restore 2% of each standing work per second for free. Rank II restores 4%.',
    icon: 'hammer',
    cost: 1,
  },
  drill: {
    name: 'School of the line',
    effect: 'Companies recover 7.5% faster after each volley.',
    cost: 2,
    icon: 'line',
  },
  watch: { name: 'Night watch', effect: 'Every soldier gains 1.5 metres of sight.', cost: 2, icon: 'eye' },
  hospital: {
    name: 'Ambulance corps',
    effect: 'Adds 5 percentage points to survival and extra beds at dawn.',
    cost: 2,
    icon: 'medic',
  },
  fellowship: {
    name: 'Esprit de corps',
    effect: 'Improves starting morale and rally strength.',
    cost: 1,
    icon: 'flag',
  },
  works: {
    name: 'Corps of engineers',
    effect: 'Barriers last 35% longer and cost 3 fewer crowns per rank, minimum 2.',
    cost: 1,
    icon: 'hammer',
  },
  train: {
    name: 'Supply train',
    effect: 'Receive 25 more crowns after each defence.',
    cost: 1,
    icon: 'cart',
  },
};

type Root = keyof typeof roots;
const node = (name: string, icon: string, cost: number, effect: string) => ({ name, icon, cost, effect });
export const traditions = {
  ...roots,
  // Workshop
  shifts: node('Night shifts', 'wait', 3, 'Auto-repair starts 1 second sooner after a hit.'),
  tools: node(
    'Tool chests',
    'hammer',
    3,
    'Auto-repair restores an extra 0.5% of a work’s strength per second.',
  ),
  carpenters: node('Carpenters', 'tent', 5, 'Repair damaged camp buildings for 15% fewer supplies.'),
  salvage: node(
    'Salvage crews',
    'cart',
    5,
    'Recover 5% more of a surviving work’s value when moving camp or dismantling older works.',
  ),
  workshops: node(
    'Mobile workshops',
    'fort',
    9,
    'Auto-repair restores an additional 1% per second inside garrison positions.',
  ),
  // Instruction
  footSchool: node('Company drill', 'aim', 3, 'Add 2 accuracy to infantry.'),
  drivers: node('Battery drivers', 'wheel', 3, 'Artillery companies move 5% faster.'),
  cadence: node('March cadence', 'drum', 5, 'Move all infantry 4% faster.'),
  artificers: node(
    'Artificers',
    'fire',
    5,
    'Shorten each artillery firing cycle by 4% before the battery limit.',
  ),
  instructors: node(
    'École militaire',
    'book',
    10,
    'Each fit company member left in reserve earns 1 more XP after a victory, up to grade III.',
  ),
  // Reconnaissance
  skirmish: node('Tirailleurs', 'eye', 3, 'Light infantry gain 2 m of sight.'),
  vedettes: node('Vedettes', 'horse', 3, 'Extend the local cavalry pursuit radius by 2 m.'),
  crests: node('High posts', 'scout', 5, 'Companies holding a marked height gain another 1.5 m of sight.'),
  remounts: node('Relay mounts', 'horse', 5, 'All riders move 5% faster, including in pursuit.'),
  optics: node('Optical corps', 'eye', 9, 'Reduce the sight penalty from drifting fog by 30%.'),
  // Medical service
  lodging: node(
    'Convalescents',
    'tent',
    3,
    'Earn 1 extra renown per rank when three different soldiers rejoin the line from hospital in a campaign victory.',
  ),
  porters: node('Litter teams', 'medic', 3, 'Send 2 extra teams to evacuate casualties.'),
  rounds: node(
    'Ward rounds',
    'sun',
    5,
    'Discharge 3 additional wounded soldiers at dawn with a standing hospital.',
  ),
  flying: node('Flying ambulance', 'cart', 5, 'Stretcher teams travel 15% faster.'),
  theatre: node(
    'Surgical school',
    'medic',
    10,
    'Treat patients 2 seconds sooner and add 2 percentage points to survival with a working hospital.',
  ),
  // Command
  bearers: node(
    'Colour guard',
    'flag',
    3,
    'Companies with a serving standard-bearer gain 4 starting morale.',
  ),
  heralds: node('Orderlies', 'drum', 3, 'Regimental Rally is ready again 3 seconds sooner.'),
  presence: node(
    'Close ranks',
    'people',
    5,
    'Add 5 percentage points to the chance of rallying without orders.',
  ),
  charge: node('Élan', 'star', 5, 'Add 1 second to the active company Surge.'),
  honour: node(
    'Legion of honour',
    'award',
    10,
    'Rally returns a company with 6 more morale and extends the Rally boost by 1 second.',
  ),
  // Works
  stock: node('Timber reserve', 'wall', 3, 'A new garrison position costs 2 fewer crowns.'),
  foundations: node('Foundations', 'fort', 3, 'Add 8% of base strength to newly built field works.'),
  plans: node('Standard plans', 'book', 5, 'Reduce the crown cost of every garrison upgrade by 10%.'),
  guards: node('Sheltered ranks', 'shield', 5, 'Companies in a garrison take 4% less damage.'),
  engineers: node('Pioneer battalion', 'hammer', 9, 'Raise the limit on simultaneous field works by 3.'),
  // Commissariat
  wagons: node('Pack animals', 'horse', 3, 'Add room for 25 supplies in the baggage train.'),
  markets: node(
    'Local markets',
    'coin',
    3,
    'A working supply train brings home 4 more supplies per victory.',
  ),
  rationing: node('Ration rolls', 'book', 5, 'Reduce the normal issue by 1 supply each march, down to 3.'),
  quartermasters: node('Quartermasters', 'cart', 5, 'Camp improvements cost 8% fewer supplies, rounded up.'),
  treasury: node('War chest', 'coin', 9, 'Receive 35 extra crowns after every victory.'),
};
export type Tradition = keyof typeof traditions;
export type KnowHow = Record<Root, number> & Partial<Record<Exclude<Tradition, Root>, number>>;
type Family = { label: string; nodes: [Tradition, Tradition, Tradition, Tradition, Tradition, Tradition] };
export const schools: Family[] = [
  { label: 'Workshop', nodes: ['maintenance', 'shifts', 'tools', 'carpenters', 'salvage', 'workshops'] },
  { label: 'Training', nodes: ['drill', 'footSchool', 'drivers', 'cadence', 'artificers', 'instructors'] },
  { label: 'Scouting', nodes: ['watch', 'skirmish', 'vedettes', 'crests', 'remounts', 'optics'] },
  { label: 'Medical', nodes: ['hospital', 'lodging', 'porters', 'rounds', 'flying', 'theatre'] },
  { label: 'Command', nodes: ['fellowship', 'bearers', 'heralds', 'presence', 'charge', 'honour'] },
  { label: 'Engineers', nodes: ['works', 'stock', 'foundations', 'plans', 'guards', 'engineers'] },
  { label: 'Supply', nodes: ['train', 'wagons', 'markets', 'rationing', 'quartermasters', 'treasury'] },
];
export const parents = {} as Record<Tradition, Tradition[]>;
for (const {
  nodes: [root, a, b, c, d, last],
} of schools) {
  parents[root] = [];
  parents[a] = parents[b] = [root];
  parents[c] = [a];
  parents[d] = [b];
  parents[last] = [c, d];
}
export const isTradition = (key: unknown): key is Tradition =>
  typeof key === 'string' && Object.hasOwn(traditions, key);
export const known = (c: Campaign, t: Tradition) => c.tech[t] ?? 0;
export function requirements(c: Campaign, t: Tradition) {
  return parents[t].filter((p) => known(c, p) <= known(c, t));
}
export const researchCost = (c: Campaign, t: Tradition) =>
  traditions[t].cost + known(c, t) * (Object.hasOwn(roots, t) ? 1 : 2);
export const canLearn = (c: Campaign, t: Tradition) =>
  c.status === 'camp' && known(c, t) < 2 && c.glory >= researchCost(c, t) && !requirements(c, t).length;
export const canResearch = (c: Campaign) => schools.some((s) => s.nodes.some((t) => canLearn(c, t)));
export function learnTradition(c: Campaign, t: Tradition) {
  if (!isTradition(t) || !canLearn(c, t)) return false;
  c.glory -= researchCost(c, t);
  c.tech[t] = known(c, t) + 1;
  return true;
}
export function validTraditions(tech: KnowHow) {
  if (!tech || typeof tech !== 'object' || Array.isArray(tech)) return false;
  if (!Object.keys(roots).every((r) => r === 'maintenance' || Object.hasOwn(tech, r))) return false;
  return Object.entries(tech).every(
    ([t, value]) =>
      isTradition(t) &&
      Number.isInteger(value) &&
      value >= 0 &&
      value <= 2 &&
      parents[t].every((p) => (tech[p] ?? 0) >= value),
  );
}
