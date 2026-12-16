import type { Battle } from './battle';
import { ground, type Point } from './world';

export const handle = 1.36;
export const grip = 0.83;
export const drop = 0.675;
export const carryBob = (phase: number) => 0.026 * Math.cos(2 * phase);

type Team = Point & {
  rival?: import('./career').Rival;
  face: number;
  step: number;
  walking: boolean;
  lower: number;
  loaded: boolean;
};

// Solve the horizontal reach of the poles on the actual surface. Shortening
// the projected span keeps the poles rigid and each carrier above his own feet.
export function litterPose(a: Team, height: (x: number, z: number) => number) {
  const dx = Math.sin(a.face),
    dz = -Math.cos(a.face);
  const sample = (d: number) => height(a.x + dx * d, a.z + dz * d);
  let pitch = 0,
    reach = handle,
    front = sample(reach),
    back = sample(-reach);
  // Ordinary grades converge in a couple of iterations. Bracket the root
  // for steep or uneven banks where a fixed-point iteration could oscillate.
  let low = -Math.PI / 2,
    high = Math.PI / 2;
  for (let i = 0; i < 16; i++) {
    const rise = (front - back) / 2;
    const error = rise - handle * Math.sin(pitch);
    if (Math.abs(error) < 0.0001) break;
    if (error > 0) low = pitch;
    else high = pitch;
    const next = Math.atan2(rise, reach);
    pitch = i < 3 && next > low && next < high ? next : (low + high) / 2;
    reach = handle * Math.cos(pitch);
    front = sample(reach);
    back = sample(-reach);
  }
  const middle = (front + back) / 2;
  // At pickup, stop the squat early if the crest meets the canvas.
  const lower = a.walking ? 0 : Math.min(a.lower, Math.max(0, (middle + grip - sample(0) - 0.08) / drop));
  const bed = middle - drop * lower + (a.walking ? carryBob(a.step) : 0);
  return {
    rival: a.rival,
    x: a.x,
    z: a.z,
    face: a.face,
    step: a.step,
    walking: a.walking,
    loaded: a.loaded,
    lower,
    dx: dx * reach,
    dz: dz * reach,
    front,
    back,
    pitch,
    bed,
  };
}

export function fieldLitters(b: Battle) {
  const result: ReturnType<typeof litterPose>[] = [];
  const height = (x: number, z: number) => ground(x, z, b.map) + b.surface.pile(x, z);
  if (b.hospital) for (const a of b.hospital.teams) result.push(litterPose(a, height));
  if (b.rivalCamp)
    for (const team of b.rivalCamp.teams)
      result.push(litterPose({ ...team, rival: b.rivalCamp.rival }, height));
  if (b.orders)
    for (const u of b.orders.parties) {
      if (u.cargo !== 'wounded' || u.settled || (u.waiting && u.delay > 0)) continue;
      result.push(
        litterPose(
          {
            x: u.x,
            z: u.z,
            face: u.angle,
            step: u.distance * 3.5,
            walking: !!u.moving,
            lower: 0,
            loaded: true,
          },
          height,
        ),
      );
    }
  return result;
}
