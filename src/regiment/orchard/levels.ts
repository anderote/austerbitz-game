import { longarm } from './equipment';
import { Carve, sides } from './carve';
import { Joint, risen, dressedDead, mounted, gun, carriage, additions, makeFigure, type Figure } from './figures';
export type Detail = 'near' | 'middle' | 'far';

// The camera is orthographic. Every soldier shares the same pixel density,
// so one decision is enough for a whole frame, with hysteresis at the seams.
export function level(last: Detail, pixelsPerUnit: number): Detail {
  if (pixelsPerUnit > (last === 'near' ? 18 : 21)) return 'near';
  if (pixelsPerUnit > (last === 'far' ? 10.5 : 9)) return 'middle';
  return 'far';
}
export function reducedFigure(f: Figure, detail: Detail) {
  if (f === 'bay' || f === 'grey') return makeFigure(f);
  const s = new Carve(),
    small = detail === 'far',
    dead = risen(f);
  if (gun(f)) {
    carriage(s, f === 'rotary', true);
    return s.geometry();
  }
  const horse = mounted(f);
  const ink = 0x201e23,
    ivory = 0xfff3d5,
    scarlet = 0xed4024,
    blue = 0x162b5a;
  const face = dead ? 0xb49878 : 0xe2a06d;
  const ragged = dead && !dressedDead(f);
  const coat =
    f === 'brute'
      ? 0x474739
      : ragged
        ? f === 'widow'
          ? 0xb39579
          : f === 'miller'
            ? 0x71645a
            : 0xc1ac8c
        : blue;
  const trim = f === 'light' ? 0x62a13a : scarlet;
  const breeches = ragged ? 0x513f35 : dead ? 0x948164 : 0xe9dfca;
  s.tag = Joint.Coat;
  if (small) s.box(0, 1.174, 0, 0.412, 0.615, 0.295, coat);
  else
    s.profile(
      coat,
      [
        [0.87, 0.21, 0.155],
        [1.04, 0.19, 0.15],
        [1.39, 0.247, 0.171],
        [1.47, 0.168, 0.114],
      ],
      8,
    );
  if (!small) {
    s.box(0, 0.895, 0.08, 0.37, 0.401, 0.186, coat);
    s.box(0, 1.026, 0, 0.388, 0.072, 0.321, dead ? 0x623b22 : ivory);
  }
  if (!ragged) {
    if (!small)
      for (const j of sides) {
        s.box(0.215 * j, 1.392, 0, 0.118, 0.071, 0.192, trim);
        s.box(0, 1.217, -0.155, 0.061, 0.51, 0.015, ivory, 0.65 * j);
      }
    else s.box(0, 1.217, -0.155, 0.16, 0.445, 0.029, ivory, 0.531);
    s.box(0, 1.214, 0.208, 0.385, 0.327, 0.196, 0x613617);
    if (!small) s.box(0, 1.411, 0.199, 0.438, 0.131, 0.174, 0xa19986);
  }
  s.tag = Joint.Head;
  if (small) s.box(0, 0.118, 0, 0.219, 0.254, 0.225, face);
  else
    s.profile(
      face,
      [
        [0.001, 0.085, 0.108, -0.022],
        [0.1, 0.127, 0.138],
        [0.225, 0.113, 0.129],
      ],
      7,
    );
  if (!ragged) s.tag = Joint.Hat;
  if (f === 'fallenOfficer') {
    s.box(0, 0.258, 0, 0.56, 0.15, 0.25, ink);
    s.box(0, 0.334, 0, 0.31, 0.116, 0.248, ink);
    s.box(0, 0.273, -0.129, 0.46, 0.027, 0.021, 0xcba64c);
  } else if (f === 'brute') {
    s.box(0, 0.203, 0.01, 0.291, 0.188, 0.303, 0x43473a);
    s.box(0, 0.107, 0.102, 0.28, 0.194, 0.133, 0x353932);
  } else if (ragged) {
    s.box(0, 0.198, 0.058, 0.234, 0.139, 0.211, f === 'widow' ? ivory : 0x402820);
  } else {
    if (small)
      s.box(0, 0.279, -0.009, 0.292, f === 'guard' || f === 'fallenGuard' ? 0.463 : 0.283, 0.307, ink);
    else
      s.profile(
        ink,
        [
          [0.15, 0.138, 0.15],
          [f === 'guard' || f === 'fallenGuard' ? 0.522 : 0.406, 0.164, 0.175],
        ],
        8,
      );
    s.box(-0.082, f === 'guard' || f === 'fallenGuard' ? 0.521 : 0.465, -0.129, 0.098, 0.171, 0.092, trim);
    if (!small) {
      s.box(0, 0.167, -0.167, 0.278, 0.034, 0.094, ink);
      s.box(0, 0.252, -0.161, 0.09, 0.09, 0.024, 0xfcc349, 0.77);
    }
  }
  for (let i = 0; i < 2; i++) {
    if (f !== 'widow') {
      s.tag = Joint.LeftThigh + i;
      s.box(0, 0.48, 0, 0.17, 1.16, 0.197, breeches);
    }
    s.tag = Joint.LeftShin + i;
    s.box(0, 0.446, 0, 0.14, 1.142, 0.174, dead ? breeches : ink);
    if (!small) {
      s.tag = Joint.LeftFoot + i;
      s.box(0, -0.019, -0.06, 0.142, 0.139, 0.273, ink);
    }
    s.tag = Joint.LeftSleeve + i;
    s.box(0, 0.431, 0, 0.145, 1.195, 0.151, coat);
    s.tag = Joint.LeftCuff + i;
    s.box(0, 0.472, 0, 0.114, 1.114, 0.122, ragged ? face : coat);
    if (!small && !dead) {
      s.box(0, 0.773, 0, 0.121, 0.29, 0.132, trim);
      s.tag = Joint.LeftHand + i;
      s.box(0, 0, 0, 0.107, 0.103, 0.104, face);
    }
  }
  if (horse) {
    s.tag = Joint.Root;
    if (small) s.box(0, 1.18, 0.01, 0.665, 0.671, 1.658, 0x75452a);
    else {
      s.rod([0, 1.18, -0.59], [0, 1.18, 0.603], 0.351, 0.365, 0x75452a, 8);
      for (const side of sides) s.oval(0, 1.17, side * 0.557, 0.356, 0.372, 0.354, 0x75452a, 7);
    }
    s.box(0, 1.319, 0.08, 0.757, 0.431, 0.842, blue);
    s.box(0, 1.114, 0.08, 0.78, 0.079, 0.84, 0xf9bc46);
    s.tag = Joint.Neck;
    s.beam(0, 1.214, -0.526, 0, 2.002, -0.892, 0.453, 0x89462a, 0.42);
    s.beam(0, 2.023, -0.9, 0, 1.703, -1.329, 0.294, 0x925938, 0.269);
    s.beam(0, 2.085, -0.749, 0, 1.486, -0.21, 0.233, ink);
    s.tag = Joint.Tail;
    s.beam(0, 1.45, 0.788, 0, 0.43, 1.038, 0.174, ink);
    for (let i = 0; i < 4; i++) {
      const x = i < 2 ? -0.21 : 0.21,
        z = i % 2 ? 0.537 : -0.537;
      s.tag = Joint.NearFore + i;
      s.box(x, 0.94, z * 1.11, 0.21, 0.654, 0.251, 0x734025);
      s.tag = Joint.NearForeShin + i;
      s.box(x, 0.371, z * 1.14, 0.115, 0.558, 0.145, 0x513329);
      s.box(x, 0.088, z * 1.08, 0.146, 0.139, 0.21, ink);
    }
    if (f === 'cuirassier') {
      s.tag = Joint.Coat;
      s.box(0, 1.244, -0.053, 0.386, 0.394, 0.312, 0xa5abb6);
      s.tag = Joint.Head;
      s.box(0, 0.248, 0, 0.331, 0.211, 0.312, 0xf6b94c);
      s.box(0, 0.421, 0, 0.129, 0.19, 0.44, 0xed4024);
    }
    if (!dead) {
      s.tag = Joint.LeftHand;
      s.beam(0, 0, 0, 0, 0.97, -0.24, 0.044, 0xd2dae6);
    }
  } else if (f === 'widow') {
    s.tag = Joint.Coat;
    s.profile(
      0x634943,
      [
        [0.222, 0.331, 0.334, 0.074],
        [0.974, 0.205, 0.191],
      ],
      6,
    );
  } else if (f === 'medic' || f === 'fallenMedic') {
    s.tag = Joint.Coat;
    s.box(0.16, 1.128, -0.2, 0.265, 0.24, 0.145, ivory);
    s.box(0.16, 1.128, -0.28, 0.165, 0.052, 0.022, scarlet);
    s.box(0.16, 1.128, -0.28, 0.052, 0.165, 0.022, scarlet);
  } else if (f === 'fanion') {
    s.tag = Joint.Prop;
    s.box(0, 0.478, 0, 0.056, 2.914, 0.052, 0x442a1c);
    s.tag = Joint.Cloth;
    s.box(0.373, 1.597, 0, 0.744, 0.61, 0.022, scarlet);
  } else if (f === 'colour' || f === 'fallenColour') {
    s.tag = Joint.Prop;
    s.box(0, 0.697, 0, 0.065, 3.367, 0.067, 0x442a1c);
    s.box(0, 2.531, 0, 0.208, 0.173, 0.145, 0xffc54a);
    s.tag = Joint.Cloth;
    for (let i = 0; i < 9; i++)
      s.box(i * 0.183 + 0.093, 1.756, 0, 0.185, 1.18, 0.037, i < 3 ? 0x1e4e9c : i < 6 ? ivory : 0xd42e24);
  } else if (f === 'drum' || f === 'fallenDrum') {
    s.tag = Joint.Prop;
    if (small) s.box(0, 0, 0, .46, .386, .46, 0xd38623);
    else s.profile(0xd38623, [[-.188, .233, .233], [.19, .233, .233]], 8);
    s.box(0, .194, 0, .409, .035, .41, ivory);
    s.box(0, .148, 0, .45, .061, .448, 0xbe2026);
    if (f === 'drum') {
      s.tag = Joint.Hat;
      s.box(-.118, .553, -.098, .174, .25, .168, 0xffd263);
      s.tag = Joint.Coat;
      s.box(0, 1.191, .328, .174, .19, .049, 0xe9ab3c);
      for (let j = 0; j < 2; j++) {
        s.tag = Joint.LeftSleeve + j;
        s.box(0, .447, 0, .187, .96, .213, 0xa6212c);
        s.box(0, .319, 0, .197, .218, .219, 0xffd263);
        if (!small) {
          s.tag = Joint.LeftHand + j;
          s.beam(0, 0, 0, j ? -.134 : .134, 0, -.28, .028, 0x543726);
        }
      }
    }
  } else if (!dead || f === 'fallenMusket') longarm(s, detail);
  if (f === 'sergeant') {
    s.tag = Joint.Hat;
    s.box(0, .368, 0, .329, .083, .354, 0xdea338);
    s.box(-.116, .537, -.09, .161, .18, .135, 0xffdb6c);
    s.tag = Joint.Coat;
    s.box(0, 1.222, .314, .145, .13, .046, 0xdea338, .78);
    s.beam(.24, .94, .072, .269, .33, .46, .061, 0x26202a);
    for (let j = 0; j < 2; j++)
      s.box(j ? .238 : -.238, 1.416, 0, .175, .108, .228, 0xffdb6c);
  }
  if (!small) additions(s, f, true);
  return s.geometry();
}
