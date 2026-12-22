import { breathing, waking } from './bedroll';
import { gallopSpeed } from '../riding';
import { strokeTime } from '../close-order';
import { fieldRole } from '../colour-party';
import { fieldLitters } from '../litter';
import { rotaryFrame } from './crew-motion';
import { servicePose } from './battery';
import type { CompanyCast } from './cast';
import { type Figure, mounted, gun, infantryman, musician } from './figures';
import {
  alternateStart,
  gallopStart,
  carryStart,
  liftStart,
  clash,
  fallFrame,
  footfall,
  hitStart,
  period,
} from './poses';
import { braid, coloursOf, darkLegs, enemyFlag, medal, scarred, type Uniform } from './wardrobe';
import { guardGroup } from '../guard';
import { uniforms, type Rival } from '../career';
import { wingBlue, wingTrim } from '../wings';
import { bodyAngle, bodyCentre } from '../surface';
import {
  STEP,
  fallDuration,
  riseKind,
  type FallenDress,
  riseDuration,
  strains,
  type Battle,
  type Corpse,
  type Man,
  type Strain,
} from '../battle';
import type { Trooper } from '../columns';
import { sentryPosition } from '../rear';
import type { Silk } from '../spoils';
import type { Echo } from '../blight';
import { arena, ground, clamp } from '../world';
import { colours, type Arm, type Company, type Job } from '../regiment';
import { mounted as riding, battery } from '../units';
import { fallStyle } from '../falls';

export type Stage = Pick<CompanyCast, 'inside' | 'begin' | 'put' | 'flush' | 'detail'> & { ink?: number; bed?: CompanyCast['bed'] };
const TAU = Math.PI * 2;
const cycleFrame = (a: number) => ((Math.abs(a) * footfall) / TAU) % footfall;
const stepFrame = (a: number) => Math.min(footfall - 1, cycleFrame(a));
const runningPose = (f: Figure, charge: boolean, phase: number) =>
  mounted(f) ? (charge ? gallopStart : period) + cycleFrame(phase) : period + stepFrame(phase);
function gait(
  p: Man,
  field: Stage,
  f: Figure,
  frame: number,
  x: number,
  y: number,
  z: number,
  uniform: Uniform,
) {
  let turn = 0,
    stride = 0;
  if (
    p.moving &&
    (infantryman(f) || frame < period || (frame >= clash && !(mounted(f) && runningFrame(frame))))
  ) {
    let k = stepFrame(p.walk);
    if (infantryman(f)) {
      const dx = (p.bearing ?? p.face) - p.face;
      let d = Math.atan2(Math.sin(dx), Math.cos(dx));
      if (Math.abs(d) > Math.PI / 2) {
        d -= Math.sign(d) * Math.PI;
        k = footfall - 1 - k;
      }
      turn = clamp(d, -0.74, 0.74);
    }
    stride = mounted(f) ? runningPose(f, (p.gallop ?? 0) > 0.48, p.walk) : period + k;
  }
  field.put(
    f,
    x,
    y,
    z,
    p.face,
    frame,
    sizeOf(p.man.id),
    0,
    1 + 0.72 * p.hit,
    uniform,
    undefined,
    stride,
    turn,
  );
}
const idle = (time: number, id: number) => Math.floor(time * 15 + Math.abs(id) * 7) % period;
import { sizeOf, scalePiece, torchFrame } from './sockets';
const runningFrame = (k: number) => k >= gallopStart && k < gallopStart + footfall;
const strike = (f: Figure, progress: number, variant: number) =>
  (variant % 2 ? alternateStart(f) : clash) + (footfall - 1) * clamp(progress, 0, 1);
const stagger = (progress: number) => hitStart + Math.round(11 * clamp(progress, 0, 1));
const gold = 0xffcd53;
const rivals: Record<string, Uniform> = {};
for (const [id, u] of Object.entries(uniforms))
  rivals[id] = {
    coat: u.coat,
    trim: u.facing,
    flag: u.flag,
    kit: enemyFlag | 8 | (id === 'Prussian' ? darkLegs : id==='Maltese' ? 1<<11 : 0),
  };
const allied = { coat: wingBlue, trim: wingTrim, flag: wingTrim, kit: 8 | (1 << 11) };
const dressing = { coat: 0xe6d5ab, trim: 0xb92822, flag: 0xf6f6eb, kit: 0 };
const truce = { ...rivals.Russian, flag: wingTrim };
const envoy = { ...rivals.Maltese, flag: 0xfffff9, trim:0xfffee9, kit:enemyFlag|8 };
const foreign = (id?: Rival) => rivals[id ?? 'Russian'];

export function troopModel(arm: Arm, role: Job, aide = false): Figure {
  if (riding(arm)) {
    if (role === 'bearer') return 'mountedColour';
    if (role === 'officer') return 'rider';
    if (role === 'drummer') return 'kettledrum';
    if (role === 'fifer') return 'mountedFifer';
    if (role === 'medic') return 'mountedMedic';
    if (role === 'sapper') return 'mountedSapper';
    return arm === 'cuirassier' ? 'cuirassier' : 'hussar';
  }
  if (battery(arm) && !aide) return arm === 'gatling' ? 'rotary' : 'piece';
  if (role === 'bearer') return 'colour';
  if (role === 'drummer') return 'drum';
  if (role === 'fifer' || role === 'officer' || role === 'medic' || role === 'sapper' || role === 'torch')
    return role;
  if (arm === 'light') return 'light';
  if (arm === 'guard' || arm === 'grenadier') return 'guard';
  return role === 'sergeant' ? 'sergeant' : 'fusilier';
}
// A promoted captain renders beside the loading team. The piece and its
// attendants remain a single participant in the simulation.
export function batteryLead(arm: Arm, role: Job): Figure {
  if (role === 'private' || role === 'sergeant') return 'crew';
  return troopModel(arm, role, true);
}
export function enemyModel(role: Trooper['role'], heavy = false, light = false): Figure {
  if (role === 'horse') return heavy ? 'cuirassier' : 'hussar';
  if (role === 'officer') return 'officer';
  if (role === 'standard') return 'colour';
  if (role === 'guard') return 'guard';
  if (role === 'crew') return 'piece';
  return light ? 'light' : 'fusilier';
}
export function foe(kind: Strain, id: number, echo?: Echo['role']): Figure {
  if (echo === 'flag') return 'fallenColour';
  if (echo === 'drum') return 'fallenDrum';
  if (echo === 'captain') return 'fallenOfficer';
  if (echo === 'line' || echo === 'straggler') return 'fallen';
  if (kind === 'marshal') return 'armoured';
  if (kind === 'brute') return 'brute';
  if (kind === 'runner') return 'runner';
  if (kind === 'captain') return 'fallen';
  if (kind === 'hollow') return id % 2 ? 'armoured' : 'fallen';
  return id % 5 === 1 ? 'widow' : id % 3 === 1 ? 'miller' : 'villager';
}
export function regiment(b: Battle, co: Company, i: number) {
  const scheme = colours[b.c.livery];
  const veteran = guardGroup(b.c, i);
  const colour = veteran
    ? 0x11295d
    : b.c.livery === 'empire'
      ? co.arm === 'hussar'
        ? 0x214283
        : co.arm === 'light'
          ? 0x173963
          : 0x172f62
      : scheme.coat;
  const trim =
    co.arm === 'light'
      ? 0x64a53a
      : co.arm === 'hussar'
        ? gold
        : co.arm === 'guard' || veteran
          ? 0xe22b1d
          : scheme.trim;
  const uniform = coloursOf(co, colour, trim, b.c.standardRank);
  return { uniform, nco: { ...uniform, trim: gold, kit: uniform.kit | braid } };
}
function inSection(f: Figure, id: number, section: number) {
  if (f !== 'colour' || section < 2) return f;
  return id === 1 ? 'colour' : id % section === 1 ? 'fanion' : 'fusilier';
}
// Watch the actual clocks. A target can persist while a formation is
// recovering and a ready soldier can wait indefinitely for a volley.
function drillFrame(
  shot: number,
  duration: number,
  recovery: number,
  span: number | undefined,
  aim: number,
  sub: number,
) {
  if (shot > 0) return 17 + 6 * clamp(1 - (shot - sub) / duration, 0, 1);
  if (recovery > 0 && span)
    return 23 + 40 * (1 - clamp((recovery - sub) / Math.max(0.001, span - duration), 0, 1));
  return aim > 0 ? 1 + 13 * clamp(aim, 0, 1) : 0;
}
export function actionFrame(
  p: Man,
  time: number,
  f: Figure,
  sub = 0,
  playing = true,
  steel?: 'brace' | 'charge' | 'clash',
) {
  if (f === 'torch') return torchFrame(p, time);
  if (p.combat && (p.stroke || p.shot > 0))
    return strike(
      f,
      1 -
        (p.stroke
          ? (p.stroke - sub) / (infantryman(f) && p.ranged && !p.wing ? strokeTime : 0.44)
          : (p.shot - sub) / 0.26),
      p.closeVariant ?? p.man.id,
    );
  if (steel && p.ranged && infantryman(f) && !p.hit && !p.shot)
    return steel === 'brace' ? alternateStart(f) : clash;
  if (playing && !p.hit && musician(f))
    return ((time * (112 / 60) * period) / 10 + (p.man.id % 3) * 0.22) % period;
  if (p.moving) {
    if (p.ranged && infantryman(f) && (p.aim || p.shot || (p.recovery && p.reloadSpan)))
      return drillFrame(p.shot, 0.37, p.recovery, p.reloadSpan, p.aim, sub * 0.25);
    return runningPose(f, (p.gallop ?? 0) > 0.48, p.walk);
  }
  if (p.hit > 0 && !p.shot) return stagger(1 - p.hit / 0.32);
  if (
    mounted(f) ||
    !p.ranged ||
    f === 'drum' ||
    f === 'colour' ||
    f === 'officer' ||
    f === 'fanion' ||
    f === 'fifer'
  )
    return idle(time, p.man.id);
  return drillFrame(p.shot, 0.37, p.recovery, p.reloadSpan, p.aim, sub);
}
export function batteryFrame(recovery: number, cycle: number, shot: number, duration: number) {
  if (shot > 0) return 7 * clamp(1 - shot / duration, 0, 1);
  if (recovery <= 0) return 0;
  return 7 + 56 * (1 - clamp(recovery / Math.max(0.01, cycle - duration), 0, 1));
}
// A gun counts once in the simulation. Its two attendants share its clock,
// path, hit reaction and retreat. They never create extra targets or XP.
export function companyPiece(
  c: Stage,
  b: Battle,
  x: number,
  y: number,
  z: number,
  face: number,
  f: Figure,
  phase: number,
  walk: number,
  unit: Uniform,
  scale: number,
  light = 1,
  lead: Figure = 'crew',
) {
  // Retain both working positions when an officer or standard is attached.
  if (lead !== 'crew' && f !== 'rotary') {
    const px = x - Math.cos(face)*scale - Math.sin(face)*1.44;
    const pz = z - Math.sin(face)*scale + Math.cos(face)*1.44;
    c.put(lead, px, y + ground(px,pz,b.map) - ground(x,z,b.map), pz, face,
      walk >= 0 ? period + stepFrame(walk) : musician(lead) ? (b.time*12)%period : idle(b.time,0),
      .954, 0, light, unit);
    lead = 'crew';
  }
  const moving = walk >= 0;
  const pulse = moving ? period + stepFrame(walk) : phase;
  c.put(f, x, y, z, face, pulse, scale, 0, light, unit);
  const a = Math.cos(face),
    d = Math.sin(face);
  for (let i = 0; i < 2; i++) {
    const rotary = f === 'rotary';
    const q = servicePose(phase, !!i, moving, rotary);
    const side = q.side * scale;
    const front = q.along * scale;
    const px = x + a * side - d * front,
      pz = z + d * side + a * front;
    const facing = face + q.turn;
    const h = y + clamp(ground(px, pz, b.map) - ground(x, z, b.map), -0.27, 0.27);
    c.put(
      rotary ? (i ? (lead === 'crew' ? 'feeder' : lead) : 'cranker') : i ? 'porter' : lead,
      px,
      h,
      pz,
      facing,
      moving
        ? period + stepFrame(walk + i)
        : (rotary ? i : !i) && musician(lead)
          ? ((b.time * period * 112) / 600) % period
          : q.frame,
      0.954,
      0,
      light,
      unit,
    );
  }
}
const marshalDress: Uniform = { coat: 0x591f35, trim: 0xe9b646, flag: 0x301434, kit: braid };
const blackStandard = { flag: 0x23192e, kit: 6 << 11 };
function echoTrim(e: Echo): Uniform {
  return {
    coat: e.coat,
    trim: e.trim,
    flag: blackStandard.flag,
    kit: (e.medals ? braid : 0) | (e.role === 'flag' ? blackStandard.kit : 0),
  };
}
// Resolve the same uniform during the rise, on the march and after the
// next fall. A dropped standard remains a pickup, never a second flag.
export function risenModel(b: Battle, kind: Strain, id: number, e?: Echo, dress?: FallenDress): Figure {
  if (e?.role === 'flag') return foe(kind, id, e.role);
  const co = dress ? b.c.companies[dress.ci] : e?.person && b.c.companies[e.person.company];
  const job = dress?.job ?? e?.person?.role;
  if (job === 'medic') return 'fallenMedic';
  if (job === 'officer' || dress?.enemyRole === 'officer') return 'fallenOfficer';
  if (job === 'drummer' || job === 'fifer' || e?.role === 'drum') return 'fallenDrum';
  if (dress?.heavy || dress?.enemyRole === 'guard' || co?.arm === 'guard' || co?.arm === 'grenadier')
    return 'fallenGuard';
  return dress ? 'fallen' : foe(kind, id, e?.role);
}
function lossModel(b: Battle, m: Corpse): Figure {
  if (m.horseOnly) return 'bay';
  // The pickup owns the pole and cloth, including after the body is archived.
  if (m.russian && m.enemyRole === 'standard') return 'fusilier';
  if (m.echo?.role === 'flag' && !m.russian && m.kind !== 'man') return 'fallen';
  if (m.kind === 'man') {
    const co = b.c.companies[m.ci];
    const kind = troopModel(co?.arm ?? 'line', m.job ?? 'private', !!m.aide);
    return gun(kind) ? 'crew' : kind;
  }
  if (m.russian)
    return m.enemyRole === 'crew'
      ? 'crew'
      : enemyModel(m.enemyRole ?? (m.mounted ? 'horse' : 'line'), m.heavy, m.light);
  return risenModel(b, m.kind, m.id, m.echo, m.dress);
}
export function displayField(c: Stage, b: Battle, gore: boolean, section = 0, litters = fieldLitters(b), selected: readonly number[] = [], own?: readonly number[]) {
  const sub = b.fraction * STEP;
  const now = b.time + sub;
  const companies = b.c.companies.map((co, i) => regiment(b, co, i));
  const uniformOf = (d: FallenDress) => {
    if (d.job === 'medic' && d.ci < 0) return d.colours ? foreign(d.colours) : dressing;
    if (d.russian) return foreign(d.colours);
    const team = companies[d.ci];
    return team ? (d.job === 'sergeant' ? team.nco : team.uniform) : d.coat === truce.coat ? truce : allied;
  };
  const risenTint = (kind: Strain, e?: Echo, d?: FallenDress) =>
    e?.role === 'flag'
      ? echoTrim(e)
      : d
        ? uniformOf(d)
        : e
          ? echoTrim(e)
          : kind === 'marshal'
            ? marshalDress
            : undefined;
  const h = (x: number, z: number) => b.surface.floor(x, z);
  c.begin();
  c.ink = 0;
  for (const g of b.guns.pieces) {
    const y = h(g.x, g.z) + b.surface.pile(g.x, g.z);
    if (c.inside(g.x, y, g.z))
      c.put('piece', g.x, y, g.z, g.face, 0, scalePiece(g.arm), 0, g.spiked ? .43 : .94, companies[0]?.uniform);
  }
  if (b.base.length) followers(c, b, now);
  for (const s of b.squads) {
    c.ink = own && !own.includes(s.id) ? 3 : selected.includes(s.id) ? 2 : 1;
    const co = b.c.companies[s.id],
      team = companies[s.id];
    const size = scalePiece(co.arm);
    // Bits 3–4 hold the purchased bayonet tier. Only change the field appearance.
    const blade = s.steel || s.melee ? Math.max(1, co.gear.bayonets) : 0;
    const dress = (u: Uniform) =>
      !riding(co.arm) && !battery(co.arm) && blade !== co.gear.bayonets
        ? { ...u, kit: (u.kit & ~(3 << 3)) | (blade << 3) }
        : u;
    const fixed = dress(team.uniform);
    const nco = dress(team.nco);
    let honours: Uniform[]|undefined;
    const relief=b.orders?.relief, landing=relief?.landing;
    const division=landing && relief.waves.find(w=>w.id===s.id&&w.boats);
    let passenger=0;
    for (const p of division?.men ?? s.men) {
      const aboard=division?.boats && landing?.passenger(division.boats,passenger++,b.time);
      if (p.hp <= 0 || (aboard && landing && Math.abs(aboard.x)>landing.shore.edge+40)) continue;
      const {man}=p;
      const {x,z}=aboard??p;
      const y = aboard ? aboard.y+(h(x,z)-aboard.y)*aboard.onLand : h(x,z)+(p.lift??0);
      if (!c.inside(x, y, z)) continue;
      const f = inSection(
        p.torchPost || (p.tossUntil ?? 0) > now ? 'torch' : p.disarmed ? 'crew' : troopModel(p.gun ?? co.arm, fieldRole(p), !!man.aide),
        s.id,
        co.pennant || b.c.standardRank ? 1 : section,
      );
      let uniform = fieldRole(p) === 'sergeant' ? nco : fixed;
      const record=man.personal;
      if(record?.medals?.length||record?.scars?.length){
        const award=record.medals?.length?1:0;
        const scar=record.scars?.some(s=>s==='eye'||s==='burn'||s==='cheek')?2:0;
        const key=(uniform===nco?4:0)+award+scar;
        if(award||scar)uniform=((honours??=[])[key]??={...uniform,kit:uniform.kit|(award?medal:0)|(scar?scarred:0)});
      }
      if(aboard){
        c.put(f,x,y,z,aboard.face,idle(now,man.id),sizeOf(man.id),0,1,uniform,undefined,
          aboard.stride?period+stepFrame(aboard.stride):0);
      } else if (gun(f)) {
        const rapid = f === 'rotary';
        const frame = rapid ? rotaryFrame(p.rotary, now) : batteryFrame(
          p.reloadSpan ? p.recovery - sub : 0,
          p.reloadSpan ?? 0,
          p.combat ? 0 : p.shot,
          0.37,
        );
        companyPiece(
          c,
          b,
          x,
          y,
          z,
          p.face,
          f,
          frame,
          p.moving ? p.walk : -1,
          uniform,
          p.gun ? scalePiece(p.gun) : size,
          1 + p.hit * 0.6,
          batteryLead(p.gun ?? co.arm, man.role),
        );
      } else
        gait(
          p,
          c,
          f,
          actionFrame(
            p,
            now,
            f,
            sub,
            !s.routing,
            s.fallenColours?.runner === p ? undefined : s.steel?.mode,
          ),
          x,
          y,
          z,
          uniform,
        );
    }
  }
  c.ink = 3;
  for (const w of b.wings)
    for (const p of w.men) {
      if (p.hp <= 0) continue;
      const { x, z } = p,
        y = h(x, z) + (p.lift ?? 0);
      if (!c.inside(x, y, z)) continue;
      if (p.gun) {
        companyPiece(c, b, x, y, z, p.face, 'piece',
          batteryFrame(p.recovery - sub, p.reloadSpan ?? 0, p.shot, .37),
          p.moving ? p.walk : -1, w.truce ? truce : allied, scalePiece(p.gun), 1 + p.hit * .6);
        continue;
      }
      const f = troopModel('line', fieldRole(p));
      gait(
        p,
        c,
        f,
        actionFrame(p, now, f, sub, w.assignment !== 'Withdraw'),
        x,
        y,
        z,
        w.truce ? truce : allied,
      );
    }
  c.ink = 1;
  for (const tower of b.towers)
    if (tower.life && b.pyres.buildings.progress(tower, b.time) < .68) {
      const { x, z, sentries: rank = 1, shot } = tower;
      for (let j = 0; j < rank; j++) {
        const post = sentryPosition(tower, j);
        const firing = j === (shot - 1) % rank && b.time - (tower.lastShot ?? -1) < 0.31;
        c.put(
          'guard',
          post.x,
          h(x, z) + post.lift,
          post.z,
          tower.facing ?? 0,
          firing ? 18 : 12,
          1,
          0,
          1,
          companies[0]?.uniform,
        );
      }
    }
  for (const m of b.mobs) {
    const { x, z, id, kind, face, troop: t, echo: e } = m;
    c.ink = t ? 4 : 5;
    const y = h(x, z) + (m.lift ?? 0);
    if (!c.inside(x, y, z)) continue;
    const moving = Math.abs(m.vx) + Math.abs(m.vz) > 0.09;
    const charge = m.vx * m.vx + m.vz * m.vz > gallopSpeed ** 2;
    // A strike follows the simulated exchange, independent of distance walked.
    // Continuous contact with a structure has no individual attack clock.
    const swing = m.swipe
      ? 1 - (m.swipe - sub) / 0.48
      : m.contact && m.attack <= 0
        ? (now * 1.5 + id * 0.37) % 1
        : -1;
    if (t) {
      const f = m.gun ? 'piece' :
        t.guidon && t.unit.colours
          ? 'mountedColour'
          : t.role === 'standard' && !t.unit.colours
            ? 'fusilier'
            : enemyModel(t.role, t.unit.cavalry ? t.unit.number % 2 === 0 : t.unit.guard, t.unit.flankGuard);
      const uniform = foreign(t.unit.rival);
      if (c.bed && t.watch && t.watch.berth >= 0) {
        const remaining = (t.watch.rise ?? Infinity) - now;
        const frame = remaining > 1.21 ? ((now * 1.89 + id * 3.119) % breathing)
          : breathing + waking * clamp(1 - remaining / 1.21, 0, 1);
        c.bed(x, y, z, face, frame, sizeOf(id), uniform);
        continue;
      }

      if (gun(f)) {
        companyPiece(
          c,
          b,
          x,
          y,
          z,
          face,
          f,
          batteryFrame(t.salvos ? t.delay - sub : 0, t.reloadSpan ?? 5.4, t.shot, 0.28),
          moving ? m.step : -1,
          uniform,
          m.gun ? scalePiece(m.gun) : 1,
          1 + m.hit,
        );
        continue;
      }
      const stride = runningPose(f, charge, m.step);
      const frame =
        swing >= 0
          ? strike(f, swing, m.cut ?? id)
          : infantryman(f) &&
              !t.unit.retreat &&
              t.unit.drill?.motion === 'close' &&
              !t.shot &&
              !t.aim &&
              !m.hit
            ? clash
            : moving && !t.shot && !(infantryman(f) && (t.aim || (t.delay && t.reloadSpan)))
              ? stride
              : m.hit && !t.shot
                ? stagger(1 - m.hit / 0.2)
                : mounted(f) || f === 'officer' || f === 'colour'
                  ? idle(now, id)
                  : drillFrame(t.shot, 0.28, t.delay, t.reloadSpan, t.aim, sub);
      c.put(
        f,
        x,
        y,
        z,
        face,
        frame,
        sizeOf(id),
        0,
        1 + 0.91 * m.hit,
        uniform,
        undefined,
        moving && frame !== stride ? stride : 0,
      );
    } else {
      const rank = m.muster;
      const f = rank ? 'fallenMusket' : risenModel(b, kind, id, e, m.dress);
      const stride = runningPose(f, charge, m.step);
      const frame = m.hit
        ? stagger(1 - m.hit / 0.2)
        : swing >= 0
          ? strike(f, swing, m.cut ?? id)
          : moving
            ? stride
            : rank
              ? drillFrame(
                  rank.fired ? rank.fired + 0.34 - b.time : 0, 0.34,
                  rank.fired ? rank.fired + 13 - b.time : 0, 13,
                  rank.target ? 1 - (rank.release - now) / 2.4 : 0, sub)
              : stepFrame(m.step + now * 0.69);
      c.put(
        f,
        x,
        y,
        z,
        face,
        frame,
        strains[kind].scale * sizeOf(id),
        0,
        (m.frenzy ? 1.11 : 0.865) + (id % 5) * 0.03 + m.hit,
        risenTint(kind, e, m.dress),
        undefined,
        moving && frame !== stride ? stride : 0,
      );
    }
  }
  c.ink = 0;
  const fallen = (m: Corpse, archived: boolean) => {
    if (m.stirring) return;
    const { x, z } = m,
      y = h(x, z) + (m.lift ?? 0);
    if (!c.inside(x, y, z)) return;
    const progress = clamp((now - m.time) / fallDuration(m), 0, 1);
    const f = inSection(lossModel(b, m), m.ci, section);
    const size = sizeOf(m.id) * (m.russian || m.kind === 'man' ? 1 : strains[m.kind].scale);
    const style = fallStyle(m, gore);
    const settle = Math.min(1, progress * 1.25);
    const centre = bodyCentre(m, size);
    // A depth sample at the centre says nothing about exposed ends or
    // side views. Keep the supporting silhouette at a cheaper mesh level.
    const lift = m.lift ?? 0;
    const depth = m.moundCells ? b.surface.pile(centre.x, centre.z) : lift;
    const buried = progress === 1 && !m.transient && depth > lift + (m.mounted ? 1.24 : 0.82) * size;
    // Settle older layers under the weight above them. When the dead rise,
    // remaining bodies follow the lower surface. Patients and raised posts
    // retain their own support height.
    const weight = clamp((depth - lift - 0.4) * 0.06, 0, 0.1);
    const restingY = h(centre.x, centre.z) + Math.min(depth, lift * (1 - weight));
    const startY = y + (m.fallLift ?? m.lift ?? 0) - (m.lift ?? 0);
    const tint = m.kind === 'man' || m.russian ? uniformOf(m) : risenTint(m.kind, m.echo, m.dress);
    const burn = m.burn ? clamp((now - m.burn.start) / (m.burn.end - m.burn.start), 0, 1) : 0;
    // The backward pose extends along +Z. Its footprint faces the other
    // way, but the soldier still starts facing along the line.
    const turn = -bodyAngle(m) - m.angle + (style === 14 ? Math.PI : 0);
    const face = m.angle + Math.atan2(Math.sin(turn), Math.cos(turn)) * progress;
    c.put(
      f,
      x,
      startY + (restingY - startY) * settle,
      z,
      face,
      fallFrame(style, progress),
      size,
      -0.001 - progress,
      0.948 - 0.168 * progress,
      tint,
      // Keep the pose, equipment and colours when retiring the full mesh.
      (buried || archived) && progress === 1 && c.detail === 'near' ? 'middle' : c.detail,
      -burn, // Fallen figures reuse the unused stride channel for burn progress.
      (m.slope ?? 0) * settle,
    );
  };
  for (const m of b.corpses) fallen(m, false);
  for (const m of b.surface.pending) fallen(m, true);
  for (const patch of b.surface.patches.values()) {
    if (!c.inside(patch.x, patch.y, patch.z, 13)) continue;
    for (const m of patch.bodies) fallen(m, true);
  }
  for (const { from, due } of b.restless) {
    if (!from.stirring) continue;
    const { x, z } = from,
      y = h(x, z) + (from.lift ?? 0);
    if (!c.inside(x, y, z)) continue;
    const kind = riseKind(from),
      dress = from.dress ?? (from.kind === 'man' || from.russian ? from : undefined),
      f = risenModel(b, kind, from.id, from.echo, dress);
    const prone = clamp((due - now) / riseDuration, 0, 1);
    const start = -bodyAngle(from) + (fallStyle(from, gore) === 14 ? Math.PI : 0);
    const turn = Math.atan2(Math.sin(Math.PI - start), Math.cos(Math.PI - start));
    const angle = start + turn * clamp(1 - 2 * prone, 0, 1);
    c.put(
      f,
      x,
      y,
      z,
      angle,
      fallFrame(fallStyle(from, gore), prone),
      1 + (strains[kind].scale - 1) * (1 - prone),
      -prone,
      0.95,
      risenTint(kind, from.echo, dress),
    );
  }
  for (const p of b.bearers.returning) {
    if (p.hp <= 0) continue;
    c.put(
      'medic',
      p.x,
      h(p.x, p.z) + p.lift,
      p.z,
      p.face,
      period + stepFrame(p.step),
      1,
      0,
      1,
      'soldier' in p.carrier && b.rivalCamp ? foreign(b.rivalCamp.rival) : dressing,
    );
  }
  for (const a of litters) {
    const { x, z, dx, dz, face, front, back } = a;
    const service = a.rival ? foreign(a.rival) : dressing;
    const frame = a.walking ? carryStart + stepFrame(a.step) : liftStart + a.lower * (footfall - 1);
    c.put('medic', x + dx, front, z + dz, face, frame, 1, 0, 1, service);
    c.put('medic', x - dx, back, z - dz, face, frame, 1, 0, 1, service);
  }
  const dispatch = b.orders;
  if(dispatch?.underFlag){
    const {x,z}=dispatch.marks[0] ?? dispatch.sites.seat;
    c.put('looseColour',x-1,h(x-1,z),z,0,idle(now,0),1.21,0,1,envoy);
  }
  if(dispatch?.script.engagement==='standards'){
    const guard=dispatch.rearGuard, spot=guard?.recovering?dispatch.marks[0]:dispatch.sites.crest;
    const party=guard?.party;
    if(!dispatch.complete){
      for(let i=0;i<3;i++){
        const m=party?.men[Math.floor((i+.5)*party.men.length/3)];
        const u=m ? m.x+(party!.men.length<3?(i-1)*.7:0) : spot.x+(i-1)*2.15;
        const v=m?.z??spot.z;
        const y=h(u,v)+(m?.lift??0)+(m?.gallop!==undefined?.87:0);
        c.put('looseColour',u,y,v,(m?.face??0)+.26*(i-1),
          m?.moving?period+stepFrame(m.walk):idle(now,i),1,0,1,rivals.Maltese);
      }
    }
  }
  if (b.duty) {
    const standard = (f: Silk, x: number, y: number, z: number, face: number, walk = -1) => {
      if (!c.inside(x, y, z)) return;
      const uniform = foreign(f.enemy);
      c.put('looseColour', x, y, z, face, walk >= 0 ? period + stepFrame(walk) : idle(now, f.number), 1, 0, 1,
        f.corrupt ? { ...uniform, ...blackStandard } : uniform);
    };
    for (const { colours, x, z, mark } of b.duty.drops)
      if (colours) standard(colours, x, b.surface.level(x, z), z, mark * 0.55);
    // Captured colours follow the soldier who secured them.
    for (const [f, p] of b.duty.prizes)
      standard(f, p.x, h(p.x, p.z) + (p.lift ?? 0) + (p.gallop !== undefined ? 0.87 : 0), p.z, p.face + Math.PI, p.moving ? p.walk : -1);
    for (const [m, f] of b.duty.recaptured) {
      const rider = m.troop?.role === 'horse';
      standard(f, m.x, h(m.x, m.z) + (m.lift ?? 0) + (rider ? 0.87 : 0), m.z, m.face + Math.PI, Math.abs(m.vx) + Math.abs(m.vz) > 0.09 ? m.step : -1);
    }
  }
  c.flush();
}

// Civilians use their own lanes and clock. They never enter the combat
// spatial indices, casualty rolls, zombie pool or flag capture logic.
function followers(c: Stage, b: Battle, now: number) {
  const rear = arena(b.map).rear;
  const r = b.c.baggage!.rank;
  const count = Math.min(28, 7 + Math.floor(b.c.companies.length / 4) +
    Math.ceil((r.wagons + r.kitchen + r.laundry + r.market + r.billets) / 3));
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const row = Math.floor(i / 2) % 4;
    const alarm = (b.evacuationAt ?? Infinity) + (i % 5) * .21;
    const t = Math.min(now, alarm);
    const speed = 1.12 + .07 * (i % 4);
    const cycle = (t * speed + i * 13.87 + 5) % 44;
    const returning = cycle >= 22;
    const phase = cycle % 22;
    const walk = Math.min(18, phase);
    const home = 6 + (returning ? 18 - walk : walk);
    const lane = 8.1 + row * 6 + (returning ? .38 : -.38) * Math.min(1, phase, 22 - phase);
    const flight = Math.max(0, now - alarm) * 3.65;
    const exit = .6 + (i % 3) * .57;
    const x = side * Math.max(exit, home - flight);
    const z = rear + lane + Math.max(0, flight - home + exit);
    if (z > rear + 54) continue;
    const y = ground(x, z, b.map);
    if (!c.inside(x, y, z)) continue;
    const face = flight > home - exit ? Math.PI : flight ? -side * Math.PI / 2 :
      phase < 18 ? side * (returning ? -1 : 1) * Math.PI / 2 : Math.PI;
    const frame = flight || phase < 18 ? period + stepFrame((walk + flight) * 3.72) : idle(now, i);
    const role = (['carter', 'laundress', 'cook'] as const)[i % 3];
    c.put(role, x, y, z, face, frame, .96 + .022 * (i % 5));
  }
}
