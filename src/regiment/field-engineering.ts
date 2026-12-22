import { studyOf } from './battlefields';
import type { Battle } from './battle';
import { type Feature, landmarks } from './geography';
import { scene } from './road';
import {
  bankWidth,
  bridgeKind,
  bridgeWidth,
  brook,
  clamp,
  crossing,
  crossings,
  decks,
  dist2,
  type Point,
} from './world';

export type Span = Point & {
  width: number;
  completion: number; // Physical section between the abutments
  building: boolean;
  life: number;
  task: 'mill' | 'train' | 'foot' | 'break';
  ready: number;
};
export type Impact = Point & { radius: number };
export type Barricade = Feature & { remaining: number; masonry?: boolean };

// Static country data are shared by previews, saves and other battles.
// All damage, temporary obstacles and engineering belong to this battle.
export class FieldEngineering {
  readonly spans = new Map<number, Span>();
  readonly hits = new Map<Feature, number>();
  readonly banks: Feature[] = [];
  readonly shutters = new Map<Feature, import('./gallery').Place[]>();
  readonly cuts: Impact[] = [];
  private readonly cells = new Map<number, Impact[]>();
  private readonly decks: number[];
  private treeTime = 0;
  private nextRepair = 0;
  private repairTime = 0;
  private readonly name?: string;
  private gateName = 'Mstislavl Gate';
  version = 0;
  closed = 0;
  gate?: Barricade;
  constructor(
    private readonly b: Battle,
    campaign: boolean,
  ) {
    this.decks = decks[b.map] ?? [];
    if (!campaign) return;
    this.name = scene(b.map)?.field?.name;
    const gate = studyOf(scene(b.map)?.field)?.gate;
    if(gate){
      this.gateName = gate.name;
      this.gate = {kind:'wall',x:gate.x,z:gate.z,w:6.15,d:gate.wood ? 0.78 : 1.08,height:gate.wood?3.25:3.5,
        remaining:1,masonry:!gate.wood};
    }
    for (const x of this.decks) {
      const kind = bridgeKind(b.map,x);
      if (kind !== 'timber' && kind !== 'pontoon') continue;
      const task =
        this.name === 'Berezina'
          ? x < 0
            ? 'foot'
            : 'train'
          : this.name === 'Maloyaroslavets' && x === 3
            ? 'mill'
            : 'break';
      const damaged = task !== 'break' || (this.name === 'Vyazma' && x === 0);
      const span: Span = {
        x,
        z: brook(x, b.map),
        width: bridgeWidth(x),
        completion: damaged ? 0 : 1,
        building: damaged,
        life: damaged ? 0 : 1,
        task,
        ready: damaged && task === 'break' ? 55 : 0,
      };
      this.spans.set(x, span);
    }
    this.setBanks();
  }
  private setBanks() {
    const keep = this.gate && this.gate.remaining > 0;
    this.banks.length = 0;
    if (keep) this.banks.push(this.gate!);
    this.closed = 0;
    for (const q of this.spans.values())
      if (q.building) {
        this.closed++;
        this.banks.push({
          kind: 'wall',
          height: 0,
          w: q.width * 0.5,
          d: bankWidth[this.b.map] - 0.18,
          x: q.x,
          z: q.z,
        });
      }
  }
  blocked(x: number, z: number, margin = 0) {
    if (!this.banks.length) return false;
    for (const f of this.banks)
      if (Math.abs(x - f.x) <= f.w + margin && Math.abs(z - f.z) <= f.d + margin) return true;
    return false;
  }
  open(x: number) {
    return !this.spans.get(x)?.building;
  }
  crossing(x: number) {
    const ideal = crossing(x, this.b.map);
    if (!this.closed || this.open(ideal)) return ideal;
    let nearest = ideal,
      d = Infinity;
    for (const mid of this.decks)
      if (this.open(mid) && Math.abs(x - mid) < d) {
        d = Math.abs(x - mid);
        nearest = mid;
      }
    return nearest;
  }
  get deckKey() {
    // Art can change at most eight times as a trestle goes up. The
    // collision field changes only twice, when closed and when reopened.
    let k = '';
    for (const span of this.spans.values())
      if (span.building) k += span.x + '.' + Math.floor(span.completion * 8) + '/';
    return k;
  }
  private changed() {
    this.setBanks();
    this.version++;
    this.b.changePassage();
  }
  private effect(p: Point) {
    this.b.effects.push({ kind: 'break', x: p.x, z: p.z });
  }
  breach() {
    if (!this.gate || !this.banks.includes(this.gate)) return;
    this.gate.remaining = 0;
    this.effect(this.gate);
    this.changed();
    this.b.message(this.gateName + ' is open', true);
  }
  // A collapse closes the central deck to both armies. Landing parties cut
  // off on the far side can still use another crossing or help with repairs.
  private destroy(q: Span) {
    if (q.building || this.decks.length - this.closed <= 1) return;
    q.building = true;
    q.ready = this.b.time + 6;
    q.life = q.completion = 0;
    this.effect(q);
    this.changed();
    this.b.message('Bridge down · Hold the bank for repairs', true);
  }
  // Deliberate demolition during a withdrawal. Never trap stragglers
  // on a sealed bank. At Acre the last route is a shallow inland ford.
  dropSpan(x: number) {
    const span = this.spans.get(x);
    if (!span || span.ready === Infinity || (!span.building && this.decks.length-this.closed<=1)) return false;
    span.ready = Infinity;
    if (!span.building) {
      span.building = true;
      this.effect(span);
    }
    span.completion = span.life = 0;
    this.changed();
    return true;
  }
  private repair(q: Span, value: number) {
    if (!q.building || this.b.time < q.ready) return;
    q.completion = clamp(q.completion + value, 0, 1);
    if (q.completion >= 1) {
      q.building = false;
      q.life = 1;
      this.changed();
      this.b.message(
        (q.task === 'mill' ? 'Road' : q.task === 'train' ? 'Wagon' : q.task === 'foot' ? 'Foot' : 'Timber') +
          ' bridge open',
        true,
      );
    }
  }
  trestle(lane: number) {
    return this.spans.get(crossings[this.b.map][lane * 2]);
  }
  work(lane: number, dt: number, tools: boolean) {
    const q = this.trestle(lane);
    if (q) this.repair(q, (dt * (tools ? 1.6 : 1)) / (lane ? 20 : 13));
  }
  update(dt: number) {
    if (!this.closed || this.b.time < this.nextRepair) return;
    const elapsed = Math.min(0.7, this.b.time - this.repairTime || dt);
    this.nextRepair = this.b.time + 0.33;
    this.repairTime = this.b.time;
    for (const q of this.spans.values()) {
      if (q.ready === Infinity || !q.building || q.task === 'train' || q.task === 'foot') continue;
      // Pioneers can work from either bank. Diverting a company to the
      // abutment speeds up the repair, even on the far side of the river.
      const covered = this.b.squads.some(
        (s) =>
          s.men.length >= 5 &&
          !s.routing &&
          (dist2(s.at, q) < 18 ** 2 || (dist2(s.at, q) < 33 ** 2 && dist2(s.order, q) < 21 ** 2)),
      );
      this.repair(q, elapsed * (covered ? 1 / 10 : 1 / 54));
    }
  }
  // Roughly four field-gun impacts on a farmhouse. Fortified masonry
  // outlasts timber, and a glancing hit on the far edge does less harm.
  bombard(at: Point, radius: number, power: number) {
    const b = this.b;
    if (!this.name || power <= 0) return;
    const reach = Math.max(1.15, radius);
    const distance = (f: Feature) =>
      Math.hypot(Math.max(0, Math.abs(f.x - at.x) - f.w), Math.max(0, Math.abs(f.z - at.z) - f.d));
    const gate = this.gate;
    if (gate?.remaining && distance(gate) < reach) {
      gate.remaining -= clamp(power / 42, 0.075, 0.52) * (1 - (distance(gate) / reach) * 0.65);
      if (gate.remaining <= 0) this.breach();
      else this.version++;
    }
    if (this.spans.size)
      for (const q of this.spans.values()) {
        if (
          q.building ||
          Math.abs(q.x - at.x) > q.width * 0.5 + reach ||
          Math.abs(q.z - at.z) > bankWidth[b.map] + reach
        )
          continue;
        q.life -= clamp(power / 55, 0.02, 0.34);
        if (q.life <= 0) this.destroy(q);
      }
    for (const f of landmarks(b.map)) {
      if (b.ruins.has(f) || Math.abs(f.x - at.x) > reach + f.w || Math.abs(f.z - at.z) > reach + f.d)
        continue;
      if (f.kind !== 'house' && f.kind !== 'mill' && f.kind !== 'wall') continue;
      if (
        f.finish === 'frigate' ||
        f.finish === 'sluice' ||
        f.finish === 'watchtower' ||
        f.finish === 'bank' ||
        f.finish === 'pier' ||
        f.design === 'obelisk' ||
        f.design === 'grave' ||
        f.design === 'balloon'
      )
        continue;
      const d = distance(f);
      if (d >= reach) continue;
      const timber = f.finish === 'palisade';
      const strength = timber ? 23 : f.kind === 'wall' || f.height > 7 ? 124 : 48;
      const value = (this.hits.get(f) ?? 0) + clamp(power / strength, 0.025, 0.72) * (1 - (0.72 * d) / reach);
      this.hits.set(f, value);
      this.version++;
      if (value >= 1) b.collapseBuilding(f);
    }
    this.cut(at, clamp(radius * 1.12, 1.95, 6));
  }
  // Only keep a bounded set of distinct strikes that can fell timber. This
  // is also the sparse lookup for removing individual scenery instances.
  burnTree(at:Point) {
    this.cut(at,1.15,true);
  }
  private cut(at: Point, r: number, scorched=false) {
    if (this.cuts.length >= 320 || (!scorched && this.b.time < this.treeTime) || (this.felled(at) && this.b.time > 0))
      return;
    const q = { x: at.x, z: at.z, radius: r };
    if (!scorched) this.treeTime = this.b.time + 0.36;
    this.cuts.push(q);
    for (let i = Math.floor((q.x - r) / 12); i <= Math.floor((q.x + r) / 12); i++) {
      for (let j = Math.floor((q.z - r) / 12); j <= Math.floor((q.z + r) / 12); j++) {
        const key = i + j * 200;
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key)!.push(q);
      }
    }
    this.version++;
  }
  felled(t: Point) {
    const nearby = this.cells.get(Math.floor(t.x / 12) + Math.floor(t.z / 12) * 200);
    return !!nearby?.some((q) => dist2(q, t) < q.radius ** 2);
  }
}
