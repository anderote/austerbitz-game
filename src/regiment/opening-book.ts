import {
  fates,
  outcome,
  rollSearch,
  searchKey,
  type Fate,
  type Entry,
  type OpeningRoll,
} from './opening-roll';
import { servicePath } from './war-records';
import { jobs, gradeName, type Campaign, type Soldier } from './regiment';
import { companyPortrait } from './insignia';
import { award } from './service-book';
import { scars } from './distinctions';
import { ranks } from './world';
import { stageAt } from './road';
import { safe } from './escape';
import { printed } from './russian-print';
import './opening-roll.css';

const headings: Record<Fate, string> = {
  survived: 'Survived',
  battle: 'Fell in battle',
  road: 'Died on road',
  missing: 'Missing',
};

function fateAt(c: Campaign, m: Soldier, fate: Fate, place: string) {
  if (fate === 'survived') return 'With the army at ' + place;
  const stop = stageAt(m.fallen, c).name;
  if (fate === 'battle') return 'Fell at ' + stop;
  if (fate === 'missing') return 'Missing on the road to ' + stop;
  return 'Died of ' + m.struck + ' on the road to ' + stop;
}

function serviceRecord(c: Campaign, book: OpeningRoll, entry: Entry) {
  const { man: m, fate } = entry;
  const now = outcome(m, c.night);
  const home = c.companies[m.company];
  const guard = c.guard?.groups.find((k) => k.ids.includes(m.id));
  const history =
    guard && c.guard
      ? 'From ' +
        ranks[guard.from] +
        ' · ' +
        c.companies[guard.from].name +
        (guard.to === undefined
          ? ' · On Guard service'
          : ' → ' + ranks[guard.to] + ' · ' + c.companies[guard.to].name)
      : '';
  const away =
    guard && book.last >= (c.guard?.since ?? Infinity) && book.last < (c.guard?.returnDay ?? Infinity);
  const title = jobs[m.role] + ' · ' + ranks[m.company] + ' · ' + home.name;
  const later =
    now !== fate ? '<p class="later-loss">Later service · ' + safe(fateAt(c, m, now, '')) + '</p>' : '';
  const notes = m.deeds
    .slice()
    .reverse()
    .map((d) => {
      const day = /^(?:Day|Night) ([1-9]\d*) · (.*)$/.exec(d);
      if (!day || +day[1] > c.night) return '<li>' + safe(d) + '</li>';
      const post = stageAt(+day[1], c).name;
      return (
        '<li><strong>' +
        day[1] +
        (day[2].includes(post) ? '' : ' · ' + safe(post)) +
        '</strong> · ' +
        safe(day[2]) +
        '</li>'
      );
    })
    .join('');
  const metric = (value: number, caption: string) =>
    '<span><b>' + printed(value) + '</b>' + caption + '</span>';
  return `<header><img alt="" src="${companyPortrait(c, m.company, m)}"><div>
    <small>№ ${m.id} · ${safe(title)}</small>
    <h2>${safe(m.name)}</h2><p>${safe(m.home)} · Joined at ${safe(stageAt(m.joined, c).name)}</p></div></header>
    <div class="entry-fate ${fate}">${away ? 'On service with the Guard' : safe(fateAt(c, m, fate, book.finish))}</div>
    ${history ? '<p class="guard-past">' + safe(history) + '</p>' : ''}
    <h3>Service to date <em>${gradeName(m)}</em></h3>
    ${later}
    <div class="entry-life">${metric(m.served, 'Battles')}${metric(m.kills, 'Slain')}${metric(m.wounds, 'Wounds')}${metric(m.xp, 'XP')}</div>
    ${m.personal?.medals?.length ? '<div class="medal-band">' + m.personal.medals.map(award).join('') + '</div>' : ''}
    ${m.personal?.scars?.length ? '<p class="old-wounds">' + m.personal.scars.map((k) => scars[k][0]).join(' · ') + '</p>' : ''}
    ${servicePath(c,m,false)}
    ${notes ? '<ol class="entry-notes">' + notes + '</ol>' : '<p>There are no further entries in the service book.</p>'}`;
}

export function openingPage(book: OpeningRoll) {
  const tab = (key: Fate | 'all', label: string, n: number) =>
    '<button type="button" data-roll-filter="' +
    key +
    '" ' +
    (n ? '' : 'disabled') +
    '>' +
    label +
    '<b>' +
    printed(n) +
    '</b></button>';
  return `<div class="opening-return"><header>
    <h2>${safe(book.start)}${book.first === book.last ? '' : ' → ' + safe(book.finish)}</h2>
    <p>${safe(book.guard ?? 'Follow the men on the opening roll, including those in care. Later recruits are excluded.')}</p></header>
    <nav aria-label="Fate at ${safe(book.finish)}">${tab('all', 'On the roll', book.entry)}${fates.map((k) => tab(k, headings[k], book.counts[k])).join('')}</nav>
    <div class="entry-pages"><section>
    <input aria-label="Look up a soldier" type="search" maxlength="64" autocomplete="off" placeholder="Name, hometown or number">
    <div class="entry-list"></div>
    <footer><button type="button" data-turn="-1" aria-label="Previous names">◀</button><output></output><button type="button" data-turn="1" aria-label="More names">▶</button></footer>
    </section><article aria-live="polite"></article>
    </div></div>`;
}

// Only the visible page and one portrait get DOM nodes. An entire 24-company
// army can be searched without generating thousands of pixel portraits.
export function bindOpening(root: HTMLElement, c: Campaign, book: OpeningRoll, focus?: number) {
  const list = root.querySelector<HTMLElement>('.entry-list')!;
  const record = root.querySelector<HTMLElement>('article')!;
  const input = root.querySelector('input')!;
  const filters = Array.from(root.querySelectorAll<HTMLButtonElement>('button[data-roll-filter]'));
  const [prev, next] = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-turn]'));
  const total = root.querySelector('output')!;
  const pageSize = 9;
  let category = 'all',
    rows = book.list,
    start = 0;

  function pick(index: number) {
    const member = rows[index];
    record.innerHTML = member ? serviceRecord(c, book, member) : '<p>No names match this search.</p>';
    record.scrollTop = 0;
    list
      .querySelectorAll<HTMLElement>('[data-entry]')
      .forEach((el) => el.setAttribute('aria-pressed', String(Number(el.dataset.entry) === index)));
  }
  function display(index: number) {
    start = Math.floor(index / pageSize) * pageSize;
    list.innerHTML = rows
      .slice(start, start + pageSize)
      .map(({ man: m, fate }, i) => {
        const status = fate === 'survived' ? book.finish : stageAt(m.fallen, c).name;
        return `<button type="button" data-entry="${start + i}"><small>${m.id}</small><b>${safe(m.name)}</b><span class="${fate}">${fate === 'survived' ? '✓ ' : fate === 'missing' ? '? ' : '† '}${safe(status)}</span></button>`;
      })
      .join('');
    total.textContent = rows.length
      ? printed(start + 1) +
        '–' +
        printed(Math.min(rows.length, start + pageSize)) +
        ' of ' +
        printed(rows.length)
      : 'No matches';
    prev.disabled = start === 0;
    next.disabled = start + pageSize >= rows.length;
    for (const el of filters) el.setAttribute('aria-pressed', String(el.dataset.rollFilter === category));
    pick(index);
    list.scrollTop = 0;
    const chosen = list.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (chosen)
      list.scrollTop = chosen.offsetTop - list.offsetTop - (list.clientHeight - chosen.offsetHeight) / 2;
  }
  function search() {
    const q = searchKey(input.value);
    rows = book.list.filter((row) => (category === 'all' || row.fate === category) && rollSearch(row.man, q));
    display(0);
  }
  for (const tab of filters)
    tab.onclick = () => {
      category = tab.dataset.rollFilter!;
      search();
    };
  input.oninput = search;
  prev.onclick = () => display(start - pageSize);
  next.onclick = () => display(start + pageSize);
  list.onclick = (e) => {
    const button = (e.target as Element).closest<HTMLElement>('[data-entry]');
    if (!button) return;
    pick(Number(button.dataset.entry));
    if (innerWidth <= 820) record.scrollIntoView({ block: 'nearest' });
  };
  display(
    focus
      ? Math.max(
          0,
          rows.findIndex((row) => row.man.id === focus),
        )
      : 0,
  );
}
