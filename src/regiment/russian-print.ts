import { lettering } from './lettering';
import type { Campaign } from './regiment';
import type { CompanyMarch } from './company-march';
import { strengthLog, engraving } from './russian-chart';
import { rolls, russianNames } from './column';
import { safe } from './escape';

export const printed = (n: number | undefined) => (n == null ? '—' : n.toLocaleString('en-US'));

// The rows cover the 12 Russian engagements. Count only movements between
// these halts, so losses crossing into Saxony never appear at the Berezina.
export function strengthAccount(c: Campaign) {
  const live = rolls(c),
    route = strengthLog(c);
  // Reconstruct the older rolls in a single pass over the army.
  const roadLosses = new Map<number, { deaths: number; wounds: number }>();
  for (const m of c.roster)
    if (m.fallen && m.struck && m.struck !== 'desertion') {
      const counts = roadLosses.get(m.fallen) ?? { deaths: 0, wounds: 0 };
      counts.deaths++;
      if (m.struck === 'wounds') counts.wounds++;
      roadLosses.set(m.fallen, counts);
    }
  const rows = route.map(({ n, ready, known, reported: q }, i) => {
    const report = c.history[n - 1];
    let leg = i < route.length - 1 ? q?.next : undefined;
    // Early rolls logged only the surgeon's discharges. Count natural
    // recoveries as well when the complete road casualty list survives.
    if (q && leg && c.roster.length) {
      const { deaths, wounds } = roadLosses.get(n + 1) ?? { deaths: 0, wounds: 0 };
      if (deaths === leg.died) {
        const waiting = q.living - q.ended - wounds + leg.sick;
        const recovered = waiting - (leg.survivors - leg.ready);
        if (recovered >= 0 && leg.recovered !== recovered) leg = { ...leg, recovered };
      }
    }
    const arrival = i ? route[i - 1].reported?.next : undefined;
    const care = arrival && ready !== undefined ? ready - arrival.ready : undefined;
    const survivors = q?.survivors ?? (n === c.night ? live.survivors : undefined);
    const lost = q ? q.survivors - q.living : report?.lost.length;
    return { n, i, name: russianNames[i], ready, known, survivors, report, q, leg, arrival, care, lost };
  });
  const first = rows[0],
    last = rows
      .slice()
      .reverse()
      .find((r) => r.known);
  const fit = last?.q?.ended ?? last?.ready;
  const living = last?.q?.living ?? last?.survivors;
  const complete =
    !!last &&
    rows.slice(0, last.i + 1).every((r) => r.survivors !== undefined && (!r.i || r.arrival !== undefined));
  let field = 0,
    road = 0,
    missing = 0;
  for (const r of rows) {
    field += r.lost ?? 0;
    road += r.leg?.died ?? 0;
    missing += r.leg?.left ?? 0;
  }
  return { rows, first, last, fit, living, complete, field, road, missing };
}

// A standalone vector print, with a separate caption for the current return.
// There are no remote links, input controls, embedded save data or scripting.
export function campaignPrint(c: Campaign, company?: CompanyMarch, embedLetters = true) {
  const { last, complete, field, missing, road, fit, living, first } = strengthAccount(c);
  const regiment = safe(c.name.replace(/[\x00-\x1f]/g, ''));
  const caption = company
    ? [
        printed(company.first) + ' fit at entry',
        printed(company.field) + ' fallen in battle',
        printed(company.hurt) + ' wounds',
        printed(company.road) + ' died on the march',
        printed(company.missing) + ' missing',
        printed(company.fit) + ' fit',
      ].join('   ·   ')
    : complete
      ? printed(first.survivors) +
        ' at entry   ·   ' +
        printed(field) +
        ' fallen in battle   ·   ' +
        printed(road) +
        ' died on the march   ·   ' +
        printed(missing) +
        ' missing   ·   ' +
        printed(living! - fit!) +
        ' in care   ·   ' +
        printed(fit) +
        ' fit'
      : 'Strength at deployment   ·   ' + printed(fit) + ' fit on the last return';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 1160 742" font-family="Marche,sans-serif" fill="#32241b">
 <title>The Russian march of ${regiment}${company ? ' · ' + safe(company.label) : ''} · 1812</title>
 <desc>Game campaign by Austerbitz. ${caption}. Hatched sections have yet to be reached.</desc>
 <defs><radialGradient id="paper" r=".76"><stop stop-color="#fff6d7"/><stop offset=".76" stop-color="#f0e1b8"/><stop offset="1" stop-color="#d2ba8b"/></radialGradient>
 <linearGradient id="crease"><stop stop-color="#62351b" stop-opacity="0"/><stop offset=".5" stop-color="#62351b" stop-opacity=".085"/><stop offset=".53" stop-color="#fff" stop-opacity=".21"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
 <style>${embedLetters ? lettering : ''}.etched{paint-order:stroke;stroke:#f7ebc9;stroke-width:4.7px;stroke-linejoin:round}</style>
 <rect width="1160" height="742" fill="url(#paper)"/>
 <path d="M10 661H1150V732H10Z M15 666H1145V727H15Z" stroke="#604629" stroke-width="1.2" fill="none"/>
 ${[290, 580, 870].map((x) => '<rect x="' + (x - 11) + '" width="22" height="742" fill="url(#crease)"/>').join('')}
 ${engraving(c, last?.n ?? first.n, company)}
 <g text-anchor="middle"><text x="580" y="691" font-size="22" font-weight="bold">${regiment} · ${last?.name ?? 'Russia'}</text>
 <text x="580" y="715" font-size="17">${caption}</text></g>
 <text x="34" y="691" font-size="14" letter-spacing="1.3">AUSTERBITZ</text><text x="1123" y="691" font-size="14" letter-spacing="1" text-anchor="end">CAMPAGNE DE 1812</text></svg>`;
}
