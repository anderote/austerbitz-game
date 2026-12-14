import { clamp } from '../world';
import type { Paint } from './pigment';
import { plate, paradeGround } from './parade';
import { gun, type Figure } from './figures';
import { centre, lineZ, type Size } from './trial';

export type Page = 'orchard' | 'figures' | 'formations' | 'battle';
type Focus = { w: number; x: number; y: number; z: number; a: number; h: number };
type Frame = { page: Page; figure: Figure; study: number; layout: number; size: Size; wing: number };
const aim = (w: number, y: number, a: number, h: number, x: number, z: number): Focus => ({
  w,
  y,
  a,
  h,
  x,
  z,
});
const origin = () => aim(32, 1.29, 0.509, 0.583, -0.133, 1.51);
export function preset({ page, figure, study, layout, size, wing }: Frame, shot = 0): Focus {
  const aspect = innerWidth / innerHeight;
  const fit = (width: number, height: number) => Math.max(width, height * aspect);
  if (page === 'figures') {
    const q = plate(figure, study);
    return aim(
      fit(q.width, q.height * 1.57 + 1.087),
      q.height * (gun(figure) ? 0.383 : 0.456),
      0,
      gun(figure) ? 0.422 : study === 5 ? 0.32 : 0.179,
      0,
      0.04,
    );
  }
  if (page === 'formations') {
    const w = [34, 27, 32, 37, 34, 34][layout];
    return aim(
      fit(w, w * 0.55),
      paradeGround[1] + 0.07,
      layout === 1 ? 0.844 : 0.583,
      layout === 2 ? 0.833 : 0.581,
      paradeGround[0],
      0,
    );
  }
  if (page === 'battle') {
    const location = centre(wing < 0 ? 1 : wing);
    const x = size === 'company' ? 0 : location;
    if (shot === 1) return aim(fit(91, 51), 1, -0.3, 0.722, x, 9);
    if (shot === 2) return aim(fit(31, 16), 1.55, 2.529, 0.456, x, lineZ);
    if (size === 'company') return aim(fit(96, 111), 1, 0.367, 0.84, 0, -27);
    return aim(fit(312, 175), 1.23, 0.109, 0.905, 0, -24);
  }
  if (shot === 1) return aim(fit(18, 10), 1.25, 1.965, 0.352, -2.094, -1.536);
  if (shot === 2) return aim(fit(24, 13), 1.09, -0.916, 0.441, -3.677, 5.143);
  return { ...origin(), w: fit(32, 18.5) };
}

export class Lens {
  focus = origin();
  spin = 0;
  private desired = origin();
  private keys = new Set<string>();
  private pointers = new Map<number, [number, number]>();
  private drag?: { button: number; dist: number };
  constructor(
    readonly art: Paint,
    readonly where: () => Frame,
    readonly tap: () => void,
    readonly home: () => void,
  ) {
    const canvas = art.render.domElement;
    const touches = () => [...this.pointers.values()];
    const distance = () => {
      const [a, b] = touches();
      return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
    };
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      this.drag = { button: e.button, dist: this.pointers.size > 1 ? 8 : 0 };
    });
    canvas.addEventListener('pointermove', (e) => {
      const last = this.pointers.get(e.pointerId);
      if (!last || !this.drag) return;
      const dx = e.clientX - last[0],
        dy = e.clientY - last[1],
        previous = distance();
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      this.drag.dist += Math.hypot(dx, dy);
      if (previous) {
        this.zoom(previous / Math.max(1, distance()));
        return;
      }
      if (this.where().page === 'figures' || this.drag.button || e.shiftKey) this.orbit(dx, dy);
      else this.pan(-dx, -dy);
    });
    const up = (e: PointerEvent) => {
      if (this.drag && this.drag.dist < 5 && e.type === 'pointerup') {
        if (this.drag.button === 1) {
          this.jump();
          this.home();
        } else if (!this.drag.button) this.tap();
      }
      this.pointers.delete(e.pointerId);
      if (!this.pointers.size) this.drag = undefined;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoom(
          Math.exp(clamp(e.deltaY * (e.deltaMode ? 0.043 : 0.00117), -0.812, 0.812)),
          e.clientX,
          e.clientY,
        );
      },
      { passive: false },
    );
    window.addEventListener('keydown', (e) => {
      if (!e.metaKey && !e.altKey && !e.ctrlKey) this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }
  jump(shot = 0, snap = false) {
    this.desired = preset(this.where(), shot);
    this.spin = 0;
    if (snap) this.focus = { ...this.desired };
    // Reset by the shorter arc after repeated orbits.
    const turn = this.desired.a - this.focus.a;
    this.focus.a += 2 * Math.PI * Math.round(turn / (2 * Math.PI));
  }
  orbit(dx: number, dy: number) {
    if (this.where().page === 'figures') this.spin += dx * 0.009;
    else this.desired.a -= dx * 0.0064;
    this.desired.h = clamp(this.desired.h + dy * 0.0057, 0.072, 1.528);
  }
  pan(dx: number, dy: number, scale = this.desired.w / innerWidth) {
    const q = this.desired;
    if (this.where().page === 'figures') return;
    const w = dx * scale,
      h = (dy * scale) / Math.max(0.35, Math.sin(q.h));
    const cos = Math.cos(q.a),
      sin = Math.sin(q.a);
    const terrain = this.where().page === 'battle';
    q.x = clamp(q.x + cos * w + sin * h, terrain ? -154 : -64, terrain ? 154 : 85);
    q.z = clamp(q.z - sin * w + cos * h, terrain ? -104 : -54, terrain ? 46 : 54);
  }
  zoom(factor: number, x = innerWidth / 2, y = innerHeight / 2) {
    const q = this.desired;
    const where = this.where().page;
    const max = Math.max(
      preset(this.where()).w * 1.15,
      where === 'battle' ? 371 : where === 'figures' ? 22 : 100,
    );
    const next = clamp(q.w * factor, where === 'figures' ? 2.93 : 3.83, max);
    this.pan(x - innerWidth / 2, y - innerHeight / 2, (q.w - next) / innerWidth);
    q.w = next;
  }
  tick(dt: number) {
    const k = (code: string) => Number(this.keys.has(code));
    const dx = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft');
    const dy = k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp');
    if (dx || dy) this.pan(dx * innerWidth * 0.49 * dt, dy * innerWidth * 0.49 * dt);
    const turn = k('KeyE') - k('KeyQ');
    if (turn) this.orbit(turn * dt * 243, 0);
    const fraction = 1 - Math.exp(-15 * dt);
    const q = this.focus;
    for (const key of ['x', 'y', 'z', 'w', 'a', 'h'] as const) {
      const delta = this.desired[key] - q[key];
      q[key] += Math.abs(delta) < 0.00001 ? delta : fraction * delta;
    }
    const cam = this.art.camera;
    cam.right = q.w * 0.5;
    cam.left = -cam.right;
    cam.top = (q.w * 0.5 * innerHeight) / innerWidth;
    cam.bottom = -cam.top;
    const at = this.art.u.focus.value.set(q.x, q.y, q.z);
    // Keep the entire ground plane in the depth range on portrait screens.
    const pitch = Math.max(q.h, Math.asin(Math.min(0.879, cam.top / 1500)));
    const distance = Math.max(236, cam.top / Math.tan(pitch) + 65);
    cam.far = distance * 2 + 0.1;
    cam.position.set(
      distance * Math.sin(q.a) * Math.cos(pitch) + q.x,
      distance * Math.sin(pitch) + q.y,
      distance * Math.cos(q.a) * Math.cos(pitch) + q.z,
    );
    cam.lookAt(at);
    cam.updateProjectionMatrix();
  }
}
