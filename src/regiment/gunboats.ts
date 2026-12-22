import type { Battle } from './battle';
import { countershot } from './flight';
import { dist2, water, type Point } from './world';

// Each leg is timed. All shot, including naval fire, travels through
// the regular flight, cover, hit and friendly-fire rules.
export type Sailing = [second: number, x: number, z: number];
export class Gunboat {
  x: number;
  z: number;
  yaw = 0;
  hull = 100;
  submerged?: number;
  private leg = 0;
  // A transport starts alongside its own pier and carries this load
  // out to sea. The cargo remains at risk until the hull clears the map.
  berth?: import('./orders-book').Load;
  boarding?: { at: number; from: Point };
  constructor(
    readonly name: string,
    readonly enemy: boolean,
    readonly course: Sailing[],
    public reload: number,
    readonly range = 82,
    readonly tender = false,
  ) {
    this.x = course[0][1];
    this.z = course[0][2];
    this.sail(0);
  }
  get passed() {
    return this.course.length > 1 && this.leg === this.course.length - 1;
  }
  sail(t: number) {
    if (this.passed || !this.hull) return;
    while (this.leg + 1 < this.course.length && t >= this.course[this.leg + 1][0]) this.leg++;
    const [start, x, z] = this.course[this.leg];
    const next = this.course[this.leg + 1];
    if (!next) {
      this.x = x;
      this.z = z;
      return;
    }
    const f = Math.max(0, (t - start) / (next[0] - start));
    this.x = x + (next[1] - x) * f;
    this.z = z + (next[2] - z) * f;
    if (next[1] !== x || next[2] !== z) this.yaw = Math.atan2(z - next[2], next[1] - x);
  }
  // Test the hull, not a large circle that would include a neighbouring launch.
  hit(p: Point, r: number) {
    const dx = p.x - this.x,
      dz = p.z - this.z;
    const u = Math.cos(this.yaw),
      v = Math.sin(this.yaw);
    const fore = dx * u - dz * v,
      beam = dx * v + dz * u;
    return Math.max(0, Math.abs(fore) - 4.65) ** 2 + beam ** 2 < (1.58 + r * 0.57) ** 2;
  }
}

export class Squadron {
  constructor(
    private readonly b: Battle,
    readonly boats: Gunboat[],
  ) {}
  get convoy() {
    return this.boats.filter((h) => !h.enemy && (h.course.length > 1 || h.berth));
  }
  get return() {
    const convoy = this.convoy;
    if (!convoy.length) return;
    return { saved: convoy.filter((h) => h.passed).length, total: convoy.length };
  }
  // Batteries on the bank keep sighting the leading boat until their
  // own position comes under close assault. A sunk vessel draws no fire.
  rangeOn(crew: Point, range: number) {
    let wharf: Gunboat | undefined;
    for (const boat of this.boats)
      if (
        !boat.enemy &&
        boat.hull &&
        !boat.passed &&
        dist2(boat, crew) <= range ** 2 &&
        this.b.cover.clear(crew, boat, true)
      ) {
        if (!boat.berth || boat.boarding) return boat;
        if (!wharf || dist2(crew, boat) < dist2(crew, wharf)) wharf = boat;
      }
    return wharf;
  }
  hit(at: Point, r: number, power: number, friendly: boolean) {
    if (this.b.ceasefire || !water(at.x, at.z, this.b.map)) return false;
    for (const boat of this.boats) {
      if (boat.enemy !== friendly || !boat.hull || boat.passed || !boat.hit(at, r)) continue;
      boat.hull = Math.max(0, boat.hull - Math.max(8, Math.round(power * 1.65)));
      this.b.effects.push({ kind: 'burst', x: at.x, z: at.z, size: boat.hull ? 1.67 : 3.88 });
      if (!boat.hull) {
        boat.submerged = this.b.time;
        this.b.message(boat.name + ' sunk', true);
      }
      return true;
    }
    return false;
  }
  update() {
    const b = this.b;
    for (const boat of this.boats) boat.sail(b.time);
    if (b.ceasefire) return;
    for (const boat of this.boats) {
      if (!boat.hull || boat.passed || boat.tender || boat.reload > b.time) continue;
      let closest = boat.range ** 2;
      let target: Point | undefined;
      const consider = (p: Point) => {
        const d = dist2(p, boat);
        if (d > closest || !b.cover.clear(boat, p, true)) return;
        closest = d;
        target = p;
      };
      for (const other of this.boats)
        if (other.enemy !== boat.enemy && other.hull && !other.passed) consider(other);
      if (!target) {
        if (boat.enemy) {
          for (const s of b.squads) if (!s.routing && s.men.length && b.onField(s.id)) consider(s.at);
        } else {
          for (const m of b.mobs)
            if (m.health > 0 && m.troop?.role === 'crew' && !m.troop.unit.retreat) consider(m);
        }
      }
      if (!target) continue;
      const face = Math.atan2(target.x - boat.x, boat.z - target.z);
      const shot = countershot(
        b.map,
        { x: boat.x, z: boat.z, face, lift: 0.2 },
        target,
        boat.enemy ? 10 : 8,
        0.48,
        b.rng,
        2.55,
      );
      if (!boat.enemy) {
        shot.picket = true;
        shot.undead = true;
      }
      b.incoming.push(shot);
      b.combatNoise(boat);
      b.effects.push({
        kind: 'shot',
        x: boat.x,
        z: boat.z,
        angle: face,
        lift: 0.2,
        size: shot.size,
        to: shot.end,
      });
      b.blight?.unrest.gunfire(boat);
      boat.reload = b.time + 11 + b.rng() * 2;
    }
  }
}
