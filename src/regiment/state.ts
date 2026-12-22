import {lanCamp} from './lan-camp';
import { withArmies } from './army-strength';
import { carrying } from './baggage';
import { splitRanks } from './growth';
import { isCountry, itinerary } from './itinerary';
import type { OpeningRoll } from './opening-roll';
import { accompany, russianStop, standardMarch, type Itinerary } from './column';
import { customArmy } from './workshop-field';
import { pieces } from './music';
import type { CampTab } from './camp-office';
import { Zlib, deflateSync, unzlibSync, strToU8, strFromU8 } from 'fflate';
import { deployLine } from './deployment';
import type { Post } from './defences';
import { corps } from './units';

import { canEnter, campaignLength, type Trial } from './road';
import { fieldIndex, type Difficulty } from './world';
import { barrier, design } from './engineering';
import { Battle, Man, Mob } from './battle';
import { Building, Campaign, migrateTorches, newCampaign, newExpedition, oldForts, validate, Work } from './regiment';
import type { Move } from './formation';
import type { Point } from './world';

export type Panel =
  | 'field-camp'
  | 'road'
  | 'march'
  | 'trace'
  | 'plate'
  | 'army-roll'
  | 'opening'
  | 'base'
  | 'deployment'
  | 'posting'
  | 'menu'
  | 'muster'
  | 'service'
  | 'traditions'
  | 'scout'
  | 'manual'
  | 'identity'
  | 'memorial'
  | 'journal'
  | 'report'
  | 'new'
  | 'withdraw'
  | 'person'
  | 'campaign'
  | 'settings'
  | 'transfer'
  | 'hospital'
  | 'growth'
  | 'perks'
  | 'banners'
  | 'hire'
  | 'equipment'
  | 'command'
  | 'attaches'
  | 'staff';
export type Tool = Work | 'remove' | 'repair' | null;
export type Preferences = {
  sound: boolean;
  music: boolean;
  localPlaylist?: boolean;
  repeat?: boolean;
  piece: number;
  effects: boolean;
  musicLevel: number;
  quality: number;
  badges: boolean;
  speed: number;
  shake: boolean;
  pixelArt: boolean;
  teamInk: boolean;
  gore: boolean;
  edge: boolean;
};
const prefix = 'austerblitz.regiment.1.' + (lanCamp ? lanCamp.slot+'.' : '');
export const saveName = prefix + 'campaign';
export const customName = prefix + 'custom',
  customCheckpoint = prefix + 'custom-dusk';
export const grandName = prefix + 'grand';
export const grandCheckpoint = prefix + 'grand-dusk';
const countryPrefix = prefix + 'country.';
export const countryName = (key: string) => countryPrefix + key;
export const saveFor = (c: Campaign) =>
  c.route?.custom
    ? customName
    : isCountry(c.route?.itinerary)
      ? countryName(c.route.itinerary)
      : c.route?.grand
        ? grandName
        : c.route
          ? marchName
          : saveName;
const backupFor = (c: Campaign) =>
  c.route?.custom
    ? customCheckpoint
    : isCountry(c.route?.itinerary)
      ? countryName(c.route.itinerary) + '-dusk'
      : c.route?.grand
        ? grandCheckpoint
        : c.route
          ? marchCheckpoint
          : checkpointName;
export const marchName = prefix + 'march';
export const marchCheckpoint = prefix + 'march-dusk';
export const checkpointName = prefix + 'dusk';
export const prefsName = prefix + 'prefs';
export const defaults: Preferences = {
  sound: true,
  music: true,
  localPlaylist: false,
  repeat: false,
  piece: -1,
  musicLevel: 65,
  effects: true,
  quality: 1,
  badges: true,
  speed: 1,
  shake: true,
  pixelArt: true,
  teamInk: true,
  gore: true,
  edge: false,
};
export const el = (name: string) => document.getElementById(name)!;
export { safe } from './escape';
export function load(key = saveName): Campaign | undefined {
  try {
    const value = localStorage.getItem(key) || 'null';
    const c = JSON.parse(
      value.startsWith('roll1:') ? strFromU8(unzlibSync(strToU8(atob(value.slice(6)), true))) : value,
    );
    if (
      validate(c) &&
      ((!key.startsWith(countryPrefix) && !isCountry(c.route?.itinerary)) ||
        key === saveFor(c) ||
        key === backupFor(c)) &&
      !!c.route?.custom === (key === customName || key === customCheckpoint)
    ) {
      migrateTorches(c);
      for (const co of c.companies) splitRanks(co);
      return c;
    }
  } catch {
    /* The user may have disabled local storage. */
  }
}
// A day-100 roster and dispatches can exceed three megabytes. Their text
// rarely changes between deployment orders. Compare the actual contents
// (the campaign mutates in place) and reuse only the current compressed
// prefix. The result is still a single, ordinary zlib stream in localStorage.
let roll: { text: string; bytes: string; checksum: number } | undefined;
function encodeRoll({ roster, history, ...camp }: Campaign) {
  const text = JSON.stringify({ roster, history });
  if (roll?.text !== text) {
    const chunks: string[] = [];
    let checksum = 1;
    const stream = new Zlib({ level: 2 }, (part, final) => {
      if (!final) chunks.push(strFromU8(part, true));
      else
        checksum = new DataView(part.buffer, part.byteOffset, part.byteLength).getUint32(part.byteLength - 4);
    });
    stream.push(strToU8(text.slice(0, -1) + ','));
    // A sync flush aligns the next DEFLATE block to a byte boundary.
    // Finalise separately to get the prefix checksum, omitting that block.
    stream.flush(true);
    stream.push(new Uint8Array(), true);
    roll = { text, bytes: chunks.join(''), checksum };
  }
  const tail = strToU8(JSON.stringify(camp).slice(1));
  // Continue the zlib Adler-32 checksum over just the new orders and stores.
  let a = roll.checksum & 65535,
    b = roll.checksum >>> 16;
  for (let i = 0; i < tail.length; i++) {
    a = (a + tail[i]) % 65521;
    b = (b + a) % 65521;
  }
  const check = String.fromCharCode(b >>> 8, b & 255, a >>> 8, a & 255);
  return 'roll1:' + btoa(roll.bytes + strFromU8(deflateSync(tail, { level: 2 }), true) + check);
}
export function store(name: string, obj: unknown) {
  try {
    const value =
      name === customName || name === grandName || name === marchName || name.startsWith(countryPrefix)
        ? encodeRoll(obj as Campaign)
        : JSON.stringify(obj);
    localStorage.setItem(name, value);
    return true;
  } catch {
    return false;
  }
}
export function settings(): Preferences {
  const prefs = { ...defaults };
  try {
    const raw = JSON.parse(localStorage.getItem(prefsName) || '{}');
    if ([0.5, 1, 2, 3].includes(raw.speed)) prefs.speed = Math.min(2, raw.speed);
    if ([0.74, 1, 1.35].includes(raw.quality)) prefs.quality = raw.quality;
    if (Number.isInteger(raw.piece) && raw.piece >= -1 && raw.piece < pieces.length) prefs.piece = raw.piece;
    if (Number.isInteger(raw.musicLevel) && raw.musicLevel >= 0 && raw.musicLevel <= 100)
      prefs.musicLevel = raw.musicLevel;
    for (const key of [
      'sound',
      'effects',
      'music',
      'localPlaylist',
      'repeat',
      'shake',
      'pixelArt', 'teamInk', 'gore',
      'badges',
      'edge',
    ] as const)
      if (typeof raw[key] === 'boolean') prefs[key] = raw[key];
  } catch {
    /* Keep defaults for missing or unreadable settings. */
  }
  return prefs;
}
// Build the retry from the untouched deployment every time. The report
// stays intact for Waterloo's alternate ending, and saves cannot stack rewards.
function regroup(dusk: Campaign, lost: Campaign) {
  const camp = structuredClone(dusk);
  const report = lost.history.at(-1)!;
  // Purchases made during the failed attempt are undone with the battlefield.
  camp.stores += report.bounty ?? 0;
  camp.marks = lost.marks;
  if (camp.baggage) {
    const room = Math.max(0, carrying(camp) - camp.baggage.supplies);
    camp.baggage.supplies += Math.min(room, report.duty?.supplies ?? 0);
  }
  const roster = new Map(camp.roster.map((m) => [m.id, m]));
  for (const veteran of lost.roster) {
    const man = roster.get(veteran.id);
    if (man) {
      man.xp = veteran.xp;
      man.kills = veteran.kills;
      man.shots = veteran.shots;
      man.hits = veteran.hits;
    } else if (veteran.kills) {
      // Temporary reinforcements still earned service for their company.
      const co = camp.companies[veteran.company];
      co.past = (co.past ?? 0) + veteran.kills;
    }
  }
  for (const [i, co] of camp.companies.entries())
    co.training = structuredClone(lost.companies[i].training);
  return camp;
}

export class Session {
  c: Campaign;
  b: Battle;
  checkpoint?: Campaign;
  prefs = settings();
  panel: Panel | null = null;
  itinerary = standardMarch();
  comparison?: Itinerary;
  arrival = false;
  animateLeg = false;
  atlasFromCamp = false;
  roadDay = 1;
  previewParis = true;
  wholeWar = false;
  chartFull = false;
  get parade() {
    return this.routeAvailable && (this.panel === 'menu' || (this.panel === 'road' && !this.c.route?.custom));
  }
  journalChapter = -1;
  journalFrom: 'road' | 'base' | 'campaign' | 'report' = 'campaign';
  register?: { from: 'army-roll' | 'journal' | 'road' | 'base' | 'report'; book: OpeningRoll; id?: number };
  traceFrom: 'army-roll' | 'plate' = 'army-roll';
  plateFrom: 'journal' | 'report' = 'report';
  registerDay = 1;
  registerCompany?: number;
  registerFrom: 'road' | 'plate' = 'road';
  roadView: 'world' | 'chapter' | 'terrain' = 'world';
  roadDifficulty: Difficulty = 'regular';
  roadTrial: Trial = 'standard';
  originalMarch = false;
  originalGrand = false;
  originalCountry?: string;
  get replay() {
    return this.c.route?.replay;
  }
  get routeAvailable() {
    return !!this.c.route && !this.practice && this.c.status === 'camp' && !this.fighting;
  }
  pointTo(day: number) {
    if (day === this.c.night && russianStop(this.c, day) >= 0 && this.roadView === 'world')
      this.roadView = 'chapter';
    if (itinerary(this.c).solo && this.roadView === 'world') this.roadView = 'chapter';
    this.roadDay = Math.max(1, Math.min(day, campaignLength(this.c)));
    this.roadDifficulty = this.c.difficulty;
    this.roadTrial = 'standard';
  }
  deployStage() {
    const { roadDay: day, roadTrial: trial, roadDifficulty: difficulty, c } = this;
    if (!this.routeAvailable || !canEnter(c, day, difficulty, trial)) return false;
    if (day === c.night) {
      c.difficulty = difficulty;
      this.refresh();
      return true;
    }
    // A replay borrows the regiment and never advances the campaign clock.
    // Restore the exact suspended army on leaving, even after a defeat.
    const copy = structuredClone(c);
    copy.route!.replay = { day, trial };
    delete copy.route!.relief;
    delete copy.route!.alternate;
    copy.difficulty = trial === 'standard' ? difficulty : 'guard';
    copy.works = oldForts(fieldIndex(copy));
    // Camp barracks travel with the borrowed regiment.
    let rear = -59;
    for (const tent of c.works)
      if (tent.kind === 'barracks' && tent.life > 0) {
        copy.works.push({ ...tent, x: rear, z: 10.8, angle: 0 });
        rear += 7;
      }
    deployLine(copy);
    copy.dispatch = '';
    copy.blessing = 0;
    copy.refugees = 100;
    copy.expedition = -1;
    return this.enterSiege(copy);
  }
  creditTrial() {
    const home = this.suspended?.c,
      r = this.b.report?.seals;
    if (!this.replay || !home?.route || !r || !this.b.report?.won || !this.c.route) return;
    const scores = { ...this.c.route.scores };
    if (JSON.stringify(home.route.scores) === JSON.stringify(scores)) return;
    home.route.scores = scores;
    home.stores += r.bonus;
    if (this.checkpoint?.route) this.checkpoint.route.scores = { ...scores };
    if (!store(saveFor(home), home))
      this.toast('Honours kept in this session only. Export the campaign to keep them.');
  }
  picks: number[] = [];
  picking = false;
  partyLine?: Campaign['deployment'];
  get lineCompanies() {
    const party = this.b.party;
    if (!party) return;
    if (!this.picking) return party.ids;
    const valid: number[] = [];
    for (const id of this.picks) if (party.valid([...valid, id])) valid.push(id);
    return valid;
  }
  partyBack?: Panel;
  selected = [1];
  lastSelected = 1;
  groups = new Map<number, number[]>();
  showOrders = false;
  showDuty = false;
  camp = false;
  campTab: CampTab = 'train';
  attache = 0;
  studyBranch = 0;
  campRound?: number;
  campPost?: import('./camp-model').CampPost;
  tour = false;
  onFoot = false;
  lampLight = false;
  fromCamp = false;
  reviewDesk = false;
  get campReview() {
    return (this.fromCamp || this.reviewDesk) && this.reviewBookOpen;
  }
  get reviewBookOpen() {
    return (
      this.routeAvailable &&
      !!this.panel &&
      [
        'muster',
        'service',
        'staff',
        'attaches',
        'scout',
        'traditions',
        'identity',
        'journal',
        'deployment',
        'person',
        'memorial',
        'hospital',
        'transfer',
        'equipment',
        'banners',
        'hire',
        'growth',
        'perks',
        'plate',
        'army-roll',
        'opening',
        'posting',
        'trace',
      ].includes(this.panel)
    );
  }
  get reviewCompany() {
    return (
      (this.panel === 'person' ? this.c.roster.find((m) => m.id === this.person)?.company : undefined) ??
      this.id
    );
  }
  book: import('./review-books').ReviewSection = 'muster';
  tactical = false;
  reviewing = false;
  placing?: Point;
  buildAngle = 0;
  hoverEnemy?: Mob;
  hoverGate?: Building;
  watch?: Man;
  hoverMan?: Man;
  hoverAt = 0;
  ping?: Point & { time: number };
  get construction() {
    if (!this.tool || this.tool === 'remove' || this.tool === 'repair' || !this.pointer) return [];
    if (barrier(this.tool))
      return this.placing ? design(this.c.works, this.tool, this.placing, this.pointer) : [];
    return this.b.fitWorks(
      design(
        this.c.works,
        this.tool,
        this.placing ?? this.pointer,
        this.placing && this.pointer,
        this.buildAngle,
      ),
    );
  }
  memorialFromCamp = false;
  memorialSearch = '';
  memorialPage = 0;
  person = 0;
  silkScope: 'Army' | 'Infantry' | 'Cavalry' | 'Artillery' = 'Army';
  bannerReview = false;
  coloursDraft?: Pick<Campaign, 'name' | 'motto' | 'livery'>;
  coloursPage: 'trophies' | 'standard' | 'companies' = 'trophies';
  trade: number[] = [];
  trophyArchive = false;
  salvageFocus = 0;
  staffMode: 'promote' | 'hire' | 'detail' = 'promote';
  watchReturn?: string;
  prevPanel: Panel = 'muster';
  detail: import('./ranks').Detail = 'even';
  servicePage = 'officers' as 'officers' | 'cadre' | 'ranks' | 'honours';
  instructor = 0;
  touchMode: 'group' | 'front' | null = null;
  aimOrder: false | 'torch' | 'blue' | 'ground' = false;
  tool: Tool = null;
  post?: Post;
  defences = false;
  pointer?: Point;
  preview: Move[] = [];
  marquee?: { x: number; y: number; w: number; h: number };
  hover = -1;
  quick = -1;
  training = -1;
  companyScope: 'Company' | 'Infantry' | 'Cavalry' | 'Artillery' = 'Company';
  gearAll = true;
  school = 0;
  tradition: import('./traditions').Tradition = 'maintenance';
  nextPattern = false;
  omitted = new Set<number>();
  recipients(scope = this.companyScope) {
    return this.b.squads.filter((s) =>
      scope === 'Company'
        ? s.id === this.id
        : corps(this.c.companies[s.id].arm) === scope && this.b.groupStrength(s) > 0,
    );
  }
  get memberIds() {
    return this.recipients()
      .filter((s) => !this.omitted.has(s.id))
      .map((s) => s.id);
  }
  selectScope(scope: Session['companyScope'] = 'Company') {
    this.companyScope = scope;

    this.omitted.clear();
  }
  paused = false;
  cinematic = false;
  showSupport = false;
  hint = true;
  noticeTimer = 0;
  private suspended?: Pick<
    Session,
    'b' | 'c' | 'checkpoint' | 'prefs' | 'groups' | 'selected' | 'lastSelected'
  >;
  practice: boolean;

  constructor(scenario?: Campaign | Battle, march = false, grand = false, custom = false, country?: string) {
    this.originalCountry = country;
    this.originalGrand = grand;
    this.originalMarch = march = march || grand;
    this.practice = !!scenario;
    if (scenario) {
      this.b = scenario instanceof Battle ? scenario : new Battle(scenario);
      this.c = this.b.c;
      this.selected = [2];
      this.lastSelected = 2;
      this.prefs.speed = 1;
      return;
    }
    const key = country
      ? countryName(country)
      : custom
        ? customName
        : grand
          ? grandName
          : march
            ? marchName
            : saveName;
    const prior = lanCamp ? structuredClone(lanCamp.current) : load(key);
    this.c = prior
      ? accompany(prior)
      : custom
        ? customArmy()
        : march
          ? withArmies(newExpedition(undefined, 'regular', grand, grand ? (country ?? 'europe') : undefined))
          : newCampaign();
    if (this.c.route) {
      this.pointTo(this.c.night);
      if (this.c.night <= campaignLength(this.c)) this.panel = 'road';
    }
    this.b = new Battle(this.c);
    this.fitSelection();
    if (this.c.status !== 'camp') this.panel = 'report';
    // Previous installations may have ended on a loss. They can still retry.
    if (this.c.status === 'defeat') {
      const saved = lanCamp ? structuredClone(lanCamp.backup) : load(backupFor(this.c));
      if (saved && saved.status === 'camp' && saved.night === this.c.night && saved.seed === this.c.seed)
        this.checkpoint = accompany(saved);
    }
  }
  // Camp -> siege -> camp also works when the browser blocks storage.
  // Keep the original objects out of the practice battle's mutable roster.
  enterSiege(c: Campaign) {
    if (this.practice || this.fighting || this.c.status !== 'camp') return false;
    this.suspended = {
      b: this.b,
      c: this.c,
      checkpoint: this.checkpoint,
      prefs: { ...this.prefs },
      groups: this.groups,
      selected: this.selected,
      lastSelected: this.lastSelected,
    };
    this.practice = true;
    this.c = c;
    this.b = new Battle(c);
    this.selected = [2];
    this.lastSelected = 2;
    this.groups = new Map();
    this.fitSelection();
    this.checkpoint = undefined;
    this.prefs.speed = 1;
    return true;
  }
  leaveSiege() {
    const home = this.suspended;
    if (!home) return false;
    this.b = home.b;
    this.c = home.c;
    this.selected = home.selected;
    this.lastSelected = home.lastSelected;
    this.checkpoint = home.checkpoint;
    this.groups = home.groups;
    Object.assign(this.prefs, home.prefs);
    this.practice = false;
    this.suspended = undefined;
    return true;
  }
  savePreferences() {
    if (!this.practice) store(prefsName, this.prefs);
  }
  saveDeployment() {
    this.save();
    this.checkpoint = structuredClone(this.c);
  }
  get id() {
    return this.selected[0] ?? this.lastSelected;
  }
  get squad() {
    return this.b.squads[this.id];
  }
  get group() {
    return this.selected.map((i) => this.b.squads[i]).filter((s) => s.men.length > 0);
  }
  get fighting() {
    return this.b.state === 'fight';
  }
  get frozen() {
    return this.paused || (!!this.c.route?.survival && (this.panel === 'field-camp' || this.panel === 'withdraw' || this.panel === 'menu' || this.panel === 'campaign'));
  }
  fitSelection() {
    if (!this.b.party && !this.b.orders?.relief) return;
    this.selected = this.selected.filter((i) => this.b.onField(i));
    if (!this.selected.length)
      this.selected = [
        this.b.squads.find((s) => s.men.length && this.b.onField(s.id))?.id ?? this.b.party?.ids[0] ?? 0,
      ];
    this.lastSelected = this.selected[0];
  }
  refresh() {
    if (this.fighting) throw new Error('Cannot rebuild during a battle');
    this.b = new Battle(this.c);
    if (!this.campReview && !['muster', 'staff', 'person'].includes(this.panel ?? '')) this.fitSelection();
    this.hoverMan = this.hoverEnemy = this.hoverGate = undefined;
    this.hover = -1;
    if (this.watch) {
      const { company, id } = this.watch.man;
      this.watch = this.b.squads[company].men.find((p) => p.man.id === id);
    }
    this.save();
  }
  get rollingSave() {
    if (this.checkpoint && this.fighting) return this.checkpoint;
    if (this.checkpoint && !this.practice && this.c.status === 'defeat')
      return regroup(this.checkpoint, this.c);
    return this.c;
  }
  retry() {
    if (!this.checkpoint) return false;
    this.c = this.c.status === 'defeat' && !this.practice
      ? this.rollingSave
      : structuredClone(this.checkpoint);
    this.checkpoint = undefined;
    return true;
  }
  save() {
    if (this.fighting || this.practice) return;
    if(lanCamp){
      if(this.c.status!=='defeat')lanCamp.save(this.c);
      return;
    }
    if (!store(saveFor(this.c), this.rollingSave))
      this.toast('Storage unavailable. Export your campaign from the menu.');
  }
  toast(text: string) {
    const div = el('notice');
    div.textContent = text;
    div.classList.add('up');
    clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => div.classList.remove('up'), 2600);
  }
}
