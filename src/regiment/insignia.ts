import { pictogram } from './pictograms';
import { battery } from './units';
import { guardGroup } from './guard';
import type { Arm, Livery, Soldier, Campaign } from './regiment';

const marks: Record<string, string> = {
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  coin: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6l4 6-4 6-4-6Z',
  horse: 'M3 21q0-7 5-11L6 8l4-1 2-5 3 4 4 1 3 8-3 2-4-3-2 1 2 6ZM16 9h1',
  lance: 'M3 21 17 7m-3 0 7-4-4 7M6 14l4 4',
  wheel: 'M4 20a6 6 0 1 1 10 0M9 19v-8m-5 5h10M4 8l15-5 2 5-11 4M14 15l8 4',
  growth: 'M4 18l8-6 8 6M4 11l8-6 8 6',
  gate: 'M2 21V5h4v16H2Zm16 0V5h4v16h-4ZM6 8h12M6 12h12M6 16h12M9 8v13m6-13v13M1 5l3-3 3 3m10 0 3-3 3 3',
  fort: 'M3 21V6h4v3h10V6h4v15H3ZM9 21v-5a3 3 0 0 1 6 0v5M12 9V2l6 2-6 2M3 12h4m10 0h4',
  wall: 'M3 20V4h4v4h3V4h4v4h3V4h4v16ZM3 12h18M3 16h18M7 12v4m10-4v4m-5 0v4',
  aim: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 1v6m0 10v6M1 12h6m10 0h6M11 12h2',
  halt: 'M5 5h14v14H5z',
  hold: 'M3 3l18 18M14 3a9 9 0 0 1 7 10M3 10a9 9 0 0 0 10 11M10 3h1M3 8V7M21 16v1M17 21h-1',
  pivot: 'M6 7l.5-5m-.5 5 6 1M6 7a9 9 0 1 1-3 7',
  close: 'M5 5l14 14M5 19 19 5',
  menu: 'M3 6h18M3 12h18M3 18h18',
  minus: 'M4 12h16',
  plus: 'M4 12h16M12 4v16',
  play: 'M7 4l13 8-13 8z',
  pause: 'M8 4v16M16 4v16',
  right: 'm8 4 8 8-8 8',
  back: 'm15 4-8 8 8 8',
  next: 'M3 4l8 8-8 8m10-16 8 8-8 8',
  ok: 'm4 13 5 5L20 6',
  help: 'M8 8c0-6 9-6 9 0 0 4-5 3-5 8m0 3v1',
  info: 'M12 5v1m-3 4h3v9m-3 0h6',
  sound: 'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',
  mute: 'M3 9h4l6-5v16l-6-5H3zM16 9l6 6m-6 0 6-6',
  book: 'M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  flag: 'M5 22V3M3 3h4M5 5c5-6 10 5 16 0v10c-6 5-11-6-16 0',
  line: 'M2 8h20v3H2zM2 15h20v3H2z',
  column: 'M7 2h4v4H7zM13 2h4v4h-4zM7 8h4v4H7zM13 8h4v4h-4zM7 14h4v4H7zM13 14h4v4h-4zM7 20h4v2H7zM13 20h4v2h-4z',
  shield: 'M12 2q3 3 9 3c0 9-3 14-9 17C6 19 3 14 3 5q6 0 9-3ZM12 5v13',
  square: 'M3 4h18v16H3zM7 8h10v8H7z',
  cart: 'M2 6h3l3 10h12l2-10H6m3-3h8l2 3M4 10h17M10 6v10m6-10v10M10 19a2 2 0 1 0 0 .1M21 19a2 2 0 1 0 0 .1',
  star: 'M12 1l3.2 7.4 7.8.5-5.8 5.3 1.7 7.8-6.9-4.2L5.1 22l1.7-7.8L1 8.9l7.8-.5z',
  award:
    'M7 14 4 22l5-2 3 2 2-6 3 6 1-4 4 1-5-7M19 9a7 7 0 1 1 0-.1ZM12 5l1 3h3l-2.5 1.9 1 2.8L12 11l-2.5 1.7 1-2.8L8 8h3z',
  stores: 'M3 5h18v15H3zM3 8h18M3 17h18M6 8v9m12-9v9M6 8l12 9M6 17l12-9',
  tent: 'M1 20 14 3M10 3l13 17H1M8 20l4-7 4 7M12 13v7',
  sun: 'M17 12a5 5 0 1 1 0-.1M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  snow: 'M12 2v20m-3-18 3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 17 21 7M3 11l4-2-1-4m12 14-1-4 4-2M3 13l4 2-1 4M18 5l-1 4 4 2',
  medic: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  moon: 'M18 3a10 10 0 1 0 3 14A11 11 0 0 1 9 4a10 10 0 0 0 9-1ZM18 5v6m-3-3h6',
  crown: 'M3 6l5 4 4-7 4 7 5-4-2 11H5zM5 20h14M12 10v3',
  people: 'M15.5 7a3.5 3.5 0 1 1 0-.01M5 20q0-7 7-7t7 7zM3 6q-1 4 3 4m15-4q1 4-3 4M1 18q0-5 4-5m18 5q0-5-4-5',
  guard: 'M4 4l8 5 8-5v5l-8 5-8-5zM4 13l8 5 8-5m-16 4 8 5 8-5',
  light: 'M2 22 17 7M7 17Q5 4 22 2q-1 8-4 10l-5 1 2 2q-4 4-8 2Z',
  hammer: 'M4 19 15 8l2 2L6 21H3zm6-15 3-2 9 9-3 3zm-7 0 4 3-1 2-4-2q-1 6 6 5m6 2 6 6',
  eye: 'M2 12Q12-2 22 12 12 26 2 12ZM15 12a3 3 0 1 0 0 .1',
  scout: 'M21.5 12A9.5 9.5 0 1 1 21.5 11.9M17 7l-3 7-7 3 3-7zM12 2V0M12 24v-2',
  fire: 'M12 22Q1 20 6 9l2 4q5-4 3-11 8 3 6 13l3-4q3 9-8 11Zm0 0q-4-3 1-9 5 7-1 9Z',
  fence: 'M3 22V6l2-3 2 3v16M10 22V6l2-3 2 3v16M17 22V6l2-3 2 3v16M1 10h22M1 17h22',
  thorns: 'M2 20 8 4m0 16L2 4m7 16 6-16m0 16L9 4m7 16 6-16m0 16L16 4M1 13h22',
  drum: 'M4 9q8-3 16 0v10q-8 3-16 0ZM4 9l4 10 4-11 4 11 4-10M2 2l12 5m8-5L10 7',
  horn: 'M5 11l14-7v14L5 13H2v-2h3m2 3q0 9 7 2m3-11v12m5-10v8',
  skull:
    'M8 20v-3q-5-1-5-7c0-10 18-10 18 0q0 6-5 7v3zh8m-6-2v2m4-2v2M10 10a2 2 0 1 1 0-.1M18 10a2 2 0 1 1 0-.1M12 13l-1 2h2z',
  home: 'M2 11 12 3l10 8M5 10v11h14V10m-9 11v-7h4v7',
  edit: 'm4 16 11-11 4 4L8 20l-5 1zm11-11 2-2q2-2 4 2l-2 4M4 16l4 4',
  reset: 'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
  camera: 'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1 0-.1',
  grave: 'M6 20V9c0-8 12-8 12 0v11M3 21h18M12 7v8M9 10h6',
  wait: 'M6 3h12M6 21h12M8 3q0 6 4 9t4 9m0-18q0 6-4 9t-4 9',
  save: 'M3 3h14l4 4v14H3zM8 3v6h8V3M7 21v-8h10v8',
};
export const icon = (name: string) =>
  pictogram(name) ??
  (typeof Path2D === 'undefined' || typeof document === 'undefined'
    ? `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${marks[name] || marks.star}"/></svg>`
    : skillMark(name, 4));
const badges = new Map<string, string>();
// Use the same silhouettes at every size. Quantize the ink to three tones
// so each icon reads as an enamel pin at this tiny pixel grid.
export function skillMark(name: string, color: number) {
  const key = name + '-' + color,
    existing = badges.get(key);
  if (existing) return existing;
  const sprite = pictogram(name);
  if (sprite) return sprite;
  const c = document.createElement('canvas');
  c.width = c.height = 18;
  const a = c.getContext('2d')!;
  a.scale(0.75, 0.75);
  const shape = new Path2D(marks[name] ?? marks.star);
  a.lineWidth = 2.3;
  a.lineJoin = 'round';
  a.lineCap = 'round';
  a.stroke(shape);
  const pixels = a.getImageData(0, 0, 18, 18);
  const tones = [
    [255, 197, 106],
    [163, 215, 255],
    [164, 227, 162],
    [255, 218, 147],
    [240, 206, 137],
  ][color]!;
  for (let i = 0; i < pixels.data.length; i += 4) {
    const alpha = pixels.data[i + 3];
    if (alpha <= 48) {
      pixels.data[i + 3] = 0;
      continue;
    }
    const amount = alpha > 168 ? 1 : 0.69;
    for (let k = 0; k < 3; k++) pixels.data[i + k] = Math.min(255, tones[k] * amount + (i < 425 ? 22 : 0));
    pixels.data[i + 3] = 255;
  }
  if (color === 4) {
    // Ink a dark one-pixel silhouette to stay legible on both light and navy tabs.
    const bytes = pixels.data,
      old = bytes.slice();
    for (let y = 0; y < 18; y++)
      for (let x = 0; x < 18; x++) {
        const i = (y * 18 + x) * 4;
        if (!old[i + 3] && [x ? i - 4 : i, x < 17 ? i + 4 : i, i - 72, i + 72].some((n) => old[n + 3])) {
          bytes[i] = 33;
          bytes[i + 1] = 36;
          bytes[i + 2] = 48;
          bytes[i + 3] = 255;
        }
      }
  }
  a.putImageData(pixels, 0, 0);
  const html =
    '<img class="' +
    (color === 4 ? 'icon pixel-icon' : 'skill-art') +
    '" alt="" draggable="false" src="' +
    c.toDataURL() +
    '">';
  badges.set(key, html);
  return html;
}
export const eagle = `<svg class="eagle" aria-hidden="true" viewBox="0 0 100 88" fill="currentColor">
  <path d="M34 17h32v68L50 74 34 85Z" fill="#992a25" stroke="#edbf6a" stroke-width="2"/><path d="M44 21v57l6-4 6 4V21" fill="#e8debf"/><path d="M35 18h9v60l-9 6" fill="#284576"/>
  <g stroke="#211b1b" stroke-width="1.6" stroke-linejoin="round">
  <path id="wing" d="M48 39Q32 9 21 14L2 9q4 11 20 12L4 19q5 10 20 10L9 27q7 10 19 10L16 36q6 9 15 7l-7 5q10 4 17-1l-6 8 14-5Z"/><use href="#wing" transform="translate(100) scale(-1 1)"/>
  <path d="M53 48l9 12-8-2-4 7-4-7-8 2 9-12Q35 34 44 25c2-3 2-8-6-6l4-5 10 1 3 12q12 9-2 21Z"/>
  <path d="M43 6l4 3 3-6 3 6 5-3-2 7H45Z"/>
  <path d="M42 31h16v10l-8 8-8-8Z" fill="#874431" stroke="#ffdd91"/>
  </g><path d="M50 33l2 4 4 1-3 2 .5 4-3.5-2-3.5 2 .5-4-3-2 4-1Z"/>
</svg>`;

// Small original pixel portraits, drawn on a 40 x 46 grid, for the muster book and command tray.
const cache = new Map<string, string>();
export function companyPortrait(c: Campaign, ci: number, soldier?: Soldier) {
  return portrait(c.companies[ci].arm, ci, c.livery, soldier, !!guardGroup(c, ci));
}
export function portrait(
  arm: Arm,
  ci: number,
  livery: Livery,
  soldier?: Soldier,
  imperial = false,
  specialist?: number,
) {
  const id = soldier?.id ?? [7, 2, 29, 4, 5, 12][ci] ?? ci * 13 + 3;
  const key = [
    id,
    arm,
    livery,
    ci % 2,
    imperial,
    soldier?.role,
    specialist,
    soldier?.personal?.scars?.join(','),
    soldier?.personal?.medals?.join(','),
  ].join('-');
  if (cache.has(key)) return cache.get(key)!;
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 46;
  const ctx = c.getContext('2d')!;
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const black = '#101423',
    shadow = '#22243a',
    brass = '#d99b3b',
    gold = '#ffdf86',
    white = '#fff0c2',
    light = '#55617a';
  const tall = imperial || arm === 'grenadier' || arm === 'guard';
  const officer = soldier?.role === 'officer' || specialist === 2 || specialist === 3;
  const trim = arm === 'light' ? '#b0ce5b' : arm === 'guard' || officer ? gold : '#ef4935';
  const coat = imperial
    ? '#19376b'
    : livery === 'royal'
      ? '#94231d'
      : livery === 'chasseurs' || arm === 'light'
        ? '#18635d'
        : '#264e98';
  const tan = ['#ca7650', '#b5643f', '#c6754b', '#935336'][id % 4];
  const skin = ['#f2ad6e', '#e79e61', '#ffbc7e', '#ca8653'][id % 4];
  const hair = ['#553028', '#a5542f', '#342222', '#593725', '#3e2a2d', '#9f8171'][id % 6];
  // Profile, neck, ear and hair.
  rect(12, 16, 16, 18, black);
  rect(15, 29, 11, 9, tan);
  rect(14, 18, 15, 12, tan);
  rect(19, 20, 10, 11, skin);
  rect(21, 28, 7, 5, skin);
  rect(20, 32, 7, 1, tan);
  rect(22, 21, 7, 2, white);
  rect(27, 23, 4, 4, skin);
  rect(28, 26, 4, 2, skin);
  rect(30, 26, 2, 1, white);
  rect(28, 27, 2, 1, tan);
  rect(25, 23, 5, 1, hair);
  rect(26, 24, 2, 1, black);
  rect(28, 24, 1, 1, white);
  rect(19, 26, 4, 2, '#de7d54');
  rect(24, 29, 5, 1, tan);
  rect(24, 30, 4, 1, '#933e2b');
  rect(11, 19, 6, 10, hair);
  rect(13, 28, 4, 4, hair);
  rect(16, 20, 4, 4, hair);
  rect(17, 23, 2, 5, hair);
  rect(14, 24, 3, 4, skin);
  rect(14, 25, 2, 2, tan);
  if (id % 3 || tall) {
    rect(23, 28, 6, 1, hair);
    rect(21, 29, 5, 1, hair);
    rect(20, 30, 3, 1, hair);
    rect(28, 29, 2, 1, hair);
  }
  if (id % 4 === 0) {
    rect(17, 28, 4, 4, hair);
    rect(20, 31, 6, 3, hair);
  }
  // High collar, epaulettes and leather straps.
  rect(11, 32, 9, 5, black);
  rect(12, 33, 8, 3, trim);
  rect(13, 32, 7, 1, gold);
  rect(7, 36, 23, 10, black);
  rect(4, 39, 31, 9, black);
  rect(2, 42, 36, 6, black);
  rect(7, 37, 23, 10, coat);
  rect(4, 40, 31, 7, coat);
  rect(19, 36, 5, 10, shadow);
  rect(4, 39, 11, 3, trim);
  rect(27, 37, 7, 3, trim);
  rect(6, 38, 9, 1, gold);
  for (let i = 0; i < 5; i++) rect(4 + i * 2, 41, 1, 3, i % 2 ? brass : trim);
  for (let i = 0; i < 10; i++) {
    rect(13 + i, 36 + i, 4, 1, white);
    rect(28 - Math.floor(i * 0.55), 36 + i, 3, 1, '#e2cd9e');
  }
  rect(22, 39, 2, 2, gold);
  rect(23, 43, 2, 2, gold);
  // Shako, fur cap or bicorne.
  rect(10, 10, 19, 10, black);
  rect(17, 19, 15, 2, black);
  rect(28, 21, 6, 1, black);
  rect(19, 19, 12, 1, light);
  rect(14, 20, 1, 4, brass);
  rect(15, 22, 1, 3, gold);
  if (officer) {
    rect(4, 14, 31, 5, black);
    rect(8, 11, 23, 5, black);
    rect(13, 7, 14, 5, black);
    rect(13, 7, 14, 1, gold);
    rect(8, 11, 6, 1, brass);
    rect(27, 11, 4, 1, brass);
    rect(16, 9, 2, 9, brass);
    rect(15, 12, 4, 4, gold);
    rect(16, 13, 2, 2, '#c42d26');
  } else if (tall) {
    rect(9, 5, 21, 13, black);
    rect(11, 3, 17, 6, black);
    rect(14, 2, 11, 2, black);
    for (let i = 0; i < 43; i++)
      rect(10 + ((i * 7) % 19), 5 + ((i * 33) % 13), 2, 1, i % 4 ? shadow : '#393345');
    rect(20, 11, 8, 7, brass);
    rect(21, 11, 6, 5, gold);
    rect(23, 12, 2, 3, brass);
  } else {
    rect(9, 7, 21, 6, black);
    rect(10, 8, 4, 8, shadow);
    rect(11, 8, 2, 7, light);
    rect(9, 7, 21, 1, gold);
    rect(9, 8, 21, 1, brass);
    rect(10, 16, 19, 1, brass);
    rect(23, 12, 5, 5, brass);
    rect(24, 11, 3, 5, gold);
    rect(25, 11, 1, 3, white);
    rect(23, 7, 5, 4, white);
    rect(24, 8, 3, 2, '#cb3226');
  }
  rect(15, 4, 2, 9, brass);
  rect(13, 2, 5, 6, trim);
  rect(14, 1, 3, 7, trim);
  rect(14, 2, 2, 3, gold);
  if (imperial) {
    if (!officer) {
      rect(9, 10, 2, 7, brass);
      rect(10, 15, 4, 2, gold);
      rect(12, 17, 5, 1, white);
      rect(17, 16, 3, 1, white);
      rect(19, 14, 2, 2, white);
      rect(8, 16, 3, 3, brass);
      rect(8, 16, 2, 2, gold);
      rect(20, 10, 9, 2, brass);
      rect(21, 10, 7, 1, gold);
      rect(22, 12, 5, 1, white);
      rect(24, 13, 1, 3, white);
    }
    rect(11, 1, 4, 7, trim);
    rect(10, 2, 5, 3, trim);
    rect(11, 0, 4, 2, '#f1432e');
    rect(14, 2, 1, 4, white);
    rect(4, 39, 11, 1, gold);
    rect(5, 40, 1, 4, brass);
    rect(7, 40, 1, 4, brass);
    rect(27, 37, 7, 1, gold);
  }
  if (arm === 'cuirassier') {
    rect(9, 10, 20, 9, '#89a5bc');
    rect(13, 9, 13, 8, '#cedfeb');
    rect(20, 10, 4, 7, '#fff8e4');
    rect(9, 17, 20, 2, brass);
    rect(8, 6, 17, 3, gold);
    rect(7, 3, 16, 3, black);
    rect(6, 5, 5, 10, black);
    rect(4, 11, 5, 19, black);
    rect(2, 23, 4, 9, shadow);
    rect(13, 37, 17, 9, '#7488a3');
    rect(16, 38, 10, 8, '#cfdded');
    rect(22, 38, 2, 8, white);
    rect(16, 36, 13, 3, gold);
  }
  if (arm === 'hussar') {
    rect(9, 8, 12, 9, '#93232e');
    rect(10, 8, 2, 8, '#cd3844');
    rect(8, 9, 12, 1, gold);
    rect(13, 10, 3, 4, brass);
    rect(11, 37, 20, 9, '#ac1e31');
    for (let i = 0; i < 3; i++) rect(12, 38 + i * 3, 17, 1, gold);
    rect(7, 37, 6, 9, white);
    rect(4, 38, 6, 8, '#305795');
  }
  if (battery(arm) && !soldier) {
    const metal =
      arm === 'gatling' ? gold : arm === 'six' ? '#de914a' : arm === 'twelve' ? '#c3a062' : '#9caac7';
    rect(12, 33, 21, 9, black);
    rect(15, 33, 15, 5, metal);
    rect(23, 30, 12, 6, metal);
    rect(30, 27, 8, 8, metal);
    rect(34, 28, 4, 6, black);
    if (arm === 'gatling') {
      rect(23, 26, 5, 8, brass);
      rect(22, 24, 7, 3, gold);
      rect(26, 32, 10, 1, black);
    }
    for (let d = 9; d >= 0; d--)
      for (let j = 0; j < 32; j++) {
        const a = (j * Math.PI) / 16;
        if (d > 6 || d < 3 || j % 4 === 0)
          rect(
            Math.round(13 + d * Math.sin(a)),
            Math.round(35 + d * Math.cos(a)),
            2,
            2,
            d === 9 ? black : d === 8 ? brass : d === 7 ? gold : d < 3 ? brass : '#c98837',
          );
      }
  }
  if (soldier?.role === 'sergeant') {
    rect(10, 15, 19, 1, gold);
    for (const y of [37, 41]) {
      for (let i = 0; i < 6; i++) {
        rect(3 + i, y + Math.floor(i / 2), 1, 2, gold);
        rect(13 - i, y + Math.floor(i / 2), 1, 2, brass);
      }
    }
  } else if (soldier?.role === 'drummer' || soldier?.role === 'fifer') {
    for (let i = 0; i < 3; i++) rect(12, 37 + i * 3, 17, 1, gold);
    if (soldier.role === 'drummer') {
      rect(23, 36, 14, 10, black);
      rect(24, 37, 12, 8, brass);
      rect(24, 39, 12, 5, '#a12828');
      for (let i = 0; i < 12; i++) rect(24 + i, 39 + Math.abs((i % 8) - 4), 1, 1, white);
    } else {
      for (let i = 0; i < 16; i++) {
        rect(10 + i, 35 - Math.floor(i / 3), 1, 2, black);
        rect(10 + i, 35 - Math.floor(i / 3), 1, 1, i % 3 === 0 ? brass : gold);
      }
    }
  } else if (soldier?.role === 'medic') {
    rect(3, 35, 11, 11, white);
    rect(7, 36, 3, 9, '#a12828');
    rect(4, 39, 9, 3, '#a12828');
  }
  if (soldier?.personal) {
    const { scars, medals } = soldier.personal;
    if (scars?.includes('eye')) {
      rect(17, 19, 6, 1, black);
      rect(21, 20, 4, 2, black);
      rect(23, 21, 3, 2, black);
      rect(25, 23, 4, 4, black);
      rect(25, 23, 3, 1, shadow);
    }
    if (scars?.includes('cheek') || scars?.includes('burn')) {
      rect(20, 25, 1, 2, '#86392a');
      rect(21, 27, 1, 2, '#ab3e2b');
      rect(22, 29, 1, 1, tan);
    }
    for (let j = 0; j < Math.min(3, medals?.length ?? 0); j++) {
      const x = 11 + 4 * j;
      rect(x, 40, 3, 5, black);
      rect(x, 39, 3, 3, ['#bb4036', '#78abd9', '#46936a'][j]);
      rect(x + 1, 39, 1, 3, white);
      rect(x, 42, 3, 2, gold);
      rect(x + 1, 44, 1, 1, brass);
    }
  }
  if (specialist !== undefined) {
    if (specialist < 2) {
      // Wool cap, rolled brim, shirt, apron and brass buckle.
      ctx.clearRect(0, 0, 40, 19);
      const wool = specialist ? '#7d2e25' : '#405065';
      rect(10, 12, 20, 8, black);
      rect(13, 9, 14, 5, black);
      rect(14, 10, 12, 4, wool);
      rect(11, 13, 18, 6, wool);
      rect(9, 16, 22, 4, black);
      rect(10, 17, 20, 2, specialist ? '#bf5941' : '#778498');
      rect(5, 39, 29, 7, '#ecd8aa');
      rect(10, 36, 5, 10, '#74432e');
      rect(26, 36, 3, 10, '#74432e');
      rect(10, 40, 19, 6, '#623523');
      rect(11, 39, 3, 2, brass);
      if (specialist) {
        rect(18, 30, 11, 5, hair);
        rect(23, 34, 5, 2, hair);
        rect(21, 29, 9, 1, hair);
      }
    }
    if (specialist === 2 || specialist === 0) {
      rect(18, 23, 13, 1, brass);
      rect(24, 22, 5, 5, black);
      rect(25, 23, 3, 3, '#9bc4cb');
      rect(25, 23, 1, 2, white);
      rect(30, 22, 2, 4, black);
      rect(31, 23, 1, 2, white);
    }
    if (specialist === 2) {
      rect(15, 36, 13, 10, white);
      rect(20, 37, 3, 8, '#ac2924');
      rect(17, 40, 9, 3, '#ac2924');
    }
    if (specialist === 3) {
      rect(9, 37, 10, 8, '#82392b');
      rect(9, 37, 10, 1, gold);
      rect(13, 39, 2, 3, brass);
    }
    if (specialist === 6) {
      // Civilian travelling hat, cockade and a high folded collar.
      ctx.clearRect(0, 0, 40, 19);
      rect(10, 7, 19, 12, black);
      rect(11, 8, 17, 9, '#342a44');
      rect(12, 8, 4, 9, '#534466');
      rect(10, 14, 19, 3, '#a7764b');
      rect(6, 17, 29, 3, black);
      rect(5, 16, 5, 2, black);
      rect(12, 13, 5, 5, brass);
      rect(13, 14, 3, 3, white);
      rect(14, 15, 1, 1, '#bf3931');
      rect(8, 29, 10, 9, hair);
      rect(5, 37, 29, 9, '#342a44');
      rect(8, 33, 18, 5, '#6b3f69');
      rect(11, 35, 15, 2, '#ae7690');
      rect(22, 38, 5, 7, '#6b3f69');
      rect(21, 37, 3, 3, gold);
    }
    if (specialist === 5) {
      rect(10, 32, 10, 5, '#52602b');
      rect(13, 34, 6, 2, '#829739');
      rect(14, 36, 4, 8, '#55632d');
    }
  }
  if (ci % 2 === 1) {
    ctx.translate(40, 0);
    ctx.scale(-1, 1);
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(c, 0, 0);
  }
  const image = c.toDataURL();
  cache.set(key, image);
  return image;
}
