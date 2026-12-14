import { Matrix4, Vector3 } from 'three';
import { Joint, mounted, risen, flag, type Figure } from './figures';
import { v, at, pivot, smooth, link, bend } from './bones';

const half = Math.PI / 2;
const origin = v();
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const step = (a: number, b: number, t: number) => smooth(a, b, t);
const arc = (t: number) => 4 * t * (1 - t);
const blend = (a: Vector3, b: Vector3, f: number) => a.clone().lerp(b, f);
export function collapse(f: Figure, base: Matrix4[], style: number, t: number) {
  const horse = mounted(f),
    undead = risen(f),
    kneel = style === 1,
    side = style === 2,
    back = style === 3,
    trip = style === 4,
    thrown = style >= 5;
  const m = base.map((a) => a.clone());
  if (!t) return m;
  const left = style % 2 === 0 ? -1 : 1;
  const bendTime = step(0.045, kneel ? 0.562 : 0.37, t),
    settle = step(kneel ? 0.371 : 0.081, 0.825, t);
  const travel = step(0.065, trip ? 0.92 : 0.81, t);
  const tuck = step(0.08, 0.38, t) * (1 - step(0.435, 0.78, t));
  const flight = arc(Math.min(1, t / 0.794));
  const sink = step(0.72, 0.823, t) * (1 - step(0.825, 0.948, t));
  const twist = side ? 1.275 : back ? 2.99 : trip ? -0.33 : kneel ? 0.657 : thrown ? -2.78 : -0.12;
  const spin = twist * step(0.08, side ? 0.727 : 0.837, t);
  const z = -0.834 * travel - (trip ? 0.312 : thrown ? 0.387 : 0) * flight;
  const x = (horse ? 1.12 * travel * left : 0) + (side ? 0.29 * left : trip ? -0.15 : 0.089) * flight;
  const endY = back || thrown ? 0.324 : side ? 0.237 : 0.194;
  const startY = at(base[Joint.Coat], 0, 0.938, 0).y;
  const y =
    lerp(startY, endY, settle) -
    (kneel ? 0.371 : 0.121) * tuck +
    (thrown ? 0.594 : horse ? 0.243 : 0) * flight -
    0.051 * sink;
  const drop = step(kneel ? 0.361 : 0.052, 0.788, t);
  const bendForward =
    half * drop + (kneel ? 0.487 : trip ? 0.288 : back ? -0.336 : 0.09) * tuck + 0.138 * sink;
  const root = pivot(
    v(0, 0.938, 0),
    v(x, y, z),
    -bendForward,
    (side ? 0.64 : trip ? -0.24 : 0.127) * flight,
    spin,
  );
  const torso = (m[Joint.Coat] = root);
  // Spin about the long axis only after the feet have begun to give way.
  const neck = at(torso, 0, 1.483, -0.013);
  neck.y = Math.max(0.124, neck.y);
  m[Joint.Head] = torso
    .clone()
    .setPosition(neck)
    .multiply(new Matrix4().makeRotationY(left * (0.55 * settle + 0.26 * tuck)))
    .multiply(new Matrix4().makeRotationX(-0.32 * tuck + 0.117 * settle));
  for (let i = 0; i < 2; i++) {
    const sign = i ? 1 : -1,
      spread = i === 0 ? 0.29 : 0.164,
      reach = i === 0 ? 0.573 : 0.341;
    const hip = at(torso, sign * 0.092, 0.938, 0);
    const start = at(base[Joint.LeftFoot + i], 0, 0, 0);
    const stride = step(i * 0.041, 0.892, t);
    const foot = blend(
      start,
      v(x + sign * spread * (back ? -1 : 1), 0.087, z + 0.696 + sign * 0.073),
      stride,
    );
    if (trip || thrown || horse) foot.y += flight * (trip ? (i ? 0.496 : 0.193) : 0.368);
    foot.z += tuck * (kneel ? 0.021 : 0.187);
    const knee = bend(
      hip,
      foot,
      v(sign * (0.19 + 1.05 * settle), 0.071 + (back ? 0.84 : 0.24) * settle, -1 + settle),
      0.428,
      0.41,
    );
    knee.y = Math.max(0.071, knee.y);
    if (kneel) {
      knee.z = lerp(knee.z, -0.32, tuck);
      knee.y = lerp(knee.y, 0.12, tuck);
    }
    m[Joint.LeftThigh + i] = link(knee, hip);
    m[Joint.LeftShin + i] = link(foot, knee);
    m[Joint.LeftFoot + i] = pivot(origin, foot, -settle * (back ? -1.1 : 1.17), sign * settle * 0.432);
    const shoulder = at(torso, sign * 0.212, 1.364, 0);
    const open = step(i * 0.06, 0.7 + i * 0.13, t);
    const startHand = at(base[Joint.LeftHand + i], 0, 0, 0);
    const hand = blend(
      startHand,
      v(
        x + sign * reach * (back || thrown ? -1 : 1),
        0.076,
        z - (trip ? 0.963 : side ? 0.682 : i ? 0.312 : back ? 0.045 : 0.767),
      ),
      open,
    );
    hand.y += flight * (thrown ? 0.605 : back ? 0.425 : undead ? 0.122 : 0.152);
    hand.x += left * 0.144 * flight;
    // Stop an outstretched hand from pulling the elbow away from the shoulder.
    if (hand.distanceTo(shoulder) > 0.681) hand.sub(shoulder).setLength(0.681).add(shoulder);
    const elbow = bend(shoulder, hand, v(sign * 0.718, -0.47, 0.376), 0.324, 0.323);
    elbow.y = Math.max(0.078, elbow.y);
    m[Joint.LeftSleeve + i] = link(shoulder, elbow);
    m[Joint.LeftCuff + i] = link(elbow, hand);
    m[Joint.LeftHand + i] = pivot(origin, hand, -half * open, 0.632 * open * sign);
    if (style === 6 && i === 0) {
      const tear = step(0.135, 0.911, t),
        loft = arc(tear);
      const loose = pivot(
        elbow,
        elbow.clone().add(v(-tear * 1.027, 1.262 * loft, -tear * 1.105)),
        tear * 6.283,
        tear * 1.7,
      );
      for (const j of [Joint.LeftSleeve, Joint.LeftCuff, Joint.LeftHand]) m[j].premultiply(loose);
    }
  }
  const start = at(base[Joint.Prop], 0, 0, 0);
  const propDrop = step(0.051, 0.806, t);
  const prop = blend(start, v(x - 0.52, 0.072, z + 0.192), propDrop);
  prop.y += (thrown ? 0.332 : 0.067) * flight;
  m[Joint.Prop] = pivot(
    origin,
    prop,
    -half * propDrop,
    (flag(f) ? 1.31 : 0.416) * (1 - propDrop) + 0.284 * propDrop,
    0,
  );
  m[Joint.Cloth] = m[Joint.Prop].clone();
  if (f === 'drum')
    m[Joint.Prop] = pivot(
      origin,
      blend(start, v(x - 0.576, 0.239, z), propDrop),
      0.726 * propDrop,
      0,
      half * propDrop,
    );
  if (horse) {
    const flop = step(0.12, 0.816, t);
    const roll = pivot(
      v(0, 1.18, 0),
      v(-left * 0.172 * flop, 1.18 - 0.805 * flop, -0.426 * travel),
      -0.33 * flight,
      0,
      -left * flop * half,
    );
    for (let i = 0; i < 4; i++) {
      const joint = Joint.NearFore + i;
      const kick = pivot(
        v(0, 1.18, i % 2 ? 0.537 : -0.537),
        v(0, 1.18, i % 2 ? 0.537 : -0.537),
        (i % 2 ? 1 : -1) * (0.359 * flop + 0.334 * tuck),
      );
      for (const j of [joint, Joint.NearForeShin + i]) m[j].premultiply(kick).premultiply(roll);
    }
    for (const j of [Joint.Root, Joint.Tail, Joint.Neck]) m[j].premultiply(roll);
  }
  // Ease from the exact start pose, especially the raised arms of a runner.
  if (bendTime < 1) {
    const weight = step(0, 0.202, t);
    for (let j = 0; j < m.length; j++)
      for (let k = 0; k < 16; k++) m[j].elements[k] = lerp(base[j].elements[k], m[j].elements[k], weight);
  }
  return m;
}
