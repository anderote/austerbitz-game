import { horseCadence } from '../riding';
import { Matrix4, Vector3 } from 'three';
import { at, bend, pivot, smooth, v } from './bones';
import { Joint } from './joints';

const tau = 2 * Math.PI;
const trot = [0, 0.5, 0.5, 0];
// Hind pair drives off first, then the trailing and leading forefeet.
const gallop = [0.37, 0.13, 0.52, 0];
const leg = (k: number) => {
  const x = k < 2 ? -0.207 : 0.207, sign = k % 2 ? 1 : -1;
  return {
    x, sign,
    hip: v(x, 1.212, sign * 0.537),
    joint: v(x, 0.646, sign * 0.679),
    toe: v(x, 0.013, sign * 0.599 - 0.056),
  };
};
const legs = [0, 1, 2, 3].map(leg);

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

function plant(m: Matrix4[], k: number, start: Vector3, end: Vector3) {
  const { hip, joint, toe, sign } = legs[k];
  const knee = bend(start, end, v(0, 0, sign), hip.distanceTo(joint), joint.distanceTo(toe));
  m[Joint.NearFore + k] = segment(hip, joint, start, knee);
  m[Joint.NearForeShin + k] = segment(joint, toe, knee, end);
}

export function horseStride(m: Matrix4[], phase: number, fast: boolean) {
  const beat = fast ? phase : phase * 2;
  const bob = fast ? 0.082 * Math.cos(beat + 0.8) : -0.043 * Math.cos(beat - 2.4);
  const pitch = fast ? 0.112 * Math.sin(beat + 0.36) : 0.029 * Math.sin(beat);
  const root = (m[Joint.Root] = pivot(v(0, 1.2, 0), v(0, 1.135 + bob, 0), pitch));
  const poll = v(0, 1.414, -0.469);
  m[Joint.Neck] = pivot(poll, poll,
    (fast ? -0.24 : -0.035) + (fast ? 0.128 : 0.049) * Math.sin(beat - 0.73),
    0.032 * Math.cos(phase)).premultiply(root);
  const dock = v(0, 1.492, 0.729);
  m[Joint.Tail] = pivot(dock, dock,
    (fast ? -0.72 : -0.27) + 0.14 * Math.sin(beat - 1.16), 0,
    0.21 * Math.cos(phase - 0.53)).premultiply(root);
  for (let k = 0; k < 4; k++) {
    const { x, hip, toe, sign } = legs[k];
    const t = (1 + phase / tau - (fast ? gallop : trot)[k]) % 1;
    const stance = fast ? 0.22 : 0.39;
    const swing = Math.max(0, (t - stance) / (1 - stance));
    // During stance the hoof travels backwards at ground speed. Continue
    // through toe-off, fold under the body, then reach for the next landing.
    const length = tau / horseCadence(fast);
    const travel = (t - stance * 0.5 - smooth(0, 1, swing)) * length;
    const flex = Math.sin(Math.PI * swing) ** 2;
    const lift = flex * (1 + 0.32 * Math.cos(Math.PI * swing));
    const foot = v(x, toe.y + lift * (fast ? (sign < 0 ? 0.51 : 0.39) : 0.265),
      toe.z + travel - sign * flex * (fast ? 0.24 : 0.105));
    plant(m, k, hip.clone().applyMatrix4(root), foot);
  }
  return at(root, 0, 1.6, 0).y - 1.6;
}

// Fold each leg before the barrel rolls. The far pair trails the impact
// and the head and tail settle after the saddle has hit the ground.
export function horseFall(m: Matrix4[], t: number, side: number, style: number) {
  const lead = style === 3 ? 1 : -1;
  const buckle = smooth(0, style === 1 ? 0.43 : 0.32, t);
  const roll = smooth(style === 1 ? 0.32 : 0.17, 0.78, t);
  const bounce = Math.sin(Math.PI * smooth(0.78, 0.98, t));
  const pitch = lead * (style === 4 ? 0.44 : 0.29) * buckle * (1 - roll);
  const slide = (style >= 4 ? 0.95 : 0.45) * (1 - (1 - t) ** 3);
  const root = m[Joint.Root] = pivot(v(0, 1.2, 0),
    v(-side * 0.22 * roll, 1.2 - 0.33 * buckle - 0.46 * roll + 0.055 * bounce, -slide),
    pitch, side * 0.14 * roll, -side * (roll * Math.PI / 2 + 0.075 * bounce));
  for (let k = 0; k < 4; k++) {
    const { hip, toe, x, sign } = legs[k];
    const delay = (sign !== lead ? 0.14 : 0) + (x * side > 0 ? 0.065 : 0);
    const fold = smooth(delay, 0.37 + delay, t);
    const release = smooth(0.51 + delay, 0.96, t);
    const tuck = fold * (1 - 0.68 * release);
    const foot = v(x, toe.y + 0.74 * tuck, toe.z - sign * 0.43 * tuck +
      (x * side > 0 ? 0.28 : -0.13) * release + slide * (1 - fold));
    const height = foot.clone().applyMatrix4(root).y;
    if (height < toe.y && root.elements[5] > 0.05)
      foot.y += (toe.y - height) / root.elements[5];
    plant(m, k, hip, foot);
    m[Joint.NearFore + k].premultiply(root);
    m[Joint.NearForeShin + k].premultiply(root);
  }
  const poll = v(0, 1.414, -0.469), dock = v(0, 1.492, 0.729);
  m[Joint.Neck] = pivot(poll, poll, -0.54 * buckle + 0.25 * smooth(0.51, 1, t),
    side * 0.19 * smooth(0.59, 0.98, t)).premultiply(root);
  m[Joint.Tail] = pivot(dock, dock, -0.82 * buckle + 0.4 * smooth(0.55, 1, t)).premultiply(root);
}
