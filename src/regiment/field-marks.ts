import * as T from 'three';
import { ground, water } from './world';
import type { Light } from './light';
import type { Battle } from './battle';

// Quantise in the local ground plane so droplets never rotate to face the
// camera. The same quad describes a torn patch of earth or a darkening stain.
export function marks(light: Light, capacity: number, blood: boolean) {
  const material = new T.ShaderMaterial({
    uniforms: light.uniforms,
    defines: blood ? { BLOOD: 1 } : {},
    vertexShader: `
    varying vec2 point;
    varying float seed;
    varying vec4 shadowCoord;
    uniform mat4 regimentMatrix;
    void main(){
      vec4 p=instanceMatrix*vec4(position,1.);
      seed=fract(dot(instanceMatrix[3].xz,vec2(.81912,.3879)));
      point=position.xz;
      shadowCoord=regimentMatrix*p;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `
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
        float radius=length(p*vec2(1.1+.26*seed,.86));
        float outline=.31+n*.242;
        float rim=radius-outline;
        float trail=-p.y;
        float splash=abs(p.x+.125*sin(8.*trail+seed*33.));
        float chance=1.-smoothstep(.01,.69,rim);
        if(rim>0.&&grain>.098*chance&&!(trail>0.&&splash<.35*trail+.093&&grain<.26*(1.-trail*.74))) discard;
        color=mix(vec3(.285,.056,.089),vec3(.535,.078,.102),smoothstep(-.22,.09,rim));
        color+=vec3(.123,.022,.01)*(n-.4);
        if(grain>.957&&large>.52)color+=vec3(.19,.097,.081);
      #else
        float r=length(p)+n*.34;
        if(r>1.02||r>.83&&grain>.19)discard;
        color=r>.76?vec3(.58,.421,.232):r>.58?vec3(.286,.197,.129):vec3(.184,.129,.099);
        color+=vec3(.163,.103,.072)*(large+grain-.62);
      #endif
      vec3 s=shadowCoord.xyz*.5+.5;
      if(min(s.x,s.y)>0.&&max(s.x,s.y)<1.&&s.z>texture2D(regimentShadows,s.xy).x+.00026)color*=.74;
      gl_FragColor=vec4(color*mix(vec3(1.),vec3(.55,.57,.76),night),1.);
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
  constructor(scene: T.Scene, light: Light) {
    this.mesh = marks(light, 384, false);
    scene.add(this.mesh);
  }
  reset() {
    this.next = this.mesh.count = 0;
  }
  add(b: Battle, x: number, z: number, angle: number, radius: number, bounce: boolean) {
    if (water(x, z, b.map) || b.ice?.open(x, z)) return;
    const h = ground(x, z, b.map),
      r = 0.55;
    const pitch = Math.atan2(ground(x, z - r, b.map) - ground(x, z + r, b.map), 2 * r);
    const roll = Math.atan2(ground(x + r, z, b.map) - ground(x - r, z, b.map), 2 * r);
    pose.rotation.set(pitch, -angle, roll, 'ZXY');
    pose.position.set(x, h + 0.033, z);
    const span = Math.min(1.68, 0.51 + radius * 0.59);
    pose.scale.set(bounce ? 0.254 : span, 1, bounce ? 0.562 : span * 1.06);
    pose.updateMatrix();
    this.mesh.setMatrixAt(this.next, pose.matrix);
    this.next = (this.next + 1) % this.mesh.instanceMatrix.count;
    this.mesh.count = Math.min(this.mesh.count + 1, this.mesh.instanceMatrix.count);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
