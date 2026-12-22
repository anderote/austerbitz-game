import * as T from 'three';
import { Battle, strains } from './battle';
import { ground, fordDepth, onBridge, brook, channelFront, bankWidth, Point } from './world';

const capacity = 4096;
type Stride = Point & { side: number };

// Stamp the actual path of each actor, including lateral movement and turns.
// One circular buffer, one draw. No per-step mesh or texture allocation.
export class Tracks {
  private field?: Battle;
  private feet = new WeakMap<Point, Stride>();
  private next = 0;
  private time = { value: 0 };
  private fade = { value: 1 };
  private marks = new T.InstancedBufferGeometry();
  private place = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  private basis = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  private slope = new T.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
  private last = -1;
  constructor(scene: T.Scene) {
    const quad = new T.PlaneGeometry(1, 1);
    this.marks.setIndex(quad.index);
    this.marks.setAttribute('position', quad.getAttribute('position'));
    this.marks.setAttribute('stamp', this.place.setUsage(T.DynamicDrawUsage));
    this.marks.setAttribute('heading', this.basis.setUsage(T.DynamicDrawUsage));
    this.marks.setAttribute('slope', this.slope.setUsage(T.DynamicDrawUsage));
    this.marks.instanceCount = 0;
    const mesh = new T.Mesh(
      this.marks,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: { now: this.time, lifetime: this.fade },
        vertexShader: `
        attribute vec4 stamp;
        attribute vec4 heading;
        attribute vec2 slope;
        uniform float now;
        uniform float lifetime;
        varying vec2 loc;
        varying float ripple;
        varying float age;
        void main(){
          loc=2.*position.xy;
          ripple=heading.w;
          age=(now-stamp.w)/mix(lifetime,.88,ripple);
          if(age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
          vec2 stepSize=mix(vec2(.235,.47),vec2(.42+age, .48+age), ripple)*heading.z;
          vec2 dir=heading.xy;
          vec2 delta=dir*position.y*stepSize.y+vec2(-dir.y,dir.x)*position.x*stepSize.x;
          vec3 p=stamp.xyz+vec3(delta.x,dot(slope,delta),delta.y);
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
        fragmentShader: `
        varying vec2 loc;
        varying float ripple;
        varying float age;
        void main(){
          float f=1.-smoothstep(.1,1.,age);
          if(ripple>.5){
            float r=length(loc);
            if(r>1.||r<.66||abs(loc.x)<.23)discard;
            gl_FragColor=vec4(.76,.89,.98,.47*f);
          }else{
            if(abs(loc.x)>.82&&abs(loc.y)>.66) discard;
            if(loc.y>-.36&&loc.y<-.14)discard;
            gl_FragColor=loc.x<-.67?vec4(.78,.84,.92,.23*f):vec4(.13,.16,.23,.28*f);
          }
        }`,
      }),
    );
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  private step(p: Point, scale: number, map: number) {
    let last = this.feet.get(p);
    if (!last) {
      this.feet.set(p, { x: p.x, z: p.z, side: 1 });
      return;
    }
    const dx = p.x - last.x,
      dz = p.z - last.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < 0.64 * scale * scale) return;
    last.x = p.x;
    last.z = p.z;
    last.side *= -1;
    if (d2 > 16) return;
    const d = Math.sqrt(d2),
      ux = dx / d,
      uz = dz / d;
    const f = last.side * 0.154 * scale;
    const x = p.x - f * uz,
      z = p.z + f * ux;
    if (z < -14 && z > channelFront[map] && onBridge(x, map) && Math.abs(z - brook(x, map)) < bankWidth[map] + 2) return;
    const index = this.next++ % capacity;
    this.place.setXYZW(index, x, ground(x, z, map) + 0.05, z, this.time.value);
    this.basis.setXYZW(index, ux, uz, scale, fordDepth(x, z, map) > 0.42 ? 1 : 0);
    this.slope.setXY(
      index,
      ground(x + 0.5, z, map) - ground(x - 0.5, z, map),
      ground(x, z + 0.5, map) - ground(x, z - 0.5, map),
    );
  }
  update(b: Battle) {
    if (this.field !== b) {
      this.field = b;
      this.next = this.marks.instanceCount = 0;
      this.feet = new WeakMap();
      this.fade.value = b.plan.weather === 'Whiteout' ? 4.2 : b.plan.weather === 'Snowfall' ? 8 : 13;
      this.last = -1;
    }
    if (this.last === b.time || b.state !== 'fight') return;
    this.last = this.time.value = b.time;
    const start = this.next;
    for (const s of b.squads) for (const p of s.men) this.step(p, 1, b.map);
    for (const m of b.mobs) this.step(m, strains[m.kind].scale, b.map);
    if (start === this.next) return;
    this.marks.instanceCount = Math.min(capacity, this.next);
    for (const a of [this.place, this.basis, this.slope]) {
      const offset = start % capacity,
        n = this.next - start;
      a.clearUpdateRanges();
      // At high speed a marching army can stamp several laps between
      // draws. The last lap has already overwritten every earlier print.
      if (n >= capacity) a.addUpdateRange(0, a.array.length);
      else {
        a.addUpdateRange(offset * a.itemSize, Math.min(n, capacity - offset) * a.itemSize);
        if (n + offset > capacity) a.addUpdateRange(0, (n + offset - capacity) * a.itemSize);
      }
      a.needsUpdate = true;
    }
  }
}
