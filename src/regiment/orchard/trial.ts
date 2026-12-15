import { Battle, squadStats, STEP, type Effect, type FireMode } from '../battle';
import { arms } from '../regiment';
import { compileAlbum, customArmy } from '../workshop-field';
import { workshopExample, makeCompany } from '../workshop-data';
import { workshop } from '../road';
import { randomStream, levels, type Difficulty, type Formation } from '../world';
import { commitReserves } from '../opposition';

// A depleted regiment, based on the 1808 establishment. Depot and staff
// off the field. Each battalion musters 500, in two lines of three
// companies for this exercise. The trial keeps the campaign roster intact.
export const companySize = 120;
export const companies = 6,
  battalions = 4;
export const distances = [arms.line.reach, arms.line.reach * 2, arms.line.reach * 4];
export type Size = 'company' | 'regiment';
export type Orders = FireMode | 'advance' | 'halt' | 'back';
export const lineZ = 14;
export const countFor = (size: Size) => (size === 'company' ? companySize : 2000);
export const centre = (section: number) => (section - 1.5) * 70;
export const battalionOf = (company: number) => Math.floor(company / companies);
export const outfit = (n: number) =>
  n % companies === 0 ? 'light' : n % companies === 2 ? 'grenadier' : 'line';
export const waveSizes = (size: Size, waves: boolean, difficulty: Difficulty = 'regular') => {
  const max = countFor(size) * levels[difficulty].density;
  return (waves ? [1, 0.65, 0.75, 0.6] : [1]).map((proportion) => Math.round(max * proportion));
};
export function station(n: number, size: Size): Formation {
  if (size === 'company') return { x: 0, z: lineZ, angle: 0, files: 30, spread: 0.68 };
  return {
    x: centre(battalionOf(n)) + ((n % 3) - 1) * 22,
    z: lineZ + (n % companies >= 3 ? 10 : 0),
    angle: 0,
    files: 28,
    spread: 0.598,
  };
}

// A private, in-memory workshop field. Use the real terrain, cover, targeting,
// morale and movement loop without reading or writing the player's album.
function muster(size: Size, waves: boolean, difficulty: Difficulty) {
  const a = workshopExample('blank'),
    f = a.fields[0];
  a.units = Array.from({ length: companies * battalions }, (_, i) => ({
    ...makeCompany(size === 'company' ? 'line' : outfit(i), i),
    count: size === 'company' && i === 0 ? companySize : 83 + Number(i % 3 === 1),
    files: station(i, size).files,
  }));
  f.positions = a.units.map((_, i) => {
    const { x, z } = station(i, 'regiment');
    return { x, z };
  });
  f.waves = waveSizes(size, waves, difficulty).map((dead) => ({ men: 0, dead, guns: 0, side: 1, delay: 3 }));
  f.terrain = 0;
  f.marks = [];
  compileAlbum(a);
  workshop.stages[0].orders = undefined;
  const c = customArmy(difficulty);
  if (size === 'company') {
    c.companies = c.companies.slice(0, 1);
    c.roster = c.roster.slice(0, companySize);
  }
  c.companies.forEach((co, i) => {
    co.order = station(i, size);
    co.fireMode = 'volley';
    co.training = { points: { accuracy: co.career ? 30 : 12, rank: co.career ? 30 : 12 }, perks: [] };
  });
  return c;
}
export class FieldExercise extends Battle {
  first?: { time: number; distance: number };
  constructor(
    readonly size: Size,
    readonly range: number,
    readonly waves = true,
    difficulty: Difficulty = 'regular',
  ) {
    super(muster(size, waves, difficulty));
    for (const s of this.squads) {
      // A single scale factor keeps distinctions between the three companies.
      s.baseReach = (range * arms[this.c.companies[s.id].arm].reach) / arms.line.reach;
      squadStats(this.c, s, this.plan.weather, this.squads);
    }
    this.objective = 'closed';
    this.begin();
  }
  protected override readyForReserves(age: number) {
    return (
      this.wave < this.plan.waveCounts.length &&
      !this.pending &&
      !this.countdown &&
      commitReserves(this.c.difficulty, age, 22, this.mobs.length, this.waveSize)
    );
  }
  protected override sendWave() {
    const arrivals = this.startWave();
    const rng = randomStream(27471 * this.wave);
    const flank = this.wave === 2 ? -1 : this.wave === 3 ? 1 : 0;
    const small = this.size === 'company';
    const files = small ? 18 : flank ? 134 : 201;
    const bias = (small ? 2 : 46) * flank;
    for (let i = 0; i < this.waveSize; i++) {
      const file = i % files,
        rank = Math.floor(i / files);
      const x = bias + (file - (files - 1) / 2) * 1.286 + (rng() - 0.5) * 0.609;
      const z = lineZ - 82 - rank * 1.674 - rng() * 1.039;
      const n = rng();
      const kind =
        n < 0.109 * this.wave
          ? 'runner'
          : n < 0.139 * this.wave
            ? 'brute'
            : n < 0.183 * this.wave
              ? 'hollow'
              : 'lost';
      const a = { kind, time: rank * 0.18, x, z, goal: x * 0.916 + (rng() - 0.5) * 3.062 } as const;
      if (this.wave === 1) this.spawn(a);
      else arrivals.push(a);
    }
  }
  advanceTick(observe?: (b: FieldExercise, e: Effect) => void) {
    this.step(STEP);
    if (!this.first) {
      const p = this.projectiles.find((e) => e.claim);
      if (p?.claim)
        this.first = { time: this.time, distance: Math.hypot(p.claim.x - p.from.x, p.claim.z - p.from.z) };
    }
    if (observe) for (const e of this.effects) observe(this, e);
    this.effects.length = 0;
  }
  orderSection(wing: number, order: Orders) {
    for (const s of this.squads) {
      if (wing !== -1 && battalionOf(s.id) !== wing) continue;
      if (order === 'halt') this.halt(s.id);
      else if (order === 'advance' || order === 'back') {
        const dest = station(s.id, this.size);
        this.move(s.id, { ...dest, z: dest.z - (order === 'advance' ? 15 : 0) });
      } else this.setFire(s.id, order);
    }
  }
}
