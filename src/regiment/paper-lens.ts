import { clamp } from './world';

type Spot = { x: number; y: number };
const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (e: MouseEvent) => ({ x: e.clientX, y: e.clientY });
const middle = (a: Spot, b: Spot) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// All listeners live on this sheet. Replacing the atlas drops the whole
// gesture state. Layout size, not a CSS transform, defines the scroll area.
export function paperLens(
  canvas: HTMLCanvasElement,
  buttons: (name: string) => HTMLButtonElement,
  centre: () => void,
) {
  const frame = canvas.parentElement!,
    viewport = frame.parentElement!;
  let zoom = 1,
    moved = false;
  const max = 6.5;
  function adjust(scale: number, anchor?: Spot, dest = anchor) {
    const rect = frame.getBoundingClientRect();
    zoom = clamp(scale, 1, max);
    frame.style.setProperty('--lens', String(zoom));
    buttons('out').disabled = zoom <= 1;
    buttons('in').disabled = zoom >= max;
    if (!anchor || !dest) {
      centre();
      return;
    }
    const next = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    viewport.scrollLeft += next.left + ((anchor.x - rect.left) * next.width) / rect.width - dest.x;
    viewport.scrollTop += next.top + ((anchor.y - rect.top) * next.height) / rect.height - dest.y;
  }
  const step = (dir: number) => adjust(dir === 0 ? 1 : zoom * 1.47 ** dir);
  const pointers = new Map<number, Spot>();
  let down: Spot | undefined;
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || pointers.size >= 2) return;
    if (!pointers.size) {
      down = point(e);
      moved = false;
    } else moved = true;
    pointers.set(e.pointerId, point(e));
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    const was = pointers.get(e.pointerId);
    if (!was) return;
    const next = point(e);
    if (!moved && down && distance(next, down) < 4) return;
    moved = true;
    const other = [...pointers.entries()].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const factor = distance(next, other) / Math.max(1, distance(was, other));
      adjust(zoom * factor, middle(was, other), middle(next, other));
    } else {
      canvas.classList.add('dragging');
      viewport.scrollBy(was.x - next.x, was.y - next.y);
    }
    pointers.set(e.pointerId, next);
  };
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e: PointerEvent) => {
        pointers.delete(e.pointerId);
        if (!pointers.size) canvas.classList.remove('dragging');
      };
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!e.deltaY) return;
      e.preventDefault();
      const speed = e.ctrlKey ? 0.011 : 0.0021;
      adjust(zoom * Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1) * speed, -0.43, 0.43)), point(e));
    },
    { passive: false },
  );
  canvas.ondblclick = (e) => {
    if (!moved) adjust(zoom >= max ? 1 : zoom * 1.88, point(e));
  };
  buttons('in').onclick = () => step(1);
  buttons('out').onclick = () => step(-1);
  step(0);
  return {
    step,
    get zoomed() {
      return zoom > 1;
    },
    get panning() {
      return !!pointers.size;
    },
    get moved() {
      return moved;
    },
  };
}
