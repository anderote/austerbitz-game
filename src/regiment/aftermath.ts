import { marks } from './field-marks';
import { bodyCentre } from './surface';
import * as T from 'three';
import { Battle, STEP, fallDuration, strains, type Corpse } from './battle';
import { ground, water } from './world';
import type { Light } from './light';
import { BloodFlow } from './blood-flow';

const dummy = new T.Object3D();
// Separate rings keep a volley of tiny droplets from erasing the larger
// pools. Growth and drying run in the shader on battle time, even on replay.
class StainLayer {
  readonly mesh: T.InstancedMesh;
  private next = 0;
  private holes = 0;
  private times: T.InstancedBufferAttribute;
  private dirty = false;
  constructor(scene: T.Scene, light: Light, capacity: number) {
    this.mesh = marks(light, capacity, true);
    this.times = new T.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
    this.mesh.geometry.setAttribute('stainTime', this.times.setUsage(T.DynamicDrawUsage));
    scene.add(this.mesh);
  }
  reset() {
    this.next = this.holes = this.mesh.count = 0;
  }
  stamp(
    b: Battle,
    x: number,
    z: number,
    width: number,
    length: number,
    angle: number,
    born: number,
    duration: number,
  ) {
    if (water(x, z, b.map) || b.ice?.open(x, z) || b.surface.pile(x, z) > 0.65) return;
    const radius = Math.min(0.52, width * 0.65);
    const dx = ground(x + radius, z, b.map) - ground(x - radius, z, b.map);
    const dz = ground(x, z + radius, b.map) - ground(x, z - radius, b.map);
    const gradient = Math.hypot(dx, dz) / (2 * radius);
    // The long lobe runs toward lower ground, the spray follows impact.
    if (duration > 1 && gradient > 0.074) {
      angle = Math.atan2(-dx, dz);
      length *= 1 + Math.min(0.58, gradient);
    }
    dummy.rotation.set(Math.atan2(-dz, 2 * radius), -angle, Math.atan2(dx, 2 * radius), 'ZXY');
    dummy.position.set(x, ground(x, z, b.map) + 0.031, z);
    dummy.scale.set(width, 1, length);
    dummy.updateMatrix();
    const i = this.next;
    this.mesh.setMatrixAt(i, dummy.matrix);
    this.times.setXY(i, born, duration);
    this.next = (i + 1) % this.times.count;
    this.mesh.count = Math.min(this.times.count, this.mesh.count + 1);
    this.dirty = true;
  }
  flush(b: Battle, enabled: boolean) {
    const mesh = this.mesh;
    mesh.visible = enabled && mesh.count > 0;
    if (!mesh.visible) return;
    if (b.ice && b.ice.holes.length !== this.holes) {
      this.holes = b.ice.holes.length;
      for (let i = 0; i < mesh.count; i++) {
        const a = mesh.instanceMatrix.array;
        if (!b.ice.open(a[16 * i + 12], a[16 * i + 14])) continue;
        mesh.setMatrixAt(i, dummy.matrix.makeScale(0, 0, 0));
        this.dirty = true;
      }
    }
    const material = mesh.material as T.ShaderMaterial;
    material.uniforms.stainClock.value = b.time + b.fraction * STEP;
    if (this.dirty) {
      mesh.instanceMatrix.needsUpdate = this.times.needsUpdate = true;
      this.dirty = false;
    }
  }
}

export class Aftermath {
  private pools: StainLayer;
  private flecks: StainLayer;
  private seen = new WeakSet<Corpse>();
  private field?: Battle;
  private down: Corpse[] = [];
  private flow?: BloodFlow;
  private cuts = 0;
  constructor(scene: T.Scene, private light: Light) {
    this.pools = new StainLayer(scene, light, 4096);
    this.flecks = new StainLayer(scene, light, 3072);
  }
  begin(b: Battle) {
    if (this.field === b) return;
    this.field = b;
    const { bloodMap, bloodRect } = this.light.uniforms;
    bloodMap.value?.dispose();
    bloodMap.value = null;
    bloodRect.value.set(0, 0, 0, 0);
    this.flow = undefined;
    this.cuts = 0;
    this.seen = new WeakSet();
    this.pools.reset();
    this.flecks.reset();
  }
  private runoff(b: Battle) {
    if (this.flow) return this.flow;
    const flow = new BloodFlow(b.roads.bounds, (x, z) =>
      water(x, z, b.map) || b.ice?.open(x, z) || b.roads.solid({ x, z }) ? Infinity : ground(x, z, b.map), b.time);
    const map = new T.DataTexture(flow.pixels, flow.width, flow.depth);
    map.minFilter = map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
    this.light.uniforms.bloodMap.value = map;
    return (this.flow = flow);
  }
  splash(b: Battle, x: number, z: number, size: number, heading: number) {
    const shape = Math.abs((x * 3.67 + z * 1.97) % 1);
    this.flecks.stamp(
      b,
      x,
      z,
      size * (1.45 - 0.62 * shape),
      size * (1.28 + 1.87 * shape),
      heading,
      b.time,
      0.12 + 0.27 * shape,
    );
  }
  update(b: Battle, gore: boolean) {
    this.begin(b);
    this.down.length = 0;
    for (const m of b.corpses) {
      const at = m.time + fallDuration(m);
      if (m.stirring || b.time < at) continue;
      this.down.push(m);
      if (!gore || this.seen.has(m)) continue;
      this.seen.add(m);
      const scale = m.kind === 'man' || m.russian ? 1 : strains[m.kind].scale;
      const { x, z } = bodyCentre(m, scale);
      const variation = Math.abs((m.id * 31 + 7) % 29) / 29;
      const angle = (m.impact ?? m.angle) + (variation - 0.5) * 0.83;
      const size =
        scale *
        (m.mounted ? 1.58 : m.impact !== undefined ? 1.35 : m.transient ? 0.72 : 0.97 + 0.29 * variation);
      const shape = Math.abs((m.id * 0.618034) % 1);
      this.runoff(b).spill(x, z, size * (m.mounted ? 0.37 : m.transient ? 0.115 : 0.22));
      this.pools.stamp(
        b,
        x,
        z,
        size * (1.12 - 0.29 * shape),
        size * (1.06 + 0.73 * shape),
        angle,
        at,
        1.95 + variation * 3.88,
      );
    }
    this.pools.flush(b, gore);
    this.flecks.flush(b, gore);
    const { bloodMap, bloodRect, bloodClock } = this.light.uniforms;
    const f = this.flow;
    if (!f || !gore) {
      bloodRect.value.z = 0;
      return;
    }
    if (b.ice) while (this.cuts < b.ice.cuts.length) f.cut(b.ice.cuts[this.cuts++]);
    bloodClock.value = b.time + b.fraction * STEP;
    bloodRect.value.set(f.left, f.front, f.width * f.cell, f.depth * f.cell);
    if (f.advance(bloodClock.value)) bloodMap.value!.needsUpdate = true;
  }
}
