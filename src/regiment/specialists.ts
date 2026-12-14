import { Sculpt } from './mesh';
import { specialistArms } from './units';

export type Specialist = keyof typeof specialistArms;
export const specialistKits = Object.keys(specialistArms) as Specialist[];
export const isSpecialist = (kind: string): kind is Specialist => Object.hasOwn(specialistArms, kind);

const brass = 0xffbf49,
  cream = 0xffedc8,
  pale = 0xe5edf9,
  iron = 0x343748,
  ink = 0x16182a,
  skin = 0xf4ac76,
  leather = 0x57352a,
  red = 0xc22a32;

// All figures face local -Z. The diagonal pairs alternate at the trot.
// Separate mesh tags let the rider, tail and legs move in the same instanced draw.
export function cavalry(heavy: boolean, led = false, shade = false) {
  const s = new Sculpt();
  const hide = shade ? 0xb6b3a4 : heavy ? 0x433434 : 0xa95c32,
    muzzle = shade ? 0x504450 : heavy ? 0x68605a : 0xd3905a;
  const mane = shade ? 0x252037 : heavy ? 0x201c29 : 0x4b2a25;
  const wool = heavy ? 0x254683 : 0xa62435;
  const coat = heavy ? 0xd1e1eb : wool;
  s.box(0, 1.02, 0, 0.68, 0.62, 1.43, hide);
  s.box(0, 1.15, 0.43, 0.73, 0.49, 0.57, hide, 0, 0.085);
  s.box(0, 1.15, -0.43, 0.65, 0.52, 0.57, hide, 0, -0.1);
  s.tag = 17;
  s.beam(0, 1.24, 0.67, 0, 0.77, 0.91, 0.19, mane, 0.2);
  s.beam(0, 0.81, 0.9, 0, 0.27, 0.94, 0.16, mane, 0.22);
  s.tag = 0;
  s.beam(0, 1.14, -0.45, 0, 1.84, -0.76, 0.47, hide, 0.46);
  s.beam(0, 1.31, -0.27, 0, 1.97, -0.63, 0.2, mane, 0.22);
  s.box(0, 1.83, -0.85, 0.38, 0.38, 0.54, hide, 0, -0.29);
  s.box(0, 1.64, -1.11, 0.32, 0.28, 0.31, muzzle, 0, -0.27);
  s.box(0, 1.64, -1.095, 0.355, 0.3, 0.084, leather, 0, -0.29);
  s.box(0, 1.81, -1.12, 0.09, 0.285, 0.07, cream, 0, -0.29);
  for (const side of [-1, 1]) {
    const x = 0.222 * side;
    s.box(0.122 * side, 2.07, -0.728, 0.091, 0.19, 0.1, hide, -side * 0.21, -0.2);
    if (shade) {
      s.box(0.198 * side, 1.854, -0.95, 0.045, 0.146, 0.154, 0x291732);
      s.tag = 8;
      s.box(0.227 * side, 1.854, -0.95, 0.03, 0.087, 0.092, 0xff69a0);
      s.tag = 0;
      for (let i = 0; i < 5; i++)
        s.box(0.32 * side, 0.91, -0.5 + 0.21 * i, 0.076, 0.398, 0.066, 0x6b6266, 0.17, 0.09);
      s.box(0.218 * side, 1.68, -0.99, 0.054, 0.07, 0.295, 0x393043, 0, -0.27);
    } else s.box(0.195 * side, 1.855, -0.95, 0.03, 0.062, 0.078, ink);
    s.box(0.2 * side, 1.84, -0.86, 0.048, 0.42, 0.052, leather, 0.0, -0.25);
    s.box(0.206 * side, 1.79, -0.87, 0.052, 0.072, 0.072, brass);
    s.box(0.16 * side, 1.67, -1.201, 0.038, 0.048, 0.065, mane);
    s.beam(0.2 * side, 1.65, -1.06, 0.3 * side, 1.87, -0.24, 0.037, leather);
    for (const end of [-1, 1]) {
      const z = 0.49 * end;
      s.tag = (end < 0 ? 13 : 15) + (side > 0 ? 1 : 0);
      s.beam(x, 1.07, z, x, 0.51, z + 0.075 * end, 0.205, hide, 0.23);
      s.beam(x, 0.57, z + 0.075 * end, x, 0.13, z - 0.017, 0.14, mane);
      s.box(x, 0.21, z, 0.154, 0.15, 0.15, heavy ? muzzle : cream);
      s.box(x, 0.082, z - 0.042, 0.185, 0.15, 0.242, ink);
      s.tag = 0;
    }
    s.tag = 6;
    s.box(0.343 * side, 1.19, 0.2, 0.055, 0.45, 0.83, wool);
    s.tag = 0;
    s.box(0.35 * side, 0.98, 0.2, 0.06, 0.05, 0.84, brass);
    s.box(0.36 * side, 1.19, 0.594, 0.055, 0.45, 0.06, brass);
    s.box(0.375 * side, 1.18, 0.43, 0.04, 0.13, 0.13, cream, 0, 0.78);
    s.box(0.27 * side, 1.41, 0.5, 0.31, 0.22, 0.3, leather);
    s.box(0.27 * side, 1.418, 0.5, 0.06, 0.244, 0.306, brass);
    if (led) continue;
    s.beam(0.22 * side, 1.5, 0.04, 0.412 * side, 1.25, -0.225, 0.19, heavy ? cream : 0x264581);
    s.beam(0.42 * side, 1.32, -0.23, 0.43 * side, 0.85, -0.1, 0.18, ink);
    s.box(0.43 * side, 0.838, -0.173, 0.195, 0.148, 0.295, ink);
    s.box(0.43 * side, 0.748, -0.17, 0.225, 0.045, 0.232, brass);
  }
  s.box(0, 1.465, 0.04, 0.55, 0.155, 0.52, leather);
  if (led) return s.geometry();
  // Crimson braid on the light horse, silver breastplate and a combed helmet on heavy horse.
  if (!heavy) s.tag = 6;
  s.box(0, 1.8, 0.03, 0.487, 0.591, 0.358, coat);
  s.tag = 0;
  s.box(0, 1.625, 0.03, 0.498, 0.105, 0.382, heavy ? red : ink);
  s.box(0, 1.625, -0.173, 0.14, 0.111, 0.048, brass);
  if (heavy) {
    s.box(0, 1.876, -0.17, 0.448, 0.36, 0.091, 0x889eb7, 0, 0.08);
    s.box(0, 1.871, -0.219, 0.055, 0.36, 0.048, pale);
    s.box(0, 1.9, 0.222, 0.42, 0.3, 0.061, 0x94acc4);
  } else {
    for (let r = 0; r < 4; r++) s.box(0, 1.742 + r * 0.086, -0.167, 0.4, 0.041, 0.035, brass);
    s.box(-0.274, 1.89, 0.156, 0.165, 0.537, 0.32, 0x283760, -0.06, 0.22);
    s.box(-0.269, 2.113, 0.185, 0.25, 0.176, 0.39, cream);
  }
  for (const side of [-1, 1]) {
    s.box(0.264 * side, 2.04, 0.03, 0.167, 0.12, 0.366, brass);
    s.beam(0.29 * side, 2.008, 0.017, 0.326 * side, 1.801, -0.039, 0.166, wool);
    s.beam(0.326 * side, 1.801, -0.039, 0.309 * side, 1.927, -0.288, 0.145, wool);
    s.box(0.31 * side, 1.924, -0.281, 0.15, 0.146, 0.136, cream);
  }
  s.box(0, 2.116, 0.03, 0.367, 0.104, 0.347, red);
  s.box(0, 2.298, 0.016, 0.36, 0.36, 0.338, shade ? 0x94a295 : skin);
  s.box(0, 2.293, 0.151, 0.37, 0.381, 0.112, leather);
  for (const side of [-1, 1]) s.box(side * 0.103, 2.322, -0.165, 0.052, 0.053, 0.028, ink);
  if (shade) {
    s.tag = 8;
    for (const side of [-1, 1]) s.box(side * 0.103, 2.322, -0.189, 0.079, 0.063, 0.026, 0xff854c);
    s.tag = 0;
  }
  s.box(0, 2.212, -0.162, 0.25, 0.047, 0.04, leather);
  s.box(0, 2.47, -0.049, 0.456, 0.069, 0.545, ink);
  if (heavy) {
    s.box(0, 2.59, 0.025, 0.464, 0.235, 0.451, 0xb6c9df);
    s.box(0, 2.73, 0.061, 0.12, 0.16, 0.537, brass);
    s.box(0, 2.815, 0.09, 0.121, 0.081, 0.501, ink);
    s.beam(0, 2.8, 0.285, 0, 2.37, 0.367, 0.13, ink);
  } else {
    s.box(0, 2.664, 0.025, 0.447, 0.405, 0.433, ink);
    s.box(0, 2.846, 0.025, 0.461, 0.061, 0.447, brass);
    s.box(0, 2.657, 0.222, 0.397, 0.313, 0.066, red);
  }
  s.box(0, 2.58, -0.206, 0.15, 0.155, 0.055, brass, 0.79);
  s.tag = 7;
  s.box(-0.207, 2.823, -0.07, 0.146, 0.36, 0.138, red, -0.16);
  s.tag = 18;
  s.box(0.33, 2, -0.315, 0.218, 0.064, 0.279, brass);
  s.beam(0.33, 2.01, -0.315, 0.44, 2.67, -0.718, 0.066, pale, 0.09);
  s.beam(0.44, 2.65, -0.706, 0.45, 2.912, -0.785, 0.059, pale);
  s.tag = 0;
  return s.geometry();
}

function crew(s: Sculpt, x: number, z: number) {
  s.local(
    x,
    0,
    z,
    -0.22,
    () => {
      for (const side of [-1, 1]) {
        s.box(side * 0.122, 0.59, 0, 0.185, 0.45, 0.22, 0xa1a6b0);
        s.box(side * 0.122, 0.22, 0, 0.193, 0.4, 0.23, ink);
        s.box(side * 0.122, 0.08, -0.056, 0.2, 0.143, 0.34, leather);
        s.beam(side * 0.248, 1.2, 0, side * 0.272, 1.037, -0.32, 0.161, 0x243355);
        s.box(side * 0.275, 1.031, -0.35, 0.141, 0.166, 0.16, cream);
      }
      s.tag = 6;
      s.box(0, 1.014, 0, 0.458, 0.597, 0.371, 0x384164);
      s.tag = 0;
      s.box(0, 0.837, 0, 0.47, 0.091, 0.4, cream);
      s.box(0, 1.32, 0, 0.367, 0.12, 0.306, red);
      s.box(0, 1.49, 0, 0.366, 0.33, 0.339, skin);
      s.box(0, 1.5, 0.158, 0.364, 0.323, 0.116, leather);
      s.box(0, 1.67, -0.059, 0.47, 0.078, 0.488, ink);
      s.box(0, 1.829, 0.01, 0.465, 0.298, 0.432, ink);
      s.box(0, 1.962, 0.01, 0.472, 0.044, 0.439, red);
      s.box(0, 1.82, -0.221, 0.124, 0.116, 0.059, brass);
      s.box(-0.204, 2.002, 0.006, 0.133, 0.204, 0.134, red);
    },
    0.91,
  );
}

// Toy-scale pieces have colour-coded carriages and distinct silhouettes.
function artillery(kind: Specialist) {
  const s = new Sculpt(),
    rapid = kind === 'gatling';
  const paint = specialistArms[kind].hue;
  const scale = kind === 'twentyFour' ? 1.14 : kind === 'twelve' ? 1 : rapid ? 0.88 : 0.81;
  crew(s, -0.44, 0.967);
  s.local(
    0,
    0,
    0,
    0,
    () => {
      for (const side of [-1, 1]) {
        const x = side * 0.689;
        s.tag = 19;
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6,
            b = a + Math.PI / 6;
          const y = 0.65 + 0.58 * Math.sin(a),
            z = 0.58 * Math.cos(a);
          s.beam(x, y, z, x, 0.65 + 0.58 * Math.sin(b), 0.58 * Math.cos(b), 0.128, iron, 0.142);
          if (j % 2 === 0) s.beam(x, 0.65, 0, x, y, z, 0.075, 0x97592e);
          s.beam(
            x + side * 0.075,
            y,
            z,
            x + side * 0.075,
            0.65 + 0.58 * Math.sin(b),
            0.58 * Math.cos(b),
            0.037,
            0xe1a65b,
          );
        }
        s.box(x, 0.65, 0, 0.29, 0.25, 0.25, leather);
        s.box(x + side * 0.157, 0.65, 0, 0.057, 0.171, 0.171, brass);
        s.tag = 0;
        s.beam(0.389 * side, 0.876, -0.347, 0.23 * side, 0.22, 1.105, 0.221, paint, 0.252);
        s.box(0.39 * side, 0.8, -0.14, 0.115, 0.321, 0.414, paint);
      }
      s.tag = 6;
      s.box(0, 0.734, 0, 1.026, 0.331, 0.8, paint);
      s.tag = 0;
      s.box(0, 0.685, 0, 1.46, 0.121, 0.132, leather);
      s.box(0.42, 0.424, 0.787, 0.41, 0.399, 0.445, 0x88542e, 0, 0.16);
      s.box(0.421, 0.448, 0.787, 0.081, 0.396, 0.458, brass, 0, 0.16);
      s.tag = 20;
      if (rapid) {
        s.box(0, 1.09, -0.03, 0.58, 0.563, 0.886, 0xc08234);
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI) / 3;
          s.box(0.21 * Math.cos(a), 1.146 + 0.21 * Math.sin(a), -0.78, 0.132, 0.132, 1.075, iron);
        }
        s.box(0, 1.14, -0.65, 0.56, 0.56, 0.13, brass);
        s.box(0, 1.14, -1.185, 0.545, 0.545, 0.108, brass);
        s.box(0, 1.534, 0.01, 0.259, 0.44, 0.348, 0xc29a57);
        s.box(0, 1.754, 0.01, 0.4, 0.067, 0.415, ink);
      } else {
        const color = kind === 'six' ? 0xb07a40 : kind === 'twelve' ? 0x89734b : 0x494555;
        s.box(0, 1.044, -0.486, 0.501, 0.499, 1.73, color, 0, 0.103);
        s.box(0, 1.044, -0.486, 0.49, 0.49, 1.705, color, 0.785, 0.103);
        s.box(0, 1.113, -1.316, 0.587, 0.584, 0.19, 0xaf8344, 0, 0.103);
        s.box(0, 1.128, -1.41, 0.401, 0.402, 0.044, ink, 0, 0.103);
        s.box(0, 0.995, 0.085, 0.572, 0.569, 0.15, brass, 0, 0.103);
      }
      s.tag = 0;
    },
    scale,
  );
  return s.geometry();
}
export function specialistGeometry(kind: Specialist) {
  return kind === 'cuirassier' || kind === 'hussar' ? cavalry(kind === 'cuirassier') : artillery(kind);
}
