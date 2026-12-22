import type { Battle, Mob } from './battle';
import type { Contact, EnemyLine } from './enemy-drill';
import type { Method } from './field-command';
import { arena, clamp, dist2, type Point } from './world';
import type { Position } from './pitched';

type Order = { until: number; position: Position };
type Notice = Point & { until: number; number: number; men: number };

// A manoeuvre draws on actual unengaged units. All distances are measured
// from the flag, and each line still turns and travels file by file.
export class Manoeuvres {
  private orders = new Map<EnemyLine, Order>();
  private demonstration?: EnemyLine;
  private lastWave = 0;
  private changedSector = new WeakSet<EnemyLine>();
  private withdrew = false;
  private choice = 1;
  private diversion = false;
  readonly whiteFlags: Notice[] = [];
  private nextCover = 0;
  private last = 0;
  private signal = '';
  constructor(readonly method: Method) {}
  private order(b: Battle, f: EnemyLine, task: Position['task'], p: Point, duration: number) {
    const bounds = arena(b.map);
    const position: Position = {
      task,
      x: clamp(p.x, bounds.left + 15, bounds.right - 15),
      z: clamp(p.z, bounds.front + 5, bounds.rear - 10),
    };
    this.orders.set(f, { position, until: b.time + duration });
    f.position = position;
    f.unit.axis = undefined;
  }
  get activity() {
    return this.signal;
  }
  private announce(b: Battle, text: string) {
    this.last = b.time;
    this.signal = text;
  }
  // Once a formation has broken it cannot be given a second mission.
  // Its neighbours may still trade ground to protect the withdrawal.
  cover(b: Battle, line: EnemyLine, others: Iterable<EnemyLine>) {
    if (this.nextCover > b.time || b.orders?.pact || line.at.z < arena(b.map).front + 25) return;
    let friend: EnemyLine | undefined,
      best = 48 ** 2;
    for (const f of others) {
      if (
        f === line ||
        f.battery ||
        f.unit.retreat ||
        f.unit.post ||
        f.party ||
        f.mark ||
        f.contacts ||
        f.alive < 15 ||
        f.position?.task === 'Camp guard' ||
        this.orders.has(f)
      )
        continue;
      const score = dist2(f.at, line.at) + (f.unit.cavalry ? -100 : 0);
      if (score < best) {
        best = score;
        friend = f;
      }
    }
    if (!friend) return;
    this.nextCover = b.time + 14;
    this.order(b, friend, 'Rear guard', { x: line.at.x, z: line.at.z - 7 }, this.method === 'rush' ? 6 : 12);
    const r = b.command!.report;
    r.screens = (r.screens ?? 0) + 1;
    this.announce(b, 'Covering the withdrawal');
  }
  // Only a depleted, locally outnumbered body can lay down arms. Scouts'
  // old reports, retreating troops and guns cannot surround a company.
  trapped(line: EnemyLine, near: Contact[], others: Iterable<EnemyLine>) {
    const u = line.unit;
    if (
      u.cavalry ||
      !line.alive ||
      (u.lost < u.size * (u.guard ? 0.47 : 0.32) && !line.battery) ||
      line.alive > 78
    )
      return false;
    const angles: number[] = [];
    let strength = 0;
    for (const p of near) {
      if (p.estimate || p.routing || p.guns || p.weight < 8 || dist2(p, line.at) > 26 ** 2) continue;
      strength += p.weight;
      angles.push(Math.atan2(p.z - line.at.z, p.x - line.at.x));
    }
    if (angles.length < 2 || strength < Math.max(22, line.alive * 2.2)) return false;
    angles.sort((a, b) => a - b);
    let gap = angles[0] + Math.PI * 2 - angles.at(-1)!;
    for (let i = 1; i < angles.length; i++) gap = Math.max(gap, angles[i] - angles[i - 1]);
    if (gap > Math.PI * 1.12) return false;
    for (const f of others)
      if (f !== line && !f.unit.retreat && !f.battery && f.alive > 18 && dist2(f.at, line.at) < 23 ** 2)
        return false;
    return true;
  }
  surrender(b: Battle, line: EnemyLine, files: Mob[]) {
    const r = b.command!.report;
    let n = 0;
    line.unit.retreat = true;
    for (const z of files) {
      if (z.health <= 0) continue;
      b.duty?.scatter(z);
      b.command!.leaveGun(z);
      z.health = 0;
      b.routed++;
      n++;
    }
    if (!n) return;
    r.prisoners = (r.prisoners ?? 0) + n;
    this.whiteFlags.push({ ...line.at, until: b.time + 6, number: line.unit.number, men: n });
    b.message('No. ' + line.unit.number + ' lays down arms · ' + n + ' prisoners');
  }
  prune(b: Battle) {
    while (this.whiteFlags[0]?.until <= b.time) this.whiteFlags.shift();
    if (this.last + 10 < b.time) this.signal = '';
    for (const [f, q] of this.orders)
      if (
        q.until <= b.time ||
        !f.alive ||
        f.unit.retreat ||
        f.mark ||
        f.party ||
        f.unit.post ||
        f.position?.task === 'Camp guard'
      ) {
        if (f.position === q.position) f.position = undefined;
        this.orders.delete(f);
      }
  }
  apply(b: Battle, lines: EnemyLine[], targets: Contact[]) {
    this.prune(b);
    if (b.orders?.pact || b.ceasefire || b.orders?.movements?.concealed) return;
    if (b.wave !== this.lastWave) {
      this.lastWave = b.wave;
      this.demonstration = undefined;
      this.diversion = this.withdrew = false;
      this.choice = b.currentFront === 1 ? ((b.map + b.wave) % 2 === 0 ? 1 : -1) : b.currentFront - 1;
    }
    const bounds = arena(b.map);
    const free = lines.filter(
      (f) =>
        !f.party &&
        !f.mark &&
        !f.unit.post &&
        !f.unit.flankGuard &&
        !f.unit.retreat &&
        !f.contacts &&
        f.position?.task !== 'Camp guard' &&
        !(f.reserve && !f.committed) &&
        !b.orders?.movements?.assigned(f.unit),
    );
    for (const f of free) {
      const q = this.orders.get(f);
      if (q) f.position = q.position;
    }
    // An isolated formation can give ground to a rising. It must have
    // room to retire, and cannot be reassigned endlessly by the same mob.
    if (b.blight?.active)
      for (const f of free) {
        if (
          this.changedSector.has(f) ||
          f.alive < 6 ||
          this.orders.has(f) ||
          f.at.z < bounds.front + 24 ||
          !b.rescueRoutes.swarmed(f.at)
        )
          continue;
        for (const dir of [f.at.x < 0 ? 1 : -1, f.at.x < 0 ? -1 : 1]) {
          const post = { x: f.at.x + dir * 22, z: f.at.z - 16 };
          if (
            Math.abs(post.x) > bounds.right - 16 ||
            b.roads.solid(post) ||
            b.rescueRoutes.swarmed(post) ||
            targets.some((c) => !c.estimate && dist2(post, c) < 18 ** 2)
          )
            continue;
          this.order(b, f, 'Change sector', post, 14);
          this.changedSector.add(f);
          this.announce(b, 'The dead have driven Regiment ' + f.unit.number + ' off its ground');
          break;
        }
      }
    const fresh = free.filter((f) => !this.orders.has(f) && !f.battery && !f.engaged && f.alive >= 10);
    const riders = fresh.filter((f) => f.unit.cavalry);
    const foot = fresh.filter((f) => !f.unit.cavalry);
    // A small party can recover an unattended usable carriage. Commit the
    // nearest company only when it can approach without entering a horde.
    for (const g of b.guns.pieces) {
      if (
        g.spiked ||
        g.crew ||
        b.rescueRoutes.swarmed(g) ||
        targets.some((p) => !p.estimate && !p.routing && dist2(p, g) < 14 ** 2)
      )
        continue;
      const f = foot.find(
        (l) => dist2(g, l.at) < 26 ** 2 && !this.orders.has(l) && !b.rescueRoutes.exposed(l.at, g),
      );
      if (!f) continue;
      this.order(b, f, 'Recover guns', g, 5);
      break;
    }
    if (this.method === 'siege') {
      const guns = lines.filter((f) => f.battery && !f.unit.retreat);
      if (!guns.length || guns.some((f) => f.discharged >= 2)) return;
      for (const f of foot) {
        if (this.orders.has(f) || b.time - f.joined > 52 || f.at.z < bounds.front + 15) continue;
        const gun = guns.find((l) => Math.abs(l.at.x - f.at.x) < 33 && f.at.z >= l.at.z + 7);
        if (
          !gun ||
          !targets.some((p) => dist2(p, gun.at) < 86 ** 2) ||
          targets.some((p) => dist2(p, f.at) < 46 ** 2)
        )
          continue;
        this.order(b, f, 'Await bombardment', f.at, 4);
        this.announce(b, 'Infantry waiting on their guns');
      }
    } else if (this.method === 'rush') {
      for (const f of riders) {
        if (b.time - f.joined > 26 || this.orders.has(f)) continue;
        f.committed = true;
        f.position = undefined;
        f.unit.axis = undefined;
        f.order = 'line';
        f.objective = 'Charge';
      }
    } else if (this.method === 'feint') {
      this.demonstration ??= foot.find(
        (f) => Math.sign(f.unit.approach) === this.choice && !this.orders.has(f) && b.time - f.joined < 10,
      );
      const bait = this.demonstration;
      if (!bait || bait.unit.retreat || this.withdrew || !free.includes(bait) || this.orders.has(bait))
        return;
      const answer = targets.filter((p) => !p.estimate && !p.routing && dist2(p, bait.at) < 52 ** 2);
      if (answer.length >= 2 || bait.unit.lost > bait.unit.size * 0.1) {
        this.withdrew = true;
        this.order(b, bait, 'Feigned retreat', { x: bait.at.x * 0.8, z: bait.at.z - 23 }, 9);
        bait.until = 0;
        this.announce(b, 'Demonstration falling back');
      }
    } else if (!this.diversion && (this.method === 'probe' || this.method === 'wheel')) {
      const f = riders[0];
      if (!f) return;
      const wheel = this.method === 'wheel';
      const p = targets
        .filter((p) => this.choice * p.x > 0 && !p.routing)
        .sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0];
      if (b.time - f.joined > 18 || f.at.z > -45) return;
      this.diversion = true;
      const wide = this.choice * (Math.max(44, Math.abs(p?.x ?? 0)) + (wheel ? 37 : 8));
      this.order(
        b,
        f,
        wheel ? 'Outflanking' : 'Scouting',
        { x: wide, z: (p?.z ?? 0) - (wheel ? 22 : 44) },
        wheel ? 22 : 15,
      );
      this.announce(b, wheel ? 'Horse turning the flank' : 'Horse sent to reconnoitre');
    }
  }
}
