import { Battle, type Appearance } from './battle';
import { arena } from './world';
import { makeCompany, workshopExample, type Stamp } from './workshop-data';
import { compileAlbum, customArmy } from './workshop-field';
import { mounted, battery, type Contract } from './units';
import { type Standard } from './quartermaster';
import type { Campaign } from './regiment';

// A standalone battle on the ordinary campaign simulation. We use an in-memory
// edition of the workshop, never the editor's current page or a saved army.
export const millHash = '#red-mill';
export const millTitle = 'The Red Mill';
type Posting = [arm: Contract, name: string, x: number, z: number, grade: number, standard?: Standard];
const line: Posting[] = [
  ['light', 'Les Éclairs', -56, 0, 3, 'dawn'],
  ['line', 'La Sambre', -29, -7, 1],
  ['line', 'Les Aigles', 0, -9, 0],
  ['grenadier', 'Les Grenadiers', 29, -7, 2],
  ['light', 'Les Chasseurs', 56, 0, 3],
  ['twelve', 'La Foudre', -14, 1, 2],
  ['six', 'Les Étincelles', 14, 1, 0],
  ['hussar', 'Les Hussards', -82, 8, 0, 'lion'],
  ['cuirassier', 'Les Cuirassiers', 82, 8, 0],
  ['line', 'Le Rhin', -43, 10, 3],
  ['line', 'La Réserve', -14, 13, 2],
  ['grenadier', 'Les Braves', 14, 13, 2, 'lion'],
  ['line', 'Le Rhône', 43, 10, 1],
  ['twentyFour', 'Le Tonnerre', 0, 22, 1],
];
export function redMillPlan() {
  const a = workshopExample('blank');
  a.name = 'The red mill road';
  a.army = '8e de ligne';
  a.seed = 19457;
  a.supplies = 186;
  a.crowns = 260;
  a.units = line.map(([arm, name, , , grade, standard], i) => {
    const co = makeCompany(arm, i);
    co.name = name;
    co.standard = standard ?? 'eagle';
    co.veteran = arm === 'grenadier' ? 2 : 1;
    co.kit.muskets = grade;
    co.kit.bayonets = battery(arm) ? 0 : arm === 'grenadier' ? 2 : 1;
    if (mounted(arm)) {
      co.count = 36;
      co.files = 9;
    } else if (battery(arm)) {
      co.count = arm === 'twentyFour' ? 4 : 6;
      co.files = Math.max(5, co.count);
    } else co.files = 30;
    return co;
  });
  const f = a.fields[0];
  f.name = millTitle;
  f.season = 'summer';
  f.terrain = 1;
  f.weather = 'Clear skies';
  f.enemy = 'British';
  f.terror = 1;
  f.encampment = 1;
  f.forts = 0;
  f.w = 290;
  f.h = 186;
  f.allies = 0;
  f.river = 0;
  f.note =
    'Hold the road below the mill. The British vanguard has reached the ridge. Something is moving in the smoke behind them.';
  f.positions = line.map(([, , x, z]) => ({ x, z }));
  f.outpost = { x: -5, z: -17 };
  f.orders = [{ task: 'stand', x: 0, z: -9, seconds: 6, wave: 1 }];
  f.waves = [
    { men: 1016, dead: 0, guns: 1, side: 1, delay: 3 },
    { men: 384, dead: 1080, guns: 1, side: 0, delay: 3 },
    { men: 0, dead: 1840, guns: 0, side: 2, delay: 2 },
  ];
  f.marks = [];
  const mark = (kind: Stamp, x: number, z: number, size = 1) => f.marks.push({ kind, x, z, size });
  mark('mill', -47, -16);
  mark('house', -58, -17);
  mark('house', -71, -21, 0);
  mark('wall', -67, -10, 0);
  mark('wall', -53, -26, 0);
  mark('grove', -78, -11);
  mark('hill', -55, -12);
  mark('grove', -33, -39, 0);
  mark('house', 44, -19);
  mark('house', 55, -23);
  mark('wall', 51, -13, 0);
  mark('grove', 65, -32);
  mark('ruin', 86, -25);
  mark('grove', 27, -46, 0);
  mark('hill', 9, -44, 0);
  mark('fort', -94, -43);
  mark('village', 96, -54);
  mark('village', -78, -74);
  mark('village', 28, -86);
  mark('ruin', -16, -73);
  mark('mill', -69, -97, 0);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++)
      mark('grove', side * (109 + Math.round(14 * Math.sin(i * 2))), -10 - i * 14, i % 3);
    for (let i = 0; i < 4; i++) mark('hill', side * (31 + 25 * i), -99 + i * 8, i % 3);
    mark('grove', side * 47, -66);
    mark('grove', side * 16, -109, 2);
  }
  return a;
}
export function redMillArmy() {
  const a = redMillPlan();
  compileAlbum(a);
  const c = customArmy();
  c.companies.forEach((co, i) => {
    const [arm, , x, z] = line[i];
    co.order = {
      x,
      z,
      angle: Math.abs(x) > 50 ? -0.145 * Math.sign(x) : 0,
      files: a.units[i].files,
      spread: battery(arm) ? 2.72 : mounted(arm) ? 1.74 : 0.738,
    };
    co.fireMode = battery(arm) || arm === 'light' ? 'free' : 'volley';
  });
  return c;
}
export class RedMill extends Battle {
  constructor(c: Campaign = redMillArmy()) {
    super(c);
  }
  override get daylight() {
    return this.wave < 2 ? 1 : this.wave === 2 ? 0.94 : 0.685;
  }
  // The camera joins the opening engagement after the march in. Keep all
  // intervals and the existing AI. Later columns enter behind the first.
  protected override spawn(a: Appearance) {
    if (a.emerge || a.z > arena(this.map).front) return super.spawn(a);
    const depth = this.wave === 1 ? 42 : this.wave === 2 ? 73 : 86;
    super.spawn({ ...a, z: a.z - arena(this.map).front - depth });
  }
  protected override readyForReserves(age: number) {
    return (
      !this.pending &&
      !this.countdown &&
      this.wave < this.plan.waveCounts.length &&
      age > (this.wave === 1 ? 18 : 27)
    );
  }
}

// The camera never changes a combat roll. Campaign orders, movement limits,
// losses and rescues still apply. Handing over stops all future AI orders.
export class MillCommand {
  private next = 0;
  private orders = [
    [3, 7, -78, -29, -0.02],
    [6, 8, 78, -22, -0.3],
    [17, 10, -5, -2, 0],
    [21, 11, 22, 3, 0],
    [28, 7, -67, 3, 0.18],
    [32, 8, 70, 4, -0.25],
    [46, 9, -49, 3, 0.04],
    [50, 12, 54, 4, -0.17],
    [60, 7, -69, -12, 0.42],
    [67, 8, 60, -10, -0.52],
  ];
  resume(b: Battle) {
    // Taking command suspends the demonstration orders. Never replay a
    // backlog of old moves when the player returns to watching.
    while (this.next < this.orders.length && this.orders[this.next][0] <= b.time) this.next++;
  }
  update(b: Battle) {
    if (b.state !== 'fight') return;
    while (this.next < this.orders.length && this.orders[this.next][0] <= b.time) {
      const [, id, x, z, angle] = this.orders[this.next++];
      const s = b.squads[id];
      if (s.men.length && !s.routing) b.move(id, { ...s.order, x, z, angle });
    }
  }
}
