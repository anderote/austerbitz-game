import { entryRoads } from './entry-roads';
import { fieldAction, type FieldAction } from './named-actions';
import { RearGuard } from './rear-guard';
import { fieldRole } from './colour-party';
import { marches } from './march-routes';
import { FieldMarch } from './field-march';
import { scene } from './road';
import { FieldRelief } from './field-relief';
import { ImperialReserve, type Commitment } from './imperial-reserve';
import type { Battle, Squad } from './battle';
import { Convoys } from './convoys';
import { Party } from './procession';
import { Crossing } from './crossing';
import { passage, shortfall, type Evacuation } from './passage';
import {
  canLeaveOnOrders,
  docket,
  loads,
  orderBook,
  stationNames,
  type Instruction,
  type Station,
  type DispatchOrders,
} from './orders-book';
import { WaterChain } from './water-chain';
import { RussianMovements } from './russian-movements';
import { fieldDecisions, carriedOrder, type FieldDecision } from './russian-orders';
import { battery, mounted } from './units';
import { dist2, order, type Point } from './world';
import { Spatial } from './spatial';
import type { Mob } from './battle';
import { orderSites, applyPosting } from './order-sites';

export type OrdersReport = {
  lostCrossing?:true;
  imperial?: Commitment;
  choice?: FieldDecision;
  homes?: number;
  boats?: {saved:number;total:number};
  survivors?: { mustered: number; started: number };
  crossing?: Evacuation;
  given: number;
  met: number;
  post?: string;
  escorts: number;
  saved: number;
  lost: number;
  carts: number;
  pact?: boolean;
  withdrawal?: boolean;
  decisive?: boolean;
  note: string;
};
export type OrderMark = Point & {
  name: string;
  index: number;
  progress: number;
  guard: number;
  contested: boolean;
  occupation?: number;
  enemyHeld?: boolean;
  radius: number;
  goal?: boolean;
  waypost?: boolean;
};
export const dutyRadius = 9;
export const orderText: Record<Instruction['action'], string> = {
  scout: 'Send a company to the lookout. Mounted scouts report twice as fast.',
  bucket: 'Halt men at the well to fight the fire. Each additional company inside the ring helps.',
  breach: 'Bombard the obstruction or halt a company at the gate and let its pioneers open the way.',
  evacuate: 'Move several companies into the wide ring together. Hold the centre clear for five seconds.',
  choose: 'Secure the post, then choose what to send down the road.',
  intercept: 'Block the lead wagon inside its moving ring. Keep it clear of enemy troops until you take it.',
  stand: 'Hold the gold ring. Enemy occupation stops the clock.',
  take: 'Visit each gold ring in any order. Each flag stays up once secured.',
  link: 'Keep soldiers in both rings at the same time.',
  pull: 'Halt in each ring until the wheels are free.',
  supply: 'Stop at each post to deliver stores from the train.',
  relieve: 'Reinforce the marked sector. Stay until the neighbours reform.',
  retire: 'Bring a company back to the marked line and halt there.',
  escort:
    'Send a company to each party to start it moving. Protect the column on its way to the striped flag.',
  cross:
    'Post a company at each bridgehead. Protect the crews on both banks for ' +
    passage.seconds +
    ' seconds. Get ' +
    passage.foot.toLocaleString('en-US') +
    ' marchers and ' +
    passage.wagons +
    ' wagons across. Keep both lanes open until the last party passes. Send a screen beyond the ice.',
  accord: 'Send a company to the truce post, then choose whether to accept the terms.',
  bell: 'Send a company to the ferry, then ring the bell after the ledger arrives.',
};
const extra: Partial<Record<NonNullable<Instruction['special']>, string>> = {
  square: 'Choose Square for the company holding this position.',
  colours: 'A bearer or captain must survive in each company.',
  musician: 'The signal travels faster with musicians.',
  balloon: 'The observation party can reveal the next reserve.',
  reserve: 'Station an unengaged company here.',
  lamp: 'Relight the lamps before the light fails.',
  fog: 'Visibility is poor until the signal.',
  debris: 'The direct road is blocked.',
  fire: 'Stay off the burning street.',
  dusk: 'The dead are rising on the road.',
};
export function describeOrder(s: Instruction) {
  const text =
    s.action === 'take' && s.choice
      ? 'Occupy ' + (s.at.length - 1) + ' of the marked sites.'
      : orderText[s.action];
  return (s.brief ?? text) + (s.special && extra[s.special] ? ' ' + extra[s.special] : '');
}
export class FieldOrders {
  readonly number: number;
  readonly script: DispatchOrders;
  readonly sites: Record<Station, Point>;
  marks: OrderMark[] = [];
  parties: Party[] = [];
  private convoys!: Convoys;
  get traffic(){
    return this.crossing?.parties ?? this.convoys.traffic;
  }
  readonly crossing?: Crossing;
  readonly march?: FieldMarch;
  readonly relief?: FieldRelief;
  readonly imperial?: ImperialReserve;
  readonly orders: string[] = [];
  readonly fires: (Point & { radius: number })[] = [];
  private sentry = new Spatial<Mob>();
  private action = 0;
  private until = 0;
  private lastNav?: object;
  private cut = 0;
  private guided = new Set<number>();
  private enabled = false;
  private live = false;
  private wave = 0;
  private arrive = 0;
  index = 0;
  posting = 0;
  started = 0;
  time = 0;
  // Only the companies doing the work earn service, once per successful battle.
  rearGuard?: RearGuard;
  private detachment = new Set<number>();
  private readonly assembled = new Set<number>();
  readonly contributors = new Set<number>();
  get orderAward() {
    const route = this.b.c.route;
    return !route || route.custom || route.replay ? 0 : route.grand ? 12 : 4;
  }
  get rallying() {
    return this.script.engagement === 'breakout' && this.index === 1;
  }
  get musterSize() {
    // Routing companies can still rally. Only permanent losses lower the target.
    let size = 0;
    for (const s of this.b.squads) if (s.men.length && !s.fleeing && ++size === 3) break;
    return Math.max(1, size);
  }
  elapsed = 0;
  pension = 0;
  cargo = 0;
  chain?: WaterChain;
  choice?: OrdersReport['choice'];
  private brought = 0;
  private survivors = 0;
  get escapeTarget() { return Math.ceil(this.brought * .4); }
  get underFlag(){
    return (this.script.engagement==='council' || this.script.engagement==='embarkation') && this.pact===undefined;
  }
  get ceremonial(){
    return this.script.engagement === 'entry';
  }
  get protectedCity(){
    return this.underFlag || (['council','embarkation','entry'].includes(this.script.engagement ?? '') && !!this.pact);
  }
  get options() {
    if(this.underFlag && this.script.engagement==='embarkation') return [
      ['Sign the terms','The garrison yields Alexandria. The road to the ships will remain open.'],
      ['Force a passage','Reject the terms. Protect your launches from the guns while the army embarks.'],
    ] as const;
    if(this.underFlag) return [
      ['Accept terms','Respect local law, religious worship and property. The garrison will withdraw without a fight.'],
      ['Demand the guns','The gates will be contested. Drive out the defenders and take their guns by force.'],
    ] as const;
    return this.step?.prompt ? fieldDecisions[this.step.prompt] : undefined;
  }
  escorts = 0;
  saved = 0;
  lost = 0;
  carts = 0;
  pact?: boolean;
  bell = false;
  withdrawal = false;
  failed = '';
  grace = 0;
  flash = 0;
  relieved = 0;
  revealed = false;
  readonly movements?: RussianMovements;
  readonly actionPlan?: FieldAction;
  readonly approaches: ReturnType<typeof entryRoads>;
  private planAt = 0;
  readonly previous: ReturnType<typeof carriedOrder>;
  constructor(
    readonly b: Battle,
    script: DispatchOrders,
  ) {
    if (script.engagement === 'entry') {
      this.pact = true;
      // A depleted regiment can still occupy an undefended capital.
      // Change only this posting, leaving future campaigns untouched.
      if (b.squads.filter(s=>s.men.length).length < 2) {
        script = {...script,path:script.path.map(s=>s.action==='link'
          ? {...s,action:'take' as const,name:'Inspect both posts',brief:'Halt the surviving company at each post in turn.'}
          : s)};
      }
    }
    this.script = script;
    this.movements = RussianMovements.create(this);
    this.previous = carriedOrder(b.c, script);
    this.revealed = !!this.previous?.scouts;
    this.number = docket(b.c) + 1;
    this.sites = orderSites(b.map, this.number, b.roads, script);
    if (script.engagement === 'march') {
      this.march = new FieldMarch(b, marches[scene(b.map).name]!);
      this.sites.gate = b.roads.space(this.march.second);
    }
    if (this.step?.action === 'cross') this.crossing = new Crossing(b, !!this.previous?.tools);
    if (!this.pick(b.c.route?.posting ?? 0)) this.pick(0);
    this.actionPlan = fieldAction(this);
    this.approaches = entryRoads(this);
    this.imperial = ImperialReserve.create(b, this);
    if (script.engagement === 'relief' || script.engagement==='landing') this.relief = new FieldRelief(b);
  }
  static create(b: Battle) {
    const script = orderBook(b.c);
    return script &&
      (b.squads.length >= 6 || script.engagement === 'march' || script.engagement === 'breakout' || script.engagement === 'entry')
      ? new FieldOrders(b, script)
      : undefined;
  }
  get active() {
    return this.enabled;
  }
  get step() {
    return this.script.path[this.index] as Instruction | undefined;
  }
  get count() {
    return this.script.path.length;
  }
  get complete() {
    return this.index === this.count && !this.failed;
  }
  get sustained() {
    return this.script.engagement === 'holdout' || this.script.engagement === 'sectors';
  }
  get extraction() {
    return canLeaveOnOrders(this.script);
  }
  // A completed extraction offers the player a choice. It never clears the field by itself.
  get canExtract() {
    return this.active && this.complete && this.extraction;
  }
  extracted = false;
  get post() {
    return this.script.posts?.[this.posting]?.[1];
  }
  // A step scheduled for a later wave must never block that wave.
  // Marching engagements and breakouts have their own reserve logic.
  get counterOrder() {
    const { wave, plan } = this.b;
    if (!this.enabled || this.failed || this.underFlag || this.pact || !wave || wave >= plan.waveCounts.length || this.movements?.sleeping) return;
    // The final train determines the moment to pull back. The pursuit
    // continues on its own timetable even when both bridges hold.
    if (this.crossing && wave > 1) return;
    // Dorogobuzh has one covering force. Cutting its road buys time
    // to hold the village before the next normal wave.
    if (this.script.engagement === 'pursuit' && wave > 1) return;
    switch (this.script.engagement) {
      case 'holdout':
      case 'sectors':
        return;
      case 'march':
      case 'breakout':
      case 'defence':
      case 'relief':
      case 'camp':
        return;
    }
    const step = this.script.path[wave - 1];
    if (!step || (step.wave ?? 1) > wave) return;
    // Leave ordinary timed holds under continuous pressure. A crest,
    // breach or stolen standard gets a response once secured.
    if (!this.script.engagement && step.action === 'stand') return;
    return step;
  }
  get waiting() {
    return this.b.state === 'fight' && this.wave > this.b.wave;
  }
  get decision() {
    return (
      !!this.step &&
      (this.step.action === 'accord' || this.step.action === 'bell' || this.step.action === 'choose') &&
      this.time >= this.step.seconds
    );
  }
  get detail() {
    if (this.ceremonial && this.complete) return 'Both guards are at their posts. The column can move on.';
    if ((this.sustained || this.script.victory) && this.complete) return 'Orders fulfilled. End battle for victory or continue fighting.';
    if (this.script.engagement === 'sectors')
      return 'Keep five soldiers in a ring with fewer than five enemies. Captured posts stay secure and stop receiving reinforcements.';
    if (this.script.engagement === 'holdout')
      return 'Keep five soldiers in the ring. The clock pauses while contested or empty. Finish both holds to win.';
    if (this.complete && this.script.engagement === 'camp')
      return 'Keep the hospital and wagons standing through the last attack.';
    if (this.complete)
      return this.canExtract
        ? 'The column can leave safely. End battle to take the win or stay and fight.'
        : 'Orders fulfilled. Defeat or rout the remaining enemy force.';
    if (this.rearGuard) return this.rearGuard.recovering
      ? 'Halt a surviving company at the dropped ' + this.rearGuard.papersName.toLowerCase() + ' for three seconds. Bring that same company back to the marked exit.'
      : this.rearGuard.instruction + ' and halt in the marked ring.';
    if (this.rallying)
      return (
        'Gather ' +
        (this.musterSize === 1 ? 'one company' : this.musterSize + ' companies') +
        ' inside the ring. Bring 12 men from each, or all survivors. Keep the centre clear for eight seconds.'
      );
    if (this.script.engagement === 'breakout' && this.index === 0)
      return 'Secure A or B for five seconds. The first road you open determines the exit. Expect pursuit.';
    if (this.march)
      return this.index
        ? this.march.instruction + '. Keep the gold ring clear for 12 s.'
        : this.march.route.advice;
    if (this.failed) return 'The objective is lost. Drive off the remaining waves to win.';
    if (this.script.engagement === 'colours' && this.step?.action === 'escort')
      return 'Keep a company within 15 m of the bearer. The flag stops if the escort falls behind.';
    if (!this.step)
      return this.b.hasCamp
        ? 'Keep the convoy safe until the field is clear.'
        : 'Hold the field with the troops you brought.';
    return (
      describeOrder(this.step) +
      (this.step.via
        ? ' A second company can cover the route through ' + stationNames[this.step.via].toLowerCase() + '.'
        : '')
    );
  }
  get objective() {
    if (this.failed) return this.failed;
    if (this.rearGuard?.recovering) return this.rearGuard.instruction;
    if (this.ceremonial && this.complete) return 'Guard mounted';
    if (this.sustained && this.complete) return 'Objectives secured';
    if (this.script.engagement === 'camp' && (this.waiting || this.complete))
      return 'Protect hospital and wagons';
    if (this.waiting) return 'Hold until wave ' + this.wave;
    if (this.march && this.index === 1) return 'Secure ' + this.march.second.name;
    return this.step?.name ?? (this.canExtract ? 'Extraction ready' : 'Hold the field');
  }
  // The landing is the operation. A fast charge can secure the exit in
  // advance but must cover it until the last company has formed up.
  private get lastBoat() {
    if (this.relief?.landing && this.index === this.count - 1)
      return this.relief.waves.at(-1);
  }
  get summary() {
    const s = this.step;
    if (this.failed) return 'Hold the field to win';
    if (!s && this.ceremonial) return 'Guard mounted';
    if (s?.special==='colours' && !this.time && this.marks[0]?.guard<0 && this.hasOfficer)
      return 'Officer or flag bearer required';
    if (!s) return this.canExtract ? 'End battle or stay and fight' : 'Orders fulfilled · Repel the enemy';
    if (this.time>=s.seconds && this.actionPlan?.delay)return this.actionPlan.delay;
    if (this.lastBoat && this.time >= s.seconds)
      return 'Cover the last boats · ' + Math.max(0,Math.ceil(this.lastBoat.due-this.b.time)) + ' s';
    if (this.script.engagement === 'holdout') {
      const m = this.marks[0];
      return (m.contested ? 'Contested' : m.guard < 0 ? 'Enter ring' : 'Holding') +
        ' · ' + Math.ceil(s.seconds - this.time) + ' s left';
    }
    if (this.script.engagement === 'sectors')
      return this.marks.map(m => m.name + ' ' + (m.progress >= 1 ? 'secured' :
        m.contested ? 'contested' : Math.floor(m.progress * 100) + '%')).join(' · ');
    if (s.action === 'intercept') {
      const m = this.marks[0];
      const gap = Math.round(Math.sqrt(dist2(m, this.marks[1])));
      return (
        (m.contested ? 'Contested' : m.guard >= 0 ? 'Stopped' : gap + ' m to exit') +
        ' · ' +
        Math.floor(this.time) +
        ' / ' +
        s.seconds +
        ' s'
      );
    }
    if (this.script.engagement === 'colours' && this.parties[0]?.released && this.parties[0].guard < 0)
      return 'Bearer halted · Escort within 15 m';
    if (this.waiting) return 'Next · ' + s.name;
    if (this.rearGuard?.recovering) return this.marks[0]?.contested ? 'Contested' : 'Halt · '+Math.floor(this.time)+'/3 s';
    if (this.rearGuard && this.marks[0]?.guard < 0 && !this.marks[0]?.contested) return this.rearGuard.instruction;
    if (s.action === 'bucket' && this.chain)
      return this.chain.alight+' burning · '+this.chain.standing+' saved · '+Math.floor(this.time)+'/'+s.seconds+' s';
    if (s.action === 'breach' && this.b.engineering.gate)
      return (this.b.engineering.gate.masonry?'Wall ':'Gate ')+Math.ceil(this.b.engineering.gate.remaining*100)+'% · Pioneers '+Math.floor(this.time)+'/'+s.seconds+' s';
    if (s.action === 'evacuate') return this.survivors + '/' + this.escapeTarget + ' in position · ' + Math.floor(this.time) + '/' + s.seconds + ' s';
    if (this.decision && this.underFlag) return this.script.engagement==='embarkation' ? 'The envoy awaits your answer' : 'The council awaits your answer';
    if (this.decision && this.options) return 'Issue one order';
    if (this.decision) return s.action === 'bell' ? 'Ring the bell' : 'Answer the envoy';
    if (s.action === 'cross') return this.crossing!.status;
    if (this.march && this.index === 1 && this.marks[0]?.guard < 0) return this.march.instruction;
    if (this.script.engagement === 'breakout' && !this.rallying) {
      const active = this.marks.find((m) => m.guard >= 0);
      if (!active) return 'Choose A or B · 5 s';
      return (
        (active.contested ? 'Contested' : active.enemyHeld ? 'Retaking' : 'Opening') +
        ' ' +
        (active.index ? 'B' : 'A') +
        ' · ' +
        Math.floor(active.progress * s.seconds) +
        '/5 s'
      );
    }
    const enemy = this.rallying ? undefined : this.marks.find((m) => m.enemyHeld);
    if (enemy) {
      const name = String.fromCharCode(65 + enemy.index);
      return !enemy.contested && enemy.guard >= 0
        ? 'Retaking ' + name + ' · ' + Math.ceil((enemy.occupation ?? 0) * 1.5) + ' s'
        : 'Enemy holds ' + name + ' · Retake the ring';
    }
    if (s.action === 'escort') {
      if (!this.parties.length) return 'Escort ' + s.loads!.length + ' ' + loads[s.loads![0]].toLowerCase();
      const total = this.parties.length;
      const arrived = this.parties.reduce((n, p) => n + Number(p.safe), 0);
      const entering = this.parties.filter(p=>p.approaching).length;
      if (s.berths && this.parties.some(p=>p.aboard)) {
        const afloat = this.parties.filter(p=>p.aboard && !p.settled).length;
        if (afloat) return arrived+'/'+total+' clear · '+afloat+' sailing';
      }
      const wait = this.parties.filter((p) => !p.released).length;
      return (
        arrived +
        '/' +
        total +
        ' safe' +
        (this.parties.some((p) => p.blocked)
          ? ' · Road blocked'
          : entering ? ' · '+entering+' on approach'
          : wait
            ? ' · ' + wait + ' waiting'
            : this.parties.some((p) => p.distress)
              ? ' · Under attack'
              : ' · Under way')
      );
    }
    if (this.rallying)
      return (
        (this.marks[0]?.contested ? 'Contested · ' : this.marks[0]?.enemyHeld ? 'Retake · ' : '') +
        Math.min(this.assembled.size, this.musterSize) +
        '/' +
        this.musterSize +
        ' companies · ' +
        Math.floor(this.time) +
        '/8 s'
      );
    const count = this.required;
    if (s.action === 'take' || s.action === 'pull' || s.action === 'supply')
      return this.arrive + '/' + count + ' secured · ' + s.seconds + ' s each';
    const any = this.marks.some((p) => p.contested);
    return (
      (any ? 'Contested · ' : '') +
      Math.floor(this.time) +
      ' / ' +
      s.seconds +
      ' s' +
      (s.action === 'link' ? ' · Two posts' : '')
    );
  }
  get ratio() {
    const s = this.step;
    if (!s) return 1;
    if (this.waiting) return 0;
    if (s.action === 'cross') return this.crossing!.ratio;
    if (s.action === 'escort')
      return (
        this.parties.reduce((n, p) => n + (p.settled ? 1 : p.released ? 0.4 : 0), 0) /
        Math.max(1, this.parties.length)
      );
    if (this.rearGuard?.recovering) return this.marks[0].progress;
    if (this.partial) return Math.min(1, this.marks.reduce((n, p) => n + p.progress, 0) / this.required);
    return Math.min(1, this.time / s.seconds);
  }
  private get partial() {
    return ['pull', 'take', 'supply'].includes(this.step!.action);
  }
  private get required() {
    return this.step!.at.length - Number(!!this.step!.choice);
  }
  pick(posting: number) {
    if (
      this.b.state !== 'deploy' ||
      !Number.isInteger(posting) ||
      posting < 0 ||
      posting >= (this.script.posts?.length ?? 1)
    )
      return false;
    this.posting = posting;
    applyPosting(this.sites, this.number, this.script, posting);
    this.convoys=new Convoys(this);
    this.prepare(false);
    return true;
  }
  begin() {
    // An open city is occupied without a pitched battle. Its guard
    // still needs orders and the campaign still needs a field return.
    if (!this.b.waveSize && this.script.engagement !== 'entry') return;
    this.enabled = true;
    this.brought = this.b.squads.reduce((n, s) => n + s.men.length, 0);
    this.relief?.begin();
    if (this.previous) this.b.message(this.previous.text, true);
    if(this.script.path.some(s=>s.action==='bucket'))this.chain=new WaterChain(this);
    const posts = this.script.posts;
    if (posts && [49, 84, 143].includes(this.number)) {
      const others = posts.filter((_, i) => i !== this.posting).map(([s]) => this.sites[s]);
      const candidates = this.b.wings.slice();
      for (const at of others) {
        candidates.sort((a, b) => dist2(a.at, at) - dist2(b.at, at));
        const wing = candidates.shift();
        wing?.assign({ x: at.x, z: at.z + 1 }, this.b.roads);
      }
    }
    this.prepare(true);
  }
  private marker(name: string, p: Point, index: number, radius = dutyRadius): OrderMark {
    return { name, index, x: p.x, z: p.z, progress: 0, guard: -1, contested: false, radius };
  }
  private prepare(run: boolean) {
    this.time = this.elapsed = this.arrive = this.action = this.until = 0;
    this.live = false;
    this.guided.clear();
    this.detachment.clear();
    this.started = this.b.time;
    this.parties = [];
    this.marks = [];
    const s = this.step;
    this.wave = Math.min(s?.wave ?? 1, this.b.plan.waveCounts.length);
    if (!s) return;
    this.marks = s.at.map((k, i) => {
      let name = s.labels?.[i] ?? (k === 'seat' && this.post ? this.post : stationNames[k]);
      if (this.script.engagement === 'breakout') {
        if (this.rallying) name = this.sites.seat.x < 0 ? 'West exit' : 'East exit';
        else name = i ? 'East road' : 'West road';
      } else if (this.march) name = this.index ? this.march.second.name : this.march.route.first.name;
      else if (this.b.c.route?.custom) name = s.name;
      return this.marker(
        name,
        this.sites[k],
        i,
        s.action === 'evacuate' ? 31 : this.rallying ? 24 : s.action === 'cross' ? 11.4 : dutyRadius,
      );
    });
    if ((s.action === 'escort' || s.action === 'intercept') && s.to) {
      if (s.via) {
        const guard = this.marker(
          'Cover ' + stationNames[s.via].toLowerCase(),
          this.sites[s.via],
          this.marks.length,
        );
        guard.waypost = true;
        this.marks.push(guard);
      }
      const exits = s.berths ? Object.entries(s.berths).map(([load, station]) =>
        [(load === 'wounded' ? 'Hospital' : load === 'train' ? 'Stores' : loads[load as keyof typeof loads])+' pier', this.sites[station]] as const) : [['Exit', this.sites[s.to]] as const];
      for (const [label, at] of exits) {
        const goal = this.marker(label, at, this.marks.length, 4.5);
        goal.goal = true;
        this.marks.push(goal);
      }
    }
    if (run && !this.waiting) this.activate();
  }
  private activate() {
    if (this.live || !this.step) return;
    const s = this.step;
    const b = this.b;
    this.live = true;
    this.started = b.time;
    this.flash = b.time + 4;
    if (this.index > 0 && !this.march) b.message('Headquarters · ' + s.name);
    // Follow a successful assault in bounds. Only the additional line
    // battalions move up. The player's detachments still have to take the
    // gate and hold the ground, and any named diversion keeps its orders.
    if (
      b.plan.army &&
      this.index > 0 &&
      this.marks.length === 1 &&
      ((this.script.engagement === 'assault' && (s.action === 'breach' || s.action === 'stand')) ||
        (this.script.engagement === 'sectors' && s.action === 'take'))
    ) {
      const mark = this.marks[0];
      const flanks =
        s.action === 'breach'
          ? [
              [-23, 11],
              [23, 11],
              [-42, 21],
              [42, 21],
            ]
          : [
              [-12, 9],
              [12, 9],
              [-30, 17],
              [30, 17],
              [-44, 28],
              [44, 28],
            ];
      const line = b.wings.filter((w) => w.formation);
      for (const [i, [dx, dz]] of flanks.entries()) {
        line[i]?.assign({ x: mark.x + dx, z: mark.z + dz }, b.roads);
      }
    }
    if (s.action === 'bucket') this.chain?.begin();
    if (s.action === 'intercept') this.marks[0].name = 'Lead wagon';
    if (s.action === 'escort' || s.action === 'intercept') this.parties=this.convoys.activate(s);
    else if (s.action === 'cross') this.parties=this.crossing!.parties;
    if (s.special === 'fire' || s.special === 'debris') {
      const origin = this.sites[this.posting ? 'orchard' : 'gate'];
      this.fires.push({ ...origin, radius: 5 });
      b.obstructStreet(origin, s.special === 'fire');
    }
    if (s.special === 'dusk') {
      const pt = this.number === 143 ? { x: 0, z: -16 } : this.sites.upper;
      this.rising(pt, this.number === 143 ? 176 : 64, 0);
      b.message('They are rising along the old road!', true);
    }
    if (s.action === 'relieve') {
      this.relieved = b.askForRelief(this.marks[0]);
    }
  }
  eligible(s: Squad) {
    if (this.march) return this.march.eligible(s);
    if (this.rearGuard && !this.rearGuard.accepts(s)) return false;
    return (
      this.step?.special !== 'colours' ||
      s.officer ||
      s.men.some((p) => fieldRole(p) === 'bearer' && p.hp > 0) ||
      !this.hasOfficer
    );
  }
  // A dispatch to intercept aims ahead on the same navigable road. When
  // already escorting the standard, send its guard to the return flag.
  destination(mark: OrderMark): Point {
    const p = this.parties[0];
    if (this.step?.action === 'intercept' && p && mark.guard < 0) {
      return p.ahead(this.b.roads, 12);
    }
    if (this.script.engagement === 'colours' && p?.released && p.guard >= 0) return p.stops[0];
    return { x: mark.x, z: mark.z };
  }
  detailFor(preferred: Squad, at: Point) {
    if (preferred.men.length && !preferred.routing && !preferred.fleeing && this.eligible(preferred))
      return preferred;
    // Keep explicit orders, but if the selected company cannot serve,
    // offer the nearest foot guard before horsemen or an artillery crew.
    let best = preferred, score = Infinity;
    for (const s of this.b.squads) {
      if (s.routing || s.fleeing || !s.men.length || !this.eligible(s)) continue;
      const arm = this.b.c.companies[s.id].arm;
      const rank = this.ceremonial ? battery(arm) ? 2 : mounted(arm) ? 1 : 0 : 0;
      const cost = rank * 1e7 + dist2(s.at, at);
      if (cost < score) { best = s; score = cost; }
    }
    return best;
  }
  // Preview a simultaneous order for the two marked posts. When the player
  // selected a group, only those companies may be dispatched. Otherwise
  // name the two closest free companies before the order is given.
  pair(selected: readonly number[]) {
    if (
      this.b.state !== 'fight' ||
      this.waiting ||
      this.marks.length !== 2 ||
      (this.step?.action !== 'link' && this.step?.action !== 'cross' && this.step?.action !== 'bucket')
    )
      return;
    const explicit = selected.length >= 2;
    const pool = this.b.squads.filter(
      (s) =>
        !s.routing &&
        !s.refit &&
        !s.order.station &&
        !s.queue.length &&
        s.men.length >= 5 &&
        !battery(this.b.c.companies[s.id].arm) &&
        this.eligible(s) &&
        (!explicit || selected.includes(s.id)),
    );
    if (pool.length < 2) return;
    const [a, b] = this.marks;
    const score = (s: Squad, post: OrderMark) => {
      if (post.guard === s.id || dist2(s.order, post) <= post.radius ** 2) return -1e6;
      return dist2(s.at, post) + Math.max(0, 24 - s.men.length) * 10;
    };
    let best = Infinity,
      pair: [Squad, Squad] | undefined;
    for (const l of pool)
      for (const r of pool) {
        if (l === r) continue;
        const cost = score(l, a) + score(r, b);
        if (cost < best) {
          best = cost;
          pair = [l, r];
        }
      }
    if (!pair) return;
    return pair.map((s, i) => ({ s, post: this.marks[i], hold: score(s, this.marks[i]) < 0 }));
  }
  dispatchPair(ids: readonly number[]) {
    const pair = this.pair(ids);
    if (!pair || ids.length !== 2 || pair.some(({ s }, i) => s.id !== ids[i])) return false;
    const moves = pair
      .filter((p) => !p.hold)
      .map(({ s, post }) => ({
        id: s.id,
        to: order(
          post,
          { ...s.order, files: Math.min(18, s.men.length), station: false },
          undefined,
          s.men.length,
          this.b.map,
        ),
      }));
    // Commit both routes together or leave the existing orders untouched.
    return moves.length > 0 && this.b.moveGroup(moves, false, false, true) === moves.length;
  }
  guard(at: Point, radius = dutyRadius, halt = false, muster = false) {
    const r2 = radius * radius;
    if (muster) this.assembled.clear();
    let found = -1,
      best = 0;
    for (const s of this.b.squads) {
      if (
        s.routing ||
        (muster && s.fleeing) ||
        !s.men.length ||
        Math.abs(s.at.x - at.x) > radius + 50 ||
        Math.abs(s.at.z - at.z) > radius + 50
      )
        continue;
      // Only a company actually ordered to a demolition site can set
      // charges. Stray files from a formation passing through cannot pick
      // the route for the player.
      if (this.step?.commit && dist2(s.order,at)>r2) continue;
      if (this.step?.special === 'square' && s.formation !== 'square') continue;
      if (this.step?.special === 'reserve' && s.firing) continue;
      if (!this.eligible(s)) continue;
      let n = 0;
      const needed = Math.min(muster ? 12 : 5, s.men.length);
      for (const p of s.men)
        if (p.hp > 0 && (!halt || !p.moving) && dist2(p, at) <= r2) {
          if (++n >= 12) break;
        }
      if (muster && n >= needed) this.assembled.add(s.id);
      if (n >= needed && n > best) {
        found = s.id;
        best = n;
      }
    }
    return found;
  }
  private get hasOfficer() {
    return this.b.squads.some((s) => !s.fleeing && s.men.length &&
      (s.officer || s.men.some((p) => p.hp > 0 && fieldRole(p) === 'bearer')));
  }
  threat(at: Point, r: number) {
    let n = 0;
    for (const m of this.sentry.near(at, r)) {
      if (m.health > 0 && !(m.troop && this.b.ceasefire) && !m.troop?.unit.retreat && dist2(m, at) < r * r && ++n === 20) break;
    }
    return n;
  }
  rising(point: Point, n: number, goal: number) {
    const b = this.b;
    for (let i = 0; i < n; i++) {
      const dx = (i % 19) - 9,
        dz = Math.floor(i / 19);
      b.revenant(
        { x: point.x + dx * 1.03, z: point.z - dz * 1.1 },
        i % 17 === 3 ? 'brute' : i % 6 === 2 ? 'runner' : 'lost',
        goal + dx,
      );
    }
  }
  private inspect(mark: OrderMark, stop: boolean, dt: number) {
    mark.guard = this.guard(mark, mark.radius, stop, this.rallying);
    let hostile = 0,
      occupiers = 0;
    // Marching through a ring or a horde passing through it interrupts
    // the task. Only an assigned regiment can take possession of the post.
    const radius = this.march || this.rallying ? 11 : 5;
    for (const m of this.sentry.near(mark, radius)) {
      if (m.health <= 0 || (m.troop && this.b.ceasefire) || m.troop?.unit.retreat || dist2(m, mark) >= radius * radius) continue;
      hostile++;
      if (m.troop?.unit.drill?.mark === mark && ++occupiers === 5) break;
    }
    mark.contested = hostile >= 5;
    const friendly = mark.guard >= 0;
    if (!this.decision && this.step?.action !== 'intercept') {
      const score = mark.occupation ?? 0;
      if (occupiers >= 5 && !friendly) mark.occupation = Math.min(1, score + dt / 3);
      else if (!mark.contested && friendly) mark.occupation = Math.max(0, score - dt / 1.5);
      else if (!mark.enemyHeld) mark.occupation = Math.max(0, score - dt / 3);
      const report = this.b.command?.report;
      if (mark.occupation === 1 && !mark.enemyHeld) {
        mark.enemyHeld = true;
        if (report) report.captured = (report.captured ?? 0) + 1;
        this.b.message('Enemy flag at ' + mark.name + ' · Retake the ring', true);
      } else if (!mark.occupation && mark.enemyHeld) {
        mark.enemyHeld = false;
        if (report) report.retaken = (report.retaken ?? 0) + 1;
        this.b.message(mark.name + ' retaken');
        this.b.effects.push({ kind: 'rally', x: mark.x, z: mark.z, ci: mark.guard });
      }
    }
    return friendly && !mark.contested && !mark.enemyHeld;
  }
  private intercept(dt: number) {
    const marker = this.marks[0],
      lead = this.parties[0];
    const secured = this.inspect(marker, false, dt);
    const blocking = marker.guard >= 0;
    for (const cart of this.parties) {
      cart.waiting = this.elapsed < cart.delay;
      cart.released = !cart.waiting;
      if (cart.released) cart.advance(this.b.roads, blocking ? 0 : dt);
    }
    marker.x = lead.x;
    marker.z = lead.z;
    this.time = secured ? this.time + dt : Math.max(0, this.time - dt);
    marker.progress = this.time / this.step!.seconds;
    if (lead.done) {
      this.convoys.intercept(this.parties);
      this.failed = 'The column escaped';
      this.parties = [];
      this.marks = [];
      this.b.message('Column escaped · Hold the field to win', true);
    } else if (marker.progress >= 1) {
      // Start the return journey where the interception happened.
      this.sites[this.step!.at[0]] = { x: lead.x, z: lead.z };
      this.convoys.intercept(this.parties,this.script.path[this.index+1]);
      this.finishStep();
    }
  }
  private moveParties(dt: number) {
    const b = this.b;
    const step = this.step!;
    let done = true;
    for (let i = 0; i < step.at.length; i++) {
      const marker = this.marks[i];
      if (!this.guided.has(i) && this.inspect(marker, false, dt)) {
        this.guided.add(i);
        this.detachment.add(marker.guard);
        this.contributors.add(marker.guard);
        marker.progress = 1;
      }
    }
    if (this.guided.size) this.until += dt;
    for (const p of this.parties) {
      if (p.settled) continue;
      done = false;
      if (p.aboard) {
        if (!p.aboard.hull) p.hit(100);
        continue;
      }
      if (p.approaching) continue;
      if (step.berths && !p.released && p !== this.parties[0]) {
        // Give the priority party the lead. Once it reaches the waterfront
        // the two remaining parties can move down their own streets together.
        const leader = this.parties[0];
        if (!leader.settled && !leader.aboard &&
            (leader.approaching || dist2(leader, leader.stops[0]) > 14 ** 2)) continue;
      }
      p.released = this.guided.has(p.lane);
      p.waiting = !p.released || p.delay > this.until;
      if (p.waiting) continue;
      const n = this.threat(p, 4.2);
      const bearer = this.script.engagement === 'colours';
      const support = bearer ? this.guard(p, 15) : n > 0 ? this.guard(p, 13) : -1;
      p.distress = n > 0;
      p.guard = support;
      if (support >= 0) this.contributors.add(support);
      if (n) p.hit(dt * Math.min(19, n * 2) * (support >= 0 ? 0.28 : 1));
      if (b.ice?.open(p.x, p.z)) p.hit(65);
      p.advance(
        b.roads,
        p.strength > 0 && (!bearer || support >= 0) ? this.convoys.spaceFor(p,dt * (n > 2 && support < 0 ? 0.48 : 1)) : 0,
      );
      if(p.done && !bearer) {
        if (this.actionPlan?.embark) this.actionPlan.embark(p);
        else this.convoys.leave(p,b.roads);
      }
    }
    for (const m of this.marks) {
      if (m.goal) continue;
      if (m.waypost) {
        m.progress = this.inspect(m, false, dt) ? 1 : 0;
        continue;
      }
      if (this.guided.has(m.index)) {
        const p = this.parties.find((t) => t.lane === m.index && !t.settled && !t.aboard);
        if (p?.approaching) {
          m.name='Awaiting '+loads[p.cargo].toLowerCase();
          m.progress=0.4;
          continue;
        }
        if (p) {
          m.name = loads[p.cargo];
          m.x = p.x;
          m.z = p.z;
          m.contested = p.distress;
          m.guard = p.guard;
          m.radius = 4.5;
          m.progress = 0.9;
        } else m.progress = 1;
      }
    }
    if (!done) return;
    const safe = this.parties.filter((p) => p.safe);
    this.escorts += safe.length;
    for (const p of this.parties) {
      this.saved += p.safe ? p.survivors : 0;
      this.lost += p.loss;
      this.carts += Number(p.cargo === 'train' && p.safe);
    }
    if (
      safe.length < Math.ceil(this.parties.length * 0.5) ||
      this.parties.some((p) => !p.safe && ['drummer', 'register', 'relic', 'flag'].includes(p.cargo))
    ) {
      this.failed = 'The escort was lost';
    } else {
      if (this.script.engagement === 'colours') b.duty?.returnStandard(safe[0], this.number);
      this.finishStep();
    }
  }
  private hold(dt: number) {
    const s = this.step!,
      stop = !!s.commit || ['pull', 'supply', 'retire', 'bucket', 'breach'].includes(s.action);
    let held = true,
      boost = 1;
    for (const p of this.marks) {
      if (this.partial && p.progress >= 1) continue;
      const manned = this.inspect(p, stop, dt);
      if (this.partial && p.enemyHeld && p.contested)
        p.progress = Math.max(0, p.progress - (dt * 0.5) / s.seconds);
      if (!manned || (this.rallying && this.assembled.size < this.musterSize)) held = false;
      const co = this.b.squads[p.guard];
      if (s.special === 'musician' && (co?.drums || co?.fifes)) boost = 1.6;
      if (s.action === 'scout' && co && mounted(this.b.c.companies[co.id].arm)) boost = 2;
      if (s.action === 'bucket' && manned) {
        let hands = 0;
        for (const unit of this.b.squads) if (!unit.routing && dist2(unit.at, p) < p.radius ** 2) hands++;
        boost = Math.max(boost, 1 + Math.min(2, Math.max(0, hands - 1)) * .45);
      }
      if (s.action === 'evacuate') {
        let count = 0, ready = 0;
        for (const unit of this.b.squads) {
          if (unit.routing || unit.fleeing) continue;
          let inRange = 0;
          for (const soldier of unit.men) if (soldier.hp > 0 && !soldier.fled) {
            ready++;
            if (dist2(soldier,p) <= p.radius ** 2) inRange++;
          }
          if (inRange >= 5) this.contributors.add(unit.id);
          count += inRange;
        }
        this.survivors = count;
        if (ready < this.escapeTarget && this.b.squads.reduce((n,s) => n+s.men.length,0) < this.escapeTarget && !this.b.hospital?.teams.length && !this.b.hospital?.beds.length) {
          this.failed = 'Too few survivors · Fight through the encirclement';
          this.b.message(this.failed, true);
          return;
        }
        if (count < this.escapeTarget) held = false;
      }
      if (this.partial && manned) {
        p.progress = Math.min(1, p.progress + (dt * boost) / s.seconds);
        if (p.progress >= 1) {
          this.arrive++;
          this.actionPlan?.taken?.(p);
          if (this.script.engagement === 'sectors') this.b.message(p.name + ' captured · Reinforcements cut off', true);
          this.detachment.add(p.guard);
          this.contributors.add(p.guard);
          if (s.choice)
            this.sites.seat =
              this.script.engagement === 'breakout'
                ? this.sites[p.index ? 'east' : 'west']
                : { x: p.x, z: p.z };
          if (this.script.engagement === 'breakout') break;
          this.b.effects.push({ kind: 'rally', x: p.x, z: p.z, ci: p.guard });
          // A single decision must have one result even when both rings fill in the same tick.
          if (s.choice && this.arrive >= this.required) break;
        }
      }
    }
    if (this.partial) {
      if (this.arrive >= this.required) this.finishStep();
      return;
    }
    if (!this.decision) {
      if (held) this.time = Math.min(s.seconds, this.time + dt * boost);
      else if (this.rallying || s.action === 'evacuate') this.time = 0;
      else if (this.script.engagement !== 'holdout' && this.marks.some((m) => m.contested)) this.time = Math.max(0, this.time - dt * 0.5);
      for (const p of this.marks) p.progress = this.time / s.seconds;
    }
    if (s.prompt === 'signal' && held && this.decision && !this.detachment.size) this.detachment.add(this.marks[0].guard);
    if (s.action==='bucket')this.chain?.pour(this.time/s.seconds);
    if (this.time >= s.seconds && !this.decision && !this.lastBoat && !this.actionPlan?.delay &&
        (!this.relief?.landing && !this.actionPlan?.fleet || held)) this.finishStep();
  }
  respond(agree: boolean) {
    if (!this.enabled || this.b.state !== 'fight' || !this.decision) return false;
    if (this.step!.prompt) {
      const prompt = this.step!.prompt;
      this.choice = { prompt, first: agree };
      this.b.message(fieldDecisions[prompt][agree ? 0 : 1][0], true);
      if (prompt === 'market' && agree) this.cargo = 24;
      if (prompt === 'signal' && agree) this.movements?.beacon();
      if (prompt === 'horses' && !agree) this.cargo = 36;
    } else if (this.step!.action === 'accord') {
      this.pact = agree;
      this.b.answerTruce(agree, this.script.engagement);
      this.actionPlan?.terms?.(agree);
      if (agree) this.pension += 3;
      else this.b.resolve = Math.min(100, this.b.resolve + 8);
    } else {
      if (!agree) return false;
      this.bell = true;
      this.b.message('The ledger is aboard. The last bell rings.', true);
    }
    this.finishStep();
    return true;
  }
  private finishStep() {
    const s = this.step!;
    if (this.rallying) for (const id of this.assembled) this.contributors.add(id);
    else if (!this.partial && s.action !== 'escort')
      for (const m of this.marks) if (m.guard >= 0 && !m.goal && !m.waypost) this.contributors.add(m.guard);
    if (this.script.path[this.index+1]?.action === 'retire') {
      if (!this.detachment.size) for (const m of this.marks)
        if (m.guard >= 0 && !m.goal && !m.waypost) this.detachment.add(m.guard);
      this.rearGuard = new RearGuard(this, s.prompt === 'signal' || !!s.papers, this.detachment, s.papers);
    } else this.rearGuard = undefined;
    if (this.march && !this.index) this.march.dispatch(this.marks[0].guard);
    this.orders.push(this.march ? this.objective : s.name);
    if(s.action==='bucket'&&this.chain){
      this.chain.pour(1);
      this.pension+=this.chain.standing*2;
    }
    this.actionPlan?.secured?.(this.index);
    if (s.action === 'breach') this.b.engineering.breach();
    if (s.action === 'relieve') this.b.returnRelief();
    if (s.special === 'balloon' || s.action === 'scout') this.revealed = true;
    if (s.action === 'supply') this.b.resolve = Math.min(100, this.b.resolve + 4);
    this.pension += s.action === 'escort' ? 5 : 3;
    this.index++;
    if (this.complete)
      this.b.message(
        this.ceremonial ? 'Guard mounted · Entry complete' :
        this.sustained ? 'Objectives secured · End battle for victory' : this.canExtract
          ? 'Route secure · End battle to leave or stay and fight'
          : 'Orders fulfilled · Repel the remaining enemy',
        true,
      );
    this.prepare(true);
  }
  update(dt: number) {
    if (this.enabled) {
      this.movements?.update();
      this.actionPlan?.fleet?.update();
      if (this.actionPlan && this.b.time >= this.planAt) {
        this.planAt = this.b.time + 0.25;
        this.actionPlan.update();
      }
      if(this.chain && (this.index===0||this.step?.action==='bucket'))this.chain.update();
      this.b.engineering.update(dt);
      this.convoys.step(dt,this.b.roads);
      this.imperial?.update();
      this.relief?.update();
    }
    if (this.enabled && this.script.engagement === 'camp' && !this.failed) {
      const lost = this.b.base.find((site) => (site.id === 'ward' || site.id === 'wagons') && !site.life);
      if (lost) {
        this.failed =
          (lost.id === 'ward' ? 'Hospital' : 'Baggage train') + ' lost · Repel the remaining enemy';
        this.b.message(this.failed, true);
        this.marks.length = 0;
      }
    }
    if (!this.enabled || !this.step || this.failed || this.waiting) return;
    if (!this.live) this.activate();
    if (this.step.action === 'breach' && this.b.engineering.gate?.remaining === 0) {
      this.finishStep();
      return;
    }
    this.elapsed += dt;
    const b = this.b,
      s = this.step;
    if (this.lastNav !== b.roads || this.cut !== b.roads.revision) {
      this.lastNav = b.roads;
      this.cut = b.roads.revision;
      for (const mark of this.marks) {
        const pt = b.roads.space(mark);
        mark.x = pt.x;
        mark.z = pt.z;
      }
    }
    this.action -= dt;
    // Mission bookkeeping uses a slower pulse. The actual columns walk
    // every fixed tick so the moving escorts stay in time with the line.
    if (this.action <= 0) {
      this.sentry.update(b.mobs);
      this.action = 0.16;
    }
    if (this.rearGuard) {
      this.rearGuard.update();
      if(this.rearGuard.recovering) {
        this.rearGuard.retrieve(dt,this.inspect(this.marks[0],true,dt));
        return;
      }
    }
    if (s.action === 'cross') {
      const c = this.crossing!;
      c.update(this, dt);
      for (const mark of this.marks) {
        const crews = c.crews.filter((p) => p.lane === mark.index);
        mark.progress = c.clock / passage.seconds;
        mark.guard = crews[0].guard;
        mark.contested = crews.some((p) => p.health < 45 || p.attack > 0);
        mark.name =
          (mark.index ? 'Wagons' : 'Foot') +
          ' · ' +
          Math.round(Math.min(...crews.map((p) => p.health))) +
          '%';
      }
      if (c.finished) {
        this.saved = c.rescued;
        this.lost = c.casualties;
        this.carts = c.carts;
        this.escorts = c.parties.filter((p) => p.done).length;
        if (!c.kept) this.failed = 'Crossing failed · Needed ' + shortfall(c.rescued, c.carts);
        else this.finishStep();
      }
    } else if (s.action === 'intercept') this.intercept(dt);
    else if (s.action === 'escort') this.moveParties(dt);
    else this.hold(dt);
  }
  clearField(dt: number) {
    if (!this.enabled || this.complete || this.failed) return true;
    if (!this.grace) {
      this.grace = (this.crossing && !this.index ? 160 : 55) + Math.max(0, this.count - this.index - 1) * 36;
      this.b.message('Field clear · Finish the orders before the column leaves');
    }
    this.grace = Math.max(0, this.grace - dt);
    if (!this.grace) this.failed = 'The regiment missed the departing column';
    return !!this.failed;
  }
  result(): OrdersReport | undefined {
    if (!this.enabled) return;
    return {
      imperial: this.imperial?.report,
      choice: this.choice,
      homes: this.chain?.standing,
      boats: this.actionPlan?.fleet?.return,
      survivors: this.script.path.some(s=>s.action==='evacuate') ? { mustered: this.survivors, started: this.brought } : undefined,
      given: this.count,
      met: this.failed ? Math.min(this.index, this.count - 1) : this.index,
      post: this.post,
      // Save partial returns on a withdrawal, too.
      crossing: this.crossing
        ? { patients: this.crossing.patients, seconds: Math.floor(this.crossing.clock) }
        : undefined,
      escorts: this.crossing?.parties.filter((p) => p.done).length ?? this.escorts,
      saved: this.crossing?.rescued ?? this.saved,
      lost: this.crossing?.casualties ?? this.lost,
      carts: this.crossing?.carts ?? this.carts,
      pact: this.ceremonial ? undefined : this.pact,
      lostCrossing: this.failed && this.script.path.slice(this.index).some(p=>
        p.action==='cross'||p.at?.some(m=>m==='bridge'||m==='ford')) ? true:undefined,
      withdrawal: this.withdrawal || undefined,
      decisive: this.extracted || undefined,
      note: this.failed || this.orders.at(-1) || this.objective,
    };
  }
}
