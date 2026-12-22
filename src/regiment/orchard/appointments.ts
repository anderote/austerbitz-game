import { sides, type Carve, type V } from './carve';
import { Joint } from './joints';
import type { Figure } from './figures';

// Appointments must read from above and from behind the line. Waxed wool,
// plumes and metal fittings keep their colours under the company's dye.
const bone = 0xfff3d5,
  gold = 0xffda70,
  bronze = 0xd39026,
  crimson = 0xbe2026,
  cord = 0xffeb9b,
  leather = 0x58321f,
  black = 0x211c23,
  blue = 0x213868,
  facing = 0xed4024;

function plume(s: Carve, x: number, y: number, z: number, foot: number, tip: number, height: number) {
  s.tag = Joint.Hat;
  s.profile(
    foot,
    [
      [y, 0.023, 0.021, z, x],
      [y + 0.094, 0.066, 0.058, z + 0.01, x - 0.016],
      [y + 0.16, 0.063, 0.071, z + 0.025, x - 0.024],
    ],
    7,
  );
  s.profile(
    tip,
    [
      [y + 0.129, 0.064, 0.066, z + 0.016, x - 0.02],
      [y + height * 0.79, 0.072, 0.089, z + 0.054, x - 0.03],
      [y + height, 0.034, 0.038, z + 0.094, x - 0.03],
    ],
    7,
  );
  s.rod(
    [x - 0.02, y + height * 0.73, z + 0.088],
    [x - 0.035, y + height - 0.036, z + 0.184],
    0.063,
    0.012,
    tip,
    6,
  );
}

function scabbard(s: Carve, sword: boolean) {
  s.tag = Joint.Coat;
  const hip: V = [0.226, 0.937, 0.036],
    end: V = [0.262, 0.328, 0.451];
  s.beam(0.164, 1.015, -0.086, ...hip, 0.038, leather);
  s.beam(0.152, 1.021, 0.105, 0.238, 0.769, 0.155, 0.036, leather);
  s.rod(hip, end, 0.032, 0.024, black, 6, 0.75);
  s.rod(hip, [0.23, 0.847, 0.1], 0.035, 0.034, bronze, 6, 0.8);
  s.rod([0.258, 0.405, 0.395], end, 0.031, 0.022, bronze, 6, 0.8);
  if (sword) {
    s.rod(hip, [0.219, 1.082, -0.068], 0.021, 0.018, leather, 6);
    s.rod([0.218, 1.082, -0.068], [0.215, 1.109, -0.089], 0.031, 0.029, gold, 6);
    s.beam(0.228, 0.902, -0.043, 0.23, 1.048, 0.095, 0.029, bronze);
  }
}

function command(s: Carve, mounted: boolean) {
  plume(s, -0.124, 0.312, -0.07, facing, bone, 0.385);
  // Cockade, gilt loop and tassels on the two points of the bicorne.
  s.tag = Joint.Hat;
  s.rod([-0.117, 0.297, -0.117], [-0.117, 0.297, -0.145], 0.057, 0.057, crimson, 10);
  s.rod([-0.117, 0.297, -0.145], [-0.117, 0.297, -0.153], 0.041, 0.041, bone, 9);
  s.rod([-0.117, 0.297, -0.153], [-0.117, 0.297, -0.163], 0.026, 0.026, 0x163f98, 8);
  s.beam(-0.123, 0.357, -0.091, -0.061, 0.207, -0.154, 0.022, gold);
  for (const j of sides) {
    s.rod([j * 0.306, 0.235, 0], [j * 0.314, 0.167, 0], 0.013, 0.03, bronze, 6);
    s.tag = Joint.Coat;
    if (!mounted) {
      s.box(j * 0.092, 0.796, 0.131, 0.185, 0.522, 0.115, blue, -j * 0.11, 0.176);
      s.beam(j * 0.036, 0.587, 0.234, j * 0.17, 0.849, 0.197, 0.056, crimson, 0.021);
      s.box(j * 0.082, 0.602, 0.238, 0.041, 0.045, 0.021, gold, 0.78);
    }
    s.beam(j * 0.12, 1.434, -0.048, j * 0.055, 1.347, -0.185, 0.02, gold);
    s.box(j * 0.225, 1.43, 0, 0.158, 0.05, 0.212, bronze, -j * 0.06);
    s.rod([j * 0.289, 1.345, -0.105], [j * 0.289, 1.345, 0.098], 0.035, 0.035, bronze);
    for (let i = -3; i <= 3; i++)
      s.beam(j * 0.284, 1.425, i * 0.03, j * 0.311, 1.305, i * 0.034, 0.022, i % 2 ? gold : bronze);
    s.tag = Joint.LeftCuff + Number(j === 1);
    for (const y of [0.44, 0.56])
      s.profile(
        gold,
        [
          [y, 0.071, 0.077],
          [y + 0.068, 0.071, 0.077],
        ],
        7,
      );
    s.tag = Joint.Hat;
  }
  s.tag = Joint.Coat;
  s.profile(
    bronze,
    [
      [1.31, 0.052, 0.009, -0.178],
      [1.355, 0.099, 0.021, -0.166],
      [1.394, 0.083, 0.022, -0.15],
    ],
    8,
  );
  s.box(0, 1.353, -0.19, 0.069, 0.027, 0.013, gold);
  s.profile(
    crimson,
    [
      [0.964, 0.19, 0.161, 0.007],
      [1.022, 0.193, 0.167, 0.007],
      [1.067, 0.183, 0.154, 0.007],
    ],
    10,
  );
  for (const y of [0.98, 1.044])
    s.profile(
      gold,
      [
        [y, 0.195, 0.171, 0.007],
        [y + 0.011, 0.195, 0.171, 0.007],
      ],
      10,
    );
  for (const j of sides) {
    s.beam(0.143, 1.047, 0.114, 0.156 + j * 0.045, 0.772, 0.242, 0.062, crimson, 0.036);
    s.box(0.156 + j * 0.045, 0.748, 0.25, 0.06, 0.068, 0.037, gold);
  }
  if (!mounted) scabbard(s, false);
  // The bow and sword knot turn with the hand, including sabre cuts.
  s.tag = Joint.LeftHand;
  s.beam(0, -0.095, 0.031, 0, -0.047, -0.088, 0.024, bronze);
  s.beam(0, -0.047, -0.088, 0, 0.122, -0.096, 0.021, gold);
  s.beam(0, -0.115, 0.031, -0.03, -0.236, 0.057, 0.016, gold);
  s.rod([-0.03, -0.224, 0.057], [-0.039, -0.302, 0.057], 0.015, 0.037, bronze, 6);
}

function band(s: Carve, flute: boolean) {
  const braid = flute ? 0x9ad8e5 : gold,
    lining = flute ? 0x267691 : 0xaa212a;
  plume(s, -0.091, 0.35, -0.12, flute ? bone : crimson, flute ? 0x52a4c2 : gold, 0.304);
  s.profile(
    braid,
    [
      [0.34, 0.158, 0.168],
      [0.372, 0.162, 0.171],
    ],
    10,
  );
  s.tag = Joint.Coat;
  for (let i = 0; i < 2; i++) {
    const j = sides[i];
    s.tag = Joint.Coat;
    s.box(0.235 * j, 1.43, 0.005, 0.147, 0.055, 0.223, lining, -j * 0.15);
    s.rod([0.284 * j, 1.384, -0.1], [0.284 * j, 1.384, 0.108], 0.044, 0.044, braid, 7);
    s.beam(0.229 * j, 1.4, 0.088, 0.14 * j, 1.31, 0.314, 0.032, cord);
    s.tag = Joint.LeftSleeve + i;
    s.profile(
      lining,
      [
        [-0.018, 0.093, 0.099],
        [0.24, 0.095, 0.098],
        [1.025, 0.073, 0.078],
      ],
      8,
    );
    for (const y of [0.145, 0.452, 0.758]) {
      const r = 0.102 - 0.021 * y;
      s.profile(
        braid,
        [
          [y, r, r],
          [y + 0.094, r, r],
        ],
        8,
      );
      for (const k of sides) s.beam(j * r, y - 0.064, k * 0.067, j * r, y + 0.158, 0, 0.017, braid);
    }
    s.tag = Joint.LeftCuff + i;
    s.profile(
      braid,
      [
        [0.36, 0.073, 0.081],
        [0.465, 0.073, 0.081],
      ],
      7,
    );
  }
  // A spare pair of sticks in a brass carriage, or a fife case, under the pack flap.
  s.tag = Joint.Coat;
  if (flute) {
    s.rod([-0.208, 0.989, 0.303], [0.13, 1.341, 0.34], 0.044, 0.044, lining);
    s.rod([0.09, 1.301, 0.337], [0.147, 1.36, 0.341], 0.051, 0.051, braid);
  } else {
    s.box(0, 1.168, 0.343, 0.186, 0.139, 0.034, bronze);
    for (const j of sides) {
      s.rod([j * 0.026, 1.017, 0.347], [j * 0.087, 1.394, 0.345], 0.011, 0.018, 0xfac97a, 5);
      s.box(j * 0.059, 1.226, 0.363, 0.048, 0.033, 0.019, cord);
    }
  }
}

export function appointment(s: Carve, f: Figure) {
  if (f === 'officer' || f === 'rider') command(s, f === 'rider');
  if (f === 'sergeant') {
    plume(s, -0.087, 0.365, -0.112, crimson, gold, 0.245);
    s.profile(
      bronze,
      [
        [0.348, 0.169, 0.174],
        [0.39, 0.171, 0.177],
      ],
      10,
    );
    s.profile(
      gold,
      [
        [0.379, 0.17, 0.177],
        [0.389, 0.172, 0.179],
      ],
      10,
    );
    scabbard(s, true);
    s.tag = Joint.Coat;
    s.box(0, 1.233, 0.323, 0.133, 0.105, 0.013, bronze, 0.785);
    s.box(0, 1.233, 0.336, 0.081, 0.062, 0.017, black, 0.785);
    s.beam(0.12, 1.394, -0.131, 0.138, 1.224, -0.162, 0.021, gold);
    s.beam(0.138, 1.224, -0.162, 0.043, 1.28, -0.183, 0.019, cord);
    s.box(0.044, 1.272, -0.19, 0.039, 0.063, 0.021, bronze, -0.27);
  }
  if (f === 'drum' || f === 'kettledrum' || f === 'fifer' || f === 'mountedFifer')
    band(s, f === 'fifer' || f === 'mountedFifer');
  if (f === 'sapper' || f === 'mountedSapper') {
    s.tag = Joint.Head;
    s.profile(
      0x47271c,
      [
        [-0.101, 0.041, 0.028, -0.154],
        [0.018, 0.087, 0.064, -0.108],
        [0.08, 0.099, 0.038, -0.105],
      ],
      8,
    );
    for (const j of sides) s.beam(j * 0.087, 0.13, -0.083, j * 0.066, -0.008, -0.128, 0.039, 0x553021);
    for (let i = 0; i < 2; i++) {
      s.tag = Joint.LeftCuff + i;
      s.profile(
        0xe3caa0,
        [
          [0.38, 0.09, 0.104],
          [0.95, 0.062, 0.07],
        ],
        7,
      );
      s.tag = Joint.LeftHand + i;
      s.oval(0, 0, 0, 0.065, 0.065, 0.078, bone, 6);
    }
    if (f === 'sapper') {
      s.tag = Joint.Coat;
      s.box(0, 0.858, -0.202, 0.374, 0.532, 0.035, 0xe6c593);
      s.box(0, 0.868, -0.224, 0.33, 0.5, 0.014, 0xc49963);
      for (const j of sides) {
        s.beam(-j * 0.076, 0.819, -0.243, j * 0.077, 0.994, -0.243, 0.02, leather);
        s.box(j * 0.077, 0.99, -0.247, 0.091, 0.045, 0.016, black, j * 0.73);
        s.box(j * 0.148, 1.071, -0.24, 0.027, 0.03, 0.011, gold);
      }
    }
  }
  if (f === 'medic') {
    s.tag = Joint.Coat;
    s.box(0, 1.189, 0.333, 0.261, 0.208, 0.048, bone);
    for (const j of sides) s.box(0, 1.189, 0.364, 0.15, 0.044, 0.016, crimson, j === 1 ? 0 : Math.PI / 2);
    s.tag = Joint.Hat;
    s.profile(
      bone,
      [
        [0.303, 0.16, 0.168],
        [0.373, 0.164, 0.172],
      ],
      10,
    );
    s.box(0, 0.335, -0.17, 0.075, 0.021, 0.01, crimson);
    s.box(0, 0.335, -0.17, 0.021, 0.08, 0.01, crimson);
  }
  if (f === 'colour' || f === 'mountedColour' || f === 'fanion') {
    plume(s, -0.09, 0.345, -0.118, 0x213676, bone, 0.289);
    s.tag = Joint.Coat;
    s.beam(-0.173, 1.434, -0.127, 0.129, 1.018, -0.185, 0.093, bronze, 0.031);
    s.beam(-0.173, 1.434, -0.149, 0.129, 1.018, -0.213, 0.051, crimson, 0.014);
    s.box(-0.012, 1.219, -0.215, 0.085, 0.084, 0.027, gold, 0.78);
  }
}
