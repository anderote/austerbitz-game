import { shade, type Sculpt } from './mesh';

// A winter roadstead. The hulls rest on the ice with their guns run in.
// Construct the hull as a set of frames, narrowing at both ends and lifting
// the gunwale from waist to bow. Local +X is forward.
export function frigate(
  a: Sculpt,
  winter = true,
  colours: [number, number, number] = [0xbc3a29, 0xfff6dc, 0x304b85],
  vertical = false,
) {
  const iron = 0x26212a,
    timber = 0x654130,
    tar = 0x322928,
    rope = 0x392d28,
    ochre = 0xc89043,
    trim = 0xf2c771,
    spar = 0xaf7841,
    canvas = 0xe1c99b,
    snow = winter ? 0xf4f1e1 : 0xd69d54;
  const frames = [
    [-12.8, 2.44, 0.95],
    [-10.7, 3.16, 0.42],
    [-7, 3.57, 0.12],
    [-3, 3.65, 0.02],
    [4, 3.65, 0],
    [8.8, 3.27, 0.19],
    [11.3, 2.49, 0.31],
    [12.92, 1.15, 0.56],
    [13.61, 0.13, 0.87],
  ];
  const paint: [[number, number, number], ...[number, number, number][]] = [
    [-1.1, 0.71, 0x754333],
    [0.3, 0.9, 0x4b3026],
    [1.02, 0.97, 0x282329],
    [1.36, 1, ochre],
    [2.38, 0.99, iron],
    [2.74, 0.97, timber],
    [3.64, 0.93, 0x47322a],
    [3.94, 0.94, trim],
    [4.06, 0.96, snow],
    [4.15, 0.96, snow],
  ];
  for (let k = 1; k < frames.length; k++) {
    const [x, w, up] = frames[k - 1],
      [v, r, dy] = frames[k];
    for (let j = 1; j < paint.length; j++) {
      const [h, n, c] = paint[j - 1],
        [l, m] = paint[j];
      for (const side of [-1, 1]) {
        const q: [number, number, number][] = [
          [x, h + up, w * n * side],
          [v, h + dy, r * n * side],
          [v, l + dy, r * m * side],
          [x, l + up, w * m * side],
        ];
        a.quad(side > 0 ? q : q.reverse(), shade(c, k % 2 ? 0.99 : 1.035));
      }
    }
    a.quad(
      [
        [x, 3.64 + up, -w * 0.93],
        [x, 3.64 + up, w * 0.93],
        [v, 3.64 + dy, r * 0.93],
        [v, 3.64 + dy, -r * 0.93],
      ],
      winter ? 0xc3b4a0 : 0x986138,
    );
    for (const s of [-1, 1]) {
      a.beam(x, 4.18 + up, s * w * 0.94, v, 4.18 + dy, s * r * 0.94, 0.14, snow);
      const num = Math.round((v - x) * 1.21);
      for (let i = 0; i < num; i++) {
        const t = i / num;
        a.box(
          x + t * (v - x),
          3.87 + up + (dy - up) * t,
          (w + (r - w) * t) * s * 0.936,
          0.105,
          0.55,
          0.11,
          tar,
        );
      }
    }
  }
  // Black gun ports, the stern gallery and two gilded quarter lanterns.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const x = -10 + i * 1.95,
        bend = Math.max(0, Math.abs(x) - 6),
        z = (3.65 - 0.085 * bend) * side,
        y = 1.85 + bend * 0.069;
      a.box(x, y, z, 0.85, 0.71, 0.14, iron, 0, 0, (x < 0 ? 1 : -1) * side * bend * 0.042);
      a.box(x, y + 0.39, z + 0.09 * side, 0.91, 0.13, 0.21, 0x813c2c);
      a.beam(x, y, z, x, y, z + 0.23 * side, 0.27, 0x11141c);
    }
    a.box(-12, 4.26, side * 2.66, 2.55, 1.03, 0.42, tar);
    a.box(-12, 4.72, side * 2.72, 2.63, 0.18, 0.47, trim);
    a.box(-12.63, 5.12, side * 2.55, 0.35, 0.68, 0.38, 0xfddb77);
    a.cone(-12.63, 5.46, side * 2.55, 0.36, 0.08, 0.35, 5, tar);
    a.beam(11, 3.43, side * 2.63, 14.4, 4.42, 0.12 * side, 0.24, trim);
  }
  a.box(-12.56, 2.44, 0, 0.65, 4.75, 4.78, tar, 0.085);
  a.box(-11, 4.54, 0, 3.84, 0.64, 5.2, timber);
  a.box(-11.26, 4.95, 0, 3.7, 0.23, 5.45, snow);
  for (let i = -2; i <= 2; i++) a.box(-12.97, 3.66, i * 0.89, 0.14, 0.77, 0.64, 0x759093);
  for (const y of [3.1, 4.14, 4.61]) a.box(-12.96, y, 0, 0.21, 0.15, 5.19, trim);
  a.box(0, 3.89, 0, 3.76, 0.51, 2.14, tar);
  for (let i = -2; i <= 2; i++) a.box(0.66 * i, 4.17, 0, 0.27, 0.12, 1.97, timber);
  a.beam(9, 3.24, 0, 18.5, 6.59, 0, 0.36, spar);
  a.beam(13.31, 1.56, 0, 18.4, 6.6, 0, 0.103, rope);
  // Standing rigging, ratlines, tops and furled courses.
  const spars = [
    [-8.1, 15.3, 3.91],
    [-1.69, 21.7, 6.15],
    [6.43, 18.4, 5.45],
  ];
  for (const [i, [x, h, w]] of spars.entries()) {
    const mid = h * 0.62;
    a.cone(x, 3.53, 0, 0.33, 0.22, mid - 3.53, 8, spar);
    a.cone(x, mid, 0, 0.205, 0.11, h - mid, 7, timber);
    for (let y = 5.35; y < mid - 0.6; y += 1.62) a.cone(x, y, 0, 0.345, 0.321, 0.22, 8, tar);
    a.cone(x, mid - 0.58, 0, 0.34, 1.14, 0.45, 8, tar);
    a.cone(x, mid - 0.14, 0, 1.16, 1.16, 0.21, 8, ochre);
    a.cone(x, h - 0.14, 0, 0.21, 0.22, 0.27, 7, trim);
    for (const side of [-1, 1]) {
      const outer = i ? 3.42 : 3.28;
      for (const t of [-1, 0, 1]) {
        a.beam(x - 0.84 + t * 1.28, 4.22, outer * side, x, mid, side * 0.23, 0.086, rope);
        if (t !== 0) a.beam(x - 0.57 + t * 0.82, mid, side * 0.6, x, h - 0.66, 0, 0.065, rope);
      }
      for (let j = 1; j < 10; j++) {
        const t = j / 12,
          y = 4.22 + (mid - 4.22) * t,
          z = side * (outer + (0.23 - outer) * t);
        a.beam(x - 2.12 * (1 - t), y, z, x + 0.44 * (1 - t), y, z, 0.061, rope);
      }
    }
    for (let j = 0; j < 3; j++) {
      const span = w * (1 - j * 0.24),
        y = [mid - 1.26, h * 0.765, h * 0.914][j];
      a.beam(x + 0.25, y, -span, x + 0.25, y, span, 0.21 - j * 0.035, tar);
      for (const side of [-1, 1]) {
        a.beam(x + 0.24, y, side * span, x, h - 0.29, 0, 0.074, rope);
        if (!j) a.beam(x + 0.25, y, side * span, x - 3.8, 4.2, side * 2.63, 0.068, rope);
      }
      for (let s = -2; s <= 2; s++) {
        a.box(
          x + 0.42,
          y - 0.16,
          span * s * 0.338,
          0.39,
          (j ? 0.26 : 0.43) + (2 - Math.abs(s)) * 0.066,
          span * 0.305,
          s % 2 ? canvas : snow,
        );
        a.box(x + 0.42, y - 0.16, span * s * 0.338, 0.45, j ? 0.45 : 0.59, 0.076, 0x92724b);
      }
    }
    const [tx, ty] = spars[i + 1] ?? [18.5, 6.6];
    a.beam(x, h - 0.4, 0, tx, i < 2 ? ty * 0.54 : ty, 0, 0.106, rope);
    a.beam(x, mid - 0.27, 0, tx, i < 2 ? 4.38 : ty, 0, 0.1, rope);
  }
  a.beam(-12.28, 4.71, 0, -13.6, 10.41, 0, 0.19, timber);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      a.box(
        -13.88 - i * 0.93,
        9.68 - j * 0.53 - 0.15 * i,
        0.13 + i * 0.22,
        0.99,
        0.558,
        0.11,
        colours[vertical ? i : j],
        0.14,
        0,
        0.21,
      );
    }
  if (winter)
    for (const s of [-1, 1])
      for (let i = 0; i < 17; i++) {
        const x = -11 + 0.935 * ((i * 7) % 25);
        a.box(
          x,
          0.085,
          (3.81 + 0.3 * (i % 4) - Math.max(0, Math.abs(x) - 7) * 0.25) * s,
          1 + (i % 3) * 0.45,
          0.23 + (i % 5) * 0.044,
          0.43 + (i % 4) * 0.23,
          i % 3 ? 0xd4dfdf : 0x99b5c2,
          -0.09 * (i % 4),
          0.08 * i,
          0.31 * i,
        );
      }
}

// Small, overlapping flat-bottomed boats are tied cross-current. Both
// gunwales project beyond the deck and disappear with it on a breach.
export function bridgeOfBoats(a: Sculpt, x: number, y: number, z: number, breadth: number, length: number) {
  const number = Math.max(2, Math.floor((length - 3) / 3.35)),
    gap = (length - 4) / number;
  const timber = 0x4a2c1e,
    gold = 0xcc9053;
  for (let i = 0; i < number; i++) {
    a.local(x, y, z + gap * (i - (number - 1) / 2), 0, () => {
      const end = breadth * 0.5 + 1.7,
        w = Math.min(1.18, gap * 0.36);
      a.box(0, -0.54, 0, end * 2, 0.53, w * 1.87, i % 2 ? 0x896048 : 0x75513b);
      for (const s of [-1, 1]) {
        a.box(0, -0.3, s * w, end * 2, 0.64, 0.16, timber);
        a.box(s * end + 0.03 * s, -0.24, 0, 0.16, 0.8, w * 2.04, timber);
        for (const dir of [-1, 1]) {
          a.beam(s * breadth * 0.44, -0.32, dir * w, s * (end + 0.47), 0.21, dir * w, 0.22, timber);
          a.beam(s * (end + 0.47), 0.21, dir * w, s * (end + 1.69), 0.46, dir * 0.11, 0.21, timber);
          a.beam(s * end, -0.07, dir * w, s * (end + 1.58), 0.23, dir * 0.12, 0.44, 0x81563a);
          a.beam(s * end, 0.19, dir * w, s * (end + 1.58), 0.5, dir * 0.12, 0.075, gold);
        }
        a.box(s * (end + 0.11), -0.17, 0, 0.68, 0.51, w * 1.46, 0x704429);
        a.box(s * (end - 0.62), -0.064, 0, 0.38, 0.15, 2 * w, 0xb1774e);
        a.box(s * (end + 1.38), 0.24, 0, 0.26, 1.24, 0.25, timber);
        if (i < number - 1) a.beam(s * (end + 1.38), 0.67, 0, s * (end + 1.38), 0.67, gap, 0.095, 0xa27c46);
      }
    });
  }
}
