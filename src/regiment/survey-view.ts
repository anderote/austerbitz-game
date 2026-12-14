import { drawFieldPlate } from './field-plate';
import { surveyOf, surveyPoint, type Survey } from './survey';
import { clamp, type battlePlan, type Point } from './world';
import { icon } from './insignia';
import type { Session } from './state';
import './survey.css';

export function openSurvey(host: HTMLElement, g: Session, plan: ReturnType<typeof battlePlan>) {
  mountSurvey(host, surveyOf(g.c, g.roadDay, plan));
}
export function mountSurvey(host: HTMLElement, s: Survey) {
  host.classList.add('field-survey');
  host.innerHTML = `<div class="survey-paper">
    <figure><canvas tabindex="0" aria-label="Field plan. Point or use the arrow keys to inspect. Press plus or minus to zoom."></canvas><i hidden></i></figure></div>
    <div class="survey-tools">
      <div class="chart-lens">
        <button type="button" data-print="out" aria-label="Zoom out" data-tip="Zoom out">−</button>
        <button type="button" data-print="in" aria-label="Zoom in" data-tip="Zoom in">+</button>
        <button type="button" data-print="sites" aria-label="Cycle through posts" data-tip="Cycle through orders, mission sites and hospital">${icon('flag')}<span>Posts</span></button>
      </div>
      <div class="survey-key" role="status"><b></b><span></span></div>
      <div class="chart-lens">
        ${s.current ? '<button type="button" data-print="go" class="primary" data-tip="Enter deployment and inspect the marked ground">View in 3D</button>' : ''}
        <button type="button" data-print="save" aria-label="Save field plan" data-tip="Save a paper field plan as a PNG">${icon('save')}</button>
      </div>
    </div>`;
  const canvas = host.querySelector('canvas')!,
    frame = host.querySelector('figure')!;
  const viewport = frame.parentElement!,
    cross = frame.querySelector('i')!;
  const key = host.querySelector<HTMLElement>('.survey-key')!;
  const ctrl = (id: string) => host.querySelector<HTMLButtonElement>('[data-print="' + id + '"]')!;
  const go = ctrl('go'),
    page = drawFieldPlate(canvas, s);
  frame.style.setProperty('--aspect', String(page.width / page.height));
  const levels = [1, 1.45, 2.1, 3.1, 4.5, 6.5];
  let zoom = 0,
    index = 0,
    pin: Point | undefined;
  const refocus = (p: Point) => {
    const { x, y } = page.toPaper(p);
    viewport.scrollLeft = frame.offsetLeft + (x / page.width) * frame.clientWidth - viewport.clientWidth / 2;
    viewport.scrollTop = frame.offsetTop + (y / page.height) * frame.clientHeight - viewport.clientHeight / 2;
  };
  function read(p: Point | undefined) {
    const hit = p ? surveyPoint(s, p) : undefined;
    key.querySelector('b')!.textContent = hit ? [hit.title, hit.detail].join('  ·  ') : s.posts[0].detail;
    key.querySelector('span')!.textContent = hit
      ? hit.measure
      : 'Point to inspect   ·   Click to pin   ·   + / − to zoom';
    if (go) {
      const at = p ?? s.posts[0];
      go.dataset.action = 'inspect-ground:' + at.x.toFixed(3) + ',' + at.z.toFixed(3);
    }
  }
  function mark(p?: Point, centre = false) {
    pin = p;
    cross.hidden = !p;
    if (p) {
      const { x, y } = page.toPaper(p);
      cross.style.left = (100 * x) / page.width + '%';
      cross.style.top = (100 * y) / page.height + '%';
      if (centre) refocus(p);
    }
    read(p);
  }
  function changeLens(by: number) {
    zoom = clamp(zoom + by, 0, levels.length - 1);
    frame.style.setProperty('--lens', String(levels[zoom]));
    ctrl('out').disabled = !zoom;
    ctrl('in').disabled = zoom === levels.length - 1;
    refocus(pin ?? { x: 0, z: zoom ? -5 : (s.bounds.front + s.bounds.rear) / 2 });
  }
  function locate(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    return page.toGround(
      ((e.clientX - rect.left) * page.width) / rect.width,
      ((e.clientY - rect.top) * page.height) / rect.height,
    );
  }
  canvas.onpointermove = (e) => {
    if (!pin && e.pointerType !== 'touch') read(locate(e));
  };
  canvas.onpointerleave = () => {
    if (!pin) read(undefined);
  };
  canvas.onclick = (e) => {
    const point = locate(e);
    if (point && pin && Math.hypot(pin.x - point.x, pin.z - point.z) < 1) mark();
    else mark(point);
  };
  canvas.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    if (keys.includes(e.key)) {
      const { x, y } = page.toPaper(pin ?? s.posts[0]),
        step = page.scale * (e.shiftKey ? 10 : 1);
      const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      const dy = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      mark(
        page.toGround(
          clamp(x + dx * step, page.x0, page.x0 + page.w),
          clamp(y + dy * step, page.y0, page.y0 + page.h),
        ),
        zoom > 0,
      );
    } else if (e.key === '+' || e.key === '=') changeLens(1);
    else if (e.key === '-') changeLens(-1);
    else if (e.key === 'Enter' && go) go.click();
    else if (e.key === 'Escape' && pin) mark();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  ctrl('sites').onclick = () => {
    mark(s.posts[index], true);
    index = (index + 1) % s.posts.length;
  };
  ctrl('in').onclick = () => changeLens(1);
  ctrl('out').onclick = () => changeLens(-1);
  ctrl('save').onclick = () =>
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      const url = (a.href = URL.createObjectURL(blob));
      a.download =
        'field-' +
        s.page +
        '-' +
        s.stage.name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-') +
        '.png';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    });
  mark();
  changeLens(0);
}
