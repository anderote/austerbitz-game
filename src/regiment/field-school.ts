import { Battle, fireModes, type Corpse, type FireMode, type Man } from './battle';
import { newGrand } from './regiment';
import { carePlan, conductResearch, projectCost, purchase } from './baggage';
import { perks, points, progress } from './growth';
import { findStudy, researchBook, studied } from './studies';
import { supply, quoteKit } from './quartermaster';
import { moundSize, warningTime } from './pyres';
import { order, dist2, type Formation, type Point } from './world';
import { limitOrder } from './deployment';
import { ammunition, type Shell } from './battery-orders';
import { trophyBonus } from './colour-party';
import { FieldDuty } from './field-duty';

export const lessons = [
  ['line', 'line', 'From column to line'],
  ['volley', 'next', 'Hold for a volley'],
  ['free', 'aim', 'Fire at will'],
  ['flags', 'flag', 'Take their colours'],
  ['guns', 'wheel', 'Artillery'],
  ['ward', 'medic', 'The field hospital'],
  ['skills', 'growth', 'Train the company'],
  ['kit', 'wagon', 'Issue torches'],
  ['pile', 'fire', 'Restless bodies'],
  ['blue', 'book', 'Blue Flame'],
  ['rescue', 'medic', 'Bring him home'],
] as const;
type Lesson = (typeof lessons)[number][0];
type Action = [string, string, string];
export type Brief = {
  text: string;
  order: string;
  actions: Action[];
  status: string;
  result?: string;
};
const foot = 1, guns = 8;
const fireOrders: Action[] = [
  ['hold', 'hold', 'Hold fire'], ['volley', 'next', 'Volley'], ['free', 'aim', 'At will'],
];
const company = { x: 2, z: 22 };
const position = { x: 2, z: 13 };
const shot = { x: 2, z: 2 };

// Each exercise owns a disposable muster. Commands go through the same
// formation, morale, projectile, recovery and purchase paths as the campaign.
// No Session, save, unlock or campaign advance is involved.
export class FieldSchool {
  readonly b: Battle;
  readonly name: Lesson;
  readonly unit: number;
  readonly target: Point;
  private former?: Man;
  phase = 0;
  elapsed = 0;
  done = false;
  message = '';
  active = false;
  armed = false;
  constructor(readonly index: number) {
    this.name = lessons[index][0];
    const c = newGrand(1792);
    const name = this.name;
    this.unit = name === 'guns' ? guns : foot;
    this.target = name === 'rescue' ? { x: 8, z: 29 } :
      name === 'flags' ? { x: company.x, z: company.z - 6 } :
      name === 'pile' || name === 'blue' ? position : shot;
    let size = 0;
    c.roster = c.roster.filter(p => p.company === this.unit && ++size <= 30);
    const co = c.companies[this.unit];
    co.order = { ...(name === 'rescue' ? { x: 8, z: 41 } : company),
      files: name === 'guns' ? 3 : name === 'free' ? 6 : 10, angle: 0, spread: co.order.spread };
    co.fireMode = name === 'volley' ? 'volley' : 'hold';
    if (name === 'skills') co.past = 90;
    if (name === 'pile' || name === 'blue') supply(c, foot, 'torches');
    if (name === 'blue') researchBook(c).points = 8;
    this.b = new Battle(c);
    if (name === 'line' || this.camp) return;
    this.deploy();
    const b = this.b;
    if (name === 'volley' || name === 'free' || name === 'guns') {
      this.horde(name === 'guns' ? 35 : 20, 7);
    } else if (name === 'flags') {
      b.duty ??= new FieldDuty(b);
      b.duty.standard({ x: this.target.x - 2, z: this.target.z }, 4);
      b.duty.standard({ x: this.target.x + 2, z: this.target.z }, 7);
    } else if (name === 'pile') this.mound(moundSize + 4);
    else if (name === 'rescue') {
      this.former = this.squad.men[10];
      Object.assign(this.former, this.target);
      b.turnFromRot(this.former);
      b.step(0.9);
      const z = b.mobs.find(m => m.former === this.former!.man);
      if (z) z.health = 1;
    }
  }
  private deploy() {
    // The instructor supplies the targets. Suppress the scenario's regular
    // opposition, reserve drafts and next reinforcement.
    const b = this.b;
    b.plan.waveCounts[0] = b.plan.regiments[0] = 0;
    b.begin();
    b.reserves = 0;
    b.countdown = 3600;
  }
  get camp() {
    return ['ward', 'kit', 'skills'].includes(this.name) || this.name === 'blue' && this.phase < 2;
  }
  get squad() { return this.b.squads[this.unit]; }
  get co() { return this.b.c.companies[this.unit]; }
  get focus(): Point {
    if (this.name === 'line') return this.squad.order;
    if (this.name === 'rescue') return { x: 8, z: 41 };
    return { x: company.x, z: (this.target.z + company.z) / 2 };
  }
  get span() {
    if (this.name === 'line') return this.squad.order.files <= 2 ? 55 : 30;
    if (this.name === 'rescue') return 46;
    if (this.name === 'guns') return 42;
    return this.target === shot ? 40 : 29;
  }
  private horde(count: number, width: number) {
    const b = this.b;
    for (let i = 0; i < count; i++) {
      const at = { x: this.target.x + (i % width - (width - 1) / 2) * 1.18, z: this.target.z - Math.floor(i / width) * 1.16 };
      const z = b.revenant(at, 'lost', 0);
      Object.assign(z, at, { fromPile: true, speed: 0.54, attack: 40 });
    }
    b.step(1);
  }
  private mound(count: number) {
    const b = this.b;
    for (let i = 0; i < count; i++) {
      const r = 0.32 * Math.sqrt(i), a = i * 2.4;
      const m: Corpse = { x: position.x + r * Math.sin(a), z: position.z + r * Math.cos(a), time: -5,
        id: 90001 + i, ci: -1, kind: 'man', angle: a, permanent: true, russian: i % 2 === 0 };
      b.corpses.push(m);
      b.surface.deposit(m, 1);
      b.pyres.deposit(m);
    }
  }
  line(start?: Point, end?: Point): Formation {
    const s = this.squad;
    return limitOrder(this.b.map, false,
      order(start ?? company, { ...s.order, angle: 0, files: 10 }, end, s.men.length, this.b.map), s.men.length);
  }
  private play() {
    this.active = true;
    this.armed = false;
    this.elapsed = 0;
    this.message = '';
  }
  private finish() {
    this.active = this.armed = false;
    this.done = true;
    this.message = '';
  }
  action(key: string, at?: Point, end?: Point) {
    if (this.done || this.active) return;
    const { b, name, phase, squad: s } = this;
    const c = b.c;
    this.message = '';
    if (name === 'line') {
      if (key === 'select' && phase === 0) this.phase++;
      else if (key === 'column' && phase === 1 && b.move(foot, { ...s.order, files: 1 })) this.phase++;
      else if (key === 'line' && phase === 2) {
        const f = this.line(at, end);
        if (f.files < 8 || Math.abs(f.angle) > 0.75) {
          this.message = 'Draw a wider front from left to right, or press L.';
          return;
        }
        if (b.move(foot, f)) this.finish();
      }
    } else if (name === 'ward') {
      if (key === 'ward' && purchase(c, 'ward')) this.finish();
    } else if (name === 'skills') {
      const expected = phase === 0 ? 'accuracy' : 'watch';
      if (key === expected && b.trainCompany(foot, key) && ++this.phase === 2) this.finish();
    } else if (name === 'kit') {
      if (key === 'kit' && supply(c, foot, 'torches')) this.finish();
    } else if (name === 'blue' && this.camp) {
      const study = phase === 0 ? 'rolls' : 'blueFlame';
      if (key === study && conductResearch(c, study) && ++this.phase === 2) {
        this.deploy();
        this.mound(5);
        this.horde(5, 5);
      }
    } else if (name === 'flags') {
      if (key === 'advance') {
        if (b.move(foot, { ...s.order, z: this.target.z + 3 })) this.play();
      }
    } else if (name === 'pile' || name === 'blue') {
      if (key === 'torch' || key === 'blue') {
        if ((key === 'blue') !== (name === 'blue')) {
          this.message = name === 'blue' ? 'Orange fire would destroy these bodies. Choose Blue Flame.' : 'A pile needs an ordinary torch.';
          return;
        }
        this.armed = !this.armed;
      } else if (key === 'target' && this.armed) {
        if (at && dist2(at, this.target) > 4.5 ** 2) {
          this.message = 'Aim inside the marked ring.';
          return;
        }
        this.message = b.pyres.orderAt(this.target, [s], name === 'blue');
        if (!this.message) this.play();
      }
    } else if (name === 'guns') {
      if (Object.hasOwn(ammunition, key)) {
        b.setShell(guns, key as Shell);
        this.phase = key === 'canister' ? 1 : 0;
        if (!this.phase) this.message = ammunition[key as Shell].hint + '. Use canister at this distance.';
      } else if (key === 'target' && phase === 1) {
        if (at && dist2(at, this.target) > 8 ** 2) {
          this.message = 'Aim at the centre of the pack.';
          return;
        }
        const point = at ?? this.target;
        const target = b.mobs.reduce((a, m) => dist2(m, point) < dist2(a, point) ? m : a);
        b.setFire(guns, 'free');
        b.mark(guns, target);
        this.play();
      }
    } else if (Object.hasOwn(fireModes, key)) {
      b.setFire(foot, key as FireMode);
      if (name === 'volley' && phase === 0 && key === 'hold') this.phase++;
      else if (name === 'volley' ? phase === 1 && key === 'volley' : key === 'free') this.play();
      else this.message = name === 'volley' ? phase === 0 ? 'Hold your fire until the line is ready.' : 'Give the order for a volley.' : 'Switch to At will to fire independently.';
    }
  }
  advance(dt: number) {
    if (!this.active) return;
    const { b, name } = this;
    const speed = name === 'rescue' && !b.mobs.some(m => m.health > 0) ? 5 : name === 'flags' ? 2 : 1;
    const time = dt * speed;
    this.elapsed += time;
    b.step(time);
    const s = this.squad;
    if (name === 'flags' ? s.heldColours === 2 :
        name === 'pile' ? this.elapsed >= 4 && b.corpses.some(m => m.burn) :
        name === 'blue' ? this.elapsed > 2.4 && !b.mobs.some(m => m.health > 0) :
        name === 'rescue' ? !!b.hospital!.returned :
        s.shots > 0 && this.elapsed >= (name === 'guns' ? 3.2 : 4.5)) this.finish();
    if (this.active && this.elapsed >= (name === 'rescue' ? 90 : 19)) {
      this.active = false;
      this.message = 'The exercise was interrupted. Use Retry to reset the field.';
    }
  }
  brief(): Brief {
    const { name, phase, b, squad: s, co } = this;
    const c = b.c;
    const shots = s.shots + ' shots · ' + s.kills + ' kills';
    const order = (text: string, instruction: string, actions: Action[], status: string, result: string): Brief => ({
      text, order: this.message || instruction, actions: this.active || this.done ? [] : actions, status, result: this.done ? result : undefined,
    });
    const size = Math.min(s.men.length, s.order.files);
    switch (name) {
      case 'line':
        return order(
          'Files run across the front. Ranks run back from it. A column fits through a gap, but a wide line brings more muskets to bear.',
          !phase ? 'Select the infantry on the field or use its button.' : phase === 1 ? 'Form a column one soldier wide.' : 'Right-drag left to right to draw a front at least eight files wide, or use Line.',
          !phase ? [['select', 'people', 'Select infantry']] : phase === 1 ? [['column', 'column', 'Column']] : [['line', 'line', 'Line · L']],
          size + (size === 1 ? ' file' : ' files') + ' × ' + Math.ceil(s.men.length / size) + ' ranks',
          'A firing line. Use [ and ] to adjust the front one file at a time. Right-click ground to march, or hold Shift to add a waypoint.');
      case 'volley':
        return order(
          'Hold fire saves ammunition and lets infantry march at full speed. Volley waits for a halt, then fires one extra rank with a damage bonus.',
          this.active ? 'Watch the ranks fire together.' : !phase ? 'Give the order to hold fire.' : 'Now order a volley. Press I to cycle orders in battle.',
          fireOrders, this.active || this.done ? shots : fireModes[s.fireMode] + ' · ' + s.men.length + ' soldiers',
          'The first ranks fired together. A volley needs time to reload. Keep the line still for the next one.');
      case 'free':
        return order(
          'At will lets soldiers pick targets independently and fire while moving. Two extra ranks can shoot at normal damage. Training stays unchanged.',
          this.active ? 'Watch the shots spread across the ranks.' : 'Give the At will order to the deeper formation.',
          fireOrders, this.active || this.done ? shots : '6 files × 5 ranks',
          'Use At will against a scattered pack. Firing on the march slows movement, aiming and reloading.');
      case 'flags':
        return order(
          'A company sends volunteers for nearby enemy standards. Each needs four seconds at a flag. Guard the men as they return.',
          this.active ? 'Watch the volunteers take both standards.' : 'Advance the line near the two flags.',
          [['advance', 'flag', 'Advance']], trophyBonus(s.heldColours),
          'Each bearer deals 2.5× damage, takes half combat damage, reloads faster and aims better. The company keeps both flag bonuses until the flags are lost or sold.');
      case 'guns':
        return order(
          'Round shot skips through distant ranks. Explosive shells burst on contact. Canister trades range for a wide spray of iron. Incendiaries can ignite bodies or buildings.',
          this.active ? 'Watch the fan of shot.' : !phase ? 'Choose canister for this close pack.' : 'Right-click the pack to mark a target or tap the ring.',
          !phase ? (['round','explosive','canister','incendiary'] as const).map(k => [k, 'wheel', ammunition[k].name]) : [['target', 'aim', 'Mark the pack']],
          ammunition[co.shell ?? 'round'].name + ' · ' + shots, 'Each gun fired a spread. Select the battery and use its ammunition button to cycle rounds in battle.');
      case 'ward': {
        const care = carePlan(c);
        return order(
          'Camp buildings improve the whole regiment. Hover over a building for its role, cost and next benefit. The hospital sends stretcher teams and treats wounded soldiers.',
          'Spend supplies to expand the hospital in Camp.',
          [['ward', 'medic', 'Hospital · ' + projectCost(c, 'ward') + ' supplies']],
          care.beds + ' beds · ' + care.bearers + ' teams · ' + c.baggage!.supplies + ' supplies',
          'The hospital has more beds and teams. In battle, clear the route and leave the wounded intact so the bearers can work.');
      }
      case 'skills': {
        const budget = progress(co, s.merit);
        return order(
          'Killing zombies earns experience and company credit. Company levels unlock stat points and skills. Open Parade and select the company to train it.',
          phase === 0 ? 'Spend one stat point on accuracy.' : 'Spend a skill point on Lookouts.',
          phase === 0 ? [['accuracy', 'aim', 'Accuracy +1']] : [['watch', 'eye', 'Lookouts']],
          'Level ' + budget.level + ' · ' + budget.stats + ' stat points · ' + budget.perks + ' skill points',
          'Accuracy is now ' + points(co, 'accuracy') + '. Lookouts gives ' + perks.watch.text.toLowerCase() + ' Further skills open as you train.');
      }
      case 'kit':
        return order(
          'In Parade → Gear, crowns buy equipment for the selected company. Torches let infantry deal with corpse piles before the dead rise.',
          'Issue torches to the line infantry.',
          [['kit', 'fire', 'Torches · ' + (quoteKit(c, [foot], 'torches')?.cost ?? 0) + ' crowns']],
          c.stores + ' crowns · ' + (co.gear.torches ? 'Equipped' : 'No torches'),
          'Any available soldier in this company can throw. The bearer will step forward if the target is beyond 12 m.');
      case 'pile':
        return order(
          'A dense pile of ' + moundSize + ' bodies can turn restless after ' + warningTime + ' seconds. Ordinary fire destroys bodies, wounds the living and can spread. Move your men clear.',
          this.active ? 'Watch the torch land and the fire spread.' : this.armed ? 'Click the marked pile to throw.' : 'Choose the ordinary torch.',
          this.armed ? [['target', 'aim', 'Throw at pile']] : [['torch', 'fire', 'Torch · T']],
          b.corpses.filter(m => m.burn).length + ' burning · ' + b.corpses.length + ' bodies',
          'The pile is burning. Deeper layers burn longer, and horse carcasses burn three times as long. Don’t burn casualties you want to rescue.');
      case 'blue':
        return order(
          phase < 2 ? 'Camp → Research → The outbreak unlocks a second torch for all torch-equipped infantry. Spend research points on its prerequisite first.' :
            'Blue fire burns active zombies alone. It leaves bodies for rescue. Most risen stay near the pile, some roam far, and a few try to form ranks and fire.',
          this.active ? 'Watch the blue flames leave the fallen untouched.' : !phase ? 'Research Missing rolls.' : phase === 1 ? 'Now unlock Blue Flame.' : this.armed ? 'Click the marked group of zombies.' : 'Use blue fire to protect the bodies.',
          phase < 2 ? [[phase ? 'blueFlame' : 'rolls', 'book', findStudy(phase ? 'blueFlame' : 'rolls')!.name + (phase ? ' · 5 RP' : ' · 3 RP')]] :
            this.armed ? [['target', 'aim', 'Throw at zombies']] : [['torch', 'fire', 'Torch · T'], ['blue', 'fire', 'Blue · Shift + T']],
          !studied(c, 'blueFlame') ? researchBook(c).points + ' research points' : b.mobs.filter(m => m.health > 0).length + ' active · ' + b.corpses.filter(p => p.burn).length + ' bodies burning',
          'Both torches stay available. Use T for piles and Shift + T for active zombies. Blue fire leaves a restless pile able to rise again.');
      case 'rescue': {
        const man = this.former!.man;
        const h = b.hospital!;
        const status = h.returned ? 'Back in line' : h.teams[0]?.loaded ? 'Carrying to hospital' :
          h.teams.length ? 'Bearers on the way' : b.mobs.some(m => m.health > 0) ? 'Turned' : 'In treatment';
        return order(
          'A man from your own line has risen. Shoot him to give the bearers a chance to save him. Crews collect the nearest safe wounded and avoid live zombies.',
          this.active ? 'Watch the rescue. Time speeds up once the area is safe.' : 'Order At will. Keep ordinary torches away.',
          fireOrders, man.name + ' · ' + status,
          'He returned to his company with his experience. Keep the hospital standing and routes clear so the next team can get through.');
      }
    }
  }
}
