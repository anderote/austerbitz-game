import { openingRoll } from './opening-roll';
import { itinerary, campaignNumber, outcome } from './itinerary';
import { charters, rolls } from './column';
import { localOffices, services } from './commissions';
import { button } from './hud';
import type { Campaign } from './regiment';
import { firstRussian } from './russian-chart';
import { printed } from './russian-print';
import { safe } from './escape';

// An archive view, never a second set of snapshots. The arriving army at
// the next theatre is a different roll. Omit that final road from a single
// chapter so its closing figure agrees with the final battle and 1812 map.
function campRoll(c: Campaign) {
  if (
    c.status === 'camp' &&
    !c.route?.replay &&
    c.night <= itinerary(c).grandLength &&
    !c.history[c.night - 1]
  )
    return rolls(c);
}
export function campaignAccount(c: Campaign, index: number, includeCamp = true) {
  const { chapters, grandLength } = itinerary(c);
  const chapter = chapters[index];
  const start = chapter?.fields[0].id ?? 0;
  const stop = chapter ? start + chapter.fields.length : grandLength;
  const reports = c.history.slice(start, stop);
  // Count this morning's levy and discharges as soon as the army arrives.
  // Before the next battle the player can still change the current roll.
  const live = includeCamp && c.night > start && c.night <= stop ? campRoll(c) : undefined;
  // A chapter may start with an immediate levy (notably Saxony). The
  // arrival before those purchases is the opening roll when available.
  const entry =
    c.history[start - 1]?.column?.next?.survivors ??
    (reports.length ? reports[0].column?.survivors : live?.survivors);
  const last = reports.at(-1)?.column;
  const exit = live?.survivors ?? last?.living,
    fit = live?.ready ?? last?.ended;
  const office = live ? c.column?.commission : last?.commission;
  const complete =
    entry !== undefined &&
    exit !== undefined &&
    reports.every((r, i) => r.column && ((!live && i === reports.length - 1) || r.column.next));
  let killed = 0,
    died = 0,
    missing = 0,
    transferred = 0;
  for (const [i, r] of reports.entries()) {
    killed += r.lost.length;
    if (!live && i === reports.length - 1) break;
    died += r.column?.next?.died ?? 0;
    missing += r.column?.next?.left ?? 0;
    transferred += r.column?.next?.guard ?? 0;
  }
  // "Added" on a leg is the levy available for purchase, not men who
  // actually enlisted. Count the change in people, including field hires.
  const joined = complete ? exit + killed + died + missing - transferred - entry : undefined;
  const care = exit !== undefined && fit !== undefined ? exit - fit : undefined;
  return {
    chapter,
    start,
    stop,
    reports,
    entry,
    exit,
    fit,
    care,
    complete,
    killed,
    died,
    missing,
    joined,
    transferred,
    live,
    office,
  };
}
const stat = (label: string, n: number | undefined) => '<span>' + label + '<b>' + printed(n) + '</b></span>';

function breakdown(c: Campaign, index: number, includeCamp: boolean) {
  const {
    chapter,
    start,
    stop,
    reports,
    entry,
    fit,
    care,
    complete,
    killed,
    died,
    missing,
    joined,
    transferred,
    live,
    office,
  } = campaignAccount(c, index, includeCamp);
  const law = chapter && charters[chapter.key];
  const local = chapter
    ? '<p><b>' +
      law.name +
      '</b> · ' +
      law.note +
      '</p><p>' +
      (office
        ? 'Commissioned · ' + services[office.key].name + ' ' + office.rank + '/3'
        : 'Services · ' + localOffices[chapter.key].map((k) => services[k].name).join(' or ')) +
      ' · ' +
      (law.draft ? 'Base draft ' + law.draft : 'Draft closed') +
      '</p>'
    : '';
  const volume = chapter ?? (itinerary(c).solo ? itinerary(c).chapters[0] : undefined);
  const ending = outcome(c);
  const heading =
    (volume ? volume.name + ' · ' + volume.dates : 'Grand Campaign · 1792–1815') +
    ((!volume || volume.key === 'belgium') && ending
      ? ending === 'empire'
        ? ' · Empire restored'
        : ' · Retreat to the Loire'
      : '');
  const figures = complete
    ? '<div class="archive-tally">' +
      stat('Entered', entry) +
      stat('Joined', joined) +
      stat('Fell in battle', killed) +
      stat('Died on road', died) +
      stat('Missing', missing) +
      stat('In care', care) +
      stat(live ? 'Fit now' : 'Fit at close', fit) +
      '</div>'
    : reports.length
      ? '<p>Some early reports lack muster records. The chart leaves gaps for those battles.</p>'
      : '';
  return (
    '<header><h3>' +
    heading +
    '</h3><span>' +
    reports.length +
    ' / ' +
    (stop - start) +
    ' reports</span></header>' +
    figures +
    (transferred
      ? '<p>' +
        Math.abs(transferred) +
        (transferred < 0 ? ' veterans serving with the Guard' : ' veterans recalled from the Guard') +
        '</p>'
      : '') +
    local
  );
}

export function archiveIndex(c: Campaign, index: number, allowMap: boolean) {
  const { chapters, grandLength } = itinerary(c);
  if (!c.route || c.route.custom) return '';
  const showMap = allowMap && c.night >= firstRussian(c) && (index < 0 || chapters[index]?.key === 'russia');
  const map = showMap
    ? button(
        'plate',
        'scout',
        'Russia · Strength map',
        'View the army on the advance and retreat',
        'plate-button',
      )
    : '';
  const roll = allowMap ? openingRoll(c, index) : undefined;
  const people = roll
    ? button(
        'opening',
        'people',
        safe(roll.start) +
          ' roll · ' +
          printed(roll.counts.survived) +
          ' of ' +
          printed(roll.entry) +
          ' survived',
        'Look up an original soldier by name, hometown or number',
        'plate-button',
      )
    : '';
  const guard =
    allowMap && c.guard
      ? button('guard-roll', 'crown', 'Imperial Guard', 'Find the veterans of the Guard', 'plate-button')
      : '';
  const links = people || map || guard ? '<div class="archive-links">' + people + map + guard + '</div>' : '';
  if (!c.route.grand) return links;
  const live = allowMap ? campRoll(c) : undefined;
  const ceiling = Math.max(
    500,
    Math.ceil(
      c.history
        .slice(0, grandLength)
        .reduce((m, r) => Math.max(m, r.column?.survivors ?? 0), live?.survivors ?? 0) / 500,
    ) * 500,
  );
  const groups = chapters
    .map((ch, i) => {
      const label = campaignNumber(c, i) + ' · ' + ch.name + ' · ' + ch.dates;
      const bars = ch.fields
        .map((f) => {
          const r = c.history[f.id],
            q = r?.column ?? (f.id + 1 === c.night ? live : undefined);
          const caption =
            f.name +
            ' · ' +
            (q
              ? printed(q.ready) + ' fit · ' + printed(q.survivors - q.ready) + ' in care'
              : r
                ? 'No muster'
                : 'Battle ' + (f.id + 1));
          return (
            '<span data-tip="' +
            safe(ch.name + ' · ' + caption) +
            '">' +
            (q
              ? '<i style="height:' +
                (q.survivors * 100) / ceiling +
                '%"></i><b style="height:' +
                (q.ready * 100) / ceiling +
                '%"></b>'
              : '') +
            '</span>'
          );
        })
        .join('');
      return (
        '<button type="button" data-action="filter-journal:' +
        i +
        '" aria-label="' +
        safe(label) +
        '" data-tip="' +
        safe(label) +
        '" aria-pressed="' +
        (index === i) +
        '" class="' +
        (i >= Math.ceil(chapters.length / 2)
          ? 'row-bottom '
          : i + 1 === Math.ceil(chapters.length / 2)
            ? 'row-last '
            : '') +
        (ch.fields.some((f) => f.id + 1 === c.night) ? 'here' : c.night <= ch.fields[0].id ? 'ahead' : '') +
        '">' +
        '<span class="archive-bars">' +
        bars +
        '</span><strong>' +
        campaignNumber(c, i) +
        '</strong></button>'
      );
    })
    .join('');
  return (
    '<section class="archive-index"><div class="archive-key">' +
    '<strong>Army strength · 0–' +
    printed(ceiling) +
    '</strong><span>Fit</span><span>In care</span>' +
    button('filter-journal:-1', '', 'All reports', 'Show all campaigns', index === -1 ? 'active' : '') +
    '</div>' +
    '<nav aria-label="Choose a campaign" style="--total:' +
    chapters.length +
    ';--half:' +
    Math.ceil(chapters.length / 2) +
    '">' +
    groups +
    '</nav>' +
    breakdown(c, index, allowMap) +
    '</section>' +
    links
  );
}
