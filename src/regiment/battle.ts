import { onWatch } from './night-watch';
import { Crowd } from './crowd';
import { dayOf, type FieldHours } from './field-hours';
import { WeatherPattern } from './weather-pattern';
import { baggageOf,distributePrizes,prizeReturn } from './field-prizes';
import { GunPark, gunArm, type Calibre, type Piece } from './gun-park';
import { award, wardPower } from './baggage';
import {
  chargeTarget as footTarget,
  contactOrder,
  contactFraction,
  horseBody,
  meleeGap,
  infantry,
  meetsCharge,
  runUp,
  secondContact,
  strokeTime,
  touchTime,
  touchesFoe,
  windUp,
  type Thrust,
  type CloseOrder,
} from './close-order';
import { towerRange } from './baggage';
import { Pyres, type Victim } from './pyres';
import { carrier, trophyCount, trophyDamage, trophySpirit, fieldRole, lowerColours, recoverColours, abandonRun, relieveRunner, assignment, escortPost, type Escort, type FallenColours } from './colour-party';
import { ForwardLines } from './forward-lines';
import { drawUp } from './battle-tactics';
import type { Escalade } from './street-fighting';
import { FieldEngineering } from './field-engineering';
import { approachRoad, stageWave } from './opening-lines';
import { rallyPlaces } from './rally';
import { edgeOf, firingRanks, threatenedEdges } from './firing-ranks';
import { Horde, haunt, pileSight, wander, type Call, type Haunt, type Muster, type Wander } from './horde';
import { wheelPlan, advanceWheel, turnToward, rideStep, type Wheel } from './drill-motion';
import { fieldProfile, marchInContact, enemyBand, rangeAccuracy, volleyInterval } from './exchange';
import { flagXP, gradeOf, keptColours, reward, trophyDrill } from './spoils';
import { ammunition, bursts, burstScale, formationTarget, isShell, piecePower, type Shell } from './battery-orders';
import { infantryPrecision } from './flight';
import { fieldParty, reinforcementPlan, type FieldParty } from './field-party';
import {
  encirclement,
  gallop,
  undeadContact,
  chargeGroup,
  chargeTarget,
  chargePoint,
  regroupCharge,
  horseCadence,
  gallopSpeed,
  type Charge,
} from './riding';
import { escapeRoute, march, spreadStep } from './maneuver';
import { waterlooDay } from './itinerary';
import { commissioned } from './commissions';
import { allowance, closing, openReturn, closeReturn } from './column';
import { Blight, identity, formerEnemy, type Echo } from './blight';
import { FieldCommand } from './field-command';
import { placeInLine } from './enemy-drill';
import {
  scar,
  temperament,
  distinction,
  inscribeWound,
  decorate,
  companyHistory,
  inheritCommand,
  mentorship,
} from './distinctions';
import { FieldKit, FieldDuty, type Recovery } from './field-duty';
import { FieldOrders } from './field-orders';
import { killCoins } from './endless-camp';
import { addAssault, invasion, marchOnPlain, assaultLimit } from './endless-waves';
import { Wing, wingBlue, wingSize } from './wings';
import { trained } from './attaches';
import { setting, studied } from './studies';
import { RivalCamp } from './rival-camp';
import type { FieldSupport } from './field-support';
import { RescueRoutes } from './rescue-routes';
import { Bearers, type Bearer } from './bearers';
import { Hospital } from './hospital';
import {
  activeRank,
  standing,
  mobiliseTrain,
  equipTrain,
  reservesAtCamp,
  settleTrain,
  guideBonus,
  pioneerBonus,
  extraTeams,
  trainedSurgeons,
  issuePlan,
} from './baggage';
import { orderBook } from './orders-book';
import { repairCamp, pitch, raid, strike, defend, type CampSite } from './rear';
import { Surface } from './surface';
import { opposition, commitReserves } from './opposition';
import { Spatial, Vicinity } from './spatial';
import { uniforms } from './career';
import { scene, phase } from './road';
import { dutyPlaces, places, stepHeight, postAt, type Place } from './gallery';
import { positions as jobsAvailable, staffPrice, type Post as StaffRole } from './quartermaster';
import { deployLine, limitOrder, lineLimit, offLimits } from './deployment';
import {
  isPost,
  isPosition,
  assigned,
  admits,
  stationBonus,
  postOrder,
  raisePosition,
  type Improvement,
  type Post,
} from './defences';
import { convoyLine, medicalTent, clinicGate } from './camp';
import { country, obstruction, type Feature } from './geography';
import { Ice, type IceHole } from './ice';
import { colours, occupiedBy, underCanvas, strength, freePlaces, markPrice, mobilise } from './regiment';
import {
  columnPath,
  mainBodyColumns,
  flankColumn,
  footColumn,
  enemySkill,
  formColumns,
  gunSections,
  hollowColumns,
  loseTrooper,
  type Trooper,
  type Detachment,
} from './columns';
import { countershot, type Incoming } from './flight';
import { campaignLength, stageDay, recordHonours, inTrial } from './road';
import {
  battery,
  corps,
  mounted,
  enemyHorsePace,
  draftSize,
  initialSize,
  capacity,
  priceEach,
  impactRadius,
  paceOf,
  specialistArms,
  type Contract,
} from './units';
import {
  accuracyRange,
  firingDepth,
  points,
  benefit,
  intensity,
  perkRank,
  lastStandGrace,
  heroics,
  bonus,
  hasPerk,
  rank,
  levelBonus,
  service,
  spend,
  canSpend,
} from './growth';
import { Cover } from './cover';
import { Navigation, Reservations } from './navigation';
import {
  type Footprint,
  local,
  pointAt,
  touches,
  dimensions,
  parapet,
  postWall,
  gateHalfWidth,
  GateState,
  updateGate,
} from './engineering';
import { advance, launch, Projectile, rebound } from './flight';
import { Sortie, request } from './objectives';
import {
  extraReach,
  quality,
  extraAccuracy,
  fireInterval,
  commandRadius,
  hospitals,
  Standard,
  stride,
  volleyPower,
} from './quartermaster';
import { assign, type Move } from './formation';
import {
  AfterAction,
  type Discipline,
  Priority,
  priorities,
  buildRun,
  repair,
  dismantle,
  closestBuilding,
  plan as placement,
  repairPrice,
  recruit,
  addMan,
  enlist,
  arms,
  available,
  Building,
  Campaign,
  Company,
  experience,
  thresholdsFor,
  fit,
  gradeName,
  lit,
  Soldier,
} from './regiment';
import {
  order as formationAt,
  brook,
  water,
  bridgeWidth,
  crossings,
  arena,
  river,
  bankWidth,
  crossing,
  pace,
  heights,
  clamp,
  dist2,
  battlePlan,
  Formation,
  fronts,
  levels,
  fieldIndex,
  maps,
  Point,
  randomStream,
  ranks,
  slot,
  sq,
} from './world';

export const STEP = 1 / 24;
const iceRim = 0.19;
export const strains = {
  lost: { name: 'The lost', speed: 2.05, hp: 1.04, power: 1, weight: 1, scale: 1 },
  runner: { name: 'Hounds', speed: 4, hp: 0.82, power: 0.8, weight: 1, scale: 0.91 },
  hollow: { name: 'Hollow Guard', speed: 3.52, hp: 3.85, power: 2.6, weight: 2, scale: 1 },
  brute: { name: 'Gravediggers', speed: 1.53, hp: 6.9, power: 2.45, weight: 5, scale: 1 },
  marshal: { name: 'The Marshal', speed: 1.68, hp: 95, power: 3.5, weight: 20, scale: 1 },
  captain: { name: 'Hollow officers', speed: 1.92, hp: 4.6, power: 1.55, weight: 3, scale: 1 },
};
export type Strain = keyof typeof strains;
export const bountyMarks = { lost: 1, runner: 2, hollow: 3, brute: 5, captain: 10, marshal: 50 };
export type Effect = Point & {
  calibre?: Calibre;
  silent?: boolean;
  lift?: number;
  kind:
    | 'shot'
    | 'clash'
    | 'burst'
    | 'bounce'
    | 'splash'
    | 'crush'
    | 'miss'
    | 'hit'
    | 'fall'
    | 'rally'
    | 'break'
    | 'rush'
    | 'breach'
    | 'volley'
    | 'march';
  angle?: number;
  obstacleY?: number;
  actorId?: number;
  size?: number;
  to?: Point;
  ci?: number;
};
// A small visual snapshot, separate from the campaign curse and its
// combat abilities. Never retain the whole corpse or its terrain cells.
export type FallenDress = Pick<
  Corpse,
  'ci' | 'job' | 'enemyRole' | 'colours' | 'heavy' | 'light' | 'coat' | 'russian'
>;
export function fallenDress(body: Corpse): FallenDress | undefined {
  if (body.dress) return body.dress;
  if (body.kind !== 'man' && !body.russian) return;
  const { ci, job, enemyRole, colours, heavy, light, coat, russian } = body;
  return { ci, job, enemyRole, colours, heavy, light, coat, russian };
}
export type Mob = Point & {
  crowdIndex?: number;
  foreignGun?:boolean;
  gun?: Calibre;
  gunPost?: Piece;
  former?: Soldier;
  dress?: FallenDress;
  treated?: boolean;
  // Local outbreak zombies do not join the advancing waves.
  fromPile?: boolean;
  wander?: Wander;
  haunt?: Haunt;
  muster?: Muster;
  recycled?: boolean;
  call?: Call;
  drawn?: Point & { until: number };
  dodge?: number;
  pressure?: number;
  echo?: Echo;
  lift?: number;
  passage?: Point[];
  climbing?: Building;
  footing?: number;
  gradient?: number;
  slow?: number;
  adrift?: number;
  troop?: Trooper;
  id: number;
  kind: Strain;
  health: number;
  max: number;
  speed: number;
  face: number;
  step: number;
  goalX: number;
  attack: number;
  swipe?: number;
  burning?: { until: number; next: number; owner?: Man; blue?: boolean; power?: number };
  cut?: number;
  hit: number;
  stun: number;
  contact: boolean;
  drift: number;
  frenzy: boolean;
  vx: number;
  vz: number;
  claims: number;
  bridge?: number;
};
export type Man = Point & {
  foreignGun?:boolean;
  gun?: Calibre;
  gunPost?: Piece;
  disarmed?: boolean;
  impetus?: number;
  thrust?: Thrust;
  closeVariant?: number;
  fieldRole?: 'bearer' | 'private';
  prize?: boolean;
  wing?: Wing;
  lift?: number;
  man: Soldier;
  goal: Place;
  awayFromFile?: boolean;
  torchPost?: Place;
  tossAt?: number;
  tossUntil?: number;
  rearRank?: boolean;
  fireEdges?: number;
  path: Point[];
  hp: number;
  max: number;
  energy: number;
  face: number;
  walk: number;
  moving: boolean;
  settle: number;
  hit: number;
  kills: number;
  shot: number;
  reloadSpan?: number;
  aim: number;
  target?: Mob;
  rotary?: { start: number; interval: number; index: number };
  sweep?: { centre: number; width: number; range: number; step: number; direction: number; until: number };
  pursuit?: Mob;
  bearing?: number;
  stroke?: number;
  rideSpeed?: number;
  pinned?: boolean;
  holdingUntil?: number;
  gallop?: number;
  press?: number;
  runout?: Point & { until: number };
  fled?: boolean;
  recovery: number;
  cadence: number;
  attacks: number;
  hits: number;
  ranged: boolean;
  safeFor: number;
  combat: boolean;
  reach: number;
  xp: number;
};
export const fireModes = { free: 'At will', volley: 'Volley', hold: 'Hold fire' };
export type FireMode = keyof typeof fireModes;
export type RecoveryParty = { runner: Man; drop: Recovery; escorts: Escort[] };
export type Squad = {
  fallenColours?: FallenColours;
  parties?: RecoveryParty[];
  wheel?: Wheel;
  kit: FieldKit;
  fireMode: FireMode;
  melee?: boolean;
  priority: Priority;
  marked?: Mob;
  charge?: Charge;
  steel?: CloseOrder;
  chargeReady?: number;
  spikeUntil?: number;
  bombard?: Point & { incendiary: boolean };
  capturedShell?: Shell;
  groundTarget?: Point & { crew: Man; incendiary: boolean };
  marching: number;
  forming: number;
  ready: number;
  firing: number;
  fleeing?: boolean;
  attempts?: number;
  fightingMarch?: boolean;
  marchUntil?: number;
  shots: number;
  hits: number;
  volley: number;
  volleyCount?: number;
  edgeCos?: number;
  edgeSin?: number;
  edgeBias?: number;
  threats?: number;
  engagedUntil?: number;
  rallyHome?: Formation;
  signal?: number;
  wait: number;
  id: number;
  men: Man[];
  order: Formation;
  queue: Formation[];
  // Battle-only preference. A double click changes one leg, R changes the default.
  quickMarch?: boolean;
  refit?: { home: Formation; tent: Formation; since?: number };
  at: Point;
  morale: number;
  cool: number;
  cycle: number;
  routing: number;
  ralliedUntil?: number;
  surge: number;
  kills: number;
  merit: number;
  standUsed: boolean;
  discipline: Discipline;
  // A temporary field exercise may issue one base range to this company.
  baseReach?: number;
  reach: number;
  formation: 'line' | 'square' | 'column';
  position?: Post;
  house?: Feature;
  escalade?: Escalade;
  support: number;
  highGround?: string;
  sheltered?: boolean;
  acting?:Man;
  officer: boolean;
  drums: number;
  medics: number;
  focus: number;
  fifes: number;
  flags: Standard[];
  keptColours: number;
  heldColours: number;
  pennant?: Company['pennant'];
  sources: Man[];
  inspiring: number;
};
export const corpseLimit = 900;
export { fallenTime as fallDuration } from './falls';
// A short warning at the end of the original timer, before a body
// becomes an attacker. No extra actors are added to the simulation.
export const riseDuration = 0.64;
export const riseKind = (m: Corpse) =>
  m.kind !== 'man' && !m.russian
    ? m.kind
    : m.echo && ['captain', 'flag', 'drum'].includes(m.echo.role)
      ? 'captain'
      : m.echo?.medals
        ? 'hollow'
        : m.id % 5 === 1
          ? 'runner'
          : 'lost';
export type Corpse = Point & {
  former?: Soldier;
  dress?: FallenDress;
  /** Visual identity at the instant of loss, independent of later transfers. */
  job?: Soldier['role'];
  enemyRole?: Trooper['role'];
  colours?: Trooper['unit']['rival'];
  heavy?: boolean;
  light?: boolean;
  remnant?: Echo['role'];
  aide?: boolean;
  echo?: Echo;
  stirring?: boolean;
  moundCells?: number[];
  burn?: { start: number; end: number };
  destroyed?: boolean;
  patient?: 'friendly' | 'rival' | 'revival';
  permanent?: boolean;
  transient?: boolean;
  restAngle?: number;
  fallLift?: number;
  slope?: number;
  coat?: number;
  lift?: number;
  russian?: boolean;
  impact?: number;
  mounted?: boolean;
  horseOnly?: boolean;
  time: number;
  angle: number;
  kind: Strain | 'man';
  id: number;
  ci: number;
};
export type Appearance = {
  echo?: Echo;
  troop?: Trooper;
  time: number;
  kind: Strain;
  x: number;
  z: number;
  goal: number;
  emerge?: boolean;
  guard?: boolean;
};
function health(co: Company, man: Soldier, grade: number, merit: number) {
  return (
    arms[co.arm].grit *
    (1 + levelBonus(rank(merit, co))) *
    (2.45 + 0.25 * grade + (man.role === 'officer' ? 0.6 : 0)) *
    (1 + bonus(co, 'grit')) *
    (scar(man, 'limp') ? 1.04 : 1) *
    (scar(man, 'arm') ? 1.03 : 1)
  );
}
function improveHealth(co: Company, p: Man, merit: number) {
  const max = health(co, p.man, p.xp, merit);
  if (p.hp > 0) p.hp *= max / p.max;
  p.max = max;
}
function deployMan(c: Campaign, co: Company, man: Soldier, pt: Place, angle: number, merit = 0): Man {
  const xp = experience(man);
  const max = health(co, man, xp, merit);
  return {
    x: pt.x,
    z: pt.z,
    lift: pt.deck ?? 0,
    man,
    goal: pt,
    path: [],
    hp: max,
    max,
    face: pt.look ?? angle,
    walk: man.id % 11,
    moving: false,
    settle: 0,
    hit: 0,
    kills: 0,
    shot: 0,
    aim: 0,
    recovery: 0,
    safeFor: 0,
    cadence: 0.91 + randomStream(c.seed + man.id * 397)() * 0.19,
    attacks: 0,
    hits: 0,
    ranged:
      (battery(co.arm) && !man.aide) ||
      (!battery(co.arm) &&
        !mounted(co.arm) &&
        !['fifer', 'drummer', 'medic', 'bearer', 'officer', 'torch'].includes(man.role)),
    combat: false,
    energy: man.morale,
    gallop: mounted(co.arm) ? 0 : undefined,
    reach: 0,
    xp,
  };
}
// Keep equipment, veterancy, surge, terrain and training independently
// useful when they stack. The first part of a field battery's bonus is
// linear. Further gains approach a limit without a hard cut-off.
export function batteryBonus(value: number, full: number, extra: number) {
  if (value <= full) return value;
  const gain = value - full;
  return full + (extra * gain) / (extra + gain);
}
// Share the field and roster while looking up each regiment's own training
// and camp bonuses. Never mutate the other commander's campaign to swap stats.
const partnerStats = new WeakMap<Campaign, Campaign>();
function regimentFor(c: Campaign, id: number) {
  if (!c.wing || id < c.wing.split) return c;
  let partner = partnerStats.get(c);
  if (!partner) {
    partner = Object.assign(Object.create(c), c.wing.partner) as Campaign;
    partnerStats.set(c, partner);
  }
  return partner;
}
function formationShape(order: Formation, count: number): Squad['formation'] {
  if (order.station || order.files > Math.max(5, Math.ceil(Math.sqrt(count)))) return 'line';
  // A thin marching file doesn't have the defensive faces of a square.
  return order.files === 1 || count > 1.6 * order.files ** 2 ? 'column' : 'square';
}
function setup(
  c: Campaign,
  id: number,
  nav: Navigation,
  occupied: Reservations,
  inCamp = false,
  entry?: Formation,
): Squad {
  c = regimentFor(c, id);
  const co = c.companies[id],
    arm = arms[co.arm],
    order = { ...(entry ?? co.order) };
  const merit = service(c, id);
  const start = inCamp ? [] : available(c, id);
  const gallery = places(postAt(c, order), co.arm, start);
  const men = start.map((man, i) => {
    const pt = nav.space(gallery?.[i] ?? slot(order, i, start.length), occupied);
    occupied.push(pt);
    return deployMan(c, co, man, pt, order.angle, merit);
  });
  const morale = men.length
    ? clamp(
        men.reduce((t, p) => t + p.man.morale, 0) / men.length +
          c.tech.fellowship * 7 +
          (start.some((m) => m.role === 'bearer') ? (c.standardRank ?? 0) + 4 * (c.tech.bearers ?? 0) : 0) +
          6 * quality(co, 'coats'),
        0,
        100,
      )
    : 0;
  return {
    id,
    men,
    kit: new FieldKit(co.arm, men, !!co.reserve && !order.station),
    order,
    queue: [],
    priority: co.priority ?? 'nearest',
    fireMode: co.fireMode ?? (c.route && !battery(co.arm) && !mounted(co.arm) ? 'volley' : 'free'),
    marching: 0,
    forming: 0,
    ready: men.filter((m) => m.ranged).length,
    firing: 0,
    shots: 0,
    hits: 0,
    volley: 0,
    wait: 0,
    at: { ...order },
    morale,
    cool: 0,
    cycle: arm.rate,
    routing: 0,
    surge: 0,
    kills: 0,
    merit,
    standUsed: false,
    discipline: { holding: 0, marching: 0, forming: 0, routed: 0, breaks: 0 },
    reach: arm.reach,
    support: 0,
    fifes: 0,
    flags: [],
    keptColours: keptColours(c, id),
    heldColours: 0,
    sources: [],
    inspiring: 0,
    officer: false,
    drums: 0,
    medics: 0,
    focus: 0,
    formation: formationShape(order, start.length),
  };
}

const carriesMusicOrColours = (role: Soldier['role']) =>
  role === 'drummer' || role === 'fifer' || role === 'bearer';
export function squadStats(c: Campaign, s: Squad, weather: string, all: Squad[], parties?: Man[][]) {
  c = regimentFor(c, s.id);
  const co = c.companies[s.id];
  const arm = arms[co.arm];
  const band = s.baseReach === undefined ? fieldProfile(c, co.arm) : undefined;
  const rate = band?.[1] ?? arm.rate;
  const men = s.men;
  let sergeants = 0,
    officer = false,
    drums = 0,
    fifes = 0,
    medics = 0,
    inspiring = 0,
    level = 0;
  s.kit.command = undefined;
  s.pennant = undefined;
  s.kit.unbroken = distinction(co, 'unbroken');
  for (const p of men) {
    if (p.hp <= 0) continue;
    const m = p.man;
    if (m.role === 'officer') {
      officer = true;
      if (s.kit.serving) s.kit.command = temperament(c, m);
      if (m.trait === 'inspiring') inspiring++;
    }
    if (fieldRole(p) === 'bearer') s.pennant = co.pennant;
    if (fieldRole(p) === 'medic') medics++;
    if (fieldRole(p) === 'sergeant') sergeants++;

    level += p.xp + (m.trait === 'tireless' ? 0.6 : 0);
  }
  s.sources.length = s.flags.length = 0;
  // Show the company's own sources first when several identical colours overlap.
  for (let i = -1; i < all.length; i++) {
    const other = i < 0 ? s : all[i];
    if ((i >= 0 && other === s) || other.routing > 0) continue;
    for (const p of parties?.[other.id] ?? other.men) {
      const job = fieldRole(p);
      if (!carriesMusicOrColours(job) || p.hp <= 0 || dist2(s.at, p) > sq(commandRadius)) continue;
      if (job === 'drummer' && drums < 2) drums++;
      else if (job === 'fifer' && fifes < 2) fifes++;
      else if (job === 'bearer') {
        const flag = c.companies[other.id].standard;
        if (s.flags.includes(flag)) continue;
        s.flags.push(flag);
      } else continue;
      s.sources.push(p);
    }
  }
  const fire = lit(c, s.at);
  if(s.acting){
    if(officer||s.acting.hp<=0||s.acting.fled)s.acting=undefined;
    else if(dist2(s.acting,s.at)<=commandRadius**2)s.kit.command=temperament(c,s.acting.man);
  }
  if (!officer && sergeants && studied(c, 'drill')) officer = true;
  s.officer = officer;
  s.inspiring = inspiring;
  s.drums = drums;
  s.fifes = fifes;
  s.medics = Math.min(2, medics);
  s.support = Math.min(2, sergeants);
  const penalty =
    (weather === 'Whiteout' ? 4 : weather === 'Freezing fog' || weather === 'Morning mist' ? 2.5 : 0) *
    (1 - quality(co, 'coats') * 0.5);
  s.sheltered = c.works.some((w) => w.kind === 'redoubt' && w.life > 0 && touches(w, s.at, -0.9));
  s.position = undefined;
  if (s.order.station && !s.routing && men.length) {
    const w = c.works.find(
      (w): w is Post => isPost(w) && w.life > 0 && assigned(s.order, w) && admits(w.kind, co.arm),
    );
    if (w && touches(w, s.at, -0.35)) {
      let indoors = 0;
      for (const p of men) if (p.hp > 0 && touches(w, p, -0.35)) indoors++;
      if (indoors >= men.length * 0.6) s.position = w;
    }
  }
  const buff = stationBonus(s.position);
  s.highGround = heights(s.at, fieldIndex(c))?.name;
  const infantry = !mounted(co.arm) && !battery(co.arm);
  s.reach =
    trained(c, 'scouts') +
    (infantry ? trained(c, 'sights') : 0) +
    (s.baseReach ?? band?.[0] ?? arm.reach) *
      (mounted(co.arm) ? 1 : 1 + accuracyRange(points(co, 'accuracy')) / 100) +
    (hasPerk(co, 'watch') ? benefit.watch * intensity(co, 'watch') : 0) -
    (battery(co.arm) || mounted(co.arm) || s.baseReach !== undefined ? 1.25 : -0.45) +
    (s.highGround ? 3.5 + (hasPerk(co, 'ridge') ? benefit.ridge * intensity(co, 'ridge') : 0) : 0) +
    (fire ? 3 : 0) +
    1.5 * c.tech.watch +
    (s.highGround ? 1.5 * (c.tech.crests ?? 0) : 0) +
    (mounted(co.arm) ? 2 * (c.tech.vedettes ?? 0) : co.arm === 'light' ? 2 * (c.tech.skirmish ?? 0) : 0) -
    penalty +
    (s.flags.includes('dawn') ? 2 : 0) +
    extraReach(co) +
    buff.sight;
  s.cycle =
    (((rate * fireInterval(co)) / (1 + bonus(co, 'tempo'))) *
      (1 - 0.075 * c.tech.drill) *
      (battery(co.arm) ? 1 - 0.04 * (c.tech.artificers ?? 0) : 1) *
      (infantry ? 1 - 0.03 * (trained(c, 'tools') + trained(c, 'workshop')) : 1) *
      (1 - 0.03 * activeRank(c, 'forge')) *
      (officer ? 1 : 1.12) *
      (1 - (0.025 * level) / Math.max(1, men.length)) *
      (s.morale < 40 ? 1.28 : 1) *
      (s.surge > 0 ? 0.7 : 1) *
      (1 - fifes * 0.03) *
      (s.flags.includes('veteran') ? 0.92 : 1)) /
    (1 + buff.tempo);
  if (s.pennant === 'arm' && battery(co.arm)) s.cycle *= 0.94;
  if (c.route?.grand && impactRadius(co.arm)) {
    const saved = 1 - s.cycle / rate;
    s.cycle = rate * (1 - batteryBonus(saved, 0.26, 0.36));
  }
  s.cycle *= s.kit.cycle * (s.kit.command === 'exacting' ? 0.95 : 1);
  if (band && !battery(co.arm)) s.cycle = volleyInterval(rate, s.cycle, co.gear.muskets >= 4);
  if (distinction(co, 'watch')) s.reach++;
  if (!mounted(co.arm)) s.reach *= s.kit.sight;
  if (impactRadius(co.arm)) s.reach *= ammunition[co.shell ?? 'round'].reach;
}
export const recovery = (c: Campaign, s: Squad, supported = true) => {
  c = regimentFor(c, s.id);
  return Math.min(
    0.94,
    0.42 +
      (distinction(c.companies[s.id], 'survivors') ? 0.04 : 0) +
      (s.flags.includes('cross') ? 0.07 : 0) +
      (hasPerk(c.companies[s.id], 'aid') ? (benefit.aid * intensity(c.companies[s.id], 'aid')) / 100 : 0) +
      s.medics * 0.1 +
      c.tech.hospital * 0.05 +
      (supported && standing(c, 'ward')
        ? (c.baggage ? 0.08 * wardPower(c) : hospitals[c.hospital].survival) + trainedSurgeons(c)
        : 0),
  );
};
export const movement = (c: Campaign, s: Squad) => {
  c = regimentFor(c, s.id);
  return stride(c.companies[s.id]) *
  (1 +
    (mounted(c.companies[s.id].arm)
      ? 0.05 * (c.tech.remounts ?? 0)
      : battery(c.companies[s.id].arm)
        ? 0.05 * (c.tech.drivers ?? 0)
        : 0.04 * (c.tech.cadence ?? 0))) *
  (s.kit.command === 'restless' ? 1.05 : 1) *
  (distinction(c.companies[s.id], 'roads') ? 1.06 : 1) *
  (hasPerk(c.companies[s.id], 'guides')
    ? 1 + (benefit.guides * intensity(c.companies[s.id], 'guides')) / 100
    : 1) *
  (s.flags.includes('wing') ? 1.15 : 1) *
  (s.pennant === 'company' ? 1.06 : 1) *
  (mounted(c.companies[s.id].arm) && s.surge > 0 ? 1.38 : 1) *
  (1 + bonus(c.companies[s.id], 'march')) *
  (1 + s.fifes * 0.1);
};
export const protection = (c: Campaign, s: Squad) => {
  c = regimentFor(c, s.id);
  return (1 - stationBonus(s.position).cover) *
  (s.position?.life ? 1 - 0.04 * (c.tech.guards ?? 0) : 1) *
  (s.kit.command === 'guardian' ? 0.95 : 1) *
  (distinction(c.companies[s.id], 'flags') ? 0.95 : 1) *
  (1 - 0.16 * quality(c.companies[s.id], 'armour')) *
  (s.officer && hasPerk(c.companies[s.id], 'formation')
    ? 1 - (benefit.formation * intensity(c.companies[s.id], 'formation')) / 100
    : 1) *
  (s.morale < 40 && hasPerk(c.companies[s.id], 'stubborn')
    ? 1 - (benefit.stubborn * intensity(c.companies[s.id], 'stubborn')) / 100
    : 1) *
  (c.companies[s.id].training?.hero === 'iron' && s.surge > 0 ? 1 - benefit.iron / 100 : 1) *
  (s.flags.includes('lion') ? 0.9 : 1) *
  (s.pennant === 'arm' && corps(c.companies[s.id].arm) === 'Infantry' ? 0.94 : 1) *
  (s.formation === 'square'
    ? 0.58 *
      (hasPerk(c.companies[s.id], 'brace')
        ? 1 - (benefit.brace * intensity(c.companies[s.id], 'brace')) / 100
        : 1)
    : 1);
};
// Losing men on the approach shakes a column more than losses in a set line.
// Base this on individual movement. One late stretcher return or a sentry
// crossing to a vacant firing step must not unsettle the rest of the company.
export const breakingPoint = 10;
const inMotion = (s: Squad) => Math.min(1, (s.marching + 0.5 * s.forming) / Math.max(1, s.men.length));
export const routThreshold = (s: Squad) => breakingPoint + 14 * inMotion(s);
const fightingStress = (co: Company) => 0.9 * (1 - bonus(co, 'courage'));
// Extra exposure applies to living ranks intercepted during a move.
const aliveMan = (p: Man) => p.hp > 0;
const aliveMob = (m: Mob) => m.health > 0;
export const marchExposure = 1.25;
// Keep the Guard's officer protection specific to small arms. The
// formation remains vulnerable to artillery, ice and close combat.
export const smallArmsExposure = (m: Mob) =>
  m.troop
    ? m.troop.loophole && dist2(m,m.troop.loophole.at)<1
      ? 0.6
    : m.troop.stood
      ? 1
      : marchExposure
    : m.kind === 'hollow' && m.frenzy
      ? 0.5 - (m.echo?.file?.alive ? m.echo.file.dread * 0.15 : 0)
      : 1;
// Casualties hit a large, formed line less hard than a small detachment.
// Only men at rest count. Forty or fewer get no extra buffer, and
// extending a company beyond 120 cannot stack a second size bonus.
export const lineSupport = (s: Squad) =>
  s.routing ? 0 : 0.36 * clamp((s.men.length - s.marching - s.forming - 40) / 80, 0, 1);
const shock = (p: Man) => (p.moving ? 1.42 : p.settle > 0 ? 1.1 : 0.83);
export const steadiness = (s: Squad) =>
  trophyCount(s) * trophySpirit +
  (stationBonus(s.position).spirit +
    (s.kit.unbroken ? 0.25 : 0) +
    (s.kit.command === 'magnetic' ? 0.33 : 0) +
    0.38 +
    (s.sheltered ? 0.8 : 0) +
    0.6 * s.drums +
    0.45 * s.inspiring +
    0.25 * s.support +
    (s.officer ? 0.5 : 0) +
    (s.flags.includes('eagle') ? 0.5 : 0)) *
  (1 - 0.45 * inMotion(s));

// Both the field and the company book use these calculations. Sampling the
// book must never consume combat RNG or change a soldier's current orders.
function attackPower(c: Campaign, s: Squad, p: Man, close: boolean, roll: number, z?: Mob | Point) {
  const co = c.companies[s.id],
    arm = arms[co.arm];
  const drill = 1 + p.xp * 0.069 + s.support * 0.04 + (s.surge > 0 ? 0.22 : 0);
  return (
    (p.man.aide ? 1 : arm.power) *
    (1 + trophyCount(s) * trophyDamage / 100) *
    (p.prize ? carrier.damage : 1) *
    (z &&
    'kind' in z &&
    (z.kind === 'brute' || z.kind === 'hollow' || z.kind === 'captain' || z.kind === 'marshal') &&
    hasPerk(co, 'hunters')
      ? 1 + (benefit.hunters * intensity(co, 'hunters')) / 100
      : 1) *
    (s.morale >= 75 && hasPerk(co, 'veterans')
      ? 1 + (benefit.veterans * intensity(co, 'veterans')) / 100
      : 1) *
    (co.training?.hero === 'fury' && s.surge > 0 ? 1 + benefit.fury / 100 : 1) *
    (s.flags.includes('sun') ? 1.1 : 1) *
    (s.pennant === 'arm' && mounted(co.arm) && close ? 1.08 : 1) *
    (1 + levelBonus(rank(s.merit, co))) *
    (1 + bonus(co, 'power')) *
    (1 + stationBonus(s.position).power) *
    (distinction(co, 'veterans') ? 1.04 : 1) *
    drill *
    (0.92 + roll * 0.36)
  );
}
function contactPower(
  c: Campaign,
  s: Squad,
  p: Man,
  power: number,
  impact: number,
  rush: number,
  moving: boolean,
) {
  const co = c.companies[s.id];
  return (
    power *
    (1 + impact) *
    (1 + 1.3 * rush) *
    (1 + 0.25 * quality(co, 'bayonets')) *
    (mounted(co.arm) && moving
      ? 1.28 *
        (1 + bonus(co, 'accuracy')) *
        (hasPerk(co, 'volley') ? 1 + (benefit.volley * intensity(co, 'volley')) / 100 : 1)
      : 1) *
    (hasPerk(co, 'steel') ? 1 + (benefit.steel * intensity(co, 'steel')) / 100 : 1) *
    (s.formation === 'square' ? 0.88 : 0.68) *
    (1 - 0.21 * s.kit.burden) *
    (scar(p.man, 'eye') ? 1.05 : 1) *
    (scar(p.man, 'burn') ? 1.06 : 1)
  );
}
function projectilePower(c: Campaign, s: Squad, power: number) {
  const co = c.companies[s.id],
    arm = arms[co.arm],
    massed = s.fireMode === 'volley';
  const shotPower =
    c.route?.grand && impactRadius(co.arm) ? arm.power * batteryBonus(power / arm.power, 1.25, 0.92) : power;
  return (
    shotPower *
    volleyPower(co) *
    (massed ? 1.19 * (hasPerk(co, 'volley') ? 1 + (benefit.volley * intensity(co, 'volley')) / 100 : 1) : 1)
  );
}
function shotAccuracy(
  c: Campaign,
  s: Squad,
  p: Man,
  distance2: number,
  reach: number,
  facing: number,
  veil: number,
  moving: boolean,
) {
  c = regimentFor(c, s.id);
  const co = c.companies[s.id],
    massed = s.fireMode === 'volley';
  const rating =
    (battery(co.arm) || mounted(co.arm)
      ? 0
      : 0.02 *
        ((c.tech.footSchool ?? 0) + trained(c, 'gunsmith') + trained(c, 'gauges') + trained(c, 'workshop'))) +
    extraAccuracy(co) +
    stationBonus(s.position).aim +
    bonus(co, 'accuracy') +
    0.035 * p.xp;
  const precision =
    (battery(co.arm)
      ? 0.9 + rating - (0.32 * distance2) / sq(s.reach)
      : (c.route ? rangeAccuracy : infantryPrecision)(distance2, reach, rating)) +
    (s.surge > 0 ? 0.12 : 0) -
    (facing < 0 ? 0.16 : 0);
  return (
    precision +
    (p.prize ? carrier.aim : 0) +
    (massed ? (c.route ? 0.025 : 0.08) : 0) -
    (moving ? march.penalty : 0) -
    (scar(p.man, 'burn') ? 0.04 : 0) -
    veil * 0.55 -
    s.kit.burden * 0.16 -
    (100 - s.kit.cohesion) * 0.0016
  );
}
function firingDepthForOrder(c: Campaign, s: Squad) {
  const co = c.companies[s.id];
  const trained = firingDepth(co);
  if (mounted(co.arm) || battery(co.arm)) return trained;
  // Depth is measured in hundredths of a rank, independent of training points.
  if (s.fireMode === 'free') return trained + 200;
  return c.route && s.fireMode === 'volley' ? trained + 100 : trained;
}

export function companyFigures(b: Battle, s: Squad) {
  // Reserve companies have no live men. Reconstruct only the company being
  // read and never add its staff to the actual battlefield support radius.
  if (b.state === 'deploy') {
    if (!b.onField(s.id)) {
      s = setup(b.c, s.id, b.roads, new Reservations());
      s.kit.serving = true;
      squadStats(b.c, s, b.plan.weather, []);
    }
    if (s.men.length) s = { ...s, morale: clamp(s.morale + b.issue.morale, 0, 100) };
  }

  const c = b.c,
    co = c.companies[s.id],
    men = s.men.filter((p) => p.hp > 0),
    shooters = men.filter((p) => p.ranged);
  const mean = (list: Man[], fn: (p: Man) => number) =>
    list.length ? list.reduce((sum, p) => sum + fn(p), 0) / list.length : 0;
  const guides = b.issue.detail === 'guides' ? activeRank(c, 'guides') : 0;
  return {
    shooters: shooters.length,
    damage:
      mean(shooters, (p) => projectilePower(c, s, attackPower(c, s, p, false, 0.5))) *
      (co.shell === 'canister' && impactRadius(co.arm) ? piecePower : 1),
    melee: mean(men, (p) => contactPower(c, s, p, attackPower(c, s, p, true, 0.5), 0, 0, false)),
    aim:
      100 *
      mean(shooters, (p) => clamp(shotAccuracy(c, s, p, sq(s.reach * 0.5), s.reach, 1, 0, false), 0, 1)),
    health: mean(men, (p) => p.max),
    sight: s.reach,
    cycle: s.cycle,
    protection: 100 * (1 - protection(c, s) * (s.sheltered ? 0.72 : 1)),
    march: movement(c, s) * b.issue.pace * s.kit.pace * (guides ? 1 + guideBonus(guides) / 100 : 1),
    survival: recovery(c, s, b.hasCamp) * 100,
    morale: s.morale,
    depth: firingDepthForOrder(c, s) / 100,
  };
}

export class Battle {
  readonly pyres = new Pyres(this);
  readonly c: Campaign;
  readonly plan: ReturnType<typeof battlePlan>;
  readonly party?: FieldParty;
  readonly reinforcements: ReturnType<typeof reinforcementPlan>;
  private musterFloor = 0;
  private nextColumn = 0;
  onField(i: number) {
    return (!this.party || this.party.ids.includes(i)) && !this.orders?.relief?.waiting(i);
  }
  readonly map: number;
  readonly rng: ReturnType<typeof randomStream>;
  readonly squads: Squad[];
  readonly surface: Surface;
  readonly ice?: Ice;
  readonly support: FieldSupport;
  readonly rivalCamp?: RivalCamp;
  get hasCamp() {
    return this.support !== 'detached';
  }
  get canReinforce() {
    return this.state !== 'fight' || (this.hasCamp && !inTrial(this.c, 'isolated'));
  }
  readonly base: CampSite[];
  readonly hospital?: Hospital;
  readonly guns = new GunPark(this);
  readonly bearers = new Bearers(this);
  readonly rescueRoutes = new RescueRoutes(this);
  readonly towers: CampSite[];
  evacuationAt?: number;
  convoyZ: number;
  issue: ReturnType<typeof issuePlan>;
  private column?: ReturnType<typeof openReturn>;
  readonly mobs: Mob[] = [];
  readonly corpses: Corpse[] = [];
  readonly gates = new Map<Building, GateState>();
  readonly projectiles: Projectile[] = [];
  readonly incoming: Incoming[] = [];
  readonly restless: { from: Corpse; due: number; pile?: boolean }[] = [];
  private mixedWave = false;
  private readonly undeadTargets: Mob[] = [];
  enemyLevel = 1;
  enemyDrill = 0;

  private matchArmy() {
    if (!this.c.route || this.c.route.custom) return;
    const companies = this.squads.filter((s) => s.men.length && this.onField(s.id));
    const promotions = companies.reduce((n, s) => n + rank(s.merit, this.c.companies[s.id]), 0);
    this.enemyLevel = 1 + Math.round(promotions / Math.max(1, companies.length));
    this.enemyDrill = enemySkill(this.enemyLevel);
  }
  private pressure = 0;
  readonly wings: Wing[];
  readonly allies: Man[];
  routed = 0;
  private leftBehind = 0;
  risen = 0;
  crossfire = 0;
  returnFire = 0;
  get enemyName() {
    const count = this.plan.regiments.reduce((sum, n) => sum + n, 0);
    return !count
      ? 'dead'
      : count === this.plan.total
        ? uniforms[scene(this.map)?.rival ?? 'Russian'].name
        : 'enemies';
  }
  private readonly sky: WeatherPattern;
  private readonly hours?: FieldHours;
  get sun() { return this.hours?.at(this.time) }
  get outlook() {
    const sun=this.sun;
    if (!sun) return this.weather.label;
    const sky=this.plan.weather==='Morning mist' && this.weather.label==='Morning mist'?'Mist':this.weather.label;
    return sun.period + ' · '+sky;
  }
  get weather() {
    return this.sky.at(this.time, this.plan.weather);
  }
  get daylight(): number {
    const day = phase(this.c);
    if (!this.c.route || inTrial(this.c, 'blackout')) return 0;
    if (this.sun) return this.sun.light;
    if (this.orders?.number === 143) return this.wave < 4 ? 0.76 : this.wave === 4 ? 0.18 : 0;
    if (day <= 3 || (day === 4 && this.wave < 2)) return 0.9;
    return day === 4 ? 0.15 : day === 6 ? 0.26 : 0;
  }
  get fraction() {
    return clamp(this.elapsed / STEP, 0, 1);
  }
  readonly effects: Effect[] = [];
  readonly lost: number[] = [];
  readonly hurt: number[] = [];
  readonly chronicle: string[] = [];
  private nav: Navigation;
  cover: Cover;
  readonly friends = new Spatial<Man>();
  readonly hostiles = new Spatial<Mob>();
  pressureAt(at: Point, r: number) {
    let n = 0;
    for (const m of this.hostiles.near(at, r))
      if (m.health > 0 && !m.troop?.unit.retreat && dist2(at, m) < r * r && ++n >= 20) break;
    return n;
  }
  private readonly crowd = new Crowd();
  private readonly horde = new Horde();
  combatNoise(at: Point) {
    this.horde.signal(at, this.time, false, true);
  }
  private readonly leaders = new Vicinity<Mob>();
  private readonly defences = new Vicinity<Building>();
  private readonly spawns: Appearance[] = [];
  readonly men: Man[];
  private damage: number;
  private readonly byMan = new Map<number, number>();
  private elapsed = 0;
  private spawnIndex = 0;
  private serial = 0;
  private commandChanged = false;
  private readonly parties: Man[][] = [];
  private cooldown = 0;
  private waveTime = 0;
  private clock = 0;
  state: 'deploy' | 'fight' | 'over' = 'deploy';
  time = 0;
  wave = 0;
  kills = 0;
  bounty = 0;
  spent = 0;
  hired = 0;
  readonly ward: Point;
  readonly wardRadius: number;
  reserves: number;
  private nextDraft = new Map<number, number>();
  readonly wardQueue = new Map<number, boolean>();
  promotion?: { id: number; level: number; until: number };
  escaped = 0;
  fled = 0;
  rallies = 0;
  unsteady = 0;
  get campLost() {
    // The defensive outworks do not count as a refuge on their own.
    if (!this.hasCamp) return false;
    return (
      this.resolve <= 0 ||
      (this.base.length > 0 &&
        !this.base.some(
          (site) => site.life > 0 && (site.id === 'ward' || site.id === 'billets' || site.id === 'wagons'),
        ))
    );
  }
  // Re-evaluate on each check. A bearer in this company still matters
  // even though a routing banner no longer grants an aura to its neighbours.
  rallyChance(s: Squad) {
    if (this.campLost || s.fleeing || !s.men.length) return 0;
    let flag = false,
      command = 0,
      music = 0,
      veterans = 0,
      n = 0,
      atCamp = 0;
    for (const p of s.men) {
      if (p.hp <= 0) continue;
      const role = fieldRole(p);
      if (role === 'bearer') flag = true;
      if (role === 'officer') command += p.man.trait === 'inspiring' ? 0.18 : 0.12;
      if (role === 'sergeant') command += 0.042;
      if (role === 'drummer' || role === 'fifer') music += 0.043;
      if (!p.path.length) atCamp++;
      veterans += p.xp;
      n++;
    }
    if (!n) return 0;
    const co = this.c.companies[s.id];
    const nearby = s.flags.length > 0.0;
    const rally = this.squads[setting(this.c, 'rally') - 1];
    const colours =
      rally &&
      !rally.routing &&
      dist2(rally.at, s.at) <= 45 ** 2 &&
      rally.men.some((p) => p.hp > 0 && fieldRole(p) === 'bearer');
    return clamp(
      0.13 +
        (flag ? 0.19 + 0.02 * (this.c.standardRank ?? 0) + (co.pennant === 'national' ? 0.08 : 0) : 0) +
        0.04 * trained(this.c, 'call') +
        0.05 * trained(this.c, 'anthem') +
        (colours ? 0.14 : 0) +
        (nearby ? 0.085 : 0) +
        Math.min(0.235, command) +
        Math.min(0.086, music) +
        Math.min(0.12, (0.025 * veterans) / n) +
        Math.min(0.155, bonus(co, 'courage') * 0.56) +
        0.035 * this.c.tech.fellowship +
        0.05 * (this.c.tech.presence ?? 0) +
        (0.19 * atCamp) / n +
        (0.065 * s.kit.cohesion) / 100 -
        (0.095 * s.kit.fatigue) / 100 +
        0.045 * Math.min(3, s.attempts ?? 0),
      0.08,
      0.96,
    );
  }
  breach = 0;
  resolve = 0;
  rally = 0;
  countdown = 0;
  heldBy = -1;
  held = 0;
  readonly sortie: Sortie;
  breachSite?: Point & { time: number; count: number };
  objective = 'waiting' as 'waiting' | 'open' | 'held' | 'closed';
  get objectiveSite() {
    return this.sortie.site;
  }
  alert = '';
  alertLife = 0;
  report?: AfterAction;
  constructor(c: Campaign) {
    this.c = c;
    mobilise(c);
    this.sortie = new Sortie(this, request(stageDay(c), c));
    this.party = fieldParty(c);
    this.plan = battlePlan(c);
    this.reinforcements = this.party
      ? reinforcementPlan(this.party, this.party.ids, this.plan.waveCounts.length)
      : [];
    if (c.route) {
      const forces = opposition(c);
      if (c.route.custom) this.enemyDrill = forces.experience;
      this.pressure = forces.pressure;
    }
    this.map = fieldIndex(c);
    if (c.route && !c.route.custom && !inTrial(c,'blackout') && stageDay(c)<=campaignLength(c))
      this.hours = dayOf(scene(this.map));
    this.sky = new WeatherPattern(c.seed + 3571 * this.map, c.route?.custom ? '' : scene(this.map)?.name);
    equipTrain(c);
    this.support = this.plan.support;
    this.base = this.hasCamp ? pitch(c, this.map, orderBook(c)?.engagement === 'camp') : [];
    this.convoyZ = convoyLine(this.map, this.hasCamp ? c.baggage?.rank.walls : 0);
    if (c.route && this.hasCamp) this.hospital = new Hospital(c);
    this.towers = this.base.filter((w) => w.id === 'guard');
    this.issue = issuePlan(c, this.party?.cost);
    this.surface = new Surface(this.map);
    const sheets = country(this.map)?.lakes;
    if (sheets) this.ice = new Ice(sheets);
    this.ward = medicalTent(this.map);
    this.wardRadius = c.route ? 16 : 8;
    this.reserves = !this.hasCamp || inTrial(c, 'isolated') ? 0 : reservesAtCamp(c);
    this.rng = randomStream(c.seed + 3291 * c.night);
    if (c.route && c.status === 'camp') {
      // Older saves and end-of-battle orders may be inside a new restricted zone.
      const outside = c.companies.flatMap((co, i) => (offLimits(this.map, false, co.order) ? [i] : []));
      if (outside.length) deployLine(c, outside);
    }
    this.engineering = new FieldEngineering(this,!!orderBook(c) && !c.route?.custom);
    this.nav = new Navigation(c.works, this.map, undefined, this.ruins, this.engineering.banks);
    for (const w of c.works) if (w.kind === 'gate' && w.life > 0) this.gates.set(w, { lift: 0, linger: 0 });
    this.cover = new Cover(this.map, c.works, this.gates, this.c.route ? this.surface : undefined, this.ruins, this.engineering.gate?.remaining ? this.engineering.gate : undefined);
    const occupied = new Reservations();
    this.squads = c.companies.map((_, i) => setup(c, i, this.nav, occupied, !this.onField(i)));
    this.matchArmy();
    this.men = this.squads.flatMap((s) => s.men);
    this.wings = this.plan.wings.map(
      (x, id) => new Wing(id, x, this, this.nav, (m, at) => deployMan(c, c.companies[0], m, at, 0)),
    );
    if (this.plan.army) {
      for (const w of this.wings) for (const p of w.men) occupied.push(p);
      const square = scene(this.map)?.name === 'The Pyramids';
      for (const station of this.plan.army.positions) {
        this.wings.push(
          new Wing(
            this.wings.length,
            station.x,
            this,
            this.nav,
            (m, at) => deployMan(c, c.companies[0], m, at, 0),
            undefined,
            undefined,
            { station, occupied, square },
          ),
        );
      }
    }
    this.allies = this.wings.flatMap((w) => w.men);
    this.damage = levels[c.difficulty].damage * (1 + Math.min(14, phase(c) - 1) * 0.018);
    this.resolve = c.refugees;
    if (this.support === 'both') this.rivalCamp = new RivalCamp(this);
    this.orders = FieldOrders.create(this);
    if (this.orders?.script.engagement === 'raid' || this.orders?.script.engagement === 'sortie') {
      for (const s of this.squads) if (!c.companies[s.id].fireMode) s.fireMode='hold';
    }
    if (this.orders) this.command = new FieldCommand(this);
    if (this.orders && !this.orders.ceremonial && phase(c) >= 4) this.blight = new Blight(this);
    for (const s of this.squads) squadStats(c, s, this.plan.weather, this.squads);
  }
  readonly orders?: FieldOrders;
  readonly command?: FieldCommand;
  readonly blight?: Blight;
  duty?: FieldDuty;
  readonly ruins = new Set<Feature>();
  readonly engineering: FieldEngineering;
  changePassage() {
    this.approach = undefined;
    this.updateWorks(undefined, true);
  }
  private clearPassage() {
    // The half-metre grid includes a margin around the abutments. Evacuate
    // that whole footprint before regrouping, otherwise a stopped man can
    // be given his old place in mid-air and block his company's next order.
    const obstructed = (p: Point) =>
      this.engineering.blocked(p.x, p.z, 0.86) && this.nav.solid(p);
    for (const m of this.mobs) {
      if (m.bridge !== undefined && !this.engineering.open(m.bridge)) {
        m.bridge = this.engineering.crossing(m.x);
        if (m.troop) m.troop.unit.center = m.bridge;
      }
      if (obstructed(m)) {
        const bank = this.nav.space(m);
        m.x = bank.x;
        m.z = bank.z;
      }
    }
    for (const p of [...this.men, ...this.allies]) {
      if (p.hp <= 0 || p.fled) continue;
      if (obstructed(p.goal)) p.goal = this.nav.space(p.goal);
      if (!obstructed(p)) continue;
      const bank = this.nav.space(p);
      p.x = bank.x;
      p.z = bank.z;
    }
  }
  collapseBuilding(target: Feature | Building) {
    if ('height' in target) {
      if(this.ruins.has(target))return;
      this.ruins.add(target);
      for(const s of this.squads) if(s.house===target)this.leaveHouse(s);
      this.approach = undefined;
    } else {
      target.life = 0;
      if (isPost(target)) this.vacate(target);
    }
    this.effects.push({ kind: 'break', x: target.x, z: target.z });
    this.updateWorks();
  }
  private rubble = new Set<Building>();
  private detachment?: Wing;
  joined = 0;
  private recalled = 0;
  private reliefFromCorps:number[]=[];
  get roads() {
    return this.nav;
  }
  revenant(p: Point, kind: Strain, goal: number) {
    this.spawn({ x: p.x, z: p.z, time: 0, kind, goal, emerge: true });
    this.mixedWave = true;
    this.risen++;
    return this.mobs[this.mobs.length - 1];
  }
  crackAt(at: Point, force: number) {
    const hole = this.ice?.fracture(at.x, at.z, force);
    if (!hole) return false;
    this.splitIce(hole);
    this.effects.push({ kind: 'splash', ...hole, size: hole.radius });
    return true;
  }
  obstructStreet(at: Point, fire: boolean) {
    const w: Building = {
      x: at.x,
      z: at.z,
      angle: 0,
      kind: 'barricade',
      life: 94,
      max: 94,
      built: 0,
      cost: 0,
    };
    this.rubble.add(w);
    this.c.works.push(w);
    this.updateWorks();
    this.effects.push({ kind: 'burst', x: w.x, z: w.z, size: 3 });
    this.message(
      fire ? 'The street is on fire. Use the side lane.' : 'The main street is blocked. Use the side lane.',
      true,
    );
  }
  askForRelief(at: Point) {
    const w = this.wings
      .filter((w) => w.men.length && !w.truce)
      .sort((a, b) => dist2(at, a.at) - dist2(at, b.at))[0];
    if (!w) return -1;
    this.detachment = w;
    w.assign({ x: at.x, z: at.z + 12 }, this.nav);
    this.message(w.name + ' is falling back. Cover the gap!', true);
    return w.id;
  }
  returnRelief() {
    this.detachment?.resume(this.nav);
    this.detachment = undefined;
  }
  recallPatrol(post: Point, flank?:number) {
    const wing=flank??1;
    const gate = approachRoad(this, post, wing)(0, 2);
    gate.x -= wing*12;
    const w = new Wing(this.wings.length,gate.x,this,this.nav,
      (m,at)=>deployMan(this.c,this.c.companies[0],m,at,0),undefined,{gate,size:36,relief:!!flank});
    this.wings.push(w);
    this.allies.push(...w.men);
    this.recalled += w.men.length;
    w.assign(post,this.nav);
    this.message(flank?'Corps reserve · 36 men on the '+(flank<0?'western':'eastern')+' road':'36 men answered the beacon on the eastern road', true);
  }
  // Advance only entries still in the queue. The original headcount and
  // any other impending attacks survive an early alarm unchanged.
  callUp(held: Appearance[], delay: number) {
    const pending = this.spawns.splice(this.spawnIndex);
    const remaining = new Set(pending);
    for (const [i,a] of held.entries())
      if (remaining.has(a)) a.time = Math.min(a.time, this.waveTime + delay + i * .012);
    this.spawns.push(...pending.sort((a,b) => a.time - b.time));
  }
  answerTruce(accept: boolean,engagement?:import('./engagements').Engagement) {
    const council=engagement==='council', harbour=engagement==='embarkation';
    if (!accept) {
      this.message(harbour?'Terms refused · The batteries are opening fire':council?'Talks have broken down · The garrison is holding the gates':'Terms refused · The escorts stay with the train', true);
      return;
    }
    // A negotiated corridor lasts for the rest of this action. Revoke
    // pursuit and any shot ordered while the envoy was still on his way.
    this.ceaseFire();
    const available = this.mobs.filter((m) => m.troop && m.health > 0 && !m.troop.unit.retreat);
    const volunteers = council || harbour ? [] : available.filter(
      (m) =>
        m.z >= arena(this.map).front + 2 &&
        !m.troop!.unit.cavalry &&
        m.troop!.role !== 'crew' &&
        m.troop!.unit.number % 4 !== 0,
    );
    for (const m of available) m.troop!.unit.retreat = true;
    const join = volunteers.sort((a, b) => b.z - a.z).slice(0, 2 * wingSize);
    this.joined = join.length;
    for (let start = 0; start < join.length; start += wingSize) {
      const group = join.slice(start, start + wingSize);
      const x = clamp(group[0].x, -70, 70);
      const w = new Wing(
        this.wings.length,
        x,
        this,
        this.nav,
        (m, at) => deployMan(this.c, this.c.companies[0], m, at, 0),
        group,
      );
      this.wings.push(w);
      this.allies.push(...w.men);
      w.assign({ x, z: -11 }, this.nav);
    }
    this.message(
      this.joined
        ? this.joined + ' former opponents have joined the regiment.'
        : harbour?'Terms signed · Passage to the harbour is open':council?'The gates are open · Take the keys at St Paul’s':'The living have agreed to stand down.',
      true,
    );
  }
  // Final survivors are not a new wave. Never skip an undeployed wave,
  // a commander, a live contact or a reinforcement still due to rise.
  private cleanupTime = 0;
  private securedUntil = 0;
  get victorySeconds() {
    return this.securedUntil ? Math.max(0, Math.ceil((this.securedUntil - this.clock) * STEP)) : 0;
  }
  get ceasefire() {
    return !!this.orders?.underFlag || !!this.orders?.pact || !!this.blight?.unrest.truce;
  }
  ceaseFire() {
    // Clear both sides' old orders once. The fighting continues and the
    // normal acquisition, reload and line-of-sight tests still apply.
    for (const s of this.squads)
      if (s.marked?.troop || s.charge || s.steel?.mode === 'charge') this.halt(s.id);
    const release = (p: Man) => {
      if (p.target?.troop) this.release(p);
      p.thrust = undefined;
      p.pursuit = undefined;
    };
    for (const p of this.men) release(p);
    for (const p of this.allies) release(p);
    for (const m of this.mobs)
      if (m.troop?.target && 'hp' in m.troop.target) {
        m.troop.target = undefined;
        m.troop.aim = 0;
      }
  }
  private secureField() {
    // Only a cleared field starts the timed search for spoils.
    this.securedUntil = this.clock + Math.round(30 / STEP);
    // Any survivors here are optional mound risings. Settle them without kill credit.
    this.disperse();
    this.incoming.length = this.projectiles.length = this.restless.length = 0;
    this.spawnIndex = this.spawns.length;
    this.countdown = 0;
    this.breachSite = undefined;
    for (const s of this.squads) {
      if (s.charge || s.steel || s.marked) this.halt(s.id);
      for (const p of s.men) {
        this.release(p);
        p.thrust = undefined;
        p.pursuit = undefined;
      }
    }
  }
  private wonField() {
    if ((this.orders?.march || this.orders?.sustained) && !this.orders.complete) return false;
    if (
      this.state !== 'fight' ||
      !this.wave ||
      this.wave !== this.plan.waveCounts.length ||
      this.pending ||
      this.incoming.length ||
      this.blight?.pending ||
      this.unsteady
    )
      return false;
    let active = 0;
    const threshold = Math.min(20, Math.floor(this.plan.total * 0.012));
    for (const m of this.mobs) {
      if (m.fromPile || m.troop?.unit.retreat) continue;
      if (
        ++active > threshold ||
        m.kind === 'marshal' ||
        m.kind === 'captain' ||
        m.contact ||
        m.troop?.target
      )
        return false;
    }
    if (!active) return true;
    const steady = this.squads.reduce((n, q) => n + (q.routing ? 0 : q.men.length), 0);
    return steady >= active * 5;
  }
  get fieldSecured() {
    return this.cleanupTime > 0 || this.securedUntil > 0 || !!this.orders?.grace;
  }
  get canExtract() {
    return (
      this.state === 'fight' &&
      !this.securedUntil &&
      !!this.orders?.canExtract &&
      !this.unsteady &&
      this.squads.some((s) => s.men.length && !s.routing)
    );
  }
  get canConclude() {
    return (
      this.state === 'fight' &&
      (!!this.securedUntil || this.canExtract || (this.fieldSecured && this.wonField()))
    );
  }
  get collecting() {
    return !!this.duty?.drops.some((p) => p.colours);
  }
  get fieldNote() {
    if (!this.canConclude) return '';
    if (this.securedUntil) return 'Finish now';
    if (this.orders?.ceremonial) return 'Guard mounted';
    if (this.canExtract) return 'Leave with victory';
    if (this.orders?.active && !this.orders.complete && !this.orders.failed) return 'Orders unfinished';
    if (this.collecting) return 'Colours to recover';
    if (this.objective === 'open' && this.sortie.second) return this.sortie.text;
    return this.mobs.length ? this.mobs.length + ' scattered' : 'Field secured';
  }
  private disperse() {
    // No kills, loot, promotions or XP for anyone left unengaged.
    for (const m of this.mobs) {
      if (m.fromPile) this.leftBehind++;
      else this.routed++;
    }
    this.mobs.length = 0;
  }
  conclude() {
    if (!this.canConclude) return false;
    if (this.canExtract && !this.wonField()) {
      // Do not award kills, routes or spoils for opponents left in the field.
      this.orders!.extracted = true;
      this.finish(true);
      return true;
    }
    if (this.orders?.active && !this.orders.complete && !this.orders.failed)
      this.orders.failed = 'Field secured · Orders left unfinished';
    this.disperse();
    this.finish(true);
    return true;
  }
  withdraw() {
    if (this.securedUntil || !this.orders?.active || this.state !== 'fight') return false;
    this.orders.withdrawal = true;
    this.orders.failed = 'Orderly withdrawal';
    this.finish(false);
    return true;
  }
  get fit() {
    return this.squads.reduce((n, s) => n + s.men.length, 0);
  }
  get pending() {
    if (this.securedUntil) return 0;
    return this.spawns.length - this.spawnIndex + (this.orders?.march?.pending ?? 0);
  }
  // Recoveries and repeat rises are real combatants but grant no second kill credit.
  repeatLosses = 0;
  get remaining() {
    return (
      this.plan.total + this.sectorTroops +
      (this.rivalCamp?.returned ?? 0) -
      this.repeatLosses +
      this.risen -
      this.mobs.reduce((n, m) => n + Number(!!m.fromPile && m.health > 0), 0) -
      this.crossfire -
      this.joined -
      this.kills -
      this.escaped -
      this.routed -
      this.leftBehind
    );
  }
  get waveSize() {
    return this.plan.waveCounts[this.wave - 1] || 0;
  }
  get currentFront() {
    return this.plan.fronts[Math.max(0, this.wave - 1)];
  }
  begin() {
    if (this.state !== 'deploy' || !this.fit || this.c.status !== 'camp') return false;
    if (this.party && (this.c.baggage?.supplies ?? 0) < this.party.cost) return false;
    this.issue = mobiliseTrain(this.c, this.party?.cost);
    if (this.hospital && this.issue.detail === 'ambulances') {
      const teams = extraTeams(activeRank(this.c, 'ambulances'));
      this.hospital.plan.bearers += teams;
      this.hospital.plan.beds += 2 * teams;
    }
    this.hospital?.deploy(this);
    this.column = openReturn(this.c, this.issue.ration);
    if (this.issue.morale)
      for (const s of this.squads) s.morale = clamp(s.morale + this.issue.morale, 0, 100);
    this.orders?.relief?.plan();
    this.musterFloor = Math.ceil(this.fit * 0.72);
    this.state = 'fight';
    this.sendWave();
    this.orders?.begin();
    this.sectorAttack();
    this.pyres.seedRetreat();
    if (this.orders?.active) this.duty = new FieldDuty(this);
    distributePrizes(this);
    this.reliefFromCorps=baggageOf(this).filter(q=>q.order==='lend').map(q=>q.company);
    return true;
  }
  nearWard(p: Point) {
    return this.hasCamp && standing(this.c, 'ward') && dist2(p, this.ward) <= sq(this.wardRadius);
  }
  resting(s: Squad) {
    return !!s.men.length && !s.routing && this.nearWard(s.order) && this.nearWard(s.at);
  }
  refit(i: number, index = 0, count = 1, queue = false) {
    const offset = (index - (count - 1) * 0.5) * Math.min(13, 20 / Math.max(1, count - 1));
    return this.visitWard(i, offset, queue);
  }
  private visitWard(i: number, offset: number, queue: boolean) {
    const s = this.squads[i];
    if (!this.hasCamp || this.state !== 'fight' || !s?.men.length || s.routing || !standing(this.c, 'ward'))
      return false;
    const arm = this.c.companies[i].arm;
    const files = battery(arm) ? 6 : mounted(arm) ? 10 : this.c.route ? 16 : 10;
    // Reserve space for the men who will rejoin, even when only a few remain.
    const dest = formationAt(
      { x: this.ward.x + offset, z: this.ward.z },
      { ...s.order, files, angle: 0 },
      undefined,
      Math.max(s.men.length, initialSize(arm, this.c)),
      this.map,
    );
    const home = s.refit?.home ?? (queue ? s.queue.at(-1) : undefined) ?? s.order;
    if (!this.move(i, dest, queue)) return false;
    s.refit = { home: { ...home }, tent: dest };
    this.nextDraft.delete(i);
    this.wardQueue.delete(i);
    return true;
  }
  private reserveRate(i: number) {
    const arm = this.c.companies[i].arm;
    return battery(arm) ? 12 : mounted(arm) ? 4 : 1;
  }
  // A group visit relieves the line in turn. Keep fit companies firing
  // and use the same reserve and roster limits as the tent itself.
  private needCare(s: Squad) {
    if (!s?.men.length || s.routing || s.refit) return 0;
    const size = initialSize(this.c.companies[s.id].arm, this.c);
    const vacancies =
      this.reserves >= this.reserveRate(s.id) && freePlaces(this.c)
        ? Math.max(0, size - strength(this.c, s.id))
        : 0;
    const wounds = s.men.reduce((n, p) => n + (p.hp < p.max - 0.001 ? 1 - p.hp / p.max : 0), 0);
    return (vacancies + wounds) / size;
  }
  sendToWard(ids: number[], queue = false) {
    if (!this.hasCamp || this.state !== 'fight' || !standing(this.c, 'ward')) return 0;
    if (ids.length === 1) return Number(this.refit(ids[0], 0, 1, queue));
    const visits = ids.map((id) => ({ id, need: this.needCare(this.squads[id]) })).filter((o) => o.need > 0);
    visits.sort((a, b) => b.need - a.need);
    for (const { id } of visits) this.wardQueue.set(id, queue);
    this.relieveLine();
    return ids.filter((id) => this.wardQueue.has(id) || this.squads[id]?.refit).length;
  }
  private relieveLine() {
    if (!this.wardQueue.size) return;
    if (!standing(this.c, 'ward')) return this.wardQueue.clear();
    const places = this.c.route && activeRank(this.c, 'ward') > 0 ? [-10, 10] : [0];
    // A single explicit order can send a company straight to the tent.
    // Leave its side of the approach clear until it sets off for home.
    for (const s of this.squads)
      if (s.refit && s.men.length) {
        const side = s.refit.tent.x - this.ward.x;
        places.splice(places.length === 2 && side > 0 ? 1 : 0, 1);
      }
    for (const [id, queue] of this.wardQueue) {
      if (!places.length) break;
      this.wardQueue.delete(id);
      if (!this.needCare(this.squads[id])) continue;
      if (this.visitWard(id, places[0], queue)) places.shift();
      else this.message(ranks[id] + ' • No path to the hospital');
    }
  }
  private tendCamp() {
    for (const s of this.squads) {
      if (s.refit && !standing(this.c, 'ward')) {
        this.resumePost(s);
        continue;
      }
      if (!this.resting(s)) {
        this.nextDraft.delete(s.id);
        continue;
      }
      const visit = s.refit;
      if (visit && dist2(s.order, visit.tent) < 0.0001) visit.since ??= this.time;
      if (!this.nextDraft.has(s.id)) this.nextDraft.set(s.id, this.time + 2);
      if (this.time < this.nextDraft.get(s.id)!) continue;
      this.nextDraft.set(s.id, this.time + 2);
      if (!s.men.some((p) => p.safeFor >= 2 && this.nearWard(p))) continue;
      const arm = this.c.companies[s.id].arm;
      const rate = this.reserveRate(s.id);
      const n = Math.min(
        battery(arm) ? 1 : mounted(arm) ? 3 : this.c.route ? 10 : 4,
        Math.floor(this.reserves / rate),
        initialSize(arm, this.c) - strength(this.c, s.id),
        freePlaces(this.c),
      );
      if (n > 0 && this.draft(s.id, 'reinforce', n) >= 0) {
        this.reserves -= n * rate;
        continue;
      }
      if (!visit || visit.since === undefined || s.men.some((p) => p.hp < p.max - 0.001)) continue;
      // Give stragglers and new arrivals time to close up before setting out.
      if (this.time - visit.since < 12 && s.men.some((p) => !this.nearWard(p) && dist2(p, p.goal) > 2.25))
        continue;
      this.resumePost(s);
    }
    this.relieveLine();
  }
  private resumePost(s: Squad) {
    const visit = s.refit;
    if (!visit) return;
    const dest = s.queue.shift() ?? visit.home;
    delete s.refit;
    this.nextDraft.delete(s.id);
    const post = postAt(this.c, dest);
    const blocked = dest.station && (!post || (this.tenant(post) && this.tenant(post) !== s));
    if (blocked || !this.move(s.id, dest, true, true)) {
      s.queue.length = 0;
      this.message(ranks[s.id] + ' • Former post unavailable. Holding at camp.');
    } else this.message(ranks[s.id] + ' • Returning to duty.');
  }
  // Only an actual fallen member of our roster can be recovered. A coat,
  // a monster's serial number or a shade of a living patient isn't proof.
  private rescueCandidate(z: Mob, body: Corpse) {
    const m = body.former;
    const service = this.hospital;
    if (!service || !m?.fallen || !this.c.roster.includes(m) || m.struck === 'desertion' ||
        (z.burning && !z.burning.blue) || water(body.x, body.z, this.map) || service.has(m)) return false;
    const s = this.squads[m.company];
    const p = this.men.find(p => p.man === m) ??
      deployMan(this.c, this.c.companies[m.company], m, { x: body.x, z: body.z }, 0, s.merit);
    p.hp = 0;
    body.patient = 'revival';
    body.transient = true;
    service.admit(p, body);
    return true;
  }
  roomFor(m: Soldier) {
    return m.aide
      ? this.c.roster.filter(q => q.company === m.company && q.aide && !q.fallen).length < 12
      : strength(this.c, m.company) < capacity(this.c.companies[m.company].arm, this.c);
  }
  // The roll changes on physical pickup. An uncollected body still counts
  // as a loss if the battle ends, or the ground burns before help arrives.
  recoverFallen(p: Man, body: Corpse) {
    const m = p.man, c = this.c, s = this.squads[m.company];
    const casualty = this.lost.indexOf(m.id);
    if (casualty >= 0) this.lost.splice(casualty, 1);
    if (m.role === 'officer' && c.roster.some(q => q.company === m.company && q.role === 'officer' && !q.fallen)) {
      m.role = 'private';
      p.ranged = !mounted(c.companies[m.company].arm) && !m.aide;
    }
    m.fallen = 0;
    delete m.struck;
    delete m.curse;
    m.returnDay = c.night + 1;
    this.hurt.push(m.id);
    if (!this.men.includes(p)) {
      this.men.push(p);
      s.kit.arrive([p]);
    }
    // A carrier can still fall. A second crew should find a normal wounded
    // soldier there, never a second copy of the same zombie.
    Object.assign(body, { kind: 'man', ci: m.company, id: m.id, job: m.role, coat: colours[c.livery].coat });
    delete body.dress;
    delete body.echo;
    delete body.former;
    delete body.remnant;
    m.deeds.push('Day ' + c.night + ' · Recovered from the risen');
    this.message(m.name + ' rescued from the risen · Bound for the ward');
  }
  private readonly rejoin = (p: Man, gate = clinicGate(this.ward, p.man.id)) => {
    const s = this.squads[p.man.company];
    if (s.routing > 0 || p.hp > 0 || p.man.fallen) return false;
    const id = p.man.id,
      index = this.hurt.indexOf(id);
    if (index < 0 || s.men.includes(p)) return false;
    if (!this.onField(s.id)) {
      // A veteran from an earlier battle may belong to a reserve company.
      this.hurt.splice(index, 1);
      p.man.wounds++;
      p.man.returnDay = 0;
      this.men.splice(this.men.indexOf(p), 1);
      return true;
    }
    const { entrance, door } = gate;
    const reserved = s.men.map((q) => q.goal);
    // Fill a gap in the current formation. It may have moved or been
    // assigned to a fort since this soldier was carried off.
    const layout = dutyPlaces(postAt(this.c, s.order), this.c.companies[s.id].arm, s.men.length + 1);
    const slots = layout && (p.ranged ? layout.line : layout.support);
    let goal = slots?.find((a) => (p.ranged || !a.deck) && !reserved.some((q) => dist2(q, a) < 0.0001));
    if (!goal) {
      const total = s.men.length + 1;
      for (let i = 0; i < total; i++) {
        const check = slot(s.order, i, total);
        if (!reserved.some((q) => dist2(q, check) < 0.54) || i === total - 1) {
          goal = this.nav.space(check, reserved);
          break;
        }
      }
    }
    if (!goal) return false;
    const path = this.nav.via(entrance, goal);
    // A sealed-off post can reopen when a gate is built or the company moves.
    if (!path) return false;
    Object.assign(p, {
      x: door.x,
      z: door.z,
      goal,
      path,
      lift: 0,
      hp: p.max,
      hit: 0,
      shot: 0,
      recovery: 0,
      aim: 0,
      face: 0,
      energy: p.man.morale,
      moving: true,
      settle: 0,
      pursuit: undefined,
      combat: false,
      safeFor: 0,
    });
    s.men.push(p);
    if (layout) this.fillPosts(s);
    p.path.unshift(entrance);
    if (s.men.length === 1) s.morale = 50;
    this.hurt.splice(index, 1);
    p.man.wounds++;
    s.kit.returned++;
    if (this.duty && inscribeWound(this.c, p.man)) this.duty.citations.scars++;
    p.man.returnDay = 0;
    p.man.deeds.push('Day ' + this.c.night + ' · Wounded and returned to the line');
    this.commandChanged = true;
    return true;
  };
  // New soldiers join from the rear road in battle. They earn no XP
  // before serving and use the same paths, company orders and casualty roll.
  recruitmentRoll(i: number) {
    const reserve = this.state === 'deploy' && !this.onField(i);
    const serving = this.state === 'deploy'
      ? available(this.c, i).filter(m => !m.aide).length
      : this.squads[i].men.filter(p => !p.man.aide && p.hp > 0).length;
    return { serving, recovering: Math.max(0, strength(this.c, i) - serving), reserve };
  }
  hire(i: number, kind: Contract | 'reinforce') {
    // Replacements join the reserve roll without spawning on the battlefield.
    if (kind === 'reinforce' && this.state === 'deploy' && this.squads[i] && !this.onField(i))
      return recruit(this.c, i, draftSize(this.c.companies[i].arm, this.c)) ? i : -1;
    return this.draft(i, kind, 0);
  }
  private draft(i: number, kind: Contract | 'reinforce', reserve: number, role?: StaffRole) {
    if ((kind === 'reinforce' && allowance(this.c) < Math.max(1, reserve)) || !this.canReinforce) return -1;
    if (this.state === 'over' || this.c.status !== 'camp' || !this.squads[i]) return -1;
    const c = this.c,
      purse = c.stores,
      oldSize = c.roster.length;
    let s = this.squads[i];
    const occupied = new Reservations();
    for (const p of this.men) if (p.hp > 0) occupied.push(p.goal);
    const column = kind !== 'reinforce';
    if (column) {
      if (this.state !== 'deploy') return -1;
      i = enlist(c, kind);
      if (i < 0) return -1;
      if (this.party) c.detail = { day: stageDay(c), ids: [...this.party.ids] };
      s = setup(c, i, this.nav, occupied, !this.onField(i));
      this.squads.push(s);
    } else {
      if (s.routing || !this.onField(i)) return -1;
      if (role) {
        const m = addMan(c, i, role);
        if (battery(c.companies[i].arm)) m.aide = true;
        c.stores -= staffPrice[role];
      } else if (reserve) for (let j = 0; j < reserve; j++) addMan(c, i);
      else if (!recruit(c, i, draftSize(c.companies[i].arm, c))) return -1;
      const n = c.roster.length - oldSize,
        total = s.men.length + n;
      for (const soldier of c.roster.slice(oldSize)) {
        const pt = this.nav.space(slot(s.order, s.men.length, total), occupied);
        occupied.push(pt);
        s.men.push(deployMan(c, c.companies[i], soldier, pt, s.order.angle, s.merit));
      }
      if (s.morale < 38) s.morale = 60;
    }
    const arrivals = s.men.slice(oldSize - c.roster.length);
    if (this.state === 'fight') {
      const entrance = s.order.x < 0 ? -1 : 1;
      const traffic = this.men.filter((p) => p.hp > 0 && p.z > 12).map((p) => ({ x: p.x, z: p.z }));
      for (let j = 0; j < arrivals.length; j++) {
        const p = arrivals[j];
        const at = this.nav.space(
          reserve
            ? {
                x: this.ward.x + ((j % 6) - 2.5) * 1.42,
                z: this.ward.z - (this.c.baggage ? 5.15 : 1.5) - Math.floor(j / 6) * 1.5,
              }
            : {
                x: entrance * (6.6 + (j % 24) * 1.5),
                z: arena(this.map).rear + (this.c.baggage ? -1 : 2.75) - Math.floor(j / 24) * 1.5,
              },
          traffic,
        );
        traffic.push(at);
        p.x = at.x;
        p.z = at.z;
        const route = this.nav.via(at, p.goal);
        if (route) p.path = route;
        else p.goal = at;
      }
      this.spent += purse - c.stores;
      this.hired += arrivals.length;
      this.effects.push({ kind: 'march', x: entrance * 10, z: arena(this.map).rear + 2.5 });
    }
    if (this.duty) s.kit.serving = true;
    if (!column) s.kit.arrive(arrivals);
    this.men.push(...arrivals);
    if (this.state === 'deploy' && c.route) {
      this.issue = issuePlan(c, this.party?.cost);
      Object.assign(this.plan, battlePlan(c, this.plan.army));
      const forces = opposition(c);
      if (c.route.custom) this.enemyDrill = forces.experience;
      this.pressure = forces.pressure;
    }
    if (this.state === 'deploy') {
      this.matchArmy();
      this.deploy();
    } else if (s.order.station) this.fillPosts(s, arrivals);
    s.ready = s.men.filter((p) => p.ranged && !p.recovery).length;
    for (const squad of this.squads) squadStats(c, squad, this.plan.weather, this.squads);
    return i;
  }

  private threatened(site: Footprint) {
    return this.mobs.some((m) => m.health > 0 && touches(site, m, 0.72));
  }
  construction(sites: Footprint[]) {
    const check = placement(this.c, sites, undefined, this.state === 'fight');
    if (!check.reason && this.state === 'fight' && sites.some((site) => this.threatened(site)))
      check.reason = 'Drive enemies back first';
    return check;
  }
  // The ghost and the click use exactly the same legal footprint. A nearby
  // free patch is often all that is needed to clear a file or a riverbank.
  fitWorks(sites: Footprint[]) {
    if (!this.c.route && sites[0]?.kind === 'redoubt') sites = sites.map((p) => ({ ...p, compact: true }));
    const { reason } = this.construction(sites);
    if (
      !reason ||
      !sites.length ||
      reason.includes('limit') ||
      reason.includes('crowns') ||
      reason.startsWith('Build barracks') ||
      reason.startsWith('Barracks')
    )
      return sites;
    const angle = sites[0].angle ?? 0;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    for (const r of [0.24, 0.5, 0.86, 1.3, 1.8, 2.35, 3.1]) {
      for (const [u, v] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
        [-0.707, -0.707],
        [0.707, -0.707],
        [-0.707, 0.707],
        [0.707, 0.707],
      ]) {
        const shifted = sites.map((p) => ({
          ...p,
          x: p.x + r * (c * u - s * v),
          z: p.z + r * (s * u + c * v),
        }));
        if (!this.construction(shifted).reason) return shifted;
      }
    }
    return sites;
  }
  build(sites: Footprint[]) {
    if (inTrial(this.c, 'isolated')) return 'Cut off from supplies';
    if (this.state !== 'fight') return 'No battle';
    const { reason, cost } = this.construction(sites);
    if (reason) return reason;
    if (!buildRun(this.c, sites, undefined, true)) return 'Cannot build here';
    this.spent += cost;
    this.updateWorks(sites);
    return '';
  }
  maintain(p: Point, task: 'remove' | 'repair') {
    if (inTrial(this.c, 'isolated')) return 'Cut off from supplies';
    if (this.state !== 'fight') return 'No battle';
    const w = closestBuilding(this.c, p);
    if (!w) return 'Choose a field work';
    if (this.threatened(w)) return 'Drive enemies back first';
    if (task === 'repair') {
      if (w.life >= w.max) return 'Already at full strength';
      const price = repairPrice(w);
      if (!repair(this.c, p)) return 'Repair costs ' + price + ' crowns';
      this.spent += price;
    } else {
      if (underCanvas(this.c, w)) return 'Barracks still in use';
      if (!dismantle(this.c, p)) return 'Cannot remove this work';
      if (isPost(w)) this.vacate(w);
      this.updateWorks();
    }
    return '';
  }
  private relief = new WeakMap<Squad, { post: Post; vacant: Place[]; due: number }>();
  private fillPosts(s: Squad, arrivals: Man[] = []) {
    const pending = this.relief.get(s);
    this.relief.delete(s);
    const post = postAt(this.c, s.order),
      layout = dutyPlaces(post, this.c.companies[s.id].arm, s.men.length);
    if (!post || !layout || !s.men.length) return;
    const taken = new Set<Place>();
    for (const p of s.men) {
      if (p.hp <= 0 || arrivals.includes(p)) continue;
      const position = (p.ranged ? layout.line : layout.support).find((a) => dist2(a, p.goal) < 0.0001);
      if (!position) continue;
      taken.add(position);
      // An upgrade may add a platform underneath an existing file.
      // Changing its height never requires a new path or an aiming reset.
      if (position.deck !== p.goal.deck || position.look !== p.goal.look) p.goal = position;
    }
    for (const p of arrivals) {
      const slots = p.ranged ? layout.line : layout.support;
      const goal = slots.find((a) => !taken.has(a) && (p.ranged || !a.deck));
      if (!goal) continue;
      const route = this.nav.via(p, goal);
      if (!route) continue;
      p.path = route;
      p.goal = goal;
      taken.add(goal);
    }
    const vacant = layout.line.filter((a) => a.deck && !taken.has(a));
    if (vacant.length && s.men.some((p) => p.hp > 0 && p.ranged && !p.goal.deck))
      this.relief.set(s, { post, vacant, due: pending?.post === post ? pending.due : this.time + 0.5 });
  }
  private relieve(s: Squad) {
    const job = this.relief.get(s);
    if (!job || job.due > this.time || s.routing) return;
    if (job.post.life <= 0 || !assigned(s.order, job.post) || s.queue.length) {
      this.relief.delete(s);
      return;
    }
    job.due = this.time + 0.35;
    // A fallen reserve leaves an empty place. Only an uncovered platform
    // needs relief, and no one walks off another wall to provide it.
    let best: Man | undefined,
      slot = 0,
      shortest = Infinity,
      waiting = false;
    for (const p of s.men) {
      if (!p.ranged || p.hp <= 0 || p.goal.deck) continue;
      waiting = true;
      if (
        p.target ||
        p.aim ||
        p.shot ||
        p.moving ||
        p.path.length ||
        p.hit > 0 ||
        p.energy < 0 ||
        dist2(p, p.goal) > 0.01
      )
        continue;
      for (let i = 0; i < job.vacant.length; i++) {
        const d = dist2(p, job.vacant[i]);
        if (d < shortest) {
          best = p;
          slot = i;
          shortest = d;
        }
      }
    }
    if (!best) {
      if (!waiting) this.relief.delete(s);
      return;
    }
    const goal = job.vacant[slot];
    const route = this.nav.via(best, goal);
    if (route) {
      best.goal = goal;
      best.path = route;
      job.vacant.splice(slot, 1);
    }
    if (!job.vacant.length) this.relief.delete(s);
  }
  private vacate(w: Post) {
    for (const s of this.squads) {
      if (assigned(s.order, w)) {
        this.relief.delete(s);
        for (const p of s.men) {
          p.goal = { x: p.goal.x, z: p.goal.z };
          if (this.state === 'deploy') p.lift = 0;
        }
        delete s.order.station;
        s.position = undefined;
      }
      s.queue = s.queue.filter((order) => !assigned(order, w));
    }
  }
  private makeRoom(sites: Footprint[], previous: Navigation) {
    const here = new Reservations(),
      there = new Reservations();
    const shift: Man[] = [],
      redirect: Man[] = [];
    const covered = (p: Point) =>
      sites.some(
        (site) =>
          touches(site, p, 0.85) &&
          (this.nav.solid(p) || (occupiedBy(site, p) && !isPosition(site.kind) && site.kind !== 'gate')),
      );
    // Reserve everyone else's place first. A single wall must not ripple
    // through an entire company, cancel their aim or consume their orders.
    for (const list of [this.men, this.allies])
      for (const p of list) {
        if (p.hp <= 0) continue;
        if (covered(p)) shift.push(p);
        else here.push(p);
        if (covered(p.goal)) redirect.push(p);
        else there.push(p.goal);
      }
    const displaced = new Set(shift);
    for (const p of shift) {
      const idle = dist2(p, p.goal) < 0.07 && !p.path.length;
      const clear = (q: Point) => !covered(q) && previous.clear(p, q);
      let q = this.nav.space(p, here, (a) => clear(a) && (!idle || there.free(a)));
      if (q === p) q = this.nav.space(p, here, clear);
      if (q === p) q = this.nav.space(p, here, (a) => !covered(a));
      p.x = q.x;
      p.z = q.z;
      here.push(p);
      p.lift = 0;
      p.pursuit = undefined;
      if (idle) {
        p.goal = { x: q.x, z: q.z };
        there.push(p.goal);
      }
    }
    for (const p of redirect) {
      if (displaced.has(p) && !covered(p.goal)) continue;
      const dest = this.nav.space(p.goal, there, (q) => !covered(q));
      p.goal = dest;
      there.push(dest);
    }
    // Allied files hold independent orders. When their destination moves,
    // use the same legal route test as the player's formations.
    for (const p of this.allies)
      if (p.hp > 0) {
        const route = this.nav.via(p, p.goal);
        if (!route) p.goal = { x: p.x, z: p.z };
        p.path = route ?? [];
      }
  }
  private updateWorks(sites?: Footprint[], passage = false) {
    const previous = this.nav;
    const works = this.c.works;
    for (const w of this.gates.keys()) if (w.life <= 0 || !works.includes(w)) this.gates.delete(w);
    for (const w of works)
      if (w.kind === 'gate' && w.life > 0 && !this.gates.has(w)) this.gates.set(w, { lift: 0, linger: 0 });
    this.cover = new Cover(this.map, works, this.gates, this.c.route ? this.surface : undefined, this.ruins, this.engineering.gate?.remaining ? this.engineering.gate : undefined);
    this.nav = new Navigation(works, this.map, this.ice?.holes, this.ruins, this.engineering.banks);
    if (passage) this.clearPassage();
    if (sites) this.makeRoom(sites, previous);
    for (const w of this.wings) w.reroute(this.nav, !!sites);
    for (const s of this.squads) {
      if (s.routing) this.fallBack(s);
      else this.regroup(s);
      squadStats(this.c, s, this.plan.weather, this.squads);
    }
  }
  equip(i: number, apply: () => boolean) {
    if (!this.canReinforce) return false;
    if (this.state === 'over' || !this.squads[i]) return false;
    const purse = this.c.stores;
    if (!apply()) return false;
    if (this.state === 'fight') this.spent += purse - this.c.stores;
    for (const s of this.squads) {
      const prior = s.cycle;
      squadStats(this.c, s, this.plan.weather, this.squads);
      for (const p of s.men) {
        p.recovery *= s.cycle / prior;
        if (p.reloadSpan) p.reloadSpan *= s.cycle / prior;
      }
    }
    return true;
  }
  staffOrder(ids: number[], job: StaffRole) {
    const targets: number[] = [];
    let serving = 0,
      held = 0,
      total = 0;
    if (Object.hasOwn(jobsAvailable, job))
      for (const i of new Set(ids)) {
        const s = this.squads[i],
          co = this.c.companies[i];
        if (!s || !co) continue;
        const cap = jobsAvailable[job].limit;
        total += cap;
        let count = 0,
          slots = 0,
          extra = 0;
        for (const m of this.c.roster)
          if (m.company === i && !m.fallen) {
            if (m.role === job) count++;
            if (m.aide) extra++;
            else slots++;
          }
        held += count;
        for (const p of s.men) if (p.hp > 0 && fieldRole(p) === job) serving++;
        if (job === 'bearer' && (s.fallenColours || s.men.some((p) => p.hp > 0 && fieldRole(p) === 'bearer')))
          continue;
        if (count >= cap || s.routing || !s.men.length) continue;
        if (battery(co.arm) ? extra >= 12 : slots >= capacity(co.arm, this.c)) continue;
        targets.push(i);
      }
    const cost = targets.length * (staffPrice[job] ?? 0);
    const reason =
      this.state === 'over' || this.c.status !== 'camp'
        ? 'Closed'
        : !this.canReinforce
          ? 'Cut off'
          : !targets.length
            ? held >= total
              ? held > serving
                ? 'In care'
                : 'Full'
              : 'No room'
            : targets.length > allowance(this.c)
              ? closing(this.c)
                ? 'Russia · Closed'
                : 'No draft'
              : targets.length > freePlaces(this.c)
                ? 'Build barracks'
                : cost > this.c.stores
                  ? 'Need ' + (cost - this.c.stores)
                  : '';
    return { targets, serving, held, total, cost, reason };
  }
  addStaff(ids: number[], job: StaffRole) {
    const q = this.staffOrder(ids, job);
    if (q.reason) return [];
    const names: Soldier[] = [];
    for (const i of q.targets)
      if (this.draft(i, 'reinforce', 0, job) >= 0) names.push(this.c.roster[this.c.roster.length - 1]);
    return names;
  }
  reinforcementOrder(ids: number[]) {
    let cost = 0,
      count = 0;
    const targets: number[] = [];
    for (const i of new Set(ids)) {
      const co = this.c.companies[i],
        s = this.squads[i];
      if (!co || !s || s.routing || (this.state !== 'deploy' && !this.onField(i))) continue;
      const n = Math.min(draftSize(co.arm, this.c), capacity(co.arm, this.c) - strength(this.c, i));
      if (n <= 0) continue;
      cost += n * priceEach(co.arm, this.c);
      count += n;
      targets.push(i);
    }
    const ready =
      count > 0 &&
      this.state !== 'over' &&
      this.c.status === 'camp' &&
      count <= freePlaces(this.c) &&
      cost <= this.c.stores &&
      this.canReinforce;
    return { targets, cost, count, ready };
  }
  reinforceGroup(ids: number[]) {
    const q = this.reinforcementOrder(ids);
    if (!q.ready) return 0;
    for (const i of q.targets) this.hire(i, 'reinforce');
    return q.count;
  }
  // Reserves have a roll but no field models. They can spend their own progression at camp.
  groupStrength(s: Squad) {
    return this.state === 'deploy' && !this.onField(s.id) ? available(this.c, s.id).length : s.men.length;
  }
  eligibleCompanies(scope: ReturnType<typeof corps>, key: string, ids?: number[]) {
    if (this.state === 'over') return [];
    return this.squads.filter((s) => {
      const co = this.c.companies[s.id];
      return (
        (!ids || ids.includes(s.id)) &&
        this.groupStrength(s) > 0 &&
        corps(co.arm) === scope &&
        canSpend(co, s.merit, key)
      );
    });
  }
  trainCorps(scope: ReturnType<typeof corps>, key: string, ids?: number[], bulk = false) {
    return this.eligibleCompanies(scope, key, ids)
      .filter((s) => this.trainCompany(s.id, key, bulk))
      .map((s) => s.id);
  }
  trainCompany(i: number, key: string, bulk = false) {
    const s = this.squads[i],
      co = this.c.companies[i];
    if (!s || this.state === 'over' || !spend(co, s.merit, key)) return false;
    // Each extra point still needs XP and prerequisites. Refresh the men once.
    if (bulk && !Object.hasOwn(heroics, key)) {
      for (let n = 1; n < 10; n++) if (!spend(co, s.merit, key)) break;
    }
    const prior = s.cycle;
    squadStats(this.c, s, this.plan.weather, this.squads);
    for (const p of s.men) {
      if (key === 'grit') improveHealth(co, p, s.merit);
      if (key === 'tempo') {
        p.recovery *= s.cycle / prior;
        if (p.reloadSpan) p.reloadSpan *= s.cycle / prior;
      }
    }
    return true;
  }
  toggleGate(w: Building) {
    const gate = this.gates.get(w);
    if (this.state !== 'fight' || !gate || w.life <= 0) return false;
    gate.held = !gate.held;
    if (!gate.held) gate.linger = 0;
    this.message(gate.held ? 'Hold the gate open' : 'Gate back on automatic');
    return true;
  }
  message(txt: string, save = false) {
    this.alert = txt;
    this.alertLife = 3.2;
    if (save && this.chronicle.length < 12) this.chronicle.push(txt);
  }
  private bringUpColumn() {
    const party = this.party,
      next = this.reinforcements[0];
    if (!party || !next) return;
    this.nextColumn = this.time + 36;
    const occupied = new Reservations();
    for (const p of [...this.men, ...this.allies]) if (p.hp > 0) occupied.push(p);
    for (const p of this.mobs) if (p.health > 0) occupied.push(p);
    const { rear, right } = arena(this.map);
    const arriving: string[] = [];
    while (this.reinforcements[0]?.wave === next.wave) {
      const { id } = this.reinforcements.shift()!;
      const co = this.c.companies[id];
      const index = arriving.length;
      const side = (index % 2 ? -1 : 1) * (next.wave % 2 ? -1 : 1);
      const x = side * Math.min(right - 16, 22 + Math.floor(index / 2) * 28);
      const entry = {
        x,
        z: rear - 8 - Math.floor(index / 8) * 11,
        angle: 0,
        files: battery(co.arm) ? 8 : mounted(co.arm) ? 10 : 20,
        spread: co.order.spread,
      };
      const s = setup(this.c, id, this.nav, occupied, false, entry);
      if (!s.men.length) continue;
      party.ids.push(id);
      party.rest.splice(party.rest.indexOf(id), 1);
      this.squads[id] = s;
      s.kit.serving = true;
      s.morale = clamp(s.morale + this.issue.morale, 0, 100);
      squadStats(this.c, s, this.plan.weather, this.squads);
      this.men.push(...s.men);
      // Keep the entry road clear without ordering fresh companies to
      // charge or teleporting them to their previous battle's position.
      const z = 8 + (Math.floor((next.wave - 2) / 2) % 3) * 13;
      this.move(id, { ...entry, x: x + (next.wave % 2 ? -12 : 12), z });
      this.effects.push({ kind: 'march', x, z: entry.z });
      arriving.push(ranks[id]);
    }
    if (arriving.length) this.message('Reinforcements · ' + arriving.join(', ') + ' on the rear road', true);
  }
  protected startWave() {
    this.wave++;
    if (this.c.route?.survival) {
      if (this.wave > 1) addAssault(this.plan);
      // A late army can still break fully equipped veterans. Keep numbers
      // bounded and increase pressure instead of filling the board forever.
      this.damage = levels[this.c.difficulty].damage * (1 + (this.wave - 1) * 0.5);
    }
    if (this.reinforcements[0]?.wave <= this.wave) this.bringUpColumn();
    this.counterDue = 0;
    this.countdown = 0;
    this.waveTime = 0;
    this.spawns.length = 0;
    this.spawnIndex = 0;
    return this.spawns;
  }
  private sectorTroops = 0;
  private sectorSerial = 0;
  private nextPush = 0;
  private push = 0;
  // Local reserves march independently of the army-wide waves. A captured
  // post disappears from this schedule even if its neighbours are still held.
  private sectorAttack() {
    const o = this.orders;
    if (!o?.sustained || !o.active || o.complete || o.failed || this.time < this.nextPush) return;
    const defence = o.script.engagement === 'holdout';
    const pulse = this.push++;
    const opening = pulse === 0;
    const phaseIndex = pulse % 5;
    this.nextPush = this.time + (defence ? [16, 11, 23, 19, 11][phaseIndex] : 24);
    const major = !!this.party?.extended;
    const scale = major ? Math.min(5, Math.max(2, this.party!.ready.length / 8)) : 1;
    const pressure = Math.round((defence ? [36, 68, 108, 24, 82][phaseIndex] : opening ? 36 : 28) * scale);
    const { front, right } = arena(this.map);
    const offset = defence ? [0, -22, 9, 28, -10][phaseIndex] : (pulse % 2 ? -14 : 14);
    const targets: Point[] = o.marks.filter(m => m.progress < 1);
    // The second line holds its own ground from deployment, before the
    // player reaches it. Never materialise a garrison on top of the advance.
    if (!defence && !o.index) targets.push(o.sites.upper);
    for (const post of targets) {
      if (o.actionPlan?.unguarded?.(post)) continue;
      if (this.mobs.length + this.pending + pressure > 7500) continue;
      const occupied = this.mobs.filter(m => {
        const t = m.troop;
        return t && t.unit.post && !t.unit.retreat && dist2(t.unit.post, post) < 1 && m.health > 0;
      }).length;
      const count = Math.min(pressure, (defence ? 180 : 68) * scale - occupied);
      if (count < 8) continue;
      const x = clamp(post.x + (!defence && opening ? 0 : offset), -right + 13, right - 13);
      const z = !defence && opening ? post.z : Math.max(front + 12, post.z - (defence ? 58 : 42));
      const groups = new Map<Detachment, number>();
      // Guards are already in place at first light. Relief columns follow
      // the actual road ends from then on, even if the post has been flanked.
      const wing = defence
        ? (Math.abs(offset) >= 20 ? Math.sign(offset) : 0)
        : Math.abs(post.x) > right * .12 ? Math.sign(post.x) : 0;
      const enter = opening ? undefined : approachRoad(this, defence ? { x, z } : post, wing);
      const group: Appearance[] = footColumn(this.map, this.wave, phase(this.c), this.currentFront, count)
        .map(a => {
          const t = a.troop;
          if (!groups.has(t.unit)) {
            groups.set(t.unit, groups.size);
            t.unit.number = 500 + ++this.sectorSerial;
            t.unit.post = post;
            t.unit.approach = x;
          }
          const row = t.row + groups.get(t.unit)! * 8;
          const start = enter?.(t.flank, row) ?? { x: x + t.flank, z: z - row * 1.26 };
          return { ...a, ...start, goal: post.x + t.flank, kind: 'lost' };
        });
      this.command?.army.muster(group);
      this.sectorTroops += group.length;
      for (const a of group) this.spawn(a);
    }
    if (defence && !opening)
      this.message((pressure > 80 ? 'Heavy assault' : pressure < 30 ? 'Skirmishers' : 'Fresh attack') +
        ' · ' + (offset < -12 ? 'Left flank' : offset > 12 ? 'Right flank' : 'Centre'));
  }
  protected sendWave() {
    const { rng, c } = this;
    this.startWave();
    if (this.orders?.ceremonial) {
      this.objective = 'closed';
      return;
    }
    if (this.orders?.march) {
      this.objective = 'open';
      this.orders.march.deploy();
      return;
    }
    if (this.plan.limitedReserves && this.wave > 1) {
      // Each counterattack spends its own fixed reserve, at most 60% of
      // the standing regiment on the approach and 85% at the crest.
      const i = this.wave - 1;
      const standing = this.squads.reduce((n, s) =>
        n + (s.routing ? 0 : s.men.reduce((k, p) => k + Number(p.hp > 0 && !p.fled), 0)), 0);
      const limit = Math.ceil(standing * (i === 1 ? 0.6 : 0.85));
      const size = this.waveSize;
      if (limit < size) {
        this.plan.waveCounts[i] = this.plan.regiments[i] = limit;
        this.plan.total -= size - limit;
        this.plan.flanks[i] = Math.floor(this.plan.flanks[i] * limit / size);
        this.plan.guns[i] = Math.floor(this.plan.guns[i] * limit / size);
      }
    }
    const front = this.currentFront;
    const day = phase(c);
    let regulars = Math.min(this.waveSize, this.plan.regiments[this.wave - 1] ?? 0);
    let n = this.waveSize - regulars;
    const perSide = this.plan.flanks[this.wave - 1] ?? 0;
    const extras = perSide * this.plan.wings.length;
    const body = this.wave === 1 ? this.plan.army : undefined;
    if (body?.living) regulars -= body.attackers;
    else if (body) n -= body.attackers;
    if (extras && (regulars >= extras || n >= extras)) {
      if (regulars >= extras) {
        regulars -= extras;
        for (const w of this.wings)
          if (!w.truce && w.id < this.plan.wings.length)
            for (const group of flankColumn(this.map, this.wave, day, w.id, this.plan.wings[w.id], perSide))
              this.spawns.push({ ...group, kind: 'lost' });
      } else {
        n -= extras;
        for (const w of this.wings) {
          if (w.truce || w.id >= this.plan.wings.length) continue;
          for (let i = 0; i < perSide; i++) {
            const x = this.plan.wings[w.id] + ((i % 18) - 8.5) * 1.16;
            const kind = i % 31 === 4 ? 'brute' : i % 6 === 2 ? 'runner' : 'lost';
            this.spawns.push({
              x,
              z: arena(this.map).front - 6 - 1.33 * Math.floor(i / 18),
              goal: x,
              kind,
              time: 0.15 + (i % 29) * 0.073,
            });
          }
        }
      }
    }
    const frontage = this.plan.frontage;
    const hollow = this.plan.hollow[this.wave - 1] ?? 0;
    if (hollow) {
      this.spawns.push(...hollowColumns(this.map, front, hollow, frontage));
      n -= hollow;
    }
    const guns = Math.min(regulars, this.plan.guns[this.wave - 1] ?? 0);
    if (regulars) {
      const posts = this.wave===1 ? this.orders?.actionPlan?.batteries : undefined;
      for (const group of gunSections(this.map, this.wave, guns, frontage,posts))
        this.spawns.push({ ...group, kind: 'lost' });
      for (const group of formColumns(
        this.map,
        this.wave,
        day,
        front,
        regulars - guns,
        frontage,
        !!this.rivalCamp,
        c.route?.survival ? invasion(this.wave).riders : undefined,
      ))
        this.spawns.push({ ...group, kind: group.troop.role === 'horse' ? 'runner' : 'lost' });
    }
    if (body && !body.living) {
      // Preserve a night attack's original composition and the vanguard's
      // scripted officers. The extra dead enter by file from the far edge.
      const frontZ = arena(this.map).front;
      const lanes = body.approaches;
      for (let i = 0; i < body.attackers; i++) {
        const file = Math.floor(i / lanes.length);
        const lane = i % lanes.length;
        const x = lanes[lane] + ((file % 18) - 8.5) * 1.18;
        this.spawns.push({
          x,
          z: frontZ - 6 - 1.33 * (Math.floor(file / 18) % 7),
          goal: x,
          kind: i % 31 === 4 ? 'brute' : i % 6 === 2 ? 'runner' : 'lost',
          time: 0.35 + lane * 0.21 + Math.floor(file / 126) * 5 + (file % 29) * 0.073,
        });
      }
    } else if (body)
      for (const group of mainBodyColumns(this.map, this.wave, day, body))
        this.spawns.push({ ...group, kind: group.troop.role === 'horse' ? 'runner' : 'lost' });
    if (c.route?.itinerary && this.orders?.number === 143) {
      for (const s of this.spawns)
        if (s.troop) {
          const u = s.troop.unit;
          u.rival = this.wave <= 2 || u.approach < 0 ? 'British' : 'Prussian';
        }
      if (this.wave === 3) this.message('Fresh Prussian columns are joining the battle', true);
    }
    this.mixedWave = day >= 4 && (regulars > 0 || this.mobs.some((m) => m.troop));
    const custom = scene(this.map)?.design;
    const marshalNight = custom
      ? custom.terror === 4 && n > 0 && !custom.waves.slice(this.wave).some((w) => w.dead > 0)
      : c.route
        ? day === 6 || day === 9 || day >= 12
        : day >= 7;
    this.message(
      'Wave ' +
        this.wave +
        (c.route?.survival ? ' · ' + invasion(this.wave).name : '') +
        '  ·  ' +
        fronts[front] +
        ' approach' +
        (guns ? '  ·  ' + guns + ' field guns' : '') +
        (hollow ? '  ·  ' + hollow + ' Hollow Guard' : ''),
    );
    if (this.wave === 1 && !this.c.route?.survival) this.objective = 'open';
    if (this.wave === 3 && this.objective === 'open' && this.sortie.timed) this.objective = 'closed';
    if ((custom || this.wave === this.plan.waveCounts.length) && marshalNight)
      this.message('The Marshal approaches', true);
    // A second pressure point, announced well before the main line is reached.
    const counter =
      !c.route &&
      n > 0 &&
      day >= 2 &&
      this.wave >= 2 &&
      (this.wave === this.plan.waveCounts.length || this.wave === 2 || day >= 6);
    this.breachSite = counter
      ? {
          x: crossings[this.map][front === 0 ? 2 : front === 2 ? 0 : this.wave % 2 ? 0 : 2],
          z: -34,
          time: 10,
          count: Math.min(42, Math.floor(n * (day < 4 ? 0.086 : 0.127))),
        }
      : undefined;
    for (let i = 0; i < n; i++) {
      const isFinal = this.wave === this.plan.waveCounts.length;
      const roll = rng();
      const marshal = marshalNight && (!!custom || isFinal) && i === 0;
      const kind: Strain = marshal
        ? 'marshal'
        : day === 1 && isFinal && i % 31 === 0
          ? 'brute'
          : day >= 5 && (i === 4 || (isFinal && i % 86 === 0))
            ? 'captain'
            : day >= 2 && roll < 0.02 + 0.006 * Math.min(day, 9)
              ? 'brute'
              : roll < (day === 1 ? (this.wave > 1 ? 0.18 : 0) : 0.17 + day * 0.009)
                ? 'runner'
                : 'lost';
      const scatter = rng() < (isFinal ? 0.46 : 0.32);
      const x = scatter ? (rng() - 0.5) * (26 + 2 * frontage) : (front - 1) * 27 + (rng() + rng() - 1) * 20;
      const goal = clamp(
        x * (c.route ? 0.93 : 0.72) + (rng() - 0.5) * 10,
        c.route ? -frontage : -26,
        c.route ? frontage : 26,
      );
      const flank = !marshal && (day > 1 || isFinal) && i % 7 === 0 && front !== 1;
      const site = this.breachSite;
      if (site && i >= n - site.count) {
        this.spawns.push({
          time: site.time + 2.8 * rng(),
          kind: roll < 0.19 ? 'runner' : 'lost',
          x: site.x + (rng() - 0.5) * 4.6,
          z: site.z + (rng() - 0.5) * 3,
          goal: site.x * 0.84,
          emerge: true,
        });
        continue;
      }
      this.spawns.push({
        time: marshal ? 1 : rng() * (3 + Math.min(n, 345) * 0.031),
        kind,
        x: marshal ? 0 : flank ? (front - 1) * (54 + rng() * 6) : x,
        z: c.route
          ? arena(this.map).front - 5 - rng() * 19
          : flank
            ? -46 - rng() * 10
            : -(this.wave === 1 && i % 3 === 1 ? 33 : this.wave === 1 ? 41 : 53) - rng() * 11,
        goal: marshal ? 0 : goal,
      });
    }
    if (this.waveSize) {
      if (c.route?.survival) marchOnPlain(this.spawns, this.wave, front);
      this.command?.muster(this.spawns);
      this.blight?.muster(this.spawns);
      if (this.orders) stageWave(this.orders, this.spawns);
      const held = this.command?.heldBack;
      if (!c.route?.survival) drawUp(this, this.spawns, held);
      this.orders?.movements?.deploy(this.spawns,held);
      const action = this.orders?.actionPlan;
      if (action && this.wave === 1) action.deploy(new ForwardLines(this, this.spawns, held));
      else if (action?.reinforce) action.reinforce(new ForwardLines(this, this.spawns, held));
    }
    this.spawns.sort((a, b) => a.time - b.time);
    if (!this.orders?.movements?.sleeping) this.effects.push({ kind: 'rush', x: (front - 1) * 23, z: -41 });
  }
  protected spawn(a: Appearance) {
    const { rng, c } = this;
    // Keep the debris, without stacking the collapse cue for every rising body.
    if (a.emerge) this.effects.push({ kind: 'break', x: a.x, z: a.z, silent: true });
    const st = strains[a.kind];
    const day = phase(c);
    let hp = a.troop
      ? a.troop.unit.cavalry
        ? 3.85
        : a.troop.unit.guard
          ? 2.89
          : 2.12
      : st.hp * (0.93 + rng() * 0.21) * (1.03 + Math.min(day - 1, 14) * (c.route ? 0.159 : 0.112));
    if (a.guard && a.kind === 'captain') hp *= 1.4;
    if (a.troop?.role === 'crew') hp = 6.75;
    if (a.troop) {
      const unit = a.troop.unit;
      if (c.route && !c.route.custom) unit.level ??= this.enemyLevel;
      hp *= 1 + this.enemyDrill * 0.6 + enemySkill(unit.level) * 19 * 0.015;
    }
    if (c.route?.survival) hp *= 1 + Math.min(2.5, (this.wave - 1) * 0.14);
    const speed = a.troop
      ? (a.troop.unit.cavalry ? enemyHorsePace : 2.92) * (c.blessing ? 0.86 : 1)
      : (a.guard ? strains.hollow.speed : st.speed) *
        (1.01 + rng() * 0.22) *
        (c.blessing ? 0.86 : 1) *
        (1 + Math.min(day - 1, 12) * 0.04);
    const start = this.nav.space(a);
    const enemy: Mob = {
      lift: 0,
      footing: 0,
      gradient: 0,
      slow: 0,
      climbing: undefined,
      passage: undefined,
      id: this.serial++,
      x: start.x,
      z: start.z,
      troop: a.troop,
      bridge: river(this.map) ? (a.troop?.unit.center ?? crossing(start.x, this.map)) : undefined,
      kind: a.kind,
      max: hp,
      health: hp,
      speed,
      face: Math.PI,
      step: rng() * 8,
      goalX: a.goal,
      attack: rng() * 0.6,
      hit: 0,
      stun: 0,
      contact: false,
      drift: rng() * 6.28,
      frenzy: false,
      vx: 0,
      vz: 0,
      claims: 0,
    };
    if (enemy.bridge !== undefined && !this.engineering.open(enemy.bridge)) {
      enemy.bridge = this.engineering.crossing(start.x);
      if (a.troop) a.troop.unit.center = enemy.bridge;
    }
    if (a.troop && this.orders?.pact) a.troop.unit.retreat = true;
    if (a.echo && this.blight) {
      enemy.echo = a.echo;
      this.blight.raise(enemy);
    }
    this.mobs.push(enemy);
    if (enemy.troop?.unit.drill) this.command?.army.arrive(enemy);
  }
  returnTrooper(m: Mob, gate: Point) {
    const t = m.troop;
    if (
      !this.rivalCamp ||
      this.rivalCamp.overrun ||
      this.fieldSecured ||
      this.state !== 'fight' ||
      !t ||
      m.treated ||
      !t.unit.lost ||
      m.health > 0 ||
      this.orders?.pact
    )
      return false;
    // A round trip can outlast an entire wave. Return to the same file
    // first, otherwise fall in behind an intact company of the same army.
    // Never re-form a broken regiment or create a wave for patients alone.
    let partner: Mob | undefined,
      best = Infinity;
    for (const other of this.mobs) {
      const u = other.troop;
      if (other.health <= 0 || !u || u.unit.retreat || u.unit.rival !== t.unit.rival) continue;
      if (u.unit === t.unit) {
        partner = other;
        break;
      }
      if (u.role !== 'line' && u.role !== 'guard') continue;
      const score = dist2(other, gate);
      if (score < best) {
        partner = other;
        best = score;
      }
    }
    if (!partner) return false;
    m.treated = true;
    const troop = { ...t, station: undefined, target: undefined, aim: 0, stood: 0, shot: 0, delay: 1 };
    const file = partner.troop!;
    if (file.unit === t.unit) t.unit.lost--;
    else {
      troop.unit = file.unit;
      troop.unit.size++;
      troop.file = file.file;
      troop.flank = file.flank;
      troop.row = file.row + 1;
      for (const other of this.mobs)
        if (other.troop?.unit === troop.unit && other.troop.file === troop.file)
          troop.row = Math.max(troop.row, other.troop.row + 1);
    }
    this.spawn({
      x: gate.x + ((m.id % 5) - 2) * 0.65,
      z: gate.z,
      goal: troop.unit === t.unit ? m.goalX : partner.goalX,
      kind: m.kind,
      time: 0,
      troop,
    });
    const soldier = this.mobs.at(-1)!;
    soldier.treated = true;
    soldier.health = 0.8 * soldier.max;
    this.effects.push({ kind: 'march', x: soldier.x, z: soldier.z });
    return true;
  }
  // Use the same company and rank order as setup so overlapping deployment
  // orders resolve to exactly the same positions after a save and reload.
  private deploy() {
    const reserved = new Reservations();
    for (const squad of this.squads) {
      const gallery = places(
        postAt(this.c, squad.order),
        this.c.companies[squad.id].arm,
        squad.men.map((p) => p.man),
      );
      squad.at = { ...squad.order };
      for (const [i, p] of squad.men.entries()) {
        const pt = this.nav.space(gallery?.[i] ?? slot(squad.order, i, squad.men.length), reserved);
        reserved.push(pt);
        p.goal = pt;
        p.x = pt.x;
        p.z = pt.z;
        p.face = p.goal.look ?? squad.order.angle;
        p.lift = p.goal.deck ?? 0;
      }
    }
  }
  private leaveHouse(s:Squad) {
    if(!s.house)return;
    s.house=undefined;
    for(const p of s.men)if(p.goal.deck || p.goal.look!==undefined)p.goal={x:p.goal.x,z:p.goal.z};
    this.engineering.version++;
  }
  tenant(w: Post) {
    return this.squads.find(
      (s) => s.men.length && (assigned(s.order, w) || s.queue.some((f) => assigned(f, w))),
    );
  }
  occupy(i: number, w: Post, queue = false) {
    const s = this.squads[i];
    if (!s?.men.length || s.routing || !w || w.life <= 0 || !this.c.works.includes(w))
      return 'Position unavailable';
    const holder = this.tenant(w);
    if (holder && holder !== s) return ranks[holder.id] + ' Company already holds this position';
    const arm = this.c.companies[i].arm;
    if (!admits(w.kind, arm)) return 'Choose a compatible company';
    if (assigned(s.order, w) && !queue) {
      s.queue.length = 0;
      return '';
    }
    return this.move(i, postOrder(w, arm), queue) ? '' : 'No path to this post';
  }
  improvePost(w: Post, choice?: Improvement) {
    if (this.state === 'over' || (inTrial(this.c, 'isolated') && this.state === 'fight') || !isPost(w))
      return false;
    const funds = this.c.stores;
    if (!raisePosition(this.c, w, choice)) return false;
    if (this.state === 'deploy') this.deploy();
    else {
      const s = this.tenant(w);
      if (s && assigned(s.order, w)) this.fillPosts(s);
    }
    this.cover = new Cover(this.map, this.c.works, this.gates, this.c.route ? this.surface : undefined, this.ruins, this.engineering.gate?.remaining ? this.engineering.gate : undefined);
    if (this.state === 'fight') this.spent += funds - this.c.stores;
    for (const s of this.squads) squadStats(this.c, s, this.plan.weather, this.squads);
    return true;
  }
  canSetPace(id: number) {
    const s = this.squads[id];
    return this.state === 'fight' && !!s?.men.length && !s.routing && !battery(this.c.companies[id].arm);
  }
  togglePace(ids: readonly number[]) {
    const selected = ids.filter((id) => this.canSetPace(id)).map((id) => this.squads[id]);
    if (!selected.length) return;
    const run = selected.some((s) => !s.order.run);
    for (const s of selected) {
      s.quickMarch = run;
      s.order = { ...s.order, run };
    }
    return run;
  }
  move(id: number, to: Formation, queue = false, resume = false) {
    return this.moveGroup([{ id, to }], queue, resume) === 1;
  }
  moveGroup(moves: readonly Move[], queue = false, resume = false, swap = false) {
    if (!moves.length || this.state === 'over') return 0;
    const accepted = new Set<number>();
    const pending = new Map<Squad, Formation>();
    const live = this.state === 'fight';
    for (const { id, to } of moves) {
      const s = this.squads[id];
      if (!s?.men.length || s.routing > 0 || accepted.has(id)) continue;
      const spread = this.c.companies[id].order.spread;
      const target = spread ? { ...to, spread } : to;
      const dest = limitOrder(this.map, live, target, s.men.length);
      if (target.station && dest !== target) continue;
      if (live && queue && !resume && (s.refit || s.men.some((p) => dist2(p, p.goal) > 0.1))) {
        if (s.queue.length >= 12) continue;
        s.queue.push({ ...dest });
        if (s.charge) {
          s.charge = undefined;
          s.marked = undefined;
        }
        for (const p of s.men) p.pursuit = undefined;
      } else pending.set(s, dest);
      accepted.add(id);
    }
    // A queued order leaves the current destination occupied. Plan swaps
    // together and commit only once every route is known. If a gate is
    // blocked, keep those men in place and replan around their old slots.
    const paths = new Map<Squad, { goals: Point[]; routes: Point[][]; wheel?: Wheel }>();
    while (live && paths.size < pending.size) {
      paths.clear();
      const reserved = new Reservations();
      for (const s of this.squads) if (!pending.has(s)) for (const p of s.men) reserved.push(p.goal);
      for (const [s, to] of pending) {
        const arm = this.c.companies[s.id].arm;
        const wheel = !mounted(arm) && !battery(arm) ? wheelPlan(s, to, this.nav, reserved) : undefined;
        const way = wheel ?? this.marchPaths(s, to, reserved);
        if (!way) {
          pending.delete(s);
          accepted.delete(s.id);
          paths.clear();
          this.message('No path through the works');
          break;
        }
        paths.set(s, way);
      }
    }
    if (swap && pending.size !== moves.length) return 0;
    for (const id of accepted)
      if (!resume && !swap) {
        this.squads[id].kit.reserve = false;
        if (!live) delete this.c.companies[id].reserve;
      }
    for (const [s, to] of pending) {
      this.leaveHouse(s);
      s.escalade?.release(false);
      if (!live) this.c.companies[s.id].order = { ...to };
      const way = paths.get(s);
      this.standDown(s);
      this.pyres.cancel(s.id, false);
      delete s.parties;
      s.wheel = way?.wheel;
      s.men.forEach((p, k) => {
        p.pursuit = undefined;
        p.runout = undefined;
        if (way) {
          if (way.wheel) p.walk = (s.id % 4) * 0.51 + (p.man.id % 5) * 0.034;
          p.goal = way.goals[k];
          p.path = way.routes[k];
        }
      });
      delete s.rallyHome;
      s.order = { ...to };
      this.relief.delete(s);
      this.guns.cancel(s);
      this.cancelGroundTarget(s);
      if (!queue) {
        this.wardQueue.delete(s.id);
        delete s.refit;
        s.queue.length = 0;
        s.marked = undefined;
        s.charge = undefined;
      }
      s.formation = formationShape(to, s.men.length);
      this.effects.push({ kind: 'march', ...to, ci: s.id });
    }
    // Place the whole army once in stable roster order, as on a reload.
    if (pending.size) {
      if (!live) this.deploy();
      for (const s of this.squads) squadStats(this.c, s, this.plan.weather, this.squads);
    }
    return accepted.size;
  }
  private marchPaths(s: Squad, to: Formation, reserved: Reservations) {
    const destination = postAt(this.c, to);
    const files = this.nav.marchFiles(this.map, s.men, s.at, to, mounted(this.c.companies[s.id].arm));
    const assigned =
      places(
        destination,
        this.c.companies[s.id].arm,
        s.men.map((p) => p.man),
      ) ?? assign(s.men, to);
    const goals: Point[] = [],
      routes: Point[][] = [];
    let stranded = 0;
    for (let k = 0; k < s.men.length; k++) {
      const goal = this.nav.space(assigned[k], reserved);
      let via: Point[] | undefined;
      // Use the entire rear opening. A path shared all the way to one
      // point on the threshold needlessly funnels 144 men into single file.
      if (
        destination &&
        !destination.compact &&
        !touches(destination, s.men[k], -0.5) &&
        !this.nav.clear(s.men[k], goal)
      ) {
        const lane = ((k % 9) - 4) * 0.84;
        const outside = pointAt(destination, lane, 8.42),
          inside = pointAt(destination, lane, 4.55);
        if (this.nav.clear(outside, inside) && this.nav.clear(inside, goal)) {
          const path = files(s.men[k], outside);
          if (path) {
            via = [...path, outside, inside];
          }
        }
      }
      via ??= files(s.men[k], goal);
      if (!via) {
        // A detached floe may genuinely have no exit. Do not let its
        // occupants veto the order for everyone on the connected sheet.
        const p = s.men[k];
        if (destination || !this.ice?.open(p.x, p.z, 2)) return;
        const hold = { x: p.x, z: p.z };
        goals.push(hold);
        reserved.push(hold);
        routes.push([]);
        stranded++;
        continue;
      }
      goals.push(goal);
      reserved.push(goal);
      routes.push(via);
    }
    if (stranded === s.men.length) return;
    return { goals, routes };
  }
  private fallBack(s: Squad) {
    this.guns.cancel(s);
    delete s.parties;
    this.pyres.cancel(s.id, false);
    s.melee = false;
    this.standDown(s);
    if (s.fallenColours) abandonRun(s.fallenColours);
    this.wardQueue.delete(s.id);
    this.cancelGroundTarget(s);
    s.marked = undefined;
    s.charge = undefined;
    s.volley = 0;
    s.surge = 0;
    // Keep the old goals during flight. Choose a fresh line only on recovery.
    s.fleeing = !!s.fleeing || this.campLost;
    s.fightingMarch = false;
    s.marchUntil = 0;
    const spaces = new Reservations();
    for (const other of this.squads)
      if (other !== s && other.routing) for (const q of other.men) spaces.push(q.path.at(-1) ?? q);
    for (const p of s.men) {
      this.release(p);
      p.pursuit = undefined;
      p.path = escapeRoute(this.nav, p, false, p.man.id, p.x - s.at.x, spaces) ?? [];
      if (!p.path.length) p.face = Math.PI;
    }
  }
  private withdrawing = new WeakMap<Mob, { nav: Navigation; revision: number; path: Point[] }>();
  private localMobs(z: Point) {
    return this.crowd.near(z, this.mobs);
  }
  private escape(z: Mob, dt: number) {
    const bounds = arena(this.map);
    const troop = z.troop!;
    if (!troop.retreating) {
      this.duty?.scatter(z);
      // An intact team can limber up. A crew being overrun runs on foot.
      if ((z.gun || troop.role==='crew') && !this.orders?.pact &&
          (this.friends.near(z,14).some(p=>p.hp>0 && !p.fled && dist2(p,z)<14**2 && this.cover.clear(z,p))
            || this.rescueRoutes.swarmed(z)))
        this.command?.leaveGun(z);
    }
    troop.retreating += dt;
    troop.target = undefined;
    troop.aim = troop.shot = troop.stood = 0;
    const cached = this.withdrawing.get(z);
    const path =
      cached?.nav === this.nav && cached.revision === this.nav.revision
        ? cached.path
        : escapeRoute(this.nav, z, true, z.id, troop.flank);
    if (z.z <= bounds.front || !path) {
      // A sealed pocket has no legal path to the edge. Surrender in place.
      if (!path && z.z > bounds.front && troop.retreating < 2) return;
      if(this.command && z.z>bounds.front && !this.orders?.pact){
        this.command.leaveGun(z);
        this.command.report.prisoners=(this.command.report.prisoners??0)+1;
      } else if(this.command && (z.gun||troop.role==='crew')){
        this.command.report.gunsSaved=(this.command.report.gunsSaved??0)+1;
      }
      this.routed++;
      z.health = 0;
      return;
    }
    if (path !== cached?.path) this.withdrawing.set(z, { nav: this.nav, revision: this.nav.revision, path });
    const rate =
      (troop.role === 'horse' ? 10.2 : 6.1) * (this.c.route && z.z < lineLimit(this.map, true) ? 1.62 : 1);
    let step = dt * rate;
    const x = z.x,
      oldZ = z.z;
    while (path.length && step > 0) {
      const to = path[0],
        length = Math.sqrt(dist2(z, to));
      const drift =
        length > step
          ? spreadStep(
              this.nav,
              z,
              to,
              this.localMobs(z),
              z.id,
              troop.role === 'horse' ? 1.47 : 1.04,
              step,
              aliveMob,
            )
          : undefined;
      if (drift) {
        z.x = drift.x;
        z.z = drift.z;
        break;
      }
      const fraction = length > 0 ? Math.min(step / length, 1) : 1;
      z.x += (to.x - z.x) * fraction;
      z.z += (to.z - z.z) * fraction;
      step -= length;
      if (fraction === 1) path.shift();
    }
    z.vx = (z.x - x) / dt;
    z.vz = (z.z - oldZ) / dt;
    z.face = Math.atan2(z.vx, -z.vz);
    const travel = Math.hypot(z.x - x, z.z - oldZ);
    z.step += travel * (troop.role === 'horse' ? horseCadence(travel > gallopSpeed * dt) : 3.72);
    if (this.surface.peak) z.lift = this.surface.pile(z.x, z.z);
  }
  private regroup(s: Squad) {
    for (const p of s.men) {
      const route = this.nav.via(p, p.goal);
      if (route) p.path = route;
      else {
        p.goal = { x: p.x, z: p.z };
        p.path = [];
        this.message(ranks[s.id] + ' • Route blocked');
      }
    }
  }
  // Only formed files can use the reload bonus. A movement order can
  // already have a route before the next tick updates the walking pose.
  private quickReload(s: Squad, delay: number) {
    let cool = 0,
      files = 0;
    for (const p of s.men) {
      if (!p.ranged) continue;
      if (!p.moving && !p.settle && !p.path.length && dist2(p, p.goal) <= 0.006)
        p.recovery = Math.min(p.recovery, delay);
      cool += Math.max(p.recovery, p.settle);
      files++;
    }
    s.cool = cool / Math.max(1, files);
  }
  // A change to field works also rebuilds paths. Only an actual rally
  // restores enough morale for the march back to the line. Giving the
  // recovery on breaking lets the tail of that same volley erase it.
  private rejoinLine(s: Squad) {
    const horse = mounted(this.c.companies[s.id].arm);
    const engaged = (q: Squad) =>
      (q.engagedUntil ?? 0) > this.time ||
      q.firing > 0 ||
      q.men.some((p) => p.hp > 0 && (p.hit > 0 || p.shot > 0 || !!p.target));
    const lines = this.squads
      .filter(
        (q) =>
          q !== s &&
          !q.routing &&
          !q.fleeing &&
          !q.refit &&
          !q.kit.reserve &&
          !mounted(this.c.companies[q.id].arm) &&
          !battery(this.c.companies[q.id].arm) &&
          q.men.some((p) => p.hp > 0),
      )
      .map((q) => ({ q, busy: engaged(q), distance: dist2(q.at, s.at) }))
      .sort((a, b) => Number(b.busy) - Number(a.busy) || a.distance - b.distance);
    const occupied = new Reservations();
    for (const other of this.squads)
      if (other !== s && !other.routing) for (const p of other.men) occupied.push(p.goal);
    for (const { q } of lines) {
      for (const to of rallyPlaces(s, q, horse)) {
        const legal = formationAt(to, to, undefined, s.men.length, this.map);
        if (
          dist2(legal, to) > 0.01 ||
          this.nav.solid(to) ||
          dist2(limitOrder(this.map, true, to, s.men.length), to) > 0.01
        )
          continue;
        // Leave the other flank available when an adjacent company already occupies this one.
        if (s.men.some((_, i) => !occupied.free(slot(to, i, s.men.length)))) continue;
        if (this.move(s.id, to)) return horse ? 'Behind ' + ranks[q.id] : 'Alongside ' + ranks[q.id];
      }
    }
    this.halt(s.id);
    return 'Holding here';
  }
  private rallyCompany(s: Squad) {
    if (s.fleeing || this.campLost || !s.men.length) return;
    this.duty?.stories.rally(s);
    this.rallies++;
    s.attempts = 0;
    s.routing = 0;
    s.ralliedUntil = this.time + 30;
    s.morale = Math.max(37 + 6 * (this.c.tech.honour ?? 0), s.morale);
    if (!battery(this.c.companies[s.id].arm)) {
      // A rally is temporary. Preserve the player's deployment for dawn
      // until they give another formation order.
      const home = s.rallyHome ?? s.refit?.home ?? s.order;
      const result = this.rejoinLine(s);
      s.rallyHome = home;
      return result;
    }
    this.regroup(s);
    return 'Returning to post';
  }
  rallySector(at: Point, radius: number) {
    let total = 0;
    for (const s of this.squads) {
      if (!s.men.length || (s.routing && (s.fleeing || this.campLost)) || dist2(s.at, at) > radius * radius)
        continue;
      total++;
      if (s.routing > 0) this.rallyCompany(s);
      s.morale = Math.min(100, Math.max(0, s.morale) + 50);
      s.kit.fatigue = Math.max(0, s.kit.fatigue - 40);
      s.kit.cohesion = Math.min(100, s.kit.cohesion + 45);
      s.surge = Math.max(s.surge, 10);
      this.effects.push({ kind: 'rally', ...s.at, ci: s.id });
    }
    for (const w of this.wings)
      if (w.men.length && dist2(w.at, at) <= radius * radius) {
        total++;
        w.relieve();
      }
    return total;
  }
  soundRally() {
    if (inTrial(this.c, 'blackout')) return false;
    if (this.state !== 'fight' || this.rally > 0) return false;
    if (!this.squads.some((s) => s.men.length && (!s.routing || (!s.fleeing && !this.campLost))))
      return false;
    this.rally = 32 - 2 * activeRank(this.c, 'bell') - 3 * (this.c.tech.heralds ?? 0);
    for (const s of this.squads) {
      if (!s.men.length || (s.routing && (s.fleeing || this.campLost))) continue;
      if (s.routing > 0) this.rallyCompany(s);
      s.morale = Math.min(100, Math.max(0, s.morale) + 38 + 8 * this.c.tech.fellowship);
      s.surge = Math.max(s.surge, 3.5 + this.c.tech.fellowship + (this.c.tech.honour ?? 0));
      this.quickReload(s, 0.35);
      this.effects.push({ kind: 'rally', ...s.at, ci: s.id });
    }
    this.message(
      this.campLost ? 'To the colours!   •   Steady the line' : 'To the colours!   •   All companies rally',
    );
    return true;
  }
  focus(i: number) {
    if (inTrial(this.c, 'blackout')) return false;
    const s = this.squads[i];
    if (this.state !== 'fight' || !s?.men.length || s.routing > 0 || s.focus > 0) return false;
    const co = this.c.companies[i];
    if (mounted(co.arm) && s.fireMode === 'hold') this.setFire(i, 'free');
    s.focus = hasPerk(co, 'signal') ? 23 - benefit.signal * intensity(co, 'signal') : 23;
    if (co.training?.hero === 'renewal') {
      s.morale = Math.min(100, s.morale + benefit.resolve);
      for (const p of s.men) if (p.hp > 0) p.hp = Math.min(p.max, p.hp + (benefit.renewal / 100) * p.max);
    }
    if (hasPerk(co, 'colours')) {
      s.morale = Math.min(100, s.morale + benefit.morale * intensity(co, 'colours'));
      for (const p of s.men)
        if (p.hp > 0)
          p.hp = Math.min(p.max, p.hp + ((benefit.colours * intensity(co, 'colours')) / 100) * p.max);
    }
    s.surge =
      6 +
      (this.c.tech.charge ?? 0) +
      (hasPerk(co, 'comrades') ? benefit.comrades * intensity(co, 'comrades') : 0);
    this.quickReload(s, 0);
    this.effects.push({ kind: 'rally', ...s.at, ci: i });
    return true;
  }
  // Rot uses the normal loss path for standing troops (including command,
  // morale and colours), but must bypass rescue and scripted second rises.
  turnFromRot(p: Victim) {
    if (this.fieldSecured || this.ice?.open(p.x, p.z, 0.68)) return;
    if ('hp' in p) {
      if (p.hp > 0 && !p.fled) this.hurtMan(p, 1e6, undefined, false, true);
      return;
    }
    if ('health' in p) {
      if (p.troop && p.health > 0) this.damageMob(p, 1e6, undefined, true, undefined, undefined, true);
      return;
    }
    if (!p.patient || p.stirring || (!this.corpses.includes(p) && !this.surface.pending.has(p))) return;
    this.killPatient(p, false);
  }
  private killPatient(p: Corpse, fire: boolean) {
    if (p.patient === 'revival') {
      if (!fire) return;
      this.hospital?.withdraw(p);
    } else if (p.patient === 'friendly') {
      const index = this.hurt.indexOf(p.id);
      const soldier = this.men.find((m) => m.man.id === p.id);
      if (index < 0 || !soldier || soldier.hp > 0) return;
      this.hospital?.withdraw(p);
      this.hurt.splice(index, 1);
      this.lost.push(p.id);
      soldier.man.fallen = this.c.night;
      p.former = soldier.man;
      this.blight?.forget(soldier);
      if (this.blight) p.echo = identity(this.c, soldier.man);
      this.message(soldier.man.name + (fire ? ' died in the fire' : ' succumbed to the rot'), true);
    } else this.rivalCamp?.withdraw(p);
    delete p.patient;
    if (fire) {
      p.destroyed = true;
      this.surface.pending.delete(p);
      const index = this.corpses.indexOf(p);
      if (index >= 0) this.corpses.splice(index, 1);
    } else this.stirFromPile(p);
  }
  blueFire(at: Point, radius: number, owner?: Man, power = 1, wet = 1) {
    for (const m of this.mobs)
      if (!m.troop && m.health > 0 && dist2(at, m) <= radius ** 2 && this.nav.clear(at, m))
        this.igniteZombie(m, owner, true, power, wet);
  }
  private igniteZombie(m: Mob, owner?: Man, blue = false, power = 1, wet = 1) {
    if (m.troop || m.health <= 0 || water(m.x, m.z, this.map) || this.ice?.open(m.x, m.z)) return;
    if (blue && m.burning && !m.burning.blue && m.burning.until > this.time) return;
    m.burning ??= { until: 0, next: this.time };
    m.burning.blue = blue;
    m.burning.power = power;
    m.burning.until = this.time + 4 - 2.75 * this.weather.rain * wet;
    if (owner) m.burning.owner = owner;
  }
  // Resolve each exposure once per pulse, even where multiple fires overlap.
  scorch(hot: (p: Point) => boolean | Man | { owner: Man; power: number; wet: number }) {
    const burn = (p: Man) => {
      if (p.hp > 0 && !p.fled && hot(p) === true) this.hurtMan(p, p.max / 12, undefined, false, false, true);
    };
    this.men.forEach(burn);
    this.allies.forEach(burn);
    this.bearers.scorch(hot);
    if(this.duty)for(const cart of this.duty.carts)
      if(hot(cart.ride)===true)this.duty.ignite(cart);
    for (const m of this.mobs) {
      if (m.health <= 0) continue;
      const heat = hot(m);
      if (!heat) continue;
      const torch = heat !== true && 'owner' in heat ? heat : undefined;
      const owner = heat === true ? undefined : 'owner' in heat ? heat.owner : heat;
      if (!m.troop) {
        this.igniteZombie(m, owner, false, torch?.power, torch?.wet);
        continue;
      }
      const stun = m.stun;
      this.damageMob(m, (m.max / 12) * (torch?.power ?? 1), owner);
      m.stun = stun;
    }
    const exposed = (body: Corpse) => {
      if (!body.patient) return;
      const heat = hot(body);
      if (heat === true || (heat && body.patient === 'rival')) this.killPatient(body, true);
    };
    for (let i = this.corpses.length - 1; i >= 0; i--) exposed(this.corpses[i]);
    for (const body of this.surface.pending) exposed(body);
    this.duty?.settle();
    for (const s of [...this.squads, ...this.wings]) {
      if (!s.fallenColours || hot(s.fallenColours) !== true) continue;
      s.fallenColours = undefined;
      this.message('Fallen colours destroyed by fire', true);
    }
    const drops = this.duty?.drops;
    if (drops) for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      if (!hot(drop)) continue;
      for (const s of this.squads) if (s.parties) s.parties = s.parties.filter(p => p.drop !== drop);
      drops.splice(i, 1);
      this.message(drop.name + ' destroyed by fire');
    }
  }
  private hurtMan(p: Man, amount: number, angle = p.face + Math.PI, cursed = false, turning = false, fire = false) {
    if (p.hp <= 0) return;
    if (p.wing) {
      p.hp -= fire ? amount : amount * this.damage;
      p.hit = 0.32;
      this.effects.push({ kind: p.hp > 0 ? 'hit' : 'fall', x: p.x, z: p.z, angle, lift: p.lift });
      if (p.hp <= 0) {
        this.guns.drop(p);
        p.wing.casualty(p);
        if (fieldRole(p) === 'bearer') lowerColours(this, p.wing, p);
        if (p.wing.fallenColours?.runner === p) abandonRun(p.wing.fallenColours);
        const body: Corpse = {
          x: p.x,
          z: p.z,
          kind: 'man',
          ci: -1,
          job: fieldRole(p),
          coat: p.wing.truce ? uniforms.Russian.coat : wingBlue,
          lift: p.lift,
          angle: p.face,
          id: p.man.id,
          time: this.time,
        };
        this.corpses.push(body);
        if (turning) this.stirFromPile(body);
        else this.bury(body);
      }
      return;
    }
    const { c } = this;
    const s = this.squads[p.man.company];
    const man = p.man;
    p.hit = 0.32;
    p.safeFor = 0;
    s.engagedUntil = Math.max(s.engagedUntil ?? 0, this.time + 4);
    const co = c.companies[s.id];
    const directDamage = amount;
    const shelter = hasPerk(co, 'shelter') ? 1 - (benefit.shelter * intensity(co, 'shelter')) / 100 : 1;
    if (c.works.some((w) => w.life > 0 && w.kind === 'redoubt' && touches(w, p, -0.7)))
      amount *= 0.72 * shelter;
    else if (c.works.some((w) => w.life > 0 && w.kind === 'rampart' && touches(w, p, 4)))
      amount *= 0.75 * shelter;
    else if (s.position && touches(s.position, p)) amount *= shelter;
    else if (s.house && p.goal.deck && dist2(p,p.goal)<.52 && !this.pyres.buildings.burning.has(s.house))
      amount *= .6 * shelter;
    if (!p.moving && hasPerk(co, 'bastion')) amount *= 1 - (benefit.bastion * intensity(co, 'bastion')) / 100;
    p.hp -= fire ? directDamage :
      amount *
      this.damage *
      protection(c, s) *
      (p.prize ? carrier.protection : 1) *
      (p.man.trait === 'resolute' ? 0.85 : 1) *
      (scar(man, 'cheek') ? 0.95 : 1);
    const support = p.moving || p.settle > 0 ? 0 : lineSupport(s);
    const stress =
      fightingStress(co) *
      shock(p) *
      (1 - support) *
      (s.kit.command === 'stubborn' ? 0.92 : 1) *
      (this.duty ? s.kit.hit(s, angle, p.hp <= 0) : 1);
    // Several living men can take a glancing hit in the same volley.
    // Reserve the larger shock for a casualty.
    s.morale -= (p.hp > 0 ? 0.28 : 1.2) * stress;
    if (p.hp > 0) {
      this.effects.push({ kind: 'hit', x: p.x, z: p.z, lift: p.lift, angle, ci: s.id });
      return;
    }
    this.guns.drop(p);
    // Sample the casualty, not the company centre. A runner can still be
    // crossing the field after his neighbours have settled.
    const phase = s.routing > 0 ? 'routed' : p.moving ? 'marching' : p.settle > 0 ? 'forming' : 'holding';
    s.discipline[phase]++;
    this.release(p);
    const role = fieldRole(p);
    if (role !== 'private') this.commandChanged = true;
    if (s.fallenColours?.runner === p) {
      s.fallenColours.held = 0;
      if (!relieveRunner(this, s.fallenColours, s.fallenColours)) abandonRun(s.fallenColours);
    }
    const party = assignment(s, p);
    if (party?.runner === p && !relieveRunner(this, party, party.drop))
      s.parties!.splice(s.parties!.indexOf(party), 1);
    s.morale -=
      role === 'officer' || role === 'bearer'
        ? (man.role === 'officer' ? 17 : 12) * (1 - bonus(co, 'courage'))
        : 3.5 * stress;
    if (role==='officer') this.duty?.stories.relieve(s,p);
    if (role === 'bearer') {
      lowerColours(this, s, p);
      // If he returns from the ward he must recover the colours like anyone else.
      p.ranged =
        !mounted(co.arm) && !battery(co.arm) && ['private', 'sergeant', 'sapper'].includes(fieldRole(p));
    }
    this.corpses.push({
      x: p.x,
      z: p.z,
      time: this.time,
      kind: 'man',
      lift: p.lift,
      mounted: mounted(co.arm),
      job: fieldRole(p),
      coat: colours[c.livery].coat,
      aide: man.aide,
      id: man.id,
      angle: p.face,
      ci: s.id,
    });
    const alive =
      !turning && !fire &&
      this.rng() < Math.min(0.97, recovery(c, s, this.hasCamp) + (man.trait === 'lucky' ? 0.24 : 0));
    if (!alive) {
      // Vacancies open now. The live campaign is a copy of the dusk checkpoint.
      man.fallen = c.night;
      this.corpses.at(-1)!.former = man;
      if (this.blight) this.corpses.at(-1)!.echo = identity(c, man);
      if (turning) this.stirFromPile(this.corpses.at(-1)!);
      else this.bury(this.corpses[this.corpses.length - 1]);
    }
    if (alive && cursed) this.blight?.wound(p);
    if (alive) {
      const body = this.corpses.at(-1)!;
      body.transient = true;
      body.patient = 'friendly';
      this.hospital?.admit(p, body);
    }
    (alive ? this.hurt : this.lost).push(man.id);
    if (turning) this.message(man.name + ' succumbed to the rot', true);
    else if (man.role === 'officer' || p.xp >= 2)
      this.message(man.name + (alive ? ' was wounded' : ' fell at the colours'), true);
    this.effects.push({ kind: 'fall', x: p.x, z: p.z, lift: p.lift, angle, ci: s.id });
  }
  private damageMob(
    z: Mob,
    amount: number,
    p?: Man,
    crossfire = false,
    impact?: number,
    direction?: number,
    turning = false,
  ) {
    if (z.health <= 0 || (z.troop && p && this.ceasefire)) return;
    z.health -= amount;
    const submerged = this.ice?.open(z.x, z.z, iceRim);
    z.hit = 0.2;
    z.stun = z.kind === 'brute' ? 0.04 : 0.19;
    this.effects.push({
      lift: z.lift,
      kind: submerged ? 'splash' : impact !== undefined ? 'crush' : 'hit',
      x: z.x,
      z: z.z,
      angle: impact ?? direction ?? p?.face,
    });
    if (z.health > 0) return;
    this.crowd.remove(z, this.mobs);
    const crew = !!z.gun;
    this.guns.drop(z);
    if (!submerged) {
      this.corpses.push({
        id: z.id,
        time: this.time,
        x: z.x,
        z: z.z,
        kind: z.kind,
        angle: z.face + this.rng() - 0.5,
        ci: -1,
        lift: z.lift,
        russian: !!z.troop,
        enemyRole: crew ? 'crew' : z.troop?.role,
        colours: z.troop?.unit.rival,
        light: z.troop?.unit.flankGuard,
        heavy: z.troop?.unit.cavalry ? z.troop.unit.number % 2 === 0 : z.troop?.unit.guard,
        remnant: z.echo?.role,
        dress: z.dress,
        impact,
        mounted: horseBody(z),
        coat:
          z.dress?.coat ??
          z.echo?.coat ??
          (z.troop?.unit.rival ? uniforms[z.troop.unit.rival].coat : undefined),
        echo: this.blight && z.troop ? formerEnemy(this, z.troop) : z.echo,
      });
      if (!z.troop) {
        const body = this.corpses.at(-1)!;
        body.former = z.former ?? z.echo?.person;
        if (crossfire || p?.wing || !this.rescueCandidate(z, body)) {
          this.surface.deposit(body, strains[z.kind].scale);
          if (z.burning && !z.burning.blue && this.weather.rain < .35) this.pyres.ignite(body, 1.25, z.burning.owner);
          if (!z.fromPile && !body.burn) this.pyres.deposit(body);
        }
      }
    }
    if (z.troop) {
      const intact = !z.troop.unit.retreat;
      loseTrooper(z.troop);
      if (intact && z.troop.unit.retreat)
        this.message(
          (z.troop.unit.rival ?? scene(this.map)?.rival ?? 'Russian') +
            ' ' +
            z.troop.unit.number +
            (z.troop.role === 'crew' ? ' Battery is fleeing' : ' Regiment is fleeing'),
        );
      if (!submerged) {
        const body = this.corpses.at(-1)!;
        if (turning) this.stirFromPile(body);
        else if (!this.rivalCamp?.admit(z, body)) this.bury(body);
      }
    }
    // One bounty, set of colours and entry in the roll per original
    // enemy, however often a nearby source brings the same body back.
    if (z.treated || z.recycled) {
      this.repeatLosses++;
      return;
    }
    if (z.echo) this.blight?.defeat(z);
    if (!submerged) this.duty?.abandon(z);
    if (p?.wing) {
      p.wing.kills++;
      this.crossfire++;
      return;
    }
    if (crossfire) {
      this.crossfire++;
      return;
    }
    this.kills++;
    const marks = (this.c.marks ?? 0) + bountyMarks[z.kind];
    const earned = this.c.route?.survival ? killCoins : Math.floor(marks / markPrice(this.c));
    if(!this.c.route?.survival) this.c.marks = marks % markPrice(this.c);
    this.bounty += earned;
    this.c.stores += earned;
    if (p) {
      p.kills++;
      this.sortie.defeated(z, p.man.company);
      const s = this.squads[p.man.company];
      s.kills++;
      const before = rank(s.merit, this.c.companies[s.id]);
      if (rank(++s.merit, this.c.companies[s.id]) > before) {
        this.promotion = { id: s.id, level: before + 2, until: this.time + 3 };
        for (const member of s.men) improveHealth(this.c.companies[s.id], member, s.merit);
      }
      p.man.xp += 2;
      p.man.kills++;
      const grade = experience(p.man);
      if (grade !== p.xp) {
        p.xp = grade;
        improveHealth(this.c.companies[s.id], p, s.merit);
      }
      this.byMan.set(p.man.id, p.kills);
      s.morale = Math.min(
        100,
        s.morale +
          0.21 +
          (hasPerk(this.c.companies[s.id], 'comrades')
            ? benefit.perKill * intensity(this.c.companies[s.id], 'comrades')
            : 0),
      );
    }
  }
  private lastStrike = new WeakMap<Building, number>();
  repairDelay(w: Building) {
    return Math.max(0, (this.lastStrike.get(w) ?? 0) + 8 - (this.c.tech.shifts ?? 0) - this.time);
  }
  private autoRepair(dt: number) {
    if (this.issue.detail === 'wrights') repairCamp(this, dt);
    const level = this.c.tech.maintenance;
    if (!level) return;
    for (const w of this.c.works) {
      if (w.life <= 0 || w.life >= w.max || this.repairDelay(w) > 0) continue;
      w.life = Math.min(
        w.max,
        w.life +
          w.max *
            (level * 0.02 +
              0.005 * (this.c.tech.tools ?? 0) +
              (isPost(w) ? 0.01 * (this.c.tech.workshops ?? 0) : 0)) *
            dt,
      );
    }
  }
  private stop(z: Mob, w: Building, dt: number) {
    if (w.kind === 'beacon' || w.life <= 0 || Math.abs(w.x - z.x) > 15 || Math.abs(w.z - z.z) > 15)
      return false;
    if (
      w.kind === 'redoubt'
        ? !parapet(w, z)
        : isPosition(w.kind)
          ? !postWall(w, z, 0.29)
          : !touches(w, z, 0.29)
    )
      return false;
    if (
      w.kind === 'gate' &&
      (this.gates.get(w)?.lift ?? 0) >= 0.73 &&
      Math.abs(local(w, z).x) < gateHalfWidth
    )
      return false;
    if (!z.troop && this.c.route && (w.kind === 'wire' || w.kind === 'barricade' || w.kind === 'rampart')) {
      const height = w.kind === 'wire' ? 0.72 : w.kind === 'barricade' ? 1.32 : 2.25;
      if (z.climbing === w || (z.lift ?? 0) >= height) {
        z.climbing = w;
        return false;
      }
    }
    this.lastStrike.set(w, this.time);
    const protection = this.issue.detail === 'pioneers' && activeRank(this.c, 'pioneers');
    const wear = dt * (protection ? 1 - pioneerBonus(protection) / 100 : 1);
    if (w.kind === 'wire') {
      this.damageMob(z, dt * 0.52);
      w.life -= 3.8 * wear;
      z.stun = 0.1;
    } else {
      const body = local(w, z),
        dims = dimensions(w.kind, w);
      const along = dims.w - Math.abs(body.x) < dims.d - Math.abs(body.z);
      const a = w.angle || 0;
      const side = along ? (body.x > 0 ? -Math.PI / 2 : Math.PI / 2) : body.z > 0 ? 0 : Math.PI;
      z.face = a + side;
      // Only the dead actually packed behind this attacker contribute.
      // Limit the bonus and stagger the counts over the existing grid.
      if (!z.troop && (z.pressure === undefined || ((this.clock + z.id) & 3) === 0)) {
        const fx = Math.sin(z.face),
          fz = -Math.cos(z.face);
        let weight = 0;
        for (const other of this.localMobs(z)) {
          if (other === z || other.troop || other.health <= 0) continue;
          const x = z.x - other.x,
            d = z.z - other.z;
          if (x * fx + d * fz > 0.36 && x * x + d * d < 3.24) weight += strains[other.kind].scale;
        }
        z.pressure = Math.min(0.36, weight * 0.09);
      }
      w.life -= 8.2 * wear * strains[z.kind].power * this.damage * (1 + (z.pressure ?? 0));
      z.contact = true;
    }
    if (w.life <= 0) {
      w.life = 0;
      if (isPost(w)) this.vacate(w);
      this.gates.delete(w);
      this.nav = new Navigation(this.c.works, this.map, this.ice?.holes, this.ruins, this.engineering.banks);
      if (!z.troop && w.kind !== 'wire') this.horde.signal(w, this.time, true);
      this.effects.push({ kind: 'break', x: w.x, z: w.z });
      if (w.kind !== 'wire')
        this.message(w.kind === 'aid' ? 'An aid post has fallen' : 'The dead broke through the works');
    }
    return w.kind !== 'wire';
  }
  // A formed regiment waits for the officer's signal. Each man must still
  // halt, acquire a visible target, reload, and complete his own aim.
  private counterfire(z: Mob, dt: number) {
    const t = z.troop!;
    t.shot = Math.max(0, t.shot - dt);
    if (this.orders?.movements?.isSentry(t.unit)) return false;
    if (t.unit.retreat || t.role === 'horse' || t.role === 'standard' || t.role === 'officer') return false;
    if (z.gunPost) return false;
    const crew = t.role === 'crew' || !!z.gun;
    const line = z.gun ? undefined : t.unit.drill;
    if (line && !this.ceasefire && ((!line.halted && !t.loophole) || !t.station || dist2(z, t.station) > 1.25 ** 2)) {
      t.aim = 0;
      t.target = undefined;
      return t.shot > 0;
    }
    const service = enemySkill(t.unit.level);
    const limit = z.gun ? Infinity : crew ? 3 : (t.unit.salvos ?? 2);
    if (t.salvos >= limit) {
      // The section withdraws together after its last volley.
      if (crew && !t.shot) t.unit.retreat = true;
      return crew || t.shot > 0;
    }
    const air = this.duty?.air;
    const radius =
      (z.gun ? this.guns.range(z.gun) : crew ? 81 + this.enemyDrill * 12 : enemyBand(this.enemyDrill, t.unit.guard)) *
      (air ? 1 - 0.22 * air.density(z) - 0.22 * air.fog : 1);
    if (t.target) {
      const p = t.target;
      if (
        ('hp' in p ? p.hp : p.health) <= 0 ||
        dist2(z, p) > sq(radius + 1.6) ||
        !this.cover.clear(z, p, crew)
      ) {
        t.target = undefined;
        t.aim = 0;
      }
    }
    if (!t.target && this.clock % 4 === z.id % 4) {
      let closest = radius * radius;
      const avenue = t.unit.avenue;
      if (!this.ceasefire) for (const p of this.friends.near(z, radius)) {
        if (p.hp <= 0 || Math.abs(p.z - z.z) > radius) continue;
        // A section sighted down the bridge keeps its field of fire until
        // the detachment turns, unless an immediate threat closes on it.
        if (avenue && (p.z < z.z || Math.abs(p.x - avenue.x) > 4 + (p.z - z.z) * .24) && dist2(z,p)>14**2) continue;
        if (t.loophole && (p.x-z.x)*Math.sin(t.loophole.look)-(p.z-z.z)*Math.cos(t.loophole.look)<0) continue;
        const d = dist2(z, p);
        if (d < closest && this.cover.clear(z, p, crew)) {
          closest = d;
          t.target = p;
        }
      }
      if (this.undeadTargets.length)
        for (const p of this.hostiles.near(z, radius + 1)) {
          if (p.troop || p.health <= 0) continue;
          const d = dist2(z, p);
          if (d < closest && this.cover.clear(z, p, crew)) {
            closest = d;
            t.target = p;
          }
        }
    }
    const ship = crew && t.unit.shoreBattery && !this.ceasefire && (!t.target || dist2(z,t.target)>18**2)
      ? this.orders?.actionPlan?.fleet?.rangeOn(z, radius) : undefined;
    const p = ship ?? t.target;
    if (!p) return t.shot > 0;
    if (dist2(z, p) < 4.4) {
      t.target = undefined;
      t.aim = 0;
      return false;
    }
    z.face = Math.atan2(p.x - z.x, z.z - p.z);
    // The next target can be acquired before the reload is complete.
    // Repositioning after losing sight of the line freezes that clock.
    t.delay = Math.max(0, t.delay - dt);
    if (t.delay > 0 || t.stood < (crew ? 1.55 : 0.5)) return true;
    t.aim += dt / (crew ? 1.04 : (0.8 + t.row * 0.055 + (t.file % 3) * 0.05) * (1 - this.enemyDrill * 0.21));
    if (line && !this.ceasefire && t.aim >= 1 && this.time < line.nextVolley + t.row * 0.058 + (t.file % 3) * 0.036) {
      t.aim = 1;
      return true;
    }
    if (t.aim >= 1) {
      const veil = air?.lane(z, p, -1 - Math.abs(t.unit.number), crew) ?? 0;
      if (veil < 0) {
        t.target = undefined;
        t.aim = 0;
        return false;
      }
      air?.cloud(z, crew);
      const shot = countershot(
        this.map,
        z,
        p,
        z.gun ? specialistArms[z.gun].power * 2.6 : crew ? 15.8 : (t.unit.guard ? 0.92 : 0.74) * (1 + this.enemyDrill * 0.38),
        (crew
          ? 0.65
          : rangeAccuracy(
              dist2(p, z),
              radius,
              (t.unit.guard ? 0.1 : 0.03) + this.enemyDrill * 0.13 + service * 0.085,
            )) -
          veil * 0.52,
        this.rng,
        z.gun ? impactRadius(z.gun) : crew ? 3.35 : 0,
      );
      this.incoming.push(shot);
      this.combatNoise(z);
      if (crew) this.blight?.unrest.gunfire(z);
      this.returnFire++;
      this.effects.push({
        kind: 'shot',
        actorId: z.id,
        calibre: z.gun,
        x: z.x,
        z: z.z,
        lift: z.lift,
        angle: z.face,
        to: shot.end,
        size: shot.size,
      });
      t.salvos++;
      if (line?.battery) line.discharged++;
      else if (line) line.fired(this.command!);
      if (t.salvos >= limit) t.target = undefined;
      t.aim = 0;
      t.shot = 0.28;
      t.delay = (z.gun ? this.guns.reload(z.gun) : crew ? 9.4 : 8.25) * (1 - service * 0.14) + this.rng() * 0.55;
      t.reloadSpan = t.delay;
    }
    return true;
  }
  // Keep hit particles and combat reactions. Only the contact that produced
  // these effects is silent, so a simultaneous gunshot still has an impact.
  private muteContact(start: number) {
    for (let i = start; i < this.effects.length; i++) {
      const e = this.effects[i];
      if (e.kind === 'hit' || e.kind === 'clash') e.silent = true;
    }
  }
  private meleeHit = (m: Mob, amount: number, p: Man, direction?: number) => {
    const start = this.effects.length;
    this.combatNoise(m);
    this.damageMob(m, amount, p, false, undefined, direction);
    if (!m.troop) this.muteContact(start);
  };
  // Area damage honours the same ground and line of sight as the visible
  // trajectory. No soldier earns experience from opposing bombardment.
  powderBlast(at:Point) {
    const {x,z}=at;
    const size=6.5;
    this.effects.push({kind:'burst',x,z,size});
    this.duty?.air.cloud(at,true);
    this.clearBlast(at,size);
    this.combatNoise(at);
    this.pyres.ignite(at,3.6);
    this.bearers.burst(at,size,6);
    this.engineering.bombard(at,size,17);
    for (const p of this.friends.near(at,size)){
      const d=dist2(p,at);
      if(p.hp>0 && !p.fled && d<size**2 && this.cover.clear(at,p))
        this.hurtMan(p,6*(1-Math.sqrt(d)/size),Math.atan2(p.x-x,z-p.z));
    }
    for (const m of this.hostiles.near(at,size)){
      const d=dist2(m,at);
      if(m.health>0 && d<size**2 && this.cover.clear(at,m))
        this.damageMob(m,7*(1-Math.sqrt(d)/size),undefined,true,Math.atan2(m.x-x,z-m.z));
    }
    // Chain reactions have their own fuses, never recursive explosions.
    this.duty?.shell(at,size,12);
    this.message('Ammunition wagon destroyed',true);
  }
  private incomingBurst(shot: Incoming) {
    const { x, z, size } = shot;
    if (!size) return;
    this.engineering.bombard(shot,size,shot.power);
    if (shot.deflected) {
      this.effects.push({ kind: 'miss', x, z, obstacleY: shot.y });
      return;
    }
    const hole = this.fracture(shot, size, !!shot.picket);
    if (hole) this.splitIce(hole);
    const wet = hole || this.ice?.open(x, z) || water(x, z, this.map);
    this.effects.push({ kind: wet ? 'splash' : 'burst', x, z, size });
    if (wet) {
      this.orders?.actionPlan?.fleet?.hit(shot,size,shot.power,!!shot.picket || shot.wing!==undefined);
      return;
    }
    this.clearBlast(shot, size);
    if (!this.ceasefire || shot.feral || shot.cursed) this.bearers.burst(shot, size, shot.power);
    if (!shot.undead && !shot.picket && shot.wing===undefined) this.duty?.shell(shot,size,shot.power);
    const victims = shot.undead ? this.hostiles.near(shot, size) : this.friends.near(shot, size);
    for (const p of victims) {
      if ('health' in p ? p.health <= 0 || (!shot.picket && p.troop) : p.hp <= 0) continue;
      const d = dist2(shot, p);
      if (d >= size * size || !this.cover.clear(shot, p)) continue;
      const force = shot.power * (1 - Math.sqrt(d) / size);
      const angle = Math.atan2(p.x - x, z - p.z);
      if ('hp' in p) this.hurtMan(p, force, angle);
      else this.damageMob(p, force, undefined, true, angle);
    }
  }
  private enemyShots(dt: number) {
    let n = 0;
    for (const shot of this.incoming) {
      const safe = this.ceasefire && !shot.feral && !shot.cursed;
      if (safe && !shot.undead) continue;
      const exposed = safe ? [] : this.bearers.positions.along(shot, dt);
      const hit = shot.undead
        ? advance(shot, dt, this.map, this.hostiles.along(shot, dt), this.cover, !shot.picket, exposed)
        : advance(shot, dt, this.map, this.friends.along(shot, dt), this.cover, false, exposed);
      if (shot.t < 1) {
        this.incoming[n++] = shot;
        continue;
      }
      if (shot.size) {
        this.incomingBurst(shot);
        continue;
      }
      if (!hit)
        this.effects.push({
          kind: 'miss',
          x: shot.x,
          z: shot.z,
          obstacleY: shot.deflected ? shot.y : undefined,
        });
      else {
        const angle = Math.atan2(shot.end.x - shot.from.x, shot.from.z - shot.end.z);
        shot.power *= 1 - this.surface.horseCover(shot.from, hit);
        if ('carrier' in hit) this.bearers.hit(hit, shot.power, angle);
        else if ('hp' in hit)
          this.hurtMan(hit, shot.power * (hit.moving ? marchExposure : 1), angle, !!shot.cursed);
        else if (shot.wing !== undefined) {
          this.damageMob(hit, shot.power * smallArmsExposure(hit), undefined, true, undefined, angle);
          if (hit.health <= 0) this.wings[shot.wing].kills++;
        } else
          this.damageMob(hit, shot.power * smallArmsExposure(hit), undefined, !shot.picket, undefined, angle);
      }
    }
    this.incoming.length = n;
  }
  private bury(from: Corpse) {
    // Ordinary casualties must accumulate before any of them can rise.
    from.permanent = true;
    this.surface.deposit(from, 1);
    this.pyres.deposit(from);
    this.blight?.unrest.listen(from);
  }
  stirFromPile(from: Corpse) {
    if (from.horseOnly) return;
    // Claim the actual casualty before any adjacent site can select it.
    if (from.mounted) {
      // The rider gets up on foot. The horse keeps its mass, cover and fuel
      // in the original place, but can never be claimed by the rot again.
      const rider = { ...from, mounted: false, moundCells: undefined };
      from.horseOnly = from.permanent = true;
      delete from.transient;
      delete from.echo;
      delete from.former;
      if (!from.moundCells) this.surface.deposit(from, 1);
      if (this.surface.pending.delete(from)) this.surface.archive(from);
      from = rider;
    } else this.surface.unearth(from);
    from.stirring = from.transient = true;
    this.restless.push({ from, due: this.time + riseDuration, pile: true });
  }
  private wake() {
    if (!this.restless.length) return;
    let n = 0;
    for (const rising of this.restless) {
      const { from, due } = rising;
      if (due > this.time) {
        if (due - this.time <= riseDuration) from.stirring = true;
        this.restless[n++] = rising;
        continue;
      }
      this.surface.pending.delete(from);
      const i = this.corpses.indexOf(from);
      if (i >= 0) this.corpses.splice(i, 1);
      this.spawn({
        time: 0,
        x: from.x,
        z: from.z,
        goal: clamp(from.x * 0.7, -27, 27),
        kind: riseKind(from),
        echo: from.echo,
        emerge: true,
      });
      const zombie = this.mobs.at(-1)!;
      zombie.dress = fallenDress(from);
      zombie.former = from.former;
      zombie.fromPile = true;
      zombie.haunt = haunt(zombie, this.c.seed);
      zombie.recycled = !!rising.pile && from.kind !== 'man' && !from.russian;
      this.mixedWave = true;
      this.risen++;
    }
    this.restless.length = n;
  }

  // A reusable field finds exits around solid villages and outcrops. Ignore
  // breakable works here so a new wall is still attacked on contact.
  private approach?: Navigation;
  private skirt(z: Mob, slot?: Point) {
    if (!this.c.route || z.z < arena(this.map).front + 1 || z.z > arena(this.map).rear - 2) return;
    const path = z.passage;
    // A file following a moving line needs only the detour around the
    // obstacle in front of it. Drop that detour on regaining its slot.
    if (slot) {
      if (dist2(z, slot) < 0.9 || ((path || (z.slow ?? 0) > 0.35) && this.nav.clear(z, slot))) {
        z.passage = undefined;
        return;
      }
      if (!path && (z.slow ?? 0) < 0.35) return;
    }
    if (path) {
      while (path.length && dist2(z, path[0]) < 0.085) path.shift();
      // The shared exit is a way around the obstacle. Once the file
      // reaches the clear near bank it should rejoin its own column.
      if (path.length && (path.length > 1 || z.z < -14 || path[0].z <= arena(this.map).rear)) return path[0];
      z.passage = undefined;
    }
    if (
      !obstruction(z.x, z.z + 1, this.map, 1.05, this.ruins) &&
      !this.ice?.open(z.x, z.z + 1, 0.97) &&
      (z.slow ?? 0) < 0.85
    )
      return;
    this.approach ??= new Navigation([], this.map, this.ice?.holes, this.ruins, this.engineering.banks);
    const track = this.approach.flee(z, !!slot && slot.z < z.z - 0.6);
    z.slow = 0;
    if (!track?.length) {
      // When several holes leave an isolated floe with no route ashore,
      // the front rank eventually gives way at the lip. No unit can
      // walk through the water or disappear on traversable ground.
      z.adrift = this.ice?.open(z.x, z.z, 1.2) ? (z.adrift ?? 0) + STEP : undefined;
      return;
    }
    // A path in the coarser route grid can still clip the lip of a hole.
    // Reset the timer only when the file actually gets clear of that lip.
    if (!this.ice?.open(z.x, z.z, 1.2)) z.adrift = undefined;
    z.passage = track;
    return track[0];
  }
  private readonly regulars = new Spatial<Mob>();
  private readonly livingEnemies: Mob[] = [];

  private updateMobs(dt: number) {
    const bounds = arena(this.map);
    const { mobs, men, c, crowd } = this;
    const ceasefire = this.ceasefire;
    const blockers: (Man | Mob)[] = [];
    for (const [w, gate] of this.gates) updateGate(w, gate, dt, men, mobs, this.allies);
    const { leaders, defences } = this;
    if ((this.clock & 3) === 0) this.horde.update(this.time);
    if (this.clock % 24 === 0) this.horde.muster(this, this.clock);
    this.livingEnemies.length = 0;
    if (this.undeadTargets.length) {
      for (const m of mobs) if (m.troop) this.livingEnemies.push(m);
      if (this.livingEnemies.length) this.regulars.update(this.livingEnemies);
    }
    leaders.clear();
    defences.clear();
    for (const w of c.works) if (w.kind !== 'beacon' && w.life > 0) defences.add(w, 15);
    crowd.index(mobs, strains);
    for (let i = mobs.length - 1; i >= 0; i--) {
      const z = mobs[i];
      // Allow a step of movement beyond the marshal's 12.05 m aura.
      if (z.kind === 'captain' || z.kind === 'marshal') leaders.add(z, 15);
    }
    for (const z of mobs) {
      if (z.burning && z.health > 0) {
        const fire = z.burning;
        if (this.time >= fire.until || water(z.x, z.z, this.map) || this.ice?.open(z.x, z.z))
          delete z.burning;
        else if (this.time >= fire.next) {
          fire.next += 0.25;
          const heat = z.max * (fire.power ?? 1) / 12;
          // Do not stun, stagger or spray blood on every burn tick.
          if (z.health <= heat + 1e-8) this.damageMob(z, z.health, fire.owner);
          else z.health -= heat;
        }
      }
      z.hit = Math.max(0, z.hit - dt);
      const oldFace = z.face;
      z.attack -= dt;
      if (z.swipe) z.swipe = Math.max(0, z.swipe - dt);
      z.stun -= dt;
      z.contact = false;
      if (z.health <= 0) continue;
      if (z.troop?.watch && onWatch(z, z.troop, this.time, dt)) {
        crowd.moved(z);
        continue;
      }
      const st = strains[z.kind];
      const post = z.troop?.loophole;
      if (post && z.troop && (z.troop.unit.retreat || this.ruins.has(post.house) ||
          this.pyres.buildings.burning.has(post.house) || !z.troop.unit.post)) {
        z.troop.loophole = z.troop.station = undefined;
        z.lift = 0;
      }
      if (z.troop?.unit.retreat) {
        this.escape(z, dt);
        crowd.moved(z);
        continue;
      }
      if (this.surface.peak) {
        if (z.climbing && (!z.climbing.life || !touches(z.climbing, z, 0.53))) z.climbing = undefined;
        z.lift = Math.max(
          this.surface.pile(z.x, z.z),
          z.climbing ? (z.climbing.kind === 'rampart' ? 2.25 : z.climbing.kind === 'wire' ? 0.72 : 1.32) : 0,
        );
      }
      const embrasure = z.troop?.loophole;
      if (embrasure && dist2(z,embrasure.at)<1) z.lift = Math.max(z.lift??0,embrasure.lift);
      const neutral = z.troop && ceasefire;
      const rear = !neutral && !z.fromPile && c.route && this.hasCamp && z.z >= bounds.rear - 11;
      const nearby = !neutral && !z.fromPile && defences.at(z);
      let blocked = false;
      if (nearby)
        for (const w of nearby)
          if (this.stop(z, w, dt)) {
            blocked = true;
            break;
          }
      if (!blocked && z.pressure) z.pressure = undefined;
      if (!blocked && rear) blocked = strike(this, z, dt * st.power * 8.2 * this.damage);
      if (z.health <= 0) {
        crowd.moved(z);
        continue;
      }
      z.frenzy = false;
      const officers = !z.troop && leaders.at(z);
      if (officers)
        for (const o of officers)
          if (o.health > 0 && dist2(z, o) < (o.kind === 'marshal' ? 145 : 65)) {
            z.frenzy = true;
            break;
          }

      // Sample travel costs once per stride. Stagger the work across ranks.
      // The bank, collision and height tests still run on every fixed tick.
      const checkGround = !c.route || !z.footing || ((this.clock + z.id) & 3) === 0;
      const marching = z.troop && z.z < -56 && !z.passage?.length;
      if (checkGround)
        z.footing = marching
          ? 1
          : Math.min(1, pace(z.x, z.z, this.map)) *
            (this.duty?.air.stride(z, horseBody(z)) ?? 1);
      const v =
        (c.route && !z.fromPile && z.z < -56 && !z.contact
          ? Math.max(z.speed, 5.6 + Math.min(1, (-z.z - 56) / 24) * 1.8)
          : z.speed) *
        z.footing! *
        (z.frenzy ? 1.26 : 1) *
        (z.echo ? this.blight!.cadence(z) : 1) *
        (z.stun > 0 ? 0.29 : 1);
      blockers.length = 0;
      const sight = z.troop ? 5.7 : z.fromPile ? pileSight : 6.5;
      let target: Man | Mob | Bearer | undefined,
        near = sight ** 2;
      if (!blocked && (z.fromPile || z.z > bounds.front - 6)) {
        for (const p of c.route ? this.friends.near(z, sight) : men) {
          if (p.hp <= 0 || Math.abs(p.x - z.x) > sight) continue;
          const d = dist2(z, p);
          if (d < 5) blockers.push(p);
          if (!neutral && d < near && this.nav.clear(z, p)) {
            near = d;
            target = p;
          }
        }
        if (this.undeadTargets.length) {
          // The 2 m crowd cells miss opponents across a cell boundary
          // at normal engagement range. Query the opposing side directly.
          const opposing = z.troop ? this.hostiles : this.regulars;
          for (const p of opposing.near(z, sight)) {
            if (p.health <= 0) continue;
            const d = dist2(z, p);
            if (d < 5) blockers.push(p);
            if (d < near && this.nav.clear(z, p)) {
              near = d;
              target = p;
            }
          }
        }
      }
      if (!z.troop && !target && !blocked) {
        for (const p of this.bearers.positions.near(z, sight)) {
          const d = dist2(z, p);
          if (p.hp > 0 && d < near && this.nav.clear(z, p)) {
            target = p;
            near = d;
          }
        }
      }
      const raidCamp = !target && !blocked && !z.troop
        ? this.rivalCamp?.raid(this, z, st.power * 9 * this.damage) : undefined;
      if (raidCamp?.striking) blocked = true;
      if (!z.troop) {
        if (target || blocked || z.passage?.length || z.climbing || rear) z.call = undefined;
        else if (((this.clock + z.id) & 3) === 0) z.call = this.horde.listen(z, this.nav, this.time);
        if (z.call && (z.call.until <= this.time || dist2(z, z.call) < 1.5)) z.call = undefined;
      }
      // Locally risen dead spread out on foot. Sight and sound immediately
      // interrupt the walk, without giving them a route to the convoy.
      if (z.fromPile) {
        if (z.muster && (target || z.call || z.burning || this.clock >= z.muster.until)) {
          z.wander = z.muster = undefined;
        }
        z.wander = target || z.call ? undefined :
          z.muster ?? wander(z, this.nav, this.clock, this.convoyZ, c.seed);
      }
      if (z.drawn && (this.time > z.drawn.until || target || dist2(z,z.drawn) < 5 ** 2)) z.drawn = undefined;
      const recover = z.fromPile || neutral ? undefined : this.duty?.seek(z);
      const drill = z.troop?.unit.drill;
      const formed = !recover && !z.gunPost && drill?.joined ? drill : undefined;
      if (z.gunPost && dist2(z,z.gunPost) < 1.2**2 && !target) blocked = true;
      const place = recover ?? (formed ? placeInLine(z, formed) : undefined);
      const inRank = !!place && dist2(place, z) < 0.32 ** 2;
      const rest = neutral ? !target && z.z > bounds.front + 6 :
        !!((formed?.halted || embrasure) && inRank && (!target || near > 1.6 ** 2));
      let dx = 0,
        dz = 0;
      // A file being overrun must answer the immediate threat, even
      // if it was holding aim on a different company across the field.
      const pressed = !!target && near <= 4.42;
      if (pressed && z.troop) {
        z.troop.target = undefined;
        z.troop.aim = 0;
        z.troop.shot = Math.max(0, z.troop.shot - dt);
      }
      const aiming =
        !pressed &&
        !recover &&
        !blocked &&
        (z.troop
          ? this.counterfire(z, dt)
          : z.muster ? this.horde.volley(this, z)
          : z.echo && !target && !z.wander && this.blight!.volley(z, dt, this.clock, this.friends, this.cover));
      if (z.troop) {
        const t = z.troop;
        t.stood = aiming || blocked || rest ? Math.min(2, t.stood + dt) : 0;
        if (blocked) {
          t.target = undefined;
          t.aim = 0;
          t.shot = Math.max(0, t.shot - dt);
        }
      }
      if (rest && !aiming && !blocked) {
        z.face = embrasure?.look ?? Math.PI - formed!.facing;
        z.slow = 0;
      }
      if (!blocked && !aiming && !rest) {
        const reach = 1.28 * st.scale + (horseBody(z) ? 0.32 : 0) +
          (target && !('carrier' in target) && horseBody(target) ? 0.32 : 0);
        if (target && near < sq(reach)) {
          z.contact = true;
          z.face = Math.atan2(target.x - z.x, z.z - target.z);
          if (z.attack <= 0) {
            const start = this.effects.length;
            const blow = st.power * (z.troop ? 1 : 0.5);
            if ('carrier' in target) this.bearers.hit(target, blow * this.damage, z.face);
            else if ('hp' in target)
              this.hurtMan(
                target,
                0.94 *
                  blow *
                  (meetsCharge(this.squads[target.man.company], target, z, this.time)
                    ? horseBody(z)
                      ? 0.38
                      : 0.64
                    : 1) *
                  (!z.troop && target.gallop !== undefined ? undeadContact(target) : 1),
                z.face,
                !z.troop,
              );
            else this.damageMob(target, 0.97 * blow, undefined, true, undefined, z.face);
            if (!z.troop || ('health' in target && !target.troop)) this.muteContact(start);
            if (!z.troop) this.horde.signal(target, this.time);
            else this.combatNoise(target);
            if (z.troop?.role === 'horse') z.cut = 1 - ((z.cut ?? z.id) & 1);
            z.swipe = 0.48;
            z.attack = 0.94 + this.rng() * 0.41;
          }
        } else {
          // Give each approach a lane. Aim for the north abutment first
          // so an offset column cannot cut the bend or slide into the river.
          const mid = z.bridge;
          if (mid !== undefined && z.z > brook(mid, this.map) + bankWidth[this.map] + 1.45)
            z.bridge = undefined;
          const span = mid === undefined ? 0 : bridgeWidth(mid) * 0.5 - 0.46;
          const channel = mid !== undefined && z.bridge !== undefined;
          // Until contact, the next destination is a place in the ranks.
          // Keep narrow crossings and obstacle detours under local control.
          if (recover && near > 1.8 ** 2) target = undefined;
          if (!neutral && formed && near > 2.3 ** 2 && formed.motion !== 'close') target = undefined;
          const route =
            (!target && rear && !formed && raid(this.base, z)) ||
            (!target && z.gunPost) ||
            raidCamp?.site ||
            (!target && z.call) ||
            z.wander ||
            (!target && this.skirt(z, place ?? z.drawn)) ||
            (!target && z.drawn) ||
            place ||
            (z.troop ? columnPath(z, this.map) : undefined);
          if (!neutral && !this.hasCamp && !target && !z.fromPile && z.z > bounds.rear - 6) {
            let d = Infinity;
            for (const s of this.squads)
              if (s.men.length && !s.routing && dist2(z, s.at) < d) {
                d = dist2(z, s.at);
                target = s.men[0];
              }
          }
          const tx = target
            ? target.x
            : route
              ? route.x
              : channel
                ? mid + Math.sin(z.drift) * span * 0.77
                : (z.z > -7 && Math.abs(z.goalX) > 76 ? Math.sign(z.goalX) * 39 : z.goalX) +
                  Math.sin(z.drift + z.z * 0.28) * 1.3;
          const tz = target
            ? target.z
            : route
              ? route.z
              : channel
                ? Math.abs(z.x - mid) > span && z.z < brook(mid, this.map) - 1
                  ? Math.min(-30.3,brook(mid, this.map)-bankWidth[this.map]-2.3)
                  : -11
                : Math.max(z.z + 6, this.convoyZ - 7);
          const inv = 1 / Math.max(0.1, Math.sqrt(sq(tx - z.x) + sq(tz - z.z)));
          if (checkGround || !z.gradient)
            z.gradient = c.route && !marching ? this.surface.stride(z, tx - z.x, tz - z.z, z.lift ?? 0) : 1;
          const slope = z.gradient;
          const stride = z.wander
            ? Math.min(v, z.wander.speed) * slope * z.footing!
            : place && route === place && !target
              ? Math.min(v * slope, 1 / (inv * dt))
              : z.troop && !z.troop.unit.cavalry && !formed && !recover && z.z > -43 && !target
                ? Math.min(v, marchInContact) * slope
                : v * slope;
          const surge = z.call ? (z.kind === 'runner' ? 1.22 : 1.12) : 1;
          dx = (tx - z.x) * inv * stride * surge;
          dz = (tz - z.z) * inv * stride * surge;
          if (!z.troop?.target)
            z.face =
              formed && (!target || inRank) && !z.passage?.length
                ? Math.PI - formed.facing
                : Math.atan2(dx, -dz);
        }
      }
      // A dressed line holds its ground. Later ranks file around it.
      const prevX = z.x,
        prevZ = z.z;
      if (!blocked && !aiming && !rest) {
        // Read the lanes one shoulder ahead while doing normal separation.
        const flow =
          !z.troop &&
          z.bridge === undefined &&
          !z.passage?.length &&
          !z.contact &&
          !z.climbing &&
          (z.kind === 'runner' || z.kind === 'lost' || z.kind === 'hollow') &&
          (dx !== 0 || dz !== 0);
        const invSpeed = flow ? 1 / Math.sqrt(dx * dx + dz * dz) : 0;
        const fx = dx * invSpeed,
          fz = dz * invSpeed;
        crowd.sample(z, mobs, flow, fx, fz, blockers);
        const { pushX: sx, pushZ: sz, ahead, side } = crowd;
        if (flow) {
          const bend = Math.min(1, ahead) * (z.kind === 'runner' ? 1.15 : 0.61);
          const desired =
            bend * (Math.abs(side) > 0.16 ? Math.sign(side) : Math.sign(z.dodge || Math.sin(z.drift) || 1));
          const dodge = (z.dodge = (z.dodge ?? 0) * 0.73 + desired * 0.27);
          const forward = 1 / Math.sqrt(1 + dodge * dodge);
          const nextX = (dx + dodge * dz) * forward;
          dz = (dz - dodge * dx) * forward;
          dx = nextX;
          z.face = Math.atan2(dx, -dz);
        } else if (z.dodge) z.dodge = 0;
        dx += clamp(sx, -2.5, 2.5);
        dz += clamp(sz, -v * 0.9, 1.9);
        if (z.wander) {
          // Even a fresh pile of overlapping bodies should shamble apart.
          const pace = Math.min(1, 0.75 / Math.max(0.01, Math.hypot(dx, dz)));
          dx *= pace;
          dz *= pace;
          if (dx || dz) z.face = Math.atan2(dx, -dz);
        }
        const x = clamp(z.x + dt * dx, bounds.left - 1, bounds.right + 1);
        const nextZ = z.z + dt * dz;
        // A file can move diagonally out of the notch between two holes
        // even when neither axis alone clears both rims.
        const rim = this.ice?.open(x, z.z, iceRim);
        if (z.wander && this.nav.solid({ x, z: nextZ })) {
          z.wander.until = 0;
        } else if (
          rim &&
          !this.ice!.open(x, nextZ, iceRim) &&
          !obstruction(x, nextZ, this.map, 0.17, this.ruins) &&
          !this.engineering.blocked(x,nextZ,.2) && !water(x, nextZ, this.map, 0.2)
        ) {
          z.x = x;
          z.z = nextZ;
        } else if (z.adrift && z.adrift >= 2 && this.ice?.open(x, nextZ, iceRim)) {
          z.x = x;
          z.z = nextZ;
          this.damageMob(z, z.health, undefined, true);
          continue;
        } else {
          // Resolve crowd pressure against the bank as well as forward motion.
          if (!this.engineering.blocked(x,z.z,.2) && !water(x, z.z, this.map, 0.2) && !rim && !obstruction(x, z.z, this.map, 0.17, this.ruins)) z.x = x;
          if (
            !this.engineering.blocked(z.x,nextZ,.2) && !water(z.x, nextZ, this.map, 0.2) &&
            !this.ice?.open(z.x, nextZ, iceRim) &&
            !obstruction(z.x, nextZ, this.map, 0.17, this.ruins)
          )
            z.z = nextZ;
        }
        if (
          c.route &&
          !z.wander &&
          !target &&
          !aiming &&
          z.z >= arena(this.map).front + 1 &&
          z.z <= arena(this.map).rear - 2
        ) {
          if (this.ice?.holes.length && this.ice.open(z.x, z.z, 0.43)) {
            const stalled = sq(z.x - prevX) + sq(z.z - prevZ) < 0.000081;
            if (z.passage?.length && stalled && this.ice.open(x, nextZ, iceRim)) {
              z.adrift = (z.adrift ?? 0) + dt;
              // Look for a tangent along the edge before the ice gives way.
              if (z.adrift < 1.4) {
                const forward = Math.atan2(dx, dz);
                for (let j = 1; j <= 6; j++) {
                  const a = forward + (j % 2 ? 1 : -1) * Math.ceil(j * 0.5) * 0.52;
                  const tx = prevX + Math.sin(a) * v * dt,
                    tz = prevZ + Math.cos(a) * v * dt;
                  if (
                    this.ice.open(tx, tz, iceRim) ||
                    this.engineering.blocked(tx,tz,.2) || water(tx, tz, this.map, 0.2) ||
                    obstruction(tx, tz, this.map, 0.17, this.ruins)
                  )
                    continue;
                  z.x = tx;
                  z.z = tz;
                  break;
                }
              }
            }
          } else if (z.adrift) z.adrift = undefined;
          const held = formed
            ? !inRank && !z.contact && sq(z.x - prevX) + sq(z.z - prevZ) < 0.017 ** 2
            : z.z - prevZ < 0.017;
          z.slow = held ? (z.slow ?? 0) + dt : 0;
          if (z.slow > 1.25 && z.passage) z.passage = undefined;
        }
      }
      // Include crowd pressure and terrain corrections in the same step.
      if (blockers.length && (z.x !== prevX || z.z !== prevZ)) {
        const start = { x: prevX, z: prevZ };
        const sx = z.x - prevX, sz = z.z - prevZ;
        let fraction = 1;
        for (const body of blockers) {
          if (('hp' in body ? body.hp : body.health) <= 0) continue;
          fraction = Math.min(fraction, contactFraction(start, sx, sz, body, meleeGap(horseBody(z), body)));
        }
        if (fraction < 1) {
          z.x = prevX + sx * fraction;
          z.z = prevZ + sz * fraction;
        }
      }
      z.vx = (z.x - prevX) / dt;
      z.vz = (z.z - prevZ) / dt;
      const cavalry = horseBody(z);
      if (!aiming && !z.troop?.target) z.face = turnToward(oldFace, z.face, (cavalry ? 5.2 : 9) * dt);
      const travel = Math.hypot(z.x - prevX, z.z - prevZ);
      z.step += travel * (cavalry ? horseCadence(travel > gallopSpeed * dt) : z.troop ? 3.72 : 2.9);
      if (z.z >= this.convoyZ && (!this.hasCamp || z.fromPile || neutral)) {
        // With no convoy here, turn stragglers back towards the nearest
        // standing company. Nobody escapes off an empty southern road.
        z.z = this.convoyZ - 1;
        z.call = undefined;
      } else if (z.z >= this.convoyZ) {
        this.escaped++;
        const convoyLost = this.resolve > 0 && this.resolve <= st.weight * 3;
        this.resolve = Math.max(0, this.resolve - st.weight * 3);
        this.breach += st.weight * 3;
        z.health = 0;
        this.effects.push({ kind: 'breach', x: z.x, z: z.z });
        if (convoyLost) {
          this.message('Convoy lost · Broken companies will leave the field', true);
          this.cooldown = 5;
        } else if (this.cooldown <= 0 && this.resolve > 0) {
          this.message(z.troop ? 'The convoy is under attack!' : 'The dead have reached the convoy!', true);
          this.cooldown = 5;
        }
      }
      crowd.moved(z);
    }
  }
  private release(p: Man) {
    p.sweep = undefined;
    if (p.target) p.target.claims = Math.max(0, p.target.claims - 1);
    p.target = undefined;
    p.aim = 0;
  }
  toggleMelee(ids: number[]) {
    if (this.state !== 'fight') return;
    const foot = [...new Set(ids)]
      .map((i) => this.squads[i])
      .filter((s) => s?.men.length && infantry(s) && !s.routing && !s.fleeing);
    if (!foot.length) return;
    const enabled = !foot.every((s) => s.melee);
    for (const s of foot) s.melee = enabled;
    return enabled;
  }
  setShell(i: number, shell: Shell) {
    const s = this.squads[i],
      co = this.c.companies[i];
    if (!s || this.state === 'over' || !isShell(shell)) return false;
    if (!impactRadius(co.arm) && !this.guns.calibre(s)) return false;
    if (this.shell(s) === shell) return true;
    if (impactRadius(co.arm)) co.shell = shell;
    else s.capturedShell = shell;
    this.cancelGroundTarget(s);
    for (const p of s.men) this.release(p);
    squadStats(this.c, s, this.plan.weather, this.squads);
    return true;
  }
  setFire(i: number, mode: FireMode) {
    const s = this.squads[i];
    if (!s || this.state === 'over' || !Object.hasOwn(fireModes, mode)) return false;
    if (mounted(this.c.companies[i].arm) && mode === 'volley') mode = 'free';
    if (s.steel?.mode === 'charge') this.halt(i);
    this.standDown(s);
    s.fireMode = mode;
    s.signal = 0;
    s.marchUntil = 0;
    s.fightingMarch = false;
    s.volley = 0;
    s.wait = 0;
    s.firing = 0;
    if (mode === 'hold') {
      this.cancelGroundTarget(s);
      s.marked = undefined;
      s.charge = undefined;
      if (mounted(this.c.companies[i].arm)) for (const p of s.men) p.pursuit = undefined;
    }
    for (const p of s.men) this.release(p);
    if (this.state === 'deploy') this.c.companies[i].fireMode = mode;
    return true;
  }
  prioritize(i: number, rule: Priority) {
    const s = this.squads[i];
    if (!s || this.state === 'over' || !Object.hasOwn(priorities, rule)) return false;
    if (s.priority === rule) return true;
    s.priority = rule;
    if (this.state === 'deploy') this.c.companies[i].priority = rule;
    if (!s.marked) {
      for (const p of s.men) this.release(p);
      s.firing = 0;
    }
    return true;
  }
  shell(s: Squad): Shell {
    return s.capturedShell ?? this.c.companies[s.id].shell ?? 'round';
  }
  private cancelGroundTarget(s: Squad) {
    if (s.bombard) {
      delete s.bombard;
      for (const p of s.men) if (gunArm(p, this.c.companies[s.id].arm)) this.release(p);
    }
    if (!s.groundTarget) return;
    s.groundTarget.crew.aim = 0;
    s.groundTarget = undefined;
  }
  gunReach(s: Squad, p: Man) {
    const reach = p.gun ? this.guns.range(p.gun) * ammunition[this.shell(s)].reach : s.reach;
    return reach + (p.lift ?? 0) * 1.8 + (p.man.trait === 'keen' ? 1.9 : 0) - (scar(p.man, 'eye') ? 1 : 0);
  }
  canBombard(s: Squad, to: Point) {
    if(this.orders?.protectedCity)return false;
    const r = arena(this.map);
    if (this.state !== 'fight' || !s || s.routing || s.fleeing || s.spikeUntil || s.refit || s.steel ||
        !Number.isFinite(to.x + to.z) || to.x < r.left || to.x > r.right || to.z < r.front || to.z > r.rear)
      return false;
    return s.men.some(p => p.hp > 0 && !p.fled && !p.moving && !p.path.length &&
      dist2(p,p.goal) < 0.01 && gunArm(p,this.c.companies[s.id].arm) && dist2(p,to) <= sq(this.gunReach(s,p)));
  }
  // Keep the aim in world space even as a formation crosses it. Each piece
  // still traverses and reloads separately and every round uses real cover.
  attackGround(i: number, to: Point) {
    const s = this.squads[i];
    if (!this.canBombard(s,to)) return false;
    if (s.fireMode === 'hold') this.setFire(i,'free');
    this.cancelGroundTarget(s);
    s.marked = undefined;
    s.bombard = {x:to.x, z:to.z, incendiary:this.shell(s)==='incendiary'};
    for (const p of s.men) if (gunArm(p,this.c.companies[i].arm)) this.release(p);
    return true;
  }
  // Commit one crew to a fixed point. Other guns keep
  // acquiring enemies. The order uses the usual aim, reload and flight.
  breakIce(i: number, to: Point) {
    return !!this.ice?.intact(to.x, to.z) && this.aimAtPoint(i, to, false);
  }
  fireIncendiary(i: number, to: Point) {
    return !!this.squads[i] && this.shell(this.squads[i]) === 'incendiary' && this.pyres.incendiaryTarget(to) &&
      this.aimAtPoint(i, to, true);
  }
  private aimAtPoint(i: number, to: Point, incendiary: boolean) {
    if(this.orders?.protectedCity)return false;
    const s = this.squads[i];
    if (
      this.state !== 'fight' ||
      !s?.men.length ||
      s.routing > 0 ||
      s.spikeUntil || !this.guns.calibre(s) ||
      this.shell(s) === 'canister'
    )
      return false;
    let best: Man | undefined,
      delay = Infinity;
    for (const p of s.men) {
      if (p.hp <= 0 || !gunArm(p,this.c.companies[i].arm) || !p.ranged || p.moving || p.path.length || dist2(p, p.goal) > 0.01)
        continue;
      const reach = this.gunReach(s,p);
      if (dist2(p, to) > sq(reach) || (!incendiary && !this.cover.clear(p, to, true))) continue;
      const wait = Math.max(p.recovery, p.settle, p.shot);
      if (wait < delay) {
        best = p;
        delay = wait;
      }
    }
    if (!best) return false;
    if (s.fireMode === 'hold') this.setFire(i, 'free');
    this.cancelGroundTarget(s);
    this.release(best);
    s.groundTarget = { x: to.x, z: to.z, crew: best, incendiary };
    return true;
  }
  private interceptOrder(s: Squad, m: Mob) {
    const to = chargePoint(m, s.at);
    const angle = Math.atan2(m.x - s.at.x, s.at.z - m.z);
    return formationAt(to, { ...s.order, angle, station: false }, undefined, s.men.length, this.map);
  }
  private followCharge(s: Squad) {
    const charge = s.charge!;
    const front = lineLimit(this.map, true);
    const target = (s.marked = regroupCharge(charge, s.marked, front, s.at));
    if (!target) {
      s.charge = undefined;
      for (const p of s.men) p.pursuit = undefined;
      this.regroup(s);
      return;
    }
    if (this.time < charge.next) return;
    charge.next = this.time + 0.6;
    const dest = limitOrder(this.map, true, this.interceptOrder(s, target), s.men.length);
    if (dist2(dest, s.order) < sq(6)) return;
    // Refresh the fallback route only when the opposing line has moved
    // appreciably. Avoid issuing a new order or playing a new cue each tick.
    const reserved = new Reservations();
    for (const group of this.squads) if (group !== s) for (const p of group.men) reserved.push(p.goal);
    const plan = this.marchPaths(s, dest, reserved);
    if (!plan) return;
    s.order = dest;
    for (let i = 0; i < s.men.length; i++) {
      const p = s.men[i];
      p.goal = plan.goals[i];
      p.path = p.pursuit ? [] : plan.routes[i];
    }
  }
  mark(i: number, m: Mob) {
    const s = this.squads[i];
    if (this.state !== 'fight' || !s?.men.length || s.routing > 0 || m.health <= 0) return false;
    if (!this.mobs.includes(m) || (m.troop && this.ceasefire)) return false;
    this.pyres.cancel(s.id);
    if (s.steel?.mode === 'charge') this.halt(i);
    this.standDown(s);
    if (mounted(this.c.companies[i].arm)) {
      const front = lineLimit(this.map, true);
      if (m.z < front) return false;
      const charge = chargeGroup(m, this.ceasefire ? this.undeadTargets : this.mobs, front);
      // Use normal formation paths through terrain on the approach. As
      // soon as a rider has an open lane he can close on his own target.
      const dest = this.interceptOrder(s, m);
      if (!this.move(i, dest)) return false;
      charge.next = this.time + 0.6;
      s.charge = charge;
    }
    if (s.fireMode === 'hold') this.setFire(i, 'free');
    this.guns.cancel(s);
    this.cancelGroundTarget(s);
    s.marked = m;
    for (const p of s.men) if (p.target !== m) this.release(p);
    s.firing = s.men.filter((p) => p.target).length;
    return true;
  }
  private standDown(s: Squad) {
    if (!s.steel) return;
    s.steel = undefined;
    for (const p of s.men) {
      p.impetus = 0;
      p.thrust = undefined;
    }
  }
  // Charge is a single formation order. It ends at first contact or at
  // the destination and never turns into unlimited cavalry pursuit.
  orderSteel(ids: number[], mode: 'brace' | 'charge') {
    if (this.state !== 'fight') return 0;
    const files = [...new Set(ids)]
      .map((i) => this.squads[i])
      .filter((s) => s?.men.length && !s.routing && infantry(s) && !s.fleeing);
    if (!files.length) return 0;
    const release = mode === 'brace' && files.every((s) => s.steel?.mode === 'brace');
    let count = 0;
    for (const s of files) {
      if (release) {
        this.standDown(s);
        count++;
        continue;
      }
      if (mode === 'brace') {
        if (s.steel?.mode === 'brace') continue;
        this.halt(s.id);
      } else {
        if ((s.chargeReady ?? 0) > this.time || s.steel?.mode === 'charge' || s.kit.fatigue >= 90) continue;
        const m = footTarget(this, s);
        if (!m || !this.move(s.id, contactOrder(this, s, m))) continue;
        s.marked = m;
        s.chargeReady = this.time + 18 - 4 * studied(this.c, 'drill');
        s.kit.fatigue = Math.min(100, s.kit.fatigue + 8);
      }
      s.steel = { mode, started: this.time, until: mode === 'charge' ? this.time + 10 : Infinity };
      s.volley = s.wait = s.marchUntil = s.firing = 0;
      for (const p of s.men) {
        this.release(p);
        p.impetus = 0;
      }
      this.effects.push({ kind: mode === 'charge' ? 'rally' : 'march', ...s.at, ci: s.id });
      count++;
    }
    return count;
  }
  halt(i: number) {
    const s = this.squads[i];
    if (!s || this.state !== 'fight' || !s.men.length || s.routing > 0) return false;
    s.marked = undefined;
    s.charge = undefined;
    this.standDown(s);
    s.kit.reserve = false;
    const crews = s.men.filter(p => p.gunPost?.detail?.runner === p).map(p => ({ p, post: p.goal }));
    this.guns.cancel(s);
    this.cancelGroundTarget(s);
    delete s.refit;
    this.wardQueue.delete(s.id);
    s.queue.length = 0;
    // Clearing the path alone lets a nearby target pull riders straight
    // back out of line. Hold only for this battle, until ordered to pursue.
    if (mounted(this.c.companies[i].arm)) this.setFire(i, 'hold');
    delete s.rallyHome;
    this.pyres.cancel(s.id, false);
    delete s.parties;
    this.stopLine(s);
    // Halt stops the main line in place. Recall the men still marching
    // out to carriages, including those across a river or in the entry zone.
    if (crews.length) {
      const occupied: Point[] = [...s.men];
      for (const {p, post} of crews) {
        const goal = this.nav.space(dist2(post,s.at) < 26 ** 2 ? post : s.at, occupied);
        const route = this.nav.via(p,goal);
        if (route) {
          p.goal = goal;
          p.path = route;
          occupied.push(goal);
        }
      }
    }
    return true;
  }
  private stopLine(s: Squad) {
    this.leaveHouse(s);
    s.escalade?.release(false);
    const haltedAngle = s.wheel?.angle ?? s.order.angle;
    s.wheel = undefined;
    if (s.order.station && s.men.every((p) => dist2(p, p.goal) < 0.1)) return true;
    s.quickMarch = false;
    s.order = { ...s.order, x: s.at.x, z: s.at.z, angle: haltedAngle, station: undefined, run: false };
    s.marching = s.forming = 0;
    for (const p of s.men) {
      if (p.hp > 0 && p.settle > 0) s.forming++;
      p.goal = { x: p.x, z: p.z };
      p.moving = false;
      p.path.length = 0;
    }
    return true;
  }
  private pickTarget(s: Squad, p: Man, nearOnly: boolean) {
    const arm = p.gun ?? this.c.companies[s.id].arm;
    const close = mounted(arm) ? 5.76 : 4.42;
    const limit = nearOnly ? close : p.reach * p.reach;
    const chosen = s.marked;
    const preferFile = !nearOnly && !mounted(arm) && !battery(arm);
    const wall = preferFile && (s.order.station || s.house) && p.goal.deck ? p.goal.look : undefined;
    const outwardX = wall === undefined ? 0 : Math.sin(wall);
    const outwardZ = wall === undefined ? 0 : -Math.cos(wall);
    const attention = (Math.imul(p.man.id, 0x85ebca6b) ^ Math.imul(p.attacks + 1, 0x9e3779b9)) >>> 0;
    let best: Mob | undefined,
      score = Infinity;
    const crowd = this.c.route ? this.hostiles.near(p, nearOnly ? 2.41 : p.reach) : this.mobs;
    if (!nearOnly && impactRadius(arm) && !chosen && s.priority === 'nearest') {
      const contact = crowd.find((m) => m.health > 0 && dist2(p, m) < close && this.nav.clear(p, m));
      const centre = contact ?? formationTarget(p, crowd, this.cover);
      if (centre) return centre;
    }
    for (const m of crowd) {
      if (m.health <= 0) continue;
      const d = dist2(p, m);
      if (d > limit) continue;
      if (preferFile && !s.order.station && !s.house && d > close && !((p.fireEdges ?? 1) & edgeOf(s, m))) continue;
      // Immediate contact always takes precedence. Share the remaining targets
      // across the line while respecting explicit priority orders.
      const preferred =
        s.priority === 'fast'
          ? m.kind === 'runner'
          : s.priority === 'heavy'
            ? m.kind === 'brute' || m.kind === 'hollow' || m.troop?.role === 'crew'
            : s.priority === 'leaders' &&
              (m.kind === 'captain' ||
                m.kind === 'marshal' ||
                m.troop?.role === 'officer' ||
                m.troop?.role === 'standard');
      const excess = m.claims + 1 - Math.ceil(m.health);
      // A standing order allocates enough men to a threat. An explicit mark
      // concentrates the company on that creature even after it has enough claims.
      if ((d < close || mounted(arm)) && !this.nav.clear(p, m)) continue;
      // Each man attends to a different part of the near rank. Keep a
      // repeatable preference until he fires without consuming the combat RNG.
      const mixed = Math.imul(attention ^ m.id, 0x27d4eb2d);
      // Cover this face of the fort first. Explicit marks and hand-to-hand
      // threats still take priority if the enemy breaks into the courtyard.
      const behindWall = (m.x - p.x) * outwardX + (m.z - p.z) * outwardZ < 0;
      const distance = preferFile
        ? d * (0.79 + (0.42 * ((mixed ^ (mixed >>> 15)) >>> 0)) / 4294967296) + (behindWall ? limit : 0)
        : d;
      const value =
        d < close
          ? d - 1e5
          : m === chosen
            ? -1e4
            : m.troop?.unit.retreat
              ? d + 1e4
              : preferred && excess <= 0
                ? distance - (m.troop?.role === 'crew' ? limit + 100 : 1800)
                : distance + Math.max(0, excess) * (preferFile ? 84 : 52);
      // Both sides use the movement corridor in contact. A high mound that
      // hides a distant target must not prevent a man answering an attack.
      if (value < score && (d < close || this.cover.clear(p, m, !!impactRadius(arm)))) {
        score = value;
        best = m;
      }
    }
    return best;
  }
  // Fix a sector for one traverse. The next pass starts at the opposite
  // edge and can follow a line that has advanced since the last burst.
  private openSweep(p: Man, anchor: Mob) {
    const bearing = Math.atan2(anchor.x - p.x, p.z - anchor.z);
    const range = Math.sqrt(dist2(p, anchor));
    let left = 0, right = 0;
    for (const m of this.c.route ? this.hostiles.near(p, p.reach) : this.mobs) {
      if (m.health <= 0 || dist2(m, p) > p.reach ** 2 || dist2(anchor, m) > 12 ** 2) continue;
      const a = Math.atan2(m.x - p.x, p.z - m.z) - bearing;
      const offset = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(offset) > 0.48) continue;
      left = Math.min(left, offset);
      right = Math.max(right, offset);
    }
    const direction = p.sweep?.direction ?? (p.man.id % 2 ? 1 : -1);
    p.sweep = {
      centre: bearing + (left + right) / 2,
      width: clamp((right - left) / 2 + 0.015, 0.055, 0.24),
      range: Math.min(p.reach, range + 1),
      step: (p.sweep ? -2 : -3) * direction, direction, until: this.time + 5,
    };
  }
  private sweepPoint(p: Man) {
    const sweep = p.sweep!;
    const angle = sweep.centre + sweep.width * sweep.step / 3;
    return { x: p.x + Math.sin(angle) * sweep.range, z: p.z - Math.cos(angle) * sweep.range };
  }
  private advanceSweep(p: Man) {
    const sweep = p.sweep!;
    sweep.step += sweep.direction;
    if (Math.abs(sweep.step) > 3) sweep.direction *= -1;
    p.aim = 0;
  }
  private fire(s: Squad, p: Man, z: Mob | Point, close: boolean, veil = 0, thrust?: Thrust) {
    const co = this.c.companies[s.id];
    if (!mounted(co.arm) || !p.moving) p.face = Math.atan2(z.x - p.x, p.z - z.z);
    s.engagedUntil = this.time + Math.max(4, s.cycle);
    if (!thrust) p.shot = close ? 0.26 : co.arm === 'gatling' ? 0.15 : 0.37;
    p.combat = close;
    if (!thrust) p.stroke = close ? 0.44 : 0;
    if (close && mounted(co.arm)) p.closeVariant = 1 - ((p.closeVariant ?? p.man.id) & 1);
    const power = attackPower(this.c, s, p, close, this.rng(), z);
    if (close && 'kind' in z) {
      if (this.duty) s.kit.engage();
      const momentum = mounted(co.arm) ? (p.gallop ?? 0) : 0;
      if (mounted(co.arm)) this.effects.push({ kind: 'clash', silent: !z.troop, x: p.x, z: p.z, ci: s.id });
      const rush =
        momentum * (!z.troop ? 1 : z.troop.unit.retreat ? 0.93 : co.arm === 'cuirassier' ? 0.52 : 0.31);
      const impact = thrust ? thrust.momentum * 1.18 + thrust.guard : 0;
      if (thrust && impact > 0.25) {
        this.effects.push({ kind: 'clash', silent: !z.troop, x: z.x, z: z.z, ci: s.id });
        if (z.troop && !z.troop.unit.retreat) z.troop.unit.shock += impact * 0.36;
        z.attack = Math.max(z.attack, 0.16 + impact * 0.21);
      }
      const force = contactPower(this.c, s, p, power, impact, rush, p.moving);
      this.meleeHit(z, force, p);
      if (thrust && thrust.momentum >= 0.66 && z.health <= 0) {
        const next = secondContact(this, p, thrust, this.localMobs(p));
        if (next) this.meleeHit(next, force * 0.42, p);
      }
      if (rush > 0.62 && !z.troop && z.health <= 0) {
        // A breakthrough carries the blow straight ahead, never sideways
        // into a bystander or through a still-standing first defender.
        const next = secondContact(this, p, { angle: p.bearing ?? p.face, foe: z }, this.localMobs(p));
        if (next && !next.troop) this.meleeHit(next, power * rush * 0.93, p, p.face);
        if (p.pursuit && !s.marked) {
          const d = 3.94,
            angle = p.bearing ?? p.face;
          const point = {
            x: p.x + d * Math.sin(angle),
            z: p.z - d * Math.cos(angle),
            until: this.time + 0.76,
          };
          if (dist2(point, p.goal) < sq(s.reach) && this.nav.clear(p, point) && this.nav.clear(point, p.goal))
            p.runout = point;
        }
      }
      return;
    }
    const front = s.order.station || s.house ? p.goal.look ?? s.order.angle : s.order.angle;
    const facing = (z.x - p.x) * Math.sin(front) - (z.z - p.z) * Math.cos(front);
    const massed = s.fireMode === 'volley';
    const size = impactRadius(p.gun ?? co.arm);
    const shell = size ? this.shell(s) : undefined;
    const powerAtMuzzle = p.gun ? specialistArms[p.gun].power * (1 + .09 * p.xp) : projectilePower(this.c, s, power);
    const shot = launch(
      this.map,
      p,
      z,
      powerAtMuzzle,
      p.gun ? .81 - veil * .55 - .23 * dist2(z,p) / sq(p.reach) : shotAccuracy(this.c, s, p, dist2(z, p), p.reach || s.reach, facing, veil, p.moving),
      this.rng,
      size,
      shell,
    );
    if ('kind' in z) shot.claim = z;
    this.projectiles.push(shot);
    if (shell === 'canister') {
      const group = (shot.group = { counted: false });
      for (let i = 1; i < 9; i++) {
        const piece = launch(this.map, p, z, powerAtMuzzle, 1, this.rng, size, shell, i);
        piece.group = group;
        this.projectiles.push(piece);
      }
    }
    if (massed && this.c.route && !battery(co.arm) && s.baseReach === undefined) {
      if ((s.signal ?? 0) <= this.time) s.signal = this.time + Math.max(0.7, s.cycle * 0.91);
    }
    s.shots++;
    if (this.duty) {
      s.kit.fire();
      this.duty.air.cloud(p, !!size);
    }
    p.attacks++;
    // The existing claim follows the shot until it lands.
    p.target = undefined;
    p.aim = 0;
    p.recovery =
      (p.gun ? this.guns.reload(p.gun) : s.cycle) *
      p.cadence *
      (this.c.route
        ? massed
          ? 0.96 + 0.045 * this.rng()
          : 0.92 + 0.14 * this.rng()
        : 0.81 + 0.16 * this.rng()) *
      (p.man.trait === 'tireless' ? 0.92 : 1) *
      (scar(p.man, 'arm') ? 1.06 : 1);
    if (co.arm === 'gatling') {
      // The crank indexes one chamber per round. Keep its phase when
      // changing targets or pausing fire instead of restarting a reload.
      p.recovery = Math.max(.16, p.recovery);
      p.rotary = { start: this.time, interval: p.recovery, index: ((p.rotary?.index ?? -1) + 1) % 7 };
    }
    p.reloadSpan = p.recovery;
    this.combatNoise(p);
    if (size) this.blight?.unrest.gunfire(p);
    this.effects.push({
      kind: 'shot',
      actorId: p.man.id,
      lift: p.lift,
      x: p.x,
      z: p.z,
      angle: p.face,
      to: shot.end,
      ci: s.id,
      calibre: p.gun,
      size,
    });
  }
  private clearBlast(at: Point, splash: number) {
    this.combatNoise(at);
    // Only the small impact crater consumes remains. The surrounding
    // shock still reaches troops and stretcher crews at the full radius.
    const r = Math.min(0.85, splash * 0.2);
    const inside = (p: Corpse) => !p.patient && dist2(at, p) <= r * r;
    // A body can already have left its patch for the rising animation.
    // Cancel that pending rise too, even if there is no mesh in the archive.
    for (let i = this.restless.length - 1; i >= 0; i--)
      if (inside(this.restless[i].from)) this.restless.splice(i, 1);
    for (const p of this.surface.pending) if (inside(p)) this.surface.pending.delete(p);
    this.pyres.blast(at, r);
  }
  private fracture({ x, z }: Point, size: number, friendly: boolean) {
    if (!this.ice?.intact(x, z)) return;
    return this.ice.fracture(x, z, size, cut => {
      const inside = (p: Point) => dist2(p, cut) < sq(cut.radius + iceRim);
      const live = (p: Man) => p.hp > 0 && !p.fled && inside(p);
      if (friendly ? this.men.some(live) || this.allies.some(live)
        : this.mobs.some(m => m.troop && m.health > 0 && inside(m))) return true;
      if (this.bearers.positions.near(cut, cut.radius + 2).some(p =>
        p.hp > 0 && ('soldier' in p.carrier) !== friendly && (inside(p) || inside(p.carrier)))) return true;
      const patient = (p: Corpse) => p.patient && (p.patient !== 'rival') === friendly && inside(p);
      return this.corpses.some(patient) || [...this.surface.pending].some(patient);
    });
  }
  private splitIce(hole: IceHole, owner?: Man) {
    this.nav.cut(hole);
    this.approach?.cut(hole);
    for (const w of this.wings) w.reroute(this.nav);
    this.withdrawing = new WeakMap();
    // The same footprint that cannot step over a crack loses its
    // footing when a new break opens directly under it.
    const cuts = [hole, ...(hole.joins ?? [])];
    const inside = (p: Point) => cuts.some(cut => dist2(p, cut) < sq(cut.radius + iceRim));
    for (const body of this.surface.pending)
      if (body.patient === 'revival' && inside(body)) this.hospital?.withdraw(body);
    for (const body of this.corpses)
      if (body.patient === 'revival' && inside(body)) this.hospital?.withdraw(body);
    for (const cut of cuts) {
      this.surface.submerge(cut, cut.radius + iceRim);
      this.pyres.submerge(cut, cut.radius + iceRim);
    }
    for (let i = this.corpses.length - 1; i >= 0; i--) if (inside(this.corpses[i])) this.corpses.splice(i, 1);
    for (let i = this.restless.length - 1; i >= 0; i--)
      if (inside(this.restless[i].from)) this.restless.splice(i, 1);
    let gone = 0;
    for (const m of this.mobs) {
      if (m.health <= 0) continue;
      if (inside(m)) {
        this.damageMob(m, m.health, owner, !owner);
        gone++;
        continue;
      }
      if (m.passage) m.passage = undefined;
    }
    for (const s of this.squads) {
      // Leave unaffected lines and their firing cycles completely alone.
      const reserved: Point[] = [];
      const paths: Point[][] = [];
      for (const p of s.men) {
        if (p.hp <= 0) continue;
        if (inside(p)) {
          const shore = this.nav.space({ x: p.x, z: p.z });
          p.x = shore.x;
          p.z = shore.z;
          this.hurtMan(p, 1e6);
          continue;
        }
        // The navigation grid allows a wider safety margin than the
        // casualty radius. Step survivors on that rim back onto solid ice
        // before asking the pathfinder to leave a newly blocked cell.
        if (this.nav.solid(p) && this.ice?.open(p.x, p.z, 1.1)) {
          const edge = this.nav.space(p, undefined, q => {
            const n = Math.ceil(Math.sqrt(dist2(p, q)) * 10);
            for (let i = 1; i <= n; i++)
              if (this.ice!.open(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n, iceRim)) return false;
            return true;
          });
          p.x = edge.x;
          p.z = edge.z;
        }
        if (s.routing) {
          p.path = escapeRoute(this.nav, p, false, p.man.id, p.x - s.at.x) ?? [];
          continue;
        }
        let prev: Point = p;
        let blocked = false;
        for (const next of p.path) {
          if (!this.nav.clear(prev, next)) {
            blocked = true;
            break;
          }
          prev = next;
        }
        if (!blocked && this.nav.clear(prev, p.goal)) {
          reserved.push(p.goal);
          continue;
        }
        const goal = this.nav.space(p.goal, reserved);
        reserved.push(goal);
        const route = this.nav.formationRoute(p, goal, paths);
        if (route?.length) paths.push(route);
        p.goal = route ? { ...p.goal, ...goal } : { x: p.x, z: p.z };
        p.path = route ?? [];
        p.pursuit = undefined;
      }
    }
    if (!this.ice || this.ice.holes.length === 1 || gone >= 8)
      this.message(gone ? 'Ice broken · ' + gone + ' swept under' : 'Ice broken · Companies will go around');
    return gone;
  }
  private ballContact(shot: Projectile, hit: Mob | undefined) {
    const ball = shot.ball!,
      p = shot.owner,
      s = this.squads[p.man.company];
    const angle = Math.atan2(shot.end.x - shot.from.x, shot.from.z - shot.end.z);
    const mark = () => {
      if (!ball.counted) {
        s.hits++;
        p.hits++;
        ball.counted = true;
      }
    };
    if (hit) {
      mark();
      ball.touched.add(hit.id);
      if (shot.shell === 'incendiary') this.igniteZombie(hit, p);
      this.damageMob(hit, shot.power * ball.energy, p, false, angle);
      if (bursts(shot.shell)) shot.t = 1;
      else ball.energy *= hit.kind === 'brute' || hit.kind === 'marshal' ? 0.34 : 0.78;
      // Continue on the original arc. Nobody can be hit by the same ball twice.
      if (ball.energy < 0.15) return false;
    }
    if (shot.t < 1) return true;
    const incendiary = shot.shell === 'incendiary';
    this.engineering.bombard(shot,shot.size! * (bursts(shot.shell) ? .95 : .38),shot.power * ball.energy);
    if (shot.deflected && !incendiary) {
      this.effects.push({ kind: 'miss', x: shot.x, z: shot.z, obstacleY: shot.y });
      return false;
    }
    const burst = bursts(shot.shell);
    const impact = shot.size! * Math.sqrt(ball.energy) * (ball.skips ? 0.45 : 1);
    const radius = impact * (burst ? burstScale(shot.shell) : 0.42);
    const hole = this.fracture(shot, impact, true);
    const wet = hole || this.ice?.open(shot.x, shot.z) || water(shot.x, shot.z, this.map);
    if (hole && this.splitIce(hole, p)) mark();
    this.effects.push({
      kind: wet ? 'splash' : burst ? 'burst' : 'bounce',
      x: shot.x,
      z: shot.z,
      ci: s.id,
      angle,
      size: radius,
    });
    if (wet) {
      if(!shot.deflected && this.orders?.actionPlan?.fleet?.hit(shot,radius,shot.power*ball.energy,true))mark();
      return false;
    }
    if (!this.ceasefire && (!shot.deflected || incendiary))
      this.rivalCamp?.bombard(this, shot, radius, shot.power * ball.energy * (burst ? 7.2 : 5.5));
    if (incendiary) {
      this.combatNoise(shot);
      this.pyres.ignite(shot, radius, p);
    } else if (burst) this.clearBlast(shot, radius);
    if (!burst && this.surface.pile(shot.x, shot.z) > 0.32) ball.energy *= 0.47;
    if (!this.ceasefire) this.bearers.burst(shot, radius, shot.power * ball.energy * 0.43, 0.055 / 0.43);
    for (const other of this.c.route ? this.hostiles.near(shot, radius) : this.mobs) {
      if (other.health <= 0 || ball.touched.has(other.id)) continue;
      const d = dist2(shot, other);
      if (d >= sq(radius) || !this.cover.clear(shot, other)) continue;
      mark();
      ball.touched.add(other.id);
      if (incendiary && d <= sq(this.pyres.ignitionRadius(radius))) this.igniteZombie(other, p);
      const force = shot.power * ball.energy * (0.055 + 0.43 * (1 - Math.sqrt(d) / radius));
      this.damageMob(
        other,
        force,
        p,
        false,
        force > 1.65 ? Math.atan2(other.x - shot.x, shot.z - other.z) : undefined,
      );
    }
    return this.surface.pile(shot.x, shot.z) < 0.24 && rebound(shot, this.map);
  }
  private advanceShots(dt: number) {
    let n = 0;
    for (const shot of this.projectiles) {
      const contact = advance(
        shot,
        dt,
        this.map,
        this.c.route ? this.hostiles.along(shot, dt) : this.mobs,
        this.cover,
        false,
        this.ceasefire ? [] : this.bearers.positions.along(shot, dt),
      );
      const incidental = contact && 'carrier' in contact;
      const hit = incidental ? undefined : contact;
      if (incidental) {
        if (!shot.ball || !bursts(shot.shell))
          this.bearers.hit(
            contact,
            shot.power * (shot.ball?.energy ?? 1),
            Math.atan2(shot.end.x - shot.from.x, shot.from.z - shot.end.z),
          );
        shot.t = 1;
      }
      if (shot.ball ? this.ballContact(shot, hit) : shot.t < 1) {
        this.projectiles[n++] = shot;
        continue;
      }
      const original = shot.claim;
      if (original) original.claims = Math.max(0, original.claims - 1);
      if (shot.ball || incidental) continue;
      if (!hit) {
        this.effects.push({
          kind: 'miss',
          x: shot.x,
          z: shot.z,
          obstacleY: shot.deflected ? shot.y : undefined,
        });
        continue;
      }
      const p = shot.owner;
      const s = this.squads[p.man.company];
      if (!shot.group?.counted) {
        s.hits++;
        p.hits++;
        if (shot.group) shot.group.counted = true;
      }
      const angle = Math.atan2(shot.end.x - shot.from.x, shot.from.z - shot.end.z);
      shot.power *= 1 - this.surface.horseCover(shot.from, hit);
      this.damageMob(hit, shot.power * smallArmsExposure(hit), p, false, undefined, angle);
      const arm = arms[this.c.companies[s.id].arm];
      if (arm.power > 1.4 && !shot.group) {
        let splash = 0;
        for (const other of this.c.route ? this.hostiles.near(hit, 2.15) : this.mobs)
          if (other !== hit && other.health > 0 && dist2(hit, other) < sq(arm.power > 1.7 ? 2.15 : 1.72)) {
            this.damageMob(other, shot.power * 0.45, p);
            if (++splash === 3) break;
          }
      }
    }
    this.projectiles.length = n;
  }
  private meleeUntil = 0;
  holdFile(p: Man, duration: number) {
    p.holdingUntil = this.time + duration;
    this.meleeUntil = Math.max(this.meleeUntil, p.holdingUntil);
  }

  // Share the contact rule with allied wings. A rider can run through
  // a gap opened by a kill, but never through a surviving defender.
  meleeStep(p: Man, dx: number, dz: number, rider: boolean) {
    if (!this.mobs.length || (!dx && !dz)) return 1;
    let fraction = 1;
    for (const m of this.c.route ? this.hostiles.near(p, 2.3) : this.localMobs(p)) {
      if (m.health <= 0 || Math.abs(m.x - p.x) > 2.3 || Math.abs(m.z - p.z) > 2.3) continue;
      fraction = Math.min(fraction, contactFraction(p, dx, dz, m, meleeGap(rider, m)));
      if (!fraction) break;
    }
    // Keep the supporting ranks behind a fighting file. A blocked
    // follower passes pressure backwards only along the same march.
    if (fraction && this.meleeUntil > this.time) {
      for (const q of this.c.route ? this.friends.near(p, 2.4) : this.men) {
        if (q === p || q.hp <= 0) continue;
        if ((q.holdingUntil ?? 0) <= this.time) {
          if (!q.pinned || (q.goal.x - q.x) * dx + (q.goal.z - q.z) * dz <= 0) continue;
        }
        fraction = Math.min(fraction, contactFraction(p, dx, dz, q, meleeGap(rider, q) + 0.1));
      }
    }
    return fraction;
  }
  // Ease off behind men filing through the same gap. Keep a small minimum
  // pace so two crossing files can never stop one another indefinitely.
  private interval(p: Man, dx: number, dz: number) {
    const len = Math.hypot(dx, dz);
    if (len < 0.45) return 1;
    let factor = 1;
    for (const other of this.c.route ? this.friends.near(p, 3) : this.men) {
      if (!other.moving || other === p || other.hp <= 0) continue;
      const x = other.x - p.x,
        z = other.z - p.z;
      if (x * x + z * z >= 1.06) continue;
      const ahead = (x * dx + z * dz) / len;
      if (ahead <= 0.03 || Math.abs(x * dz - z * dx) > 0.67 * len) continue;
      const target = other.path[0] ?? other.goal;
      if ((target.x - other.x) * dx + (target.z - other.z) * dz <= 0) continue;
      factor = Math.min(factor, clamp((ahead - 0.27) * 1.55, 0.23, 1));
    }
    return factor;
  }
  // Automatic pursuit is local. A directed charge follows the marked group.
  // Keep separate counts from projectile reservations so riders spread
  // across a broken rank without stealing infantry targets.
  private chasers = new Map<Mob, number>();
  private ride(p: Man, s: Squad, reach: number): Point {
    if ((p.path.length && !s.charge) || s.refit || s.queue.length || s.routing > 0 || s.fireMode === 'hold') {
      p.pursuit = undefined;
      p.runout = undefined;
      return p.path[0] ?? p.goal;
    }
    const front = lineLimit(this.map, true);
    const limit = sq(reach);
    const eligible = (m: Mob) =>
      m.health > 0 &&
      m.z >= front &&
      dist2(p.goal, m) <= limit &&
      dist2(p, m) <= limit &&
      this.nav.clear(p, m) &&
      this.nav.clear(p.goal, m) &&
      (m.troop?.unit.retreat || this.cover.clear(p, m));
    if (s.charge && s.marked) {
      const prior = p.pursuit;
      if (prior && (prior.health <= 0 || prior.z < front || !this.nav.clear(p, prior))) p.pursuit = undefined;
      if (this.clock % 4 === p.man.id % 4 || (!p.pursuit && !p.path.length))
        p.pursuit = chargeTarget(p, s.charge, s.marked, this.chasers, this.nav);
      if (p.pursuit) p.path.length = 0;
      else if (p.path.length) return p.path[0];
    } else {
      if (p.pursuit && !eligible(p.pursuit)) p.pursuit = undefined;
      if (this.clock % 4 === p.man.id % 4 && dist2(p, p.goal) <= limit) {
        let best: Mob | undefined,
          score = Infinity;
        for (const m of this.c.route ? this.hostiles.near(p, reach) : this.mobs) {
          if (!m.troop?.unit.retreat) continue;
          const weight = dist2(p, m) + (this.chasers.get(m) ?? 0) * 28 - (p.pursuit === m ? 6 : 0);
          if (weight >= score || !eligible(m)) continue;
          score = weight;
          best = m;
        }
        if (best) p.pursuit = best;
        else if (!p.pursuit || (this.chasers.get(p.pursuit) ?? 0) > 0) {
          let choice: Mob | undefined;
          for (const m of this.c.route ? this.hostiles.near(p, reach) : this.mobs) {
            const weight = dist2(p, m) + (this.chasers.get(m) ?? 0) * 38 - (p.pursuit === m ? 8 : 0);
            if (weight >= score || !eligible(m)) continue;
            choice = m;
            score = weight;
          }
          if (choice) p.pursuit = choice;
        }
      }
    }
    if (p.runout) {
      const to = p.runout;
      if (
        !s.marked &&
        !p.pursuit?.troop?.unit.retreat &&
        to.until > this.time &&
        dist2(p, to) > 0.08 &&
        dist2(to, p.goal) <= limit &&
        this.nav.clear(p, to)
      )
        return to;
      p.runout = undefined;
    }
    const m = p.pursuit;
    if (!m) {
      if (!this.nav.clear(p, p.goal)) {
        const via = this.nav.via(p, p.goal);
        if (!via) return p;
        p.path = via;
      }
      return p.path[0] ?? p.goal;
    }
    this.chasers.set(m, (this.chasers.get(m) ?? 0) + 1);
    const d = dist2(p, m);
    if (!m.troop?.unit.retreat) return d < sq(1.7) ? p : m;
    // Intercept across the flank, then keep pace beside the fleeing file.
    const v = Math.hypot(m.vx, m.vz);
    if (v > 0.5) {
      const lead = Math.min(4.4, Math.sqrt(d) * 0.31) - 0.72,
        side = p.man.id % 2 ? 0.81 : -0.81;
      const point = { x: m.x + (m.vx * lead + m.vz * side) / v, z: m.z + (m.vz * lead - m.vx * side) / v };
      if (
        point.z >= front &&
        Math.abs(point.x) <= this.nav.bounds.right &&
        (s.charge || dist2(point, p.goal) <= limit) &&
        this.nav.clear(p, point) &&
        this.nav.clear(point, m)
      )
        return point;
    }
    return d < sq(1.42) ? p : m;
  }
  private updateSquad(s: Squad, dt: number) {
    if (!s.men.length) return;
    const { c } = this;
    const co = c.companies[s.id];
    if (s.charge) this.followCharge(s);
    else if (s.marked && s.marked.health <= 0) s.marked = undefined;
    if (s.bombard && !this.guns.calibre(s)) this.cancelGroundTarget(s);
    if (
      s.groundTarget &&
      (s.groundTarget.crew.hp <= 0 ||
        !s.men.includes(s.groundTarget.crew) ||
        (!s.groundTarget.incendiary && !this.ice?.intact(s.groundTarget.x, s.groundTarget.z)))
    )
      this.cancelGroundTarget(s);
    const prior = s.men.length;
    let kept = 0;
    for (const p of s.men) if (p.hp > 0) s.men[kept++] = p;
    s.men.length = kept;
    if(s.house && (s.routing || !s.men.length || this.pyres.buildings.burning.has(s.house))){
      if(s.men.length && !s.routing)this.message(ranks[s.id]+' Company · Get out of the burning house!',true);
      this.leaveHouse(s);
    }
    s.escalade?.run();
    if (s.order.station) {
      if (s.men.length < prior) this.fillPosts(s);
      this.relieve(s);
    }
    if (!s.men.length) {
      s.morale = s.ready = s.firing = s.cool = 0;
      s.officer = false;
      s.support = s.medics = s.drums = s.fifes = 0;
      s.sources.length = s.flags.length = 0;
      this.wardQueue.delete(s.id);
      delete s.refit;
      this.message(co.name + ' has fallen', true);
      return;
    }
    if (
      s.queue.length &&
      s.routing <= 0 &&
      (!s.refit || dist2(s.refit.tent, s.order) > 0.0001) &&
      s.men.every((p) => dist2(p, p.goal) < 0.1)
    ) {
      if (!this.move(s.id, s.queue.shift()!, true, true)) delete s.refit;
    }
    if (this.clock % 4 === 0 || this.commandChanged)
      squadStats(c, s, this.plan.weather, this.squads, this.parties);
    s.surge = Math.max(0, s.surge - dt);
    s.focus = Math.max(0, s.focus - dt);
    if (s.volley > 0 && s.volley <= dt) s.volleyCount = (s.volleyCount ?? 0) + 1;
    s.volley = Math.max(0, s.volley - dt);
    if (s.routing > 0) {
      if (this.campLost) s.fleeing = true;
      if (s.fleeing) {
        let staying = 0;
        for (const p of s.men) {
          if (!p.path.length) {
            // Leave the active fight, keeping this survivor on the campaign roll.
            this.release(p);
            p.hp = 0;
            p.fled = true;
            this.fled++;
          } else s.men[staying++] = p;
        }
        s.men.length = staying;
        if (!staying) {
          this.message(ranks[s.id] + ' left the field', true);
          s.marching = s.forming = s.firing = s.ready = 0;
          return;
        }
      } else if (s.routing <= dt) {
        if (this.rng() < this.rallyChance(s)) {
          const order = this.rallyCompany(s);
          if (order) this.message(ranks[s.id] + ' rallied · ' + order, true);
          this.effects.push({ kind: 'rally', ...s.at, ci: s.id });
        } else {
          s.attempts = (s.attempts ?? 0) + 1;
          s.routing = 2.5;
        }
      } else s.routing -= dt;
    }
    const routing = s.routing > 0;
    if (s.steel && (routing || s.steel.until <= this.time)) {
      if (!routing && s.steel.mode === 'charge') this.halt(s.id);
      else this.standDown(s);
    }
    const rushing = s.steel?.mode === 'charge';
    let contact = false;
    const glow = lit(c, s.at);
    let mx = 0,
      mz = 0,
      pressure = 0;
    let fusiliers = 0;
    const ranked = !s.order.station && !s.house && !battery(co.arm) && !mounted(co.arm);
    if (ranked) {
      const cycle =
        s.fireMode === 'volley' ? (s.volleyCount ?? 0) : Math.floor(this.time / Math.max(1, s.cycle));
      if (!s.threats || this.clock % 4 === s.id % 4 || s.edgeCos !== Math.cos(s.order.angle))
        s.threats = threatenedEdges(s, this.mobs, c.route && !this.ceasefire ? this.hostiles : undefined);
      fusiliers = firingRanks(s, firingDepthForOrder(c, s), cycle, s.threats);
    } else {
      for (const p of s.men) if (p.ranged) fusiliers++;
    }
    const rifle = c.route && !battery(co.arm) && !mounted(co.arm) && s.baseReach === undefined;
    if (
      !routing &&
      !s.steel &&
      s.fireMode === 'volley' &&
      !s.volley &&
      (s.signal ?? 0) <= this.time
    ) {
      // The signal opens a single short window to all eligible men. An
      // isolated straggler cannot start another volley while the line reloads.
      const ready = s.ready >= Math.ceil(fusiliers * 0.75);
      // The near edge of a wide line may have a shot well before the centre.
      const inReach =
        s.ready > 0 &&
        (rifle
          ? s.men.some((p) => {
              if (!p.ranged || (ranked && p.rearRank) || p.recovery || p.settle) return false;
              return this.hostiles.some(p, p.reach,
                (m) =>
                  m.health > 0 &&
                  dist2(m, p) <= sq(p.reach) &&
                  (!ranked || !!((p.fireEdges ?? 1) & edgeOf(s, m))),
              );
            })
          : this.mobs.some((m) => m.health > 0 && dist2(m, s.at) < sq(s.reach)));
      s.wait = inReach ? s.wait + dt : 0;
      if (inReach && (ready || s.wait > 1.4)) {
        s.volley = rifle ? 1.35 : 0.65;
        s.wait = 0;
      }
    }
    s.marching = s.forming = s.ready = s.firing = s.cool = 0;
    const quickHalt = hasPerk(co, 'pursuit') ? (benefit.pursuit * intensity(co, 'pursuit')) / 100 : 0;
    const haltTime = (battery(co.arm) ? 1.55 : co.arm === 'light' ? 0.54 : 0.9) * (1 - quickHalt);
    const air = this.duty?.air;
    const rider = mounted(co.arm);
    const foot = !rider && !battery(co.arm) && !routing && !s.refit;
    const mobile = foot && !s.steel && s.fireMode === 'free' && (!this.duty || s.kit.ammo > 0);
    // An active sighting slows the entire company together, including
    // officers and musicians. No second area search for every soldier.
    s.fightingMarch = mobile && (s.marchUntil ?? 0) > this.time && this.mobs.length > 0;
    // Firing on the march is one slowdown. Let disrupted files regroup
    // promptly, even when the move points toward a nearby enemy.
    const disrupted = s.kit.flank > 0 || s.kit.rear > 0 || s.kit.cohesion < 32;
    const minimumPace = foot && disrupted ? 0.65 : s.order.station && !routing ? 0.31 : 0;
    const contactPace = rushing
      ? 1 + 0.38 * clamp((this.time - s.steel!.started) / 1.4, 0, 1)
      : s.fightingMarch
        ? disrupted
          ? 0.9
          : march.pace
        : 1;
    const guides =
      this.issue.detail === 'guides' &&
      !s.fightingMarch &&
      !s.routing &&
      !s.firing &&
      (s.engagedUntil ?? 0) <= this.time &&
      activeRank(c, 'guides');
    const running = !!s.order.run && !routing && !s.refit && !rushing && !battery(co.arm);
    const speed =
      movement(c, s) *
      (guides ? 1 + guideBonus(guides) / 100 : 1) *
      this.issue.pace *
      s.kit.pace *
      contactPace;
    let wheel = s.wheel;
    const segments = wheel?.lengths.length ?? 0;
    if (
      wheel &&
      (!foot ||
        wheel.count !== s.men.length ||
        wheel.nav !== this.nav ||
        wheel.revision !== this.nav.revision ||
        s.men.some((p) => !p.awayFromFile && p.path.length !== segments - 1))
    ) {
      wheel = s.wheel = undefined;
    }
    let fraction = 0;
    if (wheel) {
      // Pace the rank together, including slope and surface penalties.
      let rate = 1.3;
      for (const p of s.men) {
        const dest = p.path[0] ?? p.goal;
        const terrain =
          pace(p.x, p.z, this.map) *
          (air?.stride(p, false) ?? 1) *
          (c.route ? this.surface.stride(p, dest.x - p.x, dest.z - p.z) : 1);
        rate = Math.min(rate, terrain * (scar(p.man, 'limp') ? 0.93 : 1));
      }
      fraction = advanceWheel(wheel, speed * rate * dt);
      if (!wheel.lengths.length) s.wheel = undefined;
    }
    for (const p of s.men) {
      p.shot = Math.max(0, p.shot - dt);
      if (p.stroke) p.stroke = Math.max(0, p.stroke - dt);
      p.hit = Math.max(0, p.hit - dt);
      p.safeFor += dt;
      if (
        p.hp < p.max &&
        p.safeFor > 2 &&
        (this.nearWard(p) || (s.refit && this.resting(s) && dist2(p, p.goal) < 2.25))
      )
        p.hp = Math.min(
          p.max,
          p.hp +
            p.max *
              dt *
              (0.08 +
                0.01 * activeRank(c, 'dispensary') +
                0.02 * wardPower(c) +
                0.012 * activeRank(c, 'surgeons')),
        );
      if (p.hp < p.max && p.safeFor > 2 && s.position)
        p.hp = Math.min(p.max, p.hp + stationBonus(s.position).recovery * dt);
      if (p.hp < p.max && p.safeFor > benefit.rest && hasPerk(co, 'camp'))
        p.hp = Math.min(p.max, p.hp + dt * (benefit.camp * intensity(co, 'camp')));
      if (
        p.hp < p.max &&
        p.safeFor > 3 &&
        c.works.some((w) => w.kind === 'aid' && w.life > 0 && dist2(w, p) <= 64)
      )
        p.hp = Math.min(
          p.max,
          p.hp + dt * (0.16 + (standing(c, 'ward') ? 0.045 * wardPower(c) : 0) + 0.035 * s.medics),
        );
      if (s.escalade?.advance(p,dt)){
        this.release(p);
        mx+=p.x;
        mz+=p.z;
        s.marching++;
        continue;
      }
      const party = assignment(s, p);
      const escort = escortPost(s.fallenColours, p) ?? escortPost(party, p);
      const inStep = wheel && !escort && !p.awayFromFile && !party && s.fallenColours?.runner !== p;
      while (!inStep && p.path.length && dist2(p, p.path[0]) < 0.012) p.path.shift();
      const fetching =
        s.fallenColours?.runner === p
          ? s.fallenColours
          : !routing && party?.runner === p
            ? party.drop
            : !routing ? escort : undefined;
      const next =
        (p.gunPost ? this.guns.destination(p) : undefined) ?? fetching ??
        (rider ? this.ride(p, s, s.reach + (s.surge ? 3 : 0)) : (p.path[0] ?? p.torchPost ?? p.goal));
      // Detached runners stay detached on the way home, even after
      // their objective disappears or another company picks it up.
      if (fetching || p.gunPost || p.torchPost || p.pursuit) p.awayFromFile = true;
      else if (p.awayFromFile && dist2(p, p.goal) < 0.36) delete p.awayFromFile;
      const wasMoving = p.moving;
      p.pinned = false;
      if (rider) p.press = encirclement(p, this.localMobs(p), this.nav);
      const dx = next.x - p.x,
        dz = next.z - p.z;

      p.moving = inStep ? true : dx * dx + dz * dz > 0.006 && (!routing || !!p.path.length);
      if (p.moving) {
        const step = inStep
          ? fraction
          : Math.min(
              1,
              ((p.gun ? Math.min(speed, paceOf(p.gun)) : speed) *
                dt *
                (rider
                  ? s.charge || p.pursuit || routing || s.refit
                    ? 1
                    : running
                      ? 1.06
                      : 0.74
                  : running
                    ? 1.36
                    : 1) *
                Math.max(minimumPace, this.interval(p, dx, dz)) *
                pace(p.x, p.z, this.map) *
                (air?.stride(p, mounted(co.arm)) ?? 1) *
                (c.route ? this.surface.stride(p, dx, dz) : 1) *
                (rider ? 1 - 0.88 * (p.press ?? 0) : 1) *
                (p.pursuit?.troop?.unit.retreat ? 1.25 : rider && (s.charge || p.pursuit) ? 1.13 : 1) *
                (p.pursuit && hasPerk(co, 'pursuit')
                  ? 1 + (benefit.ride * intensity(co, 'pursuit')) / 100
                  : 1) *
                (p.man.trait === 'swift' ? 1.18 : 1) *
                (scar(p.man, 'limp') ? 0.93 : 1) *
                (routing ? 1.45 : 1)) /
                Math.hypot(dx, dz),
            );
        const length = Math.hypot(dx, dz) * step;
        const deflect =
          routing || (rider && p.pursuit)
            ? spreadStep(
                this.nav,
                p,
                next,
                this.c.route ? this.friends.near(p, 2) : this.men,
                p.man.id,
                rider ? 1.48 : 1.01,
                length,
                aliveMan,
              )
            : undefined;
        let sx = deflect ? deflect.x - p.x : dx * step;
        let sz = deflect ? deflect.z - p.z : dz * step;
        if (rider) {
          const move = rideStep(p, sx, sz, dt, this.nav);
          if (move) {
            sx = move.x;
            sz = move.z;
          }
        }
        const fractionOpen = this.meleeStep(p, sx, sz, rider);
        if (inStep && fraction === 1 && fractionOpen === 1) p.path.shift();
        p.pinned = fractionOpen < 1;
        sx *= fractionOpen;
        sz *= fractionOpen;
        if (rider && p.pinned) p.rideSpeed = Math.hypot(sx, sz) / dt;
        p.x += sx;
        p.z += sz;
        if (p.pinned && Math.abs(sx) + Math.abs(sz) < 1e-6) {
          p.moving = false;
          p.settle = Math.max(0, p.settle - dt);
          if (p.settle) s.forming++;
        } else {
          if (s.groundTarget?.crew === p) this.cancelGroundTarget(s);
          if (p.sweep) this.release(p);
          if (p.target && (!mobile || !wasMoving || p.recovery > 0)) this.release(p);
          p.settle = p.gun ? 1.55 : haltTime;
          s.marching++;
          p.bearing = rider ? p.face : Math.atan2(sx, -sz);
          if (!rider && !p.target && !p.shot)
            p.face = turnToward(p.face, wheel?.turn ? wheel.angle : p.bearing, dt * 8);
        }
        // A footfall follows travelled distance even on slopes or in a queue.
        if (rushing && p.ranged && !p.gun && !fetching) runUp(p, s, sx, sz, dt);
        p.walk += Math.hypot(sx, sz) * (rider ? horseCadence((p.gallop ?? 0) > 0.48) : 3.72);
        if (rider) {
          const stride = Math.hypot(sx, sz) / dt;
          p.gallop = gallop(
            p.gallop ?? 0,
            running || s.charge || p.pursuit || routing ? stride : Math.min(3.4, stride),
            p.press ?? 0,
            dt,
          );
        }
      } else {
        if (rider) {
          p.gallop = gallop(p.gallop ?? 0, 0, p.press ?? 0, dt);
          p.rideSpeed = 0;
        }
        p.settle = Math.max(0, p.settle - dt);
        if (p.settle) s.forming++;
        if (p.sweep && Math.abs(p.sweep.step) <= 3) {
          const next = this.sweepPoint(p);
          const interval = p.rotary?.interval ?? s.cycle;
          const traverse = clamp(p.sweep.width / (3 * interval), .12, 1.4);
          p.face = turnToward(p.face, Math.atan2(next.x - p.x, p.z - next.z), dt * traverse);
        } else if (!p.sweep && !p.shot && !p.target && s.groundTarget?.crew !== p && !(s.bombard && gunArm(p,co.arm)))
          p.face = turnToward(
            p.face,
            routing
              ? Math.PI
              : p.pursuit
                ? Math.atan2(p.pursuit.x - p.x, p.z - p.pursuit.z)
                : (p.torchPost?.look ?? p.goal.look ?? s.order.angle),
            dt * (rider ? 4.9 : 8),
          );
      }
      const level = Math.max(
        !routing && (s.order.station || s.house) ? stepHeight(p, p.goal) : 0,
        this.surface.pile(p.x, p.z),
      );
      p.lift = (p.lift ?? 0) + clamp(level - (p.lift ?? 0), -dt * 6, dt * 4.7);
      mx += p.x;
      mz += p.z;
      const onMarch = p.moving && mobile && !p.gun;
      if (!p.moving || (foot && p.ranged))
        p.recovery = Math.max(0, p.recovery - (dt * (p.prize ? carrier.reload : 1) * (p.moving ? march.reload : 1)) / (s.melee && p.ranged ? 1.2 : 1));
      if (p.energy <= 0) p.energy += dt;
      if (routing || p.gunPost || (s.spikeUntil && gunArm(p,co.arm)) || (fetching && !escort && !party?.drop.colours) || p.torchPost || (p.tossUntil ?? 0) > this.time || p.hp <= 0) {
        p.thrust = undefined;
        this.release(p);
        continue;
      }
      if (p.thrust && (p.stroke ?? 0) <= strokeTime - touchTime) {
        const t = p.thrust;
        p.thrust = undefined;
        if (touchesFoe(this, p, t)) this.fire(s, p, t.foe, true, 0, t);
      }
      const stocked = !this.duty || s.kit.ammo > 0;
      if (!stocked) {
        if (p.target) this.release(p);
        if (s.groundTarget) this.cancelGroundTarget(s);
      }
      const eligible = !fetching && !s.steel && p.ranged && !p.disarmed && (!!p.gun || !(ranked && p.rearRank));
      if (p.target && (!eligible || (ranked && !p.gun && !((p.fireEdges ?? 1) & edgeOf(s, p.target))))) this.release(p);
      if (eligible && stocked) {
        if (!p.recovery && (!p.settle || onMarch)) s.ready++;
        s.cool += Math.max(p.recovery, onMarch ? 0 : p.settle);
      }
      p.reach = p.gun ? this.gunReach(s,p) :
        s.reach * (air && !mounted(co.arm) ? 1 - air.fog * 0.22 * (1 - 0.3 * (c.tech.optics ?? 0)) : 1) +
        (p.lift ?? 0) * 1.8 +
        (p.man.trait === 'keen' ? 1.9 : 0) -
        (scar(p.man, 'eye') ? 1 : 0);
      if (p.target && (p.target.health <= 0 || dist2(p, p.target) > sq(p.reach + 1.4))) this.release(p);
      const fixed = s.bombard && gunArm(p,co.arm) ? s.bombard : undefined;
      const pointTarget = fixed ?? (s.groundTarget?.crew === p ? s.groundTarget : undefined);
      const canAim =
        stocked &&
        (!fixed || dist2(fixed,p) <= sq(this.gunReach(s,p))) &&
        eligible &&
        (!p.settle || onMarch) && (!p.moving || onMarch) &&
        s.fireMode !== 'hold' &&
        !p.recovery &&
        (!p.shot || (p.combat && !foot)) &&
        (!!pointTarget || s.fireMode === 'free' || s.volley > 0);
      if (p.sweep && (!eligible || !stocked || pointTarget || s.fireMode === 'hold' || this.time > p.sweep.until))
        this.release(p);
      const traversing = p.sweep && Math.abs(p.sweep.step) <= 3;
      const scan = ((rider || rushing) && p.energy > 0 && !p.shot) || this.clock % 3 === p.man.id % 3;
      const enemy = scan
        ? this.pickTarget(s, p, !canAim || !!p.target || !!traversing)
        : undefined;
      if (enemy && dist2(p, enemy) <= (mounted(co.arm) ? 5.76 : 4.42)) {
        this.release(p);
        p.safeFor = 0;
        this.holdFile(p, 4 * STEP);
        pressure +=
          (p.man.trait === 'resolute' ? 0.35 : 1) *
          shock(p) *
          (enemy.troop ? 1 : 0.5 * (rider ? undeadContact(p) : 1));
        if (rushing) contact = true;
        if (!p.shot && p.energy > 0) {
          if (foot && p.ranged && !p.gun) {
            windUp(p, s, enemy, this.time);
            s.engagedUntil = this.time + 4;
          } else this.fire(s, p, enemy, true);
          p.energy =
            (-(0.88 - 0.19 * Math.max(0, quality(co, 'bayonets') - 1)) *
              (mounted(co.arm)
                ? arms[co.arm].rate *
                  0.64 *
                  (hasPerk(co, 'drill') ? 1 - (benefit.drill * intensity(co, 'drill')) / 100 : 1)
                : 1)) /
            (1 + bonus(co, 'tempo'));
          if (rider)
            p.energy = Math.min(
              -0.36,
              p.energy *
                (enemy.troop?.unit.retreat ? 0.62 : !enemy.troop ? 1 - 0.57 * (p.gallop ?? 0) : 0.84),
            );
        }
        continue;
      }
      if (co.arm === 'gatling' && canAim && !pointTarget && !traversing && scan) {
        if (enemy) this.openSweep(p, enemy);
        else this.release(p);
      } else if (co.arm !== 'gatling' && canAim && !pointTarget && !p.target && enemy) {
        p.target = enemy;
        enemy.claims++;
        p.aim = 0.01;
      }
      const sweep = canAim && p.sweep && Math.abs(p.sweep.step) <= 3 ? this.sweepPoint(p) : undefined;
      const aim = (p.settle && !onMarch) || p.recovery ? undefined : (p.target ?? sweep ?? (canAim ? pointTarget : undefined));
      if (aim) {
        if (mobile) s.marchUntil = this.time + 1.43;
        const angle = Math.atan2(aim.x - p.x, p.z - aim.z);
        const diff = Math.atan2(Math.sin(angle - p.face), Math.cos(angle - p.face));
        const turn = dt * (sweep ? 1.4 : 8);
        p.face += clamp(diff, -turn, turn);
        const settle =
          (co.arm === 'gatling'
            ? 0.11
            : s.fireMode === 'volley'
              ? 0.36
              : 0.45 + ((p.man.id * 7 + p.attacks * 13) % 23) * 0.013) *
          (hasPerk(co, 'drill') ? 1 - (benefit.drill * intensity(co, 'drill')) / 100 : 1) *
          (1 - 0.06 * p.xp);
        p.aim = Math.min(1, p.aim + (dt * (onMarch ? march.aim : 1)) / settle);
        if (p.aim >= 1 && Math.abs(diff) < (sweep ? turn : 0.19)) {
          // A building can itself be the obstruction. Let the flight resolve the first wall.
          if (!fixed && !pointTarget?.incendiary && !this.cover.clear(p, aim, !!impactRadius(p.gun ?? co.arm))) {
            if (pointTarget && !fixed) this.cancelGroundTarget(s);
            if (sweep) this.advanceSweep(p);
            else this.release(p);
            continue;
          }
          const veil = air?.lane(p, aim, s.id + 1, !!impactRadius(p.gun ?? co.arm)) ?? 0;
          if (veil < 0) {
            s.kit.blocked = 0.82;
            s.kit.screened++;
            if (pointTarget && !fixed) this.cancelGroundTarget(s);
            if (sweep) this.advanceSweep(p);
            else this.release(p);
            p.recovery = 0.35;
            continue;
          }
          this.fire(s, p, aim, false, veil);
          if (sweep) {
            this.advanceSweep(p);
            // Keep the sights laid through the pass. Cover and friendly
            // lanes are still checked separately for every round.
            if (Math.abs(p.sweep!.step) <= 3) p.aim = 1;
          }
          if (pointTarget && !fixed) this.cancelGroundTarget(s);
          s.ready--;
          s.cool += p.recovery;
        } else s.firing++;
      }
    }
    s.cool /= Math.max(1, fusiliers);
    s.at.x = mx / s.men.length;
    s.at.z = mz / s.men.length;
    if (rushing && (contact || !s.marching)) {
      this.stopLine(s);
      s.marked = undefined;
      s.steel = { mode: 'clash', started: this.time, until: this.time + (contact ? 2.5 : 0.7) };
    }
    s.morale = clamp(
      s.morale +
        dt *
          (steadiness(s) * (1 - s.kit.morale) +
            (s.drums && hasPerk(co, 'spirits') ? benefit.spirits * intensity(co, 'spirits') : 0) +
            (glow ? 2.5 : 0) -
            pressure * 1.8 * fightingStress(co)),
      0,
      100,
    );
    if (s.morale <= routThreshold(s) && !routing && this.time >= (s.ralliedUntil ?? 0)) {
      if (hasPerk(co, 'rally') && !s.standUsed) {
        s.standUsed = true;
        s.morale = Math.min(100, Math.max(0, s.morale) + benefit.rally * intensity(co, 'rally'));
        const grace = lastStandGrace(perkRank(co, 'rally'));
        if (grace) s.ralliedUntil = this.time + grace;
        this.message(ranks[s.id] + ' • Last stand!', true);
        return;
      }
      s.discipline.breaks++;
      s.attempts = 0;
      s.routing = Math.max(
        0.4,
        6.5 -
          2 * Math.max(0, quality(co, 'boots') - 1) -
          (hasPerk(co, 'guides') ? benefit.regroup * intensity(co, 'guides') : 0),
      );
      this.fallBack(s);
      this.message(
        ranks[s.id] + '  •  ' + co.name + (s.fleeing ? ' is fleeing the field!' : ' is breaking!'),
        true,
      );
    }
  }
  private counterDue = 0;
  get counterWarning() {
    return this.counterDue ? Math.max(0, Math.ceil(this.counterDue - this.waveTime)) : 0;
  }
  private counterattack() {
    const o = this.orders;
    const trigger = o?.counterOrder;
    if (!o || !trigger || this.countdown || this.c.route?.custom) return false;
    // Handle both the overlap and the empty-field paths. Give time to
    // manoeuvre, but never make an optional or stalled order mandatory.
    if (this.mobs.length && !this.counterDue) {
      if (this.wave === 1 && this.waveTime < (o.actionPlan?.reply ?? 0)) return true;
      if (this.time < (o.actionPlan?.replyAfter ?? 0)) return true;
    }
    const captured = o.index >= this.wave;
    // If a siege force has already broken, let its relief column march
    // while the last files retreat instead of leaving an empty approach.
    const limit = trigger.action === 'escort' || trigger.action === 'cross' ? 105 : 85;
    if (o.script.engagement === 'assault' && !captured && !this.counterDue &&
        this.mobs.length > 0 && this.mobs.length <= 12 && this.waveTime < limit &&
        this.readyForReserves(this.waveTime)) return false;
    // If the field has emptied, keep the six-second warning even before the deadline.
    const relieved = o.script.engagement === 'assault' && !this.mobs.length &&
      this.readyForReserves(this.waveTime);
    const nextWave = this.plan.waveCounts[this.wave];
    const roomForWave = this.mobs.length + nextWave <= Math.max(5800, nextWave);
    if (
      !this.counterDue &&
      !this.pending &&
      roomForWave &&
      (captured || relieved || this.waveTime >= limit)
    ) {
      this.counterDue = this.waveTime + 6;
      this.message((captured ? 'Order secured' : 'Enemy regrouped') + ' · Counterattack approaching', true);
    }
    if (
      this.counterDue &&
      this.waveTime >= this.counterDue &&
      !this.pending &&
      roomForWave
    ) {
      this.sendWave();
    }
    return true;
  }
  // A long approach can overlap the withdrawal of a defeated column.
  protected readyForReserves(age: number) {
    if (this.c.route?.survival)
      return !this.pending && !this.countdown && age >= Math.max(18, 40 - this.wave * 2)
        && this.mobs.length + this.plan.waveCounts[this.wave] <= assaultLimit;
    return (
      !!this.c.route &&
      !this.c.route.custom &&
      this.wave < this.plan.waveCounts.length &&
      !this.pending &&
      !this.countdown &&
      this.waveSize > 0 &&
      !(this.wave === 1 && this.mobs.length && age < (this.orders?.actionPlan?.reply ?? 0)) &&
      !(this.mobs.length && this.time < (this.orders?.actionPlan?.replyAfter ?? 0)) &&
      this.mobs.length < Math.max(0, 7500 - this.plan.waveCounts[this.wave]) &&
      (this.orders?.script.engagement === 'breakout'
        ? (this.orders.rallying && this.orders.elapsed >= 12) || age >= 85
        : commitReserves(
            this.c.difficulty,
            age,
            Math.max(19, (-arena(this.map).front - 45) / 6.8 + 9),
            this.mobs.length,
            this.waveSize,
            this.pressure,
          ))
    );
  }
  step(dt = STEP) {
    if (this.state !== 'fight') return;
    this.elapsed += dt;
    while (this.elapsed >= STEP - 0.000001 && this.state === 'fight') {
      this.elapsed -= STEP;
      this.clock++;
      this.time = this.clock * STEP;
      this.waveTime += STEP;
      if (this.breachSite) {
        const point = this.breachSite;
        if (point.time > 6.5 && point.time - STEP <= 6.5)
          this.message('The ground stirs on the ' + (point.x < 0 ? 'west' : 'east') + ' flank!');
        point.time -= STEP;
        if (point.time <= 0) this.breachSite = undefined;
      }
      this.alertLife -= STEP;
      this.cooldown -= STEP;
      this.rally = Math.max(0, this.rally - STEP);
      if (!this.securedUntil) {
        if(this.reliefFromCorps.length && this.time>=24){
          const i=this.reliefFromCorps.shift()!;
          const s=this.squads[i];
          const at=s?.men.length?s.at:this.ward;
          this.recallPatrol({x:at.x,z:Math.min(0,at.z-10)},this.c.wing?(i<this.c.wing.split?-1:1):(at.x<0?-1:1));
        }
        if (this.duty) this.command?.update();
        this.orders?.march?.observe(STEP, (a) => this.spawn(a));
        while (this.spawnIndex < this.spawns.length && this.spawns[this.spawnIndex].time <= this.waveTime)
          this.spawn(this.spawns[this.spawnIndex++]);
        this.wake();
      }
      this.pyres.update();
      if (!this.securedUntil && this.duty) this.blight?.update();
      if (this.c.route) {
        this.friends.update(this.men, this.allies);
        // Before movement only opposing soldiers query this grid. A rising
        // may begin halfway through a living wave and outlast its last file.
        // Index just the dead for that interval, in the original tie order.
        const targets = this.undeadTargets;
        targets.length = 0;
        if (this.mixedWave) {
          for (const m of this.mobs) if (!m.troop) targets.push(m);
          if (targets.length === this.mobs.length) targets.length = 0;
          if (targets.length) this.hostiles.update(targets);
        }
      }
      if (!this.securedUntil && this.duty) this.command?.army.update(this, STEP);
      this.bearers.update(STEP);
      this.updateMobs(STEP);
      this.chasers.clear();
      if (this.c.route) {
        if (this.ceasefire) {
          // The same list serves the other side before movement. Restore
          // the complete set of dead even if the last regular just fled.
          const targets = this.undeadTargets;
          targets.length = 0;
          for (const m of this.mobs) if (!m.troop) targets.push(m);
          this.hostiles.update(targets);
        } else this.hostiles.update(this.mobs);
      }
      this.autoRepair(STEP);
      if (this.base.length && this.evacuationAt === undefined && this.clock % 6 === 0) {
        const line = arena(this.map).rear;
        if (this.base.some(site => site.last >= 0 || this.pyres.buildings.burning.has(site)) ||
            this.mobs.some(m => m.health > 0 && !(m.troop && this.ceasefire) && !m.troop?.unit.retreat && m.z > line - 18 && Math.abs(m.x) < 38))
          this.evacuationAt = this.time;
      }
      for (const tower of this.towers)
        if (tower.life && this.time >= tower.fire)
          defend(this, tower, this.hostiles.near(tower, towerRange(tower.rank) + 3), this.cover);
      if (!this.c.route && this.incoming.length) this.friends.update(this.men);
      this.enemyShots(STEP);
      this.advanceShots(STEP);
      if (this.clock % 4 === 0) this.guns.tick(4 * STEP);
      for (const s of this.squads)
        if (s.fallenColours && recoverColours(this, s, STEP)) this.commandChanged = true;
      // Identify the musicians and colour party once per command check.
      // Track live figures so earlier companies' moves and routs still count.
      if (this.clock % 4 === 0 || this.commandChanged)
        for (const s of this.squads) {
          const party = (this.parties[s.id] ??= []);
          party.length = 0;
          for (const p of s.men) if (carriesMusicOrColours(fieldRole(p))) party.push(p);
        }
      for (const s of this.squads) this.updateSquad(s, STEP);
      for (const w of this.wings)
        w.update(this, STEP, this.nav, this.hostiles, this.cover, this.clock, this.meleeHit);
      if (this.hospital?.received) this.hospital.update(this, this.nav, STEP, this.rejoin);
      if (this.hasCamp && this.clock % 5 === 0) this.tendCamp();
      this.rivalCamp?.update(this, STEP);
      this.commandChanged = false;
      let k = 0;
      for (const z of this.mobs) if (z.health > 0) this.mobs[k++] = z;
      this.mobs.length = k;
      if (this.corpses.length > corpseLimit)
        for (const body of this.corpses.splice(0, this.corpses.length - corpseLimit))
          this.surface.archive(body);
      if (this.securedUntil) {
        this.duty?.collect(STEP);
        if (this.clock >= this.securedUntil) this.conclude();
        continue;
      }
      this.orders?.update(STEP);
      this.sectorAttack();
      this.duty?.update(STEP);
      if(!this.c.route?.survival) this.sortie.update(STEP);
      // A breach or missed order costs the train and its rewards. Decide
      // ownership of the field by the regiment that can still contest it.
      // A large assault can last several minutes. Let the rear column
      // relieve a depleted line even if the next hostile wave is delayed.
      if (
        this.reinforcements.length &&
        (!this.fit || this.unsteady >= 8 || (this.time >= this.nextColumn && this.fit < this.musterFloor))
      ) {
        this.bringUpColumn();
        this.unsteady = 0;
      }
      if (!this.fit) {
        this.finish(false);
        break;
      }
      if (!this.squads.some((s) => s.men.length && !s.routing)) {
        if (!this.unsteady)
          this.message(
            this.campLost
              ? 'The regiment is leaving the field'
              : 'The regiment is breaking · Rally the line!',
            true,
          );
        this.unsteady += STEP;
        if (this.unsteady >= 10 - 1e-6 && !this.squads.every((s) => !s.men.length || s.fleeing)) {
          this.finish(false);
          break;
        }
        continue;
      }
      this.unsteady = 0;
      // A city standing down is not a defeated attack. Give the envoy
      // time to finish the handover, with no further belligerents due.
      if(this.orders?.protectedCity && !this.orders.complete && !this.orders.failed)continue;
      // Both detachments already exist on a marching field. Release the
      // second phase once, then use the normal enemy and reserve checks.
      if (this.orders?.march) {
        if (this.wave === 1 && this.orders.index >= 1) this.startWave();
        if (!this.orders.complete) continue;
      }
      if (this.orders?.sustained && !this.orders.complete && !this.orders.failed) {
        // An interval between attacks is not a victory. The player can
        // end the battle as soon as both objectives are complete.
        if (this.readyForReserves(this.waveTime) ||
            (this.wave < this.plan.waveCounts.length && !this.pending && !this.mobs.length && this.waveTime >= 35))
          this.sendWave();
        continue;
      }
      if (this.wonField()) {
        if (!this.cleanupTime && (this.mobs.length || this.collecting))
          this.message('Field secured · End battle or continue', true);
        this.cleanupTime += STEP;
        // Keep time to give chase. Once isolated survivors have dispersed,
        // offer the normal objective window, even if no pursuit was ordered.
        if (this.mobs.length && this.cleanupTime >= (this.mobs.every((m) => m.troop?.unit.retreat) ? 4 : 7))
          this.disperse();
      } else this.cleanupTime = 0;
      if (this.counterattack()) continue;
      if (this.readyForReserves(this.waveTime)) {
        this.sendWave();
      } else if (
        !this.pending &&
        // A mound is a local hazard, never part of a wave or the victory condition.
        this.mobs.every((m) => m.fromPile) &&
        !this.incoming.length &&
        !this.blight?.pending
      ) {
        if (this.wave === this.plan.waveCounts.length) {
          if (this.orders && !this.orders.clearField(STEP)) continue;
          if (this.sortie.waitingForReturn && this.cleanupTime < 28) continue;
          this.secureField();
          continue;
        }
        if (!this.countdown) {
          this.countdown = scene(this.map)?.design?.waves[this.wave - 1]?.delay ?? 5;
          this.message('Wave repelled    •    Reform the line');
        } else if ((this.countdown -= STEP) <= 0) this.sendWave();
      }
    }
  }
  private finish(won: boolean) {
    this.securedUntil = 0;
    this.state = 'over';
    this.projectiles.length = 0;
    this.incoming.length = 0;
    const c = this.c;
    const day = c.night;
    const [star, starKills] = [...this.byMan.entries()].sort((a, b) => b[1] - a[1])[0] || [0, 0];
    this.duty?.settle();
    this.sortie.settle(won);
    const mission = this.heldBy >= 0 ? this.objectiveSite : null;
    const seals = recordHonours(
      c,
      won,
      this.breach,
      !!mission,
      this.hurt.length + this.lost.length + (this.hospital?.returned ?? 0),
      this.men.length,
    );
    const imperial = won && day === waterlooDay(c) && !c.route?.replay;
    const stores = won
      ? (imperial ? 181 : 0) +
        (seals?.bonus ?? 0) +
        58 +
        Math.round(this.kills * (c.route?.mobilised ? 0.018 : 0.072)) +
        c.tech.train * 25 +
        35 * (c.tech.treasury ?? 0) +
        (mission?.stores || 0)
      : 0;
    const prizes = won ? (this.duty?.citations.colours ?? []) : [];
    const awards = this.squads.map((s) => {
      const held = prizes.filter((f) => f.company === s.id);
      const co = c.companies[s.id];
      const orderXP =
        won && this.orders?.complete && this.orders.contributors.has(s.id) ? this.orders.orderAward : 0;
      const flagCredit = held.reduce((n, f) => n + flagXP(f), 0);
      if (flagCredit) co.standardXP = (co.standardXP ?? 0) + flagCredit;
      if (orderXP) co.orderXP = (co.orderXP ?? 0) + orderXP;
      const xp = flagCredit + orderXP;
      s.merit += xp;
      return { xp, orderXP, bonus: held.reduce((n, f) => n + gradeOf(f), 0) };
    });
    const care = this.hospital?.report(c, won);
    const glory = won
      ? (care?.renown ?? 0) +
        reward(prizes) +
        (imperial ? 12 : 2) +
        (this.hasCamp && this.breach === 0 ? 1 : 0) +
        (mission?.glory || 0)
      : 0;
    const companies = this.squads.map((s) => ({
      fielded: 0,
      inCamp: this.onField(s.id) ? undefined : available(c, s.id).length,
      discipline: { ...s.discipline },
      orderXP: awards[s.id].orderXP || undefined,
      levels: rank(s.merit, c.companies[s.id]) - rank(s.merit - awards[s.id].xp - s.kills, c.companies[s.id]),
      shots: s.shots,
      hits: s.hits,
      fallen: 0,
      hurt: 0,
      slain: s.kills,
      xp: 0,
      advanced: 0,
      held: 0,
    }));
    const result: AfterAction = {
      prizes:prizeReturn(this,won),
      fieldSupport: this.support,
      enemyCare: this.rivalCamp?.report,
      care,
      column: this.column,
      orders: this.orders?.result(),
      duty: this.duty?.result(),
      citations: this.duty?.citations,
      curse: this.duty ? this.blight?.report : undefined,
      command: this.duty ? this.command?.report : undefined,
      supply: settleTrain(
        c,
        won,
        !!mission,
        this.issue.issued,
        this.hospital?.returned ?? 0,
        (this.orders?.complete ? this.orders.pension + 4 * (this.orders.actionPlan?.fleet?.return?.saved ?? 0) : 0) +
          (this.duty?.supplies ?? 0) +
          4 * (this.blight?.report.sealed ?? 0) +
          (this.command ? 6 * (this.command.report.allied - this.command.report.paid) : 0),
        !!this.orders?.complete,
        this.orders?.cargo,
      ),
      seals,
      support: this.wings.length
        ? {
            fielded:
              (this.plan.wings.length + (this.plan.army?.positions.length ?? 0)) * wingSize +
              this.joined + this.recalled,
            lost: this.wings.reduce((n, w) => n + w.losses, 0),
            kills: this.wings.reduce((n, w) => n + w.kills, 0),
          }
        : undefined,
      routed: this.routed,
      outcome: won
        ? 'held'
        : this.orders?.withdrawal
          ? 'withdrew'
          : this.unsteady > 0 || this.fled
            ? 'routed'
            : 'fallen',
      rallies: this.rallies,
      fled: this.fled,
      campLost: this.campLost,
      penetrations: this.escaped,
      risen: this.risen,
      companies,
      night: day,
      won,
      detachment: this.heldBy,
      kills: this.kills,
      bounty: this.bounty,
      spent: this.spent,
      hired: this.hired,
      lost: this.lost,
      hurt: this.hurt,
      breach: this.breach,
      star,
      starKills,
      glory,
      stores,
      record: this.chronicle,
      duration: Math.round(this.time),
    };
    if (this.party) {
      const { ids, rest, cost } = this.party;
      const record = (result.posting = {
        fielded: ids.length,
        reserved: rest.length,
        cost,
        trainees: 0,
        xp: 0,
      });
      const drill =
        won && !c.route?.replay
          ? award(c, 'school', 1, true) +
            trophyDrill(c, true) +
            (c.tech.instructors ?? 0) +
            2 * studied(c, 'instructors')
          : 0;
      if (drill) {
        for (const m of c.roster) {
          if (!rest.includes(m.company) || !fit(c, m)) continue;
          const gain = Math.min(drill, thresholdsFor(m)[2] - m.xp);
          if (gain <= 0) continue;
          const old = experience(m);
          m.xp += gain;
          if (experience(m) > old) m.deeds.push('Day ' + day + ' · ' + gradeName(m) + ' at the drill ground');
          record.xp += gain;
          record.trainees++;
        }
      }
    }
    this.report = result;
    c.history.push(result);
    const fallen = new Set(this.lost),
      wounded = new Set(this.hurt);
    for (const p of this.men) {
      const m = p.man,
        s = this.squads[m.company];
      m.served++;
      const prev = experience({ ...m, xp: m.xp - p.kills * 2 });
      const record = companies[m.company];
      record.fielded++;
      const xp =
        p.kills * 2 +
        (won && !fallen.has(m.id) ? 4 + commissioned(c, 'school') + awards[m.company].bonus : 0);
      m.xp += xp - p.kills * 2;
      record.xp += xp;
      if (experience(m) > prev) {
        record.advanced++;
        m.deeds.push('Night ' + day + ' · Earned ' + gradeName(m) + ' standing');
      }

      m.shots = (m.shots ?? 0) + p.attacks;
      m.hits = (m.hits ?? 0) + p.hits;
      m.morale = clamp(Math.round(0.4 * s.morale + 0.5 * m.morale + (won ? 14 : 0)), 30, 100);
      if (star === m.id) m.deeds.push('Night ' + day + ' · Mentioned in dispatches, ' + starKills + ' slain');
      if (fallen.has(m.id)) {
        m.fallen = day;
        record.fallen++;
      }
      if (wounded.has(m.id)) {
        record.hurt++;
        m.wounds++;
        if (this.duty && inscribeWound(c, m)) this.duty.citations.scars++;
        m.returnDay = day + (m.curse || this.rng() < 0.28 ? 3 : 2);
        m.deeds.push('Night ' + day + ' · Wounded at ' + maps[this.map].name);
      }
    }
    for (const s of this.squads) {
      if (!this.onField(s.id)) continue;
      if (won) {
        const home = s.rallyHome ?? s.refit?.home;
        const vacant = home?.station && postAt(c, home);
        c.companies[s.id].order = {
          ...(home && (!home.station || (vacant && !this.tenant(vacant))) ? home : s.order),
        };
      }
      if (!won || !s.men.length) continue;
      const co = c.companies[s.id];
      if (imperial) co.honours.push('Waterloo · Empire restored');
      co.ribbons++;
      companies[s.id].held = co.ribbons;
      if (s.id === this.heldBy) co.honours.push(this.objectiveSite.name + ' • Night ' + day);
      const d = s.discipline;
      if (!(d.holding + d.marching + d.forming + d.routed) && s.kills > 10)
        co.honours.push('Unbroken • Night ' + day);
      if (s.kills === Math.max(...this.squads.map((o) => o.kills)) && s.kills > 0)
        co.honours.push('Vanguard • Night ' + day);
      if (result.citations) {
        companyHistory(this, s, result.citations);
        inheritCommand(c, s, result.citations);
        mentorship(c, s, result.citations, companies[s.id]);
      }
    }
    if (this.duty && result.citations) this.duty.stories.finish(result.citations,won);
    if (won && result.citations) for (const p of this.men) decorate(c, p, result.citations, star);
    result.stores += result.supply?.surplus ?? 0;
    c.stores += result.stores;
    c.glory += glory;
    c.refugees = this.resolve;
    closeReturn(c, result);
    c.status = !won ? 'defeat' : day === campaignLength(c) ? 'victory' : 'dawn';
    c.works = c.works.filter((w) => w.life > 0 && !this.rubble.has(w));
    if (!c.roster.some((m) => fit(c, m)) && won) c.stores += 36;
  }
}
