import { country } from './geography';
import { STEP } from './battle';
import { ground, type Point } from './world';
import type { Battle, Man } from './battle';
import type { Table } from './view';
import { battery, mounted } from './units';

type Focus = Point & { width: number; yaw: number; pitch: number; title: string };
const place = (x: number, z: number, width: number, yaw: number, pitch: number, title: string) => ({
  x,
  z,
  width,
  yaw,
  pitch,
  title,
});
export const angles = ['Director', 'Infantry', 'Battery', 'Cavalry', 'Enemy', 'Field'] as const;
// Cuts use simulation time. A paused scene stays put. Moving subjects are
// locked until the cut so the camera never leaps from one loss to another.
export class MillCamera {
  mode = 0;
  private current?: Focus;
  private subject?: Point;
  private last = -1;
  private cut = -1;
  private start = 0;
  private deck = 0;
  private mark?: Point;
  private x = 0;
  private z = 0;
  private height = 0;
  constructor(private reduced = false) {
    if (reduced) this.mode = 5;
  }
  select(mode: number) {
    this.mode = mode;
    this.cut = -1;
  }
  private unit(b: Battle, id: number, span: number, yaw: number, pitch: number, tight = false) {
    const s = b.squads[id];
    if (!s?.men.length) return this.field();
    const co = b.c.companies[id],
      center = s.at;
    const type = mounted(co.arm) ? 'Cavalry' : battery(co.arm) ? 'Battery' : 'Infantry';
    const isGun = type === 'Battery';
    if (tight) {
      let candidate: Man | undefined;
      let best = -Infinity;
      for (const m of s.men) {
        if (m.hp <= 0 || m.man.aide) continue;
        const atFront = -(m.z - center.z);
        const value =
          atFront * 0.41 - Math.abs(m.x - center.x) * 0.063 + (m.target ? 1.93 : 0) + (m.shot ? 0.65 : 0);
        if (value > best) {
          best = value;
          candidate = m;
        }
      }
      this.subject = candidate ?? center;
    } else this.subject = center;
    return place(this.subject.x, this.subject.z - (isGun ? 0 : 0.5), span, yaw, pitch, co.name);
  }
  private field() {
    return place(0, -8, 179, 0.226, 0.631, 'The mill road');
  }
  private enemy(b: Battle, undead: boolean) {
    let best = Infinity;
    for (const e of b.mobs) {
      if (e.health <= 0 || e.troop?.unit.retreat || e.troop?.role === 'crew') continue;
      const score =
        Math.abs(e.z + (undead ? 48 : 27)) * 0.7 +
        Math.abs(e.x - 10) * 0.38 +
        (!!e.troop === undead ? 112 : 0);
      if (score < best) {
        best = score;
        this.subject = e;
      }
    }
    const q = this.subject;
    if (!q) return this.field();
    return place(
      q.x,
      q.z,
      undead ? 26 : 34,
      0.72,
      0.406,
      'troop' in q && q.troop ? 'British line' : 'The rising',
    );
  }
  private action(b: Battle, gun = false) {
    let id = -1,
      high = -Infinity;
    for (const s of b.squads) {
      const arm = b.c.companies[s.id].arm;
      if (!s.men.length || mounted(arm) || battery(arm) !== gun || s.routing) continue;
      let score = s.firing * 0.7;
      for (const m of s.men) score += m.shot ? 1.1 : m.target ? 1 : m.recovery ? 0.17 : 0;
      score += s.men.length * 0.008;
      if (s.id === this.last) score -= gun ? 1 : 10;
      if (score > high) {
        id = s.id;
        high = score;
      }
    }
    this.last = id;
    return this.unit(b, id, gun ? 11.6 : 10.2, this.deck % 2 ? 2.22 : -2.32, gun ? 0.415 : 0.307, true);
  }
  private frame(b: Battle, mark: number) {
    this.subject = undefined;
    if (this.mode === 1) return this.action(b);
    if (this.mode === 2) return this.action(b, true);
    if (this.mode === 3) return this.unit(b, this.deck % 2 ? 7 : 8, 22, 2.48, 0.39);
    if (this.mode === 4) return this.enemy(b, b.wave > 1);
    if (this.mode === 5) return this.field();
    switch (mark) {
      case 0:
        return this.unit(b, 5, 24, 2.29, 0.492);
      case 1:
        return place(3, -14, 132, -0.34, 0.486, 'The first advance');
      case 2:
        return this.enemy(b, false);
      case 3:
        return this.unit(b, 1, 12, 2.286, 0.342, true);
      case 4:
        return this.unit(b, 3, 23, -2.3, 0.535);
      case 5:
        return this.unit(b, 8, 22, -1.708, 0.53);
      case 6:
        return this.action(b);
      case 7:
        return place(-42, -12, 58, 0.368, 0.519, 'Below the mill');
      case 8:
        return this.action(b, true);
      case 9:
        return this.enemy(b, true);
    }
    switch ((mark - 10) % 9) {
      case 1:
        return this.field();
      case 2:
        return this.unit(b, 7, 24, 2.67, 0.433);
      case 3:
        return this.enemy(b, true);
      case 4:
        return this.action(b, true);
      case 6:
        return place(0, 4, 76, -0.99, 0.574, 'The reserve');
      case 7:
        return this.unit(b, 8, 31, -1.2, 0.522);
      case 8:
        return this.enemy(b, true);
      default:
        return this.action(b);
    }
  }
  aim(view: Table, b: Battle, delta: number, centre = 0.5, up = 0.5) {
    const t = b.time + b.fraction * STEP;
    const cuts = [3.76, 6.79, 9.68, 13.61, 17.64, 20.09, 24.04, 28.15, 32.75, 37.3];
    let mark = cuts.findIndex((k) => k > t);
    if (mark < 0) mark = cuts.length + Math.floor((t - cuts[cuts.length - 1]) / 4.71);
    if (this.mode) mark = this.mode === 5 ? 0 : Math.floor(t / 7.14);
    const lost =
      this.subject &&
      (('health' in this.subject && Number(this.subject.health) <= 0) ||
        ('hp' in this.subject && Number(this.subject.hp) <= 0));
    const waiting = this.mode === 4 && !this.subject && b.mobs.length > 0;
    if (mark !== this.cut || !this.current || (lost && t - this.start > 1.37) || waiting) {
      this.cut = mark;
      this.deck++;
      this.current = this.frame(b, mark);
      const q = this.current;
      this.start = t;
      this.x = q.x;
      this.z = q.z;
      q.yaw = this.clearAngle(b, q);
      this.mark = this.subject ? { x: this.subject.x, z: this.subject.z } : undefined;
      this.height = ground(q.x, q.z, b.map);
    }
    const q = this.current;
    const track = 1 - Math.exp(-delta * 7.3);
    if (this.subject && this.mark) {
      this.x += track * (q.x + this.subject.x - this.mark.x - this.x);
      this.z += track * (q.z + this.subject.z - this.mark.z - this.z);
    }
    const y = ground(this.x, this.z, b.map);
    this.height += track * (y - this.height);
    const k = this.reduced || this.mode === 5 ? 0 : Math.min(t - this.start, 6);
    const dir = this.deck % 2 ? 1 : -1;
    view.compose(
      { x: this.x, z: this.z },
      q.width * (1 - 0.021 * k),
      q.yaw + dir * k * 0.046,
      q.pitch + 0.011 * k,
      1.05 + this.height - y,
      centre,
      up,
    );
    return q.title;
  }
  private clearAngle(b: Battle, q: Focus) {
    const features = country(b.map)?.features;
    if (!features || q.width > 63) return q.yaw;
    const height = ground(q.x, q.z, b.map) + 1.2;
    let best = Infinity,
      choice = q.yaw;
    for (const d of [0, 0.65, -0.65, 1.29, -1.29, 2.18, -2.18, 3.14]) {
      const a = q.yaw + d,
        dx = Math.sin(a),
        dz = Math.cos(a);
      let loss = Math.abs(d);
      for (const f of features) {
        const x = f.x - q.x,
          z = f.z - q.z;
        const along = x * dx + z * dz;
        if (along < 0.01 || along > 55) continue;
        const cross = Math.abs(dx * z - dz * x);
        if (cross > Math.max(f.w, f.d) + q.width * 0.2) continue;
        const h = ground(f.x, f.z, b.map) + (f.kind === 'grove' ? 6 : f.kind === 'mill' ? 13 : f.height);
        if (h > height + Math.tan(q.pitch) * (along - f.d)) loss += 6;
      }
      if (loss < best) {
        choice = a;
        best = loss;
      }
      if (!loss) break;
    }
    return choice;
  }
}
