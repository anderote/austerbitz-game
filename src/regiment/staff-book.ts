import { reviewStaff, type Vacancy } from './staff';
import { jobs, jobsInfo, arms, type Soldier, appointment, fit } from './regiment';
import { positions, commandTeam, type Post } from './quartermaster';
import { safe, type Session } from './state';
import { ranks } from './world';
import { cardOrder } from './units';
import { button } from './hud';
import { icon, companyPortrait } from './insignia';
import './staff-book.css';

const title = (j: Post) => (j === 'bearer' ? 'Colours' : j === 'torch' ? 'Torch' : jobs[j]);

export function quickPosts(g: Session, m: Soldier, roll: Soldier[]) {
  if (g.fighting || !fit(g.c, m) || g.c.status !== 'camp' || m.role === 'officer') return '';
  const items = commandTeam.filter((j) => !appointment(g.c, m, j, roll));
  if (!items.length) return '';
  const note = (j: Post) =>
    jobs[j] + ' · ' + (positions[j].cost ? positions[j].cost + ' crowns' : 'Free') + ' · ' + jobsInfo[j];
  return `<button type="button" class="quick-open" aria-expanded="false" aria-label="Promote ${safe(m.name)}">${icon('plus')}</button>
  <div class="quick-posts" role="group" aria-label="Available appointments for ${safe(m.name)}">${items
    .map((j) => {
      const p = positions[j];
      const replace = j === 'officer' && roll.some((a) => a.role === 'officer' && !fit(g.c, a));
      return button(
        replace ? 'person:' + m.id : 'post:' + j + ':' + m.id,
        '',
        '<i>' +
          icon(p.icon) +
          (p.cost ? ' ' + p.cost + icon('coin') : '') +
          '</i><span>' +
          title(j) +
          '</span>',
        replace ? 'Review the wounded captain’s succession on the service record.' : note(j),
        'quick-post',
      );
    })
    .join('')}</div>`;
}
function postCell(g: Session, t: Vacancy, job: Post) {
  const slot = positions[job];
  const names = t.current.map((m) => m.name + (fit(g.c, m) ? '' : ' · back day ' + m.returnDay)).join(', ');
  const missing = t.current.length - t.active;
  const candidate = t.candidate;
  const action =
    g.staffMode === 'hire'
      ? 'Hire'
      : candidate
        ? 'Promote ' + candidate.name + ' · ' + candidate.xp + ' XP'
        : 'Promote';
  const tip = [
    ranks[t.id] + ' · ' + jobs[job],
    names,
    t.reason || action + ' · ' + (t.cost ? t.cost + ' crowns' : 'Free'),
    jobsInfo[job],
  ]
    .filter(Boolean)
    .join(' • ');
  const disabled = !!t.reason;
  const state = missing ? 'absent' : !disabled ? 'available' : t.active >= slot.limit ? 'filled' : 'waiting';
  const value = '<b>' + t.active + '<em>/' + slot.limit + '</em></b>';
  const suffix = missing
    ? icon('medic')
    : disabled
      ? t.active === slot.limit
        ? icon('ok')
        : ''
      : icon('plus');
  const label = value + suffix + (missing && !disabled ? icon('plus') : '');
  return `<div class="staff-cell ${state}" data-tip="${safe(tip)}"><button data-action="staff-post:${job}:${t.id}" aria-label="${safe(tip)}" ${disabled ? 'disabled' : ''}>${label}</button></div>`;
}
export function staffBook(g: Session, detail: () => string) {
  const c = g.c,
    mode = g.staffMode;
  const nav = `<div class="staff-mode">${button('staff-mode:promote', 'guard', 'Promote', 'Appoint men already on the roll', mode === 'promote' ? 'active' : '')}${button('staff-mode:hire', 'plus', 'Hire staff', 'Hire new specialists for the regiment', mode === 'hire' ? 'active' : '')}${button('staff-mode:detail', 'book', 'Details', 'Inspect this company’s staff', mode === 'detail' ? 'active' : '')}<strong>${icon('coin')}${c.stores}</strong></div>`;
  if (mode === 'detail') return nav + detail();
  const columns = reviewStaff(c, mode);
  const label = mode === 'promote' ? 'Promote' : 'Hire';
  const order = cardOrder(c.companies);
  const headers = columns
    .map(({ job, cost }) => {
      const p = positions[job];
      return `<div data-tip="${safe(jobsInfo[job])}">${icon(p.icon)}<b>${title(job)}</b><span>${cost ? icon('coin') + cost : p.xp + ' XP'}</span></div>`;
    })
    .join('');
  const bulk = columns
    .map(({ job, cost, batch }) => {
      const count = batch.length;
      const price = cost * count;
      const note = count
        ? label +
          ' one ' +
          jobs[job].toLowerCase() +
          ' per company · ' +
          batch.map((t) => ranks[t.id]).join(', ') +
          ' · ' +
          price +
          ' crowns'
        : 'No eligible companies';
      return button(
        'staff-post:' + job + ':all',
        '',
        count ? '+' + count + (price ? '<small>' + icon('coin') + price + '</small>' : '') : '–',
        note,
        'staff-batch',
        !count,
      );
    })
    .join('');
  return (
    nav +
    `<p class="staff-guide">${mode === 'hire' ? 'Hire new staff using crowns and available places.' : 'Choose + to promote a soldier in that company.'} Select a company for details. ${icon('medic')} In care</p>
  <div class="staff-table" role="region" aria-label="Regimental staff">
    <div class="staff-line staff-head"><div>Company<small>Fit / allowed</small></div>${headers}</div>
    ${order
      .map((id) => {
        const co = c.companies[id];
        return `<div class="staff-line staff-company${id === g.id ? ' current' : ''}">${button('staff-detail:' + id, '', '<img src="' + companyPortrait(c, id) + '" alt=""><b>' + ranks[id] + '</b><span>' + safe(co.name) + '<small>' + arms[co.arm].name + '</small></span>', co.name + ' · ' + arms[co.arm].name, 'company-name')}
       ${columns.map((col) => postCell(g, col.rows[id], col.job)).join('')}</div>`;
      })
      .join('')}
    <div class="staff-line staff-total"><div>${label} across roll<small>One per company</small></div>${bulk}</div>
  </div>
  <div class="ribbon center">${button('muster', 'book', 'Muster book', '', 'minor')}${button('command', 'flag', 'Bonuses', '', 'minor')}${button('hospital', 'medic', 'Hospital', '', 'minor')}</div>`
  );
}
