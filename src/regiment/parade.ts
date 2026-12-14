import type { CampView } from './bivouac-view';
import type { Battle } from './battle';

export const scenes = [
  { name: 'Parade ground', x: -15.6, z: -3, yaw: -0.56, pitch: 0.58, span: 25 },
  { name: 'The colours', x: -0.2, z: -5.38, yaw: 0.48, pitch: 0.55, span: 23 },
  { name: 'Horse lines', x: 14, z: 6.5, yaw: -0.7, pitch: 0.59, span: 23 },
  { name: 'Field hospital', x: 14.4, z: -6.44, yaw: 0.67, pitch: 0.65, span: 24 },
  { name: 'Baggage train', x: -13.7, z: 5.8, yaw: -0.57, pitch: 0.7, span: 30 },
  { name: 'Evening roll', x: 0, z: 6.47, yaw: 0.58, pitch: 0.48, span: 16, night: 0.83 },
];

// Pan just a few metres inside each shot. A hard cut to a new subject
// keeps the scale of the little figures, even on a tall screen.
export function parade(
  village: CampView,
  b: Battle,
  seconds: number,
  index: number,
  centre: number,
  across = 1,
  up = 0.54,
) {
  const s = scenes[index];
  const aspect = innerWidth / innerHeight;
  const yaw = s.yaw + 0.177 * Math.sin(0.26 * seconds);
  const pitch = s.pitch + 0.037 * Math.sin(0.32 * seconds);
  const span = s.span * Math.min(1.55, Math.max(0.53, aspect / 1.6)) * across;
  const zoom = Math.min(82, Math.max(51.6, 34.36 * aspect)) / span;
  const x = (0.5 - centre) * span + 0.95 * Math.sin(0.372 * seconds);
  const z = ((0.5 - up) * span) / aspect / Math.sin(pitch);
  village.backdrop(
    b,
    {
      x: s.x + x * Math.cos(yaw) + z * Math.sin(yaw),
      z: s.z - x * Math.sin(yaw) + z * Math.cos(yaw),
      zoom,
      pitch,
      yaw,
    },
    seconds + 0.29,
    s.night ?? 0,
  );
}
