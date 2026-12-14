import { Matrix4, Vector3 } from 'three';
import {
  Joint,
  infantryman,
  risen,
  mounted,
  gun,
  attendant,
  staff,
  flag as hasColour,
  type Figure,
} from './figures';
import { sides, type V } from './carve';
import { v, pivot, smooth, at, bend, link } from './bones';
import { collapse } from './collapse';
import { fallCount, fallFrames } from '../falls';

export const poses = ['Ready', 'Aim', 'Load', 'Ram'] as const;
export const frames = [0, 14, 32, 40];
export const period = 64;
export const footfall = 24;
export const flash = 17;
const pi = Math.PI;
export const clash = period + footfall;
export const hitStart = clash + footfall;
export const fallStart = hitStart + 12;
export const wheelStart = period;
export const lateStart = fallStart + fallFrames * fallCount;
// The additional pose strip is only baked for foot soldiers. Gear is an
// instance attribute, so one draw can mix early and late uniforms and actions.
export const animationLength = (f: Figure) =>
  f === 'old' ? 1 : gun(f) ? period + footfall : lateStart + (infantryman(f) ? period : 0);
export const forKit = (frame: number, grade: number) =>
  grade >= 4 && frame >= 0 && frame < period ? frame + lateStart : frame;

export function joints(f: Figure, i: number, march = false, blow = 0, flinch = 0, late = false) {
  const m = Array.from({ length: Joint.Count }, () => new Matrix4());
  if (f === 'old') return m;
  if (gun(f)) {
    const back = march ? 0 : smooth(0, 4, i) * (1 - smooth(7, 31, i)) * (f === 'rotary' ? 0.083 : 0.381);
    m[Joint.Root] = pivot(v(), v(0, 0, back));
    for (let k = 0; k < 2; k++)
      m[Joint.NearWheel + k] = pivot(
        v(0, 0.679, 0),
        v(0, 0.679, back),
        march ? (-i * pi * 2) / footfall : back / 0.679,
      );
    m[Joint.Barrel] = pivot(
      v(0, 1.094, 0),
      v(0, 1.094, back),
      0.125 * back,
      0,
      f === 'rotary' ? (i * pi) / 13 : 0,
    );
    return m;
  }
  const dead = risen(f),
    horse = mounted(f),
    officer = staff(f),
    music = f === 'drum',
    kettle = f === 'kettledrum',
    flag = hasColour(f),
    crew = attendant(f),
    working = !march && (f === 'crew' || f === 'porter') ? smooth(5, 18, i) * (1 - smooth(43, 59, i)) : 0,
    lean = working * (0.72 + 0.28 * Math.cos((i - 21) * 0.35)),
    service = f === 'crew' || f === 'porter',
    flinchCrew = service && !march ? smooth(0, 3, i) - smooth(3, 9, i) : 0,
    forward = service && !march ? smooth(15, 25, i) - smooth(32, 41, i) : 0,
    player = (f === 'fifer' || f === 'mountedFifer') && !march;

  const armed = !(horse || officer || dead || music || flag || crew);
  const gait = dead || march ? (i * Math.PI * 2) / footfall : 0;
  const cycle = (i * Math.PI * 2) / period;
  const step = Math.sin(gait);
  const sway = Math.sin(march || dead ? gait : cycle);
  const aim = armed && !march ? (blow ? 0.73 : smooth(3, 12, i) * (1 - smooth(19, 29, i))) : 0;
  const kick = armed && !march ? smooth(17, 19, i) * (1 - smooth(19, 23, i)) : 0;
  const work = armed && !march ? smooth(22, 29, i) * (1 - smooth(51, 61, i)) : 0;
  const heave =
    work * (smooth(34, 40, i) - smooth(41, 45, i) + 0.77 * (smooth(45, 48, i) - smooth(48, 52, i)));
  const gather = work * (smooth(22, 26, i) - smooth(28, 32, i));
  const settle = work * (smooth(29, 33, i) - smooth(34, 39, i));
  const brace = armed && !march ? (blow ? 1 : smooth(1, 9, i) * (1 - smooth(53, 62, i))) : 0;
  const present = armed && !march ? (blow ? 1 : smooth(0, 6, i) * (1 - smooth(56, 63, i))) : 0;
  const rock = horse
    ? 0.019 * Math.sin(2 * cycle)
    : dead
      ? 0.019 * Math.cos(gait * 2)
      : march
        ? 0.026 * Math.cos(gait * 2)
        : 0.004 * sway;
  const rise = horse ? 0.717 : dead ? -0.083 : march ? -0.023 : -0.009;
  const up =
    rise +
    rock -
    (service ? 0.128 * lean + 0.061 * flinchCrew : 0) -
    0.079 * blow -
    0.04 * flinch -
    0.045 * brace +
    0.013 * heave;
  const yaw =
    0.28 * flinch +
    0.195 * flinchCrew -
    0.15 * forward -
    0.292 * blow +
    (dead
      ? 0.171 * step
      : horse
        ? -0.167
        : 0.055 + 0.457 * aim - 0.187 * work - 0.319 * gather + 0.028 * sway);
  const tilt =
    flinch * 0.245 -
    blow * 0.257 -
    (service ? 0.518 * lean - 0.296 * flinchCrew : 0) +
    (dead
      ? (f === 'runner' ? -0.57 : horse ? -0.234 : -0.35) + 0.081 * Math.cos(gait)
      : horse
        ? 0.051
        : -0.156 * aim - 0.121 * work + 0.163 * kick - 0.071 * settle - (march ? 0.08 : 0));
  m[Joint.Coat] = pivot(
    v(0, 0.938, 0),
    v(dead ? 0.056 * step : 0, 0.938 + up, horse ? 0.03 : kick * 0.039),
    tilt,
    yaw,
    dead ? 0.098 * step : 0.014 * sway,
  );
  const body = m[Joint.Coat];
  const neck = at(body, 0, 1.481, -0.013);
  neck.x -= 0.046 * aim;
  m[Joint.Head] = pivot(
    v(),
    neck,
    dead
      ? -0.174 + 0.149 * sway
      : -0.093 * aim -
          0.181 * work -
          0.163 * gather +
          0.228 * heave +
          0.137 * kick +
          0.21 * flinch -
          0.38 * lean,
    horse ? -0.471 + 0.09 * sway : dead ? 0.287 * sway : 0.068 * sway - 0.15 * work + 0.297 * gather,
    dead ? 0.149 : 0.14 * aim,
  );
  m[Joint.Neck] = pivot(v(0, 1.414, -0.469), v(0, 1.414, -0.469), 0.043 * Math.sin(cycle * 2), 0.053 * sway);
  m[Joint.Tail] = pivot(v(0, 1.492, 0.729), v(0, 1.492, 0.729), 0.08 * sway, 0, 0.204 * sway);
  if (horse)
    for (let k = 0; k < 4; k++) {
      const a = gait + (k === 0 || k === 3 ? 0 : pi);
      const side = k % 2 === 0 ? -1 : 1;
      const anchor = v(0, 1.212, side * 0.537);
      const swing = march ? -0.46 * Math.cos(a) : 0.025 * sway * side;
      const lift = march ? Math.max(0, Math.sin(a)) : 0;
      const thigh = (m[Joint.NearFore + k] = pivot(anchor, anchor, swing + 0.194 * lift * side));
      const knee = v(0, 0.638, side * 0.676);
      const ankle = at(thigh, knee.x, knee.y, knee.z);
      const shin = swing + 0.711 * lift;
      const toe = at(pivot(knee, ankle, shin), 0, 0.013, side * 0.594 - 0.056);
      const liftY = 0.013 + 0.253 * lift - toe.y;
      thigh.elements[13] += liftY * 0.51;
      ankle.y += liftY * 0.51;
      m[Joint.NearForeShin + k] = pivot(knee, ankle, shin);
      m[Joint.NearForeShin + k].elements[13] += liftY * 0.49;
    }
  let prop: Matrix4;
  if (flag) {
    prop = pivot(v(), v(-0.253, 1.003 + up, -0.255), -0.044 + 0.024 * sway, 0.21, 0.034);
    m[Joint.Cloth] = prop;
  } else if (f === 'crew')
    prop = pivot(
      v(),
      v(
        -0.127,
        1.105 + up + 0.051 * lean + 0.055 * flinchCrew,
        -0.276 - 0.17 * working - 0.182 * forward - 0.087 * lean,
      ),
      -0.185 - 1.348 * working + 0.218 * flinchCrew + 0.038 * sway,
      0,
      0.072,
    );
  else if (f === 'porter')
    prop = pivot(
      v(),
      v(0, 1.091 + up - 0.092 * lean, -0.301 - 0.183 * working - 0.132 * forward),
      -0.21 * lean,
      0.062 * sway,
      0,
    );
  else if (f === 'fifer' || f === 'mountedFifer')
    prop = pivot(
      v(),
      player ? at(body, 0.011, 1.546, -0.171) : at(body, -0.267, 1.07, -0.189),
      0,
      player ? -0.59 : 0.25,
      player ? 0.074 * sway : 1.44,
    );
  else if (music) prop = pivot(v(), v(0.053, 0.952 + up, -0.342), 0.129, 0, -0.097);
  else {
    const incline = late ? -0.951 : -0.053;
    const pitch =
      -0.139 -
      (pi * 0.5 - 0.139) * aim +
      (incline + 0.139) * work -
      0.109 * kick +
      0.041 * step -
      0.356 * blow;
    const dip = 0.05 * present * (1 - aim - work);
    prop = pivot(
      v(),
      v(
        -0.255 + 0.108 * aim + (late ? 0.182 : 0.234) * work - 0.061 * gather,
        1.027 + up + 0.488 * aim - (late ? 0.046 : 0.488) * work + 0.054 * kick - dip + 0.029 * heave,
        -0.198 - 0.139 * aim - 0.152 * work + 0.093 * kick + 0.076 * step - 0.279 * blow - dip,
      ),
      pitch,
      late ? -0.698 * work : 0,
      0.033 * (1 - aim - work) + (late ? 0 : 0.057) * work,
    );
  }
  if (armed) prop.multiply(new Matrix4().makeRotationY(pi));
  m[Joint.Accessory].makeScale(0, 0, 0);
  m[Joint.Prop] = prop;

  for (let j = 0; j < 2; j++) {
    const side = sides[j],
      right = side === -1;
    const stride = step * side;
    const lift =
      march || dead
        ? Math.max(0, Math.cos(gait) * side)
        : service
          ? (smooth(5 + j * 5, 10 + j * 5, i) -
              smooth(10 + j * 5, 15 + j * 5, i) +
              smooth(43 + j * 5, 48 + j * 5, i) -
              smooth(48 + j * 5, 53 + j * 5, i)) *
            0.611
          : 0;
    const hip = at(body, side * 0.091, 0.935, 0);
    let foot: Vector3, knee: Vector3;
    if (horse) {
      foot = v(0.457 * side, 0.902, -0.112);
      knee = v(0.434 * side, 1.264 + rock, -0.254);
    } else {
      foot = v(
        side * (0.142 + 0.057 * brace + 0.075 * working),
        0.096 + (dead ? 0.119 : 0.162) * lift + (right ? 0 : 0.056 * Math.sin(pi * brace)),
        side *
          (-0.016 - brace * 0.31 - 0.181 * working - blow * 0.111 - (march ? 0.3 : dead ? 0.232 : 0) * step),
      );
      knee = bend(hip, foot, v(0.091 * side, 0, -1), 0.428, 0.41);
    }
    m[Joint.LeftThigh + j] = link(knee, hip);
    m[Joint.LeftShin + j] = link(foot, knee);
    m[Joint.LeftFoot + j] = pivot(v(), foot, -lift * 0.24, -side * 0.141);
    const shoulder = at(body, 0.213 * side, 1.364, 0);
    let hand: Vector3;
    const beat = Math.sin(march ? gait * 2 : cycle * 5) * side;
    if (kettle) hand = v(side * 0.466, 1.91 + 0.096 * beat, -0.308);
    else if (f === 'mountedFifer')
      hand = player
        ? at(prop, right ? -0.234 : -0.051, 0, 0)
        : right
          ? at(prop, 0, 0, 0)
          : at(body, 0.151, 1.25, -0.399);
    else if (horse && flag) hand = at(prop, 0, right ? 0.362 : 0.107, 0);
    else if (horse)
      hand = right
        ? officer || dead || f === 'mountedMedic' || f === 'mountedSapper'
          ? at(body, -0.103, 1.222, -0.343)
          : at(body, -0.385 - 0.124 * blow, 1.557 + 0.19 * sway - 0.196 * blow, -0.4 - 0.222 * blow)
        : at(body, 0.147, 1.303, -0.491);
    else if (officer)
      hand = right ? at(body, -0.392, 1.431 + 0.081 * sway, -0.471) : at(body, 0.233, 0.949, 0.051);
    else if (f === 'crew') hand = at(prop, 0, right ? -0.041 : 0.279, 0.019);
    else if (f === 'porter') hand = at(prop, side * 0.176, -0.077, 0);
    else if (f === 'fifer')
      hand = player
        ? at(prop, right ? -0.234 : -0.051, 0, 0)
        : right
          ? at(prop, 0, 0, 0)
          : at(body, 0.241, 0.811, -0.064);
    else if (dead)
      hand = at(
        body,
        side * (0.233 + 0.045 * Math.cos(gait)),
        1.191 + 0.143 * stride + 0.058 * side,
        -0.512 + (f === 'runner' ? 0.355 : 0.084) * stride - 0.161 * blow,
      );
    else if (music) hand = at(body, side * 0.183, 1.285 + 0.089 * beat, -0.236);
    else if (flag) hand = at(prop, 0, right ? 0.443 : 0.116, 0);
    else {
      // Pick up the weight with the second hand before the shoulders turn.
      // Keep the two grips planted through the flash, then separate them.
      const carrying = at(prop, 0.012, 0.006, -0.027);
      hand = right ? carrying : at(body, 0.25, 0.759, -0.071 + step * 0.264);
      if (present > 0) {
        const grip = at(prop, right ? 0.031 : -0.033, right ? 0.005 : 0.303, 0.072);
        hand.lerp(grip, right ? aim : present);
      }
      if (work > 0) {
        if (right) {
          const rest = late ? at(prop, 0.076, 0.066, 0.04) : at(prop, 0.032, 0.937, 0.046);
          const pocket = at(body, -0.275, 1.019, 0.143);
          const high = late ? at(body, -0.147, 1.213, -0.33) : at(prop, 0.032, 1.337, 0.049);
          // Baked reaches, wrist turns and accents, kept independent of
          // combat timing. No detached animated sub-mesh per soldier.
          if (late) rest.z += 0.14 * (smooth(34, 42, i) - smooth(42, 49, i));
          rest.lerp(high, heave);
          rest.lerp(at(body, -0.114, 1.453, -0.18), settle);
          rest.lerp(pocket, gather);
          hand.lerp(rest, work);
          if (!late && i >= 35 && i < 54) {
            const length = smooth(34, 39, i) * (1 - smooth(49, 54, i));
            m[Joint.Accessory] = pivot(v(), hand, -0.065, 0, 0.056).scale(v(length, length, length));
          }
        } else hand.lerp(at(prop, -0.031, late ? 0.326 : 0.482, 0.055), work);
      }
    }
    const pole = dead
      ? v(0.23 * side, -1, 0.058)
      : v((0.46 + (right ? 0.73 * aim : 0)) * side, -1, 0.847 - 0.986 * aim + 0.6 * work);
    const elbow = bend(shoulder, hand, pole, 0.323, 0.327);
    m[Joint.LeftSleeve + j] = link(shoulder, elbow);
    m[Joint.LeftCuff + j] = link(elbow, hand);
    m[Joint.LeftHand + j] = pivot(
      v(),
      hand,
      kettle
        ? 0.22 * (1 + beat)
        : music
          ? 0.26 * beat + 0.09
          : (officer || horse) && right
            ? -blow * 1.381
            : 0,
      0,
      blow * 0.147 * side,
    );
  }
  return m;
}

export function fallFrame(style: number, t: number) {
  return fallStart + style * fallFrames + Math.round(Math.max(0, Math.min(1, t)) * (fallFrames - 1));
}
// A visit to the camp uses another renderer scene. Reuse the immutable pose
// data, while letting each scene release its own Three textures on teardown.
const tables = new Map<Figure, { data: Float32Array; count: number }>();
export function poseTable(f: Figure) {
  const cached = tables.get(f);
  if (cached) return cached;
  const count = animationLength(f);
  const data = new Float32Array(count * Joint.Count * 16);
  const ready = joints(f, 0);
  for (let i = 0; i < count; i++) {
    let frame;
    if (i < period) frame = joints(f, i);
    else if (i < clash) frame = joints(f, i - period, true);
    else if (i < hitStart) {
      const t = (i - clash) / (footfall - 1);
      frame = joints(f, 0, false, Math.sin(t * pi) ** 2);
    } else if (i < fallStart) {
      const t = (i - hitStart) / (fallStart - hitStart - 1);
      frame = joints(f, 0, false, 0, Math.sin(t * pi));
    } else if (i >= lateStart) frame = joints(f, i - lateStart, false, 0, 0, true);
    else {
      const k = i - fallStart;
      frame = collapse(f, ready, Math.floor(k / fallFrames), (k % fallFrames) / (fallFrames - 1));
    }
    frame.forEach((mat, j) => mat.toArray(data, (i * Joint.Count + j) * 16));
  }
  const result = { data, count };
  tables.set(f, result);
  return result;
}
export function pointOnBone(m: Matrix4, p: V) {
  return at(m, ...p).toArray();
}
