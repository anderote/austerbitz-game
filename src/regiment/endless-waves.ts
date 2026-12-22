import type { Appearance } from './battle';
import type { Detachment } from './columns';
import type { Sector } from './world';
// Each army has its own frontage and cavalry screen. The concentration on a
// single wing changes sides with the sector, instead of repeating one avenue.
const assaults = [
  { army: 'Austrian', name: 'Advance guard', riders: 4, width: 17 },
  { army: 'Prussian', name: 'Left hook', riders: 7, width: 11 },
  { army: 'Russian', name: 'The lost columns', riders: 3, width: 13 },
  { army: 'British', name: 'Grand battery', riders: 4, width: 17 },
  { army: 'Ottoman', name: 'The dead ride', riders: 8, width: 9 },
  { army: 'Coalition', name: 'Cavalry sweep', riders: 16, width: 15 },
] as const;
export const invasion = (wave: number) => assaults[(Math.max(1, wave) - 1) % assaults.length];
export const assaultLimit = 8200;
export function marchOnPlain(entries: Appearance[], wave: number, front: Sector) {
  const { army, width } = invasion(wave);
  const side = front - 1;
  const direction = side || (wave % 2 ? 1 : -1);
  const lines = new Map<Detachment, { x: number; delay: number }>();
  let foot = 0,
    horse = 0,
    gun = 0;
  for (const a of entries) {
    const t = a.troop;
    if (!t) continue;
    const u = t.unit;
    let line = lines.get(u);
    if (!line) {
      u.rival = army;
      u.number = (wave - 1) * 100 + lines.size + 1;
      let x = u.approach,
        delay = a.time;
      if (t.role === 'crew') {
        delay = (wave % 6 === 4 ? 0.1 : 1.5) + 0.14 * gun++;
      } else if (u.cavalry) {
        const n = horse++;
        const flank = direction * (n % 2 ? 1 : -1);
        x = flank * (Math.floor(width / 2) * 27 + 36 + (Math.floor(n / 2) % 3) * 28);
        delay = (wave % 6 === 0 ? 0 : 3.5) + Math.floor(n / 6) * 4;
      } else {
        const n = foot++,
          slot = n % width;
        const offset = slot ? Math.ceil(slot / 2) * (slot % 2 ? 1 : -1) : 0;
        x = direction * offset * 27 + side * (17 - width) * 12;
        delay = 0.15 + Math.floor(n / width) * 5 + 0.18 * Math.abs(offset) + (wave % 6 === 4 ? 3 : 0);
      }
      u.approach = u.center = x;
      line = { x, delay };
      lines.set(u, line);
    }
    a.x = line.x + t.flank;
    a.goal = line.x * (u.cavalry ? 0.86 : 0.93) + t.flank;
    a.time = line.delay;
  }
}
type Waves = {
  waveCounts: number[];
  fronts: Sector[];
  regiments: number[];
  guns: number[];
  hollow: number[];
  flanks: number[];
  total: number;
};
export function addAssault(plan: Waves) {
  const i = plan.waveCounts.length;
  const strength = Math.min(6000, 4200 + i * 200);
  const regulars = Math.round(strength * [1, 0.88, 0.55, 1, 0.32, 0.75][i % 6]);
  plan.waveCounts.push(strength);
  plan.regiments.push(regulars);
  plan.fronts.push(([1, 0, 2, 1, 2, 0, 1, 0, 2] as Sector[])[i % 9]);
  plan.guns.push(Math.min(48, 16 + 2 * i + (i % 6 === 3 ? 14 : 0)));
  plan.hollow.push(Math.floor(((strength - regulars) * 0.22) / 20) * 20);
  plan.flanks.push(0);
  plan.total += strength;
}
export function endlessPlan() {
  const waves: Waves = {
    waveCounts: [],
    fronts: [],
    regiments: [],
    guns: [],
    hollow: [],
    flanks: [],
    total: 0,
  };
  for (let i = 0; i < 3; i++) addAssault(waves);
  return {
    ...waves,
    limitedReserves: false,
    support: 'camp' as const,
    frontage: 268,
    wings: [] as number[],
    title: 'Endless · The Marchfeld',
    report: 'Hold the plain for as long as you can. Fresh armies march in until the last company breaks.',
    weather: 'Clear skies' as const,
  };
}
