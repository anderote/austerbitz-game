import { Matrix4 } from 'three';
import { Joint, infantry } from './figures';
import { sides } from './carve';
import { v, at, link, pivot, bend, smooth } from './bones';

// The bedroll sits on the soldier's gameplay position. A pack props up
// his head. Lifting his chest pushes the blanket down towards his feet.
export function bedroll() {
  const s = infantry('russian', false, true);
  s.tag = Joint.Head;
  s.profile(0x253c36, [
    [0.168, 0.134, 0.139],
    [0.249, 0.134, 0.135],
    [0.308, 0.099, 0.1, 0.021],
  ]);
  s.profile(0xa32d23, [
    [0.171, 0.138, 0.14],
    [0.201, 0.138, 0.14],
  ]);
  for (const side of sides) s.box(side * 0.058, 0.108, -0.122, 0.042, 0.013, 0.019, 0x633322);
  s.tag = Joint.Accessory;
  s.box(0, 0.032, 0, 0.835, 0.095, 1.97, 0x654235);
  s.box(0, 0.138, 0.669, 0.633, 0.18, 0.492, 0x4e372e);
  for (const x of [-0.19, 0.19]) s.box(x, 0.218, 0.67, 0.049, 0.051, 0.5, 0xa7875d);
  s.box(0.412, 0.138, -0.053, 0.089, 0.116, 1.64, 0x6e3e28);
  s.box(0.412, 0.173, -0.337, 0.075, 0.107, 1.24, 0x303039);
  s.tag = Joint.Prop;
  s.profile(
    0x837462,
    [
      [0.057, 0.409, 0.71, -0.169],
      [0.39, 0.372, 0.677, -0.163],
      [0.501, 0.233, 0.603, -0.142],
    ],
    10,
  );
  s.rod([-0.317, 0.467, 0.338], [0.317, 0.467, 0.338], 0.092, 0.085, 0xc1ad83, 8);
  for (let i = 0; i < 2; i++) {
    const z = 0.122 - i * 0.071;
    s.box(0, 0.506, z, 0.476, 0.025, 0.046, 0x632f27);
    for (const side of sides) s.box(0.291 * side, 0.459, z, 0.17, 0.034, 0.041, 0x632f27, -0.63 * side);
  }
  return s.geometry();
}

export const breathing = 8;
export const waking = 24;
export function bedMotion() {
  const count = breathing + waking + 1;
  const data = new Float32Array(count * Joint.Count * 16);
  for (let i = 0; i < count; i++) {
    const pose = Array.from({ length: Joint.Count }, () => new Matrix4());
    const breath = i <= breathing ? Math.sin((i * Math.PI) / breathing) ** 2 : 0;
    const t = Math.max(0, (i - breathing) / waking);
    const sit = smooth(0.01, 0.55, t);
    const feet = smooth(0.28, 0.78, t);
    const stand = smooth(0.59, 0.99, t);
    const turn = sit * (1 - stand);
    const coat = (pose[Joint.Coat] = pivot(
      v(0, 0.935, 0),
      v(0, 0.311 + breath * 0.016 - 0.061 * turn + 0.627 * stand, 0.017 - 0.066 * turn),
      Math.PI * 0.5 * (1 - sit) - 0.473 * turn,
      -0.188 * turn,
    ));
    pose[Joint.Head] = pivot(
      v(),
      at(coat, 0, 1.49, 0),
      Math.PI * 0.42 * (1 - sit) - 0.31 * turn,
      0.32 * (1 - sit),
    );
    for (const [j, side] of sides.entries()) {
      const hip = at(coat, 0.09 * side, 0.938, 0);
      const foot = v((0.117 + 0.08 * turn) * side, 0.113, -0.775 * (1 - feet) + (0.161 * side - 0.13) * turn);
      const knee = bend(hip, foot, v(0.066 * side, 1 - stand, -0.26 - stand), 0.427, 0.42);
      pose[Joint.LeftFoot + j] = pivot(v(), foot, (1 - feet) * 1.1, -side * 0.13);
      pose[Joint.LeftThigh + j] = link(knee, hip);
      pose[Joint.LeftShin + j] = link(foot, knee);
      const shoulder = at(coat, 0.21 * side, 1.364, 0);
      const hand = v(
        side * (0.062 + 0.267 * sit),
        0.365 + 0.021 * breath - 0.23 * turn + 0.524 * stand,
        0.021 + 0.075 * turn - 0.207 * stand,
      );
      const elbow = bend(shoulder, hand, v(0.84 * side, -0.61, 0.27), 0.316, 0.316);
      pose[Joint.LeftSleeve + j] = link(shoulder, elbow);
      pose[Joint.LeftCuff + j] = link(elbow, hand);
      pose[Joint.LeftHand + j] = pivot(v(), hand, 0.61);
    }
    pose[Joint.Prop]
      .makeScale(1, 1 + 0.04 * breath - 0.737 * sit, 1 - 0.58 * sit)
      .setPosition(0, 0, -0.569 * sit);
    pose.forEach((mat, j) => mat.toArray(data, (i * Joint.Count + j) * 16));
  }
  return { count, data };
}
