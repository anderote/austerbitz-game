import { boot } from './crew-motion';
import { grip, drop, carryBob } from '../litter';
import { horseStride } from './stride';
import { Matrix4, Vector3 } from 'three';
import {
  Joint,
  infantryman,
  risen,
  mounted,
  gun,
  attendant,
  civilian,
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
// Each figure only allocates the extra strips it can actually play.
export const gallopStart = lateStart;
export const carryStart = lateStart;
export const liftStart = carryStart + footfall;
export const alternateStart = (f: Figure) =>
  lateStart + (infantryman(f) ? period : mounted(f) ? footfall : f === 'medic' ? 2 * footfall : 0);
export const animationLength = (f: Figure) =>
  f === 'old' ? 1 : gun(f) ? period + footfall : alternateStart(f) + footfall;
export const forKit = (frame: number, grade: number) =>
  grade >= 4 && frame >= 0 && frame < period ? frame + lateStart : frame;

export function joints(
  f: Figure,
  i: number,
  march = false,
  blow = 0,
  flinch = 0,
  late = false,
  { fast = false, attack = 0, alternate = false, carry = -1, steel = false } = {},
) {
  const m = Array.from({ length: Joint.Count }, () => new Matrix4());
  if (f === 'old') return m;
  if (gun(f)) {
    const back = march ? 0 : f === 'rotary'
      ? .024 * Math.sin(Math.PI * (i % 9) / 9) ** 2
      : smooth(0, 3, i) * (.48 - .068 * smooth(3, 6, i)) * (1 - smooth(8, 22, i));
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
      f === 'rotary' || march ? .125 * back : back * (.076 + .22 * Math.cos((i - 2) * 1.18) * Math.exp(-i * .21)),
      0,
      f === 'rotary' && !march ? i * 2 * pi / (period - 1) : 0,
    );
    return m;
  }
  const dead = risen(f) && f !== 'fallenMusket',
    horse = mounted(f),
    officer = staff(f),
    music = f === 'drum' || f === 'fallenDrum',
    kettle = f === 'kettledrum',
    flag = hasColour(f),
    crew = attendant(f),
    service = (f === 'crew' || f === 'porter') && !march,
    working = service ? smooth(10, 22, i) - smooth(40, 53, i) : 0,
    flinchCrew = service ? smooth(0, 3, i) - smooth(3, 9, i) : 0,
    forward = !service
      ? 0
      : f === 'porter'
        ? smooth(16, 26, i) - smooth(30, 41, i)
        : smooth(20, 26, i) - smooth(27, 32, i) + smooth(32, 38, i) - smooth(39, 45, i),
    lean = 0.44 * working + 0.55 * forward,
    player = (f === 'fifer' || f === 'mountedFifer') && !march;

  const carrying = carry >= 0;
  const lower = Math.max(0, carry);
  // Both infantry clips start and end at their own guard. Their first
  // pose also layers over the ordinary walking cycle during a rush.
  const wind = smooth(0, 0.16, attack) * (1 - smooth(0.16, 0.34, attack));
  const sweep = smooth(0.18, 0.48, attack) * (1 - smooth(0.55, 1, attack));
  const sideCut = alternate ? -1 : 1;
  const guard = smooth(0, 0.14, attack) * (1 - smooth(0.66, 1, attack));
  const armed = !(horse || officer || dead || music || flag || crew);
  const gait = dead || march ? (i * Math.PI * 2) / footfall : 0;
  const rotary = f === 'cranker' || f === 'feeder';
  const cycle = (i * Math.PI * 2) / (rotary ? period - 1 : period);
  const limp = f === 'miller' || f === 'brute';
  const step = Math.sin(limp ? gait + 0.34 * Math.sin(gait) : gait);
  const lurch = limp ? 0.078 * Math.sin(gait) : f === 'widow' ? -0.054 * Math.cos(gait) : 0;
  const sway = Math.sin(march || dead ? gait : cycle);
  const aim = armed && !march ? (attack ? 0.84 * guard : smooth(3, 12, i) * (1 - smooth(19, 29, i))) : 0;
  const kick = armed && !march ? smooth(17, 19, i) * (1 - smooth(19, 23, i)) : 0;
  const work = armed && !march ? smooth(22, 29, i) * (1 - smooth(51, 61, i)) : 0;
  const heave =
    work * (smooth(34, 40, i) - smooth(41, 45, i) + 0.77 * (smooth(45, 48, i) - smooth(48, 52, i)));
  const gather = work * (smooth(22, 26, i) - smooth(28, 32, i));
  const settle = work * (smooth(29, 33, i) - smooth(34, 39, i));
  const brace = steel
    ? 1
    : armed && !march
      ? attack
        ? guard
        : smooth(1, 9, i) * (1 - smooth(53, 62, i))
      : 0;
  const present = steel
    ? 1
    : armed && !march
      ? attack
        ? guard
        : smooth(0, 6, i) * (1 - smooth(56, 63, i))
      : 0;
  const sabre = f === 'hussar' || f === 'cuirassier' || f === 'rider';
  const running = fast && sabre;
  const rock = horse
    ? march
      ? horseStride(m, gait, fast)
      : 0.019 * Math.sin(2 * cycle)
    : dead
      ? 0.019 * Math.cos(gait * 2)
      : march
        ? 0.026 * Math.cos(gait * 2)
        : 0.004 * sway;
  const rise = horse ? 0.717 : dead ? -0.083 : march ? -0.023 : -0.009;
  const up =
    rise +
    rock +
    (horse && march ? (fast ? 0.05 : 0.024) * (1 - Math.cos(gait * (fast ? 1 : 2) - 0.64)) : 0) -
    lower * 0.47 -
    (service ? 0.128 * lean + 0.155 * flinchCrew : 0) -
    0.079 * blow -
    0.04 * flinch -
    (steel && alternate ? 0.115 : 0.045) * brace +
    0.013 * heave;
  const yaw =
    0.28 * flinch +
    0.195 * flinchCrew -
    0.15 * forward -
    0.292 * blow +
    (steel ? 0.24 - 0.32 * blow : sideCut * (0.41 * wind - 0.36 * sweep)) +
    (dead
      ? 0.171 * step
      : horse
        ? -0.12 + (sabre ? 0.32 * sweep - 0.19 * wind : 0)
        : 0.055 + 0.457 * aim - 0.187 * work - 0.319 * gather + 0.028 * sway);
  const tilt =
    flinch * 0.245 +
    0.14 * wind -
    0.64 * lower -
    (fast ? 0.34 : steel ? 0.13 : 0) -
    blow * 0.257 -
    (service ? 0.518 * lean - 0.296 * flinchCrew : 0) +
    (dead
      ? (f === 'runner' ? -0.57 : horse ? -0.234 : f === 'brute' ? -0.45 : f === 'armoured' ? -0.17 : -0.35) +
        0.081 * Math.cos(gait)
      : horse
        ? 0.036 + (march ? 0.055 * Math.sin(gait * (fast ? 1 : 2) - 0.52) : 0)
        : -0.156 * aim - 0.121 * work + 0.163 * kick - 0.071 * settle - (march ? 0.08 : 0));
  m[Joint.Coat] = pivot(
    v(0, 0.938, 0),
    v(
      dead ? 0.056 * step : 0,
      0.938 + up,
      horse ? (fast ? -0.055 : 0.03) : kick * 0.039 - 0.18 * blow + 0.09 * wind + 0.13 * lower,
    ),
    tilt,
    yaw,
    dead ? 0.098 * step + lurch : sabre ? 0.014 * sway + 0.19 * sweep : 0.014 * sway,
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
    horse ? -0.12 + 0.09 * sway + (sabre ? 0.32 * guard : 0) : dead ? 0.287 * sway : 0.068 * sway - 0.15 * work + 0.297 * gather,
    dead ? 0.149 : 0.14 * aim,
  );
  if (horse && !march) {
    // Shift weight when a stationary rider reaches out, without moving the hooves.
    m[Joint.Neck] = pivot(
      v(0, 1.414, -0.469),
      v(0, 1.414, -0.469),
      0.043 * Math.sin(cycle * 2) + 0.14 * wind - 0.092 * blow,
      0.053 * sway + 0.1 * sweep,
    );
    m[Joint.Tail] = pivot(v(0, 1.492, 0.729), v(0, 1.492, 0.729), 0.08 * sway, 0, 0.204 * sway);
  }
  let prop: Matrix4;
  if (flag) {
    prop = pivot(v(), v(-0.253, 1.003 + .55 * up, -0.255), -0.044 + 0.009 * sway, 0.21, 0.034);
    m[Joint.Cloth] = prop;
  } else if (f === 'torch') {
    const draw = alternate ? smooth(0, 0.38, attack) * (1 - smooth(0.38, 0.6, attack)) : 0;
    const cast = alternate ? smooth(0.38, 0.62, attack) * (1 - smooth(0.64, 0.96, attack)) : 0;
    prop = pivot(
      v(),
      v(-0.31, 1.12 + up + 0.64 * draw + 0.49 * cast, -0.27 + 0.53 * draw - 0.34 * cast + 0.045 * step),
      -0.1 + 0.85 * draw - 0.71 * cast,
      0,
      0.06,
    );
  } else if (f === 'cranker') {
    prop = pivot(v(), v(-.12, .987, -.52), 0, 0, march ? 0 : cycle);
  } else if (f === 'feeder') {
    const feed = march ? 0 : .5 - .5 * Math.cos(cycle);
    prop = pivot(v(), v(0, 1.12 + .49 * feed, -.33 - .27 * feed), -.19 * feed);
  } else if (f === 'crew')
    prop = pivot(
      v(),
      v(
        -.127 - (.22 - .1 * forward) * working,
        1.105 + up * (1 - working) + .074 * working + .055 * flinchCrew,
        -0.276 - 0.099 * working - 0.199 * forward - 0.047 * lean,
      ),
      -0.185 - 1.383 * working + 0.218 * flinchCrew + 0.038 * sway,
      -.482 * working,
      .072 * (1 - working),
    );
  else if (f === 'porter')
    prop = pivot(
      v(),
      v(0, 1.091 + up + .22 * working - .34 * forward, -0.301 - 0.108 * working - 0.137 * forward),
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
  else if (steel) {
    const lift = alternate ? 0.12 : -0.08;
    prop = pivot(
      v(),
      v(
        -0.12 + sideCut * 0.04 * blow,
        1.15 + up + lift * (1 - blow) + 0.058 * wind,
        -0.24 + 0.093 * wind - 0.37 * blow,
      ),
      -pi * 0.5 - lift * (1 - blow) + 0.048 * blow,
      sideCut * 0.064 * (1 - blow),
      -0.025,
    );
  } else if (music) prop = pivot(v(), v(0.053, 0.952 + up, -0.342), 0.129, 0, -0.097);
  else {
    const incline = late ? -0.951 : -0.053;
    const pitch =
      -0.139 -
      (pi * 0.5 - 0.139) * aim +
      (incline + 0.139) * work -
      0.109 * kick +
      0.041 * step -
      0.24 * blow +
      (alternate ? -0.19 : 0.14) * sweep +
      wind * 0.32;
    const dip = 0.05 * present * (1 - aim - work);
    prop = pivot(
      v(),
      v(
        -0.255 +
          0.145 * sideCut * (sweep - wind) +
          0.108 * aim +
          (late ? 0.182 : 0.234) * work -
          0.061 * gather,
        1.027 +
          up +
          0.488 * aim -
          (alternate ? 0.27 : 0.11) * sweep -
          (late ? 0.046 : 0.488) * work +
          0.054 * kick -
          dip +
          0.029 * heave,
        -0.198 - 0.139 * aim - 0.152 * work + 0.093 * kick + 0.076 * step - 0.279 * blow - dip,
      ),
      pitch,
      late ? -0.698 * work : sideCut * (0.51 * wind - 0.36 * sweep),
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
    const planted = service ? boot(i, f === 'porter', side) : undefined;
    const lift = planted
      ? (planted.y - 0.096) / 0.114
      : march || dead
        ? Math.max(0, Math.cos(gait) * side)
        : 0;
    const hip = at(body, side * 0.091, 0.935, 0);
    let foot: Vector3, knee: Vector3;
    if (horse) {
      foot = at(m[Joint.Root], 0.457 * side, 0.902, fast ? -0.031 : -0.112);
      knee = at(m[Joint.Root], 0.434 * side, 1.264 + (fast ? 0.055 : 0), -0.254);
    } else {
      foot =
        planted ??
        v(
          side * (0.142 + 0.057 * brace + 0.075 * working + 0.085 * lower),
          0.096 +
            (dead ? (limp && j === 0 ? 0.046 : 0.119) : 0.162) * lift +
            (right ? 0 : 0.056 * Math.sin(pi * brace)),
          side *
            (-0.016 -
              brace * 0.31 -
              0.181 * working -
              blow * 0.111 -
              lower * 0.14 -
              (march ? 0.38 : dead ? 0.232 : 0) * step),
        );
      knee = bend(hip, foot, v(0.091 * side, 0, -1), 0.428, 0.41);
    }
    m[Joint.LeftThigh + j] = link(knee, hip);
    m[Joint.LeftShin + j] = link(foot, knee);
    m[Joint.LeftFoot + j] = pivot(v(), foot, -lift * 0.24, -side * 0.141);
    const shoulder = at(body, 0.213 * side, 1.364, 0);
    let hand: Vector3;
    let stroke: Matrix4 | undefined;
    const beat = Math.sin(march ? gait * 2 : cycle * 5) * side;
    if (carrying) hand = v(side * 0.345, grip - drop * lower + (march ? carryBob(gait) : 0), 0);
    else if (kettle) hand = v(side * 0.466, 1.91 + 0.096 * beat, -0.308);
    else if (f === 'mountedFifer')
      hand = player
        ? at(prop, right ? -0.234 : -0.051, 0, 0)
        : right
          ? at(prop, 0, 0, 0)
          : at(body, 0.151, 1.25, -0.399);
    else if (horse && flag) hand = at(prop, 0, right ? 0.362 : 0.107, 0);
    else if (sabre && right) {
      // The guard opens for a descending cut or a low, outward return.
      // Keep the hilt outside the horse's neck throughout the stroke.
      const follow = smooth(0.32, 0.58, attack) * (1 - smooth(0.58, 0.96, attack));
      const sideReach = alternate ? 0.26 * follow : 0.21 * wind;
      hand = shoulder.clone().add(v(
        -0.23 - sideReach - 0.08 * sweep,
        (running ? 0.06 : 0.21) + (alternate ? -0.28 : 0.22) * wind -
          0.18 * blow + (alternate ? 0.06 : -0.36) * follow + 0.035 * sway,
        (running ? -0.54 : -0.35) + 0.29 * wind - 0.26 * blow + 0.18 * follow,
      ));
      if (hand.distanceTo(shoulder) > 0.644)
        hand.sub(shoulder).setLength(0.644).add(shoulder);
      m[Joint.LeftHand + j] = pivot(v(), hand,
        (running ? -1.06 : -0.17) + (alternate ? -0.91 : 0.71) * wind -
          1.27 * blow - (alternate ? 0.26 : 1.18) * follow,
        0.27 + (alternate ? 1.04 : 0.48) * follow,
        0.13 + 0.19 * wind + 0.34 * follow);
    }
    else if (horse)
      hand = right
        ? officer || dead || f === 'mountedMedic' || f === 'mountedSapper'
          ? at(body, -0.103, 1.222, -0.343)
          : at(
              body,
              -0.385 - 0.14 * guard - 0.14 * sideCut * (wind - sweep),
              1.557 + 0.088 * sway + 0.31 * wind - 0.35 * sweep,
              -0.4 - 0.18 * blow,
            )
        : at(body, 0.147, 1.303, -0.491);
    else if (f === 'fallenColour' && right) hand = at(prop, 0, 0.29, 0);
    else if (officer && !dead)
      hand = right
        ? at(
            body,
            -0.392 + 0.22 * sideCut * (sweep - wind),
            1.431 + 0.081 * sway + 0.36 * wind - 0.22 * sweep,
            -0.471 - 0.18 * blow,
          )
        : at(body, 0.233, 0.949, 0.051);
    else if (f === 'torch')
      hand = right
        ? at(prop, 0, 0, 0)
        : at(body, 0.26, 0.87 + 0.37 * sweep, -0.075 + step * 0.13 - 0.26 * wind);
    else if (civilian(f))
      hand = at(body, side * .252, .805 + .042 * Math.abs(stride), -.075 + .235 * stride + .028 * sway);
    else if (f === 'cranker') hand = right ? at(prop, 0, .15, .11) : v(.21, 1.18, -.53);
    else if (f === 'feeder') hand = at(prop, side * .15, -.045, 0);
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
        1.191 -
          (limp && j === 0 ? 0.245 : 0) +
          0.143 * stride +
          0.058 * side +
          side * sideCut * (0.36 * wind - 0.24 * sweep),
        -0.512 +
          (f === 'runner' ? 0.355 : 0.084) * stride -
          0.161 * blow -
          (side === sideCut ? 0.15 : -0.11) * sweep,
      );
    else if (music) {
      // Work in the tilted drum's own frame. At the bottom of the stroke the
      // 16 mm bead kisses the vellum at +.209, inside the rim. A short rebound
      // leads each hand back up while the other stick is coming down.
      const rise = .5 + .5 * beat;
      const wrist = v(side * .216, .284 + .089 * rise, .202 - .037 * rise);
      stroke = prop.clone().multiply(pivot(v(), wrist, -.212 + .986 * rise));
      hand = at(stroke, 0, 0, 0);
    }
    else if (flag) hand = at(prop, 0, right ? 0.443 : 0.116, 0);
    else {
      // Pick up the weight with the second hand before the shoulders turn.
      // Keep the two grips planted through the flash, then separate them.
      const carrying = at(prop, 0.012, 0.006, -0.027);
      hand = right ? carrying : at(body, 0.25, 0.759, -0.071 + step * 0.264);
      if (present > 0) {
        const grip = at(prop, right ? 0.031 : -0.033, right ? 0.005 : 0.303, 0.072);
        hand.lerp(grip, steel ? 1 : right ? aim : present);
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
    if (sabre && right) continue;
    m[Joint.LeftHand + j] = stroke ?? pivot(
      v(),
      hand,
      kettle
        ? 0.22 * (1 + beat)
        : (officer || horse) && right
          ? 0.47 * wind - 1.55 * blow - 0.47 * sweep
          : 0,
      right ? sideCut * 0.62 * sweep : 0,
      blow * 0.147 * side + (right ? sideCut * (0.94 * sweep - 0.57 * wind) : 0),
    );
  }
  if (f === 'torch' && alternate && attack >= 0.6) m[Joint.Prop].makeScale(0, 0, 0);
  m[Joint.Hat].copy(m[Joint.Head]);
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
    else if (i < hitStart || i >= alternateStart(f)) {
      const alternate = i >= alternateStart(f);
      const t = (i - (alternate ? alternateStart(f) : clash)) / (footfall - 1);
      const reach = smooth(0.15, 0.34, t) * (1 - smooth(0.37, 0.84, t));
      frame = joints(f, 0, false, reach, 0, false, { attack: t, alternate, steel: infantryman(f) });
    } else if (i < fallStart) {
      const t = (i - hitStart) / (fallStart - hitStart - 1);
      frame = joints(f, 0, false, 0, 1.25*smooth(0,.19,t)*(1-smooth(.25,.85,t))-.13*Math.sin(pi*smooth(.69,1,t)));
    } else if (i >= lateStart && mounted(f))
      frame = joints(f, i - gallopStart, true, 0, 0, false, { fast: true });
    else if (i >= carryStart && f === 'medic') {
      const lift = i >= liftStart;
      frame = joints(f, lift ? 0 : i - carryStart, !lift, 0, 0, false, {
        carry: lift ? (i - liftStart) / (footfall - 1) : 0,
      });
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
