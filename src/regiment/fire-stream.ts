import * as T from 'three';

// One instance per source. Particle ages are staggered around a continuous
// cycle, independent of frame rate, camera position and other fires going out.
const vertexShader = `
attribute vec4 source;
attribute vec3 state;
uniform float wind, pixel;
varying vec2 uvLocal;
varying vec4 tint;
varying float kind, age, curl, blue;
float hash(float x) { return fract(sin(x)*4375.37); }
void main() {
  float i = float(gl_VertexID / 4);
  // Offset the exposure clock per source so neighbouring fires do not beat in unison.
  float clock = state.x;
  blue = state.z;
  float offset = hash(dot(source.xz,vec2(3.17,9.32)));
  float time = floor((clock+offset)*14.)/14.;
  float seed = i * 13.17;
  curl = time * 8. + seed + offset*6.28;
  float r = hash(seed + 2.1);
  float speed = hash(seed + 6.8);
  float strength = state.y;
  float scale = source.w * (.32 + .68 * strength);
  float phase = fract(i * .618034);
  float heat = .92 + .14*sin(time*7.+r*3.) + .09*sin(time*13.+r);
  vec3 p = source.xyz;
  vec2 size;
  uvLocal = position.xy * 2.;
  // Draw smoke first, then fire, then sparks.
  if (i < 5.) {
    kind = 0.;
    age = fract(time*(.27 + .11*speed) + phase);
    float f = age * age;
    p += vec3(wind*f*4.8 + .43*sin(time*1.3+i), .65+age*4.5, .5*cos(i*4.2+age*3.))*scale;
    size = vec2(1.05,1.2)*scale*(1.+age*1.9);
    tint = vec4(mix(vec3(.19,.145,.12), vec3(.65,.62,.58), age),
                .43*strength*smoothstep(0.,.22,age)*(1.-age));
    if(blue>.5)tint=vec4(.18,.55,1.,tint.a*.35);
  } else if (i < 35.) {
    kind = 1.;
    age = fract(time*(.96 + .68*speed) + phase);
    // Overlapping short cycles keep the fuel lit between taller bursts.
    bool low = i >= 29.;
    float plume = low ? i-29. : floor((i-5.)/4.);
    float angle = plume*2.4;
    float radius = .53*sqrt(plume/5.);
    float rise = age*(low ? .42 : 1.12 + .95*r)*heat;
    float twist = sin(time*6. - rise*4. + angle);
    vec2 base = vec2(cos(angle),sin(angle))*radius;
    vec2 drift = vec2(wind*.29,0.)*rise*rise + vec2(twist, cos(time*5.+angle))*(.052+.17*age);
    p += vec3(base.x+drift.x, (low ? -.06 : .1)+rise, base.y+drift.y)*scale;
    float width = (low ? .86 : .48+.22*r)*(1.-.83*age);
    size = vec2(width,width*(1.35+.65*speed))*scale;
    tint = vec4(1.,.85,.24,strength*smoothstep(0.,.10,age)*(1.-smoothstep(.43,1.,age)));
  } else {
    kind = 2.;
    time=floor((clock+offset)*24.)/24.;
    age = fract(time*(.38+.52*speed)+phase);
    float swirl = seed + 5.*age;
    p += vec3(.54*sin(swirl) + wind*age*age*2.6, .33+age*(1.8+2.6*r), .61*cos(swirl))*scale;
    size = vec2(1.,1.2+speed*2.1)*max((.064-.033*age)*scale,1.65*pixel);
    tint = vec4(1.,.84-.58*age,.13,strength*smoothstep(0.,.08,age)*(1.-age*age));
    if(blue>.5)tint.rgb=vec3(.25,.94,1.);
  }
  vec4 view = viewMatrix * vec4(p,1.);
  view.xy += position.xy * size;
  gl_Position = projectionMatrix * view;
}`;
const fragmentShader = `
varying vec2 uvLocal;
varying vec4 tint;
varying float kind, age, curl, blue;
void main() {
  vec2 q = uvLocal;
  float r = dot(q,q);
  if (kind<1.5 && r>1.) discard;
  if(kind<.5) {
    float edge = 1.-r+.19*q.x*(q.x*q.x-3.*q.y*q.y);
    gl_FragColor = vec4(tint.rgb,tint.a*smoothstep(0.,.88,edge));
  } else if(kind<1.5) {
    // Shear and pinch the rising lobes so their tips break into wisps.
    q=floor(q*12.+.5)/12.;
    float h = .5+.5*q.y;
    float bend = .4*sin(6.5*h-curl) + .12*sin(12.*h-curl*.67);
    float side = (q.x + h*bend) / max(.18, .87-.67*h*h);
    float edge = side*side + q.y*q.y;
    if (edge > 1.) discard;
    // Pinch off a bright tip and leave a jagged copper border.
    if(age>.43 && age<.68 && abs(h-.72)<.054 && abs(side)>.08)discard;
    float heat = floor(5.*(1.-age-.36*edge-.19*q.y))/5.;
    vec3 c = mix(vec3(.84,.12,.02),vec3(1.,.46,.035),smoothstep(.02,.43,heat));
    c = mix(c,vec3(1.,.96,.57),smoothstep(.42,.93,heat));
    if(edge>.77)c=vec3(.87,.19,.036);
    if(heat>.71)c=vec3(1.,.986,.73);
    if(blue>.5) {
      c=mix(vec3(.08,.19,.94),vec3(.08,.87,1.),smoothstep(.02,.48,heat));
      c=mix(c,vec3(.84,1.,1.),smoothstep(.46,.92,heat));
      if(edge>.77)c=vec3(.22,.44,1.);
    }
    gl_FragColor = vec4(c,tint.a*(edge>.77?.68:.96));
  } else gl_FragColor = tint;
}`;

export class FireStream {
  private readonly uniforms = { wind: { value: 0 }, pixel: { value: 0 } };
  private readonly mesh = new T.Mesh(new T.InstancedBufferGeometry(), new T.ShaderMaterial({
    uniforms: this.uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false,
  }));
  private count = 0;
  private sources!: T.InstancedBufferAttribute;
  private states!: T.InstancedBufferAttribute;
  constructor(scene: T.Scene) {
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2.5;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.allocate(64);
  }
  private allocate(n: number) {
    const geometry = new T.InstancedBufferGeometry();
    const positions = [], indices = [];
    for (let i = 0; i < 48; i++) {
      const a = i * 4;
      positions.push(-.5,-.5,0, .5,-.5,0, .5,.5,0, -.5,.5,0);
      indices.push(a,a+1,a+2,a,a+2,a+3);
    }
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    const grow = (name: string, dim: number, old?: T.InstancedBufferAttribute) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(n * dim), dim);
      if (old) a.array.set(old.array);
      a.setUsage(T.DynamicDrawUsage);
      geometry.setAttribute(name, a);
      return a;
    };
    this.sources = grow('source', 4, this.sources);
    this.states = grow('state', 3, this.states);
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
  }
  begin(wind: number, pixel: number) {
    this.count = 0;
    this.uniforms.wind.value = wind;
    this.uniforms.pixel.value = pixel;
  }
  emit(x: number, y: number, z: number, scale: number, clock: number, fade: number, blue = false) {
    if (fade <= 0) return;
    if (this.count === this.sources.count) this.allocate(this.count * 2);
    this.sources.setXYZW(this.count, x, y, z, scale);
    this.states.setXYZ(this.count++, clock, fade, Number(blue));
  }
  flush() {
    this.mesh.visible = this.count > 0;
    this.mesh.geometry.instanceCount = this.count;
    for (const a of [this.sources, this.states]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * a.itemSize);
      a.needsUpdate = true;
    }
  }
}
