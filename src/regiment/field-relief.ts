import type { Battle, Man, Squad } from './battle';
import { Reservations } from './navigation';
import { battery, mounted } from './units';
import { country } from './geography';
import { Landing, type Flotilla } from './landing';
import { arena, clamp, ranks, slot, LINE_GAP } from './world';
import { roadGate } from './carriageways';

type Arrival = { id: number; due: number; men?: Man[]; boats?: Flotilla };

// These are the player's own companies. Keep the actual soldiers (including
// staff, equipment, wounds and XP) off the spatial index until they arrive.
export class FieldRelief {
  readonly waves: Arrival[] = [];
  readonly landing?: Landing;
  constructor(readonly b: Battle) {
    const shore = country(b.map)?.coast?.shores.find((s) => s.bay.beaches);
    if (shore) this.landing = new Landing(shore);
    this.plan();
  }
  private candidates() {
    return this.b.squads.filter(
      (s) =>
        s.men.length &&
        !s.order.station &&
        !battery(this.b.c.companies[s.id].arm) &&
        (!this.landing || !mounted(this.b.c.companies[s.id].arm)),
    );
  }
  plan() {
    if (this.b.state !== 'deploy') return;
    const ready = this.candidates();
    const count = Math.min(
      2,
      Math.max(0, this.b.squads.filter((s) => s.men.length).length - 3),
      ready.length,
    );
    const ids = (this.b.c.route?.relief ?? this.waves.map((w) => w.id)).filter((id) =>
      ready.some((s) => s.id === id),
    );
    for (const s of ready.reverse()) if (!ids.includes(s.id)) ids.push(s.id);
    this.waves.length = 0;
    for (let i = 0; i < count; i++) this.waves.push({ id: ids[i], due: i ? 55 : 25 });
  }
  choose(index: number, id: number) {
    if (this.b.state !== 'deploy' || !this.waves[index] || !this.candidates().some((s) => s.id === id))
      return false;
    const other = this.waves.find((w) => w.id === id);
    if (other) other.id = this.waves[index].id;
    this.waves[index].id = id;
    if (this.b.c.route) this.b.c.route.relief = this.waves.map((w) => w.id);
    return true;
  }
  begin() {
    const held = new Set<Man>();
    for (const w of this.waves) {
      const s = this.b.squads[w.id];
      w.men = s.men.splice(0);
      w.boats = this.landing?.launch(s.id, w.due, w.men.length);
      for (const p of w.men) held.add(p);
    }
    let kept = 0;
    for (const p of this.b.men) if (!held.has(p)) this.b.men[kept++] = p;
    this.b.men.length = kept;
  }
  waiting(id: number) {
    return this.waves.some((w) => w.id === id && !!w.men);
  }
  update() {
    const b = this.b;
    while (this.waves.length && this.waves[0].due <= b.time) {
      const w = this.waves.shift()!;
      if (!w.men?.length) continue;
      const s = b.squads[w.id];
      const old = s.order;
      this.enter(s, w.men, w.boats);
      if (this.landing && w.boats) {
        const at = b.roads.space(this.landing.destination(w.boats));
        b.move(s.id, { ...s.order, x: at.x, z: at.z, angle: 0, files: Math.min(15, w.men.length) });
        b.message('Company ' + ranks[s.id] + ' · Ashore at ' + this.landing.shore.bay.name, true);
      } else {
        b.move(s.id, old);
        b.message('Company ' + ranks[s.id] + ' · Reinforcements on the rear road', true);
      }
      b.effects.push({ kind: 'rally', ci: s.id, ...s.at });
    }
  }
  private enter(s: Squad, men: Man[], boats?: Flotilla) {
    const b = this.b;
    const { rear, right } = arena(b.map);
    const occupied = new Reservations();
    for (const p of [...b.men, ...b.allies]) if (p.hp > 0) occupied.push(p);
    for (const p of b.mobs) if (p.health > 0) occupied.push(p);
    const landing = this.landing;
    const gate =
      boats && landing
        ? landing.position(boats, Math.floor(men.length / 2))
        : roadGate(b.roads, { x: s.order.x, z: rear }, 'rear');
    const files = Math.min(22, Math.max(8, Math.ceil(men.length / 8)));
    const halfDepth = (Math.ceil(men.length / files) - 1) * LINE_GAP * 0.5;
    const entry =
      landing && boats
        ? {
            x: landing.shore.at(boats.beach, -3.1),
            z: boats.beach,
            angle: (-landing.shore.side * Math.PI) / 2,
            files,
          }
        : { x: clamp(gate.x, 16 - right, right - 16), z: rear - 0.5 - halfDepth, angle: 0, files };
    s.at = { ...entry };
    s.order = entry;
    s.kit.serving = true;
    for (const [i, p] of men.entries()) {
      const at = boats && landing ? landing.position(boats, i) : slot(entry, i, men.length);
      const pt = b.roads.space(at, occupied);
      occupied.push(pt);
      p.goal = pt;
      p.x = pt.x;
      p.z = pt.z;
      p.face = entry.angle;
      p.lift = 0;
      s.men.push(p);
      b.men.push(p);
    }
  }
}
