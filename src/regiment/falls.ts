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
  'Left shoulder roll',
  'Break fall',
  'Kneeling slump',
  'Spin onto back',
  'Heel skid',
  'Arms spread',
  'One knee',
  'Knocked backwards',
  'Shoulder tumble',
] as const;
export const fallFrames = 27;
export const fallCount = falls.length;
const infantryFalls = [0, 1, 2, 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15];
export const duration = [0.686, 0.977, 0.821, 0.78, 0.617, 0.685, 0.685, 0.91, 0.835, 1.18, 0.94, 0.79, 0.66, 1.54, 1.12, 1.21];
export function fallStyle(m: Pick<Corpse, 'id' | 'impact' | 'kind' | 'mounted'>, gore: boolean) {
  if (m.impact !== undefined) return gore && !m.mounted ? 6 : 5;
  if (!m.mounted && (m.kind === 'man' || ('russian' in m && m.russian)))
    return infantryFalls[(Math.abs(m.id) * 5) % infantryFalls.length];
  if (m.kind === 'runner') return m.id % 2 ? 4 : 0;
  return (Math.abs(m.id) * 7 + Math.floor(Math.abs(m.id) / 5)) % 5;
}
export const fallenTime = (m: Pick<Corpse, 'impact' | 'id' | 'mounted' | 'kind'>) =>
  m.mounted ? 1.02 : m.impact !== undefined ? 0.685 : duration[fallStyle(m, false)];
