import { Matrix4 } from 'three';
import { at, bend, link, pivot, v } from './bones';
import { Joint, infantry } from './figures';
import { sides } from './carve';

export const duties = { veteran: 'sergeant', smith: 'crew', surgeon: 'medic' } as const;
export type Duty = keyof typeof duties;
export const dutyFrames = 24;

export function dutyFigure(job: Duty) {
  const s = infantry(duties[job], false);
  if (job === 'surgeon' || job === 'smith') {
    s.tag = Joint.Coat;
    const cloth = job === 'smith' ? 0x804329 : 0xffedcd;
    s.box(0, 1.13, -0.191, 0.302, 0.42, 0.026, cloth);
    s.box(0, 0.829, -0.169, 0.368, 0.35, 0.035, cloth);
    s.box(0, 0.985, -0.205, 0.374, 0.038, 0.022, 0x613520);
  }
  s.tag = Joint.RightHand;
  if (job === 'smith') {
    s.rod([0, 0, 0.12], [0, 0, -0.37], 0.024, 0.028, 0x874425);
    s.box(0, 0.012, -0.342, 0.114, 0.219, 0.124, 0x686274);
    s.box(0, -0.096, -0.342, 0.122, 0.031, 0.129, 0xb3aeba);
  }
  if (job === 'veteran') {
    s.rod([-0.065, -0.044, 0], [-0.065, 0.106, 0], 0.062, 0.075, 0x9699a1, 10);
    s.rod([-0.065, 0.106, 0], [-0.065, 0.117, 0], 0.08, 0.08, 0xe0ddcb, 10);
    s.rod([-0.065, 0.117, 0], [-0.065, 0.119, 0], 0.066, 0.066, 0x573327, 10);
  }
  return s.geometry();
}

// Bake the complete work stroke once. The fire, hammer and sparks share the camp clock.
export function dutyTable(job: Duty) {
  const count = dutyFrames + 1,
    data = new Float32Array(count * Joint.Count * 16);
  const seat = job === 'veteran',
    medic = job === 'surgeon';
  for (let i = 0; i < count; i++) {
    const u = i / dutyFrames;
    const m = Array.from({ length: Joint.Count }, () => new Matrix4());
    const body = (m[Joint.Coat] = pivot(
      v(0, 0.935, 0),
      v(0, seat ? 0.57 : 0.925, 0),
      medic ? -0.47 - 0.22 * u : seat ? -0.06 : -0.21 + 0.17 * u,
    ));
    m[Joint.Head] = pivot(v(), at(body, 0, 1.481, -0.013), medic ? -0.62 : seat ? -0.11 + 0.22 * u : -0.26);
    for (const j of [0, 1]) {
      const side = sides[j];
      const hip = at(body, side * 0.091, 0.935, 0);
      const foot = v(side * 0.174, 0.09, seat ? -0.46 : side * 0.08);
      const knee = bend(hip, foot, v(side * 0.28, 0, -1), 0.428, 0.41);
      m[Joint.LeftThigh + j] = link(knee, hip);
      m[Joint.LeftShin + j] = link(foot, knee);
      m[Joint.LeftFoot + j] = pivot(v(), foot, 0, -side * 0.18);
      const shoulder = at(body, side * 0.213, 1.364, 0);
      const hand = medic
        ? v(side * (0.115 + 0.035 * u), 1.02 + 0.085 * u, -0.75 + 0.06 * side * u)
        : seat
          ? v(side * (0.218 - 0.124 * j * u), 0.679 + 0.411 * j * u, -0.434 + 0.22 * j * u)
          : j
            ? v(0.219, 1.156 + 0.56 * u, -0.658 + 0.27 * u)
            : v(-0.26, 0.852, -0.282);
      const elbow = bend(shoulder, hand, v(side * 0.6, -1, 0.32), 0.315, 0.314);
      m[Joint.LeftSleeve + j] = link(shoulder, elbow);
      m[Joint.LeftCuff + j] = link(elbow, hand);
      m[Joint.LeftHand + j] = pivot(v(), hand, j ? (seat ? 0.4 * u : medic ? 0 : 1.2 * u) : 0);
    }
    m.forEach((bone, k) => bone.toArray(data, (i * Joint.Count + k) * 16));
  }
  return { data, count };
}
