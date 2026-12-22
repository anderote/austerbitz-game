import { companies } from './campaign';
import { newMarch, addMan, nextDay, recruit, type Campaign } from '../regiment/regiment';
import { foot, occupyStreet, strongpoint } from '../regiment/street-fighting';
import { Battle, fireModes, type FireMode } from '../regiment/battle';
import { deployLine } from '../regiment/deployment';
import { levelForPower } from '../regiment/baggage';
import { kitKeys, supply } from '../regiment/quartermaster';
import { isShell } from '../regiment/battery-orders';
import { service, spend } from '../regiment/growth';
import { orders } from '../regiment/formation';
import { initialSize } from '../regiment/units';

export const houses = ['9e de ligne', '18e de ligne'];
export const works = {
  school: ['Drill school', '+6 training XP per company after each victory'],
  depot: ['Supply depot', '+45 crowns after each victory'],
  ward: ['Infirmary', 'Return up to 30 wounded after each victory'],
};
export type Facility = keyof typeof works;
export const owner = (id: number) => Math.floor(id / 9);
export const ids = (seat: number) => Array.from({ length: 9 }, (_, i) => seat * 9 + i);
export function createArmy(seed?: number) {
  const c = newMarch(seed, 'guard');
  c.coop = true;
  c.name = 'Armée du Nord';
  c.baggage!.rank.billets = levelForPower('billets', 6);
  c.companies.push(...structuredClone(c.companies));
  for (const m of c.roster.slice()) addMan(c, m.company + 9, m.role, true);
  for (const [i, co] of c.companies.entries()) {
    co.orderXP = 10;
    co.name = (owner(i) ? 'II' : 'I') + ' · ' + co.name;
    co.gear.muskets = 1;
  }
  c.stores = 0;
  deployLine(c);
  return { c, camps: houses.map(() => ({ cash: 160, school: 0, depot: 0, ward: 0 })), report: '' };
}
export type Army = ReturnType<typeof createArmy>;
export type Action = {
  kind: string;
  id: number;
  group?: number[];
  key?: string;
  x?: number;
  z?: number;
  end?: { x: number; z: number };
  queue?: boolean;
};
export const owns = (seat: number, id: number) => Number.isInteger(id) && owner(id) === seat;
export function improve(a: Army, seat: number, { kind, key, id }: Action) {
  const camp = a.camps[seat],
    c = a.c;
  if (typeof key !== 'string' || !key || c.status !== 'camp') return false;
  if (kind === 'build' && Object.hasOwn(works, key)) {
    const k = key as Facility,
      price = 50 + 25 * camp[k];
    if (camp[k] >= 3 || camp.cash < price) return false;
    camp.cash -= price;
    camp[k]++;
    return true;
  }
  if (!owns(seat, id)) return false;
  if (kind === 'skill') return spend(c.companies[id], service(c, id), key);
  const item = kitKeys.find((k) => k === key);
  c.stores = camp.cash;
  const ok = kind === 'gear' && item ? supply(c, id, item) : kind === 'draft' && recruit(c, id, 10) > 0;
  camp.cash = c.stores;
  c.stores = 0;
  return ok;
}
export function settle(a: Army, b: Battle) {
  if (b.state !== 'over') throw Error('Battle still active');
  const c = b.c,
    won = c.status !== 'defeat';
  a.report =
    (won ? 'Victory' : 'Defeat') +
    ' · ' +
    b.plan.title +
    ' · ' +
    b.kills +
    ' enemy slain · ' +
    b.lost.length +
    ' fallen';
  if (!won) {
    a.report += ' · Pre-battle roster restored';
    return;
  }
  a.c = c;
  if (c.status === 'victory') return;
  if (!nextDay(c)) throw Error('Could not advance the march');
  for (const [seat, camp] of a.camps.entries()) {
    camp.cash += 95 + Math.floor(c.stores / 2) + 45 * camp.depot;
    let beds = 30 * camp.ward;
    for (const m of c.roster)
      if (owns(seat, m.company) && !m.fallen && m.returnDay > c.night && beds > 0) {
        m.returnDay = c.night;
        beds--;
      }
    for (const i of ids(seat)) {
      const co = c.companies[i];
      co.orderXP = (co.orderXP ?? 0) + 6 * camp.school;
      // Restore a minimum fighting cadre even after a costly victory.
      const living = c.roster.filter((m) => m.company === i && !m.fallen);
      const floor = Math.ceil(initialSize(co.arm, c) * 0.55);
      living.sort((a, b) => a.returnDay - b.returnDay);
      for (let j = 0; j < floor; j++) {
        if (!living[j]) addMan(c, i);
        else if (living[j].returnDay > c.night) living[j].returnDay = c.night;
      }
    }
  }
  c.stores = 0;
  deployLine(c);
}
export function muster(c: Campaign) {
  const copy = structuredClone(c);
  if (!deployLine(copy, copy.wing?.active, !!copy.wing) && copy.wing) {
    // Wide armies can exceed the original map's deployment strip.

    for (const seat of [0, 1]) {
      const line = companies(copy, seat);
      const width = Math.ceil(line.length / 4);
      line.forEach((i, n) => {
        const order = copy.companies[i].order;
        order.x = (seat ? 1 : -1) * (12 + 23 * (n % width));
        order.z = 3 + 11 * Math.floor(n / width);
        order.angle = 0;
        delete order.station;
      });
    }
  }
  return new Battle(copy);
}
export function command(b: Battle, seat: number, a: Action) {
  const { kind, id, x, z, key, end } = a;
  const owned = companies(b.c, seat);
  if (!owned.includes(id) || b.state === 'over') return false;
  const group = a.group ?? [id];
  if (
    !Array.isArray(group) ||
    !group.includes(id) ||
    group.length > owned.length ||
    new Set(group).size !== group.length ||
    !group.every((i) => owned.includes(i))
  )
    return false;
  if (
    kind === 'move' &&
    typeof x === 'number' &&
    typeof z === 'number' &&
    [x, z, ...(end ? [end.x, end.z] : [])].every((n) => Number.isFinite(n) && Math.abs(n) < 1000)
  ) {
    const squads = group.map((i) => b.squads[i]).filter((s) => s.men.length);
    if(b.state==='fight' && !a.queue && !end && squads.length===1 && foot(b,squads[0])){
      const f=strongpoint(b,{x,z});
      if(f)return !occupyStreet(b,squads[0],f);
    }
    return b.moveGroup(orders(squads, { x, z }, end, b.map), !!a.queue) > 0;
  }
  if (kind === 'shell' && isShell(key)) return group.map(i => b.setShell(i, key)).some(Boolean);
  if (kind === 'spike') {
    const cancel = group.some(i => b.squads[i].spikeUntil);
    return group.map(i => !!b.squads[i].spikeUntil === cancel && b.guns.spike(b.squads[i])).some(Boolean);
  }
  if (typeof x === 'number' && typeof z === 'number' && Number.isFinite(x + z) && Math.abs(x) < 1000 && Math.abs(z) < 1000) {
    if (kind === 'bombard') return group.map(i => b.attackGround(i, { x, z })).some(Boolean);
    if (kind === 'recover-gun') {
      const gun = b.guns.at({x, z});
      return !!gun && group.some(i => b.guns.order(b.squads[i], gun));
    }
    if (kind === 'torch' && b.state === 'fight')
      return !b.pyres.orderAt({x,z}, group.map(i => b.squads[i]), key === 'blue');
  }
  if (kind === 'parley' && (key==='yes' || key==='no')) return b.blight?.unrest.respond(key==='yes') ?? false;
  if (kind === 'accord') return b.orders?.respond(key === 'yes') ?? false;
  if (kind === 'rally') return b.soundRally();
  if (kind === 'signal') return group.map((i) => b.focus(i)).some(Boolean);
  if (kind === 'fire' && typeof key === 'string' && key && Object.hasOwn(fireModes, key))
    return group.map((i) => b.setFire(i, key as FireMode)).some(Boolean);
  if (kind === 'halt') {
    group.forEach((i) => b.halt(i));
    return true;
  }
  if (kind === 'pace') {
    b.togglePace(group);
    return true;
  }
  if (kind === 'charge' || kind === 'brace') {
    return b.orderSteel(group, kind) > 0;
  }
  return false;
}
