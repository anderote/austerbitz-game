import { Matrix4, Vector3, Euler, Quaternion } from 'three';
export const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const at = (m: Matrix4, x: number, y: number, z: number) => v(x, y, z).applyMatrix4(m);
export function pivot(origin: Vector3, offset: Vector3, rx = 0, ry = 0, rz = 0) {
  return new Matrix4()
    .makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ'))
    .setPosition(offset)
    .multiply(new Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z));
}
export const smooth = (a: number, b: number, i: number) => {
  const t = Math.min(1, Math.max(0, (i - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function link(a: Vector3, b: Vector3) {
  const axis = b.clone().sub(a);
  const length = axis.length();
  const q = new Quaternion().setFromUnitVectors(v(0, 1, 0), axis.normalize());
  return new Matrix4().compose(a, q, v(1, length, 1));
}
// Solve knees and elbows from the planted foot or a moving grip. There is no
// camera-dependent geometry and no texture swapping between poses.
export function bend(a: Vector3, b: Vector3, pole: Vector3, l: number, h: number) {
  const ray = b.clone().sub(a);
  const d = Math.max(0.001, ray.length());
  ray.normalize();
  const f = (l * l - h * h + d * d) / (2 * d);
  pole.addScaledVector(ray, -ray.dot(pole)).normalize();
  return a
    .clone()
    .addScaledVector(ray, f)
    .addScaledVector(pole, Math.sqrt(Math.max(0.0004, l * l - f * f)));
}
