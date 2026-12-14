import { mapCounter } from './map-marks';
import { degrees, russianNames } from './column';
import { course, tracingPaper } from './russian-chart';
import { printed } from './russian-print';
import { departure, drawProgress, entryRoad, marchTurn, type MarchFrame } from './march-history';
import { clamp } from './world';
import './march-playback.css';

const stops = [...entryRoad, ...course.slice(0, 6), ...marchTurn, ...course.slice(6), departure];
const interval = 1940;
function pin(i: number, visited: boolean) {
  const [x, y] = course[i];
  const north = i <= 5 || i === 11;
  const dy = north ? (i === 11 ? -49 : -65) : 56;
  const place = i === 5 ? 'MOSCOU' : russianNames[i];
  return `<g class="trace-pin" transform="translate(${x} ${y})" ${visited ? 'data-stop="' + i + '"' : ''}>
   <path d="M0 ${north ? -12 : 12}V${dy + (north ? 10 : -21)}" stroke="#503824" stroke-width="1.5"/>
   <text class="etched" y="${dy}" font-size="${i === 5 ? 26 : 22}" font-weight="700">${place}</text>
    ${mapCounter(i, '#f0dead', '#35231d')}
   <text class="etched fit-at-halt" font-size="18" y="${north ? 39 : -27}" font-weight="700"></text>
  </g>`;
}

// This reads an immutable list of returns. There is no game timer, persistence,
// campaign RNG, or input binding shared with battles. The player can step through
// exact counts even when animation is disabled.
export function mountTrace(host: HTMLElement, frames: MarchFrame[]) {
  if (frames.length < 2) return;
  const { peak, ink } = drawProgress(frames);
  const last = frames.length - 1,
    opening = frames[0].living;
  const endpoint = frames[last].index;
  const targets = course.map((_, i) => frames.findIndex((f) => f.index === i));
  const stats = ['Fit', 'In care', 'Battle deaths', 'Road deaths', 'Missing'];
  host.innerHTML = `<div class="trace-player">
    <div class="trace-desk">
    <div class="trace-page">
      <svg viewBox="0 0 1160 660" role="img" aria-label="Russian march. The line widens and narrows with each roll.">
       ${tracingPaper(opening, peak)}
       <path d="M${stops.join('L')}" stroke="#715740" stroke-dasharray="4 6" stroke-width="1.8" fill="none"/>
       <path class="outbound" stroke="#83502a" stroke-width="1.5" fill="#d79e56"/>
       <path class="inbound" stroke="#211e20" stroke-width="1.5" fill="#2b2a27"/>
       <path class="pen-tip" stroke="#a9361d" stroke-width="3.5" fill="none"/>
       <g text-anchor="middle">${course.map((_, i) => pin(i, i <= endpoint)).join('')}</g>
       <circle class="pen-ring" r="20" stroke="#a4321a" stroke-width="2.4" fill="none"/>
      </svg>
    </div></div>
    <div class="trace-note">
      <article aria-live="polite"><small></small><b></b><span></span></article>
      <div class="trace-stats">${stats.map((label) => '<div>' + label + '<strong></strong></div>').join('')}</div>
    </div>
    <div class="trace-bar">
      <button data-trace="play" type="button">Play</button>
      <button data-trace="prev" type="button" aria-label="Previous strength return">‹</button>
      <input type="range" min="0" step="1" max="${last}" value="0" aria-label="Position along the march">
      <button data-trace="next" type="button" aria-label="Next strength return">›</button>
      <button data-trace="pace" type="button" aria-label="Playback speed">1×</button>
    </div>
  </div>`;
  const root = host.querySelector<HTMLElement>('.trace-player')!;
  const node = <T extends Element = HTMLElement>(query: string) => root.querySelector<T>(query)!;
  const control = (id: string) => node<HTMLButtonElement>('[data-trace="' + id + '"]');
  const play = control('play'),
    prev = control('prev'),
    next = control('next'),
    rate = control('pace');
  const slider = node<HTMLInputElement>('input');
  const out = node<SVGPathElement>('.outbound'),
    home = node<SVGPathElement>('.inbound'),
    tip = node<SVGPathElement>('.pen-tip'),
    ring = node<SVGCircleElement>('.pen-ring');
  const paper = node('.trace-page'),
    desk = node('.trace-desk');
  const pins = Array.from(root.querySelectorAll('.trace-pin'));
  const figures = Array.from(root.querySelectorAll('.trace-stats strong'));
  const marks = Array.from(root.querySelectorAll('.thermometer circle'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = !reduced,
    index = 0,
    speed = 1,
    timer = 0,
    t0 = 0,
    frame = 0;
  function describe() {
    const f = frames[index];
    const { fit, living, fallen, deadOnRoad, missing } = f;
    const current = f.index;
    const season = (current < 6 ? 'Advance' : 'Retreat') + '  ·  ' + degrees[current] + ' °C';
    node('article small').textContent =
      index + 1 + ' / ' + frames.length + '  ·  ' + season + (f.orders ? '  ·  ' + f.orders : '');
    node('article b').textContent = f.heading;
    node('article span').textContent = f.detail;
    node('.ink-status').textContent =
      printed(fit) + ' fit   ·   ' + Math.round((living / Math.max(1, opening)) * 100) + '% survived';
    [fit, living - fit, fallen, deadOnRoad, missing].forEach((v, i) => (figures[i].textContent = printed(v)));
    for (const [i, g] of pins.entries()) {
      g.classList.toggle('active', i === current);
      g.classList.toggle('reached', i <= current);
      const first = targets[i];
      const n =
        first >= 0 && first <= index
          ? frames[first + 1]?.moment === 'camp' && first + 1 <= index
            ? frames[first + 1].fit
            : frames[first].fit
          : undefined;
      g.querySelector('.fit-at-halt')!.textContent = n === undefined ? '' : printed(n) + ' fit';
    }
    for (const [i, c] of marks.entries()) {
      const active = i + 5 === current;
      c.setAttribute('r', active ? '7' : '4');
      c.setAttribute('fill', active ? '#a12412' : '#33494b');
    }
    slider.value = String(index);
    slider.setAttribute('aria-valuetext', f.heading + ', ' + printed(fit) + ' fit');
    prev.disabled = index === 0;
    next.disabled = index === last;
    play.textContent = playing ? 'Pause' : index === last ? 'Replay' : 'Play';
  }
  function paint(fraction: number) {
    const {
      out: a,
      home: b,
      position: [x, y],
      line,
    } = ink(index, fraction);
    out.setAttribute('d', a);
    home.setAttribute('d', b);
    tip.setAttribute('d', line);
    ring.setAttribute('cx', String(x));
    ring.setAttribute('cy', String(y));
    if (reduced && fraction) return;
    if (paper.clientWidth > desk.clientWidth)
      desk.scrollLeft = (paper.clientWidth * x) / 1160 - desk.clientWidth / 2;
    if (paper.clientHeight > desk.clientHeight)
      desk.scrollTop = (paper.clientHeight * y) / 660 - desk.clientHeight / 2;
  }
  function tick(now: number) {
    if (!root.isConnected || !playing) return;
    if (t0) timer += Math.min(150, now - t0) * speed;
    t0 = now;
    if (timer >= interval) {
      timer -= interval;
      index++;
      if (index === last) playing = false;
      describe();
      paint(0);
    } else if (timer >= interval * 0.59 && !reduced) {
      const u = (timer / interval - 0.59) / 0.41;
      paint(u * u * (3 - 2 * u));
    }
    if (playing) frame = requestAnimationFrame(tick);
  }
  function seek(n: number, run = false) {
    cancelAnimationFrame(frame);
    index = clamp(n, 0, last);
    timer = t0 = 0;
    playing = run;
    describe();
    paint(0);
    if (run) frame = requestAnimationFrame(tick);
  }
  play.onclick = () => {
    if (index === last) return seek(0, true);
    playing = !playing;
    t0 = 0;
    describe();
    if (playing) frame = requestAnimationFrame(tick);
    else cancelAnimationFrame(frame);
  };
  prev.onclick = () => seek(index - 1);
  next.onclick = () => seek(index + 1);
  slider.oninput = () => seek(Number(slider.value));
  rate.onclick = () => {
    speed = speed === 4 ? 1 : speed * 2;
    rate.textContent = speed + '×';
  };
  for (const g of root.querySelectorAll<SVGGElement>('[data-stop]'))
    g.onclick = () => seek(targets[Number(g.dataset.stop)]);
  for (const [i, c] of marks.entries())
    if (i + 5 <= endpoint) {
      const group = c.parentElement!;
      group.classList.add('trace-day');
      group.onclick = () => seek(targets[i + 5]);
    }
  seek(0, playing);
}
