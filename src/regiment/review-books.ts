import { canResearch } from './traditions';
import { button } from './hud';
import type { Panel, Session } from './state';
import './review-books.css';

const books = [
  ['muster', 'book', 'Muster'],
  ['staff', 'drum', 'Staff'],
  ['attaches', 'quill', 'Attachés'],
  ['service', 'shako', 'Service'],
  ['traditions', 'award', 'Traditions'],
  ['identity', 'flag', 'Colours'],
  ['journal', 'quill', 'Journal'],
  ['scout', 'scout', 'Expedition'],
  ['deployment', 'line', 'Form army'],
] as const;
export const reviewSection = (panel: Panel | null) => {
  if (panel === 'person' || panel === 'memorial' || panel === 'transfer' || panel === 'hospital')
    return 'muster';
  if (panel === 'plate' || panel === 'army-roll' || panel === 'opening' || panel === 'trace')
    return 'journal';
  return books.find(([key]) => key === panel)?.[0];
};
export type ReviewSection = (typeof books)[number][0];
export function returnTitle(panel: Panel) {
  return (
    books.find(([key]) => key === panel)?.[2] ??
    (
      {
        base: 'Camp',
        hospital: 'Hospital',
        memorial: 'Fallen',
        report: 'Report',
        transfer: 'Reassign',
        command: 'Orders',
        road: 'Campaign',
        plate: 'Journal',
        opening: 'Roll',
      } as Partial<Record<Panel, string>>
    )[panel] ??
    'Review'
  );
}

const scrollAreas = '.staff-table,.service-scroll,.roster,.company-choices,.record-nav,.trophy-wall';
export function markRecord(g: Session, paper: HTMLElement | null) {
  const origin = g.panel || 'muster';
  const selected = [...g.selected];
  const { fromCamp, reviewDesk, tour, onFoot, campPost, staffMode, coloursPage, servicePage } = g;
  const top = paper?.scrollTop ?? 0;
  const details = Array.from(paper?.querySelectorAll('details') ?? [], (d) => d.open);
  const scroll = Array.from(paper?.querySelectorAll(scrollAreas) ?? [], (s) => [s.scrollLeft, s.scrollTop]);
  const focused = document.activeElement?.closest('button')?.dataset.action;
  return (open: (name: Panel) => void) => {
    Object.assign(g, {
      selected,
      fromCamp,
      reviewDesk,
      tour,
      onFoot,
      campPost,
      staffMode,
      coloursPage,
      servicePage,
    });
    open(origin);
    const next = document.getElementById('paper');
    if (!next) return;
    next.querySelectorAll('details').forEach((d, i) => {
      if (i < details.length) d.open = details[i];
    });
    next.querySelectorAll(scrollAreas).forEach((a, i) => {
      if (scroll[i]) a.scrollTo(scroll[i][0], scroll[i][1]);
    });
    next.scrollTop = top;
    if (focused)
      Array.from(next.querySelectorAll('button'))
        .find((b) => b.dataset.action === focused)
        ?.focus({ preventScroll: true });
  };
}

const guide: Record<ReviewSection, string> = {
  muster: 'Inspect soldiers, treat wounds and fill vacancies',
  staff: 'Promote veterans or hire specialist staff',
  attaches: 'Hire specialists and buy their regimental skills with supplies',
  service: 'Officers, teachers, transfers and company honours',
  traditions: 'Spend renown on regimental traditions',
  identity: 'Regimental colours, company pennants and captured flags',
  journal: 'Review past battles, casualties and dispatches',
  scout: 'Send an expedition before battle',
  deployment: 'Arrange the companies for the coming battle',
};
export function reviewBooks(g: Session, camp = false, links = '') {
  const active = reviewSection(g.panel === 'person' ? g.prevPanel : g.panel);
  if (!camp && (!g.routeAvailable || !active)) return '';
  const entries = books.map(([key, mark, title]) => {
    const act = key === 'deployment' ? 'deploy-all' : key;
    const ready =
      camp && ((key === 'scout' && g.c.expedition < 0) || (key === 'traditions' && canResearch(g.c)))
        ? 'ready'
        : '';
    if (camp && !g.campReview) return button(act, mark, title, guide[key], ready);
    return button(
      'review:' + key,
      mark,
      '<span>' + title + '</span>',
      guide[key],
      active === key ? 'current' : ready,
    ).replace('type="button"', 'type="button"' + (active === key ? ' aria-current="page"' : ''));
  });
  if (camp && g.campReview)
    return `<div class="parade-books">
  <nav class="army-tabs" aria-label="Regiment">${[2, 4, 5, 6, 7, 8].map((i) => entries[i]).join('')}</nav>
  <nav class="company-tabs" aria-label="Company">${entries[0]}${entries[1]}${entries[3]}${links}</nav></div>`;
  return (
    '<nav class="' +
    (camp ? (g.campReview ? 'camp-services review-books' : 'camp-services') : 'review-books') +
    '" aria-label="Review army">' +
    (camp
      ? [
          ['Personnel', 0, 4],
          ['Regiment', 4, 7],
          ['Orders', 7, 9],
        ]
          .map(
            ([title, a, b]) =>
              '<div class="book-group" role="group" aria-label="' +
              title +
              '"><small>' +
              title +
              '</small>' +
              entries.slice(+a, +b).join('') +
              '</div>',
          )
          .join('')
      : entries.join('')) +
    '</nav>'
  );
}

// Bookmarks belong to this stop on the march. A book may reopen with different
// data after a purchase, so restore the viewport, never a saved piece of DOM.
export function headquartersBookmarks(g: Session) {
  let campaign = g.c,
    night = g.c.night;
  const positions = new Map<string, [number, number][]>();
  let last: Panel | undefined;
  const sheets = new Map<
    Panel,
    { company: number; scope: Session['companyScope']; omit: number[]; all: boolean; pattern: boolean }
  >();
  const ledger = (key: Panel | null) =>
    !!key && ['growth', 'perks', 'equipment', 'banners', 'hire'].includes(key);
  const reset = () => {
    positions.clear();
    last = undefined;
    sheets.clear();
    night = g.c.night;
    campaign = g.c;
  };
  const key = () =>
    g.panel === 'base'
      ? 'base/' + g.campTab
      : g.panel === 'person'
        ? 'person/' + g.person
        : g.panel +
          '/' +
          g.reviewCompany +
          (g.panel === 'identity'
            ? '/' + g.coloursPage
            : g.panel === 'staff'
              ? '/' + g.staffMode
              : g.panel === 'service'
                ? '/' + g.servicePage
                : '');
  const areas = () =>
    document.querySelectorAll<HTMLElement>(
      '#camp-orders,#camp-body,#paper,.army-desk .staff-table,.army-desk .kit-matrix,.army-desk .trophy-wall,.army-desk .service-scroll',
    );
  const active = () => g.campReview || g.panel === 'base';
  return {
    reset,
    remember() {
      if (night !== g.c.night || campaign !== g.c) return reset();
      if (!active()) return;
      positions.set(
        key(),
        Array.from(areas(), (a) => [a.scrollLeft, a.scrollTop]),
      );
      if (!g.campReview || !g.panel) return;
      if (
        ledger(g.panel) ||
        g.panel === 'posting' ||
        g.panel === 'person' ||
        reviewSection(g.panel) === g.panel
      )
        last = g.panel;
      else last = reviewSection(g.panel);
      if (ledger(g.panel))
        sheets.set(g.panel, {
          company: g.id,
          scope: g.companyScope,
          omit: [...g.omitted],
          all: g.gearAll,
          pattern: g.nextPattern,
        });
    },
    returnPage() {
      if (night !== g.c.night || campaign !== g.c) reset();
      return last;
    },
    resumeScope(page: Panel) {
      const sheet = sheets.get(page);
      if (!sheet || sheet.company !== g.id) return;
      g.selectScope(sheet.scope);
      for (const id of sheet.omit) if (g.c.companies[id]) g.omitted.add(id);
      g.gearAll = sheet.all;
      g.nextPattern = sheet.pattern;
    },
    restore() {
      if (!active()) return;
      const saved = positions.get(key());
      if (saved)
        areas().forEach((a, i) => {
          if (saved[i]) a.scrollTo(...saved[i]);
        });
    },
  };
}
