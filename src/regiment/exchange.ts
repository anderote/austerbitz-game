import type { Arm, Campaign } from './regiment';
import { mounted, battery } from './units';

// Game-scale engagement bands. Keep the small Seven Nights arena and the
// independent range study on their own timings.
const campaigns = {
  line: [48, 9.65],
  light: [54, 9.05],
  grenadier: [45, 9.9],
  guard: [51, 9.3],
  six: [83, 8.75],
  twelve: [101, 11.2],
  twentyFour: [123, 14.45],
  gatling: [50, 0.44],
} as const;
export function fieldProfile(c: Campaign, k: Arm) {
  return c.route && !mounted(k) ? campaigns[k as keyof typeof campaigns] : undefined;
}
export const marchInContact = 1.29;
export const enemySignal = 9.94;
export const enemyBand = (veterancy: number, elite = false) => (elite ? 50 : 47) + 5 * veterancy;
export const halfSector = (k: Arm) => (battery(k) ? 0.48 : k === 'light' ? 0.97 : 0.7);
export function rangeAccuracy(gapSquared: number, reach: number, rating = 0) {
  const t = Math.min(1, Math.sqrt(gapSquared) / Math.max(1, reach));
  // The outer part of the arc is for pressure. Even a highly trained
  // formation retains a strong reason to hold fire until a closer exchange.
  return Math.min(0.93, 0.045 + 0.81 * (1 - t) ** 2.05 + Math.min(0.32, rating * 0.6) * (0.95 - 0.6 * t));
}
export function volleyInterval(base: number, cycle: number, modern: boolean) {
  return Math.max(base * (modern ? 0.44 : 0.62), cycle);
}
