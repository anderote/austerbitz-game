import { marks } from './field-marks';
import { bodyAngle, bodyCentre, restingLimit } from './surface';
import * as T from 'three';
import { Battle, corpseLimit, fallDuration, strains, type Corpse } from './battle';
import { Sculpt } from './mesh';
import { clamp, ground, water } from './world';
import type { Light } from './light';

// Recent bodies keep their uniform and last articulated pose. Only older
// layers and spreading ground stains need an additional draw.
function patch(s: Sculpt, x: number, y: number, z: number, w: number, d: number, hue: number) {
  const a = x - w / 2,
    b = x + w / 2,
    c = z - d / 2,
    e = z + d / 2;
  s.quad(
    [
      [a, y, e],
      [b, y, e],
      [b, y, c],
      [a, y, c],
    ],
    hue,
  );
}
function restingBody() {
  const s = new Sculpt();
  // Share one shallow, solid profile for the oldest layer. No hidden undersides.
  const part = (w: number, y: number, z: number, end: number, c: number) => {
    patch(s, 0, y, (z + end) / 2, 2 * w, end - z, c);
    s.quad(
      [
        [-w, 0, z],
        [-w, 0, end],
        [-w, y, end],
        [-w, y, z],
      ],
      c,
    );
    s.quad(
      [
        [w, 0, end],
        [w, 0, z],
        [w, y, z],
        [w, y, end],
      ],
      c,
    );
    s.quad(
      [
        [-w, y, z],
        [w, y, z],
        [w, 0, z],
        [-w, 0, z],
      ],
      c,
    );
    s.quad(
      [
        [-w, 0, end],
        [w, 0, end],
        [w, y, end],
        [-w, y, end],
      ],
      c,
    );
  };
  s.tag = 6;
  part(0.32, 0.37, -0.42, 0.39, 0xffffff);
  patch(s, 0, 0.22, -0.03, 1.24, 0.21, 0xffffff);
  s.tag = 0;
  part(0.194, 0.34, -0.85, -0.42, 0x917660);
  part(0.265, 0.239, 0.39, 1.19, 0x443c37);
  patch(s, 0, 0.35, -0.782, 0.41, 0.18, 0x342f2f);
  for (const sign of [-1, 1]) {
    patch(s, sign * 0.152, 0.248, 1, 0.231, 0.39, 0x211d24);
    s.local(0, 0.377, 0, sign * 0.64, () => patch(s, 0, 0, 0, 0.087, 0.85, 0xcebf9e));
  }
  return s.geometry();
}

const dummy = new T.Object3D();
const hue = new T.Color();
const coatOf = (m: Corpse, coat: number) =>
  m.coat !== undefined
    ? m.coat
    : m.kind === 'man'
      ? coat
      : m.russian
        ? 0x174731
        : [0x494345, 0x534b40, 0x373944, 0x625843][m.id % 4];
export class Aftermath {
  private stains: T.InstancedMesh;
  private previous: (Corpse | undefined)[] = [];
  private bed: T.InstancedMesh;
  private field?: Battle;

  private down: Corpse[] = [];
  private seated = new Set<Corpse>();
  constructor(scene: T.Scene, light: Light) {
    const material = new T.ShaderMaterial({
      uniforms: light.uniforms,
      vertexShader: `
        attribute vec3 color;
        attribute float tag;
        varying vec3 shade;
        uniform float night;
        void main(){
          vec3 n=mat3(instanceMatrix)*normal;
          vec3 dye=tag==6.?instanceColor:color;
          shade=dye*mix(vec3(.92,.87,.84),vec3(.55,.61,.79),night)*(.79+.19*n.y);
          gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `varying vec3 shade;void main(){gl_FragColor=vec4(shade,1.);}`,
    });
    // Bodies on the lower layers are static. One instance per body means
    // thousands can stay on the ground without replaying the fall each frame.
    this.bed = new T.InstancedMesh(restingBody(), material, restingLimit);
    this.bed.setColorAt(0, hue.setRGB(1, 1, 1));
    this.bed.count = 0;
    this.bed.frustumCulled = false;
    this.bed.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(this.bed);
    const stains = (this.stains = marks(light, corpseLimit, true));
    scene.add(stains);
  }
  private settle(b: Battle) {
    const bed = this.bed;
    if (this.field !== b) {
      this.field = b;
      this.down.length = 0;
      this.seated.clear();
      bed.count = 0;
    }
    const start = Math.min(bed.count, b.surface.dirtyFrom);
    b.surface.dirtyFrom = Infinity;
    const target = Math.min(b.surface.remains.length, bed.instanceMatrix.count);
    if (start >= target) {
      bed.count = target;
      return;
    }
    for (let i = start; i < target; i++) {
      const m = b.surface.remains[i];
      const scale = m.kind === 'man' ? 1 : strains[m.kind].scale;
      const { x, z } = bodyCentre(m, scale);
      const y = ground(x, z, b.map) + (m.lift ?? 0);
      const r = 0.36;
      const pitch = Math.atan2(ground(x, z - r, b.map) - ground(x, z + r, b.map), 2 * r);
      const roll = Math.atan2(ground(x + r, z, b.map) - ground(x - r, z, b.map), 2 * r);
      dummy.rotation.set(pitch, bodyAngle(m), roll, 'ZXY');
      dummy.position.set(x, y + 0.05, z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      bed.setMatrixAt(i, dummy.matrix);
      const color = coatOf(m, 0);
      bed.setColorAt(i, hue.setRGB((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255));
    }
    bed.count = target;
    for (const a of [bed.instanceMatrix, bed.instanceColor!]) {
      a.addUpdateRange(start * a.itemSize, (target - start) * a.itemSize);
      a.needsUpdate = true;
    }
  }
  // Keep a settled body in its own slot even as older deaths leave the queue.
  // Only a new arrival or a vacated slot needs new part transforms.
  private slots(b: Battle) {
    let active = 0;
    for (const m of b.corpses) {
      if (m.stirring || b.time - m.time < fallDuration(m)) continue;
      active++;
      if (!this.seated.has(m)) {
        this.seated.add(m);
        this.down.push(m);
      }
    }
    if (this.down.length > active) {
      const field = new Set(b.corpses);
      for (let i = this.down.length - 1; i >= 0; i--) {
        const m = this.down[i];
        if (!m.stirring && field.has(m) && b.time - m.time >= fallDuration(m)) continue;
        this.seated.delete(m);
        const last = this.down.pop()!;
        if (i < this.down.length) this.down[i] = last;
      }
    }
    return this.down;
  }
  update(b: Battle, gore: boolean) {
    this.settle(b);
    const mesh = this.stains;
    const slots = this.slots(b);
    mesh.visible = gore;
    mesh.count = 0;
    if (!gore) return;
    let changed = false;
    for (const m of slots) {
      if (water(m.x, m.z, b.map)) continue;
      const i = mesh.count++;
      if (this.previous[i] === m) continue;
      const age = b.time - m.time - fallDuration(m);
      const scale = m.kind === 'man' || m.russian ? 1 : strains[m.kind].scale;
      const { x, z } = bodyCentre(m, scale);
      const h = ground(x, z, b.map) + (m.lift ?? 0);
      const r = 0.31;
      const wx = Math.atan2(ground(x + r, z, b.map) - ground(x - r, z, b.map), r * 2);
      const wz = Math.atan2(ground(x, z - r, b.map) - ground(x, z + r, b.map), r * 2);
      const variation = Math.abs((m.id * 31 + 7) % 29) / 29;
      dummy.rotation.set(wz, -(m.impact ?? m.angle) + (variation - 0.5) * 0.77, wx, 'ZXY');
      dummy.position.set(x, h + 0.032, z);
      const grow = clamp(age * 1.7 + 0.16, 0.1, 1);
      const size = scale * (m.impact !== undefined ? 1.19 : 0.67 + variation * 0.32);
      dummy.scale.set(size * grow, 1, size * grow * (1.24 - 0.47 * variation));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      this.previous[i] = grow === 1 ? m : undefined;
      changed = true;
    }
    this.previous.length = mesh.count;
    if (changed) {
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
