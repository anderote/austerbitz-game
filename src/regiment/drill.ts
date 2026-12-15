import { Battle, STEP } from './battle';
import { formColumns } from './columns';
import { newGrand } from './regiment';

// A single encounter for the side-by-side exercise. Equal seeds give both
// views a fresh copy of the same soldiers, terrain and opposing company.
export class ValmyDrill extends Battle {
  constructor(seed: number, advance: boolean) {
    const c = newGrand(seed);
    c.companies = [c.companies[1]];
    c.roster = c.roster.filter((m) => m.company === 1);
    for (const man of c.roster) man.company = 0;
    c.works = [];
    c.companies[0].order = { x: 0, z: 20, files: 22, angle: 0 };
    // Use a fully drilled line for the standing versus charging comparison.
    c.companies[0].training = { points: { accuracy: 50, rank: 50 }, perks: [] };
    super(c);
    this.wings.length = this.allies.length = 0;
    Object.assign(this.plan, {
      waveCounts: [120],
      total: 120,
      regiments: [120],
      fronts: [1],
      wings: [],
      flanks: [0],
      guns: [0],
      hollow: [0],
    });
    this.objective = 'closed';
    this.begin();
    if (advance && !this.move(0, { ...this.squads[0].order, z: -4 }))
      throw new Error('Drill route unavailable');
  }

  // Start within sight of the French ranks so the exercise uses the
  // same combat rules from the first volley without a long approach.
  protected override sendWave() {
    this.wave = 1;
    for (const enemy of formColumns(this.map, 1, 1, 1, this.waveSize))
      this.spawn({ ...enemy, kind: 'lost', z: 3 - enemy.troop.row * 1.32 });
  }
}

export const drillDuration = 9;

// Both clocks advance one simulation step at a time. The halt order is
// resolved on a tick boundary even if several ticks fit in one video frame.
export class DrillPair {
  readonly fields: [ValmyDrill, ValmyDrill];
  readonly breaks = [0, 0];
  private ticks = 0;
  private remainder = 0;
  haltedAt?: number;
  missedHalt = false;

  constructor(
    seed: number,
    readonly haltAfter = Infinity,
  ) {
    this.fields = [new ValmyDrill(seed, false), new ValmyDrill(seed, true)];
  }
  get time() {
    return this.ticks * STEP;
  }
  get complete() {
    return this.time >= drillDuration;
  }
  halt() {
    if (this.complete || this.haltedAt !== undefined || !this.fields[1].halt(0)) return false;
    this.haltedAt = this.time;
    return true;
  }
  advance(dt: number) {
    this.remainder += dt;
    while (!this.complete && this.remainder >= STEP - 1e-8) {
      // A timed order expires if the company has already broken. Do not
      // issue it to the rallied formation many seconds later.
      if (this.haltedAt === undefined && !this.missedHalt && this.time >= this.haltAfter)
        this.missedHalt = !this.halt();
      this.remainder -= STEP;
      this.ticks++;
      this.fields.forEach((b, i) => {
        b.step(STEP);
        if (!this.breaks[i] && b.squads[0].discipline.breaks) this.breaks[i] = this.time;
      });
    }
  }
}
