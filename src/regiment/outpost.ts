import type { Sculpt } from './mesh';
import type { Mission } from './objectives';
import { ground } from './world';

const pine = 0x965d34,
  wood = 0x4b3024,
  iron = 0x343342,
  brass = 0xe3ae46;
const linen = 0xf2e2bc,
  blue = 0x245099,
  red = 0xa12d2c,
  snow = 0xd6e1e9;

// The lantern is the common visual cue. The cargo and landmark match the
// story of the detachment sent to recover them.
export function drawOutpost(a: Sculpt, site: Mission, map: number) {
  const { x, z, prop } = site;
  a.local(x, ground(x, z, map), z, -0.27, () => {
    a.box(0.68, 1.4, 0.4, 0.085, 2.75, 0.085, wood);
    a.box(0.24, 2.63, 0.4, 1.11, 0.077, 0.1, wood);
    a.box(-0.21, 2.12, 0.4, 0.45, 0.68, 0.45, iron);
    a.tag = 1;
    a.box(-0.21, 2.12, 0.4, 0.48, 0.44, 0.48, 0xffca52);
    a.tag = 0;
    a.cone(-0.21, 2.47, 0.4, 0.42, 0.08, 0.19, 4, iron, 0.79);

    const chest = (color: number) => {
      a.box(-0.16, 0.74, -0.12, 1.15, 0.59, 1.15, color);
      a.box(-0.16, 1.04, -0.12, 1.22, 0.09, 1.21, snow);
      for (const i of [-1, 1]) a.box(-0.16 + i * 0.36, 0.76, -0.12, 0.105, 0.67, 1.19, iron);
      a.box(-0.16, 0.8, 0.48, 0.16, 0.2, 0.07, brass);
    };
    if (prop === 'courier' || prop === 'chest') {
      for (const side of [-1, 1]) {
        a.box(side * 0.64, 0.19, 0, 0.1, 0.13, 2.4, wood);
        a.beam(side * 0.64, 0.2, -1.15, side * 0.64, 0.56, -1.45, 0.11, wood);
      }
      a.box(0, 0.37, 0, 1.62, 0.25, 1.81, pine);
      chest(prop === 'chest' ? linen : 0x804830);
    }
    if (prop === 'chest') {
      for (const [w, d] of [
        [0.18, 0.83],
        [0.72, 0.18],
      ])
        a.box(-0.16, 1.1, -0.12, w, 0.04, d, red);
      a.box(1.23, 0.29, 0.25, 0.81, 0.62, 0.83, linen, 0, 0, -0.15);
      a.box(1.19, 0.32, 0.665, 0.56, 0.11, 0.04, red, 0, 0, -0.15);
      a.box(1.19, 0.32, 0.665, 0.11, 0.49, 0.04, red, 0, 0, -0.15);
    } else if (prop === 'granary') {
      for (const side of [-1, 1]) a.box(side * 0.77, 0.94, -0.24, 0.18, 2.34, 0.2, wood);
      for (let i = 0; i < 3; i++) a.box(0, 0.46 + i * 0.29, -0.29, 1.7, 0.24, 0.12, pine);
      for (const side of [-1, 1]) {
        a.box(side * 0.58, 1.72, -0.25, 1.5, 0.16, 1.69, wood, -side * 0.46);
        a.box(side * 0.58, 1.82, -0.25, 1.5, 0.11, 1.7, snow, -side * 0.46);
      }
      for (const [u, v] of [
        [-0.81, 0.63],
        [-0.05, 0.91],
        [1.23, 0.11],
      ]) {
        a.cone(u, -0.11, v, 0.32, 0.43, 0.66, 7, 0xc19963);
        a.cone(u, 0.55, v, 0.43, 0.15, 0.31, 7, linen);
        a.box(u, 0.91, v, 0.38, 0.15, 0.31, 0xb99066);
      }
    } else if (prop === 'patrol') {
      // A collapsed shelter, two blankets and the patrol's blue pennon.
      for (const side of [-1, 1]) a.box(-0.54 + side * 0.68, 0.7, -0.52, 2.06, 0.1, 2.4, linen, -side * 0.84);
      a.box(-0.49, 1.44, -0.53, 0.15, 0.19, 2.64, wood);
      for (let j = 0; j < 2; j++) {
        a.box(-0.48, 0.21 + j * 0.31, 1.25, 1.39, 0.3, 0.58, j ? 0x97432f : 0x354965);
        for (const side of [-1, 1]) a.box(-0.48 + side * 0.41, 0.21 + j * 0.31, 1.25, 0.1, 0.32, 0.63, wood);
      }
      a.box(0.68, 3.13, 0.4, 0.08, 1.12, 0.08, wood);
      a.box(1.24, 3.25, 0.4, 1.09, 0.6, 0.053, blue);
      a.box(1.48, 3.25, 0.4, 0.18, 0.61, 0.066, linen);
    } else if (prop === 'colours' || prop === 'dispatch') {
      a.box(-0.16, 0.22, -0.12, 1.56, 0.53, 1.26, wood);
      chest(prop === 'colours' ? blue : pine);
      a.box(-0.83, 2.12, -0.66, 0.106, 4.37, 0.106, wood);
      a.cone(-0.83, 4.28, -0.66, 0.19, 0, 0.49, 6, brass);
      if (prop === 'colours') {
        for (const [j, tint] of [blue, linen, red].entries()) {
          a.box(-0.49 + j * 0.66, 3.35 - 0.06 * j, -0.66, 0.675, 1.48, 0.076, tint);
          a.box(-0.49 + j * 0.66, 2.61 - 0.06 * j, -0.66, 0.67, 0.1, 0.089, brass);
        }
        a.box(0.17, 3.29, -0.66, 0.42, 0.42, 0.117, brass, 0.785);
      } else {
        for (let i = 0; i < 2; i++) {
          a.box(-0.83, 3.28 + i * 0.76, -0.66, 2.14, 0.17, 0.2, wood);
          for (const side of [-1, 1]) {
            const u = -0.83 + side * 0.85;
            a.box(u, 3.16 + i * 0.76, -0.66, 0.39, 0.64, 0.41, iron);
            a.tag = 1;
            a.box(u, 3.16 + i * 0.76, -0.66, 0.41, 0.45, 0.44, i ? 0xffce60 : 0xff6545);
            a.tag = 0;
          }
        }
      }
    } else if (prop === 'wheel') {
      for (let i = 0; i < 12; i++) {
        const f = (i * Math.PI) / 6,
          t = f + Math.PI / 6;
        const u = -0.92 + Math.cos(f) * 1.1,
          v = 1.04 + Math.sin(f) * 1.1;
        a.beam(u, v, -0.3, -0.92 + Math.cos(t) * 1.1, 1.04 + Math.sin(t) * 1.1, -0.3, 0.19, wood, 0.22);
        a.beam(-0.92, 1.04, -0.3, u, v, -0.3, 0.084, pine);
      }
      a.box(-0.92, 1.04, -0.28, 0.38, 0.38, 0.59, iron);
      for (let j = 0; j < 3; j++) a.box(0.55, 0.07 + 0.19 * j, 0.77, 1.82, 0.17, 0.56, pine, 0, 0, j * 0.11);
    }
  });
}
