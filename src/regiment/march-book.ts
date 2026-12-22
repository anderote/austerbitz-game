import { studied } from './studies';
import { ranks } from './world';
import type { Session } from './state';
import { safe } from './state';
import { arrivalPreview, type Campaign, type AfterAction } from './regiment';
import { button } from './hud';
import { icon } from './insignia';
import {
  allowance,
  blanketCost,
  commissionTerms,
  closing,
  lastLeg,
  prediction,
  russianStop,
  rolls,
  receipts,
  rule,
  theatreKey,
  treatmentLeft,
  winterAt,
  type MarchPace,
  type Load,
} from './column';
import { russianChart } from './russian-chart';
import { services } from './commissions';
import { rations, activeRank } from './baggage';
import { stageAt } from './road';
import './march-book.css';

const number = (x: number) => x.toLocaleString('en-US');
const signed = (x: number) => (x < 0 ? '−' : x > 0 ? '+' : '') + number(Math.abs(x));
const temp = (x: number) => (x < 0 ? '−' : '') + Math.abs(x) + ' °C';
const pace: Record<MarchPace, string> = {
  steady: 'Steady march',
  forced: 'Forced march',
  rest: 'Rest a day',
};
const loads: Record<Load, string> = {
  balanced: 'Share space',
  patients: 'Carry wounded',
  stores: 'Salvage kit',
  relief: 'Aid neighbours',
};
const caption = (label: string, n: string, warning = false) =>
  '<span' + (warning ? ' class="trouble"' : '') + '><strong>' + n + '</strong>' + label + '</span>';
const choice = (key: string, mark: string, title: string, desc: string, taken: boolean) => {
  const active = taken ? 'chosen' : '';
  return button(
    'march-set:' + key,
    '',
    '<b>' + icon(mark) + title + '</b><span>' + desc + '</span>',
    '',
    'march-pick ' + active,
  ).replace('<button ', '<button aria-pressed="' + taken + '" ');
};

// The projected endpoint is a view of the orders. Only nextDay writes the
// actual roll, and discharges in the new camp may change it before battle.
function marchForecast(g: Session, projected: ReturnType<typeof arrivalPreview>, next: string) {
  const { c, comparison: source } = g;
  if (russianStop(c) < 0 || russianStop(c, c.night + 1) < 0) return '';
  const base = source ? arrivalPreview(c, source) : { ...rolls(c), supplies: 0, respect: c.column!.respect };
  const title = source
    ? 'Compared with ' +
      pace[source.pace] +
      ' · ' +
      loads[source.load] +
      (source.coats ? ' · Winter kit' : '')
    : 'Change from departure, including hospital discharges';
  const controls = source
    ? button('compare-march:use', 'reset', 'Restore', 'Restore the pinned march orders') +
      button('compare-march:clear', 'close', 'Unpin', 'Compare with your current army')
    : button(
        'compare-march:pin',
        'flag',
        'Pin orders',
        'Keep this forecast for comparison while you try other orders',
        '',
        !projected,
      );
  const change = (difference: number, label: string) =>
    '<span class="' +
    (difference > 0 ? 'better' : difference < 0 ? 'worse' : '') +
    '"><b>' +
    signed(difference) +
    '</b>' +
    label +
    '</span>';
  const delta =
    projected && base
      ? change(projected.ready - base.ready, 'Fit') +
        change(projected.survivors - base.survivors, 'Survivors') +
        change(projected.supplies - base.supplies, 'Supplies') +
        change(projected.respect - base.respect, 'Reputation')
      : '';
  return `<aside class="order-map">
    <div class="russian-scroll">${russianChart(c, c.night + 1, false, projected?.ready)}</div>
    <div class="forecast-note"><header><strong>${safe(next)} · Proposed arrival</strong><div>${controls}</div></header>
    <p>${projected ? title : 'Choose affordable orders to see the projected muster.'}</p>
    ${delta ? '<div class="forecast-change" aria-live="polite">' + delta + '</div>' : ''}</div>
    </aside>`;
}
function roadChoices(g: Session, p: ReturnType<typeof prediction>) {
  const { c, itinerary: o } = g;
  const items: string[] = [];
  if (studied(c, 'surveyors')) {
    const direct = prediction(c, { ...o, surveyors: false });
    const detour = prediction(c, { ...o, surveyors: true });
    items.push(
      choice('surveyors', 'hill', 'Detour · 4', `Missing ${direct.left} → ${detour.left}`, !!o.surveyors),
    );
  }
  if (studied(c, 'leave'))
    items.push(choice('leave', 'medic', 'Recovery leave · 4', '12 extra discharges', !!o.leave));
  if (studied(c, 'cache') && (!c.column!.cached || p.temp < 0))
    items.push(
      choice(
        'cache',
        'chest',
        c.column!.cached ? 'Collect cache' : 'Leave cache',
        c.column!.cached ? 'Draw eight supplies' : 'Set aside eight for winter',
        !!o.cache,
      ),
    );
  if (p.temp < 0) {
    if (studied(c, 'shelter'))
      items.push(choice('shelter', 'tent', 'Shelter · 5', 'Half the exposure', !!o.shelter));
    if (studied(c, 'warmth'))
      items.push(
        choice(
          'warmth',
          'sun',
          'Warming post · 3',
          o.warmth ? 'Protect ' + ranks[o.warmth - 1] + ' · Change' : 'Cycle companies',
          !!o.warmth,
        ),
      );
    if (studied(c, 'sledges'))
      items.push(choice('sledges', 'cart', 'Sledges · 3', 'No patients lost or kit gained', !!o.sledges));
    if (studied(c, 'quarters'))
      items.push(
        choice(
          'quarters',
          'village',
          'Quarters · Rest + 8',
          'No exposure · +20 care · −10 morale',
          !!o.quarters,
        ),
      );
  }
  const notes = [
    p.refill ? 'Depot offers +4' : '',
    c.column!.cached && !p.draw ? '8 cached' : '',
    studied(c, 'winter') && p.temp < 0 ? p.exposureLosses + ' lost to cold' : '',
  ].filter(Boolean);
  if (!items.length && !notes.length) return '';
  return `<h4>March options <span>${notes.join(' · ')}</span></h4><div class="march-lines">${items.join('')}</div>`;
}
export function routeSheet(g: Session) {
  const { c, itinerary: o } = g,
    b = c.column!,
    p = prediction(c, o);
  const dest = rule(c, c.night + 1)!;
  const delta = p.lost + p.abandoned + p.left;
  const preview = arrivalPreview(c, o);
  const ordinary = prediction(c);
  const rest = prediction(c, { load: 'balanced', coats: false, pace: 'rest' });
  const force = theatreKey(c, c.night + 1) === 'prussia' ? 4 : 9;
  const pay = blanketCost[b.winter];
  const next = stageAt(c.night + 1, c).name;
  const treatment = 18 + Math.round(activeRank(c, 'bearers') * 4);
  return `<article class="route-sheet">
  <header><div><small>${safe(stageAt(c.night, c).name)} &nbsp; → &nbsp; ${safe(next)}</small>
  <strong>${dest.name}</strong></div><b>${temp(p.temp)}</b></header>
  <p>${dest.note}${theatreKey(c) !== theatreKey(c, c.night + 1) ? ' The new army carries over half your reputation gain or loss. Campaign services end here.' : ''}</p>
  <h4>March orders <span>${rations[p.issued].name} rations issued</span></h4>
  <div class="march-lines">
  ${choice('steady', 'flag', pace.steady, ordinary.price + ' supplies · Normal pace', o.pace === 'steady')}
  ${choice('forced', 'horse', pace.forced, 'Free · More sick · −' + force + ' morale', o.pace === 'forced')}
  ${choice('rest', 'tent', pace.rest, rest.price + ' supplies · +6 morale · More care', o.pace === 'rest')}
  </div>
  ${p.abandoned?'<p class="blood">Losses among the wounded will cost each affected company 5 morale.</p>':''}
  <h4>Wagon priority <span>Reputation ${b.respect} / 100</span></h4>
  <div class="march-lines four">
  ${choice('balanced', 'wagon', loads.balanced, 'Standard care · No extra cost', o.load === 'balanced')}
  ${choice('patients', 'medic', loads.patients, '5 supplies · +' + treatment + ' discharges · Save all patients', o.load === 'patients')}
  ${choice('stores', 'hammer', loads.stores, 'Up to +' + (9 + Math.round(2 * activeRank(c, 'wagons'))) + ' supplies · Fewer stretchers', o.load === 'stores')}
  ${choice('relief', 'people', loads.relief, '8 supplies · +6 reputation', o.load === 'relief')}
  </div>
  ${pay ? choice('coats', 'guard', 'Winter kit ' + b.winter + '/3', 'Issue next grade · ' + pay + ' supplies · Reduces exposure', o.coats) : '<p class="issued-kit">' + icon('ok') + ' Winter kit fully issued · 73% less exposure</p>'}
  ${roadChoices(g, p)}
  <h4>On the road <span>${number(p.ready)} fit · ${number(p.survivors - p.ready)} in care now</span></h4>
  <div class="march-counts" aria-live="polite">
  ${caption('Missing', number(p.left), p.left > 0)}${caption(p.temp < 0 ? 'Exposure' : 'Disease', number(p.lost), p.lost > 0)}${caption('Lost in transit', number(p.abandoned), p.abandoned > 0)}${caption('Fall ill', number(p.ill))}${caption('Recovered', preview ? '+' + number(preview.recovered) : '—')}
  </div>
  ${
    preview
      ? `<div class="arrival-muster" aria-live="polite"><b>${number(preview.ready)} fit at ${safe(next)}</b>
   <span class="arrival-line"><i style="width:${(preview.survivors * 100) / Math.max(1, p.survivors, preview.survivors)}%"></i><strong style="width:${(preview.ready * 100) / Math.max(1, p.survivors, preview.survivors)}%"></strong></span><span>${number(preview.survivors - preview.ready)} in care</span></div>`
      : ''
  }
  ${preview?.guard ? '<p class="arrival-help">' + Math.abs(preview.guard) + (preview.guard > 0 ? ' veterans of the Republic return in Guard companies.' : ' veterans leave for Guard service until the Hundred Days.') + '</p>' : ''}
  <div class="route-balance">
    <span>${icon('people')} Living &nbsp;<b>${number(p.survivors)} → ${number(preview?.survivors ?? p.survivors - delta)}</b></span>
    <span>${icon('flag')} Reputation <b>${p.goodwill}</b></span>
    <span>${icon('tent')} Draft <b>${p.levy || 'Closed'}</b></span>
  </div>
  <p class="route-cost ${p.shortage ? 'trouble' : p.cash ? '' : 'arrival-help'}">${p.affordable ? (p.shortage ? 'Short by ' + p.shortage + ' supplies. More men will desert or fall sick.' : p.cash ? 'Kit and depots add ' + p.cash + ' supplies. Includes the cost of travel.' : 'The projected roll includes hospital discharges and men well enough to return.') : !p.shortage ? 'Leave space for the cache or return it to storage.' : 'Short by ' + p.shortage + ' supplies. Change orders to continue.'}</p>
  </article>${marchForecast(g, preview, next)}`;
}
export function marchActions(g: Session) {
  const c = g.c,
    p = prediction(c, g.itinerary);
  return (
    '<div class="march-buttons">' +
    button('report', 'back', 'Report') +
    '<strong>Supplies ' +
    c.baggage!.supplies +
    ' → ' +
    (c.baggage!.supplies + p.supplies) +
    '</strong>' +
    button(
      'next',
      'flag',
      'March to ' + safe(stageAt(c.night + 1, c).name),
      'Confirm orders and advance one battle',
      'primary',
      !p.affordable,
    ) +
    '</div>'
  );
}
export function returnLine(r: AfterAction) {
  const q = r.column,
    l = q?.next;
  if (!q) return '';
  return (
    '<div class="roll-note"><strong>Fit for duty &nbsp;' +
    number(q.ready) +
    ' → ' +
    number(q.ended) +
    '</strong><span>' +
    number(q.living - q.ended) +
    ' in care · Reputation ' +
    q.respect +
    (q.commission ? ' · ' + services[q.commission.key].name + ' ' + q.commission.rank + '/3' : '') +
    '</span>' +
    (l
      ? '<p>' +
        pace[l.pace] +
        ' · ' +
        loads[l.load] +
        ' · ' +
        temp(l.temperature) +
        ' · ' +
        signed(l.supplies) +
        ' supplies<br>' +
        l.died +
        ' died · ' +
        l.left +
        ' missing · ' +
        l.sick +
        ' sick · ' +
        l.recovered +
        ' back to duty · ' +
        number(l.ready) +
        ' fit on arrival</p>'
      : '') +
    '</div>'
  );
}
function commissions(c: Campaign) {
  const q = commissionTerms(c);
  if (!q) return '';
  const { rank, current, days, end, cost, glory, ready } = q;
  const endName = safe(stageAt(end, c).name);
  const quota = icon('coin') + number(cost) + ' ' + icon('award') + number(glory);
  const reason = [
    cost > c.stores ? 'Need ' + number(cost - c.stores) + ' crowns' : '',
    glory > c.glory ? 'Need ' + (glory - c.glory) + ' renown' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const cards = q.choices
    .filter((key) => !current || current.key === key)
    .map((key) => {
      const s = services[key],
        tooltip =
          rank === 3 ? 'Fully funded' : reason || 'Pay once. Includes this field and the road after it.';
      return `<article><b>${icon(s.icon)}${s.name}${rank ? ' · ' + rank + '/3' : ''}</b><p>${s.effect}</p>
   ${rank === 3 ? '' : button('fund-service:' + key, '', (rank ? 'Upgrade' : 'Fund') + ' ' + quota, tooltip, 'commission-buy', !ready)}</article>`;
    })
    .join('');
  return `<div class="commissions"><h4>Campaign service · ${days} ${days === 1 ? 'battle' : 'battles'}</h4>
 <p class="small-ink">${current ? 'Funded' : 'Fund one service'} through ${endName}. Effects apply per rank.${!current ? ' Your choice lasts for the chapter.' : ''}</p>
 <div class="service-grants">${cards}</div>
 ${reason ? '<p class="small-ink">' + reason + '</p>' : ''}</div>`;
}
export function marchingCamp(c: Campaign, chest: string) {
  const b = c.column!,
    t = c.baggage!,
    l = lastLeg(c),
    policy = rule(c)!;
  const issued = blanketCost[b.winter];
  const missing = c.roster.filter((m) => m.struck === 'desertion').length;
  const cold = Math.round(b.winter * 24.4);
  return `<section class="march-camp">
 <div class="march-law"><div><small>${pace[b.condition]} · ${temp(winterAt(c, c.night))}</small><strong>${policy.name}</strong></div></div>
 <p>${policy.note}</p>
 <div class="march-counts">
 ${caption('Reputation', String(b.respect))}${caption('Supply change', signed(receipts(c)))}${caption('Draft', closing(c) ? 'Closed' : String(allowance(c)))}
 </div>
 <p class="small-ink">Local stores and reputation change the supplies earned on victory. ${missing ? number(missing) + ' missing since departure.' : ''}</p>
 ${commissions(c)}
 ${l ? '<h4>Last march · ' + loads[l.load] + '</h4><p>' + l.died + ' died · ' + l.left + ' missing · ' + l.sick + ' fell ill<br>' + l.recovered + ' returned to duty · ' + signed(l.supplies) + ' supplies</p>' : ''}
 <div class="march-order"><div><b>${icon('guard')} Winter kit · ${b.winter}/3</b><p>${cold}% less exposure on freezing marches. Persists across campaigns.</p></div>
 ${button('winter-issue', '', issued ? chest + issued : 'Max', 'Issue warmer clothing to the army', 'camp-buy', !issued || t.supplies < issued)}</div>
 ${
   closing(c)
     ? '<div class="march-order"><div><b>' +
       icon('medic') +
       ' Recover the wounded</b><p>' +
       treatmentLeft(c) +
       ' immediate treatments left. The ward and depot increase this limit.</p></div>' +
       button('hospital', 'medic', 'Triage') +
       '</div>'
     : '<div class="march-order"><div><b>' +
       icon('people') +
       ' Call up 96 conscripts</b><p>−5 reputation. Hire from this draft after regulars run out. New conscripts start at 45 morale.</p></div>' +
       button(
         'conscript',
         '',
         b.recruits === c.night ? 'Called' : b.replacements > 224 ? 'Full' : chest + 12,
         'Recruiting costs still apply',
         'camp-buy',
         b.recruits === c.night || b.replacements > 224 || t.supplies < 12,
       ) +
       '</div>'
 }
 </section>`;
}
