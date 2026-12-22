import type { MainBody } from './army-strength';
import { studyOf } from './battlefields';
import { mountedScreen } from './russian-columns';
import type { Axis } from './battle-tactics';
import { scene } from './road';
import type { EnemyLine } from './enemy-drill';
import { guardFiles, guardSection } from './opposition';
import type { Rival } from './career';
import type { Man, Mob } from './battle';
import {
  arena,
  bankWidth,
  river,
  bridgeWidth,
  crossing,
  brook,
  clamp,
  crossings,
  type Point,
  type Sector,
} from './world';

export type Detachment = {
  axis?: Axis;
  post?: Point;
  avenue?: Point;
  shoreBattery?: boolean;
  drill?: EnemyLine;
  level?: number;
  rival?: Rival;
  flankGuard?: boolean;
  salvos?: number;
  // Assault detachments fire a short volley before closing with bayonets.
  volleyTime?: number;
  number: number;
  center: number;
  approach: number;
  size: number;
  lost: number;
  shock: number;
  colours: boolean;
  retreat: boolean;
  cavalry: boolean;
  guard: boolean;
};
export type Trooper = {
  watch?: import('./night-watch').Watch;
  station?: Point;
  loophole?: { house: import('./geography').Feature; at: Point; lift: number; look: number };
  guidon?: boolean;
  unit: Detachment;
  role: 'line' | 'officer' | 'standard' | 'horse' | 'guard' | 'crew';
  row: number;
  flank: number;
  file: number;
  aim: number;
  stood: number;
  shot: number;
  reloadSpan?: number;
  delay: number;
  salvos: number;
  retreating: number;
  target?: Man | Mob;
};
export type Deployment = Point & { time: number; goal: number; troop: Trooper };
const russianNames = {
  crew: 'Russian field gun',
  line: 'Russian infantry',
  guard: 'Russian grenadier',
  horse: 'Russian hussar',
  officer: 'Russian officer',
  standard: 'Russian standard',
};
// Match the displayed company level even in long campaigns. Combat bonuses
// approach their original twenty-grade limits without a hard level cutoff.
export function enemySkill(level = 1) {
  const promotions = Math.max(0, level - 1);
  return promotions / (promotions + 40);
}
export const enemyGrade = (level: number) =>
  (level >= 17
    ? 'Elite'
    : level >= 12
      ? 'Veteran'
      : level >= 7
        ? 'Seasoned'
        : level >= 3
          ? 'Regular'
          : 'Conscript') +
  ' Lv ' +
  level;
export const troopName = (p: Trooper) =>
  (p.role === 'horse' && p.unit.number % 2 === 0
    ? 'Russian cuirassier'
    : p.role === 'line' && p.unit.flankGuard
      ? 'Russian light infantry'
      : russianNames[p.role]
  ).replace('Russian', p.unit.rival ?? 'Russian') +
  ' · ' +
  (p.unit.level ? enemyGrade(p.unit.level) + ' · ' : '') +
  (p.unit.retreat
    ? 'Retreating'
    : p.unit.number +
      (p.role === 'crew' ? ' Bty · ' : ' Regt · ') +
      (p.unit.size - p.unit.lost) +
      '/' +
      p.unit.size);
// Count mounted companies without allocating the full formation for a report.
export function horseCompanies(day: number, wave: number, total: number, pitched = false, map?: number) {
  const field = map == null ? undefined : scene(map);
  const screen = studyOf(field)?.mounted?.[wave-1] ?? (field?.name === 'Waterloo' && wave === 1 ? (total >= 940 ? 3 : total >= 520 ? 2 : 1)
    : field?.field?.chapter === 'russia' ? mountedScreen(field.name, wave) : 0);
  const line = (pitched && total >= 720) || (day >= 2 && wave > 1 && total >= 300)
    ? Math.min(3, Math.ceil(total / 1200)) : 0;
  // Leave enough foot soldiers for an officer, a flag and a file escort.
  return Math.max(line, Math.min(screen, Math.max(0, Math.floor((total - 30) / horseStrength))));
}
export const horseStrength = 48;
// Companies assemble in staggered echelons, concertina through the three
// openings in the river and spread back into files on the opposite bank.
export function formColumns(
  map: number,
  wave: number,
  day: number,
  front: Sector,
  total: number,
  frontage = 43,
  pitched = false,
  riders = horseCompanies(day,wave,total,pitched,map),
) {
  return ranksOf(map,wave,day,front,total,Math.min(riders,Math.max(0,Math.floor((total - 30) / horseStrength))),frontage);
}
// The horse screen belongs to the main wave. Each supporting regiment
// used to request the whole screen again, multiplying the advertised
// cavalry by the number of flanks and filling field posts with riders.
export function footColumn(map:number,wave:number,day:number,front:Sector,total:number) {
  return ranksOf(map,wave,day,front,total,0,43);
}
function ranksOf(map:number,wave:number,day:number,front:Sector,total:number,horse:number,frontage:number) {
  const deployments: Deployment[] = [];
  if (total <= 0) return deployments;
  const width = arena(map).right;
  // The vanguard deploys as a continuous front. Smaller fast cavalry
  // formations take an outer lane. The next line follows behind the first.
  const infantry = total - horse * horseStrength;
  const foot = Math.max(1, Math.ceil(infantry / 144)),
    count = foot + horse;
  const wings = Math.min(Math.floor((width - 15) / 27), total >= 1700 ? 4 : total >= 880 ? 3 : 2);
  const widthScale = 0.81 + 0.17 * clamp((frontage - 43) / 42, 0, 1);
  const lanes = [0];
  const flip = front === 0 ? -1 : front === 2 ? 1 : wave % 2 === 0 ? -1 : 1;
  for (let j = 1; j <= wings; j++) lanes.push(flip * j, -flip * j);
  const lineWidth = lanes.length;
  for (let group = 0; group < count; group++) {
    const cavalry = group >= foot;
    const size = cavalry ? horseStrength : Math.floor(infantry / foot) + Number(group < infantry % foot);
    const lane = lanes[group % lineWidth],
      echelon = Math.floor(group / lineWidth);
    const center = crossings[map][lane < 0 ? 0 : lane > 0 ? 2 : 1];
    const approach = cavalry ? Math.sign(lane || flip) * Math.min(width - 14, (wings + 1) * 27) : lane * 27;
    const guard = !cavalry && day >= 3 && (group + wave) % 4 === 0;
    const files = cavalry ? 12 : Math.min(21, Math.ceil(size / 6));
    const unit: Detachment = {
      rival: scene(map)?.rival,
      number: (wave - 1) * 50 + group + 1,
      size,
      lost: 0,
      shock: 0,
      center,
      approach,
      colours: true,
      retreat: false,
      cavalry,
      guard,
    };
    for (let i = 0; i < size; i++) {
      const row = Math.floor(i / files),
        file = i % files,
        width = Math.min(files, size - row * files);
      const offset = (file - (width - 1) / 2) * (cavalry ? 1.98 : 1.27);
      const role = cavalry
        ? 'horse'
        : i === Math.floor(files / 2)
          ? 'standard'
          : i === Math.floor(files / 2) - 1
            ? 'officer'
            : guard
              ? 'guard'
              : 'line';
      const slot = clamp(approach * widthScale, -frontage, frontage) + offset * 0.92;
      deployments.push({
        x: approach + offset,
        z: arena(map).front - 6 - row * (cavalry ? 2.36 : 1.43) - Math.min(2, group % 3) * 2.4,
        goal: slot,
        time: echelon * 4.35 + (cavalry ? 2.8 : Math.abs(lane) * 0.38) + 0.05,
        troop: {
          unit,
          guidon: cavalry && i === Math.floor(files / 2),
          role,
          row,
          file,
          flank: offset,
          aim: 0,
          stood: 0,
          shot: 0,
          delay: 0,
          salvos: 0,
          retreating: 0,
        },
      });
    }
  }
  return deployments;
}
// Sections follow the lead echelon. Each has its own morale and lane,
// distinct from the neighbouring regiments on either flank.
export function gunSections(map: number, wave: number, total: number, frontage: number, posts = 0) {
  const sections: Deployment[] = [];
  // On a surveyed defence a section cannot span two gates. Split before
  // mustering so each has a real post, morale and line of fire. Neither
  // the number of guns nor the wave's manpower changes.
  const count = Math.max(Math.ceil(total / 4), Math.min(4,total,posts));
  for (let i = 0; i < count; i++) {
    const size = Math.floor(total / count) + Number(i < total % count);
    const offset = ((i + 0.5) / count - 0.5) * 1.52 * frontage;
    const x = offset + (wave % 2 ? -6 : 6);
    const group = formColumns(map, wave, 1, 1, size);
    const u = group[0].troop.unit;
    u.number = (wave - 1) * 50 + 36 + i;
    u.approach = x;
    u.center = river(map) ? crossing(x, map) : x;
    for (let k = 0; k < size; k++) {
      const d = group[k],
        t = d.troop;
      t.role = 'crew';
      t.row = 0;
      t.file = k;
      t.flank = (k - (size - 1) / 2) * 3.45;
      d.x = d.goal = x + t.flank;
      d.time = 2.05 + 0.32 * i + 0.14 * k;
      sections.push(d);
    }
  }
  return sections;
}
export function flankColumn(
  map: number,
  wave: number,
  day: number,
  number: number,
  x: number,
  total: number,
) {
  const ranks = footColumn(map, wave, day, 1, total);
  const at = river(map) ? crossing(x, map) : x;
  for (const d of ranks) {
    const t = d.troop;
    t.unit.number = wave * 50 - 10 + number;
    t.unit.flankGuard = true;
    t.unit.center = at;
    t.unit.approach = x;
    // Reserve serial numbers for small supporting echelons if present.
    d.x = x + t.flank;
    d.z -= (t.unit.number % 3) * 2.2;
    d.goal = x + t.flank * 0.8;
    d.time += 0.22 * number;
  }
  return ranks;
}
export function columnPath(z: Mob, map: number) {
  const soldier = z.troop!,
    u = soldier.unit,
    mid = u.center,
    dz = z.z - brook(mid, map);
  const start = u.approach + soldier.flank;
  if ((u.flankGuard || Math.abs(z.goalX) > 56) && z.z > 8)
    return { x: Math.sign(z.x) * 44 + soldier.flank * 0.5, z: z.z + 13 };
  if (!river(map)) {
    const mix = clamp(
      (z.z + Math.max(64, Math.abs(start) * 0.87)) / Math.max(48, Math.abs(start) * 0.87 - 14),
      0,
      1,
    );
    return { x: start + (z.goalX - start) * mix, z: z.z + 7 };
  }
  // Dress toward the correct crossing before reaching the bank. Distant
  // flank columns have a longer approach than the men straight ahead.
  const bank = Math.max(4.15,bankWidth[map]+0.5);
  if (dz < -bank - 11.85) {
    const mix = clamp(1 + (dz + bank + 11.85) / (Math.abs(u.approach - mid) + 13), 0, 1);
    return { x: start + (mid - u.approach) * mix, z: z.z + 5 };
  }
  const spread = clamp((Math.abs(dz) - bank) / 11.5, 0, 1);
  const bridgeFiles = Math.abs(mid) <= 5 ? 5 : 3;
  const lane =
    (((soldier.file % bridgeFiles) - (bridgeFiles - 1) * 0.5) * (bridgeWidth(mid) - 1.8)) / bridgeFiles;
  const wide = dz < 0 ? mid + soldier.flank : z.goalX;
  const tx = mid + lane + (wide - mid - lane) * spread;
  // Keep an off-centre straggler on the dry bank until inside the deck.
  const turn = Math.abs(z.x - mid) > bridgeWidth(mid) * 0.5 - 0.52;
  const tz = turn && dz < -1 ? brook(mid, map) - bank - 2.25 : z.z + 4.8;
  return { x: tx, z: tz };
}
export function loseTrooper(t: Trooper) {
  const u = t.unit;
  u.lost++;
  // The same headcount can represent very different losses of nerve.
  // Weight the casualty once, so a fresh order never rewrites old losses.
  u.shock += (t.stood >= 0.5 ? 0.87 : 1.11) * (1 - enemySkill(u.level) * 19 * 0.009);
  if (t.role === 'standard' || t.guidon) u.colours = false;
  if (u.shock >= Math.ceil(u.size * (u.guard ? 0.8 : u.colours ? 0.69 : 0.52))) u.retreat = true;
}

// Start outside the enemy deployment line. Successive echelons arrive
// together on the announced approach. After entry they share the horde's
// normal crowd, path, gradient and collision rules.
export function hollowColumns(map: number, front: Sector, total: number, frontage: number) {
  const result = [];
  const lanes = front === 1 ? 11 : 9;
  const middle = (front - 1) * Math.max(0, frontage - 36);
  const edge = arena(map).front;
  for (let i = 0; i < total; i++) {
    const section = Math.floor(i / guardSection);
    const rank = Math.floor((i % guardSection) / guardFiles);
    const file = (i % guardFiles) - (guardFiles - 1) / 2;
    const lane = section % lanes;
    const offset = Math.ceil(lane / 2) * (lane % 2 ? -1 : 1);
    const x = middle + offset * 7.9 + file * 1.21;
    result.push({
      x,
      z: edge - 6 - rank * 1.34,
      goal: x * 0.96,
      time: 0.7 + Math.floor(section / lanes) * 2.18 + Math.abs(offset) * 0.13,
      kind: rank === 1 && file === 0 ? ('captain' as const) : ('hollow' as const),
      guard: true,
    });
  }
  return result;
}

// The neighbouring army arrives in complete squadrons and battalions.
// Each element has its own leader, morale and orders. It never consumes
// the men earmarked for the centre's scripted objectives.
export function mainBodyColumns(map: number, wave: number, day: number, body: MainBody) {
  const groups: Deployment[] = [];
  const { approaches, mounted } = body;
  const feet = body.attackers - mounted * horseStrength;
  const count = Math.ceil(feet / 140);
  const span = approaches.length;
  for (let i = 0; i < count + mounted; i++) {
    const cavalry = i >= count;
    const group = cavalry ? i - count : i;
    const lane = group % span;
    const rank = Math.floor(group / span);
    const x = approaches[cavalry ? span - 1 - lane : lane];
    const size = cavalry ? horseStrength : Math.floor(feet / count) + Number(i < feet % count);
    const rows = ranksOf(map, wave, day, 1, size, Number(cavalry), Math.abs(x));
    for (const d of rows) {
      const t = d.troop;
      t.unit.number = 1000 + i;
      t.unit.flankGuard = true;
      t.unit.center = river(map) ? crossing(x, map) : x;
      t.unit.approach = x;
      d.x = x + t.flank;
      d.goal = x + t.flank * 0.88;
      d.time = 0.35 + rank * 5 + lane * 0.21 + (cavalry ? 2.1 : 0);
      groups.push(d);
    }
  }
  return groups;
}
