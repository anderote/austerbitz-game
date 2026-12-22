import { fieldDecisions } from './russian-orders';
import { rollWithGuard } from './guard';
import { reward, flagXP } from './spoils';
import { icon } from './insignia';
import { safe } from './escape';
import { stations, improvements, marksEarned } from './baggage';
import { request } from './objectives';
import { stageDay } from './road';
import { ranks } from './world';
import type { AfterAction, Campaign } from './regiment';

type Metric = [label: string, value: number | string];
const number = (n: number | string) => (typeof n === 'number' ? n.toLocaleString('en-US') : safe(n));
const countBox = (mark: string, label: string, n: number, tip: string) =>
  '<div class="dispatch-count" data-tip="' +
  safe(tip) +
  '">' +
  icon(mark) +
  '<div><b>' +
  number(n) +
  '</b><small>' +
  label +
  '</small></div></div>';
const entry = ([label, value]: Metric) =>
  '<div' +
  (value === 0 ? ' class="empty"' : '') +
  '><dt>' +
  label +
  '</dt><dd>' +
  number(value) +
  '</dd></div>';
function row(mark: string, title: string, values: Metric[], note = '') {
  if (!values.length && !note) return '';
  return (
    '<section class="dispatch-row"><h4>' +
    icon(mark) +
    '<span>' +
    safe(title) +
    '</span></h4><div><dl>' +
    values.map(entry).join('') +
    '</dl>' +
    (note ? '<div class="dispatch-note">' + safe(note) + '</div>' : '') +
    '</div></section>'
  );
}

// The roster counts outstanding patients. Add the men who returned in the
// same battle for the total wounded, and keep them out of the death roll.
export function strengthPanel(r: AfterAction) {
  const returned = r.supply?.returned ?? 0;
  return (
    '<section class="dispatch-strength" aria-label="Regimental casualties">' +
    countBox('fallen', 'Fallen', r.lost.length, 'Killed in this battle') +
    countBox(
      'medic',
      'Wounded',
      r.hurt.length + returned,
      'All wounded, including those returned to the line',
    ) +
    countBox('returned', 'Returned', returned, 'Recovered and rejoined the line during battle') +
    countBox('flight', 'Fled', r.fled ?? 0, 'Left the field alive and remain on the roll') +
    '</section>'
  );
}

export function fieldReturns(c: Campaign, r: AfterAction, practice: boolean) {
  const o = r.orders,
    d = r.duty,
    k = r.command,
    wing = r.support,
    supply = r.supply;
  const promoted = r.companies?.reduce((n, q) => n + q.advanced, 0) ?? 0;
  const levels = r.companies?.reduce((n, q) => n + (q.levels ?? 0), 0) ?? 0;
  const orders: Metric[] = o ? [['Orders met', o.met + ' / ' + o.given]] : [];
  if (o?.saved || o?.crossing) orders.push([o?.crossing ? 'Marchers' : 'Escorted', o.saved]);
  if (o?.carts || o?.crossing) orders.push(['Wagons', o.carts]);
  if (o?.crossing)
    orders.push(['Crossing held', o.crossing.seconds + ' s'], ['Patients', o.crossing.patients]);
  if (o?.boats) orders.push(['Boats through', o.boats.saved + ' / ' + o.boats.total]);
  if (o?.homes != null) orders.push(['Roofs saved', o.homes]);
  if (o?.survivors) orders.push(['Mustered', o.survivors.mustered + ' / ' + o.survivors.started]);
  if (o?.lost) orders.push(['Escort losses', o.lost]);
  const credited = r.companies?.flatMap((co, i) => (co.orderXP ? [ranks[i]] : [])) ?? [];
  const award = r.companies?.find((co) => co.orderXP)?.orderXP;
  const orderNote = [
    award && !practice ? '+' + award + ' company XP · ' + credited.join(', ') : '',
    o?.note,
    o?.choice && fieldDecisions[o.choice.prompt][o.choice.first ? 0 : 1][0],
    o?.post,
    o?.pact ? 'Truce accepted' : '',
    r.detachment != null && r.detachment >= 0
      ? ranks[r.detachment] + ' Company completed ' + request(stageDay(c), c).name
      : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const command: Metric[] = k
    ? [
        ['Reserve attacks', k.commits],
        ['Redirected', k.shifted],
        ['Withdrawn', k.extracted],
      ]
    : [];
  if(k?.prisoners)command.push(['Prisoners',k.prisoners]);
  if(k?.screens)command.push(['Rear guards',k.screens]);
  if(k?.gunsLost)command.push(['Guns abandoned',k.gunsLost]);
  if(k?.gunsSaved)command.push(['Guns withdrawn',k.gunsSaved]);
  if (k?.volleys) command.push(['Volleys', k.volleys]);
  if (k?.captured) command.push(['Posts lost', k.captured], ['Retaken', k.retaken ?? 0]);
  if (k?.allied) command.push(['Allies relieved', k.allied]);
  const detached = r.fieldSupport === 'detached';
  const damage =
    !supply || detached
      ? ''
      : [
          supply.destroyed.length ? 'Destroyed · ' + supply.destroyed.map((a) => stations[a]).join(', ') : '',
          supply.damaged.length ? 'Damaged · ' + supply.damaged.map((a) => stations[a]).join(', ') : '',
        ]
          .filter(Boolean)
          .join(' / ');
  const camp: Metric[] = detached
    ? [
        ['Train', 'In reserve'],
        ['Wounded', r.hurt.length],
      ]
    : [
        ['Convoy', c.refugees + '%'],
        ['Breaches', r.penetrations ?? (r.breach ? 'Yes' : 0)],
      ];
  if (r.enemyCare)
    camp.push(
      ['Enemy returned', r.enemyCare.returned],
      ['Enemy baggage', r.enemyCare.destroyed ? 'Destroyed' : r.enemyCare.overrun ? 'Taken' : 'Held'],
    );
  if (supply?.detail && !practice)
    camp.push([
      improvements[supply.detail].name,
      r.won ? (marksEarned(r) === 2 ? '+2 marks' : '+1 mark') : 'Served',
    ]);
  if (supply && !practice) camp.push(['Supplies issued', supply.issued], ['Recovered', supply.earned]);
  if (supply?.surplus && !practice) camp.push(['Surplus sold', supply.surplus + ' crowns']);
  if (supply?.research && !practice) camp.push(['Research', '+' + supply.research + ' RP']);
  const care = r.care;
  const rescued = care?.names.length
    ? rollWithGuard(c)
        .filter((m) => care.names.includes(m.id))
        .map((m) => m.name)
    : [];
  const notes = [
    rescued.length ? 'Rejoined during battle · ' + rescued.join(', ') : '',
    care?.renown ? 'Convalescents · +' + care.renown + ' renown' : '',
  ]
    .filter(Boolean)
    .join('  /  ');
  const lines = [
    row('skull', 'Enemy', [
      ['Slain', r.kills],
      ['Routed', r.routed ?? 0],
      ['Risen', r.risen ?? 0],
    ]),
    care
      ? row(
          'medic',
          'Hospital',
          [
            ['Awaiting pickup', care.awaiting],
            ['On stretchers', care.carried],
            ['In beds', care.admitted],
            ['Post dispatches', care.covered],
            ['People returned', care.rescued],
          ],
          notes,
        )
      : row('medic', 'Hospital', [
          ['Wounded', r.hurt.length + (supply?.returned ?? 0)],
          ['Rejoined', supply?.returned ?? 0],
          ['In care', r.hurt.length],
        ]),
    row('award', 'Regiment', [
      ['Promotions', promoted],
      ['Levels gained', levels],
      ['Rallies', r.rallies ?? 0],
    ]),
    r.posting
      ? row(
          'book',
          'Duty roster',
          [
            ['Deployed', r.posting.fielded],
            ['In reserve', r.posting.reserved],
            ['Drilled', r.posting.trainees],
            ['Reserve XP', '+' + r.posting.xp],
          ],
          r.posting.cost ? 'Extra companies · ' + r.posting.cost + ' supplies' : '',
        )
      : '',
    row('flag', 'Orders', orders, orderNote),
    row(
      'tent',
      detached ? 'Fixed force' : r.campLost ? 'Camp lost' : r.enemyCare ? 'Two camps' : 'Camp',
      camp,
      damage,
    ),
    wing
      ? row('people', 'Allied wings', [
          ['Fielded', wing.fielded],
          ['Lost', wing.lost],
          ['Slain by allies', wing.kills],
        ])
      : '',
    k ? row('shako', k.commander, command) : '',
    d && (r.citations?.colours.length || d.lostColours || d.supplies)
      ? row(
          'flag',
          'Field spoils',
          [
            ['Colours held', r.won ? (r.citations?.colours.length ?? 0) : 0],
            ['Lost', d.lostColours ?? 0],
            ['Renown', r.won ? '+' + reward(r.citations?.colours ?? []) : 0],
            ['Company XP', r.won ? '+' + (r.citations?.colours ?? []).reduce((n, f) => n + flagXP(f), 0) : 0],
            ['Supplies found', d.supplies ?? 0],
          ],
          r.won
            ? 'Trade colours at camp. The train keeps supplies up to its capacity.'
            : 'Spoils left behind',
        )
      : '',
    d
      ? row('wagon', 'Field service', [
          ['Deliveries', d.deliveries],
          ['Wagons lost', d.lost],
          ['Crates', d.salvaged],
          ['Reliefs', d.relieved],
          ['Escorted home', d.escorted ?? 0],
          ['Exhausted', d.exhausted],
        ])
      : '',
    r.bounty != null
      ? row('coin', 'Treasury', [
          ['Bounties', '+' + number(r.bounty)],
          ['Spent', r.spent ?? 0],
          ['Hired', r.hired ?? 0],
        ])
      : '',
  ];
  return '<div class="dispatch-ledger">' + lines.join('') + '</div>';
}
