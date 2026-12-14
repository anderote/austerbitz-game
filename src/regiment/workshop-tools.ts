import {
  stampNames,
  tasks,
  seasons,
  skies,
  terrors,
  MAX_FIELDS,
  MAX_BRUSH,
  MAX_STEPS,
  MAX_WAVES,
  maxWing,
  sizes,
  allowedCount,
  training,
  coatKeys,
  totalStrength,
  waveSize,
  type Album,
  type CanvasField,
  type Stamp,
} from './workshop-data';
import { bivouac } from './camp';
import { mapOffset } from './road';
import { icon, portrait } from './insignia';
import { safe } from './state';
import { arms, colours } from './regiment';
import { uniforms, allChapters as chapters } from './career';
import { charters } from './column';
import { hireTypes, battery, mounted } from './units';
import { kitList, kitKeys, standards, standardKeys } from './quartermaster';
import { fronts, ranks } from './world';

export const tabs = { ground: 'Land', army: 'Army', orders: 'Orders', waves: 'Waves', book: 'Campaign' };
export type Palette = keyof typeof tabs;
export type Tool = Stamp | 'erase' | 'move';
export type Cursor = {
  index: number;
  unit: number;
  order: number;
  wave: number;
  size: number;
  brush: Tool;
  tab: Palette;
  flag: boolean;
};
export function toolButton(cmd: string, caption: string, mark = '', css = '', title = '', disabled = false) {
  return (
    '<button type="button" data-cmd="' +
    cmd +
    '" class="' +
    css +
    '" title="' +
    safe(title || caption) +
    '"' +
    (disabled ? ' disabled' : '') +
    '>' +
    (mark ? icon(mark) : '') +
    (caption ? '<span>' + safe(caption) + '</span>' : '') +
    '</button>'
  );
}
const pick = toolButton;
type MenuItem = string | [string | number, string];
function menu(key: string, name: string, value: string | number, values: MenuItem[]) {
  return (
    '<label>' +
    safe(name) +
    '<select data-set="' +
    key +
    '">' +
    values
      .map((v) => {
        const [a, b] = Array.isArray(v) ? v : [v, v];
        return (
          '<option value="' + safe(a) + '"' + (a === value ? ' selected' : '') + '>' + safe(b) + '</option>'
        );
      })
      .join('') +
    '</select></label>'
  );
}
function counter(key: string, name: string, value: number, min: number, max: number) {
  return (
    '<label>' +
    name +
    '<input data-set="' +
    key +
    '" type="number" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    value +
    '"></label>'
  );
}
const input = (key: string, name: string, val: string, length: number) =>
  '<label>' +
  name +
  '<input data-set="' +
  key +
  '" maxlength="' +
  length +
  '" value="' +
  safe(val) +
  '"></label>';
const choices = (names: string[]) => names.map((n, i): MenuItem => [i, n]);
const trio = (...many: string[]) => '<div class="studio-row">' + many.join('') + '</div>';
const chapter = (name: string, detail: string | number = '') =>
  '<h3>' + name + '<span>' + detail + '</span></h3>';
const describe = (s: string) => '<p class="studio-hint">' + s + '</p>';
const brushIcon: Record<Tool, string> = {
  grove: 'tree',
  hill: 'hill',
  lake: 'ice',
  house: 'home',
  village: 'village',
  mill: 'mill',
  fort: 'fort',
  wall: 'wall',
  ruin: 'ruin',
  quarry: 'stone',
  pyramid: 'sand',
  erase: 'erase',
  move: 'shift',
};
const ground = (f: CanvasField, t: Cursor) => {
  const tools = { ...stampNames, move: 'Move', erase: 'Erase' };
  return (
    chapter('Terrain', f.marks.length + '/' + MAX_BRUSH) +
    '<div class="stamp-list">' +
    Object.entries(tools)
      .map(
        ([k, n]) =>
          '<button type="button" data-cmd="brush:' +
          k +
          '" class="' +
          (t.brush === k ? 'selected' : '') +
          '" aria-pressed="' +
          (t.brush === k) +
          '">' +
          icon(brushIcon[k as Tool]) +
          n +
          '</button>',
      )
      .join('') +
    '</div>' +
    '<div class="workshop-tabs sizes">' +
    ['Small', 'Medium', 'Large']
      .map((name, i) => pick('size:' + i, name, '', t.size === i ? 'selected' : ''))
      .join('') +
    '</div>' +
    chapter('Landscape') +
    trio(
      menu(
        'size',
        'Playable area',
        f.w,
        sizes.map(([w, h]) => [w, w + ' × ' + h + ' m']),
      ),
      menu('terrain', 'Relief', f.terrain, choices(['Flat', 'Gentle', 'Rolling', 'Hilly', 'Steep'])),
    ) +
    trio(
      menu('season', 'Season', f.season, Object.entries(seasons)),
      menu('weather', 'Weather', f.weather, skies),
    ) +
    trio(
      menu('river', 'River', f.river, choices(['Dry road', 'Brook', 'River', 'Wide river'])),
      menu('forts', 'Redoubts', f.forts, choices(['None', 'West', 'East', 'Both'])),
    ) +
    (f.river
      ? trio(
          ...f.bridges.map((v, i) =>
            counter('bridge-' + i, fronts[i] + ' bridge', v, [-51, -9, 20][i], [-20, 9, 51][i]),
          ),
        )
      : '') +
    menu(
      'encampment',
      'Rear camp',
      f.encampment,
      Array.from({ length: 12 }, (_, i) => [i, bivouac(mapOffset + i)!.title]),
    ) +
    describe(
      'Paint on the map. Right-click removes scenery. Drag to plant woods or lay walls. Shift-click to move an existing feature.',
    ) +
    pick(
      'clear',
      'Clear scenery',
      'reset',
      'wide',
      'Remove all scenery on this sheet. Undo restores it.',
      !f.marks.length,
    )
  );
};
const army = (a: Album, f: CanvasField, t: Cursor) => {
  const u = a.units[t.unit],
    p = f.positions[t.unit],
    [lo, hi] = allowedCount(u.arm);
  const controls = kitKeys
    .filter((k) => !(k === 'muskets' && mounted(u.arm)) && !(k === 'bayonets' && battery(u.arm)))
    .map((k) => {
      const weapons = k === 'muskets' && battery(u.arm),
        riders = k === 'bayonets' && mounted(u.arm);
      return menu(
        'kit-' + k,
        weapons ? 'Battery' : riders ? 'Swords' : kitList[k].name,
        u.kit[k],
        choices(
          kitList[k].tiers.map((v, i) =>
            weapons
              ? 'Battery ' + (i + 1)
              : riders
                ? ['Service steel', 'Regimental steel', 'Guard steel'][i]
                : v.name,
          ),
        ),
      );
    });
  return (
    chapter('Order of battle', totalStrength(a).toLocaleString() + ' / 2,688') +
    '<div class="unit-picks">' +
    a.units
      .map(
        (v, i) =>
          '<button type="button" data-cmd="unit:' +
          i +
          '" class="' +
          (i === t.unit ? 'selected' : '') +
          '" title="' +
          safe(v.name) +
          ' · ' +
          arms[v.arm].name +
          '"><img src="' +
          portrait(v.arm, i, a.livery) +
          '" alt="">' +
          ranks[i] +
          '</button>',
      )
      .join('') +
    '</div>' +
    trio(
      pick('new-unit', 'Add', 'plus', '', 'Add a company', a.units.length >= 24 || totalStrength(a) >= 2688),
      pick(
        'clone-unit',
        'Copy',
        'book',
        '',
        'Duplicate this company',
        a.units.length >= 24 || totalStrength(a) + u.count > 2688,
      ),
      pick('remove-unit', 'Remove', 'minus', '', 'Keep at least six companies', a.units.length === 6),
    ) +
    chapter(ranks[t.unit] + ' · ' + safe(u.name), 'Field ' + (t.index + 1)) +
    trio(
      input('unit-name', 'Name', u.name, 23),
      menu(
        'arm',
        'Type',
        u.arm,
        hireTypes.map((k) => [k, arms[k].name]),
      ),
    ) +
    trio(
      counter(
        'count',
        battery(u.arm) ? 'Crews' : 'Strength',
        u.count,
        lo,
        Math.min(hi, 2688 - totalStrength(a) + u.count),
      ),
      counter('files', 'Files', u.files, 5, 40),
      menu('veteran', 'Experience', u.veteran, choices(training)),
    ) +
    trio(
      counter('position-x', 'East', p.x, -f.w / 2 + 4, f.w / 2 - 4),
      counter('position-z', 'South', p.z, -11, 48),
      pick('deploy', 'Form line', 'line', '', 'Spread the army into ranks'),
    ) +
    chapter('Equipment & colours') +
    '<div class="studio-gear">' +
    controls.join('') +
    menu(
      'standard',
      'Standard',
      u.standard,
      standardKeys.map((k) => [k, standards[k].name]),
    ) +
    '</div>' +
    menu(
      'livery',
      'Army uniform',
      a.livery,
      coatKeys.map((k) => [k, colours[k].name]),
    ) +
    describe(
      'Drag a company on the map or click to post it. Its initial position belongs to this field. Its kit, strength and experience carry through the campaign.',
    )
  );
};
const waves = (f: CanvasField, t: Cursor) => {
  const w = f.waves[t.wave];
  return (
    chapter('Opposition', waveSize(f).toLocaleString() + ' attackers') +
    trio(
      menu(
        'enemy',
        'Army',
        f.enemy,
        Object.entries(uniforms).map(([k, v]) => [k, v.name]),
      ),
      menu('terror', 'Undead rules', f.terror, choices([...terrors])),
    ) +
    menu(
      'allies',
      'Allied flanks',
      f.allies,
      choices(
        Array.from({ length: maxWing(f) + 1 }, (_, i) =>
          i ? i + ' regiment' + (i > 1 ? 's' : '') + ' on each flank' : 'No supporting armies',
        ),
      ),
    ) +
    chapter('Waves', f.waves.length + ' / ' + MAX_WAVES) +
    '<div class="stage-list">' +
    f.waves
      .map((v, i) =>
        pick(
          'wave:' + i,
          i + 1 + ' · ' + fronts[v.side] + ' · ' + (v.men + v.dead).toLocaleString() + ' attackers',
          v.dead ? 'skull' : 'people',
          i === t.wave ? 'selected' : '',
        ),
      )
      .join('') +
    '</div>' +
    lineActions('wave', t.wave, f.waves.length, MAX_WAVES) +
    chapter('Wave ' + (t.wave + 1)) +
    trio(
      counter('men', 'Living', w.men, 0, 4000),
      counter('dead', 'Undead', w.dead, 0, 4000),
      counter('guns', 'Field pieces', w.guns, 0, Math.min(16, Math.floor(w.men / 12))),
    ) +
    trio(
      menu('side', 'Approach', w.side, choices(fronts)),
      counter('delay', 'Rest after wave · s', w.delay, 2, 45),
    ) +
    describe(
      'Each wave has 24 to 4,000 attackers. Crews count towards the living. Rest begins when the field is clear. The final wave ends the battle.',
    ) +
    describe(
      [
        'Only the undead you place appear.',
        'Both armies face the rising from wave two.',
        'Graves stir and sick men can turn.',
        'The Hollow Guard joins the ranks of the dead.',
        'Send the Marshal with the final undead wave.',
      ][f.terror],
    )
  );
};
const orders = (f: CanvasField, t: Cursor) => {
  const o = f.orders[t.order];
  return (
    chapter('Headquarters', f.orders.length + ' / ' + MAX_STEPS) +
    '<div class="stage-list">' +
    f.orders
      .map((v, i) =>
        pick(
          'order:' + i,
          i + 1 + ' · ' + tasks[v.task] + ' · W' + v.wave,
          'flag',
          i === t.order && !t.flag ? 'selected' : '',
        ),
      )
      .join('') +
    '</div>' +
    lineActions('order', t.order, f.orders.length, MAX_STEPS) +
    chapter('Order ' + (t.order + 1)) +
    menu('task', 'Assignment', o.task, Object.entries(tasks)) +
    trio(
      menu(
        'when',
        'Start on wave',
        o.wave,
        f.waves.map((_, i) => [i + 1, 'Wave ' + (i + 1)]),
      ),
      counter('seconds', 'Hold · s', o.seconds, 3, 35),
    ) +
    trio(counter('task-x', 'East', o.x, -94, 94), counter('task-z', 'South', o.z, -85, -5)) +
    pick('marker', 'Place order ' + (t.order + 1), 'flag', 'wide ' + (!t.flag ? 'selected' : '')) +
    describe(
      'Click the map to set the meeting point. Complete orders in sequence. Escort parties head for the rear road.',
    ) +
    chapter('Optional outpost') +
    pick('outpost', 'Move gold flag', 'award', 'wide ' + (t.flag ? 'selected' : '')) +
    describe('Hold this secondary objective for eight seconds before wave three to earn a reward.')
  );
};
function lineActions(target: string, index: number, n: number, limit: number) {
  return trio(
    pick('new-' + target, 'Add', 'plus', '', 'Add after selection', n === limit),
    pick('up-' + target, '', 'back', '', 'Move earlier', !index),
    pick('down-' + target, '', 'right', '', 'Move later', index + 1 === n),
    pick('remove-' + target, '', 'minus', '', 'Remove selection', n <= 1),
  );
}
function book(a: Album, f: CanvasField, t: Cursor) {
  const law = charters[f.law];
  return (
    chapter('Campaign', a.fields.length + ' / ' + MAX_FIELDS) +
    input('album', 'Campaign name', a.name, 32) +
    input('army', 'Regiment', a.army, 32) +
    trio(
      counter('crowns', 'Crowns', a.crowns, 0, 9999),
      counter('supplies', 'Supplies', a.supplies, 0, 345),
      counter('seed', 'Seed', a.seed, 1, 2147483647),
    ) +
    menu(
      'livery',
      'Uniform',
      a.livery,
      coatKeys.map((k) => [k, colours[k].name]),
    ) +
    chapter('Field ' + (t.index + 1), 'March in sequence') +
    input('name', 'Location', f.name, 28) +
    '<label>Briefing<textarea data-set="note" rows="3" maxlength="200">' +
    safe(f.note) +
    '</textarea></label>' +
    menu(
      'law',
      'Campaign rule',
      f.law,
      chapters.map((v) => [v.key, v.name + ' · ' + charters[v.key].name]),
    ) +
    describe(law.note) +
    lineActions('field', t.index, a.fields.length, MAX_FIELDS) +
    pick(
      'clone-field',
      'Duplicate field',
      'book',
      'wide',
      'Copy terrain, positions and orders',
      a.fields.length === MAX_FIELDS,
    ) +
    chapter('Starting points') +
    trio(
      pick('template:frost', 'Winter'),
      pick('template:desert', 'Egypt'),
      pick('template:blank', 'Blank'),
    ) +
    describe(
      'Templates replace the working sheet. Undo brings the previous one back. Saved play stays separate from this draft.',
    )
  );
}
export function toolPane(a: Album, t: Cursor) {
  const f = a.fields[t.index];
  return t.tab === 'army'
    ? army(a, f, t)
    : t.tab === 'orders'
      ? orders(f, t)
      : t.tab === 'waves'
        ? waves(f, t)
        : t.tab === 'book'
          ? book(a, f, t)
          : ground(f, t);
}
