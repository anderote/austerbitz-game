import type { Battle } from './battle';
import { capacity } from './units';
import { enlisted, strength, troopCap, type Soldier } from './regiment';
import { setting, studied } from './studies';
import { arena, brook, decks, fronts, ranks, signalHills, type Point } from './world';

export type ScoutNote = Point & { text: string; kind: 'road' | 'wave' | 'watch' };
export function scoutNotes(b: Battle): ScoutNote[] {
  const { map, c, plan } = b,
    notes: ScoutNote[] = [];
  const edge = arena(map);
  if (studied(c, 'village')) {
    const bridges = decks[map].slice().sort((a, b) => Math.abs(a) - Math.abs(b));
    const n = 1 + studied(c, 'landmarks');
    for (let i = 0; i < n; i++) {
      const x = bridges[i],
        hill = signalHills[map][i];
      if (x != null)
        notes.push({
          kind: 'road',
          x,
          z: brook(x, map),
          text: `Crossing ${i + 1} · ${x < 0 ? 'West' : x > 0 ? 'East' : 'Centre'}`,
        });
      else if (hill) notes.push({ ...hill, kind: 'road', text: hill.name + ' · High ground' });
    }
  }
  if (plan.total && studied(c, 'riders')) {
    for (let i = 0; i < Math.min(plan.waveCounts.length, 1 + studied(c, 'posts')); i++) {
      const side = plan.fronts[i];
      notes.push({
        kind: 'wave',
        x: (side - 1) * edge.right * 0.55,
        z: edge.front + 13 + i * 12,
        text: `Wave ${i + 1} · ${fronts[side]} · ${plan.waveCounts[i].toLocaleString('en-US')}${plan.guns[i] ? ' · ' + plan.guns[i] + ' guns' : ''}`,
      });
    }
  }
  if (studied(c, 'watch') && b.blight?.active) {
    for (const site of b.blight.sources) {
      if (site.phase === 'sealed' || site.phase === 'spent') continue;
      const phase =
        site.phase === 'quiet'
          ? 'Wave ' + site.wave
          : site.phase === 'stirring'
            ? Math.max(0, Math.ceil(site.due - b.time)) + 's'
            : 'Rising';
      notes.push({
        kind: 'watch',
        x: site.x,
        z: site.z,
        text: `${site.kind} · ${phase} · ${site.left || site.size} dead`,
      });
    }
  }
  return notes;
}

// Opening instructions run once, through the same navigation and reservation
// checks as player orders. Timed reinforcements and garrisons stay put.
export function assignDuty(b: Battle) {
  const o = b.orders;
  if (!o?.active) return;
  const send = (id: number, point: Point | undefined, label: string) => {
    const s = b.squads[id];
    if (!s?.men.length || !point || s.order.station || s.queue.length || !b.onField(id)) return;
    if (b.move(id, { ...s.order, x: point.x, z: point.z })) b.message(ranks[id] + ' · ' + label);
  };
  const next = o.script.path[1];
  send(setting(b.c, 'signals') - 1, o.marks[0], o.step?.name ?? 'Duty roster');
  if (next) send(setting(b.c, 'instructors') - 1, o.sites[next.at[0]], next.name);
}

// Only men recorded missing on the road can come home. The original roll
// and its loss stay in the journal. The soldier retains his name and XP.
export class SearchParty {
  seconds = 0;
  found?: Soldier;
  escorted = 0;
  stores = 0;
  status = '';
  private readonly mode: number;
  private readonly escort: boolean;
  readonly company: number;
  constructor(readonly b: Battle) {
    this.company = b.c.route?.replay ? -1 : setting(b.c, 'search') - 1;
    this.mode = setting(b.c, 'rollcall');
    this.escort = !!studied(b.c, 'escort');
  }
  get busy() {
    return this.company >= 0 && this.seconds < (this.mode ? 30 : this.escort ? 20 : 10);
  }
  private missing() {
    const { c } = this.b;
    const vacancies = c.companies.map((co, i) => capacity(co.arm, c) > strength(c, i));
    return c.roster.find(
      (m) => m.struck === 'desertion' && m.fallen && m.role === 'private' && !m.aide && vacancies[m.company],
    );
  }
  private recover(m: Soldier | undefined) {
    const { c } = this.b;
    if (
      !m ||
      m.struck !== 'desertion' ||
      enlisted(c) >= troopCap(c) ||
      strength(c, m.company) >= capacity(c.companies[m.company].arm, c)
    )
      return false;
    m.fallen = 0;
    delete m.struck;
    m.returnDay = c.night + 1;
    m.deeds.push('Day ' + c.night + ' · Escorted home by ' + ranks[this.company]);
    this.escorted++;
    this.b.message(m.name + ' returned to the roll');
    return true;
  }
  advance(dt: number) {
    const s = this.b.squads[this.company];
    if (!this.busy || !s?.men.length || s.routing) return;
    const start = this.seconds;
    this.seconds = start + dt;
    // At 24 simulation ticks/s the last tick may land a few ulps short.
    if (Math.abs(this.seconds - Math.round(this.seconds)) < 1e-8) this.seconds = Math.round(this.seconds);
    const crossed = (n: number) => start < n && this.seconds >= n;
    if (crossed(10)) {
      this.found = this.missing();
      if (this.found) this.stores += 2;
    }
    if (crossed(20) && this.escort && this.mode !== 2) this.recover(this.found);
    if (crossed(30)) {
      if (this.mode === 1) this.recover(this.missing());
      if (this.mode === 2) this.stores += 8;
    }
    this.status =
      ranks[this.company] +
      ' · ' +
      (this.seconds < 10
        ? 'Searching'
        : this.mode === 2
          ? 'Collecting stores'
          : this.escorted
            ? this.escorted + ' escorted'
            : this.found
              ? this.found.name
              : 'No stragglers');
  }
}
