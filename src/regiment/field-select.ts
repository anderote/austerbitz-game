import { practiceField } from './scenarios';
import { pitched, battalion } from './army-strength';
import { armyFields, fieldParty } from './field-party';
import { battlePlan } from './world';
import { continental } from './itinerary';
import { studyOf } from './battlefields';
import { engagements } from './engagements';
import { canLeaveOnOrders, historicalOrders, ordersBrief } from './orders-book';
import { foldTitle, practiceRoll } from './practice-roll';
import { icon } from './insignia';
import { safe } from './escape';
import { letter } from './regimental-post';
import { atlasSurvey, surveyOf } from './survey';
import { mountSurvey } from './survey-view';
import './field-select.css';

const highlights = [
  'the-pyramids',
  'wagram',
  'smolensk',
  'yelnya',
  'borodino',
  'berezina',
  'moscow',
  'krasny',
  'lodi',
  'zaragoza',
  'austerlitz',
  'jena',
  'eylau',
  'waterloo',
  'mdina',
  'marsaxlokk',
  'waal',
  'den-helder',
  'marengo',
  'rivoli',
];
const extra = [
  ['endless', 'skull', 'Endless', '6,144 veterans on the Marchfeld · Survive unlimited waves'],
  ['tutorial', 'book', 'Tutorial', 'Learn by playing'],
  ['red-mill', 'camera', 'The Red Mill', 'Watch a battle or take command'],
  ['siege', 'fort', 'Quick siege', 'Pont des Cendres'],
  ['orchard', 'shako', 'The orchard', 'Figures, formations and field exercise'],
  ['drill', 'drum', 'Hold or charge?', 'Nine seconds on the drill field'],
];
const key = 'austerbitz.practice.book';
const sheets = ['Field plan', 'Orders', 'History'];
function loadPlace() {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') as {
      slug?: string;
      section?: string;
      query?: string;
    } | null;
  } catch {
    return null;
  }
}

function indexOfBattles() {
  return practiceRoll.map((entry) => {
    const { field, slug } = entry;
    const theatre = continental.theatre(field);
    const script = historicalOrders[field.mapId];
    const exercise = script.engagement && engagements[script.engagement];
    const operation = exercise?.[0] ?? (slug === 'berezina' ? 'Pontoon crossing' : field.type);
    const study = studyOf(field);
    const terms = foldTitle(
      [
        field.name,
        armyFields.has(field.name) ? 'grand battle full army 50 companies imperial' : '',
        slug,
        field.type,
        field.date,
        theatre.name,
        theatre.key,
        operation,
        ordersBrief(field.mapId),
        study?.places?.map((p) => p[0]).join(' '),
        study?.note,
      ].join(' '),
    );
    return { ...entry, operation, theatre, terms, script, study, exercise };
  });
}
type Page = ReturnType<typeof indexOfBattles>[number];

function orders(page: Page) {
  const { script, exercise, slug, study } = page;
  const brief =
    exercise?.[1] ??
    (slug === 'berezina' ? 'Build two bridges and defend the road while the column crosses the river.' : '');
  return `<article class="drill-orders">
   <h3>${safe(exercise?.[0] ?? page.field.name)}</h3>
   ${brief ? '<p>' + safe(brief) + '</p>' : ''}
   ${script.posts ? '<p><strong>Choose an approach</strong> · ' + script.posts.map((p) => safe(p[1])).join(' or ') + '</p>' : ''}
   <ol>${script.path.map((p) => '<li>' + safe(p.name) + (p.brief ? '<small>' + safe(p.brief) + '</small>' : '') + '</li>').join('')}</ol>
   ${study ? '<p><strong>Ground</strong> · ' + safe(study.note) + '</p>' : ''}
   <p><strong>Victory</strong> · ${canLeaveOnOrders(script) ? 'Complete the orders and end the battle, or stay to fight on.' : 'Repel the attack and finish the orders.'}</p>
   <p><strong>Torches</strong> · A dense pile can rise more than once. Check Gear (K) before battle. Select equipped infantry and right-click a green glow, then pull your men clear of the fire.</p>
 </article>`;
}

export function selectBattle(host: HTMLElement, foot: HTMLElement, path: string) {
  const rows = indexOfBattles();
  const selection = loadPlace();
  const featured = highlights.map((slug) => rows.find((row) => row.slug === slug)!);
  const tabs = [
    ['picks', 'Featured'],
    ['russia', 'Russia · 1812'],
    ['all', 'All ' + rows.length],
  ];
  const select = continental.chapters
    .map((ch) => `<option value="${ch.key}">${safe(ch.name)} · ${safe(ch.dates)}</option>`)
    .join('');
  host.innerHTML = `<div class="practice-filter">
   <div>${tabs.map(([k, label]) => `<button type="button" data-section="${k}">${label}</button>`).join('')}</div>
   <select aria-label="Filter by campaign"><option value="picks">Featured battles</option><option value="field">Field armies</option><option value="army">Grand battles</option><option value="all">All campaigns</option>${select}</select>
   <input type="search" aria-label="Search all battles" placeholder="Search by name, year or terrain" maxlength="90" autocomplete="off">
 </div>
 <div class="practice-leaf">
  <div class="practice-spine"><div class="practice-list" aria-label="Practice battle"></div><output></output></div>
  <div class="practice-page">
    <div class="practice-head"><div></div><div>${sheets.map((t, i) => `<button data-sheet="${i}">${t}</button>`).join('')}</div></div>
    <div class="practice-matter"><div class="practice-plan"></div><div class="practice-reading" tabindex="0" hidden></div></div>
    <div class="practice-launch"><div></div><select id="exercise-force" aria-label="Practice army size and difficulty" hidden><option value="">Field armies</option><option value="-regiment">Regiment</option><option value="-army">50 co. · Regular</option><option value="-imperial">50 co. · Imperial</option></select><a id="enter-field"></a></div>
  </div>
 </div>`;
  foot.innerHTML = extra
    .map(([hash, mark, label, tip]) => `<a href="${path}#${hash}" title="${tip}">${icon(mark)}${label}</a>`)
    .join('');
  const get = <T extends HTMLElement = HTMLElement>(s: string) => host.querySelector<T>(s)!;
  const menu = get<HTMLSelectElement>('select'),
    search = get<HTMLInputElement>('input');
  const list = get('.practice-list'),
    content = get('.practice-page'),
    plan = get('.practice-plan'),
    reading = get('.practice-reading');
  const enter = get<HTMLAnchorElement>('#enter-field');
  const force = get<HTMLSelectElement>('#exercise-force');
  // Retain just the selected muster. The force count and the chart use
  // the same deployment, including attachments and relief companies.
  let muster:
    | {
        address: string;
        c: NonNullable<ReturnType<typeof practiceField>>;
        battle: ReturnType<typeof battlePlan>;
        note: string;
      }
    | undefined;
  force.onchange = () => display();
  const head = get('.practice-head > div'),
    note = get('.practice-launch > div');
  const filters = host.querySelectorAll<HTMLButtonElement>('[data-section]');
  const pages = host.querySelectorAll<HTMLButtonElement>('[data-sheet]');
  if (selection?.section && Array.from(menu.options).some((o) => o.value === selection.section))
    menu.value = selection.section;
  if (typeof selection?.query === 'string') search.value = selection.query.slice(0, 90);
  let visible: Page[] = [],
    chosen: Page | undefined,
    sheet = 0,
    rendered: string | undefined,
    pending = 0;
  const save = () => {
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ section: menu.value, query: search.value, slug: chosen?.slug }),
      );
    } catch {
      /* Private browsing. */
    }
  };

  function display() {
    cancelAnimationFrame(pending);
    content.hidden = !chosen;
    if (!chosen) {
      plan.replaceChildren();
      reading.replaceChildren();
      rendered = undefined;
      return;
    }
    const page = chosen;
    const { field, operation, script, theatre } = page;
    head.innerHTML =
      '<strong>' + safe(field.name) + '</strong><small>' + safe(field.date + ' · ' + field.type) + '</small>';
    note.innerHTML =
      '<strong>' +
      safe((operation === field.type ? theatre.name : operation) + ' · ' + script.path[0].name) +
      '</strong><small>Practice leaves your campaign untouched.</small>';
    const big = pitched(field.mapId, script);
    const grand = armyFields.has(field.name);
    force.hidden = !big && !grand;
    force.options[0].text = big ? 'Field armies' : 'Regiment';
    for (const option of force.options) {
      const hide = option.value === '-regiment' ? !big : !!option.value && !grand;
      if (hide && option.selected) force.value = '';
      option.disabled = option.hidden = hide;
    }
    const size = force.hidden ? '' : force.value;
    const address = page.hash + size;
    if (big || grand) {
      if (muster?.address !== address) {
        const c = practiceField(address)!;
        const battle = battlePlan(c);
        const party = fieldParty(c);
        const own =
          battle.army?.opening ??
          (party
            ? party.ids.reduce((n, i) => n + party.fit[i], 0)
            : c.roster.filter((m) => !m.aide && !m.fallen && m.returnDay <= c.night).length);
        const allies = (battle.wings.length + (battle.army?.positions.length ?? 0)) * battalion;
        const count = (n: number) => n.toLocaleString('en');
        const reserves = party?.extended ? party.rest.reduce((n, i) => n + party.fit[i], 0) : 0;
        muster = {
          address,
          c,
          battle,
          note:
            '<strong>' +
            count(own + allies) +
            ' vs ' +
            count(battle.waveCounts[0]) +
            ' · Wave 1</strong>' +
            '<small>' +
            count(own) +
            ' yours' +
            (allies ? ' · ' + count(allies) + ' allied' : '') +
            (reserves ? ' · ' + count(reserves) + ' reserve' : ' · ' + battle.waveCounts.length + ' waves') +
            '</small>',
        };
      }
      note.innerHTML = muster.note;
    } else muster = undefined;
    enter.href = path + address;
    enter.innerHTML = icon('flag') + ' Play ' + safe(field.name) + ' ›';
    for (const button of pages)
      button.setAttribute('aria-pressed', String(Number(button.dataset.sheet) === sheet));
    plan.hidden = sheet !== 0;
    reading.hidden = !plan.hidden;
    // Only one chart exists, even when scrubbing over many rows. Keep
    // its zoom and pin when looking up orders for the same field.
    if (rendered !== address) {
      plan.replaceChildren();
      rendered = undefined;
    }
    if (sheet) {
      reading.innerHTML = sheet === 1 ? orders(page) : letter(field.mapId, 'page');
      reading.scrollTop = 0;
    } else if (!rendered) {
      pending = requestAnimationFrame(() => {
        mountSurvey(
          plan,
          muster ? surveyOf(muster.c, muster.c.night, muster.battle) : atlasSurvey(field.id + 1),
        );
        rendered = address;
      });
    }
  }
  function reveal(button: HTMLElement) {
    const rect = button.getBoundingClientRect(),
      box = list.getBoundingClientRect();
    if (rect.top < box.top) list.scrollTop += rect.top - box.top;
    else if (rect.bottom > box.bottom) list.scrollTop += rect.bottom - box.bottom;
  }
  const selectRow = (page: Page | undefined, focus = false) => {
    for (const button of list.querySelectorAll<HTMLButtonElement>('button[aria-pressed="true"]')) {
      button.setAttribute('aria-pressed', 'false');
      button.tabIndex = -1;
    }
    if (page) {
      const button = get<HTMLButtonElement>('[data-plan="' + page.slug + '"]');
      button.setAttribute('aria-pressed', 'true');
      button.tabIndex = 0;
      if (focus) button.focus({ preventScroll: true });
      reveal(button);
    }
    if (chosen !== page || !page || !focus) {
      chosen = page;
      display();
    }
    save();
  };
  function filter(prefer?: string) {
    const section = menu.value;
    force.value = section === 'army' ? '-army' : '';
    const tokens = foldTitle(search.value).split(' ');
    const pool =
      section === 'army'
        ? rows.filter((r) => armyFields.has(r.field.name))
        : section === 'field'
          ? rows.filter((r) => pitched(r.field.mapId, r.script))
          : section === 'picks'
            ? featured
            : section === 'all'
              ? rows
              : rows.filter((r) => r.field.chapter === section);
    visible = pool.filter((r) => tokens.every((token) => r.terms.includes(token)));
    for (const button of filters)
      button.setAttribute('aria-pressed', String(button.dataset.section === section));
    get('output').textContent = visible.length + ' ' + (visible.length === 1 ? 'battle' : 'battles');
    list.innerHTML = visible
      .map(
        (p) =>
          `<button data-plan="${p.slug}" aria-pressed="false" tabindex="-1">${icon(p.mark)}<span>${safe(p.field.name)}<small>${safe(p.field.date + ' · ' + p.operation)}</small></span></button>`,
      )
      .join('');
    list.scrollTop = 0;
    selectRow(visible.find((r) => r.slug === prefer) ?? visible[0]);
    if (!visible.length) {
      content.hidden = true;
      list.innerHTML = '<p>No battles found.</p><button type="button" data-reset>Show all battles</button>';
    }
  }
  function setSection(k: string) {
    menu.value = k;
    search.value = '';
    filter();
  }
  menu.onchange = () => setSection(menu.value);
  search.oninput = () => {
    if (search.value.trim()) menu.value = 'all';
    filter();
  };
  search.onkeydown = (e) => {
    if (e.key === 'Escape' && search.value) {
      e.preventDefault();
      e.stopPropagation();
      search.value = '';
      filter();
    } else if (e.key === 'ArrowDown' && chosen) {
      e.preventDefault();
      selectRow(chosen, true);
    } else if (e.key === 'Enter' && chosen && !e.isComposing) enter.click();
  };
  list.onkeydown = (e) => {
    if (!chosen) return;
    const i = visible.indexOf(chosen);
    if (e.key === 'Enter') {
      e.preventDefault();
      enter.click();
      return;
    }
    const pos: Record<string, number> = {
      ArrowUp: i - 1,
      ArrowDown: i + 1,
      Home: 0,
      End: visible.length - 1,
    };
    if (pos[e.key] !== undefined) {
      e.preventDefault();
      selectRow(visible[pos[e.key]] ?? chosen, true);
    }
  };
  host.onclick = (e) => {
    const b = (e.target as Element).closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.section) setSection(d.section);
    else if (d.reset !== undefined) setSection('all');
    else if (d.sheet !== undefined) {
      sheet = Number(d.sheet);
      display();
    } else if (d.plan) selectRow(visible.find((r) => r.slug === d.plan));
  };
  filter(selection?.slug);
  const watcher = new ResizeObserver(() => {
    const button = list.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    if (button) reveal(button);
  });
  watcher.observe(list);
  return () => {
    watcher.disconnect();
    cancelAnimationFrame(pending);
    host.onclick = null;
  };
}
