import type { Campaign } from './regiment';
import { stageAt, stageDay } from './road';
import { corps } from './units';

export const branches = ['Infantry', 'Cavalry', 'Artillery'] as const;
type Branch = (typeof branches)[number];
type Posting = Record<Branch, number> & { name: string; open: number; extra: number; brief: string };
const posting = (
  name: string,
  Infantry: number,
  Cavalry: number,
  Artillery: number,
  open: number,
  extra: number,
  brief: string,
): Posting => ({ name, Infantry, Cavalry, Artillery, open, extra, brief });

// A field keeps its character whether played alone or inside a longer march.
// Open slots take any branch. Attachments exceed the normal establishment.
// A major action, workshop battle or drill uses the complete roster.
const orders: Record<string, Posting> = {};
function assign(fields: string, order: Posting) {
  for (const name of fields.split('|')) orders[name] = order;
}
assign(
  'Jemappes|Wertingen|Braga|Guttstadt|Roliça|Wattignies|Montebello|Gospić|Sorauren|Nijmegen|Orthez|Abensberg|Montereau|Biberach|Hollabrunn|Lahardane|San Rocco|Fort Manoel|Campo Tenese|Madliena Heights|Saalfeld|Alba de Tormes|Montmirail',
  posting(
    'Advance guard',
    0,
    0,
    0,
    7,
    1,
    'Choose any seven companies. One additional company can march with the train.',
  ),
);
assign(
  'Neerwinden|Mondovì|Renchen|Shubra Khit|Schleiz|Elbe outposts|Valladolid road|Dorogobuzh|Medyn|Ballina|Santa Maura|Zrmanja|Gračac|Castelo Branco|Santarém|Genappe',
  posting('Reconnaissance', 3, 2, 1, 0, 0, 'A mixed force will scout the approaches and hold the road.'),
);
assign(
  'Hondschoote|Montenotte|Black Forest road|Great St Bernard|Brünn road|Emmendingen|Lobau|Winter quarters|Roncesvalles|Nive|Winter depot|Bommelerwaard|Kita|Novoselo|Vido|St Paul’s Bay|Collooney|Sant’Eufemia',
  posting(
    'Foot detachment',
    5,
    0,
    0,
    0,
    0,
    'Only infantry can take this route. Choose up to five foot companies.',
  ),
);
assign(
  'Dego|Bassano|Kehl landing|El Arish|Donauwörth|Redinha|Halle|Waal ice|Killala Bay|Zakynthos|Kefalonia|Capua|Ballinamuck',
  posting(
    'Forward post',
    4,
    0,
    1,
    1,
    1,
    'Choose the infantry and battery, then add a company of any branch. A second attachment can follow.',
  ),
);
assign(
  'Fort Bard|Milan gates|Rastatt|Kehl in winter|Burgos castle|Badajoz|Porto|Almeida|Mdina|Maastricht|Gaeta|San Sebastián|The suburbs|Zaragoza|Orsha|Moscow|Wavre|Madrid return|Landshut',
  posting(
    'Siege column',
    6,
    0,
    2,
    1,
    2,
    'Infantry and batteries lead. Any branch may fill the open slot or join as extra support.',
  ),
);
assign(
  'Bautzen|Mozhaisk|Krasny|Neresheim|Günzburg|Heliopolis|Heilsberg|Pułtusk|Quatre Bras|Vimeiro|Kulm|Fuentes de Oñoro|La Rothière|Bailén|Hanau|Toulouse|Aboukir|Somosierra',
  posting(
    'Reinforced column',
    8,
    2,
    2,
    2,
    2,
    'A larger command with two open slots. Up to two further companies can join.',
  ),
);
export const attachmentPrice = 4;
export function postingAt(c: Campaign, day = stageDay(c)) {
  if (!c.route || c.route.custom) return;
  return orders[stageAt(day, c)?.name] as Posting | undefined;
}
export function quotaText(order?: Posting) {
  if (!order) return 'Full regiment';
  const slots = branches.flatMap((k) => (order[k] ? [order[k] + ' ' + k.toLowerCase()] : []));
  if (order.open) slots.push(order.open + (slots.length ? ' open' : ' of any type'));
  if (order.extra) slots.push('+' + order.extra + ' extra');
  return slots.join(' · ');
}
export function slotUse(c: Campaign, order: Posting, ids: readonly number[]) {
  const counts = { Infantry: 0, Cavalry: 0, Artillery: 0 };
  for (const i of ids) counts[corps(c.companies[i].arm)]++;
  const flex = branches.reduce((sum, k) => sum + Math.max(0, counts[k] - order[k]), 0);
  const extra = Math.max(0, flex - order.open);
  return { ...counts, open: Math.min(order.open, flex), extra, cost: extra * attachmentPrice };
}
export function fieldParty(c: Campaign, day = stageDay(c)) {
  const order = postingAt(c, day);
  if (!order) return;
  const fit = c.companies.map(() => 0);
  const merit = fit.slice();
  for (const m of c.roster) {
    if (m.fallen || m.returnDay > c.night || m.aide) continue;
    fit[m.company]++;
    merit[m.company] += m.xp;
  }
  const ready = fit.flatMap((n, i) => (n ? [i] : []));
  // Recommend full companies first, using experience to break equal strengths.
  // Blend the three branches when selecting open slots.
  const score = (i: number) => {
    const branch = corps(c.companies[i].arm);
    const size = branch === 'Infantry' ? 120 : branch === 'Cavalry' ? 36 : 6;
    return (
      Math.min(1.1, fit[i] / size) +
      Math.min(0.25, (merit[i] / fit[i]) * 0.001) +
      (branch === 'Infantry' ? 0.07 : 0)
    );
  };
  const ranked = [...ready].sort((a, b) => score(b) - score(a) || a - b);
  const recommended: number[] = [];
  for (const k of branches)
    recommended.push(...ranked.filter((i) => corps(c.companies[i].arm) === k).slice(0, order[k]));
  const open = ranked.filter((i) => !recommended.includes(i));
  // A free-choice advance guard should include a mounted company and a battery if possible.
  if (order.open >= 6) {
    for (const k of branches) {
      const index = open.findIndex((i) => corps(c.companies[i].arm) === k);
      if (index >= 0) recommended.push(...open.splice(index, 1));
    }
  }
  while (open.length && slotUse(c, order, recommended).open < order.open) recommended.push(open.shift()!);
  // Never strand a depleted army without a legal way to continue.
  if (!recommended.length) return;
  const funds = c.baggage?.supplies ?? 0;
  const valid = (list: number[]) => {
    if (
      !list.length ||
      list.length > ready.length ||
      new Set(list).size !== list.length ||
      !list.every((i) => Number.isInteger(i) && !!fit[i])
    )
      return false;
    const q = slotUse(c, order, list);
    return q.extra <= order.extra && q.cost <= funds;
  };
  const saved = c.detail?.day === day ? c.detail.ids : undefined;
  const ids = Array.isArray(saved) && valid(saved) ? [...saved] : [...recommended];
  const rest = ready.filter((i) => !ids.includes(i));
  const cost = slotUse(c, order, ids).cost;
  return { order, ids, ready, fit, recommended, rest, cost, valid };
}
export type FieldParty = NonNullable<ReturnType<typeof fieldParty>>;
