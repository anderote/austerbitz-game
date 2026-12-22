import { fieldAir } from '../field-hours';
import { dutyFigure, dutyTable, type Activity } from './duties';
import { illumination } from '../battle-light';
import * as T from 'three';
import { Joint, mounted, infantryman, makeFigure, attendant, saddleStaff, type Figure } from './figures';
import { forKit, poseTable, period, footfall, gallopStart, clash, hitStart } from './poses';
import { fallFrame } from './poses';
import { grassShader } from './land';
import { reducedFigure, type Detail } from './levels';
import { kit } from '../people';
import type { Light } from '../light';
import { dyes, markCloth, issue, type Uniform } from './wardrobe';

const vertex = `
attribute vec3 color;
attribute float tag;
#ifdef DRESSED
attribute vec4 place;
attribute vec4 state;
attribute vec4 uniformData;
attribute vec3 travel;
varying float faction;
varying vec4 charPose;
attribute float fabric;
${dyes}
uniform sampler2D skeleton;
uniform float clock;
uniform float fieldWind;
mat4 sampleBone(int bone,float pose){
  ivec2 uv=ivec2(bone*4,int(pose));
  mat4 b=mat4(texelFetch(skeleton,uv,0),texelFetch(skeleton,uv+ivec2(1,0),0),texelFetch(skeleton,uv+ivec2(2,0),0),texelFetch(skeleton,uv+ivec2(3,0),0));
  #ifdef BLENDED
  float fraction=fract(pose);
  if(fraction>.001){
    uv.y++;
    #ifdef MOUNTED
    if (uv.y == ${period + footfall}) uv.y = ${period};
    if (uv.y == ${gallopStart + footfall}) uv.y = ${gallopStart};
    #endif
    mat4 nextPose=mat4(texelFetch(skeleton,uv,0),texelFetch(skeleton,uv+ivec2(1,0),0),texelFetch(skeleton,uv+ivec2(2,0),0),texelFetch(skeleton,uv+ivec2(3,0),0));
    b=b*(1.-fraction)+nextPose*fraction;
  }
  #endif
  return b;
}
#endif
uniform mat4 sunMatrix;
varying vec3 paint;
varying vec3 normalW;
varying vec3 at;
varying vec3 sh;
varying float detail;
void main(){
  vec3 p=position;
  vec3 c=color;
  vec3 n=normal;
  detail=tag;
  #ifdef DRESSED
    #ifdef LEGACY
      if(tag==6.)c=vec3(.115,.24,.49);
      if(tag==7.)c=vec3(.85,.14,.1);

    #else
      if(uniformData.w>=0.) tailor(p,c,tag,fabric,uniformData);
      else if((fabric>10.&&fabric<20.)||fabric>=30.) p=vec3(0.);
      if(fabric==23.||fabric==10.||fabric==28.)detail=40.;
      // Marching feet and galloping mounts can move independently of
      // a timed upper-body action. Both use the same baked skeleton.
      bool legs=travel.x>0.&&((tag>=${Joint.LeftThigh}.&&tag<=${Joint.RightFoot}.)||
        tag==${Joint.Root}.||(tag>=${Joint.Tail}.&&tag<=${Joint.OffHindShin}.));
      float pose=legs?travel.x:state.x;
      mat4 b=sampleBone(int(tag),pose);
      #ifdef MOUNTED
      if(!legs && travel.x>0.){
        // Ride through the wind-up and recovery, following the saddle
        // even at full arm extension. Root is bone zero.
        mat4 saddle=sampleBone(0,travel.x);
        b[3].y+=saddle[3].y+1.6*(saddle[1].y-1.);
        const float secondCut=${gallopStart+footfall}.;
        if((pose>=${clash}. && pose<${hitStart}.) || pose>=secondCut){
          float t=(pose-(pose>=secondCut?secondCut:${clash}.))/${footfall-1}.;
          float cut=smoothstep(0.,.16,t)*(1.-smoothstep(.71,1.,t));
          if(cut<1.) b=sampleBone(int(tag),travel.x)*(1.-cut)+b*cut;
        }
      }
      #endif
      if(tag==${Joint.Cloth}. && state.z>=0. && state.z<.5){
        // Pin the hoist. Project crosswind into the bearer's frame and
        // delay folds toward the fly, including the embroidered layers.
        float span=abs(p.x);
        // Keep phase continuous even late in a battle. Changing wind can
        // change the drape, never the multiplier on elapsed time.
        float breeze=.52*clock+dot(place.xz,vec2(.038,.055));
        float gust=fieldWind*(.80+.10*sin(breeze-.46*span));
        float flow=-gust*sin(place.w);
        float tension=min(1.,.48*abs(gust)+.32*abs(flow));
        float wave=1.42*clock-2.65*span+.48*p.y+.27*sin(breeze);
        float fold=.063*sin(wave)+.014*sin(1.53*wave+.4);
        float yaw=.28*flow*sign(p.x)+fold;
        mat2 bend=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
        p.xz=bend*p.xz;
        p.y+=span*(.028*sin(.73*wave)-(.13-.075*tension)*span);
        n.x+=sign(p.x)*span*.18*cos(wave)*n.z;
        n.xz=bend*n.xz;
      }
      p=(b*vec4(p,1.)).xyz;
      n=mat3(b)*vec3(n.x,n.y/max(.01,dot(b[1].xyz,b[1].xyz)),n.z);
      if(legs&&abs(travel.y)>.01){
        float a=travel.y;
        mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
        p.xz=turn*p.xz;n.xz=turn*n.xz;
      }
    #endif
    faction=travel.z;
    float down=state.z;
    // Keep the grain attached to the uncompressed body as it settles.
    float burn=down<0.?max(0.,-travel.x):0.;
    charPose=vec4(p+vec3(place.x,0.,place.z),burn);
    if(down<0.){
      float settled=smoothstep(.57,1.,-down);
      float grey=dot(c,vec3(.28,.58,.14));
      c=mix(c,vec3(grey*.51)+vec3(.18,.16,.129),.73*settled);
      p.y=mix(p.y,.055,smoothstep(.42,.98,burn));
      bool backward=pose>=${fallFrame(14, 0)}. && pose<=${fallFrame(14, 1)}.;
      p.y+=travel.y*((backward?-p.z:p.z)+.84);
    }
    if(down>0.){
      float a=down*1.568;
      p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;
      p.y+=.199*down;
      n.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*n.yz;
      c*=1.-.31*down;
    }
    mat2 dir=mat2(cos(place.w),sin(place.w),-sin(place.w),cos(place.w));
    p.xz=dir*p.xz; n.xz=dir*n.xz;
    p=p*state.y+place.xyz;
    c*=state.w;
  #endif
  at=(modelMatrix*vec4(p,1.)).xyz;
  normalW=mat3(modelMatrix)*n;
  paint=c;
  sh=(sunMatrix*vec4(at,1.)).xyz*.5+.5;
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`;
// The visible silhouette and its cast shadow crumble along the same edge.
const charring = `
#ifdef DRESSED
varying vec4 charPose;
vec3 burnPattern(){
  vec3 q=floor(charPose.xyz*24.);
  vec3 tile=floor(q/4.);
  float coarse=fract(52.982*fract(dot(tile,vec3(.06711,.0373,.005837))));
  float fine=fract(52.982*fract(dot(q,vec3(.06711,.0373,.005837))));
  float age=charPose.w-(coarse*.24+fine*.14);
  if(age>.615) discard;
  return vec3(age,coarse,fine);
}
#endif
`;
const fragment = `
${charring}
uniform vec3 sun;
uniform vec3 focus;
uniform sampler2D shade;
uniform float span;
uniform float shadowPixels;
uniform float sky;
uniform float inStudio;
#ifdef CAMPAIGN
${fieldAir}
uniform float clock;
uniform float night;
uniform float mist;
uniform vec3 fogColor;
uniform mat4 shadeMatrix;
uniform sampler2D shadeMap;
uniform vec3 lights[18];
${illumination}
#endif
varying vec3 paint;
varying vec3 normalW;
varying vec3 at;
varying vec3 sh;
varying float detail;
float hash(vec2 p) {
 vec3 z=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 z+=dot(z,z.yzx+33.33);
 return fract((z.x+z.y)*z.z);
}
float noise(vec2 p) {
  vec2 q=floor(p),r=fract(p); r=r*r*(3.-2.*r);
  return mix(mix(hash(q),hash(q+vec2(1,0)),r.x),mix(hash(q+vec2(0,1)),hash(q+1.),r.x),r.y);
}
${grassShader}
void main(){
  vec3 base=paint;
  vec3 n=normalize(normalW);
  float incidence=dot(n,sun);
  float sunlit=1.;
  if(min(sh.x,sh.y)>.0 && max(sh.x,sh.y)<1.){
    float z=texture2D(shade,sh.xy).x;
    float bias=(.54+1.74*(1.-abs(incidence)))*span/shadowPixels/360.;
    sunlit=step(sh.z-bias-.000026,z);
  }
  #ifdef FIELD
    base=meadow(at.xz);
  #endif
  #ifdef CAMPAIGN
    vec3 env=(shadeMatrix*vec4(at,1.)).xyz*.5+.5;
    if(min(env.x,env.y)>0.&&max(env.x,env.y)<1.){
      sunlit*=1.-smoothstep(.0011,.002,env.z-texture2D(shadeMap,env.xy).r);
    }
  #endif
  float brightness=max(0.,incidence);
  #ifdef BACKDROP
    base=vec3(.83,.789,.709);
    brightness=.76;
  #endif
  vec3 fill=mix(vec3(.495,.448,.441),vec3(.67,.697,.792),n.y*.5+.5);
  vec3 daylight=vec3(.614,.498,.328);
  float key=floor(brightness*5.+.61)*.2;
  #ifdef DRESSED
    fill+=vec3(.075,.081,.086);
    fill+=.094*max(dot(n,normalize(cameraPosition-focus)),0.);
  #elif !defined(FIELD) && !defined(BACKDROP)
    // Surface grain stays attached to the object as the view turns.
    vec2 uv=abs(n.y)>.64?at.xz:vec2(at.x+at.z,at.y);
    float grain=hash(floor(uv*16.));
    base*=.937+floor(grain*4.)*.039;
    if(detail==11.){
      vec2 leaf=floor(uv*11.)*.09;
      float cluster=noise(leaf*3.4)*.73+grain*.27;
      base*=.56+floor(cluster*6.)*.148;
      base+=smoothstep(.7,.87,cluster)*vec3(.133,.116,.017);
    }
  #endif
  float direct=sunlit*key;
  vec3 value=base*(fill+daylight*direct);
  #ifdef DRESSED
    if(detail==40.){
      float glint=max(dot(n,normalize(sun+normalize(cameraPosition-focus))),0.);
      value+=vec3(.31,.307,.283)*smoothstep(.85,.97,glint)*sunlit;
    }
  #endif
  #ifdef FIELD
    value*=mix(vec3(.781,.761,.703),vec3(1.),sunlit);
  #elif !defined(DRESSED)
    if(detail==2.)value=mix(value,base,.491);
  #endif
  if(sky>0.5){
    vec3 evening=base*(fill*vec3(.688,.73,.895)+vec3(.92,.534,.241)*direct);
    vec3 cloud=base*(fill*vec3(.964,1.03,1.07)+vec3(.234,.239,.223)*key*(.53+.47*sunlit));
    value=sky>1.5?cloud:evening;
  }
  float behind=dot(at-focus,normalize(focus-cameraPosition));
  float haze=smoothstep(14.+span*.21,119.+span*.37,behind)*.51;
  #ifdef CAMPAIGN
    vec3 moon=base*mix(vec3(.34,.335,.47),vec3(.565,.641,.828),n.y*.5+.5);
    value*=mix(vec3(1.),vec3(1.15,.906,.824),amber);
    value=mix(value,moon,night);
    if(night>.03) {
      float fire=0.;
      for(int i=0;i<18;i++){
        vec3 delta=lights[i]-at;
        float f=max(0.,1.-dot(delta,delta)*.022);
        fire+=f*f;
      }
      value+=base*vec3(.83,.44,.18)*night*fire;
    }
    if(lit>0)value+=reflectedLight(at,n)*(.29+base)*(.77+night*.76);
    #ifdef DRESSED
      if(charPose.w>0.){
        vec3 crust=burnPattern();
        float age=crust.x;
        float grain=floor(crust.z*5.)*.2;
        vec3 coal=vec3(.048,.036,.033)+grain*vec3(.105,.084,.072);
        vec3 ash=vec3(.32,.304,.285)+grain*.29;
        vec3 charred=mix(coal,ash,smoothstep(.38,.64,age));
        float seam=1.-smoothstep(.0,.075,abs(age-.32));
        float fleck=step(.81,crust.z)*smoothstep(.04,.26,age)*(1.-smoothstep(.35,.6,age));
        charred+=vec3(1.,.195,.016)*(seam*(.32+.64*grain)+fleck);
        value=mix(value,charred,smoothstep(.0,.16,age));
      }
    #endif
    value=mix(value,fogColor,min(.89,haze+lowMist(at,clock)+mist*.11*smoothstep(0.,34.,focus.z-at.z)));
  #else
  if(inStudio<.5)value=mix(value,sky<.5?vec3(.917,.851,.668):sky<1.5?vec3(.973,.756,.568):vec3(.733,.787,.865),haze);
  #endif
  gl_FragColor=vec4(clamp(value,.024,1.),1.);
}`;

// One nearest-neighbour resolve. Only silhouette breaks and deep seams
// darken, so little white straps survive at company distance.
const ink = `
uniform sampler2D rgb;
uniform sampler2D depth, teams, teamDepth;
uniform float inks;
uniform vec2 pixel;
uniform float strength; uniform float lowView; uniform float focal; uniform float cut; uniform float block;
uniform float width;
uniform float depthScale;
varying vec2 coord;
uniform float nearPlane;
float d(vec2 p){
  float z=texture2D(depth,p).r;
  if(nearPlane<=0.)return z*depthScale;
  float farPlane=nearPlane+depthScale;
  return nearPlane*farPlane/(farPlane-z*depthScale);
}
float edge(vec2 p,float z,float threshold){
  float v=d(p)-z;
  return smoothstep(threshold,threshold*3.4,v);
}
float teamAt(vec2 p){
  float z=texture2D(teamDepth,p).x;
  if(z>=1. || abs(z-texture2D(depth,p).x)>.000002)return 0.;
  return floor(texture2D(teams,p).r*8.+.5);
}
vec3 outline(vec3 color,vec3 unlined,vec2 p,vec2 x,vec2 y){
  if(inks<0.)return color;
  float id=teamAt(p);
  float z=d(p);
  vec2 q=p;
  for(int i=0;i<4;i++){
    vec2 n=p+(i==0?x:i==1?-x:i==2?y:-y);
    float v=d(n);
    if(v<z){z=v;q=n;}
  }
  float nearId=teamAt(q);
  // Keep the depth-tested selection mask even in the quiet view. Remove
  // the generic silhouette too, without losing ink on scenery or buildings.
  if(inks<.5 && id!=2. && nearId!=2.)return max(id,nearId)>.5?unlined:color;
  float clear=smoothstep(.68,.99,min(texture2D(rgb,p).a,texture2D(rgb,q).a));
  if((inks>.5 || nearId==2.) && nearId>.5 && id!=nearId && d(p)-z>.032){
    vec3 ink=nearId<1.5?vec3(.028,.025,.045):nearId<2.5?vec3(1.,.985,.9):
      nearId<3.5?vec3(.19,.55,1.):nearId<4.5?vec3(.91,.19,.15):vec3(.36,.86,.22);
    color=mix(color,ink,clear*(nearId==2.?1.:.86));
  }else if(id>.5){
    color*=1.+.073*clear;
    if(id==2. && (teamAt(p+x)!=id || teamAt(p-x)!=id || teamAt(p+y)!=id || teamAt(p-y)!=id))
      color=mix(color,vec3(.045,.035,.055),clear*.76);
  }
  return color;
}
void main(){
  vec2 p=coord;
  float z=d(p);
  vec3 c=texture2D(rgb,p).rgb;
  vec2 h=vec2(pixel.x,0.),v=vec2(0.,pixel.y);
  float gap=max(.047,pixel.x*width*2.2);
  float mask=max(max(edge(p+h,z,gap),edge(p-h,z,gap)),max(edge(p+v,z,gap),edge(p-v,z,gap)));
  if(p.x>=cut){
    vec2 pitch=pixel*block;
    vec2 uv=(floor(p/pitch)*block+floor(block*.5)+.5)*pixel;
    vec3 col=texture2D(rgb,uv).rgb;
    float here=d(uv);
    vec2 dx=vec2(pitch.x,0.),dy=vec2(0.,pitch.y);
    float separation=max(.14,width*pitch.x*2.4);
    // Reject a continuous depth slope even at grazing angles. Only ink
    // the residual step after extrapolating from the opposite neighbour.
    vec2 a=vec2(d(uv+dx),d(uv+dy))-here;
    vec2 b=vec2(d(uv-dx),d(uv-dy))-here;
    vec2 kink=a+b;
    vec2 jump=min(max(a,b),kink);
    vec2 drop=min(-min(a,b),-kink);
    float outside=smoothstep(separation,separation*3.4,max(jump.x,jump.y));
    float rim=smoothstep(separation,separation*2.4,max(drop.x,drop.y));
    float relief=max(abs(kink.x),abs(kink.y));
    float plain=(1.-smoothstep(.014,.085,relief))*smoothstep(.025,.13,col.g-col.b);
    vec3 nearby=(texture2D(rgb,uv+dx).rgb+texture2D(rgb,uv-dx).rgb+texture2D(rgb,uv+dy).rgb+texture2D(rgb,uv-dy).rgb)*.25;
    col=mix(col,nearby,.72*plain);
    col=mix(col,col*vec3(.88,.99,1.14),plain*.75);
    float air=texture2D(rgb,uv).a;
    float cover=min(min(texture2D(rgb,uv+dx).a,texture2D(rgb,uv-dx).a),min(texture2D(rgb,uv+dy).a,texture2D(rgb,uv-dy).a));
    col=mix(texture2D(rgb,uv).rgb,col,smoothstep(.45,.99,air));
    float luma=dot(col,vec3(.26,.63,.11));
    col=mix(vec3(luma),col,1.18);
    col=col*vec3(1.08,1.06,.98)+vec3(.008,.005,.035);
    col+=(.48-.34*plain)*(floor(luma*8.+.5)/8.-luma);
    col=floor(clamp(col,0.,1.)*18.+.5)/18.;
    vec3 unlined=col;
    col=mix(col,vec3(.085,.095,.145),max(rim*.82,outside*.16)*smoothstep(.65,.99,min(air,cover)));
    float dist=here-focal;
    float haze=smoothstep(6.,min(85.,36.+width*.56),dist);
    vec3 mist=mix(vec3(.86,.81,.71),vec3(.68,.76,.83),smoothstep(.59,.99,uv.y));
    col=mix(col,mist,lowView*haze*.86*texture2D(rgb,uv).a);
    gl_FragColor=vec4(outline(col,mix(unlined,mist,lowView*haze*.86*air),uv,dx,dy),1.);
    return;
  }

  c*=1.-mask*strength*smoothstep(.65,.99,texture2D(rgb,p).a);
  c=outline(c,texture2D(rgb,p).rgb,p,h,v);
  c*=1.-.094*dot(p-.5,p-.5);
  float bayer=fract(floor(gl_FragCoord.x)*.5+floor(gl_FragCoord.y)*.75);
  gl_FragColor=vec4(floor(c*34.+.24+bayer*.61)/34.,1.);
}`;
export class Paint {
  economy = false;
  readonly world = new T.Scene();
  readonly camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 480.1);
  private light = new T.OrthographicCamera(-18, 18, 18, -18, 0.1, 360.1);
  private target = (w: number) =>
    new T.WebGLRenderTarget(w, w, {
      depthTexture: new T.DepthTexture(w, w, T.UnsignedIntType),
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    });
  private shadow = this.target(2048);
  private identities = this.target(1);
  private actors = new T.Scene();
  private result = this.target(1);
  private screen = new T.Scene();
  private ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  readonly u = {
    shade: { value: this.shadow.depthTexture },
    sun: { value: new T.Vector3() },
    sunMatrix: { value: new T.Matrix4() },
    focus: { value: new T.Vector3() },
    span: { value: 36 },
    shadowPixels: {value:2048},
    clock: { value: 0 },
    fieldWind: { value: 0.68 },
    sky: { value: 0 },
    inStudio: { value: 0 },
  };
  resolve = {lowView:{value:0},focal:{value:0},cut:{value:1},block:{value:2},
    depth: { value: this.result.depthTexture },
    teams: { value: this.identities.texture },
    teamDepth: { value: this.identities.depthTexture },
    inks: { value: 1 },
    rgb: { value: this.result.texture },
    pixel: { value: new T.Vector2() },
    strength: { value: 0.245 },
    width: { value: 1 },
    depthScale: { value: 480 },
    nearPlane: { value: 0 },
  };
  readonly render: T.WebGLRenderer;
  private casters = new T.Scene();
  private objects: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[] = [];
  private depthMaterial = new Map<T.Material, T.ShaderMaterial>();
  private field?: Light;
  private rigs = new Map<Figure | Activity, T.DataTexture>();
  rig(f: Figure, duty?: Activity) {
    let tex = this.rigs.get(duty ?? f);
    if (!tex) {
      const table = duty ? dutyTable(duty) : poseTable(f);
      tex = new T.DataTexture(table.data, Joint.Count * 4, table.count, T.RGBAFormat, T.FloatType);
      tex.needsUpdate = true;
      this.rigs.set(duty ?? f, tex);
    }
    return tex;
  }
  constructor(
    canvas: HTMLCanvasElement,
    shared?: { render: T.WebGLRenderer; world: T.Scene; camera: T.OrthographicCamera; light: Light },
  ) {
    if (shared) {
      this.world = shared.world;
      this.camera = shared.camera;
      this.field = shared.light;
      this.field.uniforms.regimentShadows.value = this.shadow.depthTexture;
      this.field.uniforms.regimentMatrix.value = this.u.sunMatrix.value;
      this.u.focus.value = this.field.uniforms.cameraTarget.value;
    }
    this.render =
      shared?.render ??
      new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.render.info.autoReset = false;
    const quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: this.resolve,
        depthWrite: false,
        depthTest: false,
        vertexShader: 'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: ink,
      }),
    );
    this.screen.add(quad);
  }
  size(w: number, h: number) {
    this.render.setSize(w, h, false);
    this.identities.setSize(w, h);
    this.result.setSize(w, h);
    this.resolve.pixel.value.set(1 / w, 1 / h);
  }
  material(defines: Record<string, number> = {}, bones?: T.DataTexture) {
    return new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
      defines: this.field ? { ...defines, CAMPAIGN: 1 } : defines,
      uniforms: { ...this.field?.uniforms, ...this.u, skeleton: { value: bones ?? null } },
    });
  }
  object(geometry: T.BufferGeometry, mat: T.ShaderMaterial, casts = true) {
    const mesh = new T.Mesh(geometry, mat);
    mesh.frustumCulled = false;
    this.world.add(mesh);
    this.objects.push(mesh);
    // Keep the team channel separate from smoke opacity. Reuse the pose
    // texture and instances, then reject hidden fragments against scene depth.
    if (this.field && mat.defines.DRESSED) {
      const id = new T.Mesh(geometry, new T.ShaderMaterial({
        uniforms: mat.uniforms, defines: mat.defines, side: T.DoubleSide, vertexShader: vertex,
        fragmentShader: `varying float faction;
          void main(){if(faction<.5)discard;gl_FragColor=vec4(faction/8.,0.,0.,1.);}`,
      }));
      id.frustumCulled = false;
      id.userData.source = mesh;
      this.actors.add(id);
    }
    if (casts) {
      let depth = this.depthMaterial.get(mat);
      if (!depth) {
        depth = new T.ShaderMaterial({
          uniforms: mat.uniforms,
          defines: mat.defines,
          side: T.DoubleSide,
          vertexShader: vertex,
          fragmentShader: `${charring}
            void main(){
              #ifdef DRESSED
              if(charPose.w>.615) burnPattern();
              #endif
              gl_FragColor=vec4(1.);
            }`,
        });
        this.depthMaterial.set(mat, depth);
      }
      const caster = new T.Mesh(geometry, depth);
      caster.frustumCulled = false;
      caster.userData.source = mesh;
      this.casters.add(caster);
    }
    return mesh;
  }
  dispose() {
    for (const tex of this.rigs.values()) tex.dispose();
    for (const mat of this.depthMaterial.values()) mat.dispose();
    for (const mesh of this.objects) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    for (const item of this.screen.children) {
      const quad = item as T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
      quad.geometry.dispose();
      quad.material.dispose();
    }
    for (const id of this.actors.children) (id as T.Mesh<T.BufferGeometry,T.ShaderMaterial>).material.dispose();
    this.actors.clear();
    this.identities.dispose();
    this.casters.clear();
    this.shadow.dispose();
    this.result.dispose();
  }
  shadowSize(pixels:number) {
    // The inventory window is typically 500–800 physical pixels wide.
    // Keep full-size maps for the field and large walk-through views.
    const size=pixels>1180?2048:pixels>710?1536:1024;
    if(this.shadow.width===size)return;
    this.shadow.setSize(size,size);
    this.u.shadowPixels.value=size;
  }
  sunlight(time: number, width = this.camera.right * 2) {
    const span = (this.u.span.value = Math.max(7, width * 1.33));
    this.u.clock.value = time;
    const sun = this.u.sun.value;
    if (this.field) sun.set(-0.69, 0.84, -0.33).normalize();
    else sun.set(0.707, this.u.sky.value === 1 ? 0.477 : 1, 0.515).normalize();
    const focus = this.u.focus.value;
    const light = this.light;
    light.left = light.bottom = -span * 0.5;
    light.right = light.top = span * 0.5;
    light.position.copy(focus).addScaledVector(sun, 174);
    light.lookAt(focus);
    light.updateProjectionMatrix();
    light.updateMatrixWorld();
    this.u.sunMatrix.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse);
    for (const caster of this.casters.children) caster.visible = caster.userData.source.visible;
    const prior = this.render.getRenderTarget();
    this.render.setRenderTarget(this.shadow);
    this.render.render(this.casters, light);
    this.render.setRenderTarget(prior);
  }
  draw(time: number) {
    this.render.info.reset();
    const width = this.camera.right * 2;
    this.sunlight(time, width);
    this.finish(this.camera, width, !!this.field);
  }
  // The camp occupies a sub-rectangle of the game's canvas. Resize only
  // the colour/depth buffer and let Three restore the destination viewport.
  camp(camera: T.OrthographicCamera | T.PerspectiveCamera, w: number, h: number, span: number) {
    this.result.setSize(w,h);
    this.resolve.pixel.value.set(1/w,1/h);
    this.resolve.cut.value = 0;
    this.resolve.block.value = w / span > 29 ? 2 : 1;
    this.finish(camera, span, false);
  }
  private finish(camera: T.OrthographicCamera | T.PerspectiveCamera, width: number, teams: boolean) {
    this.resolve.width.value = width;
    this.resolve.depthScale.value = camera.far - camera.near;
    this.resolve.nearPlane.value = camera instanceof T.PerspectiveCamera ? camera.near : 0;
    this.resolve.strength.value = 0.236 * (1 - Math.min(1, width / 96));
    if (!teams) this.resolve.inks.value = -1;
    if (teams) {
      for (const id of this.actors.children) id.visible = id.userData.source.visible;
      this.render.setRenderTarget(this.identities);
      this.render.render(this.actors, this.camera);
    }
    this.render.setRenderTarget(this.result);
    this.render.render(this.world, camera);
    this.render.setRenderTarget(null);
    this.render.render(this.screen, this.ortho);
  }
}
export class Cast {
  private geo = new T.InstancedBufferGeometry();
  private travel: T.InstancedBufferAttribute;
  private pose: T.InstancedBufferAttribute;
  private state: T.InstancedBufferAttribute;
  private dye: T.InstancedBufferAttribute;
  private mesh: T.Mesh;
  private count = 0;
  private infantry: boolean;
  constructor(paint: Paint, f: Figure, capacity = 256, detail: Detail = 'near', duty?: Activity) {
    this.infantry = !duty && infantryman(f);
    const source = duty
      ? dutyFigure(duty)
      : f === 'old'
        ? kit('line')
        : detail === 'near' ||
            f === 'officer' ||
            f === 'rider' ||
            f === 'mountedColour' ||
            saddleStaff(f) ||
            attendant(f) ||
            f === 'colour' || f === 'looseColour'
          ? makeFigure(f)
          : reducedFigure(f, detail);
    const tex = paint.rig(f, duty);
    if (!source.getAttribute('fabric')) markCloth(source, f);
    const mat = paint.material(
      f === 'old'
        ? { DRESSED: 1, LEGACY: 1 }
        : mounted(f)
          ? { DRESSED: 1, MOUNTED: 1, BLENDED: 1 }
          : detail === 'near' || f === 'torch'
          ? { DRESSED: 1, BLENDED: 1 }
          : { DRESSED: 1 },
      tex,
    );
    this.geo.setIndex(source.index);
    for (const [key, a] of Object.entries(source.attributes)) this.geo.setAttribute(key, a);
    const stream = () =>
      new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage);
    this.geo.setAttribute(
      'travel',
      (this.travel = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(
        T.DynamicDrawUsage,
      )),
    );
    this.geo.setAttribute('place', (this.pose = stream()));
    this.geo.setAttribute('state', (this.state = stream()));
    this.geo.setAttribute('uniformData', (this.dye = stream()));
    this.mesh = paint.object(this.geo, mat, detail !== 'far');
  }
  get full() {
    return this.count >= this.pose.count;
  }
  add(
    x: number,
    y: number,
    z: number,
    face: number,
    frame = 0,
    size = 1,
    down = 0,
    tint = 1,
    clothing: Uniform = issue,
    stride = 0,
    turn = 0,
    ink = 0,
  ) {
    if (this.count >= this.pose.count) throw new Error('Formation exceeds the figure batch.');
    const i = this.count++;
    this.pose.setXYZW(i, x, y, z, face);
    this.travel.setXYZ(i, stride, turn, ink);
    this.state.setXYZW(
      i,
      this.infantry && clothing.kit >= 0 ? forKit(frame, clothing.kit & 7) : frame,
      size,
      down,
      tint,
    );
    this.dye.setXYZW(i, clothing.coat, clothing.trim, clothing.flag, clothing.kit);
  }
  flush() {
    this.mesh.visible = this.count > 0;
    this.geo.instanceCount = this.count;
    if (this.count)
      for (const s of [this.pose, this.state, this.dye, this.travel]) {
        s.clearUpdateRanges();
        s.addUpdateRange(0, this.count * s.itemSize);
        s.needsUpdate = true;
      }
    this.count = 0;
  }
}
