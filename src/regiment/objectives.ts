import { Stragglers } from './stragglers';
import { outpostSite } from './outpost-sites';
import { marches } from './march-routes';
import type { Campaign } from './regiment';
import { campaignLength, stageAt } from './road';
import type { Battle } from './battle';
import { fieldIndex, dist2, ranks, signalHills, type Point } from './world';
import type { Dispatch } from './career';

const calls = [
  {
    x: -14,
    z: -14,
    prop: 'courier' as const,
    name: 'The stranded courier',
    text: 'A courier is hiding under a broken sledge. Bring back his satchel of dispatches.',
    stores: 18,
    glory: 1,
    repair: 0,
  },
  {
    x: 28,
    z: -16,
    prop: 'chest' as const,
    name: 'The surgeon’s chest',
    text: 'The infirmary cart overturned in the dark. Salvage its supplies before the snow buries them.',
    stores: 36,
    glory: 0,
    repair: 0,
  },
  {
    x: -27,
    z: -11,
    prop: 'granary' as const,
    name: 'The miller’s family',
    text: 'Lights are still burning in the granary. Lead the miller and his family to the wagons.',
    stores: 10,
    glory: 1,
    repair: 10,
  },
  {
    x: 14,
    z: -28,
    prop: 'patrol' as const,
    name: 'The missing patrol',
    text: 'The last visible lantern marks the route taken by the pickets carrying the message.',
    stores: 18,
    glory: 2,
    repair: 0,
  },
  {
    x: -2,
    z: -29,
    prop: 'colours' as const,
    name: 'The lost colours',
    text: 'Recover the standard of a regiment that never reached the bridge.',
    stores: 25,
    glory: 2,
    repair: 0,
  },
  {
    x: -31,
    z: -14,
    prop: 'wheel' as const,
    name: 'The wheelwright',
    text: 'An old coachman knows how to get the broken carts moving again. Escort him to the crossing.',
    stores: 12,
    glory: 1,
    repair: 22,
  },
  {
    x: 21,
    z: -15,
    prop: 'dispatch' as const,
    name: 'The final dispatch',
    text: 'Army headquarters requires confirmation that the road remains under French control.',
    stores: 50,
    glory: 3,
    repair: 12,
  },
];
export const HOLD_SECONDS = 8;
export const RADIUS = 5.2;
export const patrolRadius = 23;
const screenQuota = 16;
const packs = 3;
type Task = 'hold' | 'escort' | 'signal' | 'forage' | 'colours' | 'screen';
export type Mission = (typeof calls)[number] & { kind: Task | 'recon' };
export const fixedPost = (site: Mission) =>
  site.kind !== 'recon' && site.kind !== 'forage' && site.kind !== 'colours';

// Keep these attached to the field, including in chapter play and replays.
// The opening six give the player each assignment once.
export function assignment(f: Dispatch): Task {
  const first: Task[] = ['hold', 'signal', 'escort', 'forage', 'screen', 'colours'];
  if (f.id < first.length) return first[f.id];
  if (f.name === 'Waterloo') return 'colours';
  if (f.chapter === 'russia')
    return (
      (
        [
          'escort',
          'forage',
          'signal',
          'colours',
          'escort',
          'screen',
          'hold',
          'forage',
          'escort',
          'screen',
          'signal',
          'escort',
        ] as Task[]
      )[f.index] ?? 'hold'
    );
  const roll = (f.id + f.index * 3 + Math.floor(f.id / 4)) % 5;
  if (roll === 0) return 'hold';
  if (roll === 1) return 'colours';
  if (['Pass', 'Plateau', 'Ridge', 'Coast'].includes(f.type)) return roll === 3 ? 'screen' : 'signal';
  if (['Village', 'Town', 'City', 'Crossing'].includes(f.type)) return roll === 4 ? 'screen' : 'escort';
  if (['Ice', 'Snow', 'Marsh', 'Farms', 'Desert'].includes(f.type)) return roll === 2 ? 'escort' : 'forage';
  return roll === 3 ? 'signal' : 'screen';
}
export function request(day: number, march: boolean | Campaign = false): Mission {
  const base: Mission = { ...calls[(day - 1) % calls.length], kind: 'hold' };
  if (!march || (typeof march === 'object' && !march.route)) return base;
  const stage = stageAt(day, typeof march === 'object' ? march : undefined);
  const [x, z, name, text] = stage.dispatch;
  const mission = { ...base, x, z, name, text };
  if (typeof march === 'object' && march.route && !march.route.custom)
    Object.assign(mission, outpostSite(fieldIndex(march,day)));
  const f = stage.field;
  if (!f || typeof march !== 'object' || !march.route || march.route.custom || (!march.route.grand && day>campaignLength(march))) return mission;
  const route = day <= campaignLength(march) && marches[f.name];
  if (route)
    return {
      ...mission,
      ...route.lookout,
      kind: 'recon',
      text: 'Halt a company at the blue diamond for 3 seconds before locating the reserve or capturing the first post.',
    };
  let kind = assignment(f);
  // Small training columns have no field service and therefore no drops.
  if ((kind === 'forage' || kind === 'colours') && march.companies.length < 6) kind = 'signal';
  switch (kind) {
    case 'forage':
      return {
        ...mission,
        kind,
        name: 'For the baggage train',
        text: 'Recover three supply packs from the field. Pass through the rings left by the enemy. Any company can help.',
      };
    case 'colours':
      return {
        ...mission,
        kind,
        name: 'A trophy for the regiment',
        text: 'Capture an enemy standard and keep it until victory. Keep troops in its ring for 4 seconds, even on the march, then protect the bearer.',
      };
    case 'signal':
      return {
        ...mission,
        kind,
        prop: 'patrol',
        text: 'Light the two signal posts in sequence to reveal enemy reserves. A second company can take the next post.',
      };
    case 'escort':
      return {
        ...mission,
        kind,
        prop: 'courier',
        text:
          f.chapter === 'russia' ? text : 'Bring the stranded party from ' +
          name +
          ' to the rear. Keep the same company with them until they arrive.',
      };
    case 'screen':
      return {
        ...mission,
        kind,
        prop: 'patrol',
        text:
          'Cover ' +
          name +
          '. Defeat ' +
          screenQuota +
          ' enemies inside the gold perimeter. Your men can fire from outside it.',
      };
    default:
      return mission;
  }
}
export const reward = (mission: Mission) =>
  [
    mission.stores ? '+' + mission.stores + ' crowns' : '',
    mission.glory ? '+' + mission.glory + ' renown' : '',
    mission.repair ? '+' + mission.repair + '% convoy' : '',
  ]
    .filter(Boolean)
    .join(' · ');

export function instructions(m: Mission) {
  switch (m.kind) {
    case 'escort':
      return 'Keep 3 men at the star for 3s. Press Shift+O for home and wait there with all 3 stragglers. A rescue party can take over if the escort breaks.';
    case 'signal':
      return 'Keep 3 men at each star for 2s before wave 3.';
    case 'hold':
      return 'Hold the star with 5 men of one company for 8s before wave 3.';
    default:
      return '';
  }
}

export class Sortie {
  private holding = -1;
  private next?: Point;
  private cleared = 0;
  readonly rescue?: Stragglers;
  escort = -1;
  get second() {
    return !!this.next;
  }
  get waitingForReturn() {
    return this.b.objective === 'open' && this.escort >= 0;
  }
  constructor(
    private b: Battle,
    readonly site: Mission,
  ) { if(site.kind==='escort') this.rescue=new Stragglers(site) }
  get seconds() {
    return this.site.kind === 'recon'
      ? 3
      : this.site.kind === 'signal'
        ? 2
        : this.site.kind === 'escort'
          ? 3
          : HOLD_SECONDS;
  }
  get target() {
    return this.next ?? this.site;
  }
  get marked() {
    return fixedPost(this.site) && (this.b.objective === 'open' || this.b.objective === 'waiting');
  }
  get text() {
    const { kind } = this.site;
    if (kind === 'escort' && this.next) return ranks[this.escort] + ' · Bring the party home';
    if (kind === 'signal') return 'Signal post ' + (this.next ? '2' : '1') + ' / 2';
    if (kind === 'screen') return this.site.name + ' · ' + this.cleared + ' / ' + screenQuota;
    if (kind === 'forage') return 'Supply packs · ' + (this.b.duty?.recovered ?? 0) + ' / ' + packs;
    if (kind === 'colours') {
      const holder = this.b.duty?.citations.colours[0]?.company;
      return holder === undefined ? 'Capture enemy colours' : 'Guard the colours · ' + ranks[holder];
    }
    return this.site.name;
  }
  get status() {
    return fixedPost(this.site) && this.site.kind !== 'screen'
      ? this.text + ' · ' + Math.floor(this.b.held) + ' / ' + this.seconds + 's'
      : this.text;
  }
  get fraction() {
    return this.site.kind === 'screen' ? this.cleared / screenQuota : this.b.held / this.seconds;
  }
  get pin() {
    return this.site.kind === 'screen'
      ? String(screenQuota - this.cleared)
      : Math.ceil(this.seconds - this.b.held) + 's';
  }
  get timed() {
    return this.site.kind === 'hold' || this.site.kind === 'signal';
  }
  private complete(id: number) {
    const b = this.b;
    if (id < 0 || b.objective !== 'open') return;
    b.objective = 'held';
    b.held = this.seconds;
    b.heldBy = id;
    b.resolve = Math.min(100, b.resolve + this.site.repair);
    b.message(ranks[id] + ' · ' + this.site.name + ' complete', true);
    const { x, z } = fixedPost(this.site) ? this.target : b.squads[id].at;
    b.effects.push({ kind: 'rally', x, z, ci: id });
  }
  defeated(p: Point, company: number) {
    if (
      this.site.kind === 'screen' &&
      this.b.objective === 'open' &&
      dist2(p, this.site) <= patrolRadius ** 2 &&
      ++this.cleared >= screenQuota
    )
      this.complete(company);
  }
  // Captured standards can be lost again right up to settlement.
  settle(won: boolean) {
    if (this.site.kind !== 'colours') return;
    const id = this.b.duty?.citations.colours[0]?.company;
    if (won && id !== undefined) this.complete(id);
    else this.b.objective = 'closed';
  }
  private onStation() {
    if (this.b.rescueRoutes.swarmed(this.target)) return -1;
    if (this.escort >= 0 && !this.rescue?.together(this.target)) return -1;
    const needed = this.site.kind === 'hold' ? 5 : 3;
    for (const s of this.b.squads) {
      if (s.routing > 0 || (this.escort >= 0 && s.id !== this.escort)) continue;
      let count = 0;
      for (const m of s.men)
        if (m.hp > 0 && dist2(m, this.target) < RADIUS * RADIUS && ++count >= needed) return s.id;
    }
    return -1;
  }
  update(dt: number) {
    const b = this.b,
      { kind } = this.site;
    if (b.objective !== 'open') return;
    if (kind === 'recon') {
      const march = b.orders?.march;
      if (march?.scout !== undefined) this.complete(march.scout);
      else if (march?.confirmed) b.objective = 'closed';
      return;
    }
    if (kind === 'forage') {
      if (b.duty && b.duty.recovered >= packs) this.complete(b.duty.lastCollector);
      return;
    }
    if (kind === 'colours' || kind === 'screen') return;
    if (this.escort >= 0) {
      const s = b.squads[this.escort];
      const party = this.rescue!;
      if (s.routing > 0 || s.fleeing || s.men.length < 3) {
        party.stop();
        if(party.lead.distance>.4){
          this.site.x=party.lead.x;
          this.site.z=party.lead.z;
        }
        this.next = undefined;
        this.escort = this.holding = -1;
        b.held = 0;
        b.message('Escort scattered · Pick the party up at the star', true);
        return;
      }
      party.follow(b,s,this.target,dt);
    }
    const id = this.onStation();
    if (this.holding !== id) {
      this.holding = id;
      b.held = 0;
    }
    if (id < 0) return;
    b.held += dt;
    if (b.held < this.seconds - 0.0001) return;
    if (!this.next && (kind === 'escort' || kind === 'signal')) {
      if (kind === 'escort') {
        this.escort = id;
        this.next = b.roads.space({ x: b.ward.x + (b.ward.x > 0 ? -10 : 10), z: b.ward.z - 6 });
        b.message(ranks[id] + ' has the party · Press Shift+O to escort them home', true);
      } else {
        const hill = signalHills[b.map][this.site.x >= 0 ? 0 : 1];
        this.next = b.roads.space({ x: hill.x, z: hill.z });
        b.message('First signal lit · Send a company to the second star', true);
      }
      b.held = 0;
      this.holding = -1;
      return;
    }
    if (kind === 'signal' && b.orders) b.orders.revealed = true;
    this.complete(id);
  }
}
