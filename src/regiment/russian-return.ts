import { marchHistory, describeLeg } from './march-history';
import { arms, type Campaign, type Soldier } from './regiment';
import { firstRussian, russianChart } from './russian-chart';
import { openingRoll, russianChapter } from './opening-roll';
import { companyMarches, type CompanyMarch } from './company-march';
import { cardOrder } from './units';
import { unitImage } from './miniatures';
import { degrees, russianNames } from './column';
import { printed, strengthAccount, campaignPrint } from './russian-print';
import { safe } from './state';
import { button } from './hud';
import { ranks } from './world';
import './russian-return.css';

type Halt = ReturnType<typeof strengthAccount>['rows'][number];
const death = (m: Soldier) =>
  m.struck === 'exposure'
    ? 'Exposure'
    : m.struck === 'disease'
      ? 'Disease'
      : m.struck === 'wounds'
        ? 'Wounds'
        : m.struck === 'desertion'
          ? 'Missing'
          : 'In battle';
function result(label: string, amount: number | undefined, bad = false) {
  return '<span' + (bad ? ' class="loss"' : '') + '>' + label + '<b>' + printed(amount) + '</b></span>';
}
function honours(c: Campaign, r: Halt) {
  const men = c.roster.filter(
    (m) => (m.fallen === r.n && !m.struck) || (r.leg && m.fallen === r.n + 1 && m.struck),
  );
  if (!men.length) return '';
  const roll = openingRoll(c, russianChapter(c));
  const known = new Set(roll?.list.map((r) => r.man.id));
  return (
    '<details class="roll-names"><summary>Names of the fallen and missing · ' +
    men.length +
    '</summary><div>' +
    men
      .map(
        (m) =>
          '<p><small>' +
          ranks[m.company] +
          '</small>' +
          (known.has(m.id)
            ? button('opening:' + m.id, '', safe(m.name), 'Read the service record', 'text-link')
            : '<span>' + safe(m.name) + '</span>') +
          '<em>' +
          death(m) +
          '</em></p>',
      )
      .join('') +
    '</div></details>'
  );
}
function note(c: Campaign, r: Halt) {
  const { q, arrival, care, leg, i, report } = r;
  const status = report ? (report.won ? 'Held' : 'Withdrew') : 'Deploying';
  return `<article class="roll-dispatch">
 <small>${i < 6 ? 'The advance' : 'The retreat'} · ${status} · ${degrees[i]} °C</small>
 <h2>${r.name}</h2>
 <div class="roll-strength"><b>${printed(r.ready)} fit</b>${r.survivors === undefined ? '' : ' · ' + printed(r.survivors - r.ready!) + ' under care'}</div>
 ${arrival && care !== undefined ? '<p>' + printed(arrival.ready) + ' arrived fit. ' + (care >= 0 ? printed(care) + ' more returned to duty in camp.' : printed(-care) + ' left the ranks at camp.') + '</p>' : ''}
 ${
   q
     ? `<h3>On the field</h3>
 <div class="roll-values">${result('Killed', r.lost, true)}${result('Wounded', report.hurt.length)}${result('Fit after battle', q.ended)}</div>`
     : report
       ? '<p>The original return records ' +
         printed(r.lost) +
         ' fallen. Travel details were not recorded.</p>'
       : '<p>The muster is open. Men discharged from the hospital will join this line before deployment.</p>'
 }
 ${
   i === 11 && report?.orders && (report.orders.crossing || report.orders.saved || report.orders.carts)
     ? '<h3>Escorted across the river</h3><div class="roll-values">' +
       result('Marchers', report.orders.saved) +
       result('Wounded', report.orders.crossing?.patients) +
       result('Wagons', report.orders.carts) +
       '</div>'
     : ''
 }
 ${
   leg
     ? `<h3>Road to ${russianNames[i + 1]}</h3>
 <p>${describeLeg(leg)}</p>
 <div class="roll-values">${result('Died', leg.died, true)}${result('Missing', leg.left, true)}${result('Fell ill', leg.sick)}
 ${result('Recovered', leg.recovered)}${result('In care', leg.survivors - leg.ready)}${result('Fit on arrival', leg.ready)}</div>`
     : q && i === 11 && report.won
       ? '<p>The last return records ' +
         printed(q.living) +
         ' survivors, including ' +
         printed(q.living - q.ended) +
         ' still in care.</p>'
       : ''
 }
 ${honours(c, r)}
 </article>`;
}
function companySheet(c: Campaign, day: number, lines: CompanyMarch[], trace: CompanyMarch) {
  const { id, field, hurt, road, missing, first, fit, posts } = trace;
  const company = c.companies[id];
  const choices = cardOrder(c.companies.slice(0, lines.length))
    .map((i) => {
      const row = lines[i],
        co = c.companies[i];
      const title = safe(
        row.label +
          ' · ' +
          arms[co.arm].name +
          ' · ' +
          row.first +
          ' fit at entry, ' +
          row.fit +
          ' on the last return',
      );
      return `<button type="button" data-action="by-company:${i}" aria-label="${title}" data-tip="${title}" aria-pressed="${id === i}">
    ${unitImage(co.arm)}<b>${ranks[i]}</b><span>${row.first} → <strong>${row.fit}</strong></span></button>`;
    })
    .join('');
  const index = day - firstRussian(c);
  const chosen = posts[index];
  const place =
    chosen?.ended === undefined
      ? printed(chosen?.ready) + ' fit in camp'
      : [
          chosen.ready + ' deployed',
          chosen.fallen + ' fallen',
          chosen.hurt + ' wounded',
          chosen.ended + ' still fit',
        ].join(' · ');
  return `<section class="muster-ledger company-returns">
    <aside><h3>Companies · Fit for duty</h3><nav class="company-choices" aria-label="Company strengths at entry and on the last return">${choices}</nav>
    <p class="roll-key">Numbers show fit men at Smolensk and on the latest roll, including transfers. One man may suffer several wounds.</p></aside>
    <article>
    <div class="roll-heading"><h2>${safe(trace.label)}</h2><em>${arms[company.arm].name}</em></div>
    <div class="roll-totals">${result('Fit at entry', first)}${result('Fell in battle', field, true)}${result('Wounds', hurt)}${result('Died on road', road, true)}${result('Missing', missing, true)}${result('Fit for duty', fit)}</div>
    <div class="russian-scroll">${russianChart(c, day, true, undefined, trace)}</div>
    <p class="company-halt" aria-live="polite"><strong>${russianNames[index]}</strong> ${place}</p>
    </article>
  </section>`;
}
export function russianReturn(c: Campaign, day: number, company?: number) {
  if (company !== undefined) {
    const lines = companyMarches(c);
    if (lines[company]) return companySheet(c, day, lines, lines[company]);
  }
  const { rows, first, last, fit, living, complete, field, road, missing } = strengthAccount(c);
  const picked = rows.find((r) => r.n === day && r.known) ?? last;
  if (!picked) return '<p class="lead">The first strength return will be filed at Smolensk.</p>';
  const base = Math.max(1, ...rows.map((r) => r.survivors ?? r.ready ?? 0));
  const totals = complete
    ? `<div class="roll-totals">
 ${result('Entered', first.survivors)}${result('Killed in battle', field, true)}${result('Died on road', road, true)}${result('Missing', missing, true)}
 ${result('In care', living! - fit!)}${result('Fit for duty', fit)}</div>`
    : '<p class="roll-legacy">Some early reports contain only battle counts. Missing totals are left blank.</p>';
  const list = rows
    .map((r) => {
      const enabled = r.known,
        sel = r.n === picked.n;
      return `<button type="button" data-action="halt-roll:${r.n}" aria-pressed="${sel}" ${enabled ? '' : 'disabled'} class="return-row ${sel ? 'current' : ''} ${r.i >= 6 ? 'retreat' : ''}">
 <small>${r.i + 1}</small><span>${r.name}</span>
 <span class="roll-bar" aria-hidden="true"><i style="width:${((r.survivors ?? r.ready ?? 0) * 100) / base}%"></i><b style="width:${((r.ready ?? 0) * 100) / base}%"></b></span>
 <b>${printed(r.ready)}</b><span>${printed(r.q?.ended)}</span><span>${printed(r.leg?.ready)}</span></button>`;
    })
    .join('');
  return `<section class="muster-ledger"><div class="roll-heading"><h2>${safe(c.name)}</h2><em>${last!.i ? 'Smolensk to ' + last!.name : 'Opening muster · Smolensk'}</em>
 ${openingRoll(c, russianChapter(c)) ? button('opening', 'people', 'Look up a soldier', 'Read the service records of the Smolensk roll', 'minor') : ''}</div>
 ${totals}
 <div class="account-pages"><div>
 <div class="return-row return-labels"><span>№</span><span>Place</span><span>Strength</span><span>Fit</span><span>After</span><span>Arrival</span></div>
 <nav aria-label="Russian strength returns">${list}</nav>
 <p class="roll-key">Choose a halt. The pale end of each bar shows men still in care. “Arrival” is the number fit on reaching the next camp.</p>
 </div>${note(c, picked)}</div>
 </section>`;
}
export function plateActions(c: Campaign, showRoll: boolean, id?: number) {
  return (
    '<div class="engraving-tools">' +
    (showRoll ? button('army-roll', 'book', 'Muster roll', 'See losses and recoveries at each halt') : '') +
    (!showRoll && companyMarches(c).length
      ? id === undefined
        ? button('by-company:0', 'people', 'By company', 'Trace a single company across Russia')
        : button('by-company:-1', 'book', 'Army roll', 'Show the returns of the whole army')
      : '') +
    ((showRoll || id === undefined) && marchHistory(c).length > 1
      ? button('trace', 'scout', 'Trace march', 'Follow the army through each battle and journey')
      : '') +
    button(
      'save-map',
      'save',
      'Save map',
      !showRoll && id !== undefined
        ? 'Save the map for company ' + ranks[id]
        : 'Save a printable copy of your march as an SVG file',
    ) +
    '</div>'
  );
}
export function latestHalt(c: Campaign, selected: number) {
  const start = firstRussian(c);
  return Math.min(c.night, Math.max(start, Math.min(start + 11, selected)));
}

export function saveEngraving(c: Campaign, id?: number) {
  const company = id === undefined ? undefined : companyMarches(c)[id];
  const url = URL.createObjectURL(
    new Blob([campaignPrint(c, company)], { type: 'image/svg+xml;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download =
    'russia-1812-' +
    (strengthAccount(c).last?.name.toLowerCase() ?? 'march') +
    (company ? '-' + ranks[company.id].toLowerCase() : '') +
    '.svg';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
