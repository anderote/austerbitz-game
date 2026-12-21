import { falls } from '../falls';
import { kitList } from '../quartermaster';
import { uniforms } from '../career';
import type { Orchard } from './set';
import { dice } from './carve';
import { elevation } from './land';
import { type Figure, mounted, musician, risen, stature, infantryman, gun } from './figures';
import { flash, footfall, period, frames, poses, fallFrame, clash } from './poses';

export const companies = [
  ['fusilier', 'Fusilier'],
  ['guard', 'Grenadier'],
  ['light', 'Voltigeur'],
  ['officer', 'Officer'],
  ['sergeant', 'Sergeant'],
  ['drum', 'Drummer'],
  ['colour', 'Eagle bearer'],
  ['fanion', 'Fanion bearer'],
  ['hussar', 'Hussar'],
  ['cuirassier', 'Cuirassier'],
  ['rider', 'Mounted officer'],
  ['piece', 'Field piece'],
  ['crew', 'Gunner'],
  ['porter', 'Battery porter'],
  ['rotary', 'Gatling gun'],
  ['fifer', 'Fifer'],
  ['sapper', 'Sapper'],
  ['torch', 'Torch bearer'],
  ['medic', 'Stretcher bearer'],
  ['mountedColour', 'Mounted standard'],
  ['kettledrum', 'Mounted drummer'],
  ['mountedFifer', 'Mounted fifer'],
  ['mountedMedic', 'Mounted surgeon'],
  ['mountedSapper', 'Mounted sapper'],
] as const;
export const rivals = [
  ['british', 'British line'],
  ['prussian', 'Prussian line'],
  ['austrian', 'Austrian line'],
  ['russian', 'Russian line'],
  ['villager', 'Shambler'],
  ['miller', 'Miller'],
  ['widow', 'Widow'],
  ['runner', 'Runner'],
  ['fallen', 'Fallen soldier'],
  ['fallenMusket', 'Risen musketeer'],
  ['fallenGuard', 'Fallen grenadier'],
  ['fallenOfficer', 'Fallen officer'],
  ['fallenMedic', 'Fallen medic'],
  ['fallenDrum', 'Hollow drummer'],
  ['fallenColour', 'Black standard'],
  ['armoured', 'Armoured dead'],
  ['brute', 'Gravedigger'],
] as const;
export const figures = [...companies, ...rivals] as const;
export const layouts = ['Firing line', 'Column', 'Square', 'Skirmishers', 'Cavalry', 'Battery'] as const;
export const display = ['Motion', 'Poses', 'Turnaround', 'Compare', 'Equipment', 'Falls', 'Melee'] as const;
export const available = (f: Figure, n: number) =>
  n === 4
    ? infantryman(f)
    : n === 5
      ? !gun(f)
      : n === 6
        ? infantryman(f) || mounted(f) || risen(f) || f === 'officer'
        : true;
const four = ['Front', 'Quarter', 'Profile', 'Reverse'];
const upgrades = kitList.muskets.tiers.map((k) => k.name.replace(' muskets', '').replace(' rifles', ''));
const palette = {
  british: 'British',
  austrian: 'Austrian',
  prussian: 'Prussian',
  russian: 'Russian',
} as const;
const gear = (f: Figure, i: number) => {
  const shade = f in palette ? uniforms[palette[f as keyof typeof palette]] : undefined;
  return {
    coat: shade?.coat ?? 0x173164,
    trim: shade?.facing ?? (f === 'light' ? 0x61a540 : 0xd32a27),
    flag: 0x214593,
    kit: i + (i === 2 ? 16 : i === 1 || i === 3 ? 8 : 0),
  };
};
export function plate(f: Figure, view: number, gore = true) {
  const name = figures.find(([id]) => id === f)?.[1] ?? 'Infantry';
  const moving = risen(f) || mounted(f);
  const labels =
    view === 0
      ? [name]
      : view === 3
        ? ['Original', name]
        : view === 2
          ? four
          : view === 4
            ? upgrades
            : view === 5
              ? mounted(f) ? falls.slice(0,6) : falls.filter((_, i) => gore || i !== 6)
              : view === 6
                ? ['Guard', 'Advance', 'Strike', 'Recover']
                : infantryman(f)
                  ? poses
                  : gun(f)
                    ? ['Ready', 'Recoil', 'Load', 'Return']
                    : moving
                      ? ['I', 'II', 'III', 'IV']
                      : four;
  const pitch = gun(f) ? 4.66 : mounted(f) || f === 'colour' ? 3.711 : view === 5 ? 2.731 : 2.304;
  const height =
    f === 'colour' || f === 'mountedColour'
      ? 3.72
      : gun(f)
        ? 2.407
        : mounted(f)
          ? 2.89
          : f === 'guard'
            ? 2.14
            : f === 'fanion'
              ? 2.97
              : 1.98 * stature(f);
  const turn = labels === four;
  const width =
    pitch * (labels.length === 1 ? (gun(f) ? 1.467 : 2.34) : labels.length + (view === 5 ? 0.77 : 0.41));
  return { labels, pitch, height, width, turn };
}
const cycleAt = (t: number, n: number) => Math.min(n - 1, t % n);
export function studio(o: Orchard, f: Figure, view: number, time: number, spin: number) {
  const { labels, pitch, turn } = plate(f, view, o.air.gore);
  const tick = time * 13;
  for (let i = 0; i < labels.length; i++) {
    const x = (i - (labels.length - 1) * 0.5) * pitch;
    const kind = view === 3 && i === 0 ? 'old' : f;
    const angle = (turn ? [Math.PI, 2.346, 1.57, 0.185][i] : gun(kind) ? 2.42 : 1.99) + spin;
    const scale = stature(kind);
    const march = mounted(kind) && !turn;
    if (gun(kind) && (view === 0 || view === 1)) {
      o.battery(
        x,
        0,
        angle,
        view === 0 ? tick : flash + [63, 4, 27, 51][i],
        583 + i,
        true,
        kind === 'rotary',
        view === 1,
      );
      continue;
    }
    if (view === 5) {
      const beat = (time * 1.1) % 2.57;
      const k = Math.max(0, Math.min(1, (beat - 0.33 - i * 0.042) / 0.88));
      o.actors(kind).add(x - 0.23, 0, 0, angle, fallFrame(!o.air.gore && i >= 6 ? i + 1 : i, k), scale, -k);
      continue;
    }
    if (view === 6) {
      const cycle = (time * 1.12) % 1;
      const frame = clash + (footfall - 1) * [0, 0.286, 0.5, cycle][i];
      o.actors(kind).add(x - 0.18, 0, 0, angle, frame, scale);
      continue;
    }
    if (view === 4) {
      const phase = cycleAt(tick, period);
      o.actors(kind).add(x - 0.17, 0, 0, angle, phase, scale, 0, 1, gear(kind, i));
      o.air.cycle(x - 0.17, 0, 0, angle, tick, i, false, i);
      continue;
    }
    const motion = march || risen(kind);
    const frame =
      kind === 'old'
        ? 0
        : turn
          ? infantryman(f)
            ? 14
            : 0
          : view === 1
            ? motion
              ? i * 6
              : gun(kind)
                ? [0, 4, 27, 51][i]
                : frames[i]
            : cycleAt(time * (motion ? 19 : 13), motion ? footfall : period);
    const u = x - (infantryman(kind) && !turn && view !== 3 ? 0.18 : 0);
    const playing = musician(kind) && view === 0;
    o.actors(kind).add(
      u,
      0,
      0,
      angle,
      playing ? cycleAt((time * 112 * period) / 600, period) : (march ? period : 0) + frame,
      scale,
      0,
      1,
      undefined,
      playing && march ? period + frame : 0,
    );
    if (view === 0 && infantryman(kind)) o.air.cycle(u, 0, 0, angle, tick, 48);
  }
}

const middle = 43;
export const paradeGround = [middle, 1, 0] as const;
export function formation(o: Orchard, layout: number, time: number) {
  const rand = dice(274);
  const tick = time * 13,
    right = Math.PI / 2;
  const add = (f: Figure, x: number, z: number, a = right, d = 0, walk = false) => {
    const u = middle + x,
      v = z * 0.981;
    const cycle = tick + d + rand() * 3.1;
    const frame = walk ? period + Math.floor((time * 21 + d) % footfall) : Math.floor(cycle) % period;
    o.add(f, u, v, a, frame, 0.966 + rand() * 0.06, 0, 0.945 + rand() * 0.103);
    if (infantryman(f) && !walk && layout !== 2) o.air.cycle(u, elevation(u, v), v, a, cycle, Math.floor(d));
  };
  if (layout === 0) {
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 24; k++)
        add('fusilier', 1.4 - r * 1.497, (k - 11.5) * 0.949, right, r * 5 + k * 0.159);
    add('colour', -2.88, -1);
    add('officer', -2.78, 1);
    add('rider', -5.46, -3.56);
    add('drum', -3, 3.07);
  } else if (layout === 1) {
    for (let r = 0; r < 12; r++)
      for (let k = 0; k < 6; k++)
        add(
          r === 3 && k === 2 ? 'colour' : r === 3 && k === 3 ? 'drum' : r < 2 ? 'guard' : 'fusilier',
          7.16 - r * 1.362,
          (k - 2.5) * 1.097,
          right,
          r * 0.815 + rand(),
          true,
        );
    add('officer', 8.759, -0.491, right, 0, true);
    add('rider', 4.672, -5.218, right, 2, true);
  } else if (layout === 2) {
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 12; k++)
        for (let r = 0; r < 2; r++) {
          const angle = right * j,
            side = 6.907 - r * 1.339;
          const t = (k - 5.5) * (r ? 0.883 : 1.139);
          add(
            j === 2 ? 'guard' : 'fusilier',
            side * Math.sin(angle) + t * Math.cos(angle),
            -side * Math.cos(angle) + t * Math.sin(angle),
            angle,
            j * 8 + r * 2,
          );
        }
    add('colour', 0, -1.16);
    add('drum', -0.58, 1.217);
    add('officer', 2.104, -0.6);
    add('rider', -2.633, -2.941);
  } else if (layout === 3) {
    for (let i = 0; i < 24; i++)
      add(
        'light',
        4.69 - Math.floor(i / 8) * 5 + rand() * 2.31,
        ((i % 8) - 3.5) * 3.131 + rand() * 1.8,
        right + (rand() - 0.5) * 0.83,
        rand() * 62,
      );
    add('officer', -6.987, 3.41);
  } else if (layout === 4) {
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 8; k++)
        add(
          k < 4 ? 'hussar' : 'cuirassier',
          4.132 - j * 4.052,
          (k - 3.5) * 2.2 + (k < 4 ? -1.647 : 1.647),
          right,
          rand() * 23,
        );
    add('rider', -1.22, -0.173);
  } else {
    for (let j = 0; j < 4; j++) {
      const z = (j - 1.5) * 5.687;
      o.battery(middle + 1, z * 0.981, right, tick + 13 * j, 36 + j);
    }
    add('officer', -5.306, 0.243);
    add('rider', -5.155, -5.818);
  }
}
