import type { Arm, Building, Campaign } from './regiment';
import type { Formation } from './world';
import { corps } from './units';

// Regimental positions have no crew of their own. The occupant keeps every
// personal roll, promotion, banner and equipment bonus when moving in or out.
export const positions = {
  riflePit: {
    name: 'Sharpshooter pit',
    cost: 28,
    life: 315,
    icon: 'aim',
    arm: 'Infantry',
    desc: 'Infantry · Extra sight and accuracy. A low, open earthwork.',
    tiers: ['Rifle trench', 'Range markers', 'Chasseurs’ nest'],
    prices: [9, 15],
    buffs: { sight: 3, aim: 0.06, cover: 0.07 },
  },
  stockade: {
    name: 'Volley post',
    cost: 34,
    life: 430,
    icon: 'line',
    arm: 'Infantry',
    desc: 'Infantry · Faster volleys and extra damage inside a timber stockade.',
    tiers: ['Timber stockade', 'Supply gallery', 'Guard pavilion'],
    prices: [11, 18],
    buffs: { tempo: 0.1, power: 0.06, cover: 0.05 },
  },
  farmhouse: {
    name: 'Walled farm',
    cost: 44,
    life: 680,
    icon: 'fort',
    arm: 'Infantry',
    desc: 'Infantry · The courtyard bolsters defence, morale and recovery.',
    tiers: ['Farm court', 'Stone enclosure', 'Fortified manor'],
    prices: [13, 22],
    buffs: { cover: 0.16, spirit: 0.52, recovery: 0.06 },
  },
  bastion: {
    name: 'Gun terrace',
    cost: 48,
    life: 530,
    icon: 'wall',
    arm: 'Artillery',
    desc: 'Artillery · Extra range, fire rate and damage for the battery inside.',
    tiers: ['Earth terrace', 'Raised breastwork', 'Grand battery'],
    prices: [14, 21],
    buffs: { sight: 4, tempo: 0.08, power: 0.09, cover: 0.07 },
  },
  remount: {
    name: 'Cavalry yard',
    cost: 32,
    life: 350,
    icon: 'horse',
    arm: 'Cavalry',
    desc: 'Cavalry · Riders hit harder near the yard and recover between sorties.',
    tiers: ['Picket line', 'Remount stable', 'Horse depot'],
    prices: [9, 15],
    buffs: { power: 0.17, tempo: 0.1, recovery: 0.1, spirit: 0.35 },
  },
  redoubt: {
    name: 'Redoubt',
    cost: 56,
    life: 880,
    icon: 'fort',
    arm: 'Any company',
    desc: 'One full company. Right-click to garrison. The parapet absorbs 28% of damage. The rear is open.',
    tiers: ['Field redoubt', 'Crowned walls', 'Star fort'],
    prices: [15, 24],
    buffs: { spirit: 0.24, tempo: 0.05 },
  },
} as const;
export type Position = keyof typeof positions;
export type Post = Building & { kind: Position };
export const positionKinds = Object.keys(positions) as Position[];
export const isPosition = (k: string): k is Position => Object.hasOwn(positions, k);
export const isPost = (w: Building): w is Post => isPosition(w.kind);
export const tier = (w: Post) => w.tier ?? 1;
export function postOrder(w: Post, arm: Arm): Formation {
  return {
    x: w.x,
    z: w.z,
    angle: w.angle ?? 0,
    files:
      w.kind === 'redoubt'
        ? w.compact
          ? corps(arm) === 'Infantry'
            ? 9
            : corps(arm) === 'Cavalry'
              ? 6
              : 5
          : corps(arm) === 'Infantry'
            ? 18
            : corps(arm) === 'Cavalry'
              ? 11
              : 6
        : corps(arm) === 'Infantry'
          ? 16
          : corps(arm) === 'Cavalry'
            ? 10
            : 6,
    spread: corps(arm) === 'Infantry' ? undefined : corps(arm) === 'Cavalry' ? 1.66 : 2.3,
    station: true,
  };
}
export function assigned(f: Formation, w: Post) {
  return !!f.station && Math.abs(f.x - w.x) < 0.001 && Math.abs(f.z - w.z) < 0.001;
}
export function admits(kind: Position, arm: Arm) {
  return kind === 'redoubt' || positions[kind].arm === corps(arm);
}
type Buffs = {
  sight: number;
  aim: number;
  cover: number;
  tempo: number;
  power: number;
  spirit: number;
  recovery: number;
};
const base: Buffs = { sight: 0, aim: 0, cover: 0, tempo: 0, power: 0, spirit: 0, recovery: 0 };
export const doctrines = ['gold', 'blue'] as const;
export type Doctrine = (typeof doctrines)[number];
export const isDoctrine = (key: unknown): key is Doctrine => key === 'gold' || key === 'blue';
export const firstBranch = 3;
export const secondBranch = 8;
export const topTier = 12;
type Branch = { name: string; tiers: [string, string, string, string, string]; add: Partial<Buffs> };
export const paths: Record<Position, Record<Doctrine, Branch>> = {
  redoubt: {
    gold: {
      name: 'Old Guard',
      tiers: ['Drill court', 'Guard precinct', 'Imperial fortress', 'Eagle battlements', 'Guard citadel'],
      add: { power: 0.11, tempo: 0.07 },
    },
    blue: {
      name: 'Engineers',
      tiers: ['Sheltered court', 'Vaulted casemates', 'Iron citadel', 'Sappers’ crown', 'Vauban’s bastion'],
      add: { cover: 0.08, recovery: 0.14 },
    },
  },
  riflePit: {
    gold: {
      name: 'Lookouts',
      tiers: ['Forward scouts', 'Signal gallery', 'Eagle’s eyrie', 'Horizon gallery', 'Grand belvedere'],
      add: { sight: 2, aim: 0.04, power: 0.05 },
    },
    blue: {
      name: 'Skirmishers',
      tiers: ['Covered trench', 'Relief squads', 'Flying company', 'Double trench', 'Chasseur reserve'],
      add: { tempo: 0.12, cover: 0.05 },
    },
  },
  stockade: {
    gold: {
      name: 'Grenadiers',
      tiers: ['Shock post', 'Grenadier lodge', 'Old Guard post', 'Honor gallery', 'Grenadier court'],
      add: { power: 0.14, spirit: 0.35 },
    },
    blue: {
      name: 'Fusiliers',
      tiers: ['Reserve ranks', 'Relay lines', 'Grand fusillade', 'Upper gallery', 'Imperial fusiliers'],
      add: { tempo: 0.13, aim: 0.03 },
    },
  },
  farmhouse: {
    gold: {
      name: 'Infirmary',
      tiers: ['Ward kitchen', 'Field hospice', 'Hôtel des Invalides', 'Surgeons’ hall', 'Hospital manor'],
      add: { recovery: 0.23, spirit: 0.55 },
    },
    blue: {
      name: 'Stronghold',
      tiers: ['Iron gates', 'Martello keep', 'Stone citadel', 'Castle walk', 'Grand château'],
      add: { cover: 0.07, power: 0.06 },
    },
  },
  bastion: {
    gold: {
      name: 'Surveyors',
      tiers: [
        'Survey post',
        'Observer gallery',
        'Imperial observatory',
        'Watch platform',
        'Corps of surveyors',
      ],
      add: { sight: 4, aim: 0.05 },
    },
    blue: {
      name: 'Grand park',
      tiers: ['Field magazine', 'Supply train', 'Guard arsenal', 'Reserve gallery', 'Imperial park'],
      add: { power: 0.11, tempo: 0.1 },
    },
  },
  remount: {
    gold: {
      name: 'Pursuit',
      tiers: ['Relay yard', 'Courier post', 'Flying reserve', 'Relay squadron', 'Royal mews'],
      add: { sight: 2, power: 0.13 },
    },
    blue: {
      name: 'Life Guards',
      tiers: ['Guard stables', 'Veterinary yard', 'Imperial stud', 'Armoured stalls', 'Guard riding school'],
      add: { cover: 0.12, recovery: 0.18, spirit: 0.25 },
    },
  },
};
// The second choice is independent of the first. A garrison keeps its
// earlier training, with four additional ranks in its chosen service.
type Wing = { name: string; tiers: [string, string, string, string]; add: Partial<Buffs> };
export const wings: Record<Position, Record<Doctrine, Wing>> = {
  riflePit: {
    gold: {
      name: 'Guides',
      tiers: ['Guide post', 'Hillside path', 'Field signals', 'Vanguard lodge'],
      add: { sight: 1.5, aim: 0.02 },
    },
    blue: {
      name: 'Reliefs',
      tiers: ['Shelter bay', 'Second watch', 'Covered walk', 'Relief depot'],
      add: { recovery: 0.1, spirit: 0.26 },
    },
  },
  stockade: {
    gold: {
      name: 'Drill yard',
      tiers: ['Parade yard', 'Drum stand', 'Colour court', 'Guard square'],
      add: { power: 0.06, tempo: 0.05 },
    },
    blue: {
      name: 'Pioneers',
      tiers: ['Timber lining', 'Bracework', 'Oak gates', 'Gallery of honour'],
      add: { cover: 0.035, spirit: 0.34 },
    },
  },
  farmhouse: {
    gold: {
      name: 'Bell tower',
      tiers: ['Steeple stair', 'Lookout room', 'Bell loft', 'Signal spire'],
      add: { sight: 1.5, aim: 0.02 },
    },
    blue: {
      name: 'Provisioners',
      tiers: ['Bakehouse', 'Cistern', 'Field bakery', 'Company mess'],
      add: { recovery: 0.09, tempo: 0.045 },
    },
  },
  bastion: {
    gold: {
      name: 'Fire direction',
      tiers: ['Observation bay', 'Lookout tower', 'Gunners’ lodge', 'Battery command'],
      add: { sight: 2, power: 0.05 },
    },
    blue: {
      name: 'Field train',
      tiers: ['Cart yard', 'Covered park', 'Reserve crews', 'Depot of the Guard'],
      add: { tempo: 0.055, recovery: 0.1 },
    },
  },
  remount: {
    gold: {
      name: 'Outriders',
      tiers: ['Pony strings', 'Dispatch post', 'Flying patrol', 'Escort of honour'],
      add: { sight: 1.5, tempo: 0.055 },
    },
    blue: {
      name: 'Farriers',
      tiers: ['Water troughs', 'Tack room', 'Stable workshop', 'Veterinary school'],
      add: { power: 0.05, recovery: 0.12 },
    },
  },
  redoubt: {
    gold: {
      name: 'Signal corps',
      tiers: ['Lanterns', 'Signal mast', 'Telegraph', 'Command tower'],
      add: { sight: 1, tempo: 0.045, spirit: 0.23 },
    },
    blue: {
      name: 'Citadel guard',
      tiers: ['Outer gallery', 'Refuge', 'Garrison ward', 'Last bastion'],
      add: { cover: 0.045, recovery: 0.09 },
    },
  },
};
function buffsAt(k: Position, n: number, path?: Doctrine, wing?: Doctrine) {
  const out = { ...base };
  const add = (buffs: Partial<Buffs>, times: number) => {
    for (const [stat, each] of Object.entries(buffs)) out[stat as keyof Buffs] += each * times;
  };
  add(positions[k].buffs, Math.min(n, firstBranch));
  if (path && n > firstBranch) add(paths[k][path].add, Math.min(n, secondBranch) - firstBranch);
  if (wing && n > secondBranch) add(wings[k][wing].add, n - secondBranch);
  return out;
}
// Reuse the same resolved object for every soldier on a given step.
const levels = Object.fromEntries(
  positionKinds.map((k) => [
    k,
    Array.from({ length: topTier }, (_, i) => [
      buffsAt(k, i + 1, 'gold', 'gold'),
      buffsAt(k, i + 1, 'blue', 'gold'),
      buffsAt(k, i + 1, 'gold', 'blue'),
      buffsAt(k, i + 1, 'blue', 'blue'),
    ]),
  ]),
) as Record<Position, Buffs[][]>;
export function advantageOf(kind: Position, n: number, path?: Doctrine, wing?: Doctrine) {
  const rank = Math.min(n, !path ? firstBranch : !wing ? secondBranch : topTier);
  return levels[kind][rank - 1][(path === 'blue' ? 1 : 0) + (wing === 'blue' ? 2 : 0)];
}
export const stationBonus = (w?: Post) =>
  w && w.life > 0 ? advantageOf(w.kind, tier(w), w.path, w.wing) : base;
export function postTitle(w: Post, n = tier(w), choice = w.path, wing = w.wing) {
  if (n <= firstBranch || !choice) return positions[w.kind].tiers[Math.min(firstBranch, n) - 1];
  if (n > secondBranch && wing) return wings[w.kind][wing].tiers[n - secondBranch - 1];
  return paths[w.kind][choice].tiers[Math.min(n, secondBranch) - firstBranch - 1];
}
export function upgradeCost(w: Post, c?: Campaign) {
  const n = tier(w),
    prices = positions[w.kind].prices;
  const price =
    n >= topTier
      ? 0
      : n < firstBranch
        ? prices[n - 1]
        : Math.round(prices[1] * (1.18 + 0.17 * (n - firstBranch)));
  return Math.round(price * (1 - 0.1 * (c?.tech.plans ?? 0)));
}
export const wallGain = (kind: Position) => Math.round(positions[kind].life * 0.2);
export function bonuses(kind: Position, n: number, path?: Doctrine, wing?: Doctrine) {
  return describeBonus(kind, advantageOf(kind, n, path, wing));
}
export function describeBonus(kind: Position, a: Partial<Buffs>) {
  const labels = [
    a.sight && '+' + a.sight + (kind === 'remount' ? ' m pursuit' : ' m sight'),
    a.aim && '+' + Math.round(a.aim * 100) + ' accuracy',
    a.tempo && '+' + Math.round(a.tempo * 100) + (kind === 'remount' ? '% attack rate' : '% fire rate'),
    a.power && '+' + Math.round(a.power * 100) + '% damage',
    a.cover && '−' + Math.round(a.cover * 100) + '% damage taken',
    a.spirit && '+' + a.spirit.toFixed(2) + ' morale/s',
    a.recovery && '+' + a.recovery.toFixed(2) + ' HP/s',
  ];
  return labels.filter(Boolean).join(' · ');
}
export type Improvement = Doctrine | 'steps' | 'walls';
export const maxWalls = 10;
export const wallLevel = (w: Post) => Math.min(tier(w), firstBranch) + (w.masonry ?? 0);
export const stepCost = 6;
export const canStep = (w: Post) => !w.compact && w.kind !== 'remount';
export function wallCost(w: Post, c: Campaign) {
  return wallLevel(w) >= maxWalls
    ? 0
    : tier(w) < firstBranch
      ? upgradeCost(w, c)
      : Math.round((9 + wallLevel(w) * 2) * (1 - 0.1 * (c.tech.plans ?? 0)));
}
export function raisePosition(c: Campaign, w: Post, choice?: Improvement) {
  const n = tier(w);
  if (!c.works.includes(w) || c.status !== 'camp' || w.life <= 0) return false;
  if (choice === 'steps') {
    if (!canStep(w) || (w.steps ?? 0) >= 3 || c.stores < stepCost) return false;
    c.stores -= stepCost;
    w.cost += stepCost;
    w.steps = (w.steps ?? 0) + 1;
    return true;
  }
  if (choice === 'walls') {
    const price = wallCost(w, c);
    if (!price || price > c.stores) return false;
    if (n >= firstBranch) {
      w.masonry = (w.masonry ?? 0) + 1;
      c.stores -= price;
      w.cost += price;
      w.max += wallGain(w.kind);
      w.life += wallGain(w.kind);
      return true;
    }
    choice = undefined;
  }
  const cost = upgradeCost(w, c);
  if (!cost || cost > c.stores) return false;
  if (n === firstBranch) {
    if (!isDoctrine(choice)) return false;
    w.path = choice;
  } else if (n === secondBranch) {
    if (!isDoctrine(choice)) return false;
    w.wing = choice;
  } else if (choice !== undefined && choice !== (n > secondBranch ? w.wing : w.path)) return false;
  c.stores -= cost;
  w.tier = n + 1;
  w.cost += cost;
  // Upgrades leave existing damage intact.
  const hp = n < firstBranch ? wallGain(w.kind) : 0;
  w.max += hp;
  w.life += hp;
  return true;
}
