import { Sculpt } from './mesh';

const iron = 0x292939,
  gold = 0xf9c35e,
  cream = 0xf8e1ad,
  wood = 0x8d5230,
  leather = 0x512f2d;
export function wagonGeometry() {
  const s = new Sculpt();
  // White canvas over a slatted bed. Each wheel is tagged about its own axle.
  for (const side of [-1, 1]) {
    s.box(0.41 * side, 0.94, -1.32, 0.089, 0.12, 2.84, wood, 0, -0.04);
    s.box(0.41 * side, 1, -2.5, 0.118, 0.22, 0.15, gold);
  }
  for (const end of [-1, 1]) {
    s.box(0, 0.6, end * 0.93, 2.15, 0.17, 0.17, iron);
    for (const side of [-1, 1]) {
      const x = side * 1.01,
        z = end * 0.93;
      s.tag = end === 1 ? 29 : 28;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6,
          b = a + Math.PI / 6;
        s.beam(
          x,
          0.6 + 0.558 * Math.cos(a),
          z + 0.558 * Math.sin(a),
          x,
          0.6 + 0.558 * Math.cos(b),
          z + 0.558 * Math.sin(b),
          0.117,
          iron,
        );
        if (!(i % 2)) s.beam(x, 0.6, z, x, 0.6 + 0.545 * Math.cos(a), z + 0.545 * Math.sin(a), 0.071, wood);
      }
      s.box(x, 0.6, z, 0.295, 0.21, 0.21, leather);
      s.box(x + side * 0.154, 0.6, z, 0.077, 0.136, 0.136, gold);
      s.tag = 0;
    }
  }
  s.box(0, 0.81, 0, 1.76, 0.19, 3.1, leather);
  for (let i = 0; i < 4; i++) s.box(0, 1 + i * 0.128, 0.17, 1.65, 0.115, 2.56, i % 2 ? 0xb77d40 : wood);
  for (const x of [-0.83, 0.83]) for (const z of [-0.89, 0, 1.33]) s.box(x, 1.21, z, 0.07, 0.613, 0.13, iron);
  for (let i = -3; i <= 3; i++) {
    const angle = (i * Math.PI) / 7;
    s.box(
      0.78 * Math.sin(angle),
      1.52 + 0.82 * Math.cos(angle),
      0.18,
      0.39,
      0.1,
      2.79,
      i % 2 ? 0xe7c790 : cream,
      -angle,
    );
    for (const z of [-0.93, 0.3, 1.27])
      s.box(0.78 * Math.sin(angle), 1.52 + 0.82 * Math.cos(angle), z, 0.391, 0.128, 0.061, leather, -angle);
  }
  for (const z of [-1.14, 1.52]) {
    s.tag = 6;
    s.box(0, 1.76, z, 1.54, 0.612, 0.101, cream);
    s.box(0, 2.113, z, 1.08, 0.25, 0.1, cream);
    s.tag = 0;
    for (const x of [-0.56, 0.56]) s.box(x, 1.84, z, 0.047, 0.74, 0.14, cream);
  }
  s.box(0, 1.54, 1.61, 0.83, 0.49, 0.13, leather);
  s.tag = 7;
  s.box(0, 1.54, 1.7, 0.343, 0.283, 0.064, gold);
  s.tag = 0;
  s.box(0, 1.09, -1.31, 1.17, 0.086, 0.48, wood);
  s.box(0, 1.386, -1.42, 0.448, 0.527, 0.31, 0x203657);
  s.box(0, 1.763, -1.47, 0.31, 0.31, 0.33, 0xf1b579);
  s.box(0, 1.98, -1.52, 0.43, 0.15, 0.483, iron);
  for (const i of [-1, 1]) {
    s.beam(i * 0.24, 1.53, -1.369, i * 0.204, 1.385, -1.88, 0.135, 0x284378);
    s.beam(i * 0.115, 1.14, -1.504, i * 0.117, 0.775, -1.715, 0.184, iron);
    s.beam(i * 0.19, 1.37, -1.88, i * 0.26, 1.65, -3.175, 0.03, leather);
  }
  return s.geometry();
}
// The retreat columns use the standard animation rig with winter coats
// and bedrolls. Fewer faces per file leave room for the fighting units.
export function coatGeometry() {
  const s = new Sculpt();
  for (const side of [-1, 1]) {
    s.tag = side > 0 ? 1 : 2;
    s.box(side * 0.132, 0.4, 0, 0.19, 0.615, 0.212, 0x3a3e4a);
    s.box(side * 0.132, 0.089, -0.047, 0.227, 0.154, 0.314, iron);
    s.tag = side > 0 ? 3 : 4;
    s.box(0.31 * side, 1, -0.094, 0.153, 0.494, 0.24, 0x575c67, 0, 0.16 * side);
  }
  s.tag = 6;
  s.box(0, 0.93, 0, 0.539, 0.792, 0.365, 0x535263);
  s.box(0, 0.63, 0.02, 0.562, 0.36, 0.406, 0x535263);
  s.tag = 0;
  s.box(0, 1.485, 0, 0.35, 0.36, 0.361, 0xde9771);
  s.box(0, 1.723, -0.047, 0.398, 0.255, 0.4, iron);
  s.box(0, 1.634, -0.158, 0.417, 0.059, 0.356, iron);
  s.box(0, 1.375, 0, 0.39, 0.09, 0.435, cream);
  s.box(0, 1.01, 0.243, 0.45, 0.49, 0.226, leather);
  s.box(0, 1.294, 0.292, 0.614, 0.173, 0.204, 0xd4bb91);
  s.box(0.202, 1.276, 0.244, 0.057, 0.821, 0.081, wood, 0, -0.19);
  return s.geometry();
}

// A broken limber, its slatted crate, and a folded canvas roll.
export function chestGeometry() {
  const s = new Sculpt();
  s.box(0, 0.49, 0, 1.56, 0.85, 1.04, leather);
  for (let j = 0; j < 4; j++) s.box(0, 0.19 + j * 0.194, 0, 1.61, 0.168, 1.1, j % 2 ? 0x966239 : 0xb77d40);
  s.box(0, 0.949, 0, 1.68, 0.113, 1.17, wood);
  for (const side of [-1, 1]) {
    s.box(0.567 * side, 0.54, 0, 0.118, 1.02, 1.21, iron);
    s.box(0.567 * side, 0.805, 0.614, 0.08, 0.08, 0.021, gold);
    s.box(0, 0.769, 0.581 * side, 0.264, 0.253, 0.091, gold);
  }
  s.box(0.1, 1.151, 0, 1.19, 0.296, 0.57, cream);
  for (const x of [-0.29, 0.46]) s.box(x, 1.147, 0, 0.096, 0.323, 0.59, leather);
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5,
      b = ((j + 1) * Math.PI) / 5;
    const x = 1.21 + 0.59 * Math.sin(a),
      z = 0.32 + 0.59 * Math.cos(a);
    s.beam(x, 0.09, z, 1.21 + 0.59 * Math.sin(b), 0.09, 0.32 + 0.59 * Math.cos(b), 0.1, iron);
    if (j % 2 === 0) s.beam(1.21, 0.11, 0.32, x, 0.12, z, 0.067, wood);
  }
  return s.geometry();
}
