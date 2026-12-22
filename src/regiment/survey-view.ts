import { paperLens } from './paper-lens';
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
  let index = 0,
    pin: Point | undefined;
  const refocus = (p: Point) => {
    const { x, y } = page.toPaper(p);
    viewport.scrollLeft = frame.offsetLeft + (x / page.width) * frame.clientWidth - viewport.clientWidth / 2;
    viewport.scrollTop = frame.offsetTop + (y / page.height) * frame.clientHeight - viewport.clientHeight / 2;
  };
  function read(p: Point | undefined) {
    const selected = p === pin ? s.tour.find((site) => site === p) : undefined;
    const hit = p ? surveyPoint(s, p) : undefined;
    key.querySelector('b')!.textContent = selected
      ? selected.name + ' · ' + selected.detail
      : hit
        ? [hit.title, hit.detail].join('  ·  ')
        : s.posts[0].detail;
    key.querySelector('span')!.textContent = hit
      ? (selected ? s.tour.indexOf(selected) + 1 + '/' + s.tour.length + ' · ' : '') + hit.measure
      : 'Click to pin   ·   Scroll to zoom   ·   Drag to pan';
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
  const lens = paperLens(canvas, ctrl, () =>
    refocus(pin ?? { x: 0, z: (s.bounds.front + s.bounds.rear) / 2 }),
  );
  function locate(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    return page.toGround(
      ((e.clientX - rect.left) * page.width) / rect.width,
      ((e.clientY - rect.top) * page.height) / rect.height,
    );
  }
  canvas.addEventListener('pointermove', (e) => {
    if (!pin && !lens.panning && e.pointerType !== 'touch') read(locate(e));
  });
  canvas.onpointerleave = () => {
    if (!pin) read(undefined);
  };
  canvas.onclick = (e) => {
    if (lens.moved) return;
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
        lens.zoomed,
      );
    } else if (e.key === '+' || e.key === '=') lens.step(1);
    else if (e.key === '-') lens.step(-1);
    else if (e.key === 'Home') lens.step(0);
    else if (e.key === 'Enter' && go) go.click();
    else if (e.key === 'Escape' && pin) mark();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  ctrl('sites').onclick = () => {
    mark(s.tour[index], true);
    index = (index + 1) % s.tour.length;
  };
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
}
