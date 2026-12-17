import { pointAt } from './engineering';
import { roofScale, structureHeight, size as buildingSize } from './building-fire';
import { radius as rotRadius, severeRot } from './pyres';
import { Scars } from './field-marks';
import { Plumes } from './plumes';
import { flashPoint, torchTip } from './orchard/sockets';
import { BrokenIce } from './broken-ice';
import { cellSize } from './conditions';
import { Weather } from './weather';
import { Tracks } from './tracks';
import * as T from 'three';
import { Battle, Effect, STEP } from './battle';
import { Setting } from './terrain';
import { clamp, ground, randomStream } from './world';
import { Aftermath } from './aftermath';
import { heightAt } from './flight';
import { Light } from './light';

// One instanced billboard draw per blending mode. Coordinates stay in world space.
class Cloud {
  private geo = new T.InstancedBufferGeometry();
  private centers: T.InstancedBufferAttribute;
  private tails: T.InstancedBufferAttribute;
  private styles: T.InstancedBufferAttribute;
  private colors: T.InstancedBufferAttribute;
  readonly mesh: T.Mesh;
  constructor(scene: T.Scene, add: boolean, n: number) {
    const quad = new T.PlaneGeometry(1, 1);
    this.geo.setIndex(quad.index);
    this.geo.setAttribute('position', quad.getAttribute('position'));
    const addAttr = (name: string, dim: number) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(n * dim), dim);
      this.geo.setAttribute(name, a);
      return a.setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    };
    this.centers = addAttr('centerPos', 3);
    this.tails = addAttr('tailPos', 3);
    this.styles = addAttr('style', 4);
    this.colors = addAttr('tint', 3);
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: `
        attribute vec3 centerPos, tailPos;
        attribute vec4 style;
        attribute vec3 tint;
        varying vec2 vLocal;
        varying vec4 vTint;
        varying float shape;
        void main(){
          vLocal=position.xy*2.;
          vTint=vec4(tint,style.z);
          shape=style.w;
          vec4 p=viewMatrix*vec4(centerPos,1.);
          if(shape>=4. && shape<6.){
            // Widen each world-space segment across its projection. Travel
            // towards the camera naturally foreshortens this strip.
            vec3 dir=mat3(viewMatrix)*(centerPos-tailPos);
            vec2 across=vec2(-dir.y,dir.x)/max(length(dir.xy),.0001);
            p.xyz+=(position.x-.5)*dir;
            p.xy+=across*(position.y*style.x);
          }else{
            vec2 q=position.xy*style.xy;
            if(shape>=6.){
              float a=shape-6.;
              q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
            }
            p.xy+=q;
          }
          gl_Position=projectionMatrix*p;
        }
      `,
      fragmentShader: `
        varying vec2 vLocal;
        varying vec4 vTint;
        varying float shape;
        void main(){
          // A stepped flame with a white-hot core and a curling, tapered tip.
          if(shape>3.4 && shape<4.){
            vec2 q=floor(vLocal*14.)/14.;
            float h=.5+.5*q.y;
            float bend=sin(h*6.+(shape-3.5)*32.)*h*.34;
            float edge=abs(q.x-bend)/max(.04,(1.-h)*(.68+.82*h));
            if(edge>1.)discard;
            float heat=(1.-edge)*(1.-h);
            vec3 c=mix(vec3(.95,.16,.026),vec3(1.,.62,.055),step(.14,heat));
            c=mix(c,vec3(1.,.94,.49),step(.45,heat));
            gl_FragColor=vec4(c*vTint.rgb,vTint.a*(1.-h*h));
            return;
          }
          float alpha=1.;
          if(shape>=4. && shape<6.){
            float l=vLocal.x*.5+.5;
            if(shape<4.5)alpha=(1.-smoothstep(.18,1.,abs(vLocal.y)))*l*l;
            else alpha=step(abs(vLocal.y),.13+.87*l)*(.25+.75*l);
          }else{
            float r=dot(vLocal,vLocal);
            if(r>1.)discard;
            if(shape<.5)alpha=(1.-r)*(1.-r);
            else if(shape<1.5)alpha=1.-smoothstep(.66,1.,r);
            else if(shape>=6.){
              // Scalloped, stepped smoke. One quad per curl.
              vec2 w=vLocal;
              float lobe=w.x*(w.x*w.x-3.*w.y*w.y);
              float edge=.87-r+lobe*.22+w.x*w.y*.18;
              alpha=floor(6.*smoothstep(0.,.98,edge))/6.;
            }else if(shape>2.5)alpha=floor((1.-r)*5.)*.2;
          }
          gl_FragColor=vec4(vTint.rgb,alpha*vTint.a);
        }
      `,
    });
    this.mesh = new T.Mesh(this.geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = add ? 3 : 2;
    scene.add(this.mesh);
    this.clear();
  }
  clear() {
    this.geo.instanceCount = 0;
  }
  put(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    color: number,
    alpha: number,
    shape = 0,
  ) {
    if (alpha < 0.003 || this.geo.instanceCount >= this.centers.count) return;
    const i = this.geo.instanceCount++;
    this.centers.setXYZ(i, x, y, z);
    this.styles.setXYZW(i, width, height, alpha, shape);
    this.colors.setXYZ(i, (color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255);
  }
  streak(
    x: number,
    y: number,
    z: number,
    tx: number,
    ty: number,
    tz: number,
    width: number,
    color: number,
    alpha: number,
    solid = false,
  ) {
    const i = this.geo.instanceCount;
    this.put(x, y, z, width, 0, color, alpha, solid ? 5 : 4);
    if (i < this.geo.instanceCount) this.tails.setXYZ(i, tx, ty, tz);
  }
  flush() {
    this.mesh.visible = this.geo.instanceCount > 0;
    for (const attr of [this.centers, this.styles, this.colors, this.tails]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, this.geo.instanceCount * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
}
type Puff = {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  life: number;
  start: number;
  type: 'blast' | 'flash' | 'blood' | 'smoke' | 'ember' | 'debris' | 'dirt' | 'brass';
  size: number;
  color: number;
};
const frac = (x: number) => x - Math.floor(x);
export class Effects {
  private plumes: Plumes;
  private scars: Scars;
  private ash: Scars;
  private formingAsh: Scars;
  private stamped = new WeakSet<object>();
  private tracks: Tracks;
  private glow: Cloud;
  private dust: Cloud;
  private water: BrokenIce;
  private rng = randomStream(2828);
  private weather: Weather;
  private particles: Puff[] = [];
  private remains: Aftermath;
  private gore = true;
  private battle?: Battle;
  private eventClock = 0;
  private previousTime = 0;
  private target: T.Vector3;
  constructor(
    scene: T.Scene,
    private light: Light,
  ) {
    this.water = new BrokenIce(scene);
    this.plumes = new Plumes(scene, light);
    this.scars = new Scars(scene, light);
    this.ash = new Scars(scene, light, true);
    this.formingAsh = new Scars(scene, light, true);
    this.target = light.uniforms.cameraTarget.value;
    this.weather = new Weather(scene, light);
    this.tracks = new Tracks(scene);
    this.glow = new Cloud(scene, true, 2800);
    this.dust = new Cloud(scene, false, 8100);
    this.remains = new Aftermath(scene, light);
  }
  private emit(b: Battle, e: Effect) {
    const r = this.rng;
    const y = ground(e.x, e.z, b.map) + (e.lift ?? 0);
    const t = this.eventClock;
    if (e.kind === 'shot') {
      const dx = Math.sin(e.angle!),
        dz = -Math.cos(e.angle!);
      const heavy = !!e.size;
      const start = flashPoint(b, e);
      const { x, z } = start;
      const height = y + start.height;
      this.particles.push({
        type: 'flash',
        x,
        z,
        y: height,
        dx,
        dz,
        dy: 0,
        start: t,
        life: heavy ? 0.155 : 0.08 + r() * 0.044,
        size: heavy ? 1.26 + e.size! * 0.143 : 0.535 + r() * 0.264,
        color: 0xff9a2a,
      });
      for (let i = 0; i < (heavy ? 9 : 3); i++) {
        const plume = (heavy ? 1.48 : 1) * (0.24 + (i % 3) * 0.85 + r() * 0.74);
        const curl = (r() - 0.5) * (heavy ? 2.9 : 1.21);
        this.particles.push({
          type: 'smoke',
          x,
          z,
          y: height,
          dx: dx * plume - dz * curl,
          dy: 0.494 + r() * 0.698,
          dz: dz * plume + dx * curl,
          start: t,
          life: (heavy ? 2.32 : 1.31) + r() * 1.42,
          size: (heavy ? 2.163 : 0.892) + r() * 0.73,
          color: i % 3 === 0 ? 0xb0aca9 : i % 3 === 1 ? 0xfff6e8 : 0xe2ddce,
        });
        if (!heavy && i === 2) continue;
        const spark = 3.9 + r() * 5;
        this.particles.push({
          type: 'ember',
          x,
          z,
          y: height,
          dx: dx * spark + (r() - 0.5) * 4,
          dy: r() * 3 - 0.7,
          dz: dz * spark + (r() - 0.5) * 4,
          start: t,
          life: 0.105 + r() * (heavy ? 0.39 : 0.24),
          size: 0.042 + r() * 0.06,
          color: i % 2 ? 0xff8f21 : 0xffda7c,
        });
      }
    }
    if (e.kind === 'splash' || e.kind === 'bounce' || e.kind === 'burst') {
      const wet = e.kind === 'splash';
      if (!wet) this.scars.add(b, e.x, e.z, e.angle ?? 0, e.size ?? 1, e.kind === 'bounce');
      for (let i = 0; i < (e.kind === 'burst' ? 16 : 9); i++) {
        const angle = (e.angle ?? 0) + (r() - 0.5) * 3.6,
          run = 1 + r() * 5;
        this.particles.push({
          type: 'debris',
          x: e.x,
          z: e.z,
          y: y + 0.21,
          dx: Math.sin(angle) * run,
          dz: -Math.cos(angle) * run,
          dy: r() * 4 + 1.6,
          start: t,
          life: 0.28 + r() * 0.48,
          size: 0.1 + r() * 0.19,
          color: wet ? (i % 2 ? 0xeaf8ff : 0x7db1d7) : i % 2 ? 0x76543e : 0x51393b,
        });
      }
    }
    if (e.kind === 'burst') {
      this.particles.push({
        type: 'blast',
        x: e.x,
        z: e.z,
        y: y + 0.83,
        dx: 0,
        dy: 0,
        dz: 0,
        start: t,
        life: 0.49,
        size: Math.min(3.93, 1.61 + (e.size ?? 1) * 0.833),
        color: 0xffbb52,
      });
      for (let i = 0; i < 19; i++) {
        const a = i * 2.399 + e.x,
          speed = 3 + r() * 6;
        this.particles.push({
          type: 'ember',
          x: e.x,
          z: e.z,
          y: y + 0.31,
          dx: Math.cos(a) * speed,
          dz: Math.sin(a) * speed,
          dy: 2 + r() * 5,
          start: t,
          life: 0.216 + r() * 0.653,
          size: 0.042 + r() * 0.07,
          color: i % 2 ? 0xffd374 : 0xf48d2d,
        });
      }
      for (let i = 0; i < 12; i++) {
        const a = i * 2.399 + e.z,
          column = i % 3 === 0,
          spread = column ? 0.85 : 2 + r() * 1.75;
        this.particles.push({
          type: 'smoke',
          x: e.x,
          z: e.z,
          y: y + 0.54,
          dx: Math.sin(a) * spread,
          dy: column ? 2.15 + r() * 0.85 : 0.6 + r() * 1.1,
          dz: Math.cos(a) * spread,
          start: t,
          life: (column ? 3.25 : 1.85) + r() * 1.42,
          size: (column ? 1.8 : 1.27) + r() * 1.1,
          color: column ? 0x4a4140 : i % 2 ? 0xbeac91 : 0x847263,
        });
      }
    }
    if (e.kind === 'miss') {
      const hard = e.obstacleY !== undefined;
      for (let i = 0; i < 4; i++)
        this.particles.push({
          type: hard ? 'ember' : 'dirt',
          x: e.x,
          z: e.z,
          y: e.obstacleY ?? y + 0.12,
          dx: (r() - 0.5) * 3,
          dy: 1.7 + r() * 1.7,
          dz: (r() - 0.5) * 3,
          start: t,
          life: 0.24 + r() * 0.22,
          size: 0.09 + r() * 0.14,
          color: hard ? (i % 2 ? 0xffdc83 : 0xf49036) : i === 0 ? 0x705545 : 0xe4dccc,
        });
    }
    if (e.kind === 'hit' || e.kind === 'break' || e.kind === 'fall' || e.kind === 'crush') {
      const broken = e.kind === 'break',
        splatter = this.gore && !broken;
      const crush = e.kind === 'crush';
      const angle = e.angle ?? r() * Math.PI * 2;
      const fall = e.kind === 'fall';
      const count = broken
        ? 19
        : !splatter
          ? 2
          : crush
            ? 10 + Math.floor(4 * r())
            : fall
              ? 5
              : 3 + Math.floor(3 * r());
      const fan = !splatter ? 2.72 : crush ? 2.8 + 2 * r() : fall ? 1.2 + 2.7 * r() : 0.48 + 1.07 * r();
      const launch = !splatter ? 1.27 : crush ? 0.65 + 0.6 * r() : fall ? 0.7 + 0.53 * r() : 1.1 + 0.39 * r();
      for (let i = 0; i < count; i++) {
        const spread = angle + (r() - 0.5) * (broken ? 6.28 : i === 0 ? 0.35 : fan);
        const run = (0.3 + r() * 0.83) * (crush ? 7 : fall ? 2.7 : 3.84);
        const fine = splatter && i > 0 && r() < 0.45;
        this.particles.push({
          type: broken ? 'debris' : splatter ? 'blood' : 'dirt',
          x: e.x,
          z: e.z,
          y: y + (broken ? 0.69 : launch),
          dx: Math.sin(spread) * run,
          dz: -Math.cos(spread) * run,
          dy: r() * (crush ? 5.26 : fine ? 3.86 : 2.97) - 0.6,
          start: t,
          life: broken || !splatter ? 0.39 + r() * 0.43 : 0.77 + r() * 0.47,
          size: fine
            ? 0.044 + 0.049 * r()
            : 0.078 + r() * (broken ? 0.34 : crush ? 0.19 : fall ? 0.125 : 0.09),
          color: !splatter ? 0x92644b : fine ? 0xad2130 : r() < 0.5 ? 0x75101c : 0x4e1521,
        });
      }
    }
    if (e.kind === 'rally') {
      for (let i = 0; i < 28; i++)
        this.particles.push({
          type: 'brass',
          x: e.x + Math.sin((i * 6.28) / 28) * 4,
          y: y + 0.5,
          z: e.z + Math.cos((i * 6.28) / 28) * 3,
          dx: 0,
          dy: r() + 1.5,
          dz: 0,
          start: t,
          life: 0.7 + r(),
          size: 0.15 + r() * 0.15,
          color: 0xffc360,
        });
    }
  }
  // Small windblown sparks, short streaks and carbon flakes share the
  // existing particle buffers. No per-ember simulation or gameplay RNG.
  private cinders(x: number, y: number, z: number, t: number, wind: number, fade: number, close: boolean) {
    for (let i = 0; i < (close ? 23 : 7); i++) {
      const seed = i * 7.781 + x * 1.7 + z * 0.9;
      const life = frac(t * (0.48 + (i % 5) * 0.127) + seed);
      const ash = i % 5 === 0;
      const swirl = seed + 4.8 * life;
      const reach = 0.38 + life * (0.22 + (i % 4) * 0.103);
      const u = x + Math.sin(swirl) * reach + wind * life * life * 2.2;
      const v = z + Math.cos(swirl) * reach;
      const h = y + 0.19 + life * (1.3 + (i % 6) * 0.58) * (1.4 - 0.43 * life);
      const size = (close ? 0.053 : 0.127) * (1.1 + 0.37 * Math.sin(seed + 18 * life));
      const a = (1 - life * life) * fade;
      if (ash) this.dust.put(u, h, v, size * 1.4, size * 2, 0x392922, 0.77 * a, 2);
      else {
        const tint = life < 0.28 ? 0xffed99 : life < 0.67 ? 0xffac28 : 0xff5211;
        this.dust.put(u, h, v, size, size * 1.45, tint, a, 2);
        this.glow.put(u, h, v, size * 4, size * 4, tint, 0.56 * a);
        if (close && i % 3 === 1)
          this.glow.streak(
            u,
            h,
            v,
            u - wind * life * 0.126,
            h - 0.14,
            v + 0.037,
            size * 0.64,
            tint,
            0.92 * a,
          );
      }
    }
  }
  private fire(
    x: number,
    y: number,
    z: number,
    size: number,
    t: number,
    night: number,
    wind: number,
    fade = 1,
  ) {
    const flame = this.glow;
    const gust = 0.84 + 0.13 * Math.sin(t * 11 + x) + 0.1 * Math.sin(t * 17 + z);
    size *= gust * fade;
    flame.put(x, y, z, size * 1.71, size * 1.41, 0xff6b15, 0.074 + 0.07 * night);
    flame.put(x, y - 0.19, z, size * 0.72, size * 0.65, 0xff781c, 0.16);
    for (let i = 0; i < 10; i++) {
      const p = frac(t * (0.87 + 0.1 * (i % 3)) + i * 0.168 + z);
      const h = 0.17 + Math.sin(7.41 * i + t * 0.35) * 0.24;
      const u = x + Math.sin(4 * i + t * 0.9) * 0.47 * (1 - p) + wind * p * p * 0.67;
      const v = z + Math.cos(i * 5.2) * 0.49 * (1 - p);
      const w = (0.1 + 0.43 * (1 - p)) * gust * fade;
      const yy = y - 0.52 + p * (1.48 + h) * gust * fade;
      if (i < 6) {
        const wave = Math.sin(t * 9 + i * 4 + x);
        const length = (0.93 + 0.29 * wave + 0.24 * Math.sin(t * 14 + z + i)) * gust * fade;
        this.dust.put(
          x + Math.sin(i * 4.1) * 0.39 + wind * length * 0.09,
          y - 0.5 + length * 0.5,
          z + Math.cos(i * 3.4) * 0.34,
          (0.44 + 0.11 * wave) * fade, length, 0xffffff, 0.91 * fade, 3.7 + wave * 0.18,
        );
      }
      this.plumes.cloud.put(
        u,
        yy,
        v,
        w * 0.52,
        w * (0.92 + 0.25 * gust),
        w * 0.51,
        i + p * 1.86,
        p < 0.32 ? 0xffbc32 : p < 0.65 ? 0xff6711 : 0xb72e11,
        0.68 * (1 - p * p) * fade,
        1,
      );
      flame.put(u, yy, v, w, w * 1.92, i % 2 === 0 ? 0xff9a22 : 0xf77519, 0.21 * (1 - p), 3);
      if (p < 0.46) flame.put(u, yy + 0.1, v, w * 0.55, w * 1.44, 0xffdc45, 0.31, 1);
      const ash = frac(i * 0.17 + t * 0.44 + x);
      flame.put(
        u + wind * ash * ash * 2.65,
        y + 0.23 + ash * 3.52,
        v,
        0.08,
        0.13,
        0xffb427,
        (1 - ash) * fade,
        2,
      );
    }
    for (let i = 0; i < 7; i++) {
      const p = frac(i / 7 + t * 0.24 + 0.23 * x);
      this.dust.put(
        x + wind * p * p * 5.3 + Math.sin(i + t * 1.46) * p * 0.4,
        y + 0.95 + p * 3.6,
        z + Math.sin(i * 4.72 + t) * 0.39,
        1.2 + p * 1.9,
        1.27 + p * 1.92,
        p < 0.32 ? 0x54423d : p < 0.65 ? 0x7e7773 : 0xb5aca1,
        0.37 * (1 - p) * Math.sqrt(fade),
        6 + i + 1.6 * p,
      );
    }
  }
  update(b: Battle, setting: Setting, t: number, night: number, dt: number, gore: boolean, pixel: number) {
    this.gore = gore;
    if (this.battle !== b) {
      this.particles = [];
      this.scars.reset();
      this.ash.reset();
      this.stamped = new WeakSet();
      this.battle = b;
      this.previousTime = b.time;
    }
    this.remains.begin(b);
    this.tracks.update(b);
    const now = b.time + b.fraction * STEP;
    // Follow simulation time through pause, slow motion and fast forward.
    this.eventClock += b.state === 'fight' ? Math.max(0, now - this.previousTime) : dt;
    this.previousTime = now;
    this.light.flares.reset(this.target, this.light.uniforms.viewWidth.value);
    this.plumes.clear();
    const wind = b.duty?.air.wind ?? 0.68;
    const close = pixel < 0.091;
    this.glow.clear();
    this.dust.clear();
    this.water.update(b.ice, now, night);
    for (const e of b.effects) this.emit(b, e);
    // Bound live particles even for several simultaneous volleys. New
    // flashes take priority over lingering smoke in an overloaded frame.
    if (this.particles.length > 8192) this.particles.splice(0, this.particles.length - 8192);
    // Short, foreshortened trails in world space. All points depth-test against
    // the scenery and share the existing two instanced draws with smoke.
    for (const shots of [b.projectiles, b.incoming])
      for (const shot of shots) {
        const dx = shot.end.x - shot.from.x,
          dz = shot.end.z - shot.from.z;
        const length = Math.max(1, Math.hypot(dx, dz));
        const head = Math.min(1, shot.t + (b.fraction * STEP) / shot.duration);
        const u = head - Math.min((shot.size ? 3.1 : 1.743) / length, 0.29, head);
        const x = shot.from.x + dx * head,
          z = shot.from.z + dz * head,
          y = heightAt(shot, head);
        const tx = shot.from.x + dx * u,
          tz = shot.from.z + dz * u,
          ty = heightAt(shot, u);
        if (shot.size) {
          const width = clamp(pixel * 2.77, 0.161, 0.435);
          this.dust.streak(x, y, z, tx, ty, tz, width * 0.86, 0xa29e95, 0.5);
          this.plumes.chips.put(x, y, z, width * 0.667, width * 0.667, width * 0.667, head * 19, 0x27252a);
          this.dust.put(x, y + width * 0.36, z, width * 0.313, width * 0.19, 0x898482, 0.86, 2);
        } else {
          const width = clamp(pixel * 1.38, 0.029, 0.166);
          const curse = 'cursed' in shot && shot.cursed;
          this.glow.streak(
            x,
            y,
            z,
            tx,
            ty,
            tz,
            curse ? width * 1.6 : width,
            curse ? 0xde60ff : 0xffd694,
            0.51,
          );
          this.dust.put(x, y, z, width * 1.4, width * 1.4, curse ? 0xf2b2ff : 0xffebad, 0.96, 1);
        }
      }
    for (const { from, due } of b.restless) {
      const remaining = due - b.time;
      const y = ground(from.x, from.z, b.map) + 0.29;
      const growth = clamp(1 - remaining / 3, 0, 1);
      this.glow.put(from.x, y, from.z, 2.3, 2.3, 0x70ec9a, growth * 0.44);
      for (let i = 0; i < 3; i++) {
        const angle = i * 2.094 + from.id + t * 2.9;
        this.dust.put(
          from.x + 0.38 * Math.sin(angle),
          y + growth * (0.7 + 0.48 * Math.sin(t * 3 + from.id + i)),
          from.z + Math.cos(angle) * 0.35,
          0.13,
          0.16,
          0xa3ffab,
          0.86,
          2,
        );
      }
    }
    let keep = 0;
    for (const p of this.particles) {
      const a = this.eventClock - p.start;
      const f = a / p.life;
      if (f >= 1 || (!gore && p.type === 'blood')) continue;
      this.particles[keep++] = p;
      const x = p.x + p.dx * a,
        y = p.y + p.dy * a,
        z = p.z + p.dz * a;
      switch (p.type) {
        case 'flash': {
          const w = p.size * (1 - f * 0.56),
            strength = (1 - f) * (1 - f);
          this.light.flares.add(x, y, z, strength * p.size * 1.21);
          this.glow.put(x, y, z, 2.25 * w, 1.67 * w, p.color, 0.203 * strength);
          if (close)
            for (let k = 0; k < (w > 1 ? 7 : 4); k++) {
              const u = k * 2.399 + p.x;
              const j = w * (0.26 + 0.292 * Math.sin(u * 3.37) ** 2);
              const side = Math.cos(u) * w * 0.161;
              this.glow.streak(
                x + p.dx * j - side * p.dz,
                y + Math.sin(u) * w * 0.176,
                z + p.dz * j + side * p.dx,
                x,
                y,
                z,
                w * 0.11,
                k % 2 ? 0xff8f16 : 0xffdd88,
                1 - f,
                true,
              );
            }
          this.glow.streak(
            p.x,
            p.y,
            p.z,
            x + p.dx * w * 1.13,
            y + 0.051,
            z + p.dz * w * 1.13,
            w * 0.368,
            0xffab3d,
            0.76 * (1 - f),
            true,
          );
          this.glow.put(p.x, p.y, p.z, w * 0.419, w * 0.33, 0xffe9b0, 0.81 * (1 - f), 1);
          break;
        }
        case 'blood': {
          if (y - a * a * 7.9 > b.surface.level(x, z) + 0.035) {
            const prev = Math.max(0, a - Math.min(0.104, 0.028 + p.size * 0.34));
            this.dust.streak(
              x,
              y - a * a * 7.9,
              z,
              p.x + p.dx * prev,
              p.y + p.dy * prev - prev * prev * 7.9,
              p.z + p.dz * prev,
              p.size,
              p.color,
              0.96,
              true,
            );
          } else {
            // Convert each landed particle once. The smallest flecks fade
            // in the air instead of spending a ground instance.
            if (p.size >= 0.115) this.remains.splash(b, x, z, p.size, Math.atan2(p.dx, -p.dz));
            keep--;
          }
          break;
        }
        case 'blast':
          this.light.flares.add(x, y, z, p.size * 1.078 * (1 - f) ** 3);
          this.plumes.explosion(x, y, z, a, p.size);
          this.glow.put(x, y, z, p.size * 2.24, p.size * 2.24, 0xff7519, 0.52 * (1 - f) ** 2);
          this.glow.put(x, y, z, p.size * 0.73, p.size * 0.73, 0xffd16d, 1 - f);
          this.glow.put(x, y, z, p.size * 0.37, p.size * 0.37, 0xffeede, 0.98 * (1 - f), 1);
          break;
        case 'smoke': {
          const jet = 1 - 1 / (1 + 3.24 * a);
          const size = p.size * (0.147 + jet * 0.814 + f * 0.94);
          const twist = p.size * 7.12 + f * 2.41;
          const roll = jet * size * 0.12;
          const px = p.x + p.dx * jet + wind * a * jet * (0.7 + 0.52 * f) + roll * Math.sin(twist),
            pz = p.z + p.dz * jet + 0.162 * a + roll * Math.cos(twist);
          const opacity = (0.538 - night * 0.14) * (1 - f) ** 1.42;
          if (close) this.plumes.curl(px, y, pz, size, opacity, twist, p.color);
          this.dust.put(px, y, pz, size * 1.31, size, p.color, opacity * (close ? 0.376 : 1), 6 + twist);
          break;
        }
        case 'ember': {
          const prev = Math.max(0, a - 0.044);
          this.glow.streak(
            x,
            y - 7 * a * a,
            z,
            p.x + p.dx * prev,
            p.y + p.dy * prev - 7 * prev * prev,
            p.z + p.dz * prev,
            p.size,
            p.color,
            0.83 * (1 - f),
            true,
          );
          break;
        }
        case 'brass':
          this.glow.put(x, y, z, p.size, p.size * 1.32, p.color, 1 - f, 2);
          break;
        case 'debris':
          if (close) {
            const w = p.size * (1 - f * 0.53);
            this.plumes.chips.put(
              x,
              y - a * a * 7.2,
              z,
              w * 0.68,
              w * 0.88,
              w * 0.52,
              p.x + f * 7.26,
              p.color,
            );
            break;
          }
        // Fall through to the cheaper flecks in the overhead view.
        case 'dirt':
          this.dust.put(x, y - a * a * 7.2, z, p.size, p.size * 0.81, p.color, 1 - f * 0.66, 2);
      }
    }
    this.particles.length = keep;
    const clock = b.state === 'fight' ? this.eventClock : t;
    this.ash.cool(now);
    this.formingAsh.cool(now);
    this.formingAsh.reset();
    for (const a of b.pyres.ash) {
      const { x, z } = a;
      if (!this.stamped.has(a)) {
        this.ash.add(b, x, z, a.angle, 1.04, false, a.time);
        this.stamped.add(a);
      }
      const age = now - a.time;
      if (age >= 12) continue;
      const y = ground(x, z, b.map) + 0.1;
      const fade = (1 - age / 12) ** 2 * (0.73 + 0.24 * Math.cos(x * 4 + clock * 6.2));
      this.glow.put(x, y, z, 1.75, 0.74, 0xff430a, 0.34 * fade);
      for (let i = 0; i < 5; i++) {
        const u = x + Math.cos(i * 7.43 + z) * 0.54,
          v = z + Math.sin(i * 13.51 + x) * 0.51;
        this.glow.put(u, ground(u, v, b.map) + 0.12, v, 0.13, 0.085, 0xff8214, fade, 2);
      }
      this.dust.put(
        x + wind * age * 0.13,
        y + 0.34 + age * 0.21,
        z,
        1 + age * 0.13,
        0.7 + age * 0.23,
        0x918882,
        0.19 * fade,
        6 + age,
      );
    }
    for (const { bearer: p } of b.pyres.sites) {
      if (!p || p.hp <= 0) continue;
      const tip = torchTip(p, now);
      const y = ground(p.x, p.z, b.map) + (p.lift ?? 0) + tip.height;
      const flicker = 0.82 + 0.14 * Math.sin(clock * 20 + p.x) + 0.08 * Math.sin(clock * 33 + p.z);
      this.glow.put(tip.x, y, tip.z, 1.16 * flicker, 1.28 * flicker, 0xff7111, 0.49);
      this.glow.put(tip.x, y + 0.07, tip.z, 0.25, 0.46 * flicker, 0xffd84c, 0.84, 3);
    }
    for (const [t, start] of b.pyres.buildings.burning) {
      const y = ground(t.x, t.z, b.map);
      const progress = b.pyres.buildings.progress(t, now);
      const height = structureHeight(t) * roofScale(progress);
      const { w, d } = buildingSize(t);
      const strength = Math.min(1, 0.25 + (now - start) / 2);
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 4;
        const radius = i < 8 ? 1.05 : 0.48;
        const { x, z } = pointAt(t, Math.sin(angle) * w * radius, Math.cos(angle) * d * radius);
        const level = i < 8 ? 0.33 + (i % 3) * 0.16 : 0.96;
        this.fire(x, y + height * level, z, 5, clock + i, night, wind, strength);
      }
      this.cinders(t.x, y + height, t.z, clock, wind, strength, close);
    }
    for (const [t, end] of b.pyres.buildings.ashes) {
      const age = now - end;
      const { w, d } = buildingSize(t);
      if (!this.stamped.has(t)) {
        for (let i = -Math.floor(w); i <= w; i += 1.45)
          for (let j = -Math.floor(d); j <= d; j += 1.45) {
            const { x, z } = pointAt(t, i, j);
            this.ash.add(b, x, z, i * 3 + j, 2, false, end);
          }
        this.stamped.add(t);
      }
      if (age >= 12) continue;
      const fade = 1 - age / 12;
      for (let i = 0; i < 14; i++) {
        const { x, z } = pointAt(t, w * Math.sin(i * 21), d * Math.cos(i * 8));
        const y = ground(x, z, b.map) + .13;
        this.glow.put(x, y, z, 1.22, .51, 0xff5720, fade * (.49 + .23 * Math.cos(clock * 6 + i)));
        if (i < 5 && age < 3) this.fire(x, y, z, 2, clock + i, night, wind, 1 - age / 3);
        const p = frac(i / 14 + age * .34);
        this.dust.put(x + wind*p*p*4, y+p*3, z, 1.6+p, 1.6+p, 0x494443, fade*(1-p)*.43, 6+i);
      }
    }
    let burningCount = 0;
    for (const m of b.mobs) {
      if (!m.burning || m.health <= 0 ||
          Math.hypot(m.x - this.target.x, m.z - this.target.z) > this.light.uniforms.viewWidth.value + 5) continue;
      const y = ground(m.x, m.z, b.map) + (m.lift ?? 0) + 1.03;
      if (burningCount++ < 12) this.fire(m.x, y, m.z, 1.3, clock + m.id, night, wind, .73);
      else this.glow.put(m.x, y, m.z, 1.16, 2.18, 0xff6410, .88, 3);
    }
    let emberBudget = close ? 13 : 23;
    for (const site of b.pyres.sites) {
      const { x, z, phase } = site;
      if (site.toss) {
        const { start, end, from, to } = site.toss;
        const t = clamp((now - start) / (end - start), 0, 1);
        const w = clamp(pixel * 2.6, 0.14, 0.44);
        const turn = t * 9.42;
        for (let i = 0; i < 9; i++) {
          const f = t - 0.021 * i;
          if (f < 0) break;
          const u = from.x + (to.x - from.x) * f,
            v = from.z + (to.z - from.z) * f;
          const height = from.y + (to.y - from.y) * f + 10.6 * f * (1 - f);
          if (i === 0) {
            this.dust.streak(
              u,
              height,
              v,
              u - 0.85 * Math.sin(turn),
              height - 0.85 * Math.cos(turn),
              v - 0.32 * Math.sin(turn),
              w * 0.7,
              0x402319,
              1,
              true,
            );
            this.dust.put(u, height, v, w * 2.1, w * 3.1, 0xff7e11, 1, 3);
            this.glow.put(u, height, v, 2.15, 2.15, 0xff5e0d, 0.77);
            this.light.flares.add(u, height, v, 0.72);
          }
          this.glow.put(u, height, v, w * 1.6, w * 2, i < 3 ? 0xffed90 : 0xff6411, 1 - i / 9, 3);
        }
      }
      if (b.fieldSecured && phase !== 'burning') continue;
      if (phase !== 'burning') {
        if (site.empty) continue;
        const active = phase === 'active',
          lethal = active && site.core >= severeRot;
        const tint = lethal ? 0xab32ff : active ? 0x1cf6b7 : site.frozen ? 0x60ceff : 0x6fff3a;
        const size = clamp(4 * pixel, 0.26, 0.68);
        const speed = active ? 0.5 : 0.29;
        const count = Math.min(site.lights.length, (active ? 8 : 5) + Math.floor(site.strength * 8));
        for (let i = 0; i < count; i++) {
          const body = site.lights[i];
          if (body.stirring) continue;
          const f = frac(clock * speed + i * 0.618),
            a = i * 2.4 + clock * 0.61;
          const r = (0.26 + 0.16 * (i % 6)) * (1 - f * 0.53);
          const u = body.x + Math.cos(a) * r,
            v = body.z + Math.sin(a) * r;
          const h = b.surface.level(u, v) + 0.25 + f * 1.02;
          const glow = Math.sin(f * Math.PI) * (active ? 0.84 : 0.52 + 0.21 * site.strength);
          const color = lethal && (body.x - x) ** 2 + (body.z - z) ** 2 > rotRadius ** 2 ? 0x59ffc0 : tint;
          // A saturated centre keeps the warning legible over snow and pale grass.
          this.dust.put(u, h, v, size * 1.5, size * 1.9, color, Math.min(1, glow * 1.4), 3);
          this.glow.put(u, h, v, size * 5, size * 4, color, glow * 0.38);
          this.glow.put(u, h, v, size * 0.62, size * 0.97, 0xeeffde, glow * 0.94, 3);
        }
        if (site.mark) {
          const p = site.mark.target;
          const h = b.surface.level(p.x, p.z) + ('patient' in p ? 0.44 : 1.76);
          const wave = 0.68 + 0.27 * Math.sin(clock * 5);
          this.dust.put(p.x, h + 0.4, p.z, size * 2, size * 2.8, 0x910adc, wave);
          this.glow.put(p.x, h, p.z, 2.1, 2.55, 0xcc54ff, wave * 0.52);
          this.glow.put(p.x, h + 0.4, p.z, 0.39, 0.71, 0xffb4ff, wave, 3);
        }
        continue;
      }
      if (!site.fire) continue;
      let brightest = site.fire.origin;
      let flames = 0,
        fade = 0;
      for (const h of site.fire.cells.values()) {
        if (h.until <= now) continue;
        const age = now - h.since;
        const left = h.until - now;
        const f = Math.min(1, 0.21 + age * 1.55, left / 3.8);
        if (h.bed && !h.ash) {
          const bed = h.bed;
          if (now > bed.time - 4.1) this.formingAsh.add(b, bed.x, bed.z, bed.angle, 1.04, false, bed.time);
        }
        if (f > fade) {
          brightest = h;
          fade = f;
        }
        const height = b.surface.level(h.x, h.z);
        if (
          emberBudget &&
          Math.hypot(h.x - this.target.x, h.z - this.target.z) < 1.3 * this.light.uniforms.viewWidth.value + 6
        ) {
          this.cinders(h.x, height, h.z, clock, wind, f, close);
          if (h.bed && left < 3.2) {
            // A few light flakes lift off the crumbling surface.
            for (let i = 0; i < 12; i++) {
              const t = frac(clock * 0.78 + i * 0.371 + h.x);
              const u = h.x + Math.sin(i * 4.7) * 0.46 + wind * t * t * 1.42;
              const v = h.z + Math.cos(i * 2.3 + t) * 0.55;
              const a = Math.sin(t * Math.PI) * Math.sin(left * Math.PI / 3.2);
              this.dust.put(u, height + 0.1 + t * 1.32, v, 0.058, 0.037, i % 3 ? 0xc4bbb0 : 0x39302e, a, 2);
            }
          }
          emberBudget--;
        }
        if (flames++ < 12) this.fire(h.x, height + 0.63, h.z, 2.3, clock + h.x * 0.7 + h.z, night, wind, f);
        else this.glow.put(h.x, height + 0.32, h.z, 1.9, 1.35, 0xff660e, f * 0.62);
      }
      if (fade)
        this.light.flares.add(
          brightest.x,
          b.surface.level(brightest.x, brightest.z) + 1,
          brightest.z,
          fade * (1.29 + 0.27 * Math.sin(clock * 13)),
        );
    }
    const rubble = [...b.ruins];
    const burned = (x: number, z: number) =>
      rubble.some(f => Math.abs(x - f.x) <= f.w + 0.5 && Math.abs(z - f.z) <= f.d + 0.5);
    for (const g of setting.windows) {
      if (rubble.length && burned(g.x, g.z)) continue;
      if (g.fire) this.fire(g.x, g.y, g.z, g.size, clock, night, wind);
      else this.glow.put(g.x, g.y, g.z, g.size * 1.52, g.size * 1.4, 0xff8f28, 0.11 + night * 0.26);
    }
    if (b.sortie.marked) {
      const { x, z } = b.sortie.target;
      this.glow.put(
        x - 0.3,
        ground(x, z, b.map) + 2.12,
        z + 0.33,
        5.1,
        5.1,
        0xffbe41,
        0.42 + 0.06 * Math.sin(t * 4),
      );
    }
    for (const w of b.c.works)
      if (w.kind === 'beacon') this.fire(w.x, ground(w.x, w.z, b.map) + 1.92, w.z, 6.6, clock, night, wind);
    for (const [x, y, z] of setting.smoke) {
      if (rubble.length && burned(x, z)) continue;
      for (let j = 0; j < 16; j++) {
        const p = frac(clock * 0.125 + j * 0.0625 + x);
        this.dust.put(
          x + wind * p * p * 12,
          y + p * 7,
          z + Math.sin(clock * 0.71 + j * 2.84) * 0.34,
          1.32 + p * 3.5,
          1.5 + p * 3.2,
          0x9d989b,
          0.37 * (1 - p),
        );
      }
    }
    const fog = b.plan.weather === 'Freezing fog' || b.plan.weather === 'Morning mist';
    const storm = b.plan.weather === 'Whiteout';
    this.weather.update(b.plan.weather, pixel);
    const air = b.duty?.air;
    if (air) {
      for (const k of air.haze) {
        const x = air.left + ((k % air.width) + 0.5) * cellSize,
          z = air.front + (Math.floor(k / air.width) + 0.5) * cellSize;
        const d = Math.min(1, air.smoke[k]);
        const wave = 0.44 * Math.sin(t * 1.65 + k);
        this.dust.put(
          x + wave,
          b.surface.level(x, z) + 1.86 + wave,
          z - wave,
          3.85 + d,
          2.18 + d,
          0xdadcd6,
          d * 0.26,
        );
      }
    }
    // Wrap sparse moving cloud banks in world space over the entire front.
    const wrap = (u: number, target: number) => target + (frac((u - target) / 440 + 0.5) - 0.5) * 440;
    for (let i = 0; i < (fog || storm ? 575 : 285); i++) {
      const x = wrap(i * 271.87 + t * (storm ? 7.1 : 1.58) + (i % 9) * 0.14 * t, this.target.x);
      const z = wrap(i * 191.17 + t * 0.25 + Math.sin(i + t * 0.45) * 1.5, this.target.z);
      this.dust.put(
        x,
        ground(x, z, b.map) + 1 + (i % 4) * 0.78,
        z,
        18 + (i % 10),
        3 + (i % 5),
        0xe4e8e6,
        0.025 + night * 0.036 + (fog ? 0.098 : storm ? 0.064 : 0),
      );
    }
    this.plumes.submit();
    this.dust.flush();
    this.glow.flush();
    this.remains.update(b, gore);
  }
}
