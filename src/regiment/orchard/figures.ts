import { longarm } from './equipment';
import { appointment } from './appointments';
import { Carve, sides, type V } from './carve';
import { shade } from '../mesh';
import { embroideryMask, markCloth } from './wardrobe';

export type Figure =
  | 'fusilier'
  | 'sergeant'
  | 'colour'
  | 'looseColour'
  | 'guard'
  | 'drum'
  | 'bay'
  | 'grey'
  | 'rider'
  | 'mountedColour'
  | 'kettledrum'
  | 'mountedFifer'
  | 'mountedMedic'
  | 'mountedSapper'
  | 'laundress'
  | 'carter'
  | 'cook'
  | 'villager'
  | 'miller'
  | 'widow'
  | 'old'
  | 'piece'
  | 'rotary'
  | 'cranker'
  | 'feeder'
  | 'porter'
  | 'fifer'
  | 'medic'
  | 'sapper'
  | 'torch'
  | 'crew'
  | 'officer'
  | 'fanion'
  | 'light'
  | 'hussar'
  | 'cuirassier'
  | 'british'
  | 'austrian'
  | 'prussian'
  | 'russian'
  | 'runner'
  | 'fallen'
  | 'fallenMusket'
  | 'fallenGuard'
  | 'fallenOfficer'
  | 'fallenMedic'
  | 'fallenDrum'
  | 'fallenColour'
  | 'brute'
  | 'armoured';
export const gun = (f: Figure) => f === 'piece' || f === 'rotary';
export const civilian = (f: Figure) => f === 'laundress' || f === 'carter' || f === 'cook';
export const attendant = (f: Figure) =>
  civilian(f) ||
  f === 'cranker' || f === 'feeder' || f === 'crew' || f === 'porter' || f === 'fifer' || f === 'sapper' || f === 'torch' || f === 'medic';
export const saddleStaff = (f: Figure) =>
  f === 'kettledrum' || f === 'mountedFifer' || f === 'mountedMedic' || f === 'mountedSapper';
export const musician = (f: Figure) =>
  f === 'drum' || f === 'fallenDrum' || f === 'fifer' || f === 'kettledrum' || f === 'mountedFifer';
export const mounted = (f: Figure) =>
  saddleStaff(f) ||
  f === 'bay' ||
  f === 'grey' ||
  f === 'rider' ||
  f === 'mountedColour' ||
  f === 'hussar' ||
  f === 'cuirassier';
export const staff = (f: Figure) => f === 'rider' || f === 'officer' || f === 'fallenOfficer';
export const flag = (f: Figure) =>
  f === 'colour' || f === 'looseColour' || f === 'fallenColour' || f === 'fanion' || f === 'mountedColour';
export const dressedDead = (f: Figure) => f.startsWith('fallen') || f === 'armoured';
export const infantryman = (f: Figure) =>
  !risen(f) &&
  !mounted(f) &&
  !staff(f) &&
  !flag(f) &&
  f !== 'drum' &&
  !attendant(f) &&
  !gun(f) &&
  f !== 'old';
export const stature = (f: Figure) => (f === 'runner' ? 0.962 : 1);
export const risen = (f: Figure) =>
  f === 'villager' || f === 'miller' || f === 'widow' || f === 'brute' || f === 'runner' || dressedDead(f);
export const HEIGHT = 1.74;
import { Joint } from './joints';
export { Joint };
const navy = 0x162b5a,
  indigo = 0x203969,
  seam = 0x0f1b36,
  red = 0xc33226,
  scarlet = 0xed4024,
  ivory = 0xfff3d5,
  brass = 0xe7a02d,
  gilt = 0xffda70,
  black = 0x1d1c24,
  leather = 0x492a1a,
  strap = 0x342224,
  shoe = 0x201e23,
  skin = 0xe2a06d,
  cheek = 0xf6bd87,
  brow = 0x502d1e,
  hair = 0x482b22,
  wool = 0xe9dfca,
  olive = 0x9b8865,
  dusk = 0x362831;

function face(s: Carve, f: Figure, bare = false) {
  const dead = risen(f),
    widow = f === 'widow',
    officer = staff(f),
    old = f === 'guard' || f === 'fallenGuard' || officer || f === 'sergeant';
  const flesh = dead ? 0xb49878 : skin;
  s.tag = Joint.Head;
  // Origin at the base of the neck, with a projecting chin and brow.
  s.profile(
    flesh,
    [
      [0.018, 0.053, 0.059, -0.059],
      [0.056, 0.082, 0.086, -0.038],
      [0.137, 0.105, 0.107, -0.023],
      [0.204, 0.099, 0.111, -0.009],
      [0.245, 0.065, 0.066],
    ],
    9,
  );
  s.profile(
    widow ? 0xeee1be : dead ? 0x493428 : hair,
    [
      [0.041, 0.073, 0.055, 0.065],
      [0.12, 0.111, 0.087, 0.04],
      [0.205, 0.111, 0.113, 0.009],
      [0.248, 0.08, 0.092, -0.01],
      [0.265, 0.046, 0.054],
    ],
    8,
  );
  s.box(0, 0.102, -0.132, 0.035, 0.055, 0.036, dead ? 0x87604a : cheek, 0, -0.19);
  s.box(0, 0.059, -0.128, 0.069, 0.012, 0.013, dead ? 0x281d25 : 0x9c513d);
  for (const j of sides) {
    s.box(
      j * 0.046,
      0.133,
      -0.123,
      0.051,
      dead ? 0.032 : 0.014,
      0.017,
      dead ? dusk : brow,
      j * 0.08,
      0,
      -j * 0.18,
    );
    s.box(j * 0.043, 0.126, -0.13, 0.019, 0.013, 0.009, dead ? 0xf5a141 : black);
    s.oval(j * 0.098, 0.1, -0.006, 0.02, 0.037, 0.022, flesh, 5);
    s.box(j * 0.092, 0.116, -0.047, 0.024, 0.081, 0.039, hair, 0, 0.11);
    if (!dead && !bare) s.box(j * 0.091, 0.163, -0.07, 0.025, 0.071, 0.019, strap, 0, -0.3);
    if (old || f === 'miller') s.box(j * 0.035, 0.073, -0.135, 0.078, 0.022, 0.021, hair, -j * 0.15);
  }
  if (bare) return;
  if (dead && !dressedDead(f)) {
    if (f === 'brute') {
      s.oval(0, 0.18, 0.042, 0.147, 0.132, 0.165, 0x41443c);
      s.box(0, 0.102, 0.115, 0.29, 0.245, 0.118, 0x353932);
      s.box(0, 0.213, -0.091, 0.267, 0.058, 0.134, 0x535442);
      for (const side of sides) s.box(side * 0.13, 0.101, -0.025, 0.048, 0.222, 0.144, 0x43473a);
    } else if (widow) {
      s.oval(0, 0.171, 0.047, 0.135, 0.128, 0.149, 0xdac9a3);
      s.box(0, 0.166, -0.033, 0.25, 0.062, 0.23, 0xf2dfbc, 0, 0.23);
      for (const j of sides) s.beam(j * 0.114, 0.175, -0.023, j * 0.084, 0.017, 0.07, 0.053, 0xd3bc9a);
    } else {
      s.oval(0, 0.208, 0.004, 0.125, 0.067, 0.132, f === 'miller' ? 0x856044 : 0x49372d);
      s.box(-0.038, 0.189, -0.084, 0.135, 0.04, 0.097, hair, 0.26);
      s.box(0.067, 0.087, -0.115, 0.019, 0.067, 0.014, 0x823e34, 0.19);
    }
    return;
  }
  s.tag = Joint.Hat;
  if (officer) {
    s.profile(black, [
      [0.15, 0.131, 0.151],
      [0.316, 0.145, 0.141],
      [0.362, 0.104, 0.102],
    ]);
    for (const j of sides) {
      for (const side of sides) {
        const z = side * 0.092;
        const a: V = [0, 0.164, side * 0.146],
          b: V = [j * 0.32, 0.22, z * 0.29],
          c: V = [j * 0.24, 0.267, z * 0.6],
          d: V = [0, 0.355, side * 0.121];
        s.quad([a, b, c, d], black);
        s.beam(...d, ...c, 0.017, brass);
        s.beam(...c, ...b, 0.013, brass);
      }
    }
    s.box(-0.103, 0.272, -0.13, 0.067, 0.066, 0.035, scarlet, 0.77);
    return;
  }
  s.profile(
    black,
    [
      [0.145, 0.143, 0.105, -0.092],
      [0.174, 0.144, 0.115, -0.084],
    ],
    9,
  );
  if (f === 'armoured' || f === 'cuirassier') {
    s.profile(
      0x9d9da6,
      [
        [0.16, 0.141, 0.157],
        [0.268, 0.155, 0.152],
        [0.336, 0.129, 0.119],
        [0.372, 0.053, 0.071],
      ],
      10,
    );
    s.profile(
      brass,
      [
        [0.18, 0.154, 0.168],
        [0.215, 0.159, 0.169],
      ],
      10,
    );
    s.box(0, 0.253, -0.153, 0.096, 0.103, 0.02, gilt, 0.748);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.264 - 0.857;
      const b: V = [0, 0.249 + 0.193 * Math.cos(a), 0.222 * Math.sin(a)];
      s.rod([0, 0.271, 0.004], b, 0.042, 0.031, brass);
      s.oval(0, b[1] + 0.035, b[2], 0.051, 0.066, 0.055, f === 'armoured' ? 0xa64129 : 0x37232c, 6);
    }
    s.rod([0, 0.352, 0.166], [0, -0.126, 0.319], 0.061, 0.044, 0x352327);
    s.rod([-0.14, 0.173, -0.042], [-0.146, 0.393, -0.05], 0.032, 0.049, scarlet);
    return;
  }
  if (f === 'guard' || f === 'fallenGuard' || f === 'sapper' || f === 'mountedSapper') {
    const fur = 0x27212a;
    s.profile(
      black,
      [
        [0.159, 0.131, 0.154],
        [0.32, 0.193, 0.194],
        [0.5, 0.183, 0.191],
        [0.58, 0.136, 0.129],
        [0.604, 0.078, 0.09],
      ],
      10,
    );
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      s.oval(Math.cos(a) * 0.152, 0.339 + (i % 3) * 0.073, Math.sin(a) * 0.152, 0.04, 0.105, 0.05, fur, 5);
    }
    s.box(0, 0.27, -0.18, 0.171, 0.147, 0.026, brass, 0, -0.19);
    s.box(0, 0.28, -0.197, 0.118, 0.041, 0.021, gilt);
  } else {
    s.profile(
      0x25232a,
      [
        [0.17, 0.131, 0.146],
        [0.384, 0.151, 0.161],
      ],
      10,
    );
    for (const [y, r] of [
      [0.163, 0.139],
      [0.35, 0.155],
      [0.385, 0.159],
    ]) {
      s.profile(
        y === 0.35 ? 0x43352a : black,
        [
          [y, r, r + 0.008],
          [y + 0.023, r, r + 0.008],
        ],
        10,
      );
    }
    for (const j of sides) {
      s.beam(0.119 * j, 0.176, -0.057, 0.151 * j, 0.38, -0.046, 0.017, 0x101220);
      s.box(j * 0.108, 0.204, -0.101, 0.029, 0.032, 0.026, brass);
    }
    s.box(0, 0.25, -0.155, 0.085, 0.085, 0.015, brass, Math.PI / 4);
    s.box(0, 0.247, -0.166, 0.077, 0.02, 0.012, gilt);
    s.box(0, 0.363, -0.165, 0.05, 0.057, 0.017, red, 0.78);
    s.box(0, 0.366, -0.175, 0.03, 0.03, 0.01, ivory, 0.78);
  }
  if (f === 'austrian') {
    s.oval(0, 0.446, -0.006, 0.055, 0.062, 0.052, brass);
    return;
  }
  if (f === 'hussar' || f === 'light' || f === 'british' || musician(f)) {
    for (const j of sides) {
      s.beam(j * 0.126, 0.306, -0.094, 0, 0.269, -0.169, 0.016, gilt);
      s.beam(j * 0.135, 0.374, -0.083, 0, 0.371, -0.169, 0.013, brass);
    }
  }
  const y = f === 'guard' || f === 'fallenGuard' || f === 'sapper' || f === 'mountedSapper' ? 0.509 : 0.381;
  s.rod([-0.085, y - 0.047, -0.123], [-0.099, y + 0.109, -0.114], 0.019, 0.046, red, 7);
  s.oval(-0.101, y + 0.113, -0.116, 0.047, 0.059, 0.042, scarlet);
  s.oval(-0.084, y - 0.021, -0.141, 0.026, 0.031, 0.025, gilt, 6);
}
function coat(s: Carve, f: Figure, equipped = true, apron = false) {
  const dead = risen(f),
    officer = staff(f),
    colour = flag(f),
    drum = musician(f),
    crew = f === 'crew';
  const blue = crew ? 0x243854 : f === 'guard' || f === 'fallenGuard' ? 0x172546 : navy;
  s.tag = Joint.Coat;
  const shirt =
    f === 'widow'
      ? 0xb39579
      : f === 'miller'
        ? 0x71645a
        : f === 'runner'
          ? 0x8c7049
          : f === 'brute'
            ? 0x525543
            : 0xc1ac8c;
  s.profile(
    dead && !dressedDead(f) ? shirt : blue,
    [
      [0.824, 0.183, 0.142, 0.03],
      [1.011, 0.164, 0.122, 0.015],
      [1.16, 0.182, 0.132],
      [1.344, 0.227, 0.149, -0.005],
      [1.415, 0.23, 0.109],
      [1.459, 0.115, 0.095],
    ],
    8,
  );
  s.profile(dead ? olive : skin, [
    [1.41, 0.081, 0.086],
    [1.542, 0.079, 0.074, -0.012],
  ]);
  if (apron) return;
  if (f === 'cuirassier' || f === 'armoured') {
    s.profile(
      0xa5abb6,
      [
        [0.968, 0.181, 0.157],
        [1.094, 0.184, 0.148],
        [1.291, 0.226, 0.191, -0.014],
        [1.409, 0.23, 0.141],
        [1.431, 0.169, 0.105],
      ],
      10,
    );
    s.rod([0, 0.959, -0.155], [0, 1.346, -0.21], 0.009, 0.02, 0xdee2ed);
    s.profile(
      strap,
      [
        [1.004, 0.195, 0.167],
        [1.062, 0.19, 0.156],
      ],
      10,
    );
    for (const j of sides) {
      s.rod([j * 0.139, 1.427, 0.016], [j * 0.133, 1.293, -0.163], 0.029, 0.022, brass);
      s.box(j * 0.219, 1.421, 0.012, 0.143, 0.036, 0.224, red);
      for (let i = -2; i <= 2; i++) s.box(j * 0.275, 1.381, i * 0.036, 0.035, 0.088, 0.033, red);
    }
    s.box(0, 1.028, -0.162, 0.059, 0.042, 0.027, brass);
    return;
  }
  if (dead && !dressedDead(f)) {
    if (f === 'brute') {
      s.profile(0x474739, [
        [0.984, 0.192, 0.164],
        [1.169, 0.201, 0.163],
        [1.351, 0.24, 0.163],
        [1.436, 0.211, 0.101],
      ]);
      for (const j of sides) s.beam(0.156 * j, 1.443, -0.074, 0.103 * j, 1.048, -0.17, 0.074, 0x493325);
    }
    s.profile(shirt, [
      [0.841, 0.213, 0.169],
      [0.96, 0.174, 0.145],
      [1.022, 0.168, 0.125],
    ]);
    for (const j of sides) {
      s.beam(j * 0.136, 1.36, -0.091, j * 0.113, 0.915, -0.124, 0.05, shade(shirt, 0.71));
      s.box(j * 0.109, 0.855, 0.065, 0.107, 0.14, 0.092, shirt, j * 0.18);
    }
    s.box(-0.053, 1.212, -0.138, 0.05, 0.128, 0.021, 0x70332b, 0.29);
    s.box(-0.11, 1.245, -0.135, 0.035, 0.064, 0.019, 0x813e30, -0.34);
    s.box(0.042, 1.381, -0.129, 0.07, 0.105, 0.02, dusk, 0.35);
    s.profile(0x563933, [
      [0.924, 0.199, 0.159],
      [0.982, 0.188, 0.146],
    ]);
    if (f === 'widow') {
      s.profile(
        0x634943,
        [
          [0.213, 0.334, 0.334, 0.062],
          [0.557, 0.249, 0.235, 0.046],
          [0.972, 0.19, 0.15, 0.032],
        ],
        10,
      );
      s.profile(
        0x957665,
        [
          [0.31, 0.307, 0.311, 0.06],
          [0.344, 0.299, 0.305, 0.06],
        ],
        10,
        false,
      );
      s.quad(
        [
          [-0.127, 0.947, -0.094],
          [-0.179, 0.383, -0.19],
          [0.143, 0.405, -0.21],
          [0.12, 0.943, -0.097],
        ],
        0xbaa485,
      );
    }
    return;
  }
  s.profile(red, [
    [1.39, 0.129, 0.127, -0.004],
    [1.496, 0.119, 0.109, -0.003],
  ]);
  s.box(0, 1.448, -0.117, 0.092, 0.087, 0.053, seam);
  s.profile(officer ? red : ivory, [
    [0.982, 0.185, 0.145, 0.009],
    [1.06, 0.178, 0.141, 0.008],
  ]);
  s.box(0, 1.018, -0.139, 0.088, 0.066, 0.018, brass);
  s.box(0, 1.018, -0.151, 0.041, 0.031, 0.013, gilt);
  for (const j of sides) {
    // Split tails, piping, turned-back lapels and cross belts.
    if (!officer) {
      s.box(j * 0.096, 0.821, 0.096, 0.184, 0.449, 0.133, blue, -j * 0.126, 0.126);
      s.box(j * 0.165, 0.781, 0.15, 0.034, 0.334, 0.044, red, -j * 0.163, 0.167);
      s.box(j * 0.129, 0.716, 0.177, 0.065, 0.216, 0.033, wool, -j * 0.27, 0.125);
    }
    if (!crew && !officer && !drum && !mounted(f) && f !== 'british' && f !== 'prussian' && f !== 'russian') {
      s.beam(j * 0.081, 1.409, -0.132, j * 0.03, 1.056, -0.126, 0.072, wool, 0.019);
      s.beam(j * 0.121, 1.392, -0.127, j * 0.07, 1.064, -0.134, 0.012, red);
    }
    for (let i = 0; i < 5; i++)
      s.box(j * (0.061 + 0.01 * i), 1.1 + 0.063 * i, -0.143, 0.019, 0.019, 0.017, brass);
    if (!mounted(f) && (!officer || j === 1)) {
      s.beam(-j * 0.162, 1.414, -0.106, -j * 0.086, 1.335, -0.153, 0.047, ivory, 0.026);
      s.beam(-j * 0.092, 1.343, -0.156, j * 0.141, 1.049, -0.14, 0.053, ivory, 0.029);
      s.beam(-j * 0.164, 1.415, -0.111, -j * 0.154, 1.418, 0.095, 0.05, wool, 0.032);
      s.beam(-j * 0.155, 1.414, 0.091, j * 0.159, 1.017, 0.149, 0.05, wool, 0.026);
    }
    const edge = officer || colour ? brass : drum ? gilt : red;
    s.box(j * 0.222, 1.417, 0, 0.1, 0.036, 0.192, edge, -j * 0.171);
    if (officer || f === 'guard' || f === 'fallenGuard' || drum) {
      for (let k = -2; k <= 2; k++) s.box(j * 0.267, 1.379, k * 0.037, 0.029, 0.076, 0.03, edge);
    }
    if (f === 'hussar' || f === 'kettledrum' || f === 'mountedFifer') {
      for (let i = 0; i < 8; i++) {
        const y = 1.086 + i * 0.041;
        s.beam(0, y, -0.164, j * (0.102 + 0.006 * i), y + 0.015, -0.129, 0.012, gilt);
        s.box(j * 0.057, y + 0.006, -0.158, 0.023, 0.019, 0.023, brass);
      }
    }
    if ((!mounted(f) && drum) || officer)
      for (let i = 0; i < 4; i++) s.box(j * 0.081, 1.144 + i * 0.065, -0.146, 0.135, 0.014, 0.021, brass);
  }
  if (dead && dressedDead(f)) {
    // Uneven cloth tails, a split shoulder and a stained crossbelt
    // survive the per-company dye pass.
    for (let i = 0; i < 4; i++) {
      s.box(
        -0.14 + i * 0.089,
        0.714 - (i % 3) * 0.043,
        0.145,
        0.081,
        0.2,
        0.065,
        i === 1 ? 0x5b332b : blue,
        0.14 * i - 0.18,
      );
    }
    s.box(-0.198, 1.397, -0.103, 0.105, 0.083, 0.113, 0x562922, 0.29);
    s.box(0.101, 1.107, -0.165, 0.062, 0.122, 0.025, 0x774234, -0.58);
  }
  if (dead)
    for (let i = 0; i < 4; i++)
      s.box(0.082 - i * 0.024, 1.391 - i * 0.033, -0.158, 0.06, 0.058, 0.016, 0x643025, 0.343);
  if (!equipped || officer || mounted(f) || crew) return;
  s.box(0.09, 0.925, 0.187, 0.229, 0.156, 0.114, strap, 0.114);
  s.box(0.097, 0.95, 0.241, 0.209, 0.081, 0.039, leather, 0.12);
  s.box(0, 1.187, 0.206, 0.386, 0.338, 0.185, leather);
  s.box(0, 1.227, 0.265, 0.39, 0.203, 0.092, 0x75462a);
  s.box(0, 1.146, 0.317, 0.365, 0.023, 0.013, 0x4e2b20);
  s.rod([-0.238, 1.399, 0.219], [0.238, 1.399, 0.219], 0.081, 0.082, 0x9d9590, 9);
  for (const j of sides) {
    s.box(j * 0.112, 1.203, 0.314, 0.035, 0.365, 0.023, strap);
    s.box(j * 0.113, 1.117, 0.327, 0.04, 0.038, 0.012, brass);
    s.rod([j * 0.101, 1.4, 0.22], [j * 0.131, 1.4, 0.22], 0.088, 0.088, leather, 9);
    s.box(j * 0.179, 1.179, 0.204, 0.041, 0.321, 0.2, 0x57331c);
  }
}
function limbs(s: Carve, f: Figure, shirt?: number) {
  const dead = risen(f) && !dressedDead(f),
    horse = mounted(f),
    crew = f === 'crew',
    widow = f === 'widow';
  const trousers =
    f === 'hussar' ? red : dead ? (f === 'miller' ? 0x463128 : 0x514134) : crew ? 0x6b6d79 : wool;
  const sleeve = dead ? (f === 'villager' ? 0xc3af90 : f === 'miller' ? 0x685e56 : 0xb59776) : indigo;
  for (let j = 0; j < 2; j++) {
    s.tag = Joint.LeftThigh + j;
    if (!widow)
      s.profile(
        trousers,
        [
          [-0.06, 0.077, 0.078],
          [0.14, 0.087, 0.093],
          [0.72, 0.103, 0.113],
          [1.07, 0.092, 0.11],
        ],
        7,
      );
    s.tag = Joint.LeftShin + j;
    s.profile(
      dead ? shade(trousers, 0.9) : black,
      [
        [-0.082, 0.063, 0.078],
        [0.18, 0.062, 0.07],
        [0.62, 0.084, 0.097, 0.011],
        [0.92, 0.079, 0.086],
        [1.037, 0.073, 0.081],
      ],
      7,
    );
    if (!dead) {
      s.profile(
        horse ? 0x583121 : 0x383236,
        [
          [0.821, 0.082, 0.092, 0.004],
          [0.895, 0.086, 0.096, 0.004],
        ],
        7,
      );
      s.box(j === 1 ? 0.061 : -0.061, 0.866, -0.059, 0.025, 0.045, 0.024, 0xcd974e);
    }
    s.tag = Joint.LeftFoot + j;
    s.profile(
      shoe,
      [
        [-0.079, 0.078, 0.151, -0.056],
        [-0.017, 0.08, 0.153, -0.055],
        [0.041, 0.073, 0.102, -0.018],
        [0.069, 0.06, 0.065],
      ],
      8,
    );
    s.box(0, -0.075, 0.029, 0.131, 0.042, 0.105, 0x19181f);
    s.box(0, -0.065, -0.122, 0.135, 0.036, 0.145, 0x14161d);
    s.tag = Joint.LeftSleeve + j;
    s.profile(
      shirt ?? sleeve,
      [
        [-0.129, 0.061, 0.07],
        [0.059, 0.092, 0.095],
        [0.46, 0.078, 0.081],
        [1.098, 0.067, 0.069],
      ],
      7,
    );
    if (f === 'brute') s.box(0, 0.73, 0, 0.143, 0.19, 0.15, 0x625e45);
    s.tag = Joint.LeftCuff + j;
    s.profile(
      shirt ? cheek : dead ? 0x9d8062 : navy,
      [
        [-0.071, 0.066, 0.069],
        [0.245, 0.069, 0.075],
        [0.882, 0.053, 0.061],
      ],
      7,
    );
    if (shirt)
      s.profile(
        shirt,
        [
          [-0.07, 0.08, 0.08],
          [0.24, 0.079, 0.081],
        ],
        7,
      );
    else if (!dead) {
      s.profile(
        red,
        [
          [0.597, 0.065, 0.071],
          [0.915, 0.059, 0.065],
        ],
        7,
      );
      s.profile(
        f === 'drum' ? brass : ivory,
        [
          [0.887, 0.06, 0.065],
          [0.952, 0.054, 0.059],
        ],
        7,
      );
      s.box(j ? 0.055 : -0.055, 0.716, 0.01, 0.02, 0.05, 0.018, gilt);
    }
    s.tag = Joint.LeftHand + j;
    s.oval(0, 0, 0, 0.051, dead ? 0.061 : 0.055, dead ? 0.088 : 0.069, dead ? 0xae8c70 : cheek, 6);
    s.box(j ? -0.039 : 0.039, 0.019, -0.011, 0.032, 0.056, 0.051, dead ? olive : skin);
    if (dead)
      for (let k = 0; k < 3; k++)
        s.beam(0.03 * (k - 1), 0, -0.046, 0.045 * (k - 1), -0.057, -0.119, 0.024, 0x9d7f67);
  }
}

function prop(s: Carve, f: Figure) {
  s.tag = Joint.Prop;
  if (f === 'kettledrum') {
    // Two spun bowls sit ahead of the saddle. Clips, skins and mallets
    // ride with different joints so the blows still land at the gallop.
    for (let i = 0; i < 2; i++) {
      const side = sides[i],
        x = side * 0.535,
        z = -0.526;
      s.tag = Joint.Root;
      s.beam(0.24 * side, 1.514, -0.23, x, 1.5, z, 0.065, leather);
      s.profile(
        0xb1582b,
        [
          [1.32, 0.071, 0.071, z, x],
          [1.385, 0.165, 0.165, z, x],
          [1.536, 0.232, 0.232, z, x],
          [1.648, 0.225, 0.225, z, x],
        ],
        10,
      );
      s.profile(
        gilt,
        [
          [1.535, 0.233, 0.233, z, x],
          [1.56, 0.235, 0.235, z, x],
        ],
        10,
      );
      s.profile(
        0x213868,
        [
          [1.558, 0.234, 0.234, z, x],
          [1.646, 0.236, 0.236, z, x],
        ],
        10,
      );
      s.profile(
        brass,
        [
          [1.64, 0.248, 0.248, z, x],
          [1.671, 0.248, 0.248, z, x],
        ],
        10,
      );
      s.profile(
        ivory,
        [
          [1.668, 0.219, 0.219, z, x],
          [1.677, 0.219, 0.219, z, x],
        ],
        10,
      );
      for (let k = 0; k < 10; k++) {
        const a = (Math.PI * k) / 5;
        s.box(x + 0.235 * Math.cos(a), 1.602, z + 0.235 * Math.sin(a), 0.02, 0.108, 0.02, gilt);
      }
      s.tag = Joint.LeftHand + i;
      s.rod([0, 0.039, 0.08], [side * 0.067, -0.099, -0.213], 0.018, 0.013, leather, 6);
      s.oval(side * 0.067, -0.1, -0.216, 0.041, 0.038, 0.041, ivory, 7);
    }
  } else if (f === 'mountedMedic' || f === 'mountedSapper') {
    s.tag = Joint.Root;
    for (const side of sides) {
      const x = side * 0.407;
      s.box(x, 1.337, 0.472, 0.208, 0.32, 0.428, leather);
      s.box(x, 1.434, 0.472, 0.23, 0.162, 0.468, 0x96522c);
      if (f === 'mountedMedic') {
        s.box(side * 0.53, 1.346, 0.473, 0.044, 0.271, 0.318, ivory);
        s.box(side * 0.555, 1.346, 0.473, 0.016, 0.186, 0.06, 0xc92b28);
        s.box(side * 0.555, 1.346, 0.473, 0.016, 0.06, 0.186, 0xc92b28);
      } else {
        s.box(side * 0.54, 1.375, 0.476, 0.035, 0.283, 0.228, 0x423231);
        s.rod([x, 1.48, 0.649], [x, 1.935, 0.69], 0.024, 0.022, 0xc88b4c, 6);
        s.box(x, 1.865, 0.703, 0.057, 0.136, 0.205, 0x7e879c);
        s.box(x, 1.595, 0.507, 0.19, 0.142, 0.22, 0xdec092);
      }
    }
    if (f === 'mountedMedic') {
      s.tag = Joint.LeftSleeve;
      s.box(0, 0.509, 0, 0.184, 0.329, 0.193, ivory);
      s.box(-0.098, 0.509, 0, 0.019, 0.235, 0.04, 0xc92b28);
      s.box(-0.098, 0.509, 0, 0.019, 0.079, 0.135, 0xc92b28);
    }
  } else if (f === 'drum' || f === 'fallenDrum') {
    s.profile(
      0xc68329,
      [
        [-0.172, 0.221, 0.221],
        [0.176, 0.22, 0.22],
      ],
      12,
    );
    for (const j of sides)
      s.profile(
        red,
        [
          [j * 0.174 - 0.021, 0.24, 0.24],
          [j * 0.174 + 0.022, 0.24, 0.24],
        ],
        12,
      );
    s.profile(
      ivory,
      [
        [0.187, 0.225, 0.225],
        [0.209, 0.225, 0.225],
      ],
      12,
    );
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        b = ((i + 1) * Math.PI) / 8,
        h = i % 2 ? 0.158 : -0.158;
      s.beam(
        Math.cos(a) * 0.224,
        h,
        Math.sin(a) * 0.224,
        Math.cos(b) * 0.224,
        -h,
        Math.sin(b) * 0.224,
        0.017,
        ivory,
      );
      // Leather tension slides cinch the ropes and brass pins secure the hoops.
      if (h > 0) {
        s.box(Math.cos(a) * .23, .079, Math.sin(a) * .23, .033, .063, .04, strap, 0, 0, -a);
        s.box(Math.cos(a) * .24, .172, Math.sin(a) * .24, .023, .027, .026, gilt);
      }
    }
    for (const y of [-.15, .142]) s.profile(brass, [[y, .23, .23],[y+.016, .23, .23]], 12);
    for (let j = 0; j < 2; j++) {
      s.tag = Joint.LeftHand + j;
      const x = j ? -.134 : .134;
      s.rod([-x * .31, 0, .087], [x, 0, -.28], .014, .009, 0x633c21, 6);
      s.rod([x * .87, 0, -.2436], [x, 0, -.28], .011, .01, 0xe8b777, 5);
      s.oval(x, 0, -.28, .016, .016, .016, leather, 5);
    }
  } else if (f === 'fanion') {
    s.rod([0, -0.958, 0], [0, 1.934, 0], 0.029, 0.019, leather);
    s.tag = Joint.Cloth;
    s.box(0.373, 1.597, 0, 0.744, 0.61, 0.021, 0xc03b2f);
  } else if (flag(f)) {
    s.rod([0, -0.958, 0], [0, 2.415, 0], 0.029, 0.019, leather, 7);
    s.box(0, 2.427, 0, 0.123, 0.11, 0.092, brass);
    s.box(0, 2.537, 0, 0.1, 0.137, 0.068, gilt, -0.12);
    for (const j of sides) {
      s.beam(0, 2.5, 0, j * 0.166, 2.58, 0, 0.073, brass, 0.041);
      s.beam(0, 2.538, 0, j * 0.162, 2.623, 0, 0.032, gilt);
      s.beam(0, 2.352, 0, j * 0.128, 1.732, 0.093, 0.038, j === 1 ? navy : red);
    }
    s.tag = Joint.Cloth;
    const corner = (x: number, y: number): V => [x, y, Math.sin(x * 5.8 + (y - 1.23) * 0.5) * x * 0.052];
    for (let k = 0; k < 27; k++) {
      const x = k * 0.061;
      for (let i = -1; i <= 12; i++) {
        const y = 1.191 + Math.max(0, i) * 0.095 - (i < 0 ? 0.024 : 0);
        const v = i === 12 || i === -1 ? y + 0.024 : y + 0.095;
        s.quad(
          [corner(x, y), corner(x + 0.061, y), corner(x + 0.061, v), corner(x, v)],
          i < 0 || i === 12 ? gilt : k < 9 ? 0x214593 : k < 18 ? ivory : 0xd42e24,
        );
      }
    }
    // Six small battle streamers and a swallowtail on the reverse side of
    // the same pole. Cloth slots keep the formation in a single batch.
    for (let i = 0; i < 6; i++) {
      s.tag = Joint.Cloth + 32 * (30 + i);
      const x = 0.16 + i * 0.234;
      s.box(x, 1.1, 0, 0.152, 0.29, 0.036, gilt);
      s.box(x, 1.1, 0, 0.1, 0.225, 0.05, i % 2 ? 0xbf291c : 0x173478);
    }
    for (let stripe = 0; stripe < 3; stripe++) {
      const left = -0.363 * stripe,
        right = left - 0.366;
      s.tag = Joint.Cloth + 32 * (36 + stripe);
      const notch = stripe === 2 ? 0.26 : 0;
      for (const sign of sides)
        s.quad(
          [
            [left, 1.97, 0],
            [right, 1.97, 0],
            [right + notch, 1.97 + sign * 0.31, 0],
            [left, 1.97 + sign * 0.31, 0],
          ],
          ivory,
        );
    }
    s.tag = Joint.Cloth + 32 * 39;
    for (const sign of sides) s.beam(0, 1.97 + 0.31 * sign, 0, -0.844, 1.97 + 0.31 * sign, 0, 0.029, gilt);
    for (let row = 0; row < 9; row++)
      for (let i = 0; i < 9; i++) {
        const mask = embroideryMask(i, row);
        if (!mask) continue;
        s.tag = Joint.Cloth + 32 * (64 + mask);
        const x = 0.41 + 0.091 * i,
          y = 1.354 + 0.091 * (8 - row);
        for (const facing of sides) {
          const v = (u: number, w: number): V => {
            const a = corner(u, w);
            a[2] += 0.01 * facing;
            return a;
          };
          s.quad([v(x, y), v(x + 0.092, y), v(x + 0.092, y + 0.092), v(x, y + 0.092)], gilt);
        }
      }
  } else if (f === 'fifer' || f === 'mountedFifer') {
    s.rod([-0.436, 0, 0], [0.09, 0, 0], 0.021, 0.017, 0xe9b354);
    for (const x of [-0.424, -0.391, -0.271, -0.125, 0.065])
      s.rod([x, 0, 0], [x + 0.013, 0, 0], 0.023, 0.022, gilt);
    s.rod([-0.433, 0, 0], [-0.437, 0, 0], 0.013, 0.013, black);
    s.rod([-0.342, 0, 0], [-0.316, 0, 0], 0.021, 0.021, black);
  } else if (f === 'medic' || f === 'fallenMedic') {
    s.tag = Joint.Coat;
    s.box(0.196, 1.053, -0.181, 0.269, 0.195, 0.156, ivory);
    s.box(0.196, 1.053, -0.267, 0.143, 0.04, 0.02, 0xc92b28);
    s.box(0.196, 1.053, -0.267, 0.04, 0.145, 0.02, 0xc92b28);
    s.tag = Joint.LeftSleeve;
    s.box(0, 0.55, 0, 0.169, 0.313, 0.184, ivory);
    s.box(-0.092, 0.55, 0, 0.023, 0.184, 0.037, 0xc92b28);
    s.box(-0.092, 0.55, 0, 0.023, 0.069, 0.102, 0xc92b28);
  } else if (f === 'torch') {
    s.rod([0, -0.36, 0], [0, 0.7, 0], 0.032, 0.024, leather);
    s.rod([0, 0.53, 0], [0, 0.71, 0], 0.057, 0.079, black);
    s.rod([0, 0.63, 0], [0, 0.66, 0], 0.078, 0.08, brass);
    s.rod([0, 0.7, 0], [-0.035, 0.93, -0.03], 0.09, 0.01, 0xff630c);
    s.rod([0.04, 0.72, 0], [0.073, 0.87, 0.034], 0.062, 0.006, 0xffe074);
    s.tag = Joint.LeftSleeve;
    s.box(0, 0.57, 0, 0.17, 0.135, 0.19, 0xdc6016);
  } else if (f === 'sapper') {
    s.rod([0, -0.438, 0], [0, 0.662, 0], 0.028, 0.022, leather);
    s.box(0, 0.59, -0.031, 0.069, 0.134, 0.247, 0x434353);
    s.box(0, 0.59, -0.146, 0.047, 0.188, 0.092, 0x7c848d);
    s.box(0, 0.59, -0.206, 0.026, 0.233, 0.043, 0xd9e0e2);
    s.rod([0, .444, 0], [0, .513, 0], .031, .031, brass);
    s.tag = Joint.Coat;
    s.box(0, 0.879, -0.161, 0.359, 0.49, 0.057, 0xba9057);
  } else if (f === 'cranker') {
    s.rod([0, 0, -.49], [0, 0, 0], .031, .031, 0x454451);
    s.rod([0, 0, 0], [0, .15, 0], .026, .025, brass);
    s.rod([0, .15, 0], [0, .15, .17], .032, .032, leather);
  } else if (f === 'feeder') {
    s.box(0, 0, 0, .29, .32, .16, 0x654a29);
    for (const x of [-.11, 0, .11]) s.box(x, 0, 0, .033, .33, .172, brass);
  } else if (f === 'porter') {
    s.box(0, 0, 0, 0.369, 0.237, 0.31, 0x614027);
    for (const j of sides) s.box(0.11 * j, 0, 0, 0.036, 0.245, 0.32, 0xbb8b50);
    s.box(0, 0.122, 0, 0.39, 0.032, 0.319, 0x845035);
  } else if (f === 'crew') {
    s.rod([0, -0.58, 0], [0, 1.04, 0], 0.021, 0.021, leather);
    s.rod([0, 0.962, 0], [0, 1.128, 0], 0.066, 0.063, black);
  } else if (f === 'hussar' || f === 'cuirassier' || f === 'officer' || f === 'rider') {
    s.tag = Joint.LeftHand;
    s.rod([0, -0.118, 0.021], [0, 0.116, -0.043], 0.022, 0.017, brass);
    s.rod([-0.029, 0.098, -0.071], [0.027, 0.157, 0.092], 0.016, 0.017, gilt);
    s.rod([0, 0.122, -0.044], [0, 0.625, -0.204], 0.023, 0.019, 0xd2dae6);
    s.rod([0, 0.625, -0.204], [0, 0.947, -0.254], 0.019, 0.001, 0xfff3db);
  } else if (f === 'fallenMusket' || (!risen(f) && !mounted(f))) {
    longarm(s);
  }
}

// Optional layers share the joints of the cloth under them. Upper tag bits
// are stripped into a material attribute before the rig reaches the GPU.
export function additions(s: Carve, f: Figure, simple = false) {
  if (risen(f) || gun(f)) return;
  if(!simple){
    // The ribbon sits outside the cuirass. Use the same rig while aiming
    // and on horseback so the medal stays fastened to the coat.
    s.tag=Joint.Coat+32*40;
    s.box(.114,1.359,-.196,.067,.085,.026,0xc83121);
    s.box(.114,1.357,-.211,.017,.084,.011,0xffe5b2);
    s.box(.114,1.295,-.216,.079,.079,.029,gilt,.785);
    s.box(.114,1.295,-.234,.04,.04,.012,brass,.785);
    s.tag=Joint.Head+32*41;
    s.beam(.074,.156,-.106,.039,.083,-.136,.012,0x843627);
  }
  s.tag = Joint.Coat + 32 * 11;
  if (f !== 'cuirassier') {
    s.profile(
      0x9ca9bc,
      [
        [1.021, 0.192, 0.179, -0.008],
        [1.283, 0.239, 0.199, -0.017],
        [1.417, 0.229, 0.16],
      ],
      simple ? 5 : 9,
    );
    s.tag = Joint.Coat + 32 * 12;
    s.beam(0, 1.026, -0.19, 0, 1.283, -0.222, 0.025, gilt);
    for (const j of sides) s.beam(0.144 * j, 1.42, -0.123, 0.12 * j, 1.314, -0.192, 0.034, gilt);
  }
  s.tag = Joint.Coat + 32 * 13;
  const back = mounted(f) ? 0.17 : 0.315;
  for (let i = -2; i <= 2; i++) {
    const corner = (x: number, y: number): V => [
      x * (0.099 + (1.41 - y) * 0.015),
      y,
      back + 0.075 * (1.44 - y) + 0.024 * Math.sin(x * 2.6),
    ];
    s.quad(
      [corner(i - 0.51, 1.429), corner(i + 0.51, 1.429), corner(i + 0.51, 0.683), corner(i - 0.51, 0.683)],
      i % 2 ? 0xdbdbdb : 0xffffff,
    );
  }
  const stripe = f === 'sergeant' ? 0 : 32 * 15;
  for (let i = 0; i < 2; i++) {
    s.tag = Joint.LeftShin + i + 32 * 14;
    s.box(0, 0.788, 0, 0.157, 0.12, 0.17, brass);
    s.tag = Joint.LeftSleeve + i + stripe;
    for (const y of [0.35, 0.55]) s.box(0, y, 0, 0.197, 0.097, 0.191, gilt, 0.13);
    if (!simple) {
      // The same baked poses serve privates and NCOs. Slot 15 is only
      // visible when this individual has earned the braid.
      const side = sides[i];
      s.tag = Joint.Coat + stripe;
      s.box(side * 0.239, 1.442, 0, 0.128, 0.047, 0.198, gilt, -side * 0.14);
      for (let j = -1; j <= 1; j++) s.box(side * 0.293, 1.372, j * 0.062, 0.035, 0.12, 0.042, brass);
      s.tag = Joint.Hat + stripe;
      s.beam(side * 0.139, 0.344, -0.084, 0, 0.287, -0.19, 0.026, gilt);
      s.beam(side * 0.14, 0.352, -0.084, side * 0.135, 0.353, 0.1, 0.027, gilt);
      s.beam(side * 0.133, 0.353, 0.097, 0, 0.345, 0.176, 0.025, brass);
    }
  }
}
export function infantry(f: Figure, equipped = true, camp = false, shirt?: number) {
  const s = new Carve();
  coat(s, f, equipped, camp && f !== 'sergeant');
  face(s, f, camp);
  limbs(s, f, shirt);
  if (equipped || f === 'medic') prop(s, f);
  if (equipped) {
    additions(s, f);
    appointment(s, f);
  }
  return s;
}
function mount(s: Carve) {
  s.tag = Joint.Root;
  const bay = 0x89462a,
    highlight = 0xa55b30,
    mane = 0x332121;
  // The shoulder, barrel and haunch have independent cross sections.
  s.rod([0, 1.152, -0.566], [0, 1.139, 0.581], 0.335, 0.361, bay, 12, 1.193);
  for (const j of sides) {
    s.tag = Joint.Root;
    s.oval(0, 1.213, j * 0.502, 0.377, 0.419, 0.375, bay, 10);
    for (const k of sides) {
      s.tag = Joint.NearFore + (j + 1) + (k + 1) / 2;
      const x = 0.207 * j,
        z = 0.537 * k;
      s.rod([x, 1.212, z], [x, 0.718, z + 0.117 * k], 0.164, 0.089, bay, 9, 1.21);
      s.rod([x, 0.854, z + 0.088 * k], [x, 0.574, z + 0.144 * k], 0.105, 0.072, 0x763c27, 8);
      s.tag = Joint.NearForeShin + (j + 1) + (k + 1) / 2;
      s.rod([x, 0.646, z + 0.142 * k], [x, 0.22, z + 0.068 * k], 0.069, 0.049, mane);
      s.oval(x, 0.226, z + 0.069 * k, 0.059, 0.068, 0.072, mane);
      s.rod(
        [x, 0.226, z + 0.065 * k],
        [x, 0.089, z + 0.059 * k - 0.04],
        0.049,
        0.063,
        j === k ? 0xe0c496 : mane,
      );
      s.rod(
        [x, 0.013, z + 0.062 * k - 0.056],
        [x, 0.113, z + 0.067 * k - 0.049],
        0.092,
        0.073,
        shoe,
        7,
        1.18,
      );
    }
  }
  s.tag = Joint.Tail;
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.038;
    s.rod([x, 1.493, 0.729], [x, 1.033, 0.957], 0.069, 0.084, mane, 6);
    s.rod([x, 1.099, 0.951], [x, 0.294 + i * 0.074, 1.066], 0.084, 0.031, i === 1 ? hair : mane, 6);
  }
  s.tag = Joint.Neck;
  s.rod([0, 1.329, -0.437], [0, 2.035, -0.897], 0.324, 0.147, bay, 11, 1.288);
  s.rod([0, 1.527, -0.273], [0, 2.153, -0.773], 0.113, 0.089, mane, 8, 1.39);
  s.rod([0, 2.123, -0.893], [0, 1.722, -1.328], 0.191, 0.113, bay, 10, 1.07);
  s.oval(0, 1.731, -1.327, 0.135, 0.14, 0.147, 0x573326);
  s.beam(0, 2.112, -1.061, 0, 1.813, -1.388, 0.044, ivory);
  for (const j of sides) {
    s.rod([0.088 * j, 2.14, -0.9], [0.141 * j, 2.366, -0.831], 0.069, 0.008, bay);
    s.rod([0.093 * j, 2.19, -0.923], [0.14 * j, 2.354, -0.854], 0.031, 0.008, mane);
    s.oval(0.152 * j, 2.003, -1.075, 0.026, 0.032, 0.036, black);
    s.oval(0.109 * j, 1.75, -1.395, 0.025, 0.025, 0.035, mane);
    s.beam(0.156 * j, 2.139, -0.962, 0.161 * j, 1.848, -1.299, 0.031, leather);
    s.beam(0.153 * j, 2.132, -0.939, 0.19 * j, 1.921, -0.81, 0.045, leather);
    s.oval(0.164 * j, 1.849, -1.282, 0.039, 0.042, 0.043, brass, 5);
    s.beam(0.161 * j, 1.84, -1.288, 0.203 * j, 1.704, -0.741, 0.021, strap);
    s.beam(0.203 * j, 1.704, -0.741, 0.111 * j, 1.941, -0.359, 0.019, leather);
  }
  s.rod([0, 1.824, -1.23], [0, 1.857, -1.19], 0.155, 0.159, strap, 9, 1.033);
  s.tag = Joint.Root;
  s.box(0, 1.548, 0.106, 0.605, 0.07, 0.787, navy);
  for (const j of sides) {
    s.box(0.337 * j, 1.322, 0.14, 0.063, 0.404, 0.751, navy, 0.243 * j);
    s.box(0.381 * j, 1.12, 0.134, 0.044, 0.047, 0.758, brass);
    s.box(0.348 * j, 1.307, 0.508, 0.073, 0.442, 0.044, brass, 0.244 * j);
    s.box(0.389 * j, 1.24, 0.387, 0.036, 0.104, 0.109, brass, 0, 0.765);
    s.oval(0.245 * j, 1.531, 0.439, 0.119, 0.107, 0.176, leather);
    s.box(0.251 * j, 1.588, 0.437, 0.213, 0.053, 0.053, highlight);
  }
  s.box(0, 1.604, 0.036, 0.508, 0.103, 0.441, leather);
}

export function carriage(s: Carve, rotary = false, simple = false) {
  const wood = 0x586045,
    iron = 0x332d2b;
  s.tag = Joint.Root;
  s.box(0, 0.658, 0, 1.674, 0.159, 0.169, wood);
  for (const j of sides) {
    const x = 0.759 * j;
    s.tag = j === -1 ? Joint.NearWheel : Joint.OffWheel;
    const ring = (r: number, a: number): V => [x, 0.679 + r * Math.sin(a), r * Math.cos(a)];
    const steps = simple ? 10 : 24;
    for (let k = 0; k < steps; k++) {
      const a = (2 * Math.PI * k) / steps,
        b = (2 * Math.PI * (k + 1)) / steps;
      s.beam(...ring(0.602, a), ...ring(0.602, b + 0.018), 0.108, 0x946033, 0.092);
      s.beam(...ring(0.663, a), ...ring(0.663, b + 0.013), 0.124, iron, 0.052);
      if (k % 2 === 0) s.rod([x, 0.679, 0], ring(0.619, a), 0.034, 0.021, 0xba8541);
    }
    s.rod([j * 0.59, 0.679, 0], [j * 0.885, 0.679, 0], 0.114, 0.103, 0x8d5631);
    s.rod([j * 0.869, 0.679, 0], [j * 0.947, 0.679, 0], 0.09, 0.067, iron);
    s.tag = Joint.Root;
    s.beam(j * 0.195, 0.806, -0.39, j * 0.19, 0.147, 1.954, 0.138, wood, 0.241);
    s.box(j * 0.196, 0.86, -0.063, 0.153, 0.272, 0.811, wood);
    s.box(j * 0.2, 0.943, -0.142, 0.16, 0.107, 0.12, iron);
    for (let i = 0; i < 4; i++)
      s.box(j * 0.264, 0.792 - i * 0.16, 0.073 + i * 0.55, 0.036, 0.053, 0.052, iron);
  }
  s.box(0, 0.135, 1.918, 0.55, 0.213, 0.225, iron);
  s.box(0, 0.492, 0.728, 0.394, 0.215, 0.353, wood);
  for (let i = 0; i < 5; i++) {
    s.tag = Joint.Root + 32 * [16, 16, 17, 18, 19][i];
    for (const side of sides)
      s.box(0.288 * side, 0.825 - 0.09 * i, 0.04 + 0.299 * i, 0.046, 0.103, 0.102, gilt, 0.08);
  }
  s.tag = Joint.Barrel;
  if (rotary) {
    s.rod([0, 1.094, 0.372], [0, 1.094, -0.293], 0.228, 0.192, 0xc98a32, 10);
    for (let k = 0; k < 7; k++) {
      const x = 0.126 * Math.sin((k * 2 * Math.PI) / 7),
        y = 1.094 + 0.126 * Math.cos((k * 2 * Math.PI) / 7);
      s.rod([x, y, -0.26], [x, y, -1.187], 0.049, 0.043, 0x454451, 6);
    }
    for (const z of [-0.367, -1.054]) s.rod([0, 1.094, z], [0, 1.094, z + 0.066], 0.186, 0.186, brass, 10);
    s.tag = Joint.Root;
    s.box(0, 1.474, 0.01, 0.238, 0.49, 0.218, 0x554028);
    s.box(0, 1.69, 0.01, 0.265, 0.079, 0.236, gilt);
    return;
  }
  s.rod([0, 1.05, 0.493], [0, 1.127, -1.46], 0.18, 0.103, 0xac6b21, 12);
  for (const z of [0.491, 0.38, -0.034, -1.318, -1.475]) {
    const y = 1.072 - 0.04 * z,
      r = z > 0 ? 0.201 : z < -0.9 ? 0.142 : 0.176;
    s.rod([0, y, z + 0.021], [0, y, z - 0.031], r, r, gilt, 12);
  }
  s.rod([0, 1.131, -1.49], [0, 1.131, -1.511], 0.077, 0.077, iron, 12);
  s.oval(0, 1.064, 0.592, 0.094, 0.089, 0.117, brass);
}
function follower(f: Figure) {
  const s = new Carve();
  const dress = f === 'laundress', hat = f === 'carter';
  const cloth = dress ? 0x437c79 : hat ? 0x84462a : 0x9c6145;
  const linen = 0xe8d7ad;
  limbs(s, f, linen);
  s.tag = Joint.Coat;
  s.profile(cloth, [[.81,.2,.156],[1.01,.167,.126],[1.34,.23,.155],[1.42,.21,.125],[1.46,.1,.09]]);
  s.profile(skin, [[1.41,.08,.09],[1.55,.076,.079]]);
  if (dress) s.profile(0x33595e, [[.26,.31,.34],[.76,.239,.21],[1.03,.17,.137]], 12);
  if (!hat) {
    s.box(0,1.19,-.154,.24,.38,.044,linen);
    s.box(0,.84,-.212,.32,.46,.046,linen,0,.24);
    s.box(0,1.04,0,.372,.066,.298,linen);
  } else {
    for (let i=0;i<4;i++) s.box(.035,1.12+i*.074,-.151,.026,.026,.024,brass);
    s.box(0,.978,0,.372,.09,.298,leather);
    s.box(-.18,.905,-.102,.146,.182,.104,0x553519);
  }
  s.box(0,1.423,-.015,.27,.085,.237,hat ? 0xa42e21 : cloth);
  face(s, f, true);
  if (hat) {
    s.profile(0x593922, [[.198,.24,.229],[.217,.24,.229],[.22,.144,.142],[.353,.115,.119]], 12);
    s.profile(0xc48a47, [[.22,.15,.15],[.259,.142,.142]],12);
  } else {
    s.oval(0,.233,.027,.146,.107,.148,linen,10);
    s.oval(0,.178,.127,.128,.102,.084,linen,8);
    s.box(0,.207,-.016,.276,.043,.278, dress ? linen : cloth);
  }
  return s.geometry();
}
export function makeFigure(f: Figure) {
  if (civilian(f)) return follower(f);
  const s = f === 'looseColour' || gun(f) || f === 'bay' || f === 'grey' ? new Carve() : infantry(f);
  if (f === 'looseColour') prop(s, 'colour');
  if (gun(f)) carriage(s, f === 'rotary');
  if (mounted(f)) mount(s);
  const out = s.geometry();
  const dye = liveries[f] ?? (f.startsWith('fallen') ? liveries.fallen : undefined);
  if (dye) {
    const c = out.getAttribute('color').array;
    for (let i = 0; i < c.length; i += 3) {
      const next = dye[c[i] * 65536 + c[i + 1] * 256 + c[i + 2]];
      if (next !== undefined) {
        c[i] = next >> 16;
        c[i + 1] = (next >> 8) & 255;
        c[i + 2] = next & 255;
      }
    }
  }
  markCloth(out, f);
  return out;
}

// Broad colours for identification at game zoom. These are visual studies,
// not a uniform plate for a particular company or date.
const liveries: Partial<Record<Figure, Record<number, number>>> = {
  light: { [red]: 0x478534, [scarlet]: 0x63a33c },
  british: { [navy]: 0xaa3020, [indigo]: 0xc43c2a, [red]: 0x232f56, [scarlet]: ivory },
  austrian: { [navy]: 0xeee2c5, [indigo]: 0xdacbab, [red]: 0xd09b31, [scarlet]: brass },
  prussian: { [navy]: 0x233355, [indigo]: 0x243756, [wool]: 0x53565e, [scarlet]: ivory },
  russian: { [navy]: 0x1a4939, [indigo]: 0x245140, [scarlet]: 0x23231d },
  hussar: { [navy]: 0x213868, [indigo]: 0x213868, [scarlet]: 0xf0c046 },
  cuirassier: { 0x89462a: 0x51362a, 0xa55b30: 0x684635 },
  grey: { 0x89462a: 0xb8aa92, 0xa55b30: 0xe1d6c7 },
  fallen: {
    [navy]: 0x40455a,
    [indigo]: 0x374355,
    [red]: 0x953e27,
    [ivory]: 0xb7a47e,
    [wool]: 0x947f60,
    [cheek]: 0xa49680,
  },
  armoured: { 0xa5abb6: 0x766c65, [red]: 0x792819, [wool]: 0x926e53, [cheek]: 0xa49680 },
};
