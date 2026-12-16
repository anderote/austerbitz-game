import { deskCost, desks, filled, offer, specialists, trained } from './attaches';
import { atCamp } from './baggage';
import type { Session } from './state';
import { button } from './hud';
import { icon, portrait } from './insignia';
import './attache-book.css';

export function attacheBook(g: Session) {
  const { c, attache: i } = g;
  if (!c.baggage) return '<p>Appointments require a campaign supply train.</p>';
  const person = specialists[i],
    total = desks(c),
    count = filled(c);
  const balance = c.baggage.supplies,
    canBuy = atCamp(c) && !g.practice && !g.fighting;
  const cards = specialists
    .map((p, j) => {
      const points = p.skills.reduce((n, [k]) => n + trained(c, k), 0);
      const face = portrait(
        j === 4 ? 'hussar' : j === 5 ? 'light' : 'line',
        j,
        c.livery,
        undefined,
        false,
        j,
      );
      return button(
        'attache:' + j,
        '',
        `<img alt="" src="${face}"><span><b>${p.role}</b><small>${p.name}</small><i>${points ? '✓ ' + points + ' / 6' : 'Available'}</i></span>`,
        p.skills[0][2],
        j === i ? 'active' : '',
      );
    })
    .join('');
  const nodes = person.skills
    .map(([, name, effect], j) => {
      const { done, cost, reason } = offer(c, i, j)!;
      const style = done ? 'learned' : reason.startsWith('Requires') ? 'locked' : reason ? 'saving' : 'ready';
      const label = done
        ? '✓ In service'
        : reason === 'Add a desk'
          ? reason
          : (j ? 'Buy' : 'Appoint') + ' · ' + cost;
      return button(
        'attache-buy:' + i + ',' + j,
        '',
        `<b>${icon(j === 5 ? 'award' : person.mark)}${name}</b><span>${effect}</span><strong>${label}</strong>`,
        reason || 'Spend ' + cost + ' supplies',
        'study-node ' + style,
        !!reason || !canBuy,
      );
    })
    .join('');
  const expand =
    count === total && total < specialists.length
      ? button(
          'attache-desk',
          'plus',
          'Add desk · ' + deskCost(c),
          'Permanent desk · Pay in supplies',
          '',
          !canBuy || balance < deskCost(c),
        )
      : '';
  return `<section class="attache-book">
 <header>${icon('chest')} <strong>${balance} supplies</strong><span>${count} / ${total} desks</span>${expand}</header>
 <nav aria-label="Attachés">${cards}</nav>
 <h3>${icon(person.mark)} ${person.name} <small>${person.home} · ${person.role}</small></h3>
 <p>Appointments and skills last the campaign. Pay with supplies. Complete both paths for the final skill.</p>
 <div class="branch-tree">${nodes}</div>
 </section>`;
}
