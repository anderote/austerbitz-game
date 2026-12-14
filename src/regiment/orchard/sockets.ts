import { type Arm } from '../regiment';
import { type Effect, type Battle } from '../battle';
import { at } from './bones';
import { Joint } from './joints';
import { silhouetteScale, steelEnd } from './equipment';
import { joints, flash } from './poses';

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
  const scale = e.size || rapid ? (co ? scalePiece(co.arm) : 1) : e.actorId == null ? 1 : sizeOf(e.actorId);
  const a = e.angle ?? 0,
    dx = Math.sin(a),
    dz = -Math.cos(a);
  return {
    x: e.x + scale * (shape.reach * dx - shape.side * dz),
    z: e.z + scale * (shape.reach * dz + shape.side * dx),
    height: shape.height * scale,
  };
}
