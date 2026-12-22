import { mapCounter, stamp } from './map-marks';
import type { Campaign } from './regiment';
import type { CompanyMarch } from './company-march';
import { safe } from './escape';
import { degrees, firstRussian, russianNames, rolls } from './column';
import { best } from './road';
import { randomStream } from './world';

// The route is schematic. Solid segments are filed muster rolls. Hatching
// distinguishes estimates, including a preview of unsigned march orders.
export type Dot = [number, number];
export const course: Dot[] = [
  [304, 301],
  [453, 260],
  [598, 241],
  [742, 188],
  [878, 206],
  [1064, 139],
  [956, 307],
  [789, 287],
  [578, 356],
  [425, 377],
  [249, 393],
  [96, 411],
];
const names = russianNames;
const count = (n: number) => n.toLocaleString('en-US');
const ash = '#2b2a27';
export { firstRussian };
const attrition = [1, 0.93, 0.91, 0.92, 0.89, 0.96, 0.95, 0.92, 0.86, 0.83, 0.79, 0.76];
export function strengthLog(c: Campaign, projectedFit?: number, company?: CompanyMarch) {
  const day = firstRussian(c);
  const current = rolls(c);
  let estimate = 0;
  const row = course.map((p, i) => {
    const n = day + i,
      report = c.history[n - 1],
      recorded = report?.column;
    const ready = company
      ? company.posts[i]?.ready
      : (recorded?.ready ??
        (c.night === n
          ? current.ready
          : report?.companies?.reduce((s, q) => s + q.fielded + (q.inCamp ?? 0), 0)));
    const known = ready !== undefined;
    const forecast = !known && n === c.night + 1 ? projectedFit : undefined;
    if (known) estimate = ready;
    else if (forecast !== undefined) estimate = forecast;
    else if (i > 0) estimate *= attrition[i];
    const ended = company ? company.posts[i]?.ended : recorded?.ended;
    return { n, p, known, ready, ended, reported: recorded, weight: estimate, forecast };
  });
  // Fit numbers can rise after hospital discharges. Use a common scale
  // even if the first Russian muster was a badly depleted detachment.
  const peak = Math.max(1, ...row.map((r) => r.weight), row.at(-1)?.ended ?? 0);
  // Before reaching Russia, show an unnumbered survey. It does not assign
  // the regiment the strength of another chapter.
  let expected = 1;
  return row.map((r, i) => {
    if (i) expected *= attrition[i];
    return { ...r, scale: 84 / peak, width: 84 * (row[0].known ? r.weight / peak : expected) };
  });
}
const fmt = (n: number) => Math.round(n * 10) / 10;
const pair = ([x, y]: Dot) => fmt(x) + ',' + fmt(y);
const polygon = (v: Dot[]) => 'M' + v.map(pair).join(' ') + 'Z';
function sides(a: Dot, b: Dot): Dot {
  const dx = a[0] - b[0],
    dy = a[1] - b[1],
    len = Math.hypot(dx, dy);
  return [dy / len, -dx / len];
}
// Adjacent segments share their mitred ends even where strength changes.
export function edges(points: Dot[], width: number[]) {
  return points.map(([x, y], i) => {
    const a = sides(points[Math.max(0, i - 1)], points[Math.max(i, 1)]);
    const b = sides(points[Math.min(points.length - 2, i)], points[Math.min(points.length - 1, i + 1)]);
    const s = (width[i] * 0.5) / (1 + a[0] * b[0] + a[1] * b[1]);
    return [-1, 1].map((k) => [x + (a[0] + b[0]) * k * s, y + (a[1] + b[1]) * k * s] as Dot);
  });
}
type Row = ReturnType<typeof strengthLog>[number];
function bands(rows: Row[]) {
  const points: Dot[] = [
    [49, 258],
    [134, 271],
    [207, 257],
    ...course.slice(0, 6),
    [1073, 221],
    [1058, 311],
    ...course.slice(6),
  ];
  const seq = [0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 6, 6, 7, 8, 9, 10, 11];
  const widths = seq.map((i) => rows[i].width);
  const joints = edges(points, widths);
  let art = '';
  for (let i = 1; i < points.length; i++) {
    const back = i >= 9,
      k = seq[i],
      known = rows[k].known;
    const fill = back ? ash : '#d79e56',
      edge = back ? '#211e20' : '#83502a';
    const [a, b] = joints[i - 1],
      [d, c] = joints[i];
    const clip = polygon([a, b, c, d]);
    art +=
      '<path d="' + clip + '" fill="' + fill + '" opacity="' + (known ? '.98' : back ? '.68' : '.63') + '"/>';
    if (!known) art += '<path d="' + clip + '" fill="url(#guess)"/>';
    art +=
      '<path d="M' +
      pair(a) +
      'L' +
      pair(d) +
      'M' +
      pair(b) +
      'L' +
      pair(c) +
      '" fill="none" stroke="' +
      edge +
      '" stroke-width="1.56" ' +
      (known ? '' : 'stroke-dasharray="5 4"') +
      '/>';
  }
  // Engraved direction marks follow the centreline in both directions.
  for (const i of [1, 4, 6, 8, 11, 13, 15, 16]) {
    const [x, y] = points[i - 1],
      [xx, yy] = points[i];
    const angle = (Math.atan2(yy - y, xx - x) * 180) / Math.PI;
    if (Math.min(widths[i - 1], widths[i]) < 13) continue;
    art +=
      '<path transform="translate(' +
      fmt((x + xx) / 2) +
      ' ' +
      fmt((y + yy) / 2) +
      ') rotate(' +
      fmt(angle) +
      ')" d="M-21 0h35M5 -5L18 0 5 5" fill="none" opacity=".8" stroke-width="1.7" stroke="' +
      (i > 8 ? '#ffefc4' : '#5b321c') +
      '"/>';
  }
  const end = rows[11].ended;
  if (end !== undefined) {
    const w = end * rows[0].scale;
    art +=
      '<path d="M96 ' +
      fmt(411 - rows[11].width * 0.5) +
      ' 46 ' +
      fmt(412 - w * 0.5) +
      'v' +
      fmt(w) +
      'L96 ' +
      fmt(411 + rows[11].width * 0.5) +
      'Z" fill="' +
      ash +
      '"/>';
  }
  return art;
}
function compass(x: number, y: number) {
  return (
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ')"><circle r="21" fill="#fff3ce" stroke="#6d5033" stroke-width="2"/>' +
    stamp('rose', -31.5, -31.5, 3) +
    '<text y="-35" text-anchor="middle" font-size="17" font-weight="700">N</text></g>'
  );
}
const rivers = [
  'M78 134q-17 25 0 39t4 30t10 27t7 27t15 30t-9 36t-16 36t11 29l-5 21q-13 11 1 31t-8 36',
  'M463 96q5 17 31 31t-15 21t-30 37t13 53t-17 29l-22-8q-28-21-58 10t-38 15t-37 30t-38 16t-34 32t32 31t-4 40t-29 46',
  'M94 357q23-19 20-41t31-42t48-46l39-29m23 132q-37-29-10-44t16-51t7-27',
  'M1066 40q-29 23-19 40t-11 42t32 17t28 22t-5 33t42 24M1085 175l-59 15q-24 32-30 20t-30-13t-31-18q-30-8-73 32l-55 7q-30-7-43-43t-30-20',
  'M644 235q-5 32 27 39t11 31t20 41t-2 36t28 38t20 59M788 473q40-26 16-36t-48-52t38-91q29-30 18-53',
  'M1124 387q-31 7-44 49t-44 8q-19-10-55-17t-68 3q-15 10-13-20l56-102m16 124q9-44-66-78t-110-58',
];
let plate = '';
function copperplate() {
  if (plate) return plate;
  const rnd = randomStream(6171812);
  let strokes = '',
    villages = '',
    ridge = '',
    dots = '';
  for (let i = 0; i < 250; i++) {
    const x = (22 + rnd() * 1108) | 0,
      y = (100 + rnd() * 378) | 0;
    if (x < 335 && y < 180) continue;
    if (i % 6 === 0) {
      strokes += 'M' + x + ' ' + y + 'l' + ((rnd() * 125) | 0) + ' ' + (((rnd() - 0.5) * 104) | 0);
      for (let j = 0; j < 9; j++)
        villages += 'M' + ((x + (rnd() - 0.5) * 17) | 0) + ' ' + ((y + (rnd() - 0.5) * 14) | 0) + 'h4v2h-4Z';
    } else if (i % 3 === 1) {
      for (let j = 0; j < 21; j++)
        ridge +=
          'M' + (x + j * 2) + ' ' + ((y + Math.cos(j * 0.26) * 8) | 0) + 'l-3 ' + ((3 + rnd() * 10) | 0);
    } else {
      for (let j = 0; j < 14; j++)
        dots += 'M' + ((x + (rnd() - 0.5) * 39) | 0) + ' ' + ((y + (rnd() - 0.5) * 35) | 0) + 'l1 -3 2 3z';
    }
  }
  const step = Array.from(
    { length: 11 },
    (_, i) => '<path d="M' + (75 + i * 101) + ' 105V482" stroke="#b29564" opacity=".21"/>',
  ).join('');
  const ticks = Array.from(
    { length: 113 },
    (_, i) =>
      '<path d="M' +
      (20 + i * 10) +
      ' 15v' +
      (i % 5 ? 3 : 6) +
      'M' +
      (20 + i * 10) +
      ' 645v-' +
      (i % 5 ? 3 : 6) +
      '"/>',
  ).join('');
  // Postal roads link the return and outward columns. Leave the widths
  // of both strength ribbons exclusively under the muster roll's control.
  const roads = [
    'M19 181 Q83 201 131 208 L179 224 247 145 304 301 344 457 445 475',
    'M125 156 L131 208 173 270 141 345 157 454 249 393 344 457',
    'M247 145 Q332 178 453 260 L518 287 627 313 680 299 742 188 838 128 952 81 1064 139',
    'M618 117 L601 202 598 241 627 313 578 356 544 479',
    'M627 313 L692 365 761 410 819 442 904 405 956 307 964 237 1064 139',
    'M789 287 Q808 389 819 442 L931 468 1026 452 956 307 1058 311 1142 288',
  ].join(' ');
  const towns = [
    ['Vilna', 131, 208],
    ['Vitebsk', 247, 145],
    ['Polotsk', 125, 156],
    ['Minsk', 157, 454],
    ['Mogilev', 344, 457],
    ['Gzhatsk', 627, 313],
    ['Kaluga', 819, 442],
    ['Tula', 1026, 452],
    ['Tarutino', 964, 237],
    ['Rzhev', 618, 117],
    ['Klin', 952, 81],
  ];
  plate = `<defs>
 <pattern id="guess" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(39)"><path d="M0 0V7" stroke="#fcf3d5" stroke-width="2.2" opacity=".48"/></pattern>
 <clipPath id="margin"><rect x="18" y="23" width="1124" height="457"/></clipPath></defs>
 <g fill="none" stroke="#604629"><rect x="10" y="10" width="1140" height="640" stroke-width="2.2"/><rect x="15" y="15" width="1130" height="630" stroke-width=".85"/><g stroke-width=".75">${ticks}</g></g>
 <g clip-path="url(#margin)">${step}
 <path d="${dots}" fill="#637040" opacity=".19"/><path d="${ridge}" fill="none" stroke="#856031" opacity=".22"/>
 <path d="${roads}" fill="none" stroke="#fff1ca" stroke-width="4" opacity=".6"/><path d="${roads}" fill="none" stroke="#815332" stroke-width="1.6" stroke-dasharray="7 3" opacity=".62"/>
 <path d="${strokes}" stroke="#91652e" stroke-dasharray="5 2 1 2" stroke-width="1" opacity=".49"/><path d="${villages}" fill="#613e26" opacity=".33"/>
 ${rivers.map((d) => '<path d="' + d + '" stroke="#61858b" stroke-width="3.5" fill="none" opacity=".74"/><path d="' + d + '" stroke="#f2efdc" stroke-width="1.5" fill="none" opacity=".87"/>').join('')}
 <g opacity=".63">${[
   [50, 172],
   [145, 169],
   [358, 143],
   [509, 303],
   [666, 387],
   [732, 102],
   [869, 394],
   [970, 396],
   [1099, 266],
   [569, 143],
   [489, 428],
   [166, 328],
 ]
   .map(([a, b]) => stamp('wood', a, b, 1.25))
   .join('')}</g>
 <g font-size="16" fill="#573924" class="etched">${towns.map(([name, x, y]) => '<g transform="translate(' + x + ' ' + y + ')">' + stamp('house', -19, -14, 1.5) + '<text>' + name + '</text></g>').join('')}</g>
 <g fill="#406779" font-size="16"><text transform="translate(80 169) rotate(58)">Bérézina</text><text transform="translate(385 240) rotate(-22)">Dniéper</text><text transform="translate(1018 136) rotate(-64)">Moskova</text><text transform="translate(699 379) rotate(66)">Ougra</text></g>
 </g>${compass(1090, 417)}${[
   [8, 8],
   [1134, 8],
   [8, 634],
   [1134, 634],
 ]
   .map(([x, y]) => stamp('tack', x, y, 2))
   .join('')}`;
  return plate;
}

const sign = (n: number) => (n < 0 ? '−' : '') + Math.abs(n) + '°';
function temperatures(day: number) {
  const points = course.slice(5).map(([x], i): Dot => [x, 533 - degrees[i + 5] * 2.78]);
  const month = ['Sep', 'Oct', 'Oct', 'Nov', 'Nov', 'Nov', 'Nov'];
  return `<g class="thermometer" text-anchor="middle" font-weight="700">
 <path d="M15 480H1145M15 483H1145" stroke="#634930" fill="none"/>
 <text x="580" y="506" font-size="19" font-weight="700">Température de la retraite   ·   Degrees Celsius</text>
 ${[0, -10, -20, -30].map((n) => '<path d="M64 ' + fmt(533 - n * 2.78) + 'H1100" stroke="#896d4a" stroke-width=".76" opacity=".73"/><text x="41" y="' + fmt(538 - n * 2.78) + '" font-size="15">' + sign(n) + '</text>').join('')}
 <path d="M${points.map(pair).join(' ')}" stroke="#385660" stroke-width="3.6" fill="none"/>
 ${points
   .map(([x, y], i) => {
     const n = i + 5,
       hot = n === day,
       color = hot ? '#a23923' : '#33494b';
     return (
       '<g><path d="M' +
       x +
       ' ' +
       (course[n][1] + 20) +
       'V' +
       fmt(y) +
       '" stroke="#705737" stroke-dasharray="2 4" opacity=".53"/>' +
       '<circle cx="' +
       x +
       '" cy="' +
       fmt(y) +
       '" r="' +
       (hot ? 6 : 4) +
       '" fill="' +
       color +
       '"/><text x="' +
       (x + (i === 6 ? 28 : 0)) +
       '" y="' +
       fmt(y + (i < 2 ? 24 : -10)) +
       '" fill="' +
       color +
       '" class="etched" font-size="19" font-weight="700">' +
       sign(degrees[n]) +
       '</text><text x="' +
       x +
       '" y="634" fill="' +
       color +
       '" font-size="15">' +
       month[i] +
       '</text></g>'
     );
   })
   .join('')}
 </g>`;
}
function legend(
  start: number,
  ready: number,
  show: boolean,
  complete: boolean,
  scale?: number,
  company?: CompanyMarch,
) {
  const sample = scale ? [500, 250, 100, 50, 10, 5, 1].find((n) => n * scale <= 26) : undefined;
  const unit =
    sample && scale
      ? `<path d="M268 9H298" stroke="#85512d" stroke-width="${fmt(scale * sample)}"/><text x="308" y="14">${sample} ${sample === 1 ? 'man' : 'men'}</text>`
      : scale
        ? `<text x="270" y="14">Peak · ${Math.round(84 / scale)} fit</text>`
        : '<path d="M267 9H298" stroke="#6e563b" stroke-width="14"/><path d="M267 2h31v14h-31Z" fill="url(#guess)"/><text x="310" y="14">Estimate</text>';
  return `<g fill="${ash}">
 <path d="M45 33h5v9h-5zM45 42h5v10h-5zM45 52h5v10h-5z" fill="#204879"/><path d="M50 33h5v29h-5z" fill="#fff8db"/><path d="M55 33h5v29h-5z" fill="#bf442a"/><text x="69" y="61" textLength="232"  lengthAdjust="spacingAndGlyphs" font-size="34" font-weight="700">Carte figurative</text>
 <path stroke="#665032" d="M47 73H526M47 77H526"/><text x="320" y="59" font-weight="bold" font-size="17" letter-spacing="1.7">RUSSIE  ·  1812</text>
 <text x="48" y="103" font-size="18">${company ? safe(company.label) + ' · Fit for duty' : 'Band width shows men fit for duty.'}</text>
 <g transform="translate(559 37)" font-size="17" font-weight="700">
 <path d="M0 9H31" stroke="#d29953" stroke-width="14"/><text x="43" y="14">Advance</text>
 <path d="M135 9H166" stroke="${ash}" stroke-width="14"/><text x="178" y="14">Retreat</text>
 ${unit}
 </g>
 <text x="1042" y="48" text-anchor="end" font-size="15" letter-spacing="2">PL. 1812</text>
 <g transform="translate(39 303)" text-anchor="start"><text x="0" y="22" class="etched" font-size="17" font-weight="700">${show ? count(start) + ' at entry' : 'Entry roll pending'}</text></g>
 <text class="ink-status etched" x="1114" y="468" text-anchor="end" font-size="17">${show ? (complete ? 'After crossing · ' : 'Present strength · ') + count(ready) : 'Survey of the march'}</text>
 </g>`;
}
export function tracingPaper(first: number, peak: number) {
  // The atlas also keeps the printed plate on the same page.
  const paper = copperplate().replaceAll('margin', 'trace-margin').replaceAll('guess', 'trace-guess');
  return (
    paper +
    legend(first, first, true, false, 84 / peak) +
    '<text x="48" y="124" font-size="17">Town figures show strength before battle.</text>' +
    temperatures(-1)
  );
}
function illustration(
  c: Campaign,
  selected: number,
  editable: boolean,
  projectedFit?: number,
  company?: CompanyMarch,
) {
  const day = firstRussian(c),
    rows = strengthLog(c, projectedFit, company),
    index = selected - day;
  const last = rows
    .slice()
    .reverse()
    .find((r) => r.known);
  const ready = company
    ? company.fit
    : russianStopKnown(c)
      ? rolls(c).ready
      : (last?.ended ?? last?.ready ?? 0);
  const pins = rows
    .map((r, i) => {
      const post = company?.posts[i];
      const [x, y] = r.p,
        k = r.n,
        active = k === selected,
        now = c.night === k && projectedFit === undefined,
        done = k < c.night || !!r.reported;
      const occupied = (now || (!russianStopKnown(c) && r.n === last?.n)) && r.known && r.ready! > 0;
      const fill = occupied ? '#b43221' : active ? '#ffca48' : done ? '#34654b' : '#f6e8bd';
      const ink = occupied || (done && !active) ? '#fff9df' : '#402c19';
      const up = i <= 5 || i === 11;
      const nameY = y + (up ? -(i === 11 ? 49 : 65) : 56);
      const label = names[i],
        record = best(c, k);
      const numbers = r.known
        ? count(r.ready!) + ' fit'
        : r.forecast !== undefined
          ? '≈' + count(r.forecast) + ' fit'
          : '';
      const action =
        editable && (!company || post)
          ? 'data-action="' + (company ? 'halt-roll:' : 'road-stage:') + k + '"'
          : '';
      const alt =
        label +
        ' · ' +
        (r.known
          ? post?.ended !== undefined
            ? numbers +
              ' · ' +
              post.fallen +
              ' fallen · ' +
              post.hurt +
              ' wounded · ' +
              post.ended +
              ' fit afterwards'
            : numbers + ' · ' + (now ? 'Present' : record + ' honours')
          : r.forecast !== undefined
            ? numbers + ' on arrival'
            : 'Not yet reached');
      return `<g class="place-ink ${active ? 'selected' : ''}${r.forecast !== undefined ? ' projected' : ''}" ${action} data-tip="${alt}${!company && editable && active ? ' · Open field plan' : ''}">
    <path d="M${x} ${y + (up ? -14 : 14)}V${nameY + (up ? 10 : -21)}" stroke="${active ? '#a33321' : '#503824'}" stroke-width="1.6" />
    <text x="${x}" y="${nameY}" class="etched" text-anchor="middle" font-size="${i === 5 ? 26 : 22}" font-weight="700" fill="${active ? '#9f2c16' : '#2c211c'}">${i === 5 ? 'MOSCOU' : label}</text>
    <g transform="translate(${x} ${y})">
    ${mapCounter(i, fill, ink, occupied && up)}
    ${occupied && !up ? stamp('colour', 15, -23, 1.75) : ''}
    ${numbers ? '<text y="' + (up ? 39 : -27) + '" font-size="19" class="etched" fill="#281e18" text-anchor="middle" font-weight="700">' + numbers + '</text>' : ''}
    </g></g>`;
    })
    .join('');
  const controls = editable
    ? rows
        .map(({ n, p: [x, y], ready }, i) =>
          company && ready === undefined
            ? ''
            : '<button type="button" class="waypoint russian-city ' +
              (n === selected ? 'looking' : '') +
              '" aria-pressed="' +
              (n === selected) +
              '" aria-label="' +
              (i + 1) +
              '. ' +
              names[i] +
              '. ' +
              (n > c.night ? 'Locked' : count(ready ?? 0) + ' fit') +
              (n === selected && !company ? ' · Open field plan" data-tip="Open field plan' : '') +
              '" data-action="' +
              (company ? 'halt-roll:' : 'road-stage:') +
              n +
              '" style="left:' +
              x / 11.6 +
              '%;top:' +
              y / 6.6 +
              '%"></button>',
        )
        .join('')
    : '';
  const complete = !!c.history[day + 10]?.won;
  const art = `${copperplate()}${legend(rows[0].ready ?? 0, ready, !!last, complete, rows.every((r) => r.known) ? rows[0].scale : undefined, company)}${bands(rows)}${temperatures(index)}${pins}`;
  return { art, controls };
}
export function engraving(c: Campaign, selected: number, company?: CompanyMarch) {
  return illustration(c, selected, false, undefined, company).art;
}
export function russianChart(
  c: Campaign,
  selected: number,
  editable = true,
  projectedFit?: number,
  company?: CompanyMarch,
) {
  const { art, controls } = illustration(c, selected, editable, projectedFit, company);
  return `<div class="minard" data-center="${course[selected - firstRussian(c)][0] / 1160}"><svg viewBox="0 0 1160 660" preserveAspectRatio="none" role="img" aria-label="${company ? safe(company.label) + '. ' : ''}Strength across Russia, 1812. Hatched sections are estimates. Solid sections show troops fit for battle.">
 ${art}
 </svg>${controls}</div>`;
}
const russianStopKnown = (c: Campaign) => c.night >= firstRussian(c) && c.night < firstRussian(c) + 12;
export function scrollChart(map: HTMLElement, before?: number) {
  const city = map.querySelector<HTMLElement>('.looking');
  if (!city) {
    // Printed plates and unsigned orders have no interactive city controls.
    const center = map.querySelector<HTMLElement>('.minard')?.dataset.center;
    if (center !== undefined) map.scrollLeft = Number(center) * map.scrollWidth - map.clientWidth / 2;
    return;
  }
  const paper = city.offsetParent as HTMLElement | null;
  const x = city.offsetLeft + (paper?.offsetLeft ?? 0),
    y = city.offsetTop + (paper?.offsetTop ?? 0);
  if (before !== undefined) map.scrollLeft = before;
  if (before === undefined || x < map.scrollLeft + 78 || x > map.scrollLeft + map.clientWidth - 78)
    map.scrollLeft = x - map.clientWidth * 0.5;
  map.scrollTop = y - map.clientHeight * 0.5;
}
