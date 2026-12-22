import type { Squad } from './battle';
import type { FieldOrders, OrderMark } from './field-orders';
import { dist2, ranks, type Point } from './world';

// The men ordered back are drawn from the previous position. A company
// left at home cannot finish the withdrawal for the one still at the front.
export class RearGuard {
  private units: Squad[] = [];
  private position: Point;
  private exit?: OrderMark;
  private saved = 0;
  private mark?: OrderMark;
  constructor(
    private o: FieldOrders,
    private papers: boolean,
    assigned: ReadonlySet<number>,
    readonly papersName = 'Burial rolls',
  ) {
    const { b, marks } = o;
    const approach = marks.filter((p) => !p.goal && !p.waypost);
    this.position = { x: approach[0].x, z: approach[0].z };
    const live = (s: Squad) => s.men.length && !s.fleeing;
    this.units = b.squads.filter((s) => live(s) && assigned.has(s.id));
    if (!this.units.length && !papers) {
      this.units = b.squads.filter((s) => live(s) && approach.some((p) => dist2(p, s.at) < 18 ** 2));
    }
    if (papers && this.units.length) this.position = { ...this.units[0].at };
  }
  get recovering() {
    return !!this.exit;
  }
  get party() {
    return this.papers && !this.exit ? this.units[0] : undefined;
  }
  get instruction() {
    if (this.recovering) return 'Recover the ' + this.papersName.toLowerCase();
    if (!this.units.length) return 'Rally any surviving company';
    const ids = this.units
      .slice(0, 3)
      .map((s) => ranks[s.id] ?? String(s.id + 1))
      .join(' / ');
    if(this.o.ceremonial) return 'Carry the '+this.papersName.toLowerCase()+' with '+ids;
    return (this.papers ? 'Return the ' + (this.papersName==='Burial rolls'?'rolls':this.papersName.toLowerCase()) + ' with ' : 'Withdraw ') + ids + (this.units.length > 3 ? '…' : '');
  }
  accepts(s: Squad) {
    return !s.fleeing && !!s.men.length && (!this.units.length || this.units.includes(s));
  }
  update() {
    const { o } = this;
    if (this.units.some((s) => s.fleeing || !s.men.length))
      this.units = this.units.filter((s) => !s.fleeing && s.men.length);
    if (!this.papers) return;
    const s = this.party;
    if (s) {
      this.position.x = s.at.x;
      this.position.z = s.at.z;
    } else if (!this.exit) {
      this.exit = o.marks[0];
      this.saved = o.time;
      o.time = 0;
      this.mark = {
        ...this.exit,
        ...o.b.roads.space(this.position),
        name: this.papersName,
        guard: -1,
        progress: 0,
        enemyHeld: false,
        occupation: 0,
        contested: false,
      };
      o.marks = [this.mark];
      o.b.message(this.papersName+' dropped · Halt a company here to recover them', true);
    }
  }
  retrieve(dt: number, secured: boolean) {
    const { o, mark, exit } = this;
    if (!mark || !exit) return;
    o.time = secured ? o.time + dt : 0;
    mark.progress = Math.min(1, o.time / 3);
    if (o.time < 3) return;
    this.units = [o.b.squads[mark.guard]];
    o.contributors.add(mark.guard);
    this.exit = this.mark = undefined;
    o.marks = [exit];
    o.time = this.saved;
    o.b.message(this.instruction, true);
  }
}
