import * as T from 'three';
import { ground, water } from './world';
import type { Light } from './light';
import type { Battle } from './battle';

// Quantise in the local ground plane so droplets never rotate to face the
// camera. The same quad describes a torn patch of earth or a darkening stain.
export function marks(light: Light, capacity: number, blood: boolean, ash = false) {
  const material = new T.ShaderMaterial({
    uniforms: blood || ash ? { ...light.uniforms, stainClock: { value: 0 } } : light.uniforms,
    transparent: ash,
    depthWrite: !ash,
    defines: blood ? { BLOOD: 1 } : ash ? { ASH: 1 } : {},
    vertexShader: `
    varying vec2 point;
    varying float seed;
    varying vec4 shadowCoord;
    #ifdef ASH
      attribute float burnout;
      uniform float stainClock;
      varying float cooling;
    #endif
    #ifdef BLOOD
      attribute vec2 stainTime;
      uniform float stainClock;
      varying vec2 ageing;
    #endif
    uniform mat4 regimentMatrix;
    void main(){
      vec3 pos=position;
      #ifdef ASH
        cooling=stainClock-burnout;
        pos.xz*=smoothstep(-4.1,-.15,cooling);
      #endif
      #ifdef BLOOD
        float age=max(0.,stainClock-stainTime.x);
        float spread=clamp(age/stainTime.y,0.,1.);
        // Impact droplets land immediately. A pool creeps out from the body,
        // stays fresh through the next exchanges, then slowly darkens.
        bool pool=stainTime.y>1.;
        ageing=vec2(pool?smoothstep(24.,105.,age):smoothstep(.65,13.,age),spread);
        pos.xz*=vec2(.16,.12)+vec2(.84,.88)*(1.-pow(vec2(1.-spread),pool?vec2(1.36,1.18):vec2(2.6,1.75)));
      #endif
      vec4 p=instanceMatrix*vec4(pos,1.);
      seed=fract(dot(instanceMatrix[3].xz,vec2(.81912,.3879)));
      point=position.xz;
      shadowCoord=regimentMatrix*p;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `
    #ifdef BLOOD
      varying vec2 ageing;
    #endif
    #ifdef ASH
      varying float cooling;
    #endif
    uniform float night;
    uniform sampler2D regimentShadows;
    varying vec2 point;
    varying float seed;
    varying vec4 shadowCoord;
    float hash(vec2 v){
      vec3 a=fract(v.xyx*vec3(.103,.105,.096));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    void main(){
      vec2 p=floor(point*28.)/28.;
      float grain=hash(p*28.+seed);
      float large=hash(floor(p*5.2)+seed);
      float n=grain*.35+large*.65;
      vec3 color;
      #ifdef BLOOD
        p.y+=.11;
        float side=seed<.5?-1.:1.;
        float lobe=fract(seed*13.7);
        float radius=length(p*vec2(1.06+.29*seed,.83));
        vec2 satellite=p-vec2(side*(.18+.21*lobe),-.16-.23*ageing.y);
        radius=min(radius,length(satellite*vec2(1.42,1.13))+.17+.19*(1.-lobe));
        float outline=.29+n*(.19+.123*lobe);
        float vein=abs(p.x+.078*sin(7.*p.y+seed*51.)) + abs(p.y+.51)*.13;
        float rim=min(radius-outline, max(vein-.081-.047*n,-p.y-.34-.71*ageing.y));
        float trail=-p.y;
        float splash=abs(p.x+.125*sin(8.*trail+seed*33.));
        float chance=1.-smoothstep(.01,.69,rim);
        if(rim>0.&&grain>.098*chance&&!(trail>0.&&splash<(.14+.39*lobe)*trail+.093&&grain<.26*(1.-trail*.74))) discard;
        color=mix(vec3(.285,.056,.089),vec3(.535,.078,.102),smoothstep(-.22,.09,rim));
        color+=vec3(.123,.022,.01)*(n-.4);

        if(rim>-.036)color=vec3(.265,.036,.085);
        else if(rim<-.21)color=vec3(.38,.033,.082);
        else color=vec3(.67,.057,.091);
        if(p.y>.075 && rim<-.04 && rim>-.11 && large>.38)color=vec3(.94,.185,.15);
        color+=vec3(.078,.011,.008)*(1.-ageing.x);
        if(grain>.924&&large>.48)color+=vec3(.21,.112,.098)*(1.-ageing.x);
        color=mix(color,color*vec3(.49,.65,.56)+vec3(.037,.021,.007),ageing.x);
      #elif defined(ASH)
        // Powdery centre, broken charcoal crust and a thin scorched rim.
        vec2 bed=p*vec2(1.15+.23*seed,.89);
        bed.x+=.12*sin(7.*p.y+seed*24.);
        float lobe=length(bed-vec2(.23*sin(seed*32.),.52))+.21;
        float r=min(length(bed),lobe)+.36*n+.09*hash(floor(p*9.)-seed);
        if(r>1.08||(r>.83&&grain>.19))discard;
        float soot=smoothstep(.47,.92,r+.14*(large-.5));
        float powder=floor(n*6.)/6.;
        color=mix(vec3(.23,.20,.17),vec3(.48,.445,.39),powder);
        color=mix(color,vec3(.104,.077,.065)+grain*.064,soot);
        if(grain<.14&&large>.34)color*=.76;
        if(grain>.91&&r<.74)color+=vec3(.076,.068,.053);
      #else
        float r=length(p)+n*.34;
        if(r>1.02||r>.83&&grain>.19)discard;
        color=r>.76?vec3(.58,.421,.232):r>.58?vec3(.286,.197,.129):vec3(.184,.129,.099);
        color+=vec3(.163,.103,.072)*(large+grain-.62);
      #endif
      vec3 s=shadowCoord.xyz*.5+.5;
      if(min(s.x,s.y)>0.&&max(s.x,s.y)<1.&&s.z>texture2D(regimentShadows,s.xy).x+.00026)color*=.74;
      color*=mix(vec3(1.),vec3(.55,.57,.76),night);
      #ifdef ASH
        float hot=1.-smoothstep(0.,3.+9.*large,max(0.,cooling));
        float pulse=.85+.15*sin(5.*cooling+large*31.);
        float ember=step(.68,grain*.65+large*.35)*hot*pulse*(1.-soot);
        color=mix(color*.43,color,1.-hot);
        color+=vec3(1.2,.19+.36*grain*hot,.034)*ember;
        gl_FragColor=vec4(color,(.47+.34*hot)*(1.-smoothstep(.57,1.04,r)));
      #else
        gl_FragColor=vec4(color,1.);
      #endif
    }`,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const geo = new T.PlaneGeometry(2.28, 2.84).rotateX(-Math.PI * 0.5);
  const mesh = new T.InstancedMesh(geo, material, capacity);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return mesh;
}
const pose = new T.Object3D();
export class Scars {
  mesh: T.InstancedMesh;
  next = 0;
  private burnout?: T.InstancedBufferAttribute;
  constructor(
    scene: T.Scene,
    light: Light,
    private ash = false,
  ) {
    this.mesh = marks(light, ash ? 768 : 384, false, ash);
    if (ash) {
      this.burnout = new T.InstancedBufferAttribute(new Float32Array(this.mesh.instanceMatrix.count), 1);
      this.mesh.geometry.setAttribute('burnout', this.burnout.setUsage(T.DynamicDrawUsage));
    }
    scene.add(this.mesh);
  }
  cool(now: number) {
    (this.mesh.material as T.ShaderMaterial).uniforms.stainClock.value = now;
  }
  reset() {
    this.next = this.mesh.count = 0;
  }
  add(b: Battle, x: number, z: number, angle: number, radius: number, bounce: boolean, burnout = 0) {
    if (water(x, z, b.map) || b.ice?.open(x, z)) return;
    const h = ground(x, z, b.map),
      r = 0.55;
    const pitch = Math.atan2(ground(x, z - r, b.map) - ground(x, z + r, b.map), 2 * r);
    const roll = Math.atan2(ground(x + r, z, b.map) - ground(x - r, z, b.map), 2 * r);
    pose.rotation.set(pitch, -angle, roll, 'ZXY');
    pose.position.set(x, h + (this.ash ? 0.061 : 0.033), z);
    const span = Math.min(1.68, 0.51 + radius * 0.59);
    pose.scale.set(bounce ? 0.254 : span, 1, bounce ? 0.562 : span * 1.06);
    pose.updateMatrix();
    this.mesh.setMatrixAt(this.next, pose.matrix);
    if (this.burnout) {
      this.burnout.setX(this.next, burnout);
      this.burnout.needsUpdate = true;
    }
    this.next = (this.next + 1) % this.mesh.instanceMatrix.count;
    this.mesh.count = Math.min(this.mesh.count + 1, this.mesh.instanceMatrix.count);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
