import type { DispatchOrders, Instruction } from './orders-book';
import type { Campaign } from './regiment';
import { passage } from './passage';

// Each order can be completed without technologies, a particular army
// composition or a surviving staff officer. Branches grant a trade-off.
export const russianOrders: DispatchOrders[] = [
  {
    engagement: 'assault',
    victory: true,
    path: [
      {
        action: 'take',
        name: 'Secure the suburbs',
        at: ['west', 'east'],
        labels: ['Cemetery', 'River road'],
        seconds: 9,
        brief:
          'Ney is on the left, the Poles on the right. Split the column or take the approaches one by one.',
      },
      {
        action: 'breach',
        name: 'Open the southern gate',
        at: ['line'],
        labels: ['Mstislavl Gate'],
        seconds: 14,
        brief:
          'Shell the timber barricade in the opening or halt infantry at its foot. The brick towers will stand.',
      },
      {
        action: 'stand',
        name: 'Hold Cathedral Hill',
        at: ['crest'],
        labels: ['Cathedral Hill'],
        seconds: 22,
        wave: 2,
      },
    ],
  },
  {
    engagement: 'pursuit',
    victory: true,
    path: [
      { action: 'scout', name: 'Find the rear guard', at: ['crest'], labels: ['Uja hill'], seconds: 8 },
      {
        action: 'take',
        name: 'Cut a road out of Usvyatye',
        at: ['gate', 'orchard'],
        labels: ['South road', 'Dnieper track'],
        choice: true,
        seconds: 7,
      },
      { action: 'stand', name: 'Hold the post road', at: ['upper'], labels: ['Usvyatye'], seconds: 12 },
    ],
  },
  {
    engagement: 'salvage',
    victory: true,
    path: [
      {
        action: 'take',
        name: 'Ford the river',
        at: ['ford', 'bridge'],
        labels: ['West ford', 'East ford'],
        choice: true,
        seconds: 5,
      },
      { action: 'bucket', name: 'Save the market', at: ['line'], labels: ['Market well'], seconds: 15 },
      {
        action: 'choose',
        name: 'Issue orders at the granary',
        at: ['gate'],
        labels: ['Granary'],
        seconds: 5,
        prompt: 'market',
      },
    ],
  },
  {
    engagement: 'sectors',
    path: [
      {
        action: 'take',
        name: 'Capture the outer defences',
        brief: 'Take both banks of the ravine. Send a supporting wing to Borodino or Utitsa to hold one Russian column away from the centre.',
        at: ['west', 'east'],
        labels: ['Kolocha bank', 'Bagration flèches'],
        seconds: 9,
      },
      {
        action: 'take',
        name: 'Storm the Great Redoubt',
        brief: 'Bring up the guns. Keep infantry on the mound as the second wave arrives and the Russian reserves turn toward the redoubt.',
        at: ['upper'],
        labels: ['Raevsky battery'],
        seconds: 16,
        wave: 2,
      },
    ],
  },
  {
    engagement: 'armistice',
    victory: true,
    path: [
      {
        action: 'accord',
        name: 'Meet the Russian envoy',
        at: ['line'],
        labels: ['Hospital gardens'],
        seconds: 6,
      },
      {
        action: 'escort',
        name: 'Evacuate the gardens',
        at: ['upper'],
        labels: ['Wounded'],
        to: 'rear',
        via: 'line',
        loads: ['wounded', 'wounded', 'wounded', 'foot'],
        seconds: 0,
      },
      {
        action: 'retire',
        name: 'Close the hospital lane',
        at: ['rear'],
        labels: ['Last dressing post'],
        seconds: 8,
      },
    ],
  },
  {
    engagement: 'inferno',
    victory: true,
    posts: [
      ['orchard', 'Arbat stores'],
      ['gate', 'East warehouse'],
    ],
    path: [
      { action: 'take', name: 'Break into the chosen depot', at: ['seat'], seconds: 6 },
      {
        action: 'bucket',
        name: 'Keep the water chain open',
        at: ['line', 'seat'],
        labels: ['River gate', 'Depot'],
        seconds: 21,
        brief:
          'Post men at the river gate and at the warehouse together. Send two companies. They carry water to each burning roof.',
      },
      {
        action: 'escort',
        name: 'Lead the families out',
        at: ['seat'],
        to: 'rear',
        via: 'line',
        loads: ['civilians', 'civilians', 'wounded'],
        seconds: 0,
      },
    ],
  },
  {
    engagement: 'bridgehead',
    victory: true,
    path: [
      {
        action: 'take',
        name: 'Reach the far bank',
        at: ['west', 'east'],
        labels: ['Mill dam', 'Road bridge'],
        choice: true,
        seconds: 7,
        brief:
          'The mill dam is narrow. Send a company to the road bridge to help the engineers lay the missing planks.',
      },
      { action: 'relieve', name: 'Relieve the monastery', at: ['line'], labels: ['Monastery'], seconds: 12 },
      {
        action: 'link',
        name: 'Hold both ends of Borovskaya',
        at: ['upper', 'line'],
        labels: ['Cathedral Square', 'Monastery'],
        seconds: 23,
        wave: 2,
      },
      {
        action: 'stand',
        name: 'Secure the Kaluga exit',
        at: ['crest'],
        labels: ['Kaluga road'],
        seconds: 11,
      },
    ],
  },
  {
    engagement: 'causeway',
    victory: true,
    path: [
      { action: 'scout', name: 'Follow the screen', at: ['upper'], labels: ['Raised road'], seconds: 7 },
      {
        action: 'stand',
        name: 'Form square on the causeway',
        at: ['line'],
        labels: ['Wood line'],
        seconds: 14,
        special: 'square',
      },
      {
        action: 'retire',
        name: 'Fall back past the guns',
        at: ['road'],
        labels: ['Kremenskoye road'],
        seconds: 8,
      },
      {
        action: 'retire',
        name: 'Bring the rear guard through',
        at: ['rear'],
        labels: ['Rally point'],
        seconds: 5,
      },
    ],
  },
  {
    engagement: 'raid',
    victory: true,
    path: [
      {
        action: 'take',
        name: 'Slip past the sentries',
        at: ['orchard', 'gate'],
        labels: ['West mill', 'East mill'],
        seconds: 6,
        choice: true,
        brief: 'Hold Fire. Stay out of the sentries’ light and at least 5 m away. Gunfire wakes the whole camp.',
      },
      {
        action: 'choose',
        name: 'Recover the burial rolls',
        at: ['upper'],
        labels: ['Timber church'],
        seconds: 5,
        prompt: 'signal',
      },
      { action: 'retire', name: 'Leave by the mill road', at: ['road'], labels: ['Mill road'], seconds: 7 },
    ],
  },
  {
    engagement: 'escape',
    victory: true,
    path: [
      {
        action: 'stand',
        name: 'Cover the Losmina defile',
        at: ['line'],
        labels: ['Losmina ravine'],
        seconds: 16,
      },
      {
        action: 'retire',
        name: 'Double back in the fog',
        at: ['road'],
        labels: ['Old post road'],
        seconds: 6,
      },
      {
        action: 'evacuate',
        name: 'Bring 40% to the ice',
        at: ['rear'],
        labels: ['Dnieper bend'],
        seconds: 5,
      },
    ],
  },
  {
    engagement: 'salvageTrain',
    victory: true,
    path: [
      {
        action: 'link',
        name: 'Sort the stragglers',
        at: ['west', 'east'],
        labels: ['West bridge', 'East bridge'],
        seconds: 12,
      },
      {
        action: 'choose',
        name: 'Assign the last horses',
        at: ['upper'],
        labels: ['College'],
        seconds: 5,
        prompt: 'horses',
      },
      {
        action: 'escort',
        name: 'Get the train across',
        at: ['upper'],
        labels: ['College'],
        to: 'road',
        via: 'span',
        loads: ['sappers', 'train', 'sappers'],
        seconds: 0,
      },
    ],
  },
  {
    victory: true,
    path: [
      { action: 'cross', name: 'Keep both crossings open', at: ['ford', 'bridge'], seconds: passage.seconds },
      {
        action: 'retire',
        name: 'Withdraw the rear guard',
        at: ['road'],
        labels: ['Zembin road'],
        seconds: 9,
      },
    ],
  },
];

export const fieldDecisions = {
  market: [
    ['Save the grain', 'Recover 24 supplies. Each surplus ration sells for a crown.'],
    ['Send the scouts', 'Reveal the enemy approach at Borodino and delay the cavalry raid.'],
  ],
  signal: [
    ['Light the beacons', 'Call in the lost patrol and draw the enemy to the church.'],
    ['Keep silent', 'Keep the road quiet. The next field starts with scouts already out.'],
  ],
  horses: [
    ['Keep the forges', 'Éblé gets his tools. The bridges will go up faster and repairs take less time.'],
    ['Save the stores', 'Recover 36 supplies. Sell any surplus for one crown each.'],
  ],
} as const satisfies Record<
  NonNullable<Instruction['prompt']>,
  readonly [readonly [string, string], readonly [string, string]]
>;

export type FieldDecision = { prompt: keyof typeof fieldDecisions; first: boolean };

// Only an order actually carried out by this column can affect its next
// posting. A replay or an abandoned attempt cannot donate scouts or tools.
export function carriedOrder(c: Campaign, script: DispatchOrders) {
  if (!c.route || c.route.replay || c.route.custom) return;
  const previous = c.history[c.night - 2];
  const o = previous?.orders;
  if (!previous?.won || !o?.choice || o.met !== o.given || o.withdrawal) return;
  const { prompt, first } = o.choice;
  const next = { market: 3, signal: 9, horses: 11 }[prompt];
  if (script !== russianOrders[next]) return;
  if (prompt === 'horses')
    return first
      ? { tools: true, text: 'Orsha forges · Faster bridge work and repairs' }
      : { text: 'Stores saved at Orsha · The engineers have hand tools only' };
  if (first) return;
  return {
    scouts: true,
    text:
      prompt === 'market'
        ? 'Scouts from the market · Cavalry delayed 25 seconds'
        : 'Silent retreat · Scouts have sighted the reserve',
  };
}
