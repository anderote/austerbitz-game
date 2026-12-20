import { horseFall } from './stride';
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
  if (mounted(f) && style >= 7) style = 0;
  const single = style === 13, backward = style === 14, tumble = style === 15;
  const variant = single ? 2 : backward ? 4 : tumble ? 0 : style - 7;
  const kneeling = single ? step(.04,.30,t) * (1-step(.49,.76,t)) : 0;
  const brace = style === 8,
    slump = style === 9,
    skid = style === 11;
  const horse = mounted(f),
    undead = risen(f),
    kneel = style === 1 || slump,
    side = style === 2 || style === 7,
    back = backward || style === 3 || style === 10 || skid,
    trip = style === 4,
    thrown = style === 5 || style === 6;
  const m = base.map((a) => a.clone());
  if (!t) return m;
  const left = style % 2 === 0 ? -1 : 1;
  const bendTime = step(0.045, kneel ? 0.562 : 0.37, t),
    settle = single ? .54*step(.04,.30,t) + .46*step(.51,.81,t) : backward ? step(.18,.72,t) : brace
      ? 0.64 * step(0.05, 0.45, t) + 0.36 * step(0.57, 0.88, t)
      : slump
        ? 0.49 * step(0.05, 0.31, t) + 0.51 * step(0.54, 0.89, t)
        : step(kneel ? 0.371 : 0.081, 0.825, t);
  const travel = single ? .35*step(.04,.3,t)+.65*step(.5,.8,t) : backward ? step(.12,.75,t) : skid ? step(0.02, 0.99, t) : step(0.065, trip ? 0.92 : 0.81, t);
  const tuck = step(0.08, 0.38, t) * (1 - step(0.435, 0.78, t));
  const flight = arc(Math.min(1, t / 0.794));
  const sink = step(0.72, 0.823, t) * (1 - step(0.825, 0.948, t));
  const twist =
    variant >= 0
      ? [-1.36, 0.36, -0.84, -3.16, 2.81, 0.04][variant]
      : side
        ? 1.275
        : back
          ? 2.99
          : trip
            ? -0.33
            : kneel
              ? 0.657
              : thrown
                ? -2.78
                : -0.12;
  const spin = single ? .47 * step(.55,.8,t) : backward ? -.16*settle : tumble ? 1.74*step(.18,.81,t) : twist * step(slump ? 0.52 : 0.08, side ? 0.727 : 0.837, t);
  const z =
    (backward ? 1 : -1)*(horse && (trip || thrown) ? 1.72 : 0.834) * travel - (trip ? 0.312 : thrown ? 0.387 : 0) * flight;
  const x =
    (tumble ? -.43*flight : 0) + (horse ? 1.22 * step(0.14, 0.81, t) * left : 0) + (side ? 0.29 * left : trip ? -0.15 : 0.089) * flight;
  const endY = back || thrown ? 0.324 : side ? 0.237 : 0.194;
  const startY = at(base[Joint.Coat], 0, 0.938, 0).y;
  const y =
    lerp(startY, endY, settle) -
    (single ? .015 : slump ? 0.045 : kneel ? 0.371 : 0.121) * tuck +
    (thrown ? 0.594 : horse ? 0.155 : 0) * flight -
    0.051 * sink;
  const drop = single ? .17*step(.06,.31,t)+.83*step(.53,.81,t) : backward ? step(.08,.7,t) : brace || slump ? settle : step(kneel ? 0.361 : 0.052, 0.788, t);
  const bendForward =
    half * drop + (single || backward ? 0 : kneel ? 0.487 : trip ? 0.288 : back ? -0.336 : 0.09) * tuck + 0.138 * sink;
  const root = pivot(
    v(0, 0.938, 0),
    v(x, y, z),
    backward ? bendForward : -bendForward,
    (style === 7 ? -0.73 : style === 10 ? 0.91 : side ? 0.64 : trip ? -0.24 : 0.127) * flight,
    0,
  );
  // Roll around the local spine after pitching. A Z rotation instead
  // swings the neck back through the legs as the figure goes supine.
  root.multiply(new Matrix4().makeRotationY(spin));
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
      spread =
        variant >= 0
          ? (i ? [0.41, 0.28, 0.18, 0.16, 0.33, 0.37] : [0.12, 0.14, 0.38, 0.42, 0.09, 0.39])[variant]
          : i === 0
            ? 0.29
            : 0.164,
      reach =
        variant >= 0
          ? (i ? [0.18, 0.56, 0.21, 0.59, 0.26, 0.76] : [0.46, 0.28, 0.38, 0.29, 0.57, 0.76])[variant]
          : i === 0
            ? 0.573
            : 0.341;
    const hip = at(torso, sign * 0.092, 0.938, 0);
    const start = at(base[Joint.LeftFoot + i], 0, 0, 0);
    const stride = step(i * 0.041, 0.892, t);
    const foot = blend(
      start,
      v(x + sign * spread * (back ? -1 : 1), 0.087, z + (slump && i ? 0.39 : 0.696) + sign * 0.073),
      stride,
    );
    if (backward) {
      foot.z = lerp(start.z, z - .72 + sign*.07, stride);
      foot.x = lerp(start.x, x + sign*spread, stride);
      foot.y += (i ? .23 : .08)*arc(step(.3,.84,t));
    }
    if (single) foot.lerp(v(sign*.17,.09,i ? -.61 : .16),kneeling);
    if (trip || thrown || horse) foot.y += flight * (trip ? (i ? 0.496 : 0.193) : 0.368);
    if (skid) foot.z += 0.29 * flight;
    if (!backward && !single) foot.z += tuck * (kneel ? 0.021 : 0.187);
    const knee = bend(
      hip,
      foot,
      v(sign * (0.19 + 1.05 * settle), 0.071 + (back ? 0.84 : 0.24) * settle, -1 + settle),
      0.428,
      0.41,
    );
    knee.y = Math.max(0.071, knee.y);
    if (single) knee.lerp(v(sign*.17, i ? .49 : .079, i ? -.68 : -.24),kneeling);
    if (kneel) {
      knee.z = lerp(knee.z, -0.32, tuck);
      knee.y = lerp(knee.y, 0.12, tuck);
    }
    m[Joint.LeftThigh + i] = link(knee, hip);
    m[Joint.LeftShin + i] = link(foot, knee);
    m[Joint.LeftFoot + i] = pivot(origin, foot, -settle * (back ? -1.1 : 1.17), sign * settle * 0.432);
    const shoulder = at(torso, sign * 0.212, 1.364, 0);
    const open = brace && i ? step(0, 0.43, t) : step(i * 0.06, 0.7 + i * 0.13, t);
    const startHand = at(base[Joint.LeftHand + i], 0, 0, 0);
    const hand = blend(
      startHand,
      v(
        x + sign * reach * (back || thrown ? -1 : 1),
        0.076,
        z -
          (variant >= 0
            ? (i ? [0.87, 0.81, 0.22, 0.56, 0.09, 0.47] : [0.42, 0.31, 0.73, 0.12, 0.32, 0.47])[variant]
            : trip
              ? 0.963
              : side
                ? 0.682
                : i
                  ? 0.312
                  : back
                    ? 0.045
                    : 0.767),
      ),
      open,
    );
    if (single) hand.lerp(v(sign*.21, i ? .57 : .86, i ? -.69 : -.43),kneeling);
    if (backward) {
      hand.z = lerp(startHand.z, z + (i ? .34 : .68),open);
      hand.x = lerp(startHand.x, x + sign * .54,open);
    }
    hand.y += flight * (thrown ? 0.605 : back ? 0.425 : undead ? 0.122 : 0.152);
    if (brace && i) hand.y = lerp(hand.y, 0.075, open);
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
  const propDrop = step(single ? .4 : slump ? 0.29 : 0.051, brace ? 0.49 : 0.806, t);
  const prop = blend(start, v(x - 0.52, 0.072, z + 0.192), propDrop);
  prop.y += (thrown ? 0.332 : 0.067) * flight;
  m[Joint.Prop] = pivot(
    origin,
    prop,
    (backward ? half : -half) * propDrop,
    (flag(f) ? 1.31 : 0.416) * (1 - propDrop) +
      (variant >= 0 ? [0.65, -0.16, 0.36, 1.17, 0.75, -0.38][variant] : 0.284) * propDrop,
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
  if (horse) horseFall(m, t, left, style);
  // Ease from the exact start pose, especially the raised arms of a runner.
  if (bendTime < 1) {
    const weight = step(0, 0.202, t);
    for (let j = 0; j < m.length; j++)
      for (let k = 0; k < 16; k++) m[j].elements[k] = lerp(base[j].elements[k], m[j].elements[k], weight);
  }
  m[Joint.Hat].copy(m[Joint.Head]);
  if (single || backward || tumble) {
    // Sample the release pose once in model space. The hat follows its
    // own arc from then on, including when scrubbing or reversing a fall.
    const release = single ? .49 : backward ? .17 : .26;
    if (t > release) {
      const head = collapse(f,base,style,release)[Joint.Head];
      const centre = v(0, f === 'guard' ? .36 : .28, 0);
      const initial = centre.clone().applyMatrix4(head);
      const u = Math.min(1, (t-release)/(single ? .32 : backward ? .52 : .49));
      const bounce = step(single ? .81 : backward ? .69 : .75, .94, t);
      const rest = v(single ? .72 : backward ? -.85 : .91, .178, backward ? 1.67 : single ? -1.58 : -.74);
      const pos = initial.clone().lerp(rest,u);
      pos.y += (.38 + initial.y*.25)*arc(u) + .14*arc(bounce);
      pos.x += (backward ? -.16 : .14)*bounce;
      const rim = pivot(centre,pos,(backward ? 1 : -1)*(half+Math.PI*2)*u, .68*u, .28*arc(bounce));
      const releasePose = head.clone().setPosition(origin);
      const rot = new Matrix4().makeTranslation(-centre.x,-centre.y,-centre.z);
      const lift = new Matrix4().makeTranslation(centre.x,centre.y,centre.z);
      const w = 1-step(0,.36,u);
      for (let j=0;j<16;j++) releasePose.elements[j]=lerp(j%5===0?1:0,releasePose.elements[j],w);
      m[Joint.Hat] = rim.multiply(lift).multiply(releasePose).multiply(rot);
    }
  }
  return m;
}
