import * as T from 'three';
import type { Light } from './light';
import { illumination } from './battle-light';

// A shared pool of low-poly puffs, chips and burning fragments. Each has a
// world-space centre and three radii. Facet shading follows the sun when
// orbiting, and nearby flashes illuminate the lower half of the plume.
class Fragments {
  private geo = new T.InstancedBufferGeometry();
  private centre: T.InstancedBufferAttribute;
  private radii: T.InstancedBufferAttribute;
  private paint: T.InstancedBufferAttribute;
  private mesh: T.Mesh;
  constructor(scene: T.Scene, light: Light, opaque: boolean, capacity: number) {
    const source = opaque ? new T.OctahedronGeometry(1) : new T.IcosahedronGeometry(1, 0);
    this.geo.setAttribute('position', source.getAttribute('position'));
    this.geo.setAttribute('normal', source.getAttribute('normal'));
    const stream = (name: string) => {
      const attr = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4);
      attr.setUsage(T.DynamicDrawUsage);
      this.geo.setAttribute(name, attr);
      return attr;
    };
    this.centre = stream('centre');
    this.radii = stream('radii');
    this.paint = stream('paint');
    const material = new T.ShaderMaterial({
      uniforms: light.uniforms,
      transparent: !opaque,
      depthWrite: opaque,
      vertexShader: `
        attribute vec4 centre,radii,paint;
        uniform float night;
        varying vec4 colour;
        ${illumination}
        void main(){
          float c=cos(centre.w),s=sin(centre.w),a=cos(centre.w*1.731),b=sin(centre.w*1.731);
          vec3 p=position;
          vec3 n=normal;
          mat2 tilt=mat2(a,b,-b,a);
          mat2 spin=mat2(c,s,-s,c);
          p.xy=tilt*p.xy;
          p.yz=spin*p.yz;
          n.xy=tilt*n.xy;
          n.yz=spin*n.yz;
          vec3 at=centre.xyz+p*radii.xyz;
          float sun=dot(n,vec3(-.59,.746,-.31));
          float facet=.91+.125*sun+.091*p.y;
          vec3 shade=paint.rgb*facet*mix(vec3(.975,.975,.989),vec3(.49,.485,.559),night);
          if(lit>0)shade+=reflectedLight(at,n)*.56;
          colour=vec4(mix(shade,paint.rgb,radii.w),paint.a);
          gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
        }`,
      fragmentShader: `
        varying vec4 colour;
        void main(){gl_FragColor=vec4(floor(colour.rgb*24.+.5)/24.,colour.a);}
      `,
    });
    this.mesh = new T.Mesh(this.geo, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = opaque ? 0 : 2;
    scene.add(this.mesh);
    this.reset();
  }
  reset() {
    this.geo.instanceCount = 0;
  }
  put(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    spin: number,
    c: number,
    alpha = 1,
    emission = 0,
  ) {
    if (this.geo.instanceCount >= this.centre.count || alpha < 0.02 || w <= 0) return;
    const k = this.geo.instanceCount++;
    this.centre.setXYZW(k, x, y, z, spin);
    this.radii.setXYZW(k, w, h, d, emission);
    this.paint.setXYZW(k, (c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, alpha);
  }
  submit() {
    const n = this.geo.instanceCount;
    this.mesh.visible = n > 0;
    if (n)
      for (const a of [this.centre, this.radii, this.paint]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, 4 * n);
        a.needsUpdate = true;
      }
  }
}
export class Plumes {
  readonly cloud: Fragments;
  readonly chips: Fragments;
  constructor(scene: T.Scene, light: Light) {
    this.cloud = new Fragments(scene, light, false, 4300);
    this.chips = new Fragments(scene, light, true, 2800);
  }
  clear() {
    this.cloud.reset();
    this.chips.reset();
  }
  submit() {
    this.cloud.submit();
    this.chips.submit();
  }
  curl(x: number, y: number, z: number, span: number, alpha: number, turn: number, color: number) {
    this.cloud.put(x, y, z, span * 0.5, span * 0.431, span * 0.513, turn, color, alpha * 0.76);
    const dx = 0.224 * Math.cos(turn),
      dz = 0.215 * Math.sin(turn);
    this.cloud.put(
      x + span * dx,
      y + span * 0.237,
      z + span * dz,
      span * 0.297,
      span * 0.318,
      span * 0.321,
      -turn,
      0xfff8e8,
      alpha * 0.57,
    );
    this.cloud.put(
      x - span * dz,
      y - span * 0.113,
      z + span * dx,
      span * 0.346,
      span * 0.284,
      span * 0.375,
      0.71 + turn,
      color,
      alpha * 0.63,
    );
  }
  explosion(x: number, y: number, z: number, age: number, span: number) {
    const life = Math.min(1, age / 0.49);
    // A low ring outruns the hot core, then breaks into scallops of dust.
    const front = span * (0.32 + 1.24 * (1 - (1 - life) ** 2.6));
    for (let j = 0; j < 14; j++) {
      const a = j * (Math.PI / 7) + z,
        r = front * (1 + 0.075 * Math.cos(5 * a)),
        w = span * (0.12 + 0.33 * life);
      this.cloud.put(
        x + r * Math.cos(a),
        y - 0.64 + life * 0.36,
        z + r * Math.sin(a),
        w,
        w * 0.41,
        w * 1.2,
        a + life * 0.58,
        j % 3 ? 0xb39169 : 0x987958,
        0.67 * (1 - life) ** 1.5,
      );
    }
    const scale = span * (0.12 + 0.48 * (1 - (1 - life) ** 3));
    for (let i = 0; i < 12; i++) {
      const a = i * 2.399 + x;
      const w = scale * (1 - life) * (0.413 + (i % 4) * 0.137);
      const u = x + scale * Math.cos(a),
        v = z + scale * Math.sin(a);
      const h = y + scale * (i % 3) * 0.41 + age * (3 + (i % 4));
      const c = life < 0.18 ? 0xfff4c1 : life < 0.43 ? 0xffac39 : life < 0.74 ? 0xe46021 : 0x914025;
      this.cloud.put(u, h, v, w, w * 1.19, w, a + life, c, 1 - life, 1);
      this.cloud.put(
        u,
        y + scale * 0.09,
        v,
        w * 1.4,
        w * 0.664,
        w * 1.2,
        a - life,
        0x96775c,
        0.65 - life * 0.6,
      );
      if (life < 0.67)
        this.chips.put(
          u,
          h,
          v,
          w * 0.156,
          w * 0.201,
          w * 0.157,
          a - life,
          life < 0.31 ? 0xffffcc : 0xffae31,
          1,
          1,
        );
    }
  }
}
