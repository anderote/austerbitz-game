import type { Detachment } from './columns';
import type { FieldOrders } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { FieldAction } from './named-actions';
import { dist2, type Point } from './world';

// The French face east. The Allied left comes off the hill towards the
// Goldbach on our right. Keep a separate Russian reserve beyond Pratzen.
// These are the same files, colours and losses before and after the turn.
export class Pratzen implements FieldAction {
  readonly reply = 93;
  private left?: Detachment;
  private centre?: Detachment;
  private guard?: Detachment;
  private north?: Detachment;
  private drawn = false;
  private committed = false;
  private cut = false;
  contact?: string;
  constructor(private o: FieldOrders) {}
  deploy(lines: ForwardLines) {
    const { sites: p, b } = this.o;
    // Leave the head of a full line with the field commander. Mounted
    // screens, gun support and relief still need a mobile infantry guide.
    const foot = lines.foot.slice(lines.foot.length >= 6 ? 1 : 0).sort((a, b) => Number(a.guard) - Number(b.guard));
    const guard = foot.length > 2 ? foot.pop() : undefined;
    const post = (at: Point, rival: 'Austrian' | 'Russian', to = at, u = foot.shift()) => {
      if (!u) return;
      u.rival = rival;
      return lines.post(u, at, to);
    };
    post({ x: 125, z: -92 }, 'Austrian', p.gate);
    post({ x: 67, z: -111 }, 'Russian', p.east);
    this.left = post({ x: 18, z: -122 }, 'Russian');
    this.centre = post({ x: -9, z: -125 }, 'Austrian');
    this.north = post({ x: -99, z: -102 }, 'Russian', p.west);
    if (guard) this.guard = post({ x: -17, z: -172 }, 'Russian', { x: -17, z: -172 }, guard);
    if (this.guard) this.guard.volleyTime = 6;
    if (this.left) this.left.volleyTime = 10;
    if (this.centre) this.centre.volleyTime = 9;
    // A supporting company of each wing takes up the historical anchors.
    // Players may still take command of these formations.
    b.wings[0]?.assign({ x: -83, z: -52 }, b.roads);
    b.wings[1]?.assign({ x: 79, z: -49 }, b.roads);
    b.wings[3]?.assign({ x: 124, z: -46 }, b.roads);
    this.contact = 'Columns descending to the Goldbach';
  }
  update() {
    const { b, sites: p, index } = this.o;
    const reports = b.command?.scouts.contacts;
    if (!this.drawn) {
      const contact = reports?.some(
        (c) => !c.routing && (dist2(c, p.gate) < 22 ** 2 || dist2(c, p.east) < 22 ** 2),
      );
      if (b.time >= 26 || index || (b.time >= 11 && contact)) {
        this.drawn = true;
        if (this.left) this.left.post = { x: p.gate.x - 10, z: p.gate.z - 4 };
        if (this.centre) this.centre.post = { x: p.east.x - 13, z: p.east.z - 2 };
        this.contact = 'Centre uncovered';
        if (this.left || this.centre)
          b.message('The columns are leaving Pratzen · March up the centre', true);
      }
    }
    if (!this.committed && this.drawn && (b.time > 33 || index >= 2)) {
      const seen = reports?.some((c) => !c.routing && dist2(c, p.upper) < 33 ** 2);
      if (index >= 2 || seen || b.weather.mist < 0.49 || b.time > 74) {
        this.committed = true;
        if (this.guard && !this.guard.retreat) {
          this.guard.post = p.upper;
          this.contact = 'Russian Guard advancing';
          b.message(
            seen
              ? 'Your advance has been spotted · Guard moving on Pratzen'
              : 'Russian Guard marching on the heights',
            true,
          );
        }
      }
    }
    if (index >= 2 && !this.cut) {
      this.cut = true;
      if (this.north) this.north.retreat = true;
      // Once the plateau is taken the southern columns have lost their
      // line of retreat. The nearest wheels back against the new front.
      if (this.centre && !this.centre.retreat) this.centre.post = { x: 16, z: -110 };
      this.contact = 'Allied line divided';
      b.message('Hold the heights and the crossing together', true);
    }
  }
}
