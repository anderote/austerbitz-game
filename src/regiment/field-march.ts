import type { Appearance, Battle, Squad } from './battle';
import { formColumns, type Detachment } from './columns';
import type { MarchPoint, MarchRoute } from './march-routes';
import { phase } from './road';
import { mounted } from './units';
import { dist2, ranks } from './world';

// A distant force is committed at deployment, but has no visible figures,
// targets or simulation cost until scouts report it or a column approaches.
export class FieldMarch {
  readonly second: MarchPoint;
  readonly parties = new Set<number>();
  private readonly hidden: Appearance[][] = [[], []];
  private nextLook = 0;
  private reserve?: Detachment;
  scoutTime = 0;
  scout?: number;
  private observer = -1;
  private reported = false;
  constructor(
    readonly b: Battle,
    readonly route: MarchRoute,
  ) {
    this.second = route.alternatives[Math.imul(b.c.seed ^ b.map, 2654435761) >>> 31];
  }
  get pending() {
    return this.hidden[0].length + this.hidden[1].length;
  }
  get confirmed() {
    return this.reported || this.parties.size > 0;
  }
  get returning() {
    return [...this.parties].filter((id) => this.b.squads[id].men.length && !this.b.squads[id].fleeing);
  }
  get instruction() {
    const ids = this.returning;
    return ids.length
      ? 'Bring ' +
          ids
            .slice(0, 4)
            .map((i) => ranks[i])
            .join(' / ') +
          (ids.length > 4 ? '…' : '') +
          ' from ' +
          this.route.first.name
      : 'Send any surviving company';
  }
  get indicator() {
    if (this.parties.size) return;
    return this.confirmed ? this.second : this.route.lookout;
  }
  get intelligence() {
    if (this.b.state === 'deploy') return this.route.advice;
    if (this.parties.size) return this.response || 'Hold the second post for 12 s';
    if (this.confirmed)
      return (this.scout !== undefined ? 'Scouted · ' : 'Reserve · ') + this.b.plan.regiments[1] + ' posted';
    return this.scoutTime
      ? 'Observing · ' + Math.ceil(3 - this.scoutTime) + ' s'
      : 'Reserve unseen · Scout for 3 s';
  }
  deploy() {
    const { b } = this;
    for (const [i, p] of [this.route.first, this.second].entries()) {
      const entries = this.hidden[i];
      let n = -1;
      for (const a of formColumns(b.map, i + 1, phase(b.c), b.plan.fronts[i], b.plan.regiments[i])) {
        const { unit, flank, row } = a.troop;
        // First line on the green. Supports guard the open side of the
        // hamlet, then a second line behind it. Leave the buildings clear.
        if (!unit.post) n++;
        if (i === 1 && n === 1) this.reserve = unit;
        unit.post ??= { x: p.x - Math.sign(p.x) * (n % 2) * 28, z: p.z - Math.floor(n / 2) * 15 };
        const x = unit.post.x + flank;
        entries.push({
          ...a,
          x,
          z: unit.post.z + 3 - row * (unit.cavalry ? 2.36 : 1.43),
          goal: x,
          kind: 'lost',
        });
      }
      b.command?.army.muster(entries);
    }
    b.message('Advance to ' + this.route.first.name + ' · Shift+Tab for map', true);
  }
  observe(dt: number, spawn: (a: Appearance) => void) {
    const { b, route } = this;
    if (!this.pending) return;
    if (!this.confirmed) {
      const scout = b.orders!.guard(route.lookout, 9, true);
      if (scout !== this.observer) this.scoutTime = 0;
      this.observer = scout;
      this.scoutTime = scout < 0 ? 0 : this.scoutTime + dt;
      if (this.scoutTime >= 3 - 1e-6) {
        this.scout = scout;
        this.reported = true;
      }
    }
    if (b.time < this.nextLook && this.scout === undefined && !this.parties.size) return;
    this.nextLook = b.time + 0.25;
    for (const [i, at] of [route.first, this.second].entries()) {
      const force = this.hidden[i];
      if (!force.length) continue;
      const near = b.squads.some(
        (s) =>
          s.men.length && !s.routing && dist2(s.at, at) < (mounted(b.c.companies[s.id].arm) ? 82 : 68) ** 2,
      );
      if (!near && this.scout === undefined && !this.parties.size) continue;
      if (i === 1) this.reported = true;
      for (const a of force) spawn(a);
      force.length = 0;
      if (near) b.message('Contact · ' + at.name + ' · ' + b.plan.regiments[i] + ' posted', true);
    }
  }
  get response() {
    if (!this.confirmed || !this.reserve || this.reserve.retreat) return '';
    return (this.parties.size ? 'Enemy sent to ' : 'Reserve can reach ') + this.route.junction.name + '.';
  }
  get report() {
    const a = this.b.plan.regiments;
    return (
      this.route.first.name +
      ' · ' +
      (this.b.state === 'fight' && !this.hidden[0].length ? a[0] + ' posted' : 'strength unknown') +
      '. ' +
      (this.confirmed ? this.second.name + ' · ' + a[1] + ' posted.' : 'The reserve has not been located.')
    );
  }
  dispatch(guard: number) {
    // The nearest supporting battalion leaves the second village for a
    // road junction. Keep its casualties, facing, formation and morale.
    if (this.reserve && !this.reserve.retreat) this.reserve.post = this.route.junction;
    this.parties.add(guard);
    for (const s of this.b.squads) {
      if (s.routing || !s.men.length) continue;
      const present = s.men.filter((m) => m.hp > 0 && dist2(m, this.route.first) < 22 ** 2);
      if (present.length >= Math.min(5, s.men.length)) this.parties.add(s.id);
    }
    this.b.message('New orders · Secure ' + this.second.name, true);
  }
  eligible(s: Squad) {
    return !this.parties.size || this.parties.has(s.id) || !this.returning.length;
  }
}
