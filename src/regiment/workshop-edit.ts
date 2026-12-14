import {
  type Album,
  cleanTitle,
  sceneSheet,
  makeCompany,
  maxWing,
  standardWave,
  allowedCount,
  totalStrength,
  sizes,
  deploymentSlot,
  workshopExample,
  stampNames,
  tasks,
  type Brush,
} from './workshop-data';
import { clamp, type Point } from './world';
import type { Cursor } from './workshop-tools';
import { footprint } from './workshop-field';
import type { Contract } from './units';
import { kitKeys, type KitKey } from './quartermaster';

export const initialCursor = (): Cursor => ({
  index: 0,
  tab: 'ground',
  unit: 0,
  order: 0,
  wave: 0,
  brush: 'grove',
  size: 1,
  flag: false,
});
export function arrange(a: Album, t: Cursor) {
  t.index = clamp(t.index, 0, a.fields.length - 1);
  const f = a.fields[t.index];
  t.unit = clamp(t.unit, 0, a.units.length - 1);
  t.wave = clamp(t.wave, 0, f.waves.length - 1);
  t.order = clamp(t.order, 0, f.orders.length - 1);
  f.allies = Math.min(f.allies, maxWing(f));
  f.orders.forEach((o) => {
    o.wave = Math.min(o.wave, f.waves.length);
  });
  for (const w of f.waves) w.guns = Math.min(w.guns, Math.floor(w.men / 12));
}
export function update(a: Album, t: Cursor, key: string, value: string) {
  const f = a.fields[t.index],
    u = a.units[t.unit],
    w = f.waves[t.wave],
    p = f.positions[t.unit],
    o = f.orders[t.order];
  const n = Math.round(Number(value));
  if (key.startsWith('kit-')) {
    const k = key.slice(4) as KitKey;
    if (kitKeys.includes(k)) u.kit[k] = n;
  } else if (key.startsWith('bridge-')) f.bridges[Number(key.slice(7))] = n;
  else
    switch (key) {
      case 'size': {
        const dim = sizes.find(([w]) => w === n);
        if (!dim || n === f.w) break;
        const dx = n / f.w,
          dz = (dim[1] - 52) / (f.h - 52);
        for (const mark of f.marks) {
          mark.x = clamp(Math.round(mark.x * dx), -n / 2 + 6, n / 2 - 6);
          mark.z = clamp(Math.round(mark.z * dz), 52 - dim[1] + 7, -5);
        }
        for (const unit of f.positions) unit.x = clamp(unit.x, -n / 2 + 4, n / 2 - 4);
        f.w = n;
        f.h = dim[1];
        break;
      }
      case 'season':
        f.season = value as typeof f.season;
        break;
      case 'weather':
        f.weather = value as typeof f.weather;
        break;
      case 'enemy':
        f.enemy = value as typeof f.enemy;
        break;
      case 'law':
        f.law = value;
        break;
      case 'name':
        f.name = cleanTitle(value, 28) || f.name;
        break;
      case 'note':
        f.note = cleanTitle(value, 200);
        break;
      case 'army':
        a.army = cleanTitle(value) || a.army;
        break;
      case 'album':
        a.name = cleanTitle(value) || a.name;
        break;
      case 'supplies':
      case 'crowns':
      case 'seed':
        a[key] = n;
        break;
      case 'terrain':
      case 'river':
      case 'forts':
      case 'allies':
      case 'terror':
      case 'encampment':
        f[key] = n;
        break;
      case 'men':
      case 'dead':
        w[key] = n;
        if (w.men + w.dead > 4000) w[key === 'men' ? 'dead' : 'men'] = 4000 - n;
        if (w.men + w.dead < 24) w[key === 'men' ? 'dead' : 'men'] = 24 - n;
        break;
      case 'side':
        w.side = n as typeof w.side;
        break;
      case 'delay':
      case 'guns':
        w[key] = n;
        break;
      case 'task':
        o.task = value as keyof typeof tasks;
        break;
      case 'seconds':
        o.seconds = n;
        break;
      case 'when':
        o.wave = n;
        break;
      case 'task-x':
        o.x = n;
        break;
      case 'task-z':
        o.z = n;
        break;
      case 'unit-name':
        u.name = cleanTitle(value, 23) || u.name;
        break;
      case 'arm': {
        const next = makeCompany(value as Contract, t.unit);
        const cap = 2688 - totalStrength(a) + u.count;
        u.arm = next.arm;
        u.count = Math.min(cap, next.count);
        u.files = next.files;
        break;
      }
      case 'files':
      case 'count':
      case 'veteran':
        u[key] = n;
        break;
      case 'standard':
        u.standard = value as typeof u.standard;
        break;
      case 'livery':
        a.livery = value as typeof a.livery;
        break;
      case 'position-x':
        p.x = n;
        break;
      case 'position-z':
        p.z = n;
        break;
    }
  arrange(a, t);
}
export function act(a: Album, t: Cursor, cmd: string) {
  const [op, data] = cmd.split(':'),
    id = Number(data),
    f = a.fields[t.index];
  const move = (op: string, index: number, list: unknown[], add: () => unknown) => {
    if (op === 'remove') list.splice(index, 1);
    if (op === 'up' || op === 'down') {
      const target = index + (op === 'up' ? -1 : 1);
      if (target < 0 || target >= list.length) return index;
      list.splice(target, 0, ...list.splice(index, 1));
      return target;
    }
    if (op === 'new' || op === 'clone') {
      list.splice(index + 1, 0, add());
      return index + 1;
    }
    return Math.min(index, list.length - 1);
  };
  if (op === 'template') {
    Object.assign(a, workshopExample(data as 'frost' | 'desert' | 'blank'));
    Object.assign(t, initialCursor());
    return;
  }
  if (op === 'field') {
    t.index = id;
    t.wave = t.order = 0;
    t.flag = false;
  }
  if (op === 'clear') f.marks = [];
  if (op === 'deploy') f.positions = f.positions.map((_, i) => deploymentSlot(i));
  if (op.endsWith('-field')) {
    t.index = move(op.split('-')[0], t.index, a.fields, () => {
      if (op === 'clone-field') return { ...structuredClone(f), name: f.name.slice(0, 21) + ' · Copy' };
      return sceneSheet(a.units.length, a.fields.length);
    });
    t.wave = t.order = 0;
    t.flag = false;
  } else if (op.endsWith('-unit')) {
    if (op === 'remove-unit') {
      a.units.splice(t.unit, 1);
      for (const field of a.fields) field.positions.splice(t.unit, 1);
    } else {
      const unit = op === 'new-unit' ? makeCompany('line', a.units.length) : structuredClone(a.units[t.unit]);
      const [min] = allowedCount(unit.arm),
        room = 2688 - totalStrength(a);
      if (room < min) return;
      unit.count = Math.min(room, unit.count);
      if (op === 'clone-unit') unit.name = unit.name.slice(0, 17) + ' II';
      t.unit = a.units.length;
      a.units.push(unit);
      for (const field of a.fields) field.positions.push(deploymentSlot(t.unit));
    }
  } else if (op.endsWith('-order')) {
    t.order = move(op.split('-')[0], t.order, f.orders, () => ({
      task: 'take',
      wave: Math.min(f.waves.length, t.order + 2),
      seconds: 6,
      x: t.order % 2 ? 16 : -16,
      z: -10,
    }));
    t.flag = false;
  } else if (op.endsWith('-wave')) {
    t.wave = move(op.split('-')[0], t.wave, f.waves, () => standardWave(t.wave + 1, !!f.terror));
  }
  arrange(a, t);
}
export function nearest(places: Point[], p: Point, range: number) {
  let best = range,
    ix = -1;
  for (const [i, q] of places.entries()) {
    const dist = Math.hypot(q.x - p.x, q.z - p.z);
    if (dist <= best) {
      best = dist;
      ix = i;
    }
  }
  return ix;
}
export function nearBrush(list: Brush[], p: Point) {
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i],
      { w, d } = footprint(m);
    if (Math.abs(m.x - p.x) <= w + 1.5 && Math.abs(m.z - p.z) <= d + 1.5) return i;
  }
  return -1;
}
export function place(a: Album, t: Cursor, point: Point, grab: number, erase: boolean) {
  const f = a.fields[t.index],
    { x, z } = point;
  if (t.tab === 'orders') {
    const post = t.flag ? f.outpost : f.orders[t.order];
    post.x = clamp(x, -94, 94);
    post.z = clamp(z, -85, -5);
  } else if (t.tab === 'army') {
    f.positions[t.unit] = { x: clamp(x, -f.w / 2 + 4, f.w / 2 - 4), z: clamp(z, -11, 48) };
  } else if (t.tab === 'ground') {
    if (t.brush === 'erase' || erase) {
      const i = nearBrush(f.marks, point);
      if (i >= 0) f.marks.splice(i, 1);
    } else {
      if (z > -5 || z < 52 - f.h + 7 || Math.abs(x) > f.w / 2 - 6) return;
      if (grab >= 0) {
        Object.assign(f.marks[grab], point);
        return;
      }
      if (Object.hasOwn(stampNames, t.brush) && t.brush !== 'move' && f.marks.length < 128) {
        const m = { ...point, size: t.size, kind: t.brush };
        const r = footprint(m);
        if (
          !f.marks.some(
            (v) =>
              v.kind === m.kind &&
              Math.hypot((v.x - x) / r.w, (v.z - z) / r.d) < (m.kind === 'wall' ? 1.77 : 1.33),
          )
        )
          f.marks.push(m);
      }
    }
  }
}
