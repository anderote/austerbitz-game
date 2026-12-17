import * as T from 'three';
import { clamp } from './world';

type V3 = [number, number, number];
const xyz = new T.Vector3();
const q = new T.Quaternion();
const scale = new T.Vector3();
const mat = new T.Matrix4();
const up = new T.Vector3(0, 1, 0);
const a = new T.Vector3(),
  b = new T.Vector3();
const direction = new T.Vector3();
const euler = new T.Euler();
const cube = [
  [-0.5, -0.5, -0.5],
  [0.5, -0.5, -0.5],
  [0.5, 0.5, -0.5],
  [-0.5, 0.5, -0.5],
  [-0.5, -0.5, 0.5],
  [0.5, -0.5, 0.5],
  [0.5, 0.5, 0.5],
  [-0.5, 0.5, 0.5],
] as V3[];
const sides = [
  [3, 2, 1, 0],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [7, 6, 2, 3],
  [0, 4, 7, 3],
  [1, 2, 6, 5],
];
export function shade(color: number, factor: number) {
  return (
    (clamp(Math.round((color >> 16) * factor), 0, 255) << 16) |
    (clamp(Math.round(((color >> 8) & 255) * factor), 0, 255) << 8) |
    clamp(Math.round((color & 255) * factor), 0, 255)
  );
}

// Batch the hand-built scenery into a few indexed, flat-shaded draws.
export class Sculpt {
  private vertices: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private tags: number[] = [];
  private indices: number[] = [];
  private frame = new T.Matrix4();
  tag = 0;
  local(x: number, y: number, z: number, yaw: number, build: () => void, ratio = 1) {
    const old = this.frame;
    const t = new T.Matrix4().makeRotationY(yaw).scale(scale.setScalar(ratio)).setPosition(x, y, z);
    this.frame = old.clone().multiply(t);
    build();
    this.frame = old;
  }
  world(x: number, y: number, z: number): V3 {
    return xyz.set(x, y, z).applyMatrix4(this.frame).toArray();
  }
  private face(points: V3[], color: number) {
    const i = this.vertices.length / 3;
    a.fromArray(points[1]).sub(xyz.fromArray(points[0]));
    b.fromArray(points[2]).sub(xyz);
    a.cross(b).normalize();
    for (const v of points) {
      this.vertices.push(...v);
      this.normals.push(a.x, a.y, a.z);
      this.colors.push(color >> 16, (color >> 8) & 255, color & 255);
      this.tags.push(this.tag);
    }
    this.indices.push(i, i + 1, i + 2);
    if (points.length === 4) this.indices.push(i, i + 2, i + 3);
  }
  quad(v: V3[], color: number) {
    this.face(
      v.map((p) => this.world(...p)),
      color,
    );
  }
  private block(color: number) {
    mat.premultiply(this.frame);
    const vertices = cube.map((v) => xyz.fromArray(v).applyMatrix4(mat).toArray());
    for (const side of sides)
      this.face(
        side.map((i) => vertices[i]),
        color,
      );
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    mat.compose(xyz.set(x, y, z), q.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), scale.set(w, h, d));
    this.block(color);
  }
  beam(
    x: number,
    y: number,
    z: number,
    tx: number,
    ty: number,
    tz: number,
    width: number,
    color: number,
    depth = width,
  ) {
    direction.set(tx - x, ty - y, tz - z);
    const len = direction.length();
    if (len <= 0) return;
    mat.compose(
      xyz.set((tx + x) / 2, (ty + y) / 2, (tz + z) / 2),
      q.setFromUnitVectors(up, direction.normalize()),
      scale.set(width, len, depth),
    );
    this.block(color);
  }
  cone(
    x: number,
    y: number,
    z: number,
    bottom: number,
    top: number,
    h: number,
    n: number,
    color: number,
    spin = 0,
  ) {
    const ring = (r: number, off: number) =>
      Array.from({ length: n }, (_, i) => {
        const theta = (i * 2 * Math.PI) / n + spin;
        return this.world(x + r * Math.cos(theta), y + off, z + r * Math.sin(theta));
      });
    const lo = ring(bottom, 0),
      hi = ring(top, h);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.face(top > 0 ? [lo[i], hi[i], hi[j], lo[j]] : [lo[i], hi[i], lo[j]], color);
      if (top > 0) this.face([hi[j], hi[i], this.world(x, y + h, z)], color);
      this.face([lo[i], lo[j], this.world(x, y, z)], color);
    }
  }
  get vertexCount() {
    return this.vertices.length / 3;
  }
  get indexCount() {
    return this.indices.length;
  }
  geometry() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute('color', new T.Uint8BufferAttribute(this.colors, 3, true));
    geo.setAttribute('tag', new T.Float32BufferAttribute(this.tags, 1));
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    return geo;
  }
}
