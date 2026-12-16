import { Carve } from './orchard/carve';
import { fieldLitters, grip, handle } from './litter';
import { coatGeometry, wagonGeometry, chestGeometry } from './transport-art';
import { blackSilk, burial, lamp, medalPin } from './black-art';
import { cavalry } from './specialists';
import { uniforms } from './career';
import { specialistGeometry, isSpecialist, type Specialist } from './specialists';
import { mounted, battery } from './units';
import { crests, Standard, standards, standardKeys } from './quartermaster';
import * as T from 'three';
import { Battle, Man, strains } from './battle';
import { Light } from './light';
import { Sculpt } from './mesh';
import { ground, water } from './world';

const leather = 0x472e2a,
  boots = 0x202132,
  ink = 0x131a2a,
  linen = 0xfff4d8,
  brass = 0xffc548,
  skin = 0xf2b180;
type Kit =
  | 'burial'
  | 'lamp'
  | 'pin'
  | 'blackSilk'
  | 'paleHorse'
  | 'wraith'
  | 'deadDrum'
  | 'devoured'
  | 'marcher'
  | 'wagon'
  | 'cache'
  | 'horse'
  | Specialist
  | 'greenStandard'
  | 'bayonet'
  | 'armouredSteel'
  | 'tallSteel'
  | 'bearskin'
  | 'bearskinSteel'
  | 'line'
  | 'officer'
  | 'drummer'
  | 'tall'
  | 'medic'
  | 'stretcher'
  | 'patient'
  | 'sapper'
  | 'lost'
  | 'runner'
  | 'brute'
  | 'hollow'
  | 'captain'
  | 'marshal'
  | Standard
  | 'fifer'
  | 'bearer'
  | 'armour';
const lit = (s: Sculpt, x: number, y: number, z: number, w: number, h: number, d: number, color: number) => {
  s.tag = 8;
  s.box(x, y, z, w, h, d, color);
  s.tag = 0;
};
// A pixel crest extruded through both faces travels with the folding cloth.
function banner(kind: Standard) {
  const s = new Sculpt();
  s.box(0, 1.98, 0, 0.068, 4, 0.068, leather);
  s.box(0, 3.94, 0, 0.135, 0.18, 0.135, brass);
  s.box(0, 4.1, 0, 0.22, 0.2, 0.12, brass, 0.785);
  for (const f of [-1, 1]) s.box(f * 0.19, 4.13, 0, 0.32, 0.12, 0.11, brass, 0.42 * f);
  const classic = kind === 'eagle';
  for (let i = 0; i < 18; i++) {
    const x = i * 0.108 + 0.091;
    s.tag = !classic || i < 5 ? 10 : 9;
    s.box(x, 3.1, 0, 0.111, 1.32, 0.035, i < 5 ? 0x1d53a2 : i < 13 ? linen : 0xdb3031);
    s.tag = 9;
    const edging = kind === 'lion' ? 0x7d2831 : brass;
    for (const y of [2.46, 3.74]) s.box(x, y, 0, 0.111, 0.053, 0.054, edging);
    if (!classic && i === 17) s.box(x, 3.1, 0, 0.069, 1.26, 0.074, edging);
    if (!classic && i % 2 === 0) s.box(x, 2.38, 0, 0.063, 0.16, 0.055, edging);
  }
  const size = classic ? 0.085 : 0.107;
  const color = kind === 'lion' ? 0x962131 : kind === 'eagle' ? 0x986019 : 0xffdc72;
  crests[kind].forEach((line, row) => {
    for (let i = 0; i < line.length; i++)
      if (line[i] === '#')
        s.box(1.01 + (i - 4) * size, 3.1 + (4 - row) * size, 0, size + 0.005, size + 0.005, 0.088, color);
  });
  return s.geometry();
}
// Joint-local meshes are used for the animated field figures only. The
// quartermaster's static silhouettes use the same uniform in its rest pose.
export function kit(type: Kit, articulated = false) {
  if (type === 'burial') return burial();
  if (type === 'lamp') return lamp();
  if (type === 'pin') return medalPin();
  if (type === 'blackSilk') return blackSilk();
  if (type === 'paleHorse') return cavalry(false, false, true);
  const returned = type === 'wraith' || type === 'deadDrum' || type === 'devoured';
  if (type === 'wraith') type = 'line';
  if (type === 'deadDrum') type = 'drummer';
  if (type === 'devoured') type = 'officer';
  if (type === 'wagon') return wagonGeometry();
  if (type === 'cache') return chestGeometry();
  if (type === 'marcher') return coatGeometry();
  if (type === 'horse') return cavalry(false, true);
  if (type === 'stretcher' || type === 'patient') {
    const s = new Carve();
    s.tag = 35;
    for (const side of [-1, 1]) s.box(side * 0.345, grip, 0, 0.084, 0.085, 3.25, leather);
    s.box(0, grip, 0, 0.69, 0.078, 1.97, linen);
    for (const side of [-1, 1]) {
      for (const z of [-0.94, -0.53, 0.53, 0.94]) s.box(0.345 * side, grip, z, 0.096, 0.098, 0.075, linen);
      s.box(0.345 * side, grip, handle, 0.1, 0.1, 0.25, 0x835831);
      s.box(0.345 * side, grip, -handle, 0.1, 0.1, 0.25, 0x835831);
    }
    if (type === 'patient') {
      s.box(0, 0.91, -0.73, 0.51, 0.118, 0.443, 0xc2b5a0);
      s.oval(0, 1.015, -0.728, 0.149, 0.105, 0.18, 0x532e23);
      s.oval(0, 1.068, -0.68, 0.128, 0.114, 0.153, skin, 10);
      s.box(0, 1.18, -0.676, 0.042, 0.039, 0.048, 0xe39561);
      s.rod([0, 1.055, -0.843], [0, 1.064, -0.741], 0.112, 0.139, linen, 10, 1.08);
      s.rod([0, 1.03, -0.49], [0, 1.016, 0.02], 0.222, 0.188, 0x1c3657, 10, 0.7);
      s.rod([0, 1.03, -0.527], [0, 1.03, -0.48], 0.131, 0.154, 0xac2f29);
      s.rod([0, 1.03, -0.306], [0, 1.03, -0.21], 0.227, 0.22, linen, 10, 0.71);
      for (const side of [-1, 1]) {
        const x = side * 0.118;
        s.box(0.049 * side, 1.173, -0.711, 0.044, 0.012, 0.015, ink);
        s.rod([side * 0.2, 1.055, -0.437], [side * 0.24, 1.04, -0.097], 0.085, 0.067, 0x1c3657);
        s.rod([side * 0.24, 1.04, -0.097], [x, 1.197, -0.139], 0.07, 0.061, 0x213f67);
        s.rod([x, 1.197, -0.139], [x * 0.66, 1.21, -0.146], 0.067, 0.064, 0xac2f29);
        s.oval(x * 0.4, 1.206, -0.14, 0.059, 0.042, 0.053, skin);
        s.rod([x, 0.983, 0.49], [x, 0.97, 0.87], 0.102, 0.069, boots);
        s.oval(x, 1.035, 0.861, 0.082, 0.145, 0.079, boots);
      }
      // Folded blanket over bent knees.
      s.rod([0, 1.012, -0.065], [0, 1.072, 0.378], 0.254, 0.269, 0xc3b08d, 10, 0.61);
      s.rod([0, 1.072, 0.378], [0, 0.994, 0.675], 0.269, 0.24, 0xbba380, 10, 0.61);
      for (const z of [0.02, 0.103])
        s.rod([0, 1.026, z], [0, 1.034, z + 0.043], 0.267, 0.269, 0x907859, 10, 0.63);
    } else {
      s.box(0, 0.875, 0, 0.54, 0.04, 0.18, 0xb12728);
      s.box(0, 0.878, 0, 0.18, 0.044, 0.59, 0xb12728);
    }
    return s.geometry();
  }
  if (type === 'greenStandard') {
    const flag = new Sculpt();
    flag.box(0, 2, 0, 0.083, 4, 0.083, leather);
    flag.box(0, 4.11, 0, 0.23, 0.25, 0.16, brass, 0.78);
    flag.tag = 9;
    for (let i = 0; i < 16; i++) {
      const x = 0.09 + 0.115 * i;
      flag.tag = i < 2 || i > 13 ? 9 : 10;
      flag.box(x, 3.12, 0, 0.117, 1.37, 0.051, i < 2 || i > 13 ? 0xd2a04a : 0x0d513d);
      flag.tag = 9;
      flag.box(x, 3.12, 0, 0.117, 0.21, 0.068, linen);
      if (i === 7 || i === 8) flag.box(x, 3.12, 0, 0.117, 1.38, 0.082, linen);
      for (const y of [2.44, 3.8]) flag.box(x, y, 0, 0.117, 0.066, 0.078, brass);
    }
    flag.box(0.953, 3.12, 0, 0.57, 0.57, 0.105, brass, 0.785);
    flag.box(0.953, 3.12, 0, 0.35, 0.35, 0.113, 0x812d2b, 0.785);
    return flag.geometry();
  }
  if (isSpecialist(type)) return specialistGeometry(type);
  const steel =
    type === 'bayonet' || type === 'armouredSteel' || type === 'tallSteel' || type === 'bearskinSteel';
  if (type === 'bearskinSteel') type = 'bearskin';
  if (type === 'armouredSteel') type = 'armour';
  if (type === 'tallSteel') type = 'tall';
  if (Object.hasOwn(standards, type)) return banner(type as Standard);
  const s = new Sculpt();
  const dead = Object.hasOwn(strains, type);
  const big = type === 'brute',
    officer = type === 'officer' || type === 'captain' || type === 'marshal';
  const face = returned || dead ? 0x9aa58b : skin,
    pants = dead ? 0x41424b : 0xdddacb;
  for (const side of [-1, 1]) {
    const x = side * 0.136;
    s.tag = side === 1 ? 1 : 2;
    s.box(x, 0.51, 0, 0.208, 0.48, 0.24, pants, 0, -side * 0.08);
    s.tag = side === 1 ? 21 : 22;
    s.box(x, 0.205, 0, 0.216, 0.382, 0.242, boots);
    s.box(x, 0.083, -0.059, 0.23, 0.16, 0.371, ink);
    if (!dead) s.box(x, 0.357, 0, 0.23, 0.063, 0.25, leather);
  }
  s.tag = 6;
  s.box(0, 0.987, 0, big ? 0.82 : 0.52, 0.679, big ? 0.47 : 0.335, 0x12439a);
  s.box(0, 0.729, 0.105, 0.516, 0.355, 0.243, 0x12439a, 0, 0.16);
  s.tag = 0;
  s.box(0, 1.489, -0.01, 0.394, 0.403, 0.38, face);
  s.box(0, 1.49, 0.135, 0.421, 0.36, 0.149, dead ? 0x515048 : leather);
  if (!dead || officer) {
    s.tag = 7;
    s.box(0, 1.307, 0, 0.474, 0.095, 0.369, brass);
    s.tag = 0;
    s.box(0, 0.867, 0, 0.545, 0.105, 0.37, officer ? brass : linen);
    for (const side of [-1, 1]) {
      s.box(side * 0.103, 1.102, -0.184, 0.067, 0.51, 0.039, linen, side * 0.535);
      s.box(side * 0.095, 1.106, 0.18, 0.069, 0.57, 0.042, linen, -side * 0.55);
    }
    s.box(0, 0.866, -0.193, 0.149, 0.112, 0.04, brass);
    s.box(0, 1.47, -0.215, 0.077, 0.065, 0.065, face);
    s.box(0, 1.411, -0.21, 0.192, 0.047, 0.031, leather);
    for (const side of [-1, 1]) s.box(side * 0.101, 1.526, -0.209, 0.055, 0.042, 0.023, ink);
    if (!officer) {
      s.box(0.015, 1.073, 0.277, 0.437, 0.39, 0.206, 0x623d2b);
      s.box(0, 1.263, 0.281, 0.583, 0.155, 0.174, 0xb2b3b7);
      for (const side of [-1, 1]) s.box(side * 0.143, 1.103, 0.309, 0.05, 0.45, 0.172, 0x382c2a);
      if (type === 'medic') {
        s.box(0, 1.071, 0.387, 0.3, 0.31, 0.022, linen);
        s.box(0, 1.071, 0.408, 0.075, 0.25, 0.027, 0xb51717);
        s.box(0, 1.071, 0.409, 0.241, 0.072, 0.027, 0xb51717);
      }
    } else {
      s.box(0, 1.02, 0.204, 0.129, 0.683, 0.081, 0xde3328, 0.535);
      s.box(0, 1.183, 0.216, 0.105, 0.118, 0.09, brass, 0.78);
    }
    s.box(0, 1.677, -0.137, 0.468, 0.061, 0.355, ink);
    if (type === 'bearskin') {
      // The two returned companies share a bearskin, a gold front plate and
      // white cords. A scarlet or green crown and plume identify the corps
      // from behind as well as from the officer's side of the line.
      const fur = 0x211c26,
        shade = 0x352933;
      s.cone(0, 1.64, 0, 0.265, 0.34, 0.52, 8, ink, Math.PI / 8);
      s.cone(0, 2.12, 0, 0.347, 0.298, 0.23, 8, fur, Math.PI / 8);
      s.cone(0, 2.34, 0, 0.297, 0.19, 0.095, 8, shade, Math.PI / 8);
      s.box(0, 1.862, -0.281, 0.258, 0.256, 0.061, 0xce8930);
      s.box(0, 1.969, -0.312, 0.216, 0.085, 0.015, brass);
      s.box(0, 1.852, -0.314, 0.079, 0.128, 0.015, linen);
      s.tag = 7;
      s.box(0, 2.315, 0.2, 0.28, 0.23, 0.145, 0xd62e25);
      s.box(-0.294, 2.287, 0, 0.156, 0.517, 0.159, 0xd62e25, -0.21);
      s.tag = 0;
      s.box(-0.34, 2.576, 0, 0.133, 0.125, 0.143, 0xff4730, -0.21);
      s.box(0, 2.33, 0.281, 0.218, 0.045, 0.035, linen);
      s.box(0, 2.33, 0.28, 0.044, 0.196, 0.037, linen);
      for (const side of [-1, 1]) {
        s.box(side * 0.159, 2.086, -0.308, 0.309, 0.036, 0.042, linen, side * 0.24);
        s.box(side * 0.32, 1.993, -0.136, 0.052, 0.048, 0.36, linen, 0, 0.32);
        s.box(side * 0.321, 1.908, 0.035, 0.079, 0.129, 0.073, brass);
        s.box(side * 0.333, 1.345, 0, 0.204, 0.032, 0.31, brass);
        s.box(side * 0.175, 1.084, -0.187, 0.058, 0.411, 0.039, brass);
      }
    } else if (type === 'tall') {
      s.cone(0, 1.648, 0, 0.285, 0.287, 0.566, 8, ink);
      s.cone(0, 2.19, 0, 0.3, 0.183, 0.121, 8, ink);
      s.box(0, 1.859, -0.265, 0.222, 0.218, 0.063, brass);
      s.box(0, 2.244, 0.156, 0.19, 0.133, 0.208, 0xc12121);
    } else if (officer) {
      s.box(0, 1.767, 0, 0.823, 0.197, 0.35, ink);
      s.box(0, 1.894, 0, 0.486, 0.192, 0.37, ink);
      s.box(0, 1.993, 0, 0.467, 0.041, 0.385, brass);
      s.box(0, 1.829, -0.193, 0.13, 0.15, 0.057, brass, 0.6);
    } else {
      s.cone(0, 1.638, 0, 0.218, 0.295, 0.365, 8, ink, Math.PI / 8);
      s.cone(0, 1.971, 0, 0.299, 0.298, 0.036, 8, brass, Math.PI / 8);
      s.cone(0, 2.008, 0, 0.296, 0.282, 0.026, 8, ink, Math.PI / 8);
      s.box(0, 1.787, -0.247, 0.124, 0.135, 0.04, brass, 0.785);
    }
    s.tag = 7;
    if (type !== 'bearskin')
      s.box(-0.176, type === 'tall' ? 2.298 : 2.08, 0, 0.149, officer ? 0.36 : 0.206, 0.144, 0xd62522, -0.14);
    s.tag = 0;
  } else {
    s.box(0, 1.671, 0.04, 0.419, 0.119, 0.352, type === 'runner' ? 0x4b252b : 0x63534a);
    s.box(0, 1.382, -0.192, 0.226, 0.114, 0.059, 0x48202a, 0.08);
    s.box(0.091, 0.98, -0.175, 0.135, 0.349, 0.061, 0x64282c, 0.21);
    s.box(-0.201, 0.596, 0.124, 0.18, 0.208, 0.123, 0x37313a, 0.1);
    if (big) {
      s.box(0, 1.27, 0.086, 0.947, 0.33, 0.555, 0x584744);
      s.box(0, 0.84, 0, 0.855, 0.141, 0.52, leather);
    }
  }
  if (type === 'hollow') {
    // Tarnished cuirass, broken crest and red plumes are readable even
    // when the guard passes into the officer's red frenzy tint.
    s.box(0, 1.08, -0.177, 0.54, 0.45, 0.126, 0x707b80, 0, -0.09);
    s.box(0, 1.09, -0.235, 0.048, 0.425, 0.065, 0xb6b6a4);
    s.box(0, 0.871, -0.182, 0.55, 0.089, 0.103, 0xc49b4c);
    for (const side of [-1, 1]) s.box(0.309 * side, 1.311, 0, 0.201, 0.114, 0.36, 0xbd903b);
    s.box(0, 1.738, 0, 0.495, 0.23, 0.509, 0x242837);
    s.box(0, 1.655, -0.173, 0.51, 0.06, 0.337, 0xa9793b);
    s.box(0, 1.829, 0, 0.12, 0.164, 0.551, 0xd3a558);
    s.box(-0.13, 1.961, 0.02, 0.145, 0.443, 0.185, 0xd63332, -0.31);
    s.box(-0.14, 1.999, 0.15, 0.173, 0.243, 0.302, 0x8b1924, 0, 0.4);
  }
  if (type === 'marshal') {
    s.box(0, 0.95, 0.31, 0.75, 1.22, 0.18, 0x831f32, 0, -0.19);
    s.box(0, 1.26, 0.28, 0.93, 0.21, 0.23, brass);
    s.box(0, 2.08, 0, 0.12, 0.46, 0.12, 0xb72122);
  }
  if (returned) {
    s.box(-0.07, 0.942, -0.198, 0.114, 0.266, 0.057, 0x762c34, 0.18);
    s.box(0, 1.394, -0.206, 0.225, 0.06, 0.031, 0x3c2127, -0.08);
    s.box(0.146, 0.646, 0.069, 0.173, 0.17, 0.312, 0x332d3e, 0.14);
  }
  if (dead || returned)
    for (const side of [-1, 1]) lit(s, side * 0.103, 1.536, -0.211, 0.077, 0.06, 0.05, 0xff7933);
  const armed =
    articulated && !dead && ['line', 'bayonet', 'armour', 'tall', 'bearskin', 'sapper'].includes(type);
  for (const side of [-1, 1]) {
    const x = side * (big ? 0.495 : 0.325);
    s.tag = type === 'drummer' ? (side === 1 ? 11 : 12) : side === 1 ? 3 : 4;
    if (dead) {
      s.beam(x, 1.218, 0, x * 1.24, 1.07, -0.443, 0.183, 0x42434a);
      s.beam(x * 1.24, 1.07, -0.443, x, 1.23, -0.78, 0.148, face);
      s.box(x, 1.24, -0.819, 0.19, 0.16, 0.208, face);
    } else if (armed) {
      // Length is normalized along local Y. The vertex shader connects each
      // sleeve to a shoulder, elbow and grip, also through the reload stroke.
      s.tag = side === 1 ? 23 : 24;
      s.box(0, 0.5, 0, 0.173, 1.12, 0.189, 0x25446d);
      s.tag = side === 1 ? 25 : 26;
      s.box(0, 0.39, 0, 0.15, 0.91, 0.153, 0x25446d);
      s.box(0, 0.75, 0, 0.17, 0.29, 0.162, 0xc62725);
      s.box(0, 0.987, 0, 0.145, 0.36, 0.145, skin);
      s.tag = 7;
      s.box(x, 1.279, 0, 0.221, 0.118, 0.337, brass);
    } else {
      s.box(x, 1.08, 0, 0.165, 0.405, 0.242, officer ? 0x213665 : 0x264983, 0, side * 0.18);
      s.beam(x, 0.96, -0.062, x * 0.87, 1.103, -0.337, 0.142, 0x25446d);
      s.box(x * 0.91, 1.06, -0.274, 0.175, 0.154, 0.143, 0xc62725, 0, 0.3);
      s.box(x * 0.86, 1.112, -0.37, 0.138, 0.15, 0.162, skin);
      s.tag = officer ? 0 : 7;
      s.box(x, 1.279, 0, 0.221, 0.118, 0.337, brass);
    }
  }
  s.tag = 0;
  if (type === 'armour') {
    s.box(0, 1.075, -0.2, 0.5, 0.46, 0.08, 0x818d97);
    s.box(0, 1.075, -0.25, 0.06, 0.46, 0.03, 0xc9d3d9);
    s.box(0, 1.173, 0.24, 0.57, 0.26, 0.15, 0x717d91);
  }
  if (type === 'fifer') {
    s.box(0, 1.26, -0.382, 0.7, 0.11, 0.111, 0x28436a);
    s.box(0.184, 1.405, -0.306, 0.908, 0.051, 0.058, brass, -0.08, 0, 0.18);
    for (const i of [-1, 1]) s.beam(0.31 * i, 1.09, -0.38, 0.21 * i, 1.38, -0.337, 0.113, skin);
  } else if (type === 'bearer') {
    s.box(0, 1.05, 0.409, 0.117, 0.69, 0.047, brass, -0.47);
    s.box(0, 1.05, -0.206, 0.12, 0.62, 0.06, brass, 0.4);
  } else if (type === 'drummer') {
    s.cone(0, 0.666, -0.406, 0.299, 0.299, 0.435, 10, 0xc99744);
    for (const y of [0.646, 1.07]) s.cone(0, y, -0.406, 0.312, 0.312, 0.064, 10, 0x9e2724);
    s.cone(0, 1.132, -0.406, 0.3, 0.3, 0.017, 10, linen);
    for (const side of [-1, 1]) {
      s.tag = side === 1 ? 11 : 12;
      s.beam(side * 0.3, 1.1, -0.28, side * 0.05, 1.244, -0.5, 0.041, plank);
    }
  } else if (type === 'medic') {
    s.box(0.27, 0.85, -0.316, 0.392, 0.301, 0.195, leather);
    s.box(0.27, 0.88, -0.42, 0.12, 0.058, 0.035, brass);
    s.box(0.27, 0.88, -0.42, 0.058, 0.122, 0.035, brass);
  } else if (!dead) {
    s.tag = armed ? 27 : 5;
    if (officer) {
      s.box(0.292, 1.42, -0.456, 0.05, 1.159, 0.073, 0xe8efff, 0, -0.29);
      s.box(0.292, 1.18, -0.383, 0.094, 0.057, 0.316, brass);
    } else {
      s.box(0.281, 1.197, -0.293, 0.085, 1.69, 0.106, 0x754128, -0.055, -0.195);
      s.box(0.353, 1.644, -0.435, 0.061, 1.34, 0.069, 0x272a32, -0.055, -0.195);
      s.box(0.328, 1.135, -0.306, 0.055, 0.214, 0.115, brass, -0.055, -0.195);
      for (const i of [0, 1])
        s.box(
          0.301 + i * 0.03,
          1.63 + i * 0.41,
          -0.389 - i * 0.081,
          0.101,
          0.061,
          0.127,
          0xb5bec6,
          -0.055,
          -0.195,
        );
      if (steel) s.box(0.37, 2.297, -0.558, 0.052, 0.37, 0.053, 0xbfc5c8, -0.055, -0.195);
      s.box(0.269, 0.529, -0.161, 0.115, 0.405, 0.143, 0x573529, -0.055, -0.195);
    }
  }
  return s.geometry();
}
const plank = 0x563422;
const rgb = (color: number) =>
  [(color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255] as const;
export class Group {
  readonly geo = new T.InstancedBufferGeometry();
  readonly mesh: T.Mesh;
  private pose: T.InstancedBufferAttribute;
  private motion: T.InstancedBufferAttribute;
  private action: T.InstancedBufferAttribute;
  private tint: T.InstancedBufferAttribute;
  private accent: T.InstancedBufferAttribute;
  constructor(scene: T.Scene, material: T.Material, type: Kit | T.BufferGeometry, capacity: number) {
    const shape = typeof type === 'string' ? kit(type, true) : type;
    this.geo.setIndex(shape.index);
    for (const [name, a] of Object.entries(shape.attributes)) this.geo.setAttribute(name, a);
    const buffer = (name: string, size: number) => {
      const attr = new T.InstancedBufferAttribute(new Float32Array(capacity * size), size);
      attr.setUsage(T.DynamicDrawUsage);
      this.geo.setAttribute(name, attr);
      return attr;
    };
    this.pose = buffer('pose', 4);
    this.motion = buffer('motion', 4);
    // Recoil, reload, close combat and impact fit in four bytes per figure.
    this.action = new T.InstancedBufferAttribute(new Uint8Array(capacity * 4), 4, true);
    this.geo.setAttribute('action', this.action.setUsage(T.DynamicDrawUsage));
    this.tint = buffer('tint', 3);
    this.accent = buffer('accent', 4);
    this.mesh = new T.Mesh(this.geo, material);
    this.mesh.frustumCulled = false;
    this.geo.instanceCount = 0;
    scene.add(this.mesh);
  }
  put(
    x: number,
    y: number,
    z: number,
    face: number,
    bob: number,
    moving: number,
    shot: number,
    size: number,
    tint: number,
    accent: number,
    dead = 0,
    recoil = 0,
    reload = 0,
    melee = 0,
    flinch = 0,
  ) {
    const i = this.geo.instanceCount;
    if (i >= this.pose.count) return;
    this.geo.instanceCount++;
    this.pose.setXYZW(i, x, y, z, face);
    this.motion.setXYZW(i, bob, moving, shot, size);
    this.action.setXYZW(i, recoil, reload, melee, flinch);
    this.tint.setXYZ(i, ...rgb(tint));
    this.accent.setXYZW(i, ...rgb(accent), dead);
  }
  flush() {
    this.mesh.visible = !!this.geo.instanceCount;
    if (!this.mesh.visible) return;
    for (const attr of [this.pose, this.motion, this.tint, this.accent, this.action]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, this.geo.instanceCount * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
}
export type Highlight = { selected: number[]; hover: number; watch?: Man };
export class People {
  private sets: Record<Kit, Group>;
  private groups: Group[];
  private dropped: Record<Standard, Group>;
  private shadow: T.InstancedMesh;
  private rings: T.InstancedMesh;
  private gold = new T.Color().setRGB(1, 0.862, 0.456);
  private white = new T.Color().setRGB(1, 0.952, 0.856);
  private matrix = new T.Matrix4();
  constructor(scene: T.Scene, light: Light) {
    // Logistics, equipment left on the field and medical overlays. The main
    // fighting forces and their fallen now use the shared articulated cast.
    const kits: Kit[] = [
      'burial',
      'lamp',
      'blackSilk',
      'greenStandard',
      'stretcher',
      'patient',
      'eagle',
      'wagon',
      'cache',
      'horse',
      'marcher',
      'sapper',
      'bearer',
      'drummer',
      'officer',
    ];
    this.sets = Object.fromEntries(
      kits.map((k) => [k, new Group(scene, light.human, k, k === 'marcher' ? 1536 : 192)]),
    ) as Record<Kit, Group>;
    // Reuse the purchased crest and trim. Tilt the staff into the earth,
    // keeping the fabric just above the ground and the base at the casualty.
    this.dropped = Object.fromEntries(
      standardKeys.map((k) => [k, new Group(scene, light.human, banner(k).rotateX(1.2), 32)]),
    ) as Record<Standard, Group>;
    this.groups = [...Object.values(this.sets), ...Object.values(this.dropped)];
    const plane = new T.CircleGeometry(1, 10);
    plane.rotateX(-Math.PI / 2);
    this.shadow = new T.InstancedMesh(
      plane,
      new T.MeshBasicMaterial({ color: 0x17162b, transparent: true, opacity: 0.35, depthWrite: false }),
      14720,
    );
    this.shadow.frustumCulled = false;
    this.shadow.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(this.shadow);
    // A depth-tested decal stays under boots and behind parapets even at a
    // shallow camera angle. Keep a one-to-two pixel edge as the camera moves.
    const disc = new T.PlaneGeometry(1, 1);
    disc.rotateX(-Math.PI / 2);
    this.rings = new T.InstancedMesh(
      disc,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        vertexShader: `
        varying vec2 vDisc;
        varying vec3 tint;
        void main(){
          vDisc=uv*2.-1.;
          tint=instanceColor;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
        fragmentShader: `
        varying vec2 vDisc;
        varying vec3 tint;
        void main(){
          float r=length(vDisc);
          float rim=clamp(fwidth(r)*1.3,.035,.43);
          if(r>1.)discard;
          gl_FragColor=vec4(tint,r>1.-rim?.94:.15);
        }`,
      }),
      6144,
    );
    this.rings.setColorAt(0, this.gold);
    this.rings.renderOrder = 1;
    this.rings.frustumCulled = false;
    this.rings.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(this.rings);
  }
  private blob(x: number, y: number, z: number, size: number) {
    this.matrix.makeScale(0.61 * size, 1, 0.44 * size).setPosition(x + 0.1, y + 0.065, z + 0.06);
    this.shadow.setMatrixAt(this.shadow.count++, this.matrix);
  }
  private cart(
    x: number,
    y: number,
    z: number,
    face: number,
    distance: number,
    moving: number,
    tint = 0x305886,
    trim = 0xffc548,
  ) {
    const dx = Math.sin(face),
      dz = -Math.cos(face);
    this.sets.wagon.put(x, y, z, face, distance / 0.57, moving * 0.25, 0, 1, tint, trim);
    this.sets.horse.put(x + dx * 2.57, y, z + dz * 2.57, face, distance * 3.02, moving, 0, 1, tint, trim);
    this.blob(x, y, z, 1.9);
    this.blob(x + dx * 2.57, y, z + dz * 2.57, 1.3);
  }
  private column(b: Battle, height: (x: number, z: number) => number) {
    const o = b.orders;
    for (const s of b.squads) {
      const f = s.fallenColours;
      if (!f) continue;
      const k = b.c.companies[s.id].standard;
      const y = height(f.x, f.z) + f.lift;
      this.dropped[k].put(f.x, y + 0.05, f.z, f.face, 0, 0, 0, 0.74, standards[k].color, brass);
      this.blob(f.x, y, f.z, 0.9);
    }
    for (const w of b.wings) {
      const f = w.fallenColours;
      if (!f) continue;
      this.dropped.eagle.put(
        f.x,
        height(f.x, f.z) + f.lift + 0.05,
        f.z,
        f.face,
        0,
        0,
        0,
        0.74,
        0x15518b,
        brass,
      );
    }
    if (b.objectiveSite.kind === 'escort' && b.sortie.marked) {
      // Travel with actual soldiers, even around a bend. Stay in their
      // footsteps instead of interpolating straight across walls and water.
      const group = b.squads[b.sortie.escort];
      for (let i = 0; i < 3; i++) {
        const guide = group?.men[group.men.length - i - 1];
        const face = guide?.face ?? Math.PI;
        const anchor = guide ?? b.objectiveSite;
        const offset = guide?.moving ? 1.05 : 1.42;
        const x = anchor.x - offset * Math.sin(face) + (guide ? 0 : i - 1);
        const z = anchor.z + offset * Math.cos(face);
        if (!b.roads.clear(anchor, { x, z }) || b.ice?.open(x, z, 0.1) || water(x, z, b.map, 0.1)) continue;
        const y = height(x, z);
        this.sets.marcher.put(
          x,
          y,
          z,
          face,
          guide?.walk ?? i,
          guide?.moving ? 1 : 0,
          0,
          0.93,
          [0x985132, 0xc08b51, 0x73825c][i],
          brass,
        );
        this.blob(x, y, z, 1);
      }
    }
    if (b.duty) {
      for (const cart of b.duty.carts) {
        const r = cart.ride;
        this.cart(
          r.x,
          height(r.x, r.z),
          r.z,
          r.angle,
          r.distance,
          Number(r.moving),
          cart.load ? 0x077765 : 0x494d54,
          cart.load ? 0x92fae5 : 0xbaa77e,
        );
      }
      const prize = (x: number, z: number, bearing: number, rider: boolean, f: import('./spoils').Silk) => {
        // A compact captured standard carried over the far shoulder.
        this.sets[f.corrupt ? 'blackSilk' : 'greenStandard'].put(
          x - 0.26 * Math.cos(bearing),
          height(x, z) + (rider ? 1.45 : 0.58),
          z - 0.26 * Math.sin(bearing),
          bearing + Math.PI,
          0,
          0,
          0,
          0.62,
          f.corrupt ? 0x391937 : uniforms[f.enemy].flag,
          brass,
        );
      };
      for (const [f, p] of b.duty.prizes) prize(p.x, p.z, p.face, p.gallop !== undefined, f);
      for (const [m, f] of b.duty.recaptured)
        prize(m.x, m.z, m.face, m.troop?.role === 'horse' || m.echo?.role === 'horse', f);
      for (const item of b.duty.drops) {
        const { x, z } = item,
          y = height(x, z);
        if (item.colours) {
          this.sets[item.colours.corrupt ? 'blackSilk' : 'greenStandard'].put(
            x,
            y - 0.76,
            z,
            item.mark * 0.55,
            0,
            0,
            0,
            0.91,
            item.colours.corrupt ? 0x391937 : uniforms[item.colours.enemy].flag,
            brass,
          );
        } else this.sets.cache.put(x, y, z, item.mark * 0.79, 0, 0, 0, 1, 0x6b6e61, 0xeda634);
        this.blob(x, y, z, 1.26);
      }
    }
    if (!o) return;
    if (o.crossing && !o.index)
      for (const crew of o.crossing.crews) {
        const sign = crew.bank ? 1 : -1;
        for (let j = 0; j < Math.ceil(crew.health / 25); j++) {
          const x = crew.x + (j % 2) * 1.1,
            z = crew.z + Math.floor(j / 2) * sign;
          const y = height(x, z);
          this.sets.sapper.put(
            x,
            y,
            z,
            Math.PI * crew.bank + 0.3 * Math.sin(b.time + j),
            j,
            0,
            0,
            1,
            0x335961,
            0xffd451,
            0,
            0,
            0.5 + 0.49 * Math.sin(b.time * 2 + j),
          );
          this.blob(x, y, z, 1);
        }
      }
    const file = { x: 0, z: 0, angle: 0 };
    for (const unit of o.parties) {
      if (unit.settled || (unit.waiting && unit.delay > 0)) continue;
      const face = unit.angle,
        walk = unit.distance * 3.5,
        moving = unit.moving ? 1 : 0;
      const x = unit.x,
        z = unit.z,
        y = height(x, z);
      if (unit.cargo === 'train') {
        this.cart(x, y, z, face, unit.distance, moving);
        continue;
      }
      if (unit.cargo === 'wounded') continue;
      const files = unit.number >= 20 ? 5 : 3;
      for (let i = 0; i < unit.survivors; i++) {
        const depth = Math.floor(i / files) * 0.9;
        if (i % files === 0) unit.behind(depth, file);
        const a = file.angle;
        const side = ((i % files) - (files - 1) / 2) * 0.64;
        let px = file.x + side * Math.cos(a),
          pz = file.z + side * Math.sin(a);
        if (b.ice?.open(px, pz, 0.12) || water(px, pz, b.map, 0.1)) {
          px = file.x;
          pz = file.z;
          if (b.ice?.open(px, pz) || water(px, pz, b.map)) continue;
        }
        const py = height(px, pz);
        const signal =
          i === 1 &&
          (unit.cargo === 'flag' || unit.cargo === 'relic' || (unit.cargo === 'foot' && unit.delay % 3 < 1));
        const type = signal
          ? 'bearer'
          : i === 1 && unit.cargo === 'drummer'
            ? 'drummer'
            : unit.cargo === 'sappers'
              ? 'sapper'
              : unit.cargo === 'register'
                ? 'officer'
                : 'marcher';
        const tint =
          unit.cargo === 'civilians'
            ? i % 2 === 0
              ? 0x874434
              : 0x816645
            : i % 4 === 1
              ? 0x32436b
              : i % 4 === 2
                ? 0x66534b
                : 0x57606f;
        this.sets[type].put(px, py, pz, a, walk + i * 0.43, moving, 0, 0.94, tint, brass);
        if (signal) this.sets.eagle.put(px, py, pz, a, walk, moving, 0, 1, 0x234780, brass);
        this.blob(px, py, pz, 0.9);
      }
    }
  }
  update(b: Battle, selection?: Highlight, litters = fieldLitters(b)) {
    this.rings.count = 0;
    for (const g of this.groups) g.geo.instanceCount = 0;
    this.shadow.count = 0;
    const height = (x: number, z: number) => ground(x, z, b.map);
    if (selection)
      for (const s of b.squads) {
        const co = b.c.companies[s.id];
        const chosen = selection.selected.includes(s.id);
        if (!selection.watch && !chosen && selection.hover !== s.id) continue;
        const riders = mounted(co.arm),
          crews = battery(co.arm);
        for (const p of s.men) {
          if (p.hp <= 0 || (selection.watch && selection.watch !== p)) continue;
          const { x, z, man } = p;
          const y = height(x, z) + (p.lift ?? 0);
          const dx = height(x + 0.5, z) - height(x - 0.5, z),
            dz = height(x, z + 0.5) - height(x, z - 0.5);
          const size = crews && !man.aide ? 2.33 : riders ? 1.82 : 1.04;
          this.matrix.set(size, 0, 0, x, dx * size, 1, dz * size, y + 0.105, 0, 0, size, z, 0, 0, 0, 1);
          if (this.rings.count >= this.rings.instanceMatrix.count) break;
          this.rings.setColorAt(this.rings.count, chosen ? this.gold : this.white);
          this.rings.setMatrixAt(this.rings.count++, this.matrix);
        }
      }
    this.column(b, height);
    for (const s of b.blight?.sources ?? []) {
      const y = height(s.x, s.z) + b.surface.pile(s.x, s.z);
      if (s.kind === 'grave') this.sets.burial.put(s.x, y, s.z, 0.23 * s.number, s.number, 0, 0, 1, 0, 0);
      if (s.phase === 'stirring' || s.phase === 'rising') {
        for (let i = 0; i < 4; i++) {
          const x = s.x + Math.sin((i * Math.PI) / 2) * 3.4,
            z = s.z + Math.cos((i * Math.PI) / 2) * 3.4;
          this.sets.lamp.put(
            x,
            height(x, z) + b.surface.pile(x, z),
            z,
            0.3,
            i,
            0,
            0,
            1 + 0.07 * Math.sin(b.time * 6 + i),
            0,
            0,
          );
        }
      }
    }
    for (const { loaded, x, z, bed, face, pitch } of litters) {
      this.sets[loaded ? 'patient' : 'stretcher'].put(x, bed, z, face, 0, 0, pitch, 1, 0xffffff, 0xffffff);
    }
    for (const g of this.groups) g.flush();
    this.shadow.instanceMatrix.needsUpdate = true;
    this.rings.visible = this.rings.count > 0;
    if (this.rings.count) {
      this.rings.instanceMatrix.needsUpdate = true;
      this.rings.instanceColor!.needsUpdate = true;
    }
  }
}
