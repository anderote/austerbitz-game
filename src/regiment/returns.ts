import { fieldNotes } from './war-records';
import { archiveIndex } from './campaign-journal';
import { positions } from './imperial-reserve';
import { rollWithGuard } from './guard';
import { itinerary } from './itinerary';
import { returnLine } from './march-book';
import { requiem } from './blight-book';
import { citationLine } from './service-book';
import { arms, type AfterAction, type CompanyReport, type Discipline } from './regiment';
import { type Session, safe } from './state';
import { type Standard, standardKeys, standards } from './quartermaster';
import { fieldIndex, maps, ranks } from './world';
import { cardOrder, battery, mounted } from './units';
import { companyPortrait } from './insignia';
import { unitImage } from './miniatures';
import './returns.css';

const figures = new Intl.NumberFormat('en');
export const count = (n: number) => figures.format(n);
const breaks = (n: number) => (n === 1 ? '1 rout' : count(n) + ' routs');
export function disciplineLine(d: Discipline) {
  if (!(d.marching + d.forming + d.holding + d.routed + d.breaks)) return '';
  return `<p class="caption">Casualties · ${d.marching} moving · ${d.forming} forming · ${d.holding} steady · ${d.routed} fleeing · ${breaks(d.breaks)}</p>`;
}

export function companyBook(r: AfterAction) {
  if (!r.companies) return '';
  const routs = r.companies.reduce((n, co) => n + (co.discipline?.breaks ?? 0), 0);
  return `<details class="returns dispatch-book" data-return="${r.night}"><summary>Company reports <span>${routs ? breaks(routs) : 'XP and casualties'}</span></summary></details>`;
}
export function guardAction(g: Session, r: AfterAction) {
  const action = r.orders?.imperial;
  if (!action) return '';
  const first = g.c.roster.find((m) => m.id === action.leader);
  return (
    '<p class="caption"><b>Imperial Guard · ' +
    positions[action.sector] +
    '</b> · ' +
    action.sent +
    ' veterans sent · ' +
    (action.rallied === undefined
      ? 'Rally incomplete'
      : action.rallied + ' rallied formations' + (first ? ' · ' + safe(first.name) + ' at the post' : '')) +
    '</p>'
  );
}
export function journal(g: Session) {
  const c = g.c,
    chapter = itinerary(c).chapters[g.journalChapter];
  const reports = chapter
    ? c.history.slice(chapter.fields[0].id, chapter.fields.at(-1)!.id + 1)
    : c.history.slice();
  const empty = chapter
    ? '<p>No reports from this campaign yet.</p>'
    : '<p>Your first report will be entered at dawn.</p>';
  return (
    archiveIndex(c, g.journalChapter, !g.practice && !g.fighting) +
    (reports
      .reverse()
      .map(
        (r) => `<details class="returns dispatch-book" data-return="${r.night}">
  <summary>${c.route ? 'Battle' : 'Night'} ${r.night} · ${safe(maps[fieldIndex(c, r.night)].name)}
  <span>${count(r.kills)} slain · ${count(r.hurt.length)} wounded · ${count(r.lost.length)} fallen</span></summary></details>`,
      )
      .join('') || empty)
  );
}

export function names(g: Session, ids: number[], title: string) {
  if (!ids.length) return '';
  const chosen = new Set(ids);
  const roll = rollWithGuard(g.c).filter((m) => chosen.has(m.id));
  return `<details class="roll-names"><summary>${title} · ${count(roll.length)}</summary>
    <ul>${roll.map((m) => `<li><b>${ranks[m.company]}</b> ${safe(m.name)}</li>`).join('')}</ul></details>`;
}

type Page = {
  title: string;
  columns: string[];
  cells: (co: CompanyReport) => (number | string)[];
  note: string;
};
const service: Page = {
  title: 'Service',
  columns: ['Men', 'Slain', 'Hurt', 'Lost', 'XP', 'Grades'],
  cells: (co) => [co.fielded, co.slain, co.hurt, co.fallen, co.xp, co.advanced],
  note: 'Hurt and Lost show the final toll. The Grades column counts soldiers promoted through service.',
};
const morale: Page = {
  title: 'Morale',
  columns: ['Moving', 'Forming', 'Steady', 'Fleeing', 'Routs'],
  cells: (co) => {
    const d = co.discipline!;
    return [d.marching, d.forming, d.holding, d.routed, d.breaks];
  },
  note: 'Each casualty counts when it happens, including men who return. Routs count each time a company broke.',
};
export const casualtyTally = (co: CompanyReport) => {
  const d = co.discipline!;
  const total = d.marching + d.forming + d.holding + d.routed;
  const recovered = Math.max(0, total - co.fallen - co.hurt);
  return [total, recovered, co.hurt, co.fallen];
};
const care: Page = {
  title: 'Hospital',
  columns: ['Casualties', 'Returned', 'Waiting', 'Dead'],
  cells: casualtyTally,
  note: 'Returned counts recoveries during the battle. A soldier wounded twice is counted twice. Waiting counts those still under care at the end.',
};
const fire: Page = {
  title: 'Fire',
  columns: ['Shots', 'Hits', 'Hit rate', 'Slain'],
  cells: (co) => [
    co.shots!,
    co.hits!,
    co.shots ? Math.round((100 * co.hits!) / co.shots) + '%' : '—',
    co.slain,
  ],
  note: 'Shots count projectiles. Slain includes close combat and every enemy struck down by a single shot.',
};

function table(g: Session, night: number, rows: CompanyReport[], pages: Page[]) {
  const order = cardOrder(g.c.companies.slice(0, rows.length));
  const head = (i: number) => {
    const co = g.c.companies[i];
    const art =
      mounted(co.arm) || battery(co.arm)
        ? unitImage(co.arm)
        : `<img src="${companyPortrait(g.c, i)}" alt="">`;
    const arm = arms[co.arm].name.replace('-pounders', '-pdr');
    return `<th scope="row" title="${safe(co.name)} · ${arm}"><div>${art}<b>${ranks[i]}</b><span>${arm}</span></div></th>`;
  };
  const sum = rows.reduce<Required<Omit<CompanyReport, 'levels' | 'inCamp' | 'orderXP'>>>(
    (a, co) => {
      for (const k of ['fielded', 'slain', 'hurt', 'fallen', 'xp', 'advanced'] as const) a[k] += co[k];
      a.shots += co.shots ?? 0;
      a.hits += co.hits ?? 0;
      if (co.discipline)
        for (const k of ['marching', 'holding', 'forming', 'routed', 'breaks'] as const)
          a.discipline[k] += co.discipline[k];
      return a;
    },
    {
      fielded: 0,
      slain: 0,
      hurt: 0,
      fallen: 0,
      xp: 0,
      advanced: 0,
      held: 0,
      shots: 0,
      hits: 0,
      discipline: { marching: 0, holding: 0, forming: 0, routed: 0, breaks: 0 },
    },
  );
  const cells = (co: CompanyReport) =>
    pages
      .map((page) =>
        page
          .cells(co)
          .map(
            (n, index) =>
              `<td${n === '—' ? '' : ' data-score="' + parseFloat(String(n)) + '"'} class="${page.title}${n === 0 ? ' zero' : page.columns[index] === 'Routs' ? ' broken' : ''}">${typeof n === 'number' ? count(n) : n}</td>`,
          )
          .join(''),
      )
      .join('');
  return `<div class="return-pages">
    <div class="return-tabs" role="group" aria-label="Company report">
      ${pages.map((page, i) => `<label><input type="radio" name="roll-${night}" value="${page.title}" ${!i ? 'checked' : ''}>${page.title}</label>`).join('')}
    </div>
    <div class="return-scroll"><table class="return-grid" aria-label="Company results">
      <thead><tr><th scope="col">Company</th>${pages.map((page) => page.columns.map((k) => `<th scope="col" class="${page.title}">${k}</th>`).join('')).join('')}</tr></thead>
      <tbody>${order.map((i) => `<tr>${head(i)}${cells(rows[i])}</tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">Total</th>${cells(sum)}</tr></tfoot>
    </table></div>
    ${pages.map((page) => `<p class="caption ${page.title}">${page.note}</p>`).join('')}
  </div>`;
}

function allowSorting(book: HTMLDetailsElement) {
  const grid = book.querySelector('table');
  if (!grid) return;
  const body = grid.tBodies[0],
    original = Array.from(body.rows);
  const headers = Array.from(grid.tHead!.rows[0].cells);
  const orderBy = (head: HTMLTableCellElement) => {
    const column = head.cellIndex;
    const ascending = head.ariaSort === 'descending';
    for (const other of headers) other.removeAttribute('aria-sort');
    if (column) head.ariaSort = ascending ? 'ascending' : 'descending';
    const rows = original.slice();
    // Start ties in the same order as the bottom cards. No shots means
    // an unknown rate, so it stays at the bottom in both directions.
    if (column)
      rows.sort((a, b) => {
        const x = a.cells[column].dataset.score;
        const y = b.cells[column].dataset.score;
        if (x === undefined || y === undefined) return Number(x === undefined) - Number(y === undefined);
        return ascending ? Number(x) - Number(y) : Number(y) - Number(x);
      });
    body.replaceChildren(...rows);
    grid.parentElement!.scrollTop = 0;
  };
  for (const th of headers) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = th.textContent;
    button.title = th.cellIndex ? 'Sort by ' + th.textContent : 'Restore company order';
    button.setAttribute('data-tip', button.title);
    button.onclick = () => orderBy(th);
    th.replaceChildren(button);
  }
  book.addEventListener('change', () => orderBy(headers[0]));
}

// Only build the selected return. A completed Grand Campaign can have
// thousands of rows and many thousands of names across the campaign.
export function bindReturns(g: Session, shade: HTMLElement, colour: (key: Standard) => string) {
  const archive = g.panel === 'journal';
  for (const book of shade.querySelectorAll<HTMLDetailsElement>('[data-return]')) {
    book.addEventListener('toggle', () => {
      if (!book.open || !book.isConnected || book.childElementCount > 1) return;
      const r = archive ? g.c.history[Number(book.dataset.return) - 1] : g.c.history.at(-1);
      if (!r) return;
      const rows = r.companies;
      const unlocked = rows?.flatMap((co, i) => {
        const key = standardKeys.find((k) => co.held > 0 && standards[k].ribbons === co.held);
        return key ? [`<span>${colour(key)} ${ranks[i]} · ${standards[key].name}</span>`] : [];
      });
      const pages = [service];
      if (rows?.every((co) => co.discipline)) pages.push(morale);
      if (rows?.every((co) => co.shots !== undefined && co.hits !== undefined)) pages.push(fire);
      if (r.supply && rows?.every((co) => co.discipline)) pages.push(care);
      book.insertAdjacentHTML(
        'beforeend',
        (rows ? table(g, r.night, rows, pages) : '') +
          (unlocked?.length
            ? `<h4>Standards unlocked</h4><div class="unlocked">${unlocked.join('')}</div>`
            : '') +
          (archive
            ? returnLine(r) +
              guardAction(g, r) +
              requiem(g.c, r.curse) +
              fieldNotes(g.c,r.citations) + citationLine(g.c, r.citations) +
              names(g, r.hurt, 'Wounded') +
              names(g, r.lost, 'In memoriam') +
              `<p class="caption">${r.record.slice(0, 5).map(safe).join('<br>')}</p>`
            : ''),
      );
      allowSorting(book);
      if (!archive) book.scrollIntoView({ block: 'nearest' });
    });
  }
}
