import type { Corpse } from './battle';
// Authored once in model space. Arrivals, bodies and the rewind into a
// revenant use the same last pose. The battle owns time and the pile height.
export const falls = [
  'Pitch forward',
  'Knees buckle',
  'Roll right',
  'Reel back',
  'Running stumble',
  'Thrown',
  'Break apart',
] as const;
export const fallFrames = 27;
export const fallCount = falls.length;
export function fallStyle(m: Pick<Corpse, 'id' | 'impact' | 'kind' | 'mounted'>, gore: boolean) {
  if (m.impact !== undefined) return gore && !m.mounted ? 6 : 5;
  if (m.kind === 'runner') return m.id % 2 ? 4 : 0;
  return (Math.abs(m.id) * 7 + Math.floor(Math.abs(m.id) / 5)) % 5;
}
export const fallenTime = (m: Pick<Corpse, 'impact' | 'id' | 'mounted' | 'kind'>) =>
  m.mounted ? 1.02 : m.impact !== undefined ? 0.685 : [0.686, 0.977, 0.821, 0.78, 0.617][fallStyle(m, false)];
