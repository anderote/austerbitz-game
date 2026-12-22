import { type Arm } from '../regiment';
import { type Effect, type Battle, type Man } from '../battle';
import { at } from './bones';
import { Joint } from './joints';
import { silhouetteScale, steelEnd } from './equipment';
import { joints, flash, poseTable, period, footfall, alternateStart } from './poses';

export const sizeOf = (id: number) => 0.968 + Math.abs(id % 7) * 0.011;
export const scalePiece = (arm: Arm) =>
  arm === 'six' ? 0.84 : arm === 'twentyFour' ? 1.12 : arm === 'gatling' ? 0.86 : 1;
const before = joints('fusilier', flash)[Joint.Prop];
export const wrists = Array.from({ length: 6 }, (_, i) => {
  const end = at(before, 0, 0.18 + (steelEnd - 0.18) * silhouetteScale(i), -0.031);
  return { reach: -end.z, side: end.x, height: end.y };
});
const piece = { reach: 1.51, side: 0, height: 1.131 };
const rotary = { reach: 1.19, side: 0, height: 1.094 };
export function flashPoint(b: Battle, e: Effect) {
  const co = e.ci == null ? undefined : b.c.companies[e.ci];
  const rapid = co?.arm === 'gatling';
  const shape = rapid ? rotary : e.size ? piece : wrists[co?.gear.muskets ?? 0];
  const scale = e.calibre ? scalePiece(e.calibre) : e.size || rapid ? (co ? scalePiece(co.arm) : 1) : e.actorId == null ? 1 : sizeOf(e.actorId);
  const a = e.angle ?? 0,
    dx = Math.sin(a),
    dz = -Math.cos(a);
  return {
    x: e.x + scale * (shape.reach * dx - shape.side * dz),
    z: e.z + scale * (shape.reach * dz + shape.side * dx),
    height: shape.height * scale,
  };
}

// Frame 13 is the last planted grip. The following baked frame hides the shaft.
export const throwWindup = 0.44;
export function torchFrame(p: Man, time: number) {
  if (p.tossAt !== undefined && time >= p.tossAt - throwWindup) {
    const elapsed = time - p.tossAt;
    return alternateStart('torch') + (elapsed < 0
      ? Math.max(0, 13 * (1 + elapsed / throwWindup))
      : 14 + Math.min(9, elapsed * 25));
  }
  return p.moving ? period + Math.min(footfall - 1, Math.abs(p.walk) * footfall / (2 * Math.PI) % footfall)
    : Math.floor(time * 15 + Math.abs(p.man.id) * 7) % period;
}
export function torchTip(p: Man, time: number, release = false) {
  const frame = release ? alternateStart('torch') + 13 : torchFrame(p, time);
  const { data } = poseTable('torch');
  const index = (Math.floor(frame) * Joint.Count + Joint.Prop) * 16;
  // Sample the flame centre in the same two prop matrices as the vertex shader.
  const axis = (k: number) => {
    const offset = index + k, next = offset + Joint.Count * 16;
    const a = data[offset + 12] + .79 * data[offset + 4];
    const b = data[next + 12] + .79 * data[next + 4];
    return (a + (b - a) * (frame % 1)) * sizeOf(p.man.id);
  };
  const x = axis(0), z = axis(2), c = Math.cos(p.face), s = Math.sin(p.face);
  return { x: p.x + c * x - s * z, z: p.z + s * x + c * z, height: axis(1) };
}
