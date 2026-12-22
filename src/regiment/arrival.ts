import { russianStart, allFields } from './career';
import { letter } from './regimental-post';
import { fieldSupport, supportNames, supportNotes } from './field-support';
import { legWaypoints, marchDistance } from './atlas-relief';
import { chart } from './paper';
import { inkCompass } from './destinations';
import { markPaper, stamp } from './map-marks';
import { course, russianChart, scrollChart } from './russian-chart';
import { lastLeg, rolls, russianStop } from './column';
import { itinerary } from './itinerary';
import { campaignLength, stageAt } from './road';
import { alternateDuty, orderBook, type DispatchOrders } from './orders-book';
import { engagements } from './engagements';
import { button } from './hud';
import { icon } from './insignia';
import { safe, type Session } from './state';
import type { Campaign } from './regiment';
import './arrival.css';

type Dot = [number, number];
export function canShowLeg(c: Campaign) {
  return !!c.route && !c.route.custom && !c.route.replay && c.night > 1 && c.night <= campaignLength(c);
}

function arrivalMap(c: Campaign, host: HTMLElement) {
  const book = itinerary(c);
  const here = book.dispatchAt(c.night),
    before = book.dispatchAt(c.night - 1);
  const cross = here.chapter !== before.chapter;
  const points: Dot[] = cross || here.name === 'Paris' ? [] : legWaypoints(here.chapter, here.index);
  const from: Dot = [before.x, before.y],
    to: Dot = [here.x, here.y];
  // The last leg can change after Waterloo. Never draw an obsolete endpoint.
  const end = points.at(-1);
  if (!end || Math.abs(end[0] - to[0]) + Math.abs(end[1] - to[1]) > 0.008)
    points.splice(0, points.length, from, to);
  else {
    points[0] = from;
    points[points.length - 1] = to;
  }
  const canvas = host.querySelector('canvas')!;
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2,
    cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const dx = Math.max(0.08, (Math.max(...xs) - cx) * 1.46),
    dy = Math.max(0.045, (Math.max(...ys) - cy) * 1.54);
  const { p, w, h, project, annotate } = chart(canvas, [cx - dx, cy - dy, cx + dx, cy + dy], false);
  const pts = points.map((t) => project(...t));
  const start = pts[0],
    finish = pts.at(-1)!;
  // Context on the same sheet. Visited stretches are green, later
  // stretches dotted. Never join the two alternative endings in Belgium.
  const chapter = book.theatre(here);
  const pins = chapter.fields.filter(
    (f) => f.id !== here.id && f.id !== before.id && !(f.chapter === 'belgium' && f.index === 6),
  );
  if (!cross)
    for (const field of pins.concat([before])) {
      if (!field.index || field.id === here.id) continue;
      const road = legWaypoints(here.chapter, field.index);
      if (!road.length) continue;
      p.save();
      p.beginPath();
      for (const cell of road) p.lineTo(...project(...cell));
      p.strokeStyle = field.id < here.id ? '#39583fd4' : '#7c402eb5';
      p.lineWidth = 2;
      if (field.id > here.id) p.setLineDash([5, 4]);
      p.stroke();
      p.restore();
    }
  const taken = [start, finish].map(([x, y]) => ({ x, y, w: 176, h: 106 }));
  if (w > 400) taken.push({ x: w - 41, y: h - 43, w: 82, h: 86 });
  // Show the route actually travelled. The atlas still owns future legs.
  p.save();
  p.beginPath();
  for (const [i, [x, y]] of pts.entries())
    if (i) p.lineTo(x, y);
    else p.moveTo(x, y);
  p.lineCap = p.lineJoin = 'round';
  p.strokeStyle = '#fff4c8';
  p.lineWidth = 7;
  p.stroke();
  p.strokeStyle = '#942d1d';
  p.lineWidth = 3.5;
  if (cross) p.setLineDash([7, 6]);
  p.stroke();
  p.restore();
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  const fits = (r: { x: number; y: number; w: number; h: number }) =>
    !taken.some(
      (t) => Math.abs(t.x - r.x) < (t.w + r.w) / 2 + 5 && Math.abs(t.y - r.y) < (t.h + r.h) / 2 + 5,
    );
  p.font = 'bold 16px Marche';
  for (const town of pins) {
    const [x, y] = project(town.x, town.y);
    const text = town.id + 1 + '  ' + town.name;
    const size = p.measureText(text).width + 14;
    const rect = { x, y, w: size, h: 48 };
    if (x < size / 2 || x > w - size / 2 || y < 30 || y > h - 26 || !fits(rect)) continue;
    taken.push(rect);
    markPaper(p, 'house', Math.round(x) - 10, Math.round(y) - 21, 2);
    p.fillStyle = '#ffefc7df';
    p.fillRect(x - size / 2, y + 2, size, 20);
    p.fillStyle = town.id < here.id ? '#1f4935' : '#693925';
    p.fillText(text, x, y + 12);
  }
  annotate(fits, taken);
  if (w > 400) inkCompass(p, w - 41, h - 42, 24);
  const label = ([x, y]: Dot, text: string, arriving: boolean) => {
    p.save();
    p.beginPath();
    p.arc(x, y, 5, 0, Math.PI * 2);
    p.fillStyle = arriving ? '#852316' : '#215536';
    p.fill();
    p.strokeStyle = '#fff3ca';
    p.lineWidth = 2;
    p.stroke();
    if (!arriving) markPaper(p, 'house', Math.round(x) - 10, Math.round(y) - 24, 2);
    const side = x > w * 0.5 ? 1 : -1;
    p.font = 'bold ' + (arriving ? 22 : 18) + 'px Marche';
    const len = Math.min(w * 0.46, p.measureText(text).width + 20);
    const space = side > 0 ? w - x : x;
    const u = Math.max(
      len / 2 + 6,
      Math.min(w - len / 2 - 6, x + (space > len + 22 ? side : -side) * (len / 2 + 22)),
    );
    const v = Math.min(h - 21, Math.max(21, y + (y < h * 0.5 ? 17 : -15)));
    p.beginPath();
    p.moveTo(x, y);
    p.lineTo(u, v);
    p.strokeStyle = '#543821';
    p.lineWidth = 1.5;
    p.stroke();
    p.fillStyle = arriving ? '#773321' : '#284c41';
    p.fillRect(u - len / 2 - 1, v - 15, len + 2, 30);
    p.fillStyle = arriving ? '#ffdb7b' : '#fff2cc';
    p.fillRect(u - len / 2 + 1, v - 13, len - 2, 26);
    p.fillStyle = arriving ? '#6a210e' : '#163b34';
    p.fillText(text, u, v + 1, len - 9);
    p.restore();
  };
  label(start, c.night - 1 + '  ' + before.name, false);
  label(finish, c.night + '  ' + here.name, true);
  moveFlag(host, pts);
}
function moveFlag(host: HTMLElement, pts: Dot[]) {
  const pin = host.querySelector<HTMLElement>('.march-standard')!;
  if (pts.length === 1) pts.push(pts[0]);
  const path = `path("M${pts.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join(' L')}")`;
  if (pin.style.offsetPath === path) return;
  pin.style.offsetPath = path;
}
function orderName(script: DispatchOrders) {
  if (script.engagement) return engagements[script.engagement][0];
  const action = script.path[0].action;
  switch (action) {
    case 'stand':
      return 'Hold the line';
    case 'escort':
      return 'Column escort';
    case 'take':
      return 'Capture ground';
    case 'relieve':
      return 'Relieve the guard';
    case 'link':
      return 'Hold both posts';
    case 'supply':
      return 'Gather supplies';
    case 'pull':
      return 'Rescue mission';
    case 'retire':
      return 'Rear guard';
    default:
      return 'Field orders';
  }
}
function orders(g: Session) {
  const c = g.c;
  const main = orderBook({ ...c, route: { ...c.route!, alternate: undefined } }),
    other = alternateDuty(c);
  if (!main) return '';
  const item = (order: DispatchOrders, alt: boolean) => {
    const current = (c.route?.alternate === c.night) === alt;
    const words = order.path.map((i) => safe(i.name)).join(' → ');
    const name = orderName(order);
    const support = fieldSupport(order, g.b.plan.regiments.some(Boolean), stageAt(c.night, c).name);
    const sustained = order.engagement === 'holdout' || order.engagement === 'sectors';
    const extract = order.victory || ['colours', 'ambush', 'breakout', 'withdrawal'].includes(order.engagement ?? '');
    const inside = `<b>${icon(alt ? 'scout' : 'flag')}${name}</b><span>${words}</span>`;
    if (!other)
      return `<div class="fixed-duty" data-tip="${supportNotes[support]}">${inside}<small>${supportNames[support]} · ${sustained ? engagements[order.engagement!][1] : supportNotes[support]}</small></div>`;
    return `<button type="button" data-action="leg-duty:${alt ? 'other' : 'main'}" aria-pressed="${current}" data-tip="${supportNotes[support]} ${order.engagement ? engagements[order.engagement][1] + ' ' : ''}Changing orders resets starting positions.">${inside}<i>${current ? '✓' : ''}</i><small>${supportNames[support]} · ${sustained ? 'Objective victory' : extract ? 'Early exit possible' : 'Repel all waves'}</small></button>`;
  };
  return `<div class="leg-duties">${other ? '<div>Choose your assignment <small>The other column takes the remaining duty.</small></div>' : ''}${item(main, false)}${other ? item(other, true) : ''}</div>`;
}
let observer: ResizeObserver | undefined;
export function closeLeg() {
  observer?.disconnect();
  observer = undefined;
}
export function showLeg(g: Session, holder: HTMLElement, reading = 0, expanded = false) {
  const { c } = g;
  const here = stageAt(c.night, c),
    prev = stageAt(c.night - 1, c);
  const russian = russianStop(c),
    leg = lastLeg(c),
    duty = alternateDuty(c);
  const book = itinerary(c);
  const f = book.dispatchAt(c.night);
  const dispatch = allFields[russian >= 0 ? russianStart + russian : f.mapId];
  const km = russian < 0 && f.index && f.name !== 'Paris' ? marchDistance(f.chapter, f.index) : 0;
  const { ready, survivors } = rolls(c);
  const title =
    here.chapter !== prev.chapter ? 'New campaign' : russian >= 6 ? 'Retreat from Moscow' : 'On the march';
  const detail = leg
    ? [
        leg.recovered && leg.recovered + ' returned',
        leg.added && leg.added + ' joined',
        leg.left && leg.left + ' missing',
        leg.died && leg.died + ' died',
      ]
        .filter(Boolean)
        .join(' · ') || 'No losses on the march'
    : here.weather;
  const pin = `<span aria-hidden="true" class="march-standard${g.animateLeg ? '' : ' arrived'}"><svg width="38" height="43" viewBox="0 0 38 43">${stamp('colour', 1, 1, 2)}</svg></span>`;
  g.animateLeg = false;
  holder.querySelector<HTMLElement>('.camp-office')!.inert = true;
  holder.insertAdjacentHTML(
    'beforeend',
    `<div class="leg-shade"><section class="leg-window" role="dialog" aria-modal="true" aria-labelledby="leg-caption">
    <div class="leg-top">${icon('scout')} <strong id="leg-caption">${title} · ${safe(here.chapter)}</strong>${button('leg-close', 'close', '', 'Back to camp · Esc', 'square-btn')}</div>
    <div class="leg-route"><span>${safe(prev.name)}</span><i>${km ? '~' + km + ' km' : ''} →</i><strong>${safe(here.name)}</strong><small>${safe(dispatch.date)} · ${c.night} / ${campaignLength(c)}</small></div>
    <div class="leg-spread"><div class="leg-paper ${russian >= 0 ? 'russian-scroll' : ''}">${russian >= 0 ? russianChart(c, c.night, false) : '<canvas></canvas>' + pin}</div>
    ${letter(dispatch.id)}</div>
    <div class="leg-roll"><b>${icon('people')}${ready.toLocaleString()} fit</b><span>${icon('medic')}${survivors - ready} in care</span><span>${icon('wagon')}${c.baggage?.supplies ?? 0} supplies</span><small>${safe([detail,g.b.orders?.previous?.text].filter(Boolean).join(' · '))}</small></div>
    ${orders(g)}
    <div class="leg-actions">${button('leg-atlas', 'scout', 'Campaign map', 'Inspect all campaigns')}${button('camp-deploy', 'flag', g.b.party ? 'Mission briefing' : 'Deploy', 'Review the next battle')}${button('leg-close', 'tent', 'Enter camp', '', 'enter-leg')}</div>
  </section></div>`,
  );
  const spread = holder.querySelector<HTMLElement>('.leg-spread')!;
  const expand = spread.querySelector<HTMLButtonElement>('.post-expand')!;
  const fullPage = (full: boolean) => {
    spread.classList.toggle('reading', full);
    expand.textContent = full ? 'Show map' : 'Full page';
    expand.setAttribute('aria-expanded', String(full));
  };
  fullPage(expanded);
  const host = holder.querySelector<HTMLElement>('.leg-paper')!;
  const sheet = host.querySelector<HTMLElement>('.minard');
  if (sheet) sheet.insertAdjacentHTML('beforeend', pin);
  observer?.disconnect();
  const paint = () => {
    if (!host.isConnected || !host.clientHeight || !host.clientWidth) return;
    if (sheet) {
      scrollChart(host);
      const legs: Dot[] = russian === 0 ? [[190, 305], course[0]] : course.slice(russian - 1, russian + 1);
      moveFlag(
        sheet,
        legs.map(([x, y]) => [(x * sheet.clientWidth) / 1160, (y * sheet.clientHeight) / 660]),
      );
    } else arrivalMap(c, host);
  };
  const copy = holder.querySelector<HTMLElement>('.leg-letter .post-copy')!;
  const turn = holder.querySelector<HTMLButtonElement>('.post-turn')!;
  const atEnd = () => copy.scrollTop + copy.clientHeight >= copy.scrollHeight - 2;
  const progress = () => {
    const pct = Math.min(100, Math.round((100 * (copy.scrollTop + copy.clientHeight)) / copy.scrollHeight));
    turn.style.setProperty('--read', pct + '%');
    turn.textContent = atEnd() ? '↑ Back to top' : 'Read on ↓ · ' + pct + '%';
  };
  const fit = () => {
    if (!copy.isConnected) return;
    // Measure the available text area before reserving a row for Read on.
    turn.hidden = copy.scrollHeight <= copy.clientHeight + turn.offsetHeight + 1;
    progress();
  };
  fit();
  copy.scrollTop = reading;
  progress();
  turn.onclick = () => copy.scrollTo(0, atEnd() ? 0 : copy.scrollTop + Math.max(1, copy.clientHeight - 32));
  copy.onscroll = progress;
  let mapScroll = reading;
  expand.onclick = () => {
    const full = !spread.classList.contains('reading');
    if (full) mapScroll = copy.scrollTop;
    fullPage(full);
    fit();
    copy.scrollTop = full ? 0 : mapScroll;
    progress();
    expand.scrollIntoView({ block: 'nearest' });
  };
  observer = new ResizeObserver((entries) => {
    if (entries.some((e) => e.target === host)) paint();
    fit();
  });
  observer.observe(host);
  observer.observe(copy);
  const select = holder.querySelector<HTMLElement>(
    duty ? '[data-action^="leg-duty:"][aria-pressed="true"]' : '.enter-leg',
  );
  select?.focus({ preventScroll: true });
}
