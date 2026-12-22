import { cardParty, cardSeat, mess, quietPlot, rollCall, washStand } from './camp-rounds';
import { campRanks } from './baggage';
import * as T from 'three';
import type { Light } from './light';
import { Group } from './people';
import { troopModel, regiment, batteryLead } from './orchard/field';
import { mounted, battery } from './units';
import { available, colours, type Campaign, type Soldier } from './regiment';
import { uniforms } from './career';
import { type Battle } from './battle';
import { standing, visualRank } from './baggage';
import { yard, paradeGround, campHeight, cots, forges, hearths, smiths } from './camp-model';
import { duties, dutyFrames, type Duty } from './orchard/duties';
import { level, type Detail } from './orchard/levels';
import { Cast, type Paint } from './orchard/pigment';
import { musician, type Figure } from './orchard/figures';
import { coloursOf } from './orchard/wardrobe';
import { footfall, period } from './orchard/poses';
import { clamp } from './world';
const gold = 0xffc94a,
  red = 0xe13827,
  linen = 0xf9e8c5;
export const cartLap = 4 * (4.6 + 11.5) + 2 * Math.PI * 2.7;
// Parameterized by distance rather than spline time, so wheels turn at
// constant speed while the horse rounds each bend ahead of its cart.
export function alongLoop(distance: number) {
  let u = ((distance % cartLap) + cartLap) % cartLap;
  for (let j = 0; j < 4; j++) {
    const s = j < 2 ? 1 : -1;
    const len = j % 2 ? 9.2 : 23;
    if (u < len) return j % 2 ? { x: s * (4.6 - u), z: -s * 14.2 } : { x: s * 7.3, z: s * (11.5 - u) };
    u -= len;
    if (u < 2.7 * Math.PI * 0.5) {
      const a = u / 2.7 + j * Math.PI * 0.5;
      return { x: (j === 0 || j === 3 ? 4.6 : -4.6) + 2.7 * Math.cos(a), z: -s * 11.5 - 2.7 * Math.sin(a) };
    }
    u -= 2.7 * Math.PI * 0.5;
  }
  return { x: 7.3, z: 11.5 };
}
export { mess } from './camp-rounds';
export function seatAt(i: number) {
  const f = Math.floor(i * 0.5) * Math.PI * 0.5 + 0.37,
    x = 2.1 * Math.sin(f),
    z = 6.6 + 2.1 * Math.cos(f),
    dx = i % 2 ? 0.51 : -0.51;
  return { x: x + dx * Math.cos(f), z: z - dx * Math.sin(f), face: -f };
}
const cap = {
  stretcher: 4,
  patient: 10,
  eagle: 10,
  greenStandard: 10,
  blackSilk: 10,
  wagon: 5,
  pin: 10,
};
const cast = {
  marcher: 'fusilier',
  line: 'fusilier',
  tall: 'guard',
  drummer: 'drum',
  fifer: 'fifer',
  officer: 'officer',
  medic: 'medic',
  horse: 'bay',
  grey: 'grey',
  colour: 'colour',
} as const satisfies Record<string, Figure>;
type Actor = keyof typeof cap;
type Person = keyof typeof cast | Duty;
const onDuty = (k: Person): k is Duty => Object.hasOwn(duties, k);
const rad = Math.PI;
const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x, 0, 1));
const pulse = (s: number) => Math.sin(s) * 0.5 + 0.5;
export class CampLife {
  private groups = {} as Record<Actor, Group>;
  private sets: Group[] = [];
  private ground = new T.InstancedMesh(
    new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x231736, opacity: 0.37, transparent: true, depthWrite: false }),
    320,
  );
  private matrix = new T.Matrix4();
  private flicker = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 408);
  private smoke = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.165, depthWrite: false }),
    180,
  );
  private rgb = new T.Color();
  walker?: { x: number; z: number; face: number; step: number; pace: number };
  members: Soldier[] = [];
  players: Soldier[] = [];
  private roll?: ReturnType<typeof rollCall>;
  private battle?: Battle;
  private trophies: ReturnType<typeof banners> = [];
  private actors = new Map<string, Cast>();
  private readonly frustum=new T.Frustum();
  private readonly clip=new T.Matrix4();
  private readonly body=new T.Sphere(new T.Vector3(),4.6);
  private detail:Detail='near';
  private viewing=false;
  // Match the visible pixels of the camp window, not the width of the
  // underlying full-screen canvas. Preserve the close-up inspection models.
  frame(camera:T.OrthographicCamera | T.PerspectiveCamera,pixels:number) {
    this.viewing=true;
    this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    this.detail=camera instanceof T.PerspectiveCamera?'near':level(this.detail,pixels*1.19/(camera.right-camera.left));
  }
  private inside(x:number,y:number,z:number) {
    this.body.center.set(x,y+1.48,z);
    return !this.viewing || this.frustum.intersectsSphere(this.body);
  }
  private cast(kind: Figure) {
    // These shapes are identical in all three levels of detail.
    const detail=['officer','colour','bay','grey','rider','mountedColour'].includes(kind) ? 'near' : this.detail;
    const key=kind+detail;
    let batch=this.actors.get(key);
    if (!batch) {
      batch=new Cast(this.paint,kind,148,detail);
      this.actors.set(key,batch);
    }
    return batch;
  }
  constructor(
    scene: T.Scene,
    light: Light,
    private paint: Paint,
  ) {
    for (const key of Object.keys(cap) as Actor[]) {
      const g = (this.groups[key] = new Group(scene, light.human, key, cap[key]));
      this.sets.push(g);
    }
    for (const it of [this.ground, this.flicker, this.smoke]) {
      it.frustumCulled = false;
      it.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(it);
    }
    this.smoke.renderOrder = 2;
  }
  private ember(x: number, y: number, z: number, size: number, h: number, color: number, fog = false) {
    const m = fog ? this.smoke : this.flicker;
    if (m.count >= m.instanceMatrix.count) return;
    this.matrix.makeScale(size, h, size).setPosition(x, y, z);
    m.setColorAt(m.count, this.rgb.setHex(color));
    m.setMatrixAt(m.count++, this.matrix);
  }
  private shade(x: number, z: number, r = 1) {
    this.ground.setMatrixAt(
      this.ground.count++,
      this.matrix.makeScale(0.53 * r, 1, 0.425 * r).setPosition(x + 0.09, campHeight(x, z) + 0.053, z + 0.06),
    );
  }
  private paradeState?: { army: Campaign; id: number; step: number; files: Soldier[] };
  // A representative detachment from the chosen roll. Every visible specialist
  // is an actual member. Wounded soldiers stay at the infirmary.
  private inspect(b: Battle, t: number, id: number) {
    const c = b.c,
      co = c.companies[id];
    if (!co) return;
    const clock = Math.floor(t * 2);
    let state = this.paradeState;
    if (!state || state.id !== id || state.army !== c || state.step !== clock) {
      const order = [
        'bearer',
        'officer',
        'drummer',
        'fifer',
        'sergeant',
        'sapper',
        'torch',
        'medic',
        'private',
      ];
      const files = available(c, id).sort(
        (a, b) => order.indexOf(a.role) - order.indexOf(b.role) || b.xp - a.xp,
      );
      this.paradeState = state = { id, army: c, step: clock, files };
    }
    const files = state.files;
    const unit = regiment(b, co, id);
    const cavalry = mounted(co.arm),
      guns = battery(co.arm);
    const put = (kind: Figure, x: number, z: number, m: Soldier, face: number, beat: number) => {
      if (!this.inside(paradeGround.x+x,0,paradeGround.z+z)) return;
      this.cast(kind).add(
        paradeGround.x + x,
        0,
        paradeGround.z + z,
        face,
        beat,
        1,
        0,
        1,
        m.role === 'sergeant' ? unit.nco : unit.uniform,
      );
      this.shade(
        paradeGround.x + x,
        paradeGround.z + z,
        cavalry || kind === 'piece' || kind === 'rotary' ? 1.46 : 1,
      );
    };
    const forward = Math.PI;
    if (guns) {
      const pieces = files.filter((m) => !m.aide).slice(0, 8);
      for (const [j, m] of pieces.entries()) {
        const count = Math.min(3, pieces.length - 3 * Math.floor(j / 3));
        const x = ((j % 3) - (count - 1) / 2) * 3.8,
          z = 2.25 - Math.floor(j / 3) * 4.7;
        put(troopModel(co.arm, m.role), x, z, m, forward, 0);
        for (const dir of [-1, 1]) {
          const job = dir < 0 ? batteryLead(co.arm, m.role) : 'porter';
          put(
            job,
            x + dir * 1.15,
            z - 0.42,
            m,
            forward - dir * 0.5,
            musician(job) ? ((t * period * 112) / 600) % period : 2 + Math.sin(t + dir),
          );
        }
      }
      for (const [j, m] of files
        .filter((q) => q.aide)
        .slice(0, 7)
        .entries())
        put(troopModel(co.arm, m.role, true), -4.2 + j * 1.28, 4.21, m, forward, 2);
      return;
    }
    const columns = cavalry ? 5 : 10,
      num = Math.min(files.length, cavalry ? 15 : 40);
    for (let j = 0; j < num; j++) {
      const row = Math.floor(j / columns),
        width = Math.min(columns, num - row * columns);
      const col = j % columns;
      const centre = (col % 2 ? 1 : -1) * (Math.floor(col / 2) + 0.5) + (width % 2 ? 0.5 : 0);
      const x = centre * (cavalry ? 1.73 : 0.92),
        z = (cavalry ? 3.55 : 2.7) - row * (cavalry ? 3.66 : 1.65);
      const m = files[j],
        kind = troopModel(co.arm, m.role);
      const phase = musician(kind)
        ? ((t * period * 112) / 600) % period
        : cavalry
          ? (t * 7 + j) % period
          : 1.6 + Math.sin(t * 1.5 + m.id);
      put(kind, x, z, m, forward + 0.025 * Math.sin(m.id * 11 + t), phase);
    }
  }
  private ranks?: ReturnType<typeof campRanks>;
  update(b: Battle, t: number, parade = false, review?: number) {
    const c = b.c,
      { coat, trim } = colours[c.livery],
      r = this.battle === b && this.ranks ? this.ranks : (this.ranks = campRanks(c, true));
    if (this.battle !== b) {
      this.battle = b;
      this.trophies = banners(c);
      this.members = mess(c);
      this.players = cardParty(c, this.members);
      this.roll = rollCall(c);
    }
    for (const g of this.sets) g.geo.instanceCount = 0;
    this.ground.count = this.flicker.count = this.smoke.count = 0;
    const first = c.companies[0];
    const dress = first ? coloursOf(first, coat, trim, c.standardRank) : { coat, trim, flag: coat, kit: 0 };
    const human = (
      kit: Person,
      x: number,
      z: number,
      face: number,
      walk = 0,
      move = 0,
      shot = 0,
      y = 0,
      color = coat,
      accent = trim,
      size = 1,
    ) => {
      if (!this.inside(x,y,z)) return;
      if (onDuty(kit)) {
        let batch = this.actors.get(kit);
        if (!batch) {
          batch = new Cast(this.paint, duties[kit], 20, 'near', kit);
          this.actors.set(kit, batch);
        }
        batch.add(x, y, z, face, clamp(shot, 0, 1) * dutyFrames, size, 0, 1, { ...dress, kit: 0 });
      } else {
        const kind = cast[kit];
        const batch=this.cast(kind);
        const marching = move > 0.5;
        const gait = (walk * footfall) / (2 * Math.PI);
        const phase = marching
          ? period + Math.min(footfall - 1, ((gait % footfall) + footfall) % footfall)
          : kind === 'fusilier' || kind === 'guard'
            ? shot * 13.5 + 1.35 + 1.2 * Math.sin(2 * t + x)
            : Math.min(period - 1, (t * (kind === 'drum' ? 36 : 13) + Math.abs(z)) % period);
        batch.add(
          x,
          y,
          z,
          face,
          phase,
          size,
          0,
          1,
          color === coat && accent === trim ? dress : { ...dress, coat: color, trim: accent },
        );
      }
      if (y < 0.25) this.shade(x, z, kit === 'horse' || kit === 'grey' ? 1.48 : 1);
    };
    if (this.walker) {
      const w = this.walker;
      human('officer', w.x, w.z, w.face, w.step, w.pace, 0, 0, coat, gold, 1.044);
    }
    const roll = this.roll!;
    if (!parade) {
      for (let i = 0; i < this.players.length; i++) {
        const { x, z, face } = cardSeat(i);
        const play = (t * 0.54 + 4 - i) % 4;
        const deal = play < 1 ? ease(Math.min(play * 3, (1 - play) * 2.5)) : 0;
        human('cards', x, z, face + 0.065 * Math.sin(t * 1.9 + i), t, 0, deal);
      }
      if (standing(c, 'ward')) {
        human('washer', washStand.x - 0.33, washStand.z + 1.16, 0, t, 0, pulse(t * 3.89));
      }
      if (roll.markers > 0) {
        const { x, z } = quietPlot;
        human('officer', x + 1.02, z + 2.13, -0.53, t);
        if (roll.recent) {
          human('burial', x - 1.53, z + 1.38, 0.03, t, 0, pulse(t * 2.86));
          for (const side of [-1, 1]) human('tall', x - 0.64 + side * 1.39, z + 3.57, 0, t);
        }
      }
    }
    // The quartermaster, map staff and trophies at the pavilion.
    this.groups.eagle.put(-0.18, 3.66, -8.57, 0, t, 0, 0, 1.56, coat, gold);
    human('officer', -1.81, -3.28, 1.55 + 0.29 * Math.cos(t), t);
    human('officer', 1.82, -3.19, -1.51, t, 0, ease(Math.max(0, Math.sin(1.9 * t))));
    human('marcher', 0.14, -4.54, rad + 0.19 * Math.cos(t * 0.6));
    for (const [i, q] of this.trophies.entries()) {
      const x = i % 2 ? -4.61 : 4.23,
        z = -11.5 + 1.57 * Math.floor(i / 2);
      const u = uniforms[q.enemy];
      this.groups[q.corrupt ? 'blackSilk' : 'greenStandard'].put(
        x,
        0,
        z,
        (i % 2 ? 1 : -1) * 1.17,
        t,
        0,
        0,
        0.93,
        u.flag,
        u.facing,
      );
    }
    const turn = (t * 1.59) % 20;
    // Parade, halt, present, recover and countermarch. Each rank follows the drummer.
    if (standing(c, 'billets')) {
      const count = 3 + Math.min(2, r.reserve);
      for (let j = 0; j < count; j++)
        for (let i = 0; i < 10; i++) {
          const u = (turn + 19.99 - j * 0.07 - i * 0.03) % 20;
          const z = -5.97 + j * 0.92 + 2.64 * (clamp(u / 3, 0, 1) - clamp((u - 10) / 3, 0, 1));
          const f = rad + rad * ease((u - 8) / 1.5) + rad * ease((u - 18) / 1.5);
          const march = u < 3 || (u > 10 && u < 13);
          const shot = ease(((u % 10) - 4) * 1.74) * (1 - ease(((u % 10) - 6.3) * 1.3));
          human(j === 0 ? 'tall' : 'line', -19.72 + i * 1.05, z, f, t * 6.2, march ? 1 : 0, shot);
        }
      human('drummer', -20.94, -1.4, 1.43, t);
      human('fifer', -21.19, -2.62, 1.67, t);
      human('officer', -14.8, 0.48, 0.13 * Math.sin(t * 0.9), t);
      this.groups.eagle.put(-20.27, 0, -6.86, 0.16, t, 0, 0, 1.16, coat, trim);
      for (let i = 0; i < r.reserve; i++) human('marcher', -12.42 + i * 0.88, 0.67, -1.7);
    }
    for (let i = 0; i < this.members.length; i++) {
      const { x, z, face } = seatAt(i),
        m = this.members[i];
      const lift = ease((pulse(t * 1.38 + i * 2.62) - 0.82) * 6);
      human('veteran', x, z, face + 0.13 * Math.sin(t * 0.68 + i), t, 0, lift);
      if (m.personal?.medals?.length) this.groups.pin.put(x, -0.176, z, face, t, 0, 0, 0.86, coat, gold);
    }
    human('marcher', -3.31, 5.6, 1.73);
    human('fifer', 2.83, 5.17, -1.68, t);
    if (standing(c, 'wagons')) {
      for (let i = 0; i <= Math.floor(r.wagons / 2); i++) {
        const d = t * 2.24 + (i * cartLap) / (1 + Math.floor(r.wagons / 2)),
          box = alongLoop(d),
          team = alongLoop(d + 2.57);
        const face = Math.atan2(team.x - box.x, box.z - team.z);
        this.groups.wagon.put(box.x, 0, box.z, face, d / 0.57, 0.25, 0, 1, coat, trim);
        this.shade(box.x, box.z, 2.04);
        human('horse', team.x, team.z, face, d * 3.02, 1);
        human(
          'marcher',
          box.x + 0.21 * Math.cos(face) + 0.79 * Math.sin(face),
          box.z + 0.21 * Math.sin(face) - 0.79 * Math.cos(face),
          face,
          d,
          0.12,
          0,
          1.13,
          coat,
          trim,
          0.75,
        );
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = 11.16 + (i % 4) * 2.65,
        z = 5.39 + Math.floor(i / 4) * 3.02;
      human(
        i % 3 ? 'horse' : 'grey',
        x,
        z,
        i === 6 ? 0 : i * 0.76 + 0.17 * Math.sin(t + i),
        t * 0.76 + 0.8 * i,
        0.084,
      );
    }
    human('groom', 17.51, 8.05, -Math.PI / 2, t, 0, pulse(t * 3.415));

    if (standing(c, 'ward')) {
      const beds = Math.min(cots.length, 1 + r.beds, roll.wounded);
      for (let i = 0; i < beds; i++) {
        const [x, z] = cots[i];
        this.groups.patient.put(x, -0.154, z, 0, 0, 0, 0, 1, coat, trim);
      }
      for (let i = 0; i <= r.surgeons; i++) {
        const [x, z] = cots[i];
        if (i < beds) human('surgeon', x - 0.87, z - 0.38, rad * 0.5, t + i, 0, pulse(t * 3.11 + i));
        else human('medic', 11.78 + i * 1.37, -1.06, rad * 0.33, 0, 0, pulse(t + i), 0, linen, red);
      }
      if (roll.wounded > beds) {
      const leg = ((t * 0.088) % 1) * 2;
      const z = -8.1 + 6.33 * ease(leg > 1 ? 2 - leg : leg);
      const f = leg < 1 ? rad : 0;
      for (const s of [-1, 1]) human('medic', 16.36, z + s * 1.31, f, t * 5.43, 0.82, 0, 0, linen, red);
      this.groups[leg < 1 ? 'stretcher' : 'patient'].put(16.36, 0, z, f, t * 5.43, 0.82, 0, 1, coat, trim);
      }
      for (let i = 0; i < r.bearers; i++)
        human('medic', 9.47 + i * 1.04, -6.94, rad, t, 0.031, 0, 0, linen, red);
    }
    if (standing(c, 'guard')) {
      for (let j = 0; j < r.guard; j++)
        human(
          'line',
          j < 2 ? 4.3 + j : 5 - j * 3.62,
          j < 2 ? 16.15 : 16.51,
          rad,
          t,
          0.02,
          0,
          j < 2 ? 2.6 : 0,
        );
      for (const side of [-1, 1]) human('tall', side * 1.7, 17.2, rad - 0.4 * side);
    }
    if (standing(c, 'billets')) {
      for (let j = 0; j < r.school; j++) {
        const [x, z] = yard('school', j);
        human('officer', x, z + 0.06, rad + 0.28 * Math.sin(t), t, 0, 0, 0.53);
        for (let k = 0; k < 4; k++)
          human('line', x - 1.3 + k * 0.91, z + 2.24, 0, t, 0.15, 0.23 * pulse(t * 0.97 + j));
      }
      for (let i = 0; i < r.billets; i++) {
        const x = -23 + (i % 5) * 5.52,
          z = -24.36 - 5.45 * Math.floor(i / 5);
        human(i % 2 ? 'marcher' : 'tall', x + 1.45, z, rad - 0.5);
      }
    }
    if (standing(c, 'ward'))
      for (let i = 0; i < r.surgeons; i++) human('medic', 11.6 + i * 5.8, -19.87, rad, t, 0.125, 0.07);
    if (standing(c, 'guard'))
      for (let i = 0; i < r.guard; i++) {
        const [x, z] = yard('guard', i);
        human('tall', x + 0.88, z + 2.21, rad - 0.3);
      }
    for (const k of ['academy', 'market', 'recovery'] as const) {
      for (let i = 0; i < visualRank(c, k); i++) {
        const [x, z] = yard(k, i);
        if (k === 'academy') human('officer', x, z + 1.68, rad, t, 0, pulse(t + i));
        if (k === 'market') human('cook', x, z - 0.17, rad, t, 0, pulse(t + i));
        if (k === 'recovery') human('medic', x, z + 0.44, rad - 0.3, t, 0, pulse(t + i), 0, linen, red);
      }
    }
    // Staff the outer streets as the regiment builds them.
    for (const k of [
      'remounts',
      'teamsters',
      'musicians',
      'mess',
      'wheels',
      'wrights',
      'water',
      'laundry',
      'dispensary',
    ] as const) {
      for (let i = 0; i < visualRank(c, k); i++) {
        const [x, z] = yard(k, i);
        const work = pulse(t * 1.62 + i);
        switch (k) {
          case 'remounts':
            human(i % 2 ? 'grey' : 'horse', x, z + 0.86, rad / 2, t);
            break;
          case 'musicians':
            human('drummer', x + 1.63, z + 1.55, -0.52, t);
            human('fifer', x - 1.63, z + 1.55, 0.52, t);
            break;
          case 'teamsters':
            human('marcher', x - 1.36, z + 0.67, rad / 2, t);
            break;
          case 'mess':
            human('cook', x + 1.28, z - 0.2, -rad / 2, t, 0, work);
            break;
          case 'wrights':
          case 'wheels':
            human('smith', x + 0.26, z + 1.65, 0, t, 0, work);
            break;
          case 'dispensary':
            human('surgeon', x - 1.64, z + 1.62, rad / 2, t, 0, work);
            break;
          case 'laundry':
            human('washer', x - 0.37, z + 1.25, 0, t, 0, pulse(t * 3.59 + i));
            break;
          case 'water':
            human('medic', x - 0.8, z + 0.92, 0, t, 0, work, 0, linen, red);
            break;
        }
      }
    }
    // Stable hand, campaigning cooks and file leaders between the two columns.
    if (standing(c, 'wagons')) human('cook', -4.05, 11.62, 0, t, 0, pulse(t * 2.12));
    if (parade) {
      // Two detachments pass the reviewing officer. Wrap each file only
      // once it is out among the trees, never a whole company in view.
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 8; j++) {
          const x = ((t * 1.51 + 19.5 + 34 * i - j * 1.16) % 68) - 34;
          const y = campHeight(x, 2.15);
          const step = t * 5.45 + j * 0.03;
          for (let side = -1; side <= 1; side += 2) {
            const kit =
              j === 0
                ? side < 0
                  ? 'drummer'
                  : 'fifer'
                : j === 1
                  ? side === 1
                    ? 'colour'
                    : 'officer'
                  : 'marcher';
            human(kit, x, 2.14 + side * 0.465, rad / 2, step, 1, 0, y);
          }
        }
      }
    } else
      for (const dir of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          const x = (((t * 1.35 + 15.44 * j) % 48) - 24) * dir;
          human('marcher', x, 2.11 + dir * 0.47, rad * 0.5 * dir, t * 5.1 + j, 1);
        }
      }
    for (let i = 0; i < smiths(b); i++) {
      const [x, z] = forges[i];
      const u = (t * 1.36 + i * 0.67) % 1;
      human('smith', x - 0.219, z + 1, 0, 0, 0, ease((u - 0.11) / 0.63) * (1 - ease((u - 0.76) / 0.24)));
      if (u < 0.55)
        for (let j = 0; j < 11; j++) {
          this.ember(
            x + Math.cos(j * 13) * u * (2 + j * 0.1),
            1.128 + (3 + (j % 5)) * u - 11 * u * u,
            z + Math.sin(j * 13) * u * 2.4,
            0.06,
            0.072,
            gold,
          );
        }
    }
    for (let i = 0; i < hearths.length; i++) {
      if (i === 2 && !standing(c, 'forge')) continue;
      const [x, z] = hearths[i],
        k = i === 1,
        forge = i === 2;
      if (!forge) {
        for (let j = 0; j < 21; j++) {
          const u = (t * (1.47 + j * 0.011) + j * 0.71) % 1,
            size = 0.33 * (1 - u) + 0.046;
          this.ember(
            x + Math.sin(j * 5 + u) * (0.44 - 0.4 * u),
            0.28 + u * (k ? 0.66 : 1.24),
            z + Math.cos(j * 3) * (0.38 - 0.3 * u),
            size,
            size * 1.81,
            u > 0.6 ? 0xee5922 : j % 2 ? 0xffae25 : 0xffff86,
          );
        }
        for (let j = 0; j < 11; j++) {
          const q = (t * 0.64 + j * 0.312) % 1;
          this.ember(
            x + q * q * 1.2 + 0.47 * Math.sin(j + q * 5),
            0.51 + q * (2 + (j % 4)),
            z + 0.38 * Math.cos(j + q * 2),
            0.059,
            0.084,
            0xffab39,
          );
        }
      }
      for (let j = 0; j < 16; j++) {
        const u = (t * (0.156 + j * 0.002) + j * 0.599) % 1,
          sz = (k ? 0.48 : 0.93) * (0.3 + 0.86 * u);
        const xx = x + (forge ? 1.26 : 0) + u * u * 4 + 0.46 * Math.sin(u * 11 + j) * u;
        this.ember(
          xx,
          (forge ? 5.21 : 1.51) + u * (k ? 3.51 : 7.54),
          z + (forge ? -1.16 : 0) + u * 0.53 * Math.sin(j),
          sz,
          sz,
          forge ? 0x35323b : k ? 0xfff9df : 0x898083,
          true,
        );
      }
    }
    if (review !== undefined) this.inspect(b, t, review);
    for (const batch of this.actors.values()) batch.flush();
    for (const g of this.sets) g.flush();
    for (const it of [this.ground, this.flicker, this.smoke]) {
      it.instanceMatrix.needsUpdate = true;
      if (it.instanceColor) it.instanceColor.needsUpdate = true;
    }
  }
  dispose() {
    for (const g of this.sets) g.geo.dispose();
    for (const it of [this.ground, this.flicker, this.smoke]) {
      it.geometry.dispose();
      it.material.dispose();
      it.dispose();
    }
  }
}
function banners(c: Campaign) {
  return c.history
    .flatMap((h) => (h?.won ? (h.citations?.colours ?? []) : []))
    .filter((f) => !f.exchanged)
    .slice(-8);
}
