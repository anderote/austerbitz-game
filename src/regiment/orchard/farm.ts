import { Carve, sides, dice } from './carve';
import { shade } from '../mesh';
import { elevation, rail, stoneWall } from './land';

const pine = 0x684022,
  old = 0x443427,
  whitewash = 0xe5ceaa,
  jamb = 0xbaa488;
function opening(s: Carve, x: number, z: number, door = false) {
  const y = door ? 1.007 : 1.45,
    w = door ? 1.13 : 0.917,
    h = door ? 2.037 : 1.312;
  s.box(x, y, z + 0.045, w + 0.15, h + 0.13, 0.144, old);
  s.box(x, y, z + 0.148, w, h, 0.111, door ? 0x432513 : 0x26242b);
  for (const j of sides) {
    for (let i = 0; i < (door ? 6 : 4); i++)
      s.box(
        x + (w * 0.5 + 0.123) * j,
        2.012 - i * 0.333,
        z + 0.122,
        0.223,
        0.317,
        0.238,
        shade(jamb, 1.013 - (i % 3) * 0.073),
      );
    if (door) {
      for (let i = 0; i < 3; i++)
        s.box(
          x + j * (0.095 + 0.182 * i),
          0.994,
          z + 0.213,
          0.169,
          2.027,
          0.068,
          shade(pine, 0.81 + 0.075 * i),
        );
      for (const a of [0.323, 1.737]) s.box(x, a, z + 0.244, w - 0.064, 0.101, 0.058, 0x56381e);
      s.box(x - 0.345, 1.026, z + 0.319, 0.063, 0.083, 0.055, old);
    } else {
      for (let i = 0; i < 3; i++) {
        s.box(
          x + j * (w * 0.5 + 0.166 + i * 0.152),
          y,
          z + 0.226,
          0.147,
          h + 0.119,
          0.089,
          shade(0x586369, 0.828 + i * 0.119),
        );
        s.box(x + j * w * 0.243, y + j * 0.143, z + 0.207, 0.017, h * 0.497, 0.021, 0x55626a);
      }
      for (const k of sides)
        s.box(x + j * (w * 0.5 + 0.313), y + k * 0.484, z + 0.275, 0.456, 0.068, 0.032, 0x3a3b39);
      s.box(x + j * 0.418, y, z + 0.229, 0.057, h, 0.069, 0xb49d78);
    }
  }
  if (!door) {
    s.box(x, y, z + 0.252, 0.057, h, 0.054, 0xb09b81);
    for (const k of sides) s.box(x, y + k * 0.203, z + 0.224, w, 0.058, 0.063, 0x9d8a76);
  }
  s.box(x, y + h * 0.5 + 0.144, z + 0.149, w + 0.534, 0.217, 0.326, 0xcebc9c, 0.017);
  s.box(x, y - h * 0.5 - 0.045, z + 0.198, w + 0.483, 0.142, 0.399, 0xb9a78d);
}

function cottage(s: Carve, seed: number) {
  const rand = dice(seed),
    w = 4.782,
    d = 2.65,
    e = 2.848,
    rise = 1.923;
  s.box(0, 1.193, 0, w * 2, 3.303, d * 2, whitewash);
  for (const j of sides) {
    s.quad(
      [
        [j * w, e, -d * j],
        [j * w, e, d * j],
        [j * w, e + rise, 0],
      ],
      0xd4c0a3,
    );
    for (let k = 0; k < 9; k++)
      for (const t of sides)
        s.box(
          j * (w - 0.176),
          0.157 + k * 0.305,
          t * (d - 0.139),
          0.442 + 0.123 * (k % 2),
          0.29,
          0.453 + 0.115 * (1 - (k % 2)),
          shade(jamb, 0.819 + rand() * 0.314),
        );
    s.box(j * w, 3.475, 0, 0.152, 0.738, 0.471, 0x342a23);
    s.box(j * w, 3.852, 0, 0.207, 0.128, 0.731, jamb);
    for (let i = 0; i < 60; i++) {
      const z = (rand() - 0.5) * d * 2,
        y = 0.194 + rand() ** 2 * 2.572;
      s.box(
        j * w,
        y,
        z,
        0.053,
        0.052 + rand() * 0.169,
        0.123 + rand() * 0.394,
        shade(whitewash, 0.686 + rand() * 0.33),
        0.07,
      );
    }
    s.box(j * (w - 0.114), 0.069, 0, 0.42, 0.568, 2 * d, 0x8d7963);
    for (let i = 0; i < 12; i++)
      s.box(j * w, 0.184, (i - 5.5) * 0.446, 0.281, 0.371, 0.424, shade(jamb, 0.749 + rand() * 0.271));
    s.local(0, 0, 0, j === 1 ? 0 : Math.PI, () => {
      s.box(0, 0.026, d, w * 2, 0.582, 0.127, 0x7f6954);
      for (let i = 0; i < 2; i++) {
        for (let k = 0; k < 24; k++) {
          s.box(
            (k - 11.5) * 0.399 + (i ? 0.114 : 0),
            i * 0.227 + 0.022,
            d + 0.071,
            0.379,
            0.219,
            0.133,
            shade(jamb, 0.796 + rand() * 0.248),
          );
        }
      }
      for (let i = 0; i < 145; i++) {
        const x = (rand() - 0.5) * 2 * w,
          y = 0.377 + rand() ** 1.73 * 2.3;
        s.box(
          x,
          y,
          d,
          0.058 + rand() * 0.317,
          0.047 + rand() * 0.131,
          0.033,
          shade(whitewash, 0.71 + rand() * 0.319),
          0.14 * (rand() - 0.51),
        );
      }
      opening(s, -2.76, d);
      opening(s, 2.67, d);
      opening(s, -0.11, d, true);
    });
  }
  const lip = 0.276,
    rows = 12,
    pitch = Math.atan2(rise, d);
  const run = (d + 0.381) / rows;
  for (const j of sides) {
    const length = (d + 0.383) / Math.cos(pitch);
    s.box(
      0,
      e + rise - ((d + 0.38) * 0.5 * rise) / d,
      j * (d + 0.38) * 0.5,
      w * 2 + 0.513,
      0.189,
      length,
      0x683628,
      0,
      j * pitch,
    );
    for (let k = 0; k < rows; k++) {
      const z = (k + 0.56) * run * j,
        y = e + rise - (Math.abs(z) * rise) / d + 0.154;
      for (let i = 0; i < 39; i++) {
        const x = (i - 19) * 0.261;
        const c = shade(i % 5 === 0 ? 0xbb5837 : 0xb45835, 0.787 + rand() * 0.381);
        const dy = (rand() - 0.35) * 0.022;
        s.box(
          x,
          y + dy,
          z,
          0.254,
          0.088,
          run / Math.cos(pitch) + 0.034,
          c,
          0,
          j * (pitch - 0.112),
          0.017 * (rand() - 0.5),
        );
        s.box(
          x - 0.102,
          y + 0.034 + dy,
          z,
          0.073,
          0.091,
          run / Math.cos(pitch) + 0.033,
          shade(c, 1.13),
          0,
          j * (pitch - 0.102),
        );
      }
    }
    for (let i = 0; i < 16; i++)
      s.box((i - 7.5) * 0.611, e - 0.164, j * (d + 0.14), 0.127, 0.146, 0.423, old, 0, j * pitch);
  }
  for (let i = 0; i < 27; i++)
    s.rod(
      [(i - 13) * 0.381 - 0.206, e + rise + 0.115, 0],
      [(i - 13) * 0.381 + 0.184, e + rise + 0.115, 0],
      0.172,
      0.147,
      shade(0xc06842, 0.88 + rand() * 0.24),
      7,
    );
  for (const x of [-3.571, 3.278]) {
    const h = x < 0 ? 5.63 : 5.31;
    s.box(x, h - 0.929, 0.334, 0.665, 1.857, 0.641, whitewash);
    s.box(x, h - 0.067, 0.334, 0.794, 0.162, 0.724, jamb);
    s.box(x, h + 0.019, 0.334, 0.582, 0.054, 0.469, old);
    for (let i = 0; i < 4; i++)
      s.box(x + ((i % 2) - 0.5) * lip, h - 0.281 - i * 0.141, 0.654, 0.292, 0.1, 0.041, 0xc5a282);
  }
  // Woodshed, stacked logs and a coopered cask on the gable end.
  s.box(-5.902, 2.236, 0.423, 2.706, 0.142, 4.659, 0x7b4130, 0, 0, 0);
  for (let j = 0; j < 12; j++)
    s.box(
      -5.915,
      2.334,
      -1.719 + j * 0.386,
      2.733,
      0.089,
      0.38,
      shade(0xb95931, 0.853 + rand() * 0.293),
      0,
      -0.081,
    );
  for (const k of sides) s.box(-7.056, 1.064, k * 2.068 + 0.442, 0.186, 2.294, 0.176, pine);
  s.box(-7.099, 1.041, 0.429, 0.077, 2.183, 4.112, old);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 6 - i * 0.31; j++) {
      const x = -6.847 + j * 0.285 + (i % 2) * 0.114,
        y = 0.141 + i * 0.245;
      const z = 2.238 + rand() * 0.13;
      s.rod([x, y, 0.442], [x, y, z], 0.148, 0.145, shade(pine, 0.766 + rand() * 0.47), 7);
      s.rod([x, y, z], [x, y, z + 0.035], 0.119, 0.117, shade(0xc19352, 0.819 + rand() * 0.291), 7);
    }
  s.local(-4.371, 0, d + 0.529, 0, () => {
    s.profile(
      0x865233,
      [
        [0, 0.329, 0.329],
        [0.462, 0.407, 0.407],
        [0.961, 0.33, 0.33],
      ],
      12,
    );
    for (const y of [0.081, 0.313, 0.724, 0.882]) {
      const r = 0.41 - 0.163 * Math.abs(0.46 - y);
      s.profile(
        0x3f3733,
        [
          [y, r, r],
          [y + 0.052, r, r],
        ],
        12,
      );
    }
  });
}

export function farmhouse() {
  const s = new Carve();
  s.local(-6.176, elevation(-6.2, -10.7) - 0.028, -11.462, -0.063, () => cottage(s, 138));
  stoneWall(s, -19, -5.896, -8.44, -5.896, 29);
  stoneWall(s, -4.914, -5.896, 3.1, -5.896, 61);
  stoneWall(s, 3.1, -5.896, 3.112, -9.72, 19);
  stoneWall(s, -18, 13.281, -4.302, 13.281, 71);
  stoneWall(s, 3.1, 13.281, 18, 13.281, 43);
  rail(s, 3.19, -9.694, 28.356, -10.01);
  rail(s, 28.356, -10.01, 34.285, -24.5);
  rail(s, -4.11, 14.062, 7.5, 28.2);
  return s.geometry();
}
