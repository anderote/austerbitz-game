import { FieldSchool, lessons } from './field-school';
import { Table } from './view';
import { CampView } from './bivouac-view';
import { campHint } from './camp-hints';
import { campPosts, type CampPost } from './camp-model';
import { settings, el, safe } from './state';
import { Sound } from './sound';
import { fireModes, type FireMode } from './battle';
import { icon } from './insignia';
import { slot, dist2, type Point } from './world';
import './tutorial.css';

const number = (n: number) => String(n + 1).padStart(2, '0');
const fireKeys = Object.keys(fireModes) as FireMode[];
const position = (name: string): CampPost =>
  name === 'ward' ? 'ward' : name === 'kit' ? 'forge' : name === 'blue' ? 'headquarters' : 'billets';

export function openTutorial() {
  const prefs = settings(), sound = new Sound({ ...prefs, music: false });
  let drill = new FieldSchool(0);
  let paused = false;
  let drag: { start: Point; end: Point } | undefined;
  let clock = 0;
  const complete = new Set<number>();
  const button = (key: string, pic: string, label: string) =>
    '<button type="button" data-lesson="' + key + '">' + icon(pic) + '<span>' + label + '</span></button>';
  document.body.classList.add('at-school');
  document.body.innerHTML = `<main id="school">
    <div class="school-head"><b>${icon('shako')} Austerbitz <small>Field school</small></b>
      <span>Practice · Your campaign is safe</span>
      <a href="#title">${icon('close')} Main menu</a></div>
    <section id="range" aria-label="Practice field">
      <canvas id="drill-ground" aria-label="Battlefield"></canvas><canvas id="drill-ink" aria-hidden="true"></canvas>
      <div id="school-counter"></div><div id="school-label"></div>
    </section>
    <aside aria-label="Tutorial">
      <div class="school-pages"><span id="school-count"></span><select aria-label="Choose a lesson" id="school-list"></select></div>
      <div id="school-route"></div>
      <article id="school-brief" aria-live="polite"></article>
      <div class="school-foot">${button('back','back','Back')}${button('retry','reset','Retry')}${button('skip','next','Skip')}</div>
    </aside>
  </main>`;
  window.addEventListener('hashchange', () => location.reload());
  const canvas = el('drill-ground') as HTMLCanvasElement;
  const overlay = el('drill-ink') as HTMLCanvasElement;
  const ink = overlay.getContext('2d')!;
  const view = new Table(canvas, drill.b);
  view.quality = prefs.quality;
  view.pixelArt = prefs.pixelArt;
  view.gore = prefs.gore;
  view.teamInk = prefs.teamInk;
  const village = new CampView(view.render, () => {});
  village.pixelArt = prefs.pixelArt;
  const book = el('school-list') as HTMLSelectElement;
  const counter = el('school-counter');
  const tag = el('school-label');
  const brief = el('school-brief');
  const resize = () => {
    view.resize();
    overlay.width = canvas.clientWidth;
    overlay.height = canvas.clientHeight;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(el('range'));
  resize();
  const render = () => {
    const i = drill.index, last = i === lessons.length - 1;
    const [,pic,title] = lessons[i];
    if (drill.done) complete.add(i);
    book.innerHTML = lessons.map(([, , label], j) =>
      '<option value="' + j + '">' + (complete.has(j) ? '✓ ' : '') + number(j) + ' · ' + label + '</option>').join('');
    book.value = String(i);
    el('school-count').textContent = number(i) + ' / ' + lessons.length;
    el('school-route').innerHTML = lessons.map(([, , label], j) =>
      '<button type="button" title="' + label + '" aria-label="' + label + '" data-lesson="go-' + j +
      '" class="' + (i === j ? 'here ' : '') + (complete.has(j) ? 'learned' : '') + '"></button>').join('');
    const lesson = drill.brief();
    const post = position(drill.name);
    tag.hidden = !drill.camp;
    if (drill.camp) {
      tag.innerHTML = icon(campPosts[post][6]) + safe(campPosts[post][5]) + '<small>' + safe(campHint(drill.b.c, post)) + '</small>';
      tag.tabIndex = 0;
    }
    counter.textContent = lesson.status;
    const result = lesson.result;
    const instructions = result || lesson.order;
    const actions = drill.active ? button('pause',paused ? 'play' : 'pause', paused ? 'Resume' : 'Pause') :
      lesson.actions.map(([key, mark, text]) => button(key, mark, text)).join('');
    const proceed = last ? '<a class="school-finish" href="#title">' + icon('flag') + ' Finish tutorial</a>' :
      button('next','next','Next lesson');
    brief.innerHTML = `<h1>${icon(pic)}<span>${title}</span></h1>
      <p>${lesson.text}</p>
      <div class="school-task ${result ? 'passed' : drill.message ? 'alert' : ''}">
        <b>${result ? 'Complete' : paused ? 'Paused' : drill.active ? 'In the field' : 'Your order'}</b>
        <div>${instructions}</div>
      </div>
      <div class="school-commands">${result ? proceed : actions}</div>`;
    brief.scrollTop = 0;
    (document.querySelector('[data-lesson="back"]') as HTMLButtonElement).disabled = i === 0;
    const skip = document.querySelector('[data-lesson="skip"]') as HTMLButtonElement;
    skip.disabled = drill.done;
    skip.querySelector('span')!.textContent = last ? 'Exit' : 'Skip';
  };
  function act(key: string, at?: Point, end?: Point) {
    sound.wake();
    if (key === 'pause' && drill.active) paused = !paused;
    else if (key.startsWith('go-') || ['retry', 'next', 'back', 'skip'].includes(key)) {
      const index = key.startsWith('go-') ? Number(key.slice(3)) :
        drill.index + (key === 'back' ? -1 : key === 'retry' ? 0 : 1);
      if (index < 0) return;
      if (index >= lessons.length) {
        location.hash = '#title';
        return;
      }
      paused = false;
      drag = undefined;
      drill = new FieldSchool(index);
    } else drill.action(key, at, end);
    render();
  }
  book.onchange = () => { book.blur(); act('go-' + book.value); };
  el('school').addEventListener('click', (event) => {
    const key = (event.target as Element).closest<HTMLElement>('[data-lesson]')?.dataset.lesson;
    if (key) act(key);
  });
  const pick = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return view.pick(e.clientX - r.left, e.clientY - r.top);
  };
  canvas.oncontextmenu = e => e.preventDefault();
  canvas.onpointerdown = e => {
    if (drill.camp || drill.active || drill.done || !e.isPrimary) return;
    const p = pick(e);
    if (drill.name === 'line') {
      if (!drill.phase && drill.squad.men.some(m => dist2(p, m) <= 6)) act('select');
      else if (drill.phase === 2) {
        canvas.setPointerCapture(e.pointerId);
        drag = { start: p, end: p };
      }
    } else if (drill.name === 'flags' && dist2(p, drill.target) < 64) act('advance');
    else act('target', p);
  };
  canvas.onpointermove = e => {
    if (drag && e.isPrimary) drag.end = pick(e);
  };
  canvas.onpointerup = e => {
    if (!drag || !e.isPrimary) return;
    const { start } = drag;
    drag = undefined;
    if (dist2(start, pick(e)) > 0.1) act('line', start, pick(e));
  };
  canvas.onpointercancel = () => { drag = undefined; };
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    const k = e.key.toLowerCase();
    if (e.target === book && k !== 'escape') return;
    if (k === 'escape') {
      if (drill.armed) act(drill.name === 'blue' ? 'blue' : 'torch');
      else if (drill.active) act('pause');
      else location.hash = '#title';
    } else if (k === ' ' && drill.active) act('pause');
    else if (k === 'enter' && drill.done && !(e.target instanceof HTMLButtonElement)) act('next');
    else if (k === 'l' && drill.name === 'line') act('line');
    else if (k === 't') act(e.shiftKey ? 'blue' : 'torch');
    else if (k === 'i' && ['free','volley','rescue'].includes(drill.name))
      act(fireKeys[(fireKeys.indexOf(drill.squad.fireMode) + 1) % fireKeys.length]);
    else return;
    e.preventDefault();
  });
  const ring = (p: Point, width: number, depth: number, colour: string) => {
    ink.beginPath();
    for (let i = 0; i <= 56; i++) {
      const a = i * Math.PI / 28;
      const q = view.screen(p.x + width * Math.sin(a), p.z + depth * Math.cos(a), .12);
      if (!i) ink.moveTo(q.x, q.y);
      else ink.lineTo(q.x, q.y);
    }
    ink.lineWidth = 4;
    ink.strokeStyle = '#111e3590';
    ink.stroke();
    ink.lineWidth = 2;
    ink.strokeStyle = colour;
    ink.setLineDash([8, 5]);
    ink.stroke();
    ink.setLineDash([]);
  };
  function mark() {
    if (drill.done || drill.active || drill.camp) return;
    const { name, squad, target } = drill;
    if (drag) {
      const f = drill.line(drag.start, drag.end);
      for (let i = 0; i < squad.men.length; i++) {
        const p = slot(f, i, squad.men.length), q = view.screen(p.x, p.z, 0.16);
        ink.fillStyle = '#122038';
        ink.fillRect(q.x - 5, q.y - 5, 10, 10);
        ink.fillStyle = f.files >= 8 && Math.abs(f.angle) <= .75 ? '#8af4c1' : '#ffca62';
        ink.fillRect(q.x - 3, q.y - 3, 6, 6);
      }
      counter.textContent = Math.min(f.files, squad.men.length) + ' files × ' + Math.ceil(squad.men.length / f.files) + ' ranks';
    } else if (name === 'line') {
      if (drill.phase < 2) ring(squad.order, 8.6, 3.2, '#ffda72');
      else {
        const a = view.screen(squad.order.x - 7, squad.order.z);
        const b = view.screen(squad.order.x + 7, squad.order.z);
        ink.strokeStyle = '#ffe295';
        ink.lineWidth = 3;
        ink.shadowColor = '#142038';
        ink.shadowBlur = 4;
        ink.beginPath();
        ink.moveTo(a.x, a.y);
        ink.lineTo(b.x, b.y);
        ink.lineTo(b.x - 11, b.y - 8);
        ink.moveTo(b.x, b.y);
        ink.lineTo(b.x - 11, b.y + 8);
        ink.stroke();
        ink.shadowBlur = 0;
      }
    } else if (name === 'pile' || name === 'blue') ring(target, 3.5, 3.5, name === 'blue' ? '#7bfbff' : '#ffca59');
    else if (name === 'flags') ring(target, 4, 1.8, '#ffdc7c');
    else if (name === 'rescue') ring(drill.b.mobs[0] ?? target, 1.7, 1.7, '#96ffcc');
    else if (name === 'guns') ring({ ...target, z: target.z - 2 }, 6, 4.5, '#ffcb6c');
  }
  let previous = 0;
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    sound.visibility();
  });
  function frame(now: number) {
    const dt = previous && !document.hidden && !paused ? Math.min((now - previous) / 1000, 0.1) : 0;
    previous = now;
    clock += dt;
    if (drill.active && dt > 0) {
      drill.advance(dt);
      if (!drill.active) render();
      else {
        const status = drill.brief().status;
        if (counter.textContent !== status) counter.textContent = status;
      }
    }
    const { b } = drill;
    ink.clearRect(0, 0, overlay.width, overlay.height);
    if (drill.camp) {
      const [x, z] = campPosts[position(drill.name)];
      village.backdrop(b, { x, z, yaw: 0.35, pitch: 0.62, zoom: 1.9 }, clock);
    } else {
      const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
      const span = drill.span * Math.max(1, 1.26 / aspect, aspect / 1.62);
      view.compose(drill.focus, span, drill.name === 'line' ? .04 : .18, drill.name === 'rescue' ? .93 : .71, 1.2, .5, .47);
      view.draw(b, dt);
      mark();
      sound.play(b.effects, b, paused, view);
      b.effects.length = 0;
    }
    requestAnimationFrame(frame);
  }
  render();
  frame(performance.now());
}
