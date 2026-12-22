import type { Detachment } from './columns';
import type { FieldOrders } from './field-orders';
import { crossing, dist2, river, type Point } from './world';

// Retask detachments already drawn from the first wave, including
// its actual guns and horses. A lost or routed reserve cannot answer.
export abstract class Screen {
  contact?: string;
  constructor(protected o: FieldOrders) {}
  protected turn(u: Detachment | undefined, target: Point) {
    if (!u || u.retreat || u.lost >= u.size) return false;
    u.post = target;
    u.approach = target.x;
    if (river(this.o.b.map)) u.center = crossing(target.x, this.o.b.map);
    return true;
  }
  protected near(at: Point, r: number) {
    return this.o.b.squads.some((s) => s.men.length && !s.routing && !s.fleeing && dist2(s.at, at) < r * r);
  }
}
