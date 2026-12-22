import type { Campaign } from './regiment';

// A study describes its rule. Orders are optional, and are never inferred
// from ownership alone. Companies are stored as one-based muster numbers.
const topics = {
  ledger: [
    'Stores ledger',
    'book',
    '+5 supplies with an intact train. Protect march stores from extras at issue.',
  ],
  carpentry: ['Packing lists', 'hammer', 'Choose provisions or stretchers. Repairs cost 20% less.'],
  packing: ['Depot records', 'wagon', '+30 capacity. Refill at a friendly stop in the same theatre.'],
  spares: ['Spare teams', 'horse', 'Salvage the first lost wagon load in each battle.'],
  forward: ['Forward stores', 'chest', 'Move the depot forward. Leave one load behind.'],
  contracts: ['Split convoy', 'cart', 'Serve both wings from separate depots. Upgrades cost 8% less.'],
  nursing: [
    'Field nursing',
    'medic',
    'Unlock battlefield aid posts with their own beds and mark a priority rescue zone.',
  ],
  relays: ['Bearer relays', 'people', 'Add three stretcher teams to evacuate more wounded at once.'],
  rounds: ['Ward rounds', 'sun', 'Set ward priority. Discharge four more at dawn.'],
  flying: ['Mobile ward', 'tent', 'Trade four beds for two more stretcher teams.'],
  leave: ['Recovery leave', 'returned', 'Spend four supplies on the road for 12 extra discharges.'],
  triage: ['Triage stations', 'medic', 'Treat each patient two seconds faster.'],
  signals: ['Duty roster', 'flag', '+3 morale. Send a company to the opening objective.'],
  survey: ['Relief orders', 'scout', 'Pair a reserve with a tired company. +4% movement.'],
  drill: ['Deputies', 'star', 'Sergeants take command. Charge recovery falls to 14s.'],
  rotation: ['Rotation plan', 'drum', 'Queue a second relief. Allow 20s between exchanges.'],
  rally: ['Rally colours', 'flag', 'Choose a standard. Nearby companies rally more easily.'],
  instructors: [
    'Marching orders',
    'book',
    'Send a company ahead to the next objective. +2 reserve XP through grade III.',
  ],
  surveyors: ['Survey office', 'hill', 'Compare the direct road and a safer detour on the march.'],
  village: ['Village reports', 'village', 'Locate a crossing or a strongpoint before deployment.'],
  riders: ['Dispatch riders', 'horse', 'Verify the strength of the first wave and its main approach.'],
  landmarks: ['Landmark notes', 'quill', 'Mark a second crossing or objective and consult previous returns.'],
  posts: ['Signal posts', 'horn', 'Scout the next wave and its approach as well.'],
  atlas: ['Staff map', 'dispatch', 'Overlay both reports and landmarks together on the field.'],
  rolls: ['Missing rolls', 'book', 'Compare the names of the missing and the risen.'],
  search: [
    'Search parties',
    'people',
    'Search for a missing private after victory. Recover 2 supplies on contact.',
  ],
  watch: ['Watch ledger', 'skull', 'Reveal burial sites and their expected wave on the field.'],
  escort: ['Escort duty', 'returned', 'Escort a missing soldier home after 20s of searching.'],
  vigil: ['Burial watch', 'flag', 'A chosen company seals a site twice as fast for 10 fatigue.'],
  rollcall: ['Last roll call', 'quill', 'Use the full 30s for a second rescue or eight supplies.'],
  wrappedWick: ['Bound wicks', 'fire', 'Torches burn 60% longer on bare ground. Equip an infantry company under Gear.'],
  longThrow: ['Throwing drill', 'aim', 'Increase torch range from 12 to 16 m.'],
  strongPitch: ['Hot pitch', 'fire', 'Torch flames deal 50% more damage to enemies and buildings.'],
  balancedTorch: ['Balanced shafts', 'scout', 'Increase torch range from 16 to 20 m.'],
  stormTorch: ['Storm torches', 'shield', 'Keep three quarters of the fire lost to rain.'],
  firePots: ['Fire pots', 'fire', 'Light all exposed fuel within 2.5 m. Widen ordinary flames by 50% and Blue Flame to 5 m.'],
  blueFlame: ['Blue Flame', 'fire', 'Requires Missing rolls. Infantry equipped with torches also carry blue fire. It burns active zombies only.'],
  winter: ['Winter survey', 'ice', 'Forecast the next cold march and count losses to exposure.'],
  shelter: ['Shelter maps', 'tent', 'Halt under cover for five supplies. Halve exposure.'],
  cache: ['Supply caches', 'chest', 'Set aside eight supplies. Reclaim them on a cold march.'],
  warmth: ['Warming posts', 'sun', 'Spend three fuel supplies to shelter one company.'],
  sledges: ['Sledge teams', 'cart', 'Bring every patient through snow at the expense of salvage.'],
  quarters: [
    'Winter quarters',
    'village',
    'Avoid exposure and rest the sick. Arrive late with lower morale.',
  ],
} as const;
export type Study = keyof typeof topics;
export const settings = {
  ledger: ['Unreserved', 'Reserve 8', 'Reserve 16'],
  carpentry: ['Balanced', 'Provisions', 'Stretchers'],
  forward: ['Rear depot', 'Forward'],
  contracts: ['One depot', 'Both wings'],
  flying: ['Ward beds', 'Mobile ward'],
  signals: 'company',
  survey: 'company',
  rotation: 'company',
  rally: 'company',
  instructors: 'company',
  search: 'company',
  vigil: 'company',
  rollcall: ['One escort', 'Second escort', 'Stores'],
} as const;
export type Setting = keyof typeof settings;
export type Research = {
  points: number;
  learned: Study[];
  edition?: 2;
  orders?: Partial<Record<Setting, number>>;
};
function branch(title: string, keys: [Study, Study, Study, Study, Study, Study] | [Study, Study, Study, Study, Study, Study, Study]) {
  const [root, left, right, a, b] = keys;
  const edges: Study[][] = [[], [root], [root], [left], [right], [a, b], [root]];
  return {
    title,
    nodes: keys.map((key, i) => {
      const [name, icon, effect] = topics[key];
      return {
        key,
        name,
        icon,
        effect,
        needs: edges[i],
        cost: [3, 8, 8, 18, 18, 35, 5][i],
        shortCost: [3, 3, 3, 5, 5, 6, 3][i],
      };
    }),
  };
}
export const branches = [
  branch('Supply train', ['ledger', 'carpentry', 'packing', 'spares', 'forward', 'contracts']),
  branch('Field care', ['nursing', 'relays', 'rounds', 'flying', 'leave', 'triage']),
  branch('Field command', ['signals', 'survey', 'drill', 'rotation', 'rally', 'instructors']),
  branch('Intelligence', ['surveyors', 'village', 'riders', 'landmarks', 'posts', 'atlas']),
  branch('The outbreak', ['rolls', 'search', 'watch', 'escort', 'vigil', 'rollcall', 'blueFlame']),
  branch('Winter road', ['winter', 'shelter', 'cache', 'warmth', 'sledges', 'quarters']),
  branch('Torches', ['wrappedWick', 'longThrow', 'strongPitch', 'balancedTorch', 'stormTorch', 'firePots']),
];
const nodes = branches.flatMap((b) => b.nodes);
export const findStudy = (key: unknown) => nodes.find((n) => n.key === key);
export const studied = (c: Campaign, key: Study) => Number(!!c.baggage?.research?.learned.includes(key));
// A co-op partner brings their own research. Sample the kit at the throw
// so a torch in flight and every patch of fire it lights keep that value.
export function torchKit(c: Campaign, id = 0) {
  const camp = c.wing && id >= c.wing.split ? c.wing.partner : c;
  const has = (key: Study) => !!camp.baggage?.research?.learned.includes(key);
  const pots = has('firePots');
  return {
    reach: has('balancedTorch') ? 20 : has('longThrow') ? 16 : 12,
    power: has('strongPitch') ? 1.5 : 1,
    duration: has('wrappedWick') ? 1.6 : 1,
    wet: has('stormTorch') ? .25 : 1,
    blue: has('blueFlame'),
    blueRadius: pots ? 5 : 3.5,
    radius: pots ? 2.25 : 1.5,
    pots,
  };
}
export type TorchKit = ReturnType<typeof torchKit>;
export const setting = (c: Campaign, key: Setting) =>
  studied(c, key) ? (c.baggage?.research?.orders?.[key] ?? 0) : 0;
export const startingPoints = 3;
export function researchPoints(c: Campaign) {
  return c.baggage?.research?.points ?? startingPoints + 2 * c.history.filter((r) => r.won).length;
}
// Original four-study trees remain valid. Only paid finals earn their two
// intermediate nodes. Migrate once on equip, without spending banked points.
function legacyPath(keys: Study[]) {
  return keys.flatMap((key) =>
    key === 'contracts' || key === 'triage' || key === 'instructors'
      ? [...findStudy(key)!.needs, key]
      : [key],
  );
}
export function validResearch(r: Research | undefined, companies: number) {
  if (r === undefined) return true;
  if (
    !r ||
    !Number.isSafeInteger(r.points) ||
    r.points < 0 ||
    !Array.isArray(r.learned) ||
    r.learned.length > nodes.length ||
    (r.edition !== undefined && r.edition !== 2)
  )
    return false;
  const seen = new Set<Study>();
  for (const key of r.edition === 2 ? r.learned : legacyPath(r.learned)) {
    const node = findStudy(key);
    if (!node || seen.has(key) || !node.needs.every((k) => seen.has(k))) return false;
    seen.add(key);
  }
  if (r.orders === undefined) return true;
  if (!r.orders || typeof r.orders !== 'object' || Array.isArray(r.orders)) return false;
  return Object.entries(r.orders).every(([k, n]) => {
    const key = k as Setting;
    if (!Object.hasOwn(settings, key) || !seen.has(key)) return false;
    const options = settings[key];
    return Number.isSafeInteger(n) && n >= 0 && n <= (options === 'company' ? companies : options.length - 1);
  });
}
export function researchBook(c: Campaign): Research {
  const r: Research = (c.baggage!.research ??= { points: researchPoints(c), learned: [], edition: 2 });
  if (!r.edition) {
    r.learned = legacyPath(r.learned);
    r.edition = 2;
  }
  return r;
}
