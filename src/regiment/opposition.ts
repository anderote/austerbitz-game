import { quality } from './quartermaster';
import { fieldParty, type FieldParty } from './field-party';
import type { Campaign } from './regiment';
import { battery, mounted } from './units';
import { stageDay, phase } from './road';
import type { Difficulty } from './world';

// The commander commits reserves earlier at higher difficulties. Independent
// of frame rate, camera, detail settings and the number of figures in view.
export const reserves = {
  story: { delay: 1.22, remaining: 0.32 },
  regular: { delay: 1, remaining: 0.53 },
  guard: { delay: 0.93, remaining: 0.59 },
  imperial: { delay: 0.84, remaining: 0.66 },
} as const satisfies Record<Difficulty, { delay: number; remaining: number }>;

export function commitReserves(
  mode: Difficulty,
  age: number,
  approach: number,
  left: number,
  original: number,
  pressure = 0,
) {
  const { delay, remaining } = reserves[mode];
  return (
    age >= approach * delay * (1 - pressure * 0.13) &&
    left <
      original *
        (age > 42 * delay ? Math.min(1.12, remaining + 0.33 + pressure * 0.22) : remaining + pressure * 0.24)
  );
}

// Set the opposing order of battle once, at deployment. Reserve supply,
// casualties and in-battle purchases never send extra waves mid-fight.
export function fieldStrength(c: Campaign, party: FieldParty | undefined = fieldParty(c)) {
  const sizes = c.companies.map(() => 0);
  for (const p of c.roster) if (!p.fallen && p.returnDay <= c.night && !p.aide) sizes[p.company]++;
  let manpower = 0,
    service = 0;
  for (const [i, co] of c.companies.entries()) {
    if (party && !party.extended && !party.recommended.includes(i)) continue;
    const weight = sizes[i] * (battery(co.arm) ? 14 : mounted(co.arm) ? 1.45 : 1);
    const skills = Object.values(co.training?.points ?? {}).reduce((a, b) => a + b, 0);
    const expertise =
      Math.min(1, skills / 42) * 0.46 +
      Math.min(1, (co.training?.perks.length ?? 0) / 10) * 0.2 +
      quality(co, 'muskets') * 0.068;
    manpower += weight;
    service += weight * expertise;
  }
  return { manpower, training: service / Math.max(1, manpower) };
}
export function opposition(c: Campaign) {
  // Budget the encounter for the free roster. Choosing a smaller force cannot
  // erase the enemy, and paid attachments confer a genuine advantage.
  const party = fieldParty(c);
  const { manpower, training } = fieldStrength(c, party),
    day = stageDay(c),
    act = phase(c);
  const advance = c.route?.grand ? Math.min(1, (day - 1) / 72) : Math.min(1, (day - 1) / 10);
  const strength = Math.min(1.92, Math.max(0, (manpower - 849) / 960));
  // Mobilise more reserves against a larger army, while leaving the player
  // a net advantage for every company raised and every level earned.
  const commitment = party
    ? Math.max(
        0.45,
        Math.min(
          1,
          (party.recommended.reduce((sum, i) => {
            const arm = c.companies[i].arm;
            return sum + (battery(arm) ? 75 : mounted(arm) ? 54 : 120);
          }, 0) +
            48) /
            880,
        ),
      )
    : 1;
  const scale = (1 + strength * 0.79 + training * 0.34) * commitment;
  const experience = Math.min(1, advance * 0.68 + training * 0.66);
  const pressure =
    !c.route || c.route.custom || c.difficulty === 'story' || day === 1
      ? 0
      : Math.min(1.22, 0.65 + 0.2 * advance + 0.12 * strength + (c.difficulty === 'regular' ? 0 : 0.16));
  const extraWaves = party?.extended ? Math.min(8, Math.ceil(Math.max(0, party.ready.length - 20) / 4)) : 0;
  return { scale, experience, strength, late: act >= 4, extraWaves, pressure };
}

// Five files, four ranks, one officer in the second rank.
export const guardFiles = 5;
export const guardSection = 4 * guardFiles;

// The veteran Grand Campaign host draws formed remnants of the dead.
// Narrow streets and woods concentrate the horde already. Count only the
// main horde here, leaving the flanks and the Marshal's place alone.
export function hollowGuardShare(c: Campaign, strength: number, ground: string) {
  const act = phase(c);
  if (!c.route?.grand || c.difficulty === 'story' || act < 5) return 0;
  const weight = Math.min(1, Math.max(0, (strength - 0.15) / 1.42));
  const terrain = ['City', 'Town', 'Forest', 'Pass', 'Marsh'].includes(ground) ? 0.65 : 1;
  const difficulty = c.difficulty === 'regular' ? 1 : c.difficulty === 'guard' ? 1.12 : 1.24;
  return 0.2 * weight * Math.min(1, (act - 4) / 4) * terrain * difficulty;
}
