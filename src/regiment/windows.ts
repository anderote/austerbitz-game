// Drag by a title bar. Positions survive a purchase, a rank-up or a
// selection change. Double clicking the title restores the default dock.
export function fieldWindows() {
  const saved = new Map<string, { x: number; y: number }>();
  const roots = Array.from(document.querySelectorAll<HTMLElement>('#shade,#front,#training,#station'));
  const windows = '.folio,.grand-desk,.road-book,.start-window,#training,#station';
  function frame(title: HTMLElement) {
    return title.closest<HTMLElement>(windows)!;
  }
  function surface(t: EventTarget | null) {
    const el = t as HTMLElement | null;
    if (!el?.closest || el.closest('button,input,select,a,.army-desk')) return;
    const title = el.closest<HTMLElement>(
      '.folio>.binding,.grand-desk>.desk-title,.road-book>.chart-head,.start-window>.title-bar,#training>header,#station>header',
    );
    return title ? frame(title) : undefined;
  }
  const key = (el: HTMLElement) =>
    el.id ||
    (el.querySelector('.ledger-tabs')
      ? 'ledger'
      : el.classList.contains('folio')
        ? el.classList[1]
        : el.classList[0]);
  function place(el: HTMLElement) {
    if (el.closest('.army-desk')) return;
    const spot = saved.get(key(el));
    if (!spot || el.hidden || !el.clientWidth) return;
    // The original rectangle can move as the HUD changes depth.
    const { left, top, width, height } = el.getBoundingClientRect();
    const x = Math.max(2, Math.min(innerWidth - width - 2, spot.x)),
      y = Math.max(2, Math.min(innerHeight - height - 2, spot.y));
    const ox = Number(el.dataset.dragX ?? 0) + x - left,
      oy = Number(el.dataset.dragY ?? 0) + y - top;
    el.dataset.dragX = String(ox);
    el.dataset.dragY = String(oy);
    el.style.transform = 'translate(' + ox + 'px,' + oy + 'px)';
  }
  let drag: { el: HTMLElement; x: number; y: number; id: number } | undefined;
  document.addEventListener('pointerdown', (e) => {
    const el = surface(e.target);
    if (!el || e.button !== 0) return;
    const a = el.getBoundingClientRect();
    drag = { el, x: e.clientX - a.left, y: e.clientY - a.top, id: e.pointerId };
    el.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    saved.set(key(drag.el), { x: e.clientX - drag.x, y: e.clientY - drag.y });
    place(drag.el);
  });
  const stop = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) drag = undefined;
  };
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    document.addEventListener(k, stop);
  document.addEventListener('dblclick', (e) => {
    const el =
      surface(e.target) ??
      (e.target instanceof HTMLElement && e.target.matches(windows) ? e.target : undefined);
    if (!el) return;
    saved.delete(key(el));
    el.style.transform = '';
    delete el.dataset.dragX;
    delete el.dataset.dragY;
  });
  const resize = new ResizeObserver((entries) => {
    for (const entry of entries) place(entry.target as HTMLElement);
  });
  const observe = () => {
    resize.disconnect();
    for (const el of document.querySelectorAll<HTMLElement>(windows))
      if (el) {
        resize.observe(el);
        place(el);
      }
  };
  const monitor = new MutationObserver(observe);
  observe();
  for (const root of roots) monitor.observe(root, { childList: true, attributeFilter: ['hidden'] });
  window.addEventListener('resize', () => {
    for (const el of document.querySelectorAll<HTMLElement>(windows)) place(el);
  });
}
