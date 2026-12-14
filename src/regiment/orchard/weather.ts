import { flashPoint, wrists } from './sockets';
import * as T from 'three';
import { ground } from '../world';
import type { Paint } from './pigment';
import type { Battle, Effect } from '../battle';
import type { FieldAudio } from '../samples';
import { flash, period } from './poses';

type Puff = { x: number; y: number; z: number; dir: number; t: number; type: number };
const capacity = 16384;
const showTime = 1.58;
const mix = (a: number, b: number, r: number) => a + (b - a) * r;

// One instanced, depth-tested batch for flashes, dust, powder and passing
// flecks. Old smoke can expire without changing a single simulation variable.
export class Air {
  gore = true;
  private points = new T.InstancedBufferGeometry();
  private mesh: T.Mesh;
  private position = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
    T.DynamicDrawUsage,
  );
  private tint = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
    T.DynamicDrawUsage,
  );
  private count = 0;
  private events: Puff[] = [];
  private start = 0;
  audio?: FieldAudio;
  private last = new Map<number, number>();
  private listener = { x: 0, z: 0, width: 0, yaw: 0 };
  constructor(readonly paint: Paint) {
    const template = new T.IcosahedronGeometry(1);
    this.points.setAttribute('position', template.getAttribute('position'));
    this.points.setAttribute('normal', template.getAttribute('normal'));
    this.points.setAttribute('situ', this.position);
    this.points.setAttribute('shade4', this.tint);
    this.mesh = new T.Mesh(
      this.points,
      new T.ShaderMaterial({
        vertexShader: `attribute vec4 situ;attribute vec4 shade4;
      varying vec4 rgba;
      void main(){
        vec3 p=situ.xyz+position*situ.w;
        float k=.918+.154*normal.y+.042*normal.x;
        rgba=vec4(shade4.rgb*k,shade4.a);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
        fragmentShader: 'varying vec4 rgba;void main(){gl_FragColor=rgba;}',
        transparent: true,
        depthWrite: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    paint.world.add(this.mesh);
  }
  reset() {
    this.events.length = this.start = 0;
    this.last.clear();
  }
  begin(yaw: number) {
    this.count = 0;
    const { x, z } = this.paint.u.focus.value;
    this.listener = { x, z, width: this.paint.camera.right * 2, yaw };
  }
  private fleck(x: number, y: number, z: number, size: number, r: number, g: number, b: number, a: number) {
    if (this.count >= capacity || a <= 0.028) return;
    const i = this.count++;
    this.position.setXYZW(i, x, y, z, size);
    this.tint.setXYZW(i, r, g, b, a);
  }
  private puff(x: number, y: number, z: number, dir: number, t: number, kind = 0) {
    if (t < 0 || t > showTime) return;
    const big = kind === 1,
      hit = kind === 2 && this.gore,
      dust = kind === 3 || (kind === 2 && !this.gore);
    const far = this.listener.width > 145;
    const factor = big ? 2.15 : far ? 1.47 : 1;
    const vx = Math.sin(dir),
      vz = -Math.cos(dir);
    if (hit || dust) {
      if (t > 0.542 || far) return;
      for (let k = 0; k < 5; k++) {
        const a = k * 2.38 + x,
          r = t * (0.48 + k * 0.35);
        const lift = t * (2 + k * 0.77 - 7.55 * t);
        if (lift < 0) continue;
        if (dust)
          this.fleck(
            x + r * Math.sin(a),
            y + lift,
            z + r * Math.cos(a),
            0.109 + t * 0.31,
            0.86,
            0.72,
            0.57,
            0.76 - 1.47 * t,
          );
        else
          this.fleck(
            x + r * Math.sin(a),
            y + lift,
            z + r * Math.cos(a),
            k % 2 ? 0.034 : 0.061,
            0.537,
            0.142,
            0.077,
            0.977 - t,
          );
      }
      return;
    }

    if (t < 0.093) {
      const heat = (1 - t * 6.2) * factor;
      for (let j = 0; j < 4; j++) {
        const w = j * 0.145 * heat;
        this.fleck(x + vx * w, y, z + vz * w, heat * (0.21 - 0.031 * j), 1.85, 1.22 - 0.19 * j, 0.267, 0.946);
      }
      if (!far)
        for (let k = -1; k <= 1; k += 2) {
          this.fleck(
            x + vx * 0.286 * heat,
            y + k * 0.144 * heat,
            z + vz * 0.286 * heat,
            0.072 * heat,
            1.71,
            0.982,
            0.387,
            0.94,
          );
        }
    }
    const r = Math.min(1, t / showTime);
    const opacity = (1 - r) ** 1.49 * (far ? 0.37 : 0.531);
    if (opacity < 0.04) return;
    for (let k = 0; k < (far ? 1 : big ? 9 : 4); k++) {
      const n = x * 13.4 + z * 0.576 + k * 6.842;
      const a = t * (k * 0.394 + 1);
      const spread = factor * (0.11 + 0.23 * Math.sqrt(t) + k * 0.044);
      const drift = spread * (0.3 + Math.sin(n + 113) * 0.17) * k + 0.34 * Math.sqrt(t);
      const u = x + vx * drift + spread * Math.sin(n) + t * 0.394;
      const w = z + vz * drift + spread * Math.cos(n + 1.7) - t * 0.203;
      const c = 0.844 + 0.071 * Math.sin(n * 12.7);
      const size = spread * (1.23 + 0.304 * Math.sin(n * 3.19));
      this.fleck(
        u,
        y + spread * 0.58 * Math.cos(n * 0.724) + a * 0.371,
        w,
        size,
        c + 0.07,
        c + 0.011,
        c - 0.061,
        opacity,
      );
    }
  }
  // For staged poses only. Real exercises take their timestamps from Battle.
  cycle(
    x: number,
    y: number,
    z: number,
    dir: number,
    frame: number,
    id: number,
    big = false,
    grade = 0,
    rotary = false,
  ) {
    const t = ((frame + period - flash) % period) / 13;
    if (t > showTime) return;
    const q = rotary
      ? { reach: 1.19, height: 1.094, side: 0 }
      : big
        ? { reach: 1.51, height: 1.131, side: 0 }
        : wrists[grade];
    this.puff(
      x + q.reach * Math.sin(dir) + q.side * Math.cos(dir),
      y + q.height,
      z - q.reach * Math.cos(dir) + q.side * Math.sin(dir),
      dir,
      t,
      big ? 1 : 0,
    );
    if (t < 0.093 && this.audio && this.last.get(id) !== Math.floor(frame / period)) {
      this.last.set(id, Math.floor(frame / period));
      if (big) this.audio.impact({ x, z }, this.listener);
      else this.audio.report({ x, z }, this.listener, id);
    }
  }
  note(b: Battle, e: Effect) {
    if (e.kind !== 'shot' && e.kind !== 'hit' && e.kind !== 'fall' && e.kind !== 'miss') return;
    const { x, z } = e,
      type = e.kind === 'shot' ? (e.size ? 1 : 0) : e.kind === 'miss' ? 3 : 2;
    const mark = type < 2 ? flashPoint(b, e) : { x, z, height: type === 2 ? 1.067 : 0.02 };
    const y = ground(x, z, b.map) + (e.lift ?? 0) + mark.height;
    this.events.push({ x: mark.x, y, z: mark.z, dir: e.angle ?? 0, t: b.time, type });
    if (type === 0 && this.audio) this.audio.report(e, this.listener, e.ci ?? 0);
  }
  live(b: Battle, visible: (x: number, y: number, z: number) => boolean) {
    while (this.start < this.events.length && this.events[this.start].t < b.time - showTime) this.start++;
    if (this.start > 2300) {
      this.events = this.events.slice(this.start);
      this.start = 0;
    }
    for (let i = this.start; i < this.events.length; i++) {
      const e = this.events[i];
      if (visible(e.x, e.y, e.z)) this.puff(e.x, e.y, e.z, e.dir, b.time - e.t, e.type);
    }
    if (this.listener.width < 146)
      for (const p of b.projectiles) {
        if (!visible(p.x, p.y, p.z)) continue;
        const width = Math.max(0.035, this.listener.width / 1654);
        this.fleck(p.x, p.y, p.z, width, 0.265, 0.167, 0.105, 0.97);
        this.fleck(
          mix(p.x, p.from.x, 0.015),
          p.y,
          mix(p.z, p.from.z, 0.015),
          width,
          0.979,
          0.811,
          0.571,
          0.75,
        );
      }
  }
  flush() {
    this.points.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (!this.count) return;
    for (const a of [this.position, this.tint]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * 4);
      a.needsUpdate = true;
    }
  }
}
