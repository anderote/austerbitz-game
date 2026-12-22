import { bedroll, bedMotion } from './bedroll';
import { Matrix4 } from 'three';
import { at, bend, link, pivot, v } from './bones';
import { Joint, infantry } from './figures';
import { sides } from './carve';

export const duties = {
  cook: 'crew',
  veteran: 'sergeant',
  smith: 'crew',
  surgeon: 'medic',
  cards: 'fusilier',
  washer: 'crew',
  groom: 'crew',
  burial: 'crew',
} as const;
export type Duty = keyof typeof duties;
export const dutyFrames = 24;

export type Activity = Duty | 'sleep';
export function dutyFigure(job: Activity) {
  if (job === 'sleep') return bedroll();
  const cook = job === 'cook',
    smith = job === 'smith' || job === 'groom' || job === 'burial',
    veteran = job === 'veteran' || job === 'cards';
  const linen = 0xffedcd,
    gold = 0xe4ab3e,
    wine = 0xa12729,
    coal = 0x382e30;
  const shirt = cook || job === 'washer' ? linen : smith ? 0xb9ac96 : undefined;
  const s = infantry(duties[job], false, true, shirt);
  s.tag = Joint.Head;
  if (cook) {
    s.profile(
      linen,
      [
        [0.163, 0.124, 0.134],
        [0.225, 0.122, 0.14],
        [0.264, 0.17, 0.17],
        [0.356, 0.145, 0.151],
        [0.39, 0.09, 0.11],
      ],
      10,
    );
    s.box(0.066, 0.181, 0.125, 0.099, 0.125, 0.042, 0xe1c49c);
  } else if (smith) {
    s.profile(
      0x8b3021,
      [
        [0.166, 0.127, 0.14],
        [0.205, 0.131, 0.142],
        [0.262, 0.095, 0.11, 0.045],
      ],
      9,
    );
    s.box(-0.072, 0.15, 0.138, 0.063, 0.16, 0.044, wine);
    s.profile(coal, [
      [-0.025, 0.042, 0.05, -0.075],
      [0.042, 0.09, 0.09, -0.049],
      [0.074, 0.095, 0.075, -0.07],
    ]);
  } else if (veteran) {
    s.profile(0x1b3659, [
      [0.17, 0.128, 0.14],
      [0.264, 0.136, 0.147],
      [0.323, 0.101, 0.138, 0.03],
      [0.345, 0.065, 0.099, 0.089],
    ]);
    s.profile(wine, [
      [0.163, 0.133, 0.144],
      [0.214, 0.135, 0.145],
    ]);
    s.oval(0, 0.24, 0.204, 0.051, 0.067, 0.047, wine);
    s.box(0, 0.206, -0.149, 0.054, 0.06, 0.013, gold);
    for (const j of sides) {
      s.box(j * 0.091, 0.113, -0.061, 0.039, 0.127, 0.052, 0xaca79e);
      s.box(j * 0.04, 0.067, -0.146, 0.09, 0.032, 0.028, 0xd3c5aa, -j * 0.2);
    }
  } else {
    s.profile(0x183835, [
      [0.162, 0.135, 0.143],
      [0.24, 0.146, 0.145],
      [0.295, 0.106, 0.116],
    ]);
    s.profile(gold, [
      [0.168, 0.138, 0.146],
      [0.188, 0.14, 0.15],
    ]);
    s.box(0, 0.172, -0.146, 0.239, 0.019, 0.109, coal);
    for (const j of sides)
      s.rod([j * 0.044, 0.129, -0.14], [j * 0.044, 0.129, -0.155], 0.035, 0.033, 0x917a55, 8);
  }
  s.tag = Joint.Coat;
  if (veteran) {
    for (const j of sides) s.box(j * 0.223, 1.417, 0, 0.129, 0.053, 0.204, 0xb43824);
    if (job === 'veteran') {
      s.box(0.128, 1.304, -0.157, 0.068, 0.089, 0.027, wine);
      s.oval(0.128, 1.248, -0.175, 0.036, 0.037, 0.015, gold);
    }
  } else {
    const cloth = smith ? 0x70391e : cook ? 0xe6dab8 : linen;
    s.profile(shirt ?? 0x194841, [
      [0.826, 0.202, 0.16],
      [1.09, 0.193, 0.16],
      [1.35, 0.242, 0.178],
      [1.43, 0.203, 0.135],
    ]);
    s.box(0, 1.139, -0.191, 0.315, 0.441, 0.032, cloth);
    s.box(0, 0.819, -0.169, 0.383, 0.36, 0.047, cloth);
    s.profile(cook ? wine : coal, [
      [0.949, 0.208, 0.219],
      [1.009, 0.21, 0.219],
    ]);
    for (const j of sides) s.rod([j * 0.11, 1.31, -0.209], [j * 0.13, 1.443, -0.048], 0.023, 0.025, cloth);
    if (cook) {
      s.profile(wine, [
        [1.408, 0.129, 0.133],
        [1.482, 0.107, 0.107],
      ]);
      for (const j of sides) s.box(j * 0.095, 0.81, -0.198, 0.023, 0.327, 0.013, 0x82726a);
    } else if (smith) {
      s.box(0.11, 0.878, -0.202, 0.139, 0.145, 0.027, 0x492e23);
      for (const j of sides) s.oval(j * 0.122, 1.296, -0.215, 0.016, 0.016, 0.01, gold);
    } else if (job === 'surgeon') {
      s.box(0, 1.249, -0.214, 0.145, 0.041, 0.015, wine);
      s.box(0, 1.249, -0.214, 0.041, 0.145, 0.015, wine);
    }
  }
  s.tag = Joint.RightHand;
  if (cook) {
    s.rod([0, 0.09, 0.09], [0, -0.238, -0.444], 0.023, 0.018, 0x8c502b);
    s.oval(0, -0.259, -0.485, 0.089, 0.046, 0.098, 0xb57540);
  }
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
  if (job === 'cards') {
    // The table-facing side of the player's hand shows the patterned backs.
    for (const side of sides) {
      s.tag = side === 1 ? Joint.RightHand : Joint.LeftHand;
      for (let i = 0; i < (side === 1 ? 1 : 3); i++) {
        const x = side === 1 ? 0 : 0.05 * (i - 1),
          z = -0.048 - i * 0.007;
        s.box(x, 0.08, z, 0.11, 0.163, 0.009, linen, -x * 4);
        s.box(x, 0.08, z - 0.006, 0.09, 0.135, 0.006, wine, -x * 4);
        s.box(x, 0.09, z + 0.006, 0.042, 0.042, 0.007, i % 2 ? coal : wine, Math.PI / 4);
      }
    }
  }
  if (job === 'washer') {
    s.box(-0.13, -0.013, -0.054, 0.368, 0.117, 0.141, 0xb7cee6, 0.049);
    s.box(-0.14, -0.106, -0.092, 0.199, 0.132, 0.074, 0xe0eaf4, 0.06);
    s.box(-0.046, -0.17, -0.096, 0.055, 0.167, 0.082, linen, 0.15);
  }
  if (job === 'groom') {
    s.box(0, 0, -0.067, 0.168, 0.092, 0.067, 0xb1783b);
    for (let k = 0; k < 5; k++)
      s.box(k * 0.033 - 0.067, 0.003, -0.116, 0.024, 0.083, 0.064, k % 2 ? 0xe6c997 : 0xb79b6c);
  }
  if (job === 'burial') {
    s.rod([0, 0.12, 0.053], [0, -0.82, -0.39], 0.024, 0.027, 0xb17642, 7);
    s.box(0, -0.937, -0.44, 0.229, 0.311, 0.039, 0x585263, 0, 0.446);
    s.box(0, -1.058, -0.503, 0.235, 0.052, 0.044, 0xa59f91, 0, 0.446);
  }
  return s.geometry();
}

// Bake the complete work stroke once. The fire, hammer and sparks share the camp clock.
export function dutyTable(job: Activity) {
  if (job === 'sleep') return bedMotion();
  const count = dutyFrames + 1,
    data = new Float32Array(count * Joint.Count * 16);
  const seat = job === 'veteran' || job === 'cards',
    medic = job === 'surgeon' || job === 'washer';
  for (let i = 0; i < count; i++) {
    const u = i / dutyFrames;
    const m = Array.from({ length: Joint.Count }, () => new Matrix4());
    const body = (m[Joint.Coat] = pivot(
      v(0, 0.935, 0),
      v(0, seat ? 0.57 : 0.925, 0),
      job === 'cards'
        ? -0.12 - 0.17 * u
        : job === 'burial'
          ? -0.56 + 0.43 * u
          : medic
            ? -0.47 - 0.22 * u
            : seat
              ? -0.06
              : -0.21 + 0.17 * u,
    ));
    m[Joint.Head] = pivot(
      v(),
      at(body, 0, 1.481, -0.013),
      job === 'cards'
        ? -0.33 + 0.12 * u
        : job === 'burial'
          ? -0.71 + 0.32 * u
          : medic
            ? -0.62
            : seat
              ? -0.11 + 0.22 * u
              : -0.26,
    );
    for (const j of [0, 1]) {
      const side = sides[j];
      const hip = at(body, side * 0.091, 0.935, 0);
      const foot = v(side * 0.174, 0.09, seat ? -0.46 : side * 0.08);
      const knee = bend(hip, foot, v(side * 0.28, 0, -1), 0.428, 0.41);
      m[Joint.LeftThigh + j] = link(knee, hip);
      m[Joint.LeftShin + j] = link(foot, knee);
      m[Joint.LeftFoot + j] = pivot(v(), foot, 0, -side * 0.18);
      const shoulder = at(body, side * 0.213, 1.364, 0);
      const hand =
        job === 'cards'
          ? j
            ? v(0.209 - 0.08 * u, 1.07 - 0.147 * u, -0.321 - 0.288 * u)
            : v(-0.178, 1.063, -0.295)
          : job === 'washer'
            ? v(side * 0.125, 0.93 + 0.166 * u, -0.65 + 0.211 * u)
            : job === 'groom'
              ? j
                ? v(0.18, 1.032 + 0.389 * u, -0.679 + 0.062 * u)
                : v(-0.217, 1.351, -0.586)
              : job === 'burial'
                ? j
                  ? v(0.154 - 0.21 * u, 1.104 + 0.29 * u, -0.504 + 0.18 * u)
                  : v(-0.029 - 0.212 * u, 0.806 + 0.286 * u, -0.644 + 0.184 * u)
                : job === 'cook'
                  ? j
                    ? v(
                        0.07 + 0.19 * Math.cos(Math.PI * u),
                        1.411 + 0.034 * u,
                        -0.533 + 0.093 * Math.sin(Math.PI * u),
                      )
                    : v(-0.231, 0.981, -0.214)
                  : medic
                    ? v(side * (0.115 + 0.035 * u), 1.02 + 0.085 * u, -0.75 + 0.06 * side * u)
                    : seat
                      ? v(side * (0.218 - 0.124 * j * u), 0.679 + 0.411 * j * u, -0.434 + 0.22 * j * u)
                      : j
                        ? v(0.219, 1.156 + 0.56 * u, -0.658 + 0.27 * u)
                        : v(-0.26, 0.852, -0.282);
      const elbow = bend(shoulder, hand, v(side * 0.6, -1, 0.32), 0.315, 0.314);
      m[Joint.LeftSleeve + j] = link(shoulder, elbow);
      m[Joint.LeftCuff + j] = link(elbow, hand);
      m[Joint.LeftHand + j] = pivot(
        v(),
        hand,
        job === 'cards'
          ? -1.28 * u * j
          : job === 'burial'
            ? 0.17 - 0.236 * u
            : job === 'groom'
              ? 0
              : j
                ? seat
                  ? 0.4 * u
                  : medic || job === 'cook'
                    ? 0
                    : 1.2 * u
                : 0,
      );
    }
    m[Joint.Hat].copy(m[Joint.Head]);
    m.forEach((bone, k) => bone.toArray(data, (i * Joint.Count + k) * 16));
  }
  return { data, count };
}
