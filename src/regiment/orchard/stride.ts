import { Matrix4, Vector3 } from 'three';
import { at, bend, pivot, smooth, v } from './bones';
import { Joint } from './joints';

const tau = 2 * Math.PI;
const trot = [0, 0.5, 0.5, 0];
const gallop = [0.49, 0, 0.65, 0.145];

// The original horse is sculpted in rest coordinates. Match the exact
// sculpted knee at both ends of the joint, even at full extension.
function segment(a: Vector3, b: Vector3, start: Vector3, end: Vector3) {
  const rest = b.clone().sub(a),
    target = end.clone().sub(start);
  const base = Math.atan2(rest.z, rest.y);
  return new Matrix4()
    .makeTranslation(start.x, start.y, start.z)
    .multiply(new Matrix4().makeRotationX(Math.atan2(target.z, target.y)))
    .multiply(new Matrix4().makeScale(1, target.length() / rest.length(), 1))
    .multiply(new Matrix4().makeRotationX(-base))
    .multiply(new Matrix4().makeTranslation(-a.x, -a.y, -a.z));
}

export function horseStride(m: Matrix4[], phase: number, fast: boolean) {
  const bob = fast ? 0.082 * Math.cos(phase + 0.22) : 0.036 * Math.cos(2 * phase + 0.52);
  const pitch = fast ? -0.095 * Math.sin(phase) : 0.026 * Math.sin(2 * phase);
  const root = (m[Joint.Root] = pivot(v(0, 1.2, 0), v(0, 1.15 + bob, 0), pitch));
  m[Joint.Neck] = pivot(
    v(0, 1.414, -0.469),
    v(0, 1.414, -0.469),
    (fast ? -0.13 : 0.015) + 0.088 * Math.sin(phase + 0.87),
    0.025 * Math.cos(phase),
  ).premultiply(root);
  m[Joint.Tail] = pivot(
    v(0, 1.492, 0.729),
    v(0, 1.492, 0.729),
    (fast ? -0.59 : -0.2) + 0.12 * Math.sin(phase - 0.83),
    0,
    0.19 * Math.cos(phase),
  ).premultiply(root);
  for (let k = 0; k < 4; k++) {
    const x = k < 2 ? -0.207 : 0.207,
      sign = k % 2 ? 1 : -1;
    const t = (1 + phase / tau - (fast ? gallop : trot)[k]) % 1;
    const stance = fast ? 0.24 : 0.42;
    const recover = Math.max(0, (t - stance) / (1 - stance));
    const lift = Math.sin(Math.PI * recover) ** 2;
    const reach = t < stance ? t / stance : 1 - smooth(0, 1, recover);
    const hip = v(x, 1.212, sign * 0.537),
      joint = v(x, 0.646, sign * 0.679);
    const toe = v(x, 0.013, sign * 0.599 - 0.056);
    const a = at(root, hip.x, hip.y, hip.z);
    const foot = v(
      x,
      toe.y + (fast ? 0.405 : 0.238) * lift,
      toe.z + (reach - 0.5) * (fast ? 1.085 : 1.045) - sign * lift * 0.12,
    );
    const knee = bend(a, foot, v(0, 0, sign), hip.distanceTo(joint), joint.distanceTo(toe));
    m[Joint.NearFore + k] = segment(hip, joint, a, knee);
    m[Joint.NearForeShin + k] = segment(joint, toe, knee, foot);
  }
  return bob - 0.05;
}
