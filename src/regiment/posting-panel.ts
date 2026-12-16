import { missionBrief } from './briefing';
import { studied } from './studies';
import { trophyDrill } from './spoils';
import { award, issuePlan } from './baggage';
import { branches, slotUse, attachmentPrice, reinforcementPlan } from './field-party';
import { icon, companyPortrait } from './insignia';
import { unitImage } from './miniatures';
import { button } from './hud';
import { type Session, safe } from './state';
import { cardOrder, corps, battery, mounted } from './units';
import { arms } from './regiment';
import { progress } from './growth';
import { ranks } from './world';
import './posting-panel.css';

export function postingPanel(g: Session) {
  const { b, c, picks } = g;
  const party = b.party!;
  const { order } = party,
    used = slotUse(c, order, picks);
  const pool = c.baggage?.supplies ?? 0,
    flags = trophyDrill(c),
    rank = award(c, 'school') + flags + (c.tech.instructors ?? 0) + 2 * studied(c, 'instructors');
  const total = picks.reduce((n, i) => n + party.fit[i], 0);
  const columns = reinforcementPlan(party, picks, b.plan.waveCounts.length);
  const relief = columns.reduce((n, p) => n + party.fit[p.id], 0);
  const plan = issuePlan(c, used.cost);
  const limit = (label: string, n: number, max: number) =>
    !max
      ? ''
      : '<span class="' + (n === max ? 'full' : '') + '">' + label + ' <b>' + n + ' / ' + max + '</b></span>';
  const line =
    branches.map((k) => limit(k, Math.min(used[k], order[k]), order[k])).join('') +
    limit('Open', used.open, order.open) +
    limit('Extra', used.extra, order.extra);
  const opt = order.extra ? 'Extra companies cost ' + attachmentPrice + ' supplies each.' : '';
  const grade =
    rank && !c.route?.replay
      ? 'Fit reserves earn +' +
        rank +
        ' XP each on victory' +
        (flags ? ' (+' + flags + ' from colours)' : '') +
        ', up to grade III.'
      : c.route?.replay
        ? 'Replay only. Your army returns unchanged.'
        : 'Build the drill ground in Camp → Train to give reserves XP.';
  const cards = cardOrder(c.companies)
    .map((i) => {
      const co = c.companies[i],
        arm = co.arm,
        title = arms[arm].name,
        n = party.fit[i];
      const arrival = columns.find((p) => p.id === i);
      const selected = picks.includes(i),
        allowed = !selected && n > 0 && party.valid([...picks, i]);
      const more = slotUse(c, order, [...picks, i]);
      const extra = more.cost > used.cost;
      const reason = selected
        ? party.extended
          ? 'Remove from the opening line'
          : 'Move to reserve'
        : !n
          ? 'None fit to serve'
          : allowed
            ? extra
              ? 'Attach for ' + attachmentPrice + ' supplies'
              : 'Add to the field'
            : more.extra > order.extra
              ? 'No free slot for ' + corps(arm).toLowerCase()
              : 'More supplies needed';
      const art =
        mounted(arm) || battery(arm) ? unitImage(arm) : '<img src="' + companyPortrait(c, i) + '" alt="">';
      const tag = selected
        ? party.extended
          ? 'Opening'
          : 'Field'
        : arrival
          ? 'By wave ' + arrival.wave
          : !n
            ? 'Absent'
            : allowed
              ? extra
                ? '+' + attachmentPrice
                : 'Add'
              : 'Reserve';
      const tip = co.name + ' · ' + title + ' · ' + reason;
      return (
        '<button type="button" class="detail-card ' +
        (selected ? 'out' : '') +
        '" data-action="pick:' +
        i +
        '" aria-pressed="' +
        selected +
        '" aria-label="' +
        ranks[i] +
        ' · ' +
        safe(tip) +
        '" data-tip="' +
        safe(tip) +
        '" ' +
        (!selected && !allowed ? 'disabled' : '') +
        '>' +
        art +
        '<span><b>' +
        ranks[i] +
        ' · ' +
        title +
        '</b><small>' +
        safe(co.name) +
        ' · Lv ' +
        progress(co, b.squads[i].merit).level +
        '</small></span>' +
        '<strong>' +
        n +
        '<small>' +
        tag +
        '</small></strong></button>'
      );
    })
    .join('');
  return (
    missionBrief(g) +
    '<div class="detail-orders"><div>' +
    line +
    '</div><p>' +
    order.brief +
    ' ' +
    opt +
    '</p></div>' +
    '<div class="detail-grid">' +
    cards +
    '</div>' +
    '<div class="detail-school">' +
    icon('tent') +
    '<span><b>' +
    (columns.length
      ? columns.length + ' marching · ' + (total + relief).toLocaleString() + ' total · '
      : '') +
    (party.ready.length - picks.length - columns.length) +
    ' in camp</b> · ' +
    grade +
    '</span></div>' +
    '<div class="detail-totals"><b>' +
    picks.length +
    ' companies · ' +
    total.toLocaleString() +
    ' fit</b><span>' +
    icon('wagon') +
    pool +
    ' supplies · ' +
    (plan.issued - used.cost - plan.detailCost) +
    ' rations' +
    (plan.detailCost ? ' + ' + plan.detailCost + ' support' : c.baggage?.detail ? ' · Crew stood down' : '') +
    (used.cost ? ' + ' + used.cost + ' extra' : '') +
    (plan.ration !== plan.selected ? ' · Reduced rations' : '') +
    '</span></div>'
  );
}
export function postingActions(g: Session) {
  const allow = g.b.party!.valid(g.picks);
  return (
    '<div class="detail-actions">' +
    button('pick-auto', 'reset', 'Suggest', 'Recommend a force without extra costs') +
    button('pick-clear', '', 'Clear', 'Move all companies into reserve') +
    (g.partyLine
      ? button(
          'pick-keep',
          'back',
          'Keep posts',
          'Cancel the formation change and keep the selected companies',
        )
      : '') +
    (g.campReview
      ? '<span class="draft-note">' +
        (g.partyLine === 'wide'
          ? 'Wide front'
          : g.partyLine === 'reserve'
            ? 'Reserve line'
            : 'Keep current posts') +
        ' · Deploy to confirm</span>'
      : button(
          'pick-apply',
          'flag',
          'Deploy ' + g.picks.length,
          'Confirm companies and arrange the line · Enter',
          'primary',
          !allow,
        )) +
    '</div>'
  );
}
