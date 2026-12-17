import { servicePose, reportPhase } from './battery';
import { fallFrame } from './poses';
import { type Mesh } from 'three';
import { Carve, dice } from './carve';
import { Cast, Paint } from './pigment';
import { elevation, meadowDetails, turf } from './land';
import { farmhouse } from './farm';
import { hedges, distance } from './grove';
import { type Figure } from './figures';
import type { Air } from './weather';
import { footfall, period } from './poses';

export class Orchard {
  private back: Mesh;
  private village: Mesh[] = [];
  private groups = new Map<Figure, Cast>();
  hide() {
    this.back.visible = false;
    for (const item of this.village) item.visible = false;
    this.art.u.inStudio.value = 0;
  }
  constructor(
    readonly art: Paint,
    readonly air: Air,
  ) {
    const s = new Carve();
    s.box(0, -0.052, 0, 480, 0.1, 480, 0xb0aa67);
    this.back = art.object(s.geometry(), art.material({ BACKDROP: 1 }), false);
  }
  setting(studio: boolean) {
    if (!studio && !this.village.length) {
      const mat = this.art.material();
      this.village.push(
        this.art.object(turf(), this.art.material({ FIELD: 1 }), false),
        this.art.object(meadowDetails(), mat, false),
        this.art.object(farmhouse(), mat),
        this.art.object(hedges(), mat),
        this.art.object(distance(), mat),
      );
    }
    this.back.visible = studio;
    this.art.u.inStudio.value = Number(studio);
    for (const obj of this.village) obj.visible = !studio;
  }
  actors(f: Figure) {
    let q = this.groups.get(f);
    if (!q) {
      this.groups.set(f, (q = new Cast(this.art, f)));
    }
    return q;
  }
  add(f: Figure, x: number, z: number, angle: number, frame = 0, scale = 1, down = 0, shade = 1) {
    this.actors(f).add(x, elevation(x, z), z, angle, frame, scale, down, shade);
  }
  battery(
    x: number,
    z: number,
    angle: number,
    tick: number,
    id: number,
    studio = false,
    rapid = false,
    still = false,
  ) {
    const y = (a: number, b: number) => (studio ? 0 : elevation(a, b));
    const phase = Math.min(63, reportPhase(tick));
    this.actors(rapid ? 'rotary' : 'piece').add(x, y(x, z), z, angle, phase);
    for (const porter of [false, true]) {
      const q = servicePose(phase, porter, false, rapid);
      const u = x + Math.cos(angle) * q.side - Math.sin(angle) * q.along;
      const v = z + Math.sin(angle) * q.side + Math.cos(angle) * q.along;
      this.actors(rapid ? (porter ? 'feeder' : 'cranker') : porter ? 'porter' : 'crew').add(u, y(u, v), v, angle + q.turn, q.frame, 0.954);
    }
    if (!still) this.air.cycle(x, y(x, z), z, angle, tick, id, true, 0, rapid);
  }
  flush() {
    for (const q of this.groups.values()) q.flush();
  }
  scene(time: number, legacy = false) {
    const rng = dice(571);
    const right = Math.PI * 0.5;
    const tick = time * 13;
    for (let unit = 0; unit < 2; unit++) {
      for (let k = 0; k < 24; k++) {
        const row = Math.floor(k / 8);
        const x = -1.74 - row * 1.644;
        const z = ((k % 8) - 3.5) * 1.055 + (unit ? 8.246 : -1.634);
        const f =
          unit === 0 && k === 12 ? 'colour' : unit === 1 && k === 17 ? 'drum' : legacy ? 'old' : 'fusilier';
        const phase = tick + row * 3 + unit * 9 + Math.floor(rng() * 6);
        const angle = right + rng() * 0.067 - 0.031;
        this.add(f, x, z, angle, Math.floor(phase) % period, 0.966 + 0.068 * rng(), 0, 0.913 + 0.146 * rng());
        if (f === 'fusilier') this.air.cycle(x, elevation(x, z), z, angle, phase, unit * 3 + row);
      }
    }
    this.add('rider', -8.284, 1.046, right + 0.189, Math.floor(tick) % period);
    this.battery(-8.323, 7.543, right, tick - 7, 11);
    for (let i = 0; i < 51; i++) {
      const initial = 1.951 + Math.floor(i / 7) * 2.42 + rng() * 1.893;
      const phase = (((initial - time * 1.161) % 18) + 18) % 18;
      const x = 1.613 + phase;
      const z = -4.322 + (i % 7) * 2.471 + rng() * 1.933;
      const frame = time * 19 + rng() * 12;
      const down = Math.min(1, Math.max(0, (1.287 - phase) * 1.73));
      const kind = i % 13 === 0 ? 'fallen' : i % 5 === 2 ? 'widow' : i % 3 === 1 ? 'miller' : 'villager';
      this.add(
        kind,
        x + Math.max(0, 0.712 - phase),
        z,
        -right + (rng() - 0.5) * 0.348,
        down ? fallFrame(i % 5, down) : Math.floor(frame) % footfall,
        0.925 + rng() * 0.149,
        -down,
        0.764 + 0.263 * rng(),
      );
    }
  }
}
