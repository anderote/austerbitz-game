import type { Battle } from './battle';
import type { Plumes } from './plumes';
import { clamp, randomStream } from './world';

type Puff = {
  x: number; y: number; z: number;
  birth: number; life: number; strength: number; spin: number; wind: number;
};
type Source = { x: number; y: number; z: number; load: number; since: number };
const interval = 0.34;
const limit = 896;

// Collect neighbouring hearths into a single column of soot. Detached curls
// carry on downwind when the last body turns to ash. All ages use battle time.
export class PyreSmoke {
  readonly puffs: Puff[] = [];
  private next = 0;
  private sources = new Map<number, Source>();
  reset() {
    this.puffs.length = this.next = 0;
    this.sources.clear();
  }
  private gather(b: Battle, now: number, wind: number) {
    const sources = this.sources;
    sources.clear();
    for (const { fire } of b.pyres.sites) {
      if (!fire) continue;
      for (const h of fire.cells.values()) {
        if (!h.load || h.until <= now) continue;
        const key = Math.floor(h.x / 5 + 0.5) + Math.floor(h.z / 5 + 0.5) * 4096;
        const heat = h.load * Math.min(1, (h.until - now) / 3);
        const g = sources.get(key);
        const y = b.surface.level(h.x, h.z) + 0.8;
        if (!g) sources.set(key, { x: h.x, z: h.z, y, load: heat, since: h.since });
        else {
          g.load += heat;
          g.x += (h.x - g.x) * heat / g.load;
          g.z += (h.z - g.z) * heat / g.load;
          g.y = Math.max(y, g.y);
          g.since = Math.min(g.since, h.since);
        }
      }
    }
    const tick = Math.floor(now / interval);
    for (const [k, s] of sources) {
      if (this.puffs.length >= limit) break;
      // A close-up of an isolated body gets a narrow wisp. Large, hot
      // fires throw much wider rolls of black smoke above the treetops.
      const roll = randomStream(k ^ Math.imul(tick, 733));
      const strength = Math.min(1, 0.15 + Math.sqrt(s.load) * 0.185);
      const birth = Math.max(s.since, tick * interval - roll() * 0.17);
      this.puffs.push({
        x: s.x + (roll() - 0.5) * strength, z: s.z + (roll() - 0.5) * strength,
        y: s.y, life: 4.4 + 6.5 * strength + roll() * 1.2,
        strength, birth, spin: roll() * Math.PI * 2, wind,
      });
    }
  }
  update(b: Battle, now: number, wind: number, plumes: Plumes) {
    if (now >= this.next) {
      this.next = (Math.floor(now / interval) + 1) * interval;
      this.gather(b, now, wind);
    }
    let keep = 0;
    for (const puff of this.puffs) {
      const { x, y, z, life, strength, spin, wind } = puff;
      const age = now - puff.birth, t = age / life;
      if (t >= 1) continue;
      this.puffs[keep++] = puff;
      const alpha = (0.24 + strength * 0.36) * clamp(age * 2, 0, 1) * (1 - t * t) ** 2;
      if (alpha < 0.022) continue;
      const phase = spin + age * 0.81;
      const r = (0.63 + 0.8 * strength) * (0.82 + 2.15 * t);
      const drift = wind * age * (0.22 + 1.68 * t);
      const u = x + drift + (0.17 + 0.62 * t) * Math.sin(phase);
      const v = z + Math.cos(phase) * (0.28 + 1.4 * t) + age * 0.11;
      const h = y + age * (1.85 + strength * 0.99 - t * 0.52);
      plumes.cloud.put(u, h, v, r, r * 0.98, r * 1.18, phase, t < 0.5 ? 0x17151b : 0x2b292e, alpha);
      plumes.cloud.put(u + r * 0.53, h + 0.21 * r, v - r * 0.34, r * 0.68, r * 0.78, r * 0.8,
        -phase, t < 0.34 ? 0x252027 : 0x39363c, alpha * 0.69);
    }
    this.puffs.length = keep;
  }
}
