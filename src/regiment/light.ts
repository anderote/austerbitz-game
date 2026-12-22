import { fieldAir } from './field-hours';
import { grip } from './litter';
import { illumination, BattleLight } from './battle-light';
import * as T from 'three';
import { patina } from './pigments';
import { fires } from './camp';
import { ground } from './world';
import type { Building } from './regiment';

const vertex = `
attribute vec3 color;
#ifndef LAND
  attribute float tag;
#endif
#ifdef ACTORS
  attribute vec4 pose;
  attribute vec4 motion;
  attribute vec4 action;
  attribute vec3 tint;
  attribute vec4 accent;
  vec2 turn(vec2 pt, float rad){
    float c=cos(rad),s=sin(rad);
    return vec2(c*pt.x-s*pt.y,s*pt.x+c*pt.y);
  }
#endif
uniform float clock;
uniform mat4 shadeMatrix;
varying vec3 vColor;
varying vec3 vNormal;
varying vec3 world;
varying float vGlow;
varying vec3 vShadow;
varying float depth;
void main(){
  vec3 p=position;
  vec3 n=normal;
  vec3 albedo=color;
  float glow=0.;
  #ifdef ACTORS
    float id=abs(tag);
    float bob=motion.x;
    float moving=motion.y;
    float shot=motion.z;
    float scale=motion.w;
    float dead=accent.w;
    float step=sin(bob)*moving;
    float kick=action.x, work=action.y, strike=action.z, flinch=action.w;
    bool legs=id==1.||id==2.||id==21.||id==22.;
    if(legs){
      float side=(id==1.||id==21.)?1.:-1.;
      float swing=step*side*.56;
      if(id>=21.){
        float knee=max(0.,side*cos(bob))*moving*-.72;
        p.yz=turn(p.yz-vec2(.37,0.),knee)+vec2(.37,0.);
        n.yz=turn(n.yz,knee);
      }
      p.yz=turn(p.yz-vec2(.75,0.),swing)+vec2(.75,0.);
      n.yz=turn(n.yz,swing);
      p.z-=side*(.067*shot+.15*strike);
    }
    #ifndef UNDEAD
      // Sleeve and forearm share a moving elbow. Map a unit-length mesh
      // between actual joints to keep the hands on both grips through a turn.
      if(id>=23.&&id<=26.){
        bool right=id==23.||id==25.;
        float side=right?1.:-1.;
        vec3 shoulder=vec3(.312*side,1.257,-.02);
        vec3 elbow=right?vec3(.36,.945,-.01):vec3(-.36,.943,.04+.114*step);
        vec3 hand=right?vec3(.267,1.09,-.266):vec3(-.335,.633,-.045+.245*step);
        elbow=mix(elbow,right?vec3(.493,1.081,.016):vec3(-.154,1.035,-.339),shot);
        hand=mix(hand,right?vec3(.244,1.302,-.316):vec3(.198,1.298,-.69),shot);
        if(work>.0) {
          float draw=sin(clock*10.4+bob*.65);
          elbow=mix(elbow,right?vec3(.42,1.209+.105*draw,-.235):vec3(-.29,.98,-.22),work);
          hand=mix(hand,right?vec3(.088,1.448+.213*draw,-.424):vec3(-.02,1.11,-.422),work);
        }
        hand+=vec3(0.,-.136*strike+.028*kick,.107*kick-.316*strike);
        elbow.z+=.063*kick-.14*strike;
        vec3 begin=id<25.?shoulder:elbow;
        vec3 bone=(id<25.?elbow:hand)-begin;
        vec3 axis=normalize(bone);
        vec3 z=normalize(cross(vec3(1.,0.,0.),axis));
        vec3 x=cross(axis,z);
        p=begin+bone*p.y+x*p.x+z*p.z;
        n=x*n.x+axis*n.y+z*n.z;
        if(id<25.||color.b>color.r)albedo=tint*.87;
      }
      if(id==27.){
        float tilt=-1.377*shot-.055*step+.052*work-.09*kick+.116*strike;
        p.yz=turn(p.yz-vec2(1.19,-.31),tilt)+vec2(1.19,-.31);
        p.yz+=vec2(.196,-.62)*shot+vec2(-.134,-.32)*strike+vec2(.02,.105)*kick;
        p.x-=(.067+.049*(position.y-1.19))*shot;
        p.x-=.26*work;
        p.z-=.139*work;
        n.yz=turn(n.yz,tilt);
      }
    #endif
    if(id==3.||id==4.||id==5.){
      #ifdef UNDEAD
        float reach=.28*sin(bob*1.24+tag)*(.5+moving)+shot*.83;
      #else
        float reach=id==5.?-shot*1.34-.045*step:step*.14*(id==3.?1.:-1.)+shot*(id==3.?.94:1.06);
        if(id==4.) {
          p.x+=max(0.,1.21-p.y)*shot*1.17;
          p.z-=max(0.,1.21-p.y)*shot*.73;
        }
      #endif
      vec2 pivot=id==5.?vec2(1.19,-.31):vec2(1.21,-.12);
      p.yz=turn(p.yz-pivot,reach)+pivot;
      if(id==5.) p.yz+=vec2(.19,-.03)*shot;
      n.yz=turn(n.yz,reach);
    }
    if(tag==11.||tag==12.){
      float beat=.16+(tag==11.?1.:-1.)*.37*sin(clock*15.708+pose.z*.08);
      p.yz=turn(p.yz-vec2(1.25,0.),beat)+vec2(1.25,0.);
      n.yz=turn(n.yz,beat);
    }
    if(tag>=13. && tag<=16.) {
      float fore=tag<15.?-1.:1.;
      float phase=(tag==13.||tag==16.)?1.:-1.;
      float swing=phase*step*.57;
      vec2 pivot=vec2(1.,.49*fore);
      p.yz=turn(p.yz-pivot,swing)+pivot;
      p.y+=max(0.,phase*cos(bob))*.13*moving;
      n.yz=turn(n.yz,swing);
    }
    if(tag==17.)p.x+=sin(4.*clock+pose.x+bob)*max(0.,1.22-p.y)*.145;
    if(tag==18.){
      float sweep=-shot*.82-strike*.98;
      p.yz=turn(p.yz-vec2(1.93,-.28),sweep)+vec2(1.93,-.28);
      n.yz=turn(n.yz,sweep);
    }
    if(tag==19.) {
      p.yz=turn(p.yz-vec2(.65,0.),bob*.58)+vec2(.65,0.);
      n.yz=turn(n.yz,bob*.58);
    }
    if(tag==28.||tag==29.) {
      vec2 pivot=vec2(.6,tag==28.?-.93:.93);
      p.yz=turn(p.yz-pivot,-bob)+pivot;
      n.yz=turn(n.yz,-bob);
    }
    if(tag==20.)p.z+=kick*.39;
    if(tag==6.)albedo=tint;
    if(tag==7.)albedo=accent.rgb;
    if(tag==8.)glow=1.;
    if(tag==9.||tag==10.){
      float wind=1.42*clock-2.65*p.x+.48*p.y;
      float wave=sin(wind)+.22*sin(1.53*wind+.4);
      p.z+=wave*.072*p.x;
      p.y+=(sin(.73*wind)*.028-.016*p.x)*p.x;
      n.x+=.12*cos(wind)*p.x;
    }
    if(tag==10.)albedo=tint;
    #ifdef UNDEAD
      if(p.y>.78){
        float lurch=sin(bob*.81)*.12;
        p.xy=turn(p.xy-vec2(0.,.78),lurch)+vec2(0.,.78);
        p.z-=.21*(p.y-.78);
      }
    #endif
    // Weight follows the moving foot. The hit reaction and recoil soften
    // above the belt so planted feet stay still.
    float upper=clamp((p.y-.7)*1.55,0.,1.);
    p.z+=upper*(flinch*.26+kick*.101-strike*.141-.063*moving);
    p.y-=upper*(.093*flinch+work*.057+.069*strike);
    if(kick>0.)albedo+=vec3(.39,.178,.043)*kick*upper;
    if(flinch>0.)albedo=mix(albedo,vec3(.93,.28,.15),flinch*.38);
    #ifdef UNDEAD
      // Negative fall progress marks a body getting up. The shoulders
      // lift first, then a bent knee comes under the torso.
      if(dead<0.){
        dead=-dead;
        float curl=sin(3.14159*dead);
        if(!legs){
          vec2 hip=vec2(.72,0.);
          p.yz=turn(p.yz-hip,.44*curl)+hip;
          n.yz=turn(n.yz,.44*curl);
        } else if(id==2.||id==22.){
          if(id==22.){
            p.yz=turn(p.yz-vec2(.37,0.),-1.23*curl)+vec2(.37,0.);
            n.yz=turn(n.yz,-1.23*curl);
          }
          p.yz=turn(p.yz-vec2(.75,0.),.68*curl)+vec2(.75,0.);
          n.yz=turn(n.yz,.68*curl);
        }
      }
    #endif
    if(dead>0.){
      float drop=1.57*dead;
      float collapse=sin(3.14159*dead);
      p.x+=sin(bob)*.255*upper*collapse;
      p.y-=.257*upper*collapse;
      p.yz=turn(p.yz,-drop);
      n.yz=turn(n.yz,-drop);
      p.y+=.254*dead;
      albedo*=1.-.29*dead;
    } else {
      if(tag==35.) {
        // Rotate patient, canvas and rails as one piece about the grip line.
        vec2 pivot=vec2(${grip},0.);
        p.yz=turn(p.yz-pivot,shot)+pivot;
        n.yz=turn(n.yz,shot);
      }
      else p.y+=.045*moving-step*step*.113+.012*sin(clock*2.5+pose.x*6.);
    }
    p.xz=turn(p.xz,pose.w);
    n.xz=turn(n.xz,pose.w);
    p=p*scale+pose.xyz;
  #elif !defined(LAND)
    glow=tag;
  #endif
  vec4 w=modelMatrix*vec4(p,1.);
  world=w.xyz;
  vNormal=mat3(modelMatrix)*n;
  vColor=albedo;
  vGlow=glow;
  vec4 view=viewMatrix*w;
  depth=-view.z;
  vShadow=(shadeMatrix*w).xyz*.5+.5;
  gl_Position=projectionMatrix*view;
}`;
const fragment = `
uniform sampler2D groundMap;
uniform sampler2D footfall;
uniform vec4 footBounds;
uniform float wet;
uniform float landSize;
uniform float broad;
uniform float warm;
${fieldAir}
uniform float viewWidth;
uniform sampler2D shadeMap;
uniform sampler2D regimentShadows;
#ifdef LAND
uniform sampler2D bloodMap;
uniform vec4 bloodRect;
uniform float bloodClock;
#endif
uniform mat4 regimentMatrix;
uniform float night;
uniform float mist;
uniform float clock;
uniform vec3 lights[18];
${illumination}
uniform vec3 fogColor;
uniform vec3 cameraTarget;
varying vec3 vColor;
varying vec3 vNormal;
varying vec3 world;
varying vec3 vShadow;
varying float vGlow;
varying float depth;
${patina}
float hash(vec2 p){return fract(52.982*fract(.06711*p.x+.00584*p.y));}
void main(){
  vec3 n=normalize(vNormal);
  vec3 albedo=vColor;
  #ifdef LAND
    albedo=fieldColour(world.xz);
    if(wet>0.){
      vec2 p=(world.xz-footBounds.xy)/footBounds.zw;
      vec2 tile=floor(world.xz*4.);
      float r=hash(tile);
      float dirt=texture2D(footfall,p).r;
      float worn=smoothstep(.045+r*.19,.87,dirt)*(.58+.4*r);
      vec3 mud=mix(albedo*vec3(.79,.71,.73),vec3(.35,.245,.152)+r*.064,wet);
      albedo=mix(albedo,mud,worn*(.36+wet*.54));
      if(wet>.9){
        albedo*=vec3(.91,.94,.98);
        float puddle=smoothstep(.61,.92,dirt*.7+r*.4);
        albedo+=vec3(.085,.116,.158)*puddle*(.72+.28*sin(tile.x+clock*2.6));
      }
    }
    if(bloodRect.z>0.){
      vec2 tile=floor(world.xz*13.);
      float grain=hash(tile);
      vec2 shift=(vec2(grain,hash(tile.yx+.31))-.5)*.105;
      vec3 pool=texture2D(bloodMap,(world.xz+shift-bloodRect.xy)/bloodRect.zw).rgb;
      if(pool.g>.009){
        float rim=smoothstep(.008+grain*.025,.16,pool.g);
        float wetness=smoothstep(.005,.092,pool.r);
        vec3 stain=mix(albedo*vec3(.81,.47,.48),vec3(.247,.083,.065),.37+.47*pool.g);
        float ripple=sin(dot(tile,vec2(.54,.23))+grain*1.2-bloodClock*.76);
        float glint=wetness*smoothstep(.77,1.,ripple)*(.021+.115*pool.b)*smoothstep(.42,.95,grain);
        vec3 blood=mix(vec3(.51,.085,.075),vec3(.247,.034,.052),sqrt(pool.r));
        blood+=vec3(.84,.64,.57)*glint+grain*vec3(.052,.022,.011);
        albedo=mix(albedo,mix(stain,blood,wetness),rim*(.54+.45*max(wetness,pool.g)));
      }
    }
  #elif !defined(ACTORS)
    albedo=surfaceColour(world,n,albedo,vGlow);
  #endif
  vec3 sunDir=normalize(vec3(-.69,.84,-.33));
  float light=clamp(dot(n,sunDir),0.,1.);
  float sky=n.y*.5+.5;
  float shadow=1.;
  if(vShadow.x>0. && vShadow.x<1. && vShadow.y>0. && vShadow.y<1.){
    float plane=texture2D(shadeMap,vShadow.xy).x;
    shadow=1.-smoothstep(.0011,.002,vShadow.z-plane);
  }
  #ifndef ACTORS
    if(viewWidth<165. && regimentMatrix[3][3]>.5){
      vec3 q=(regimentMatrix*vec4(world,1.)).xyz*.5+.5;
      if(min(q.x,q.y)>.002 && max(q.x,q.y)<.998) {
        float z=texture2D(regimentShadows,q.xy).r;
        float mask=smoothstep(.0001,.00032,q.z-z)*(1.-smoothstep(119.,165.,viewWidth));
        shadow*=1.-mask;
        albedo*=1.-.238*mask;
      }
    }
  #endif
  float flicker=.92+.05*sin(clock*11.)+.03*sin(clock*24.);
  vec3 indirect=mix(vec3(.46,.46,.57),vec3(.66,.765,.932),sky);
  vec3 sun=vec3(.54,.362,.19)*(light*shadow);
  vec3 day=indirect*mix(vec3(1.),vec3(1.005,.836,.83),amber)+sun*mix(vec3(1.),vec3(1.42,.92,.62),amber);
  vec3 moon=mix(vec3(.22,.245,.37),vec3(.35,.445,.65),sky)+vec3(.23,.24,.31)*light*shadow;
  vec3 color=albedo*mix(day,moon,night);
  float fire=0.;
  for(int i=0;i<18;i++){
    vec3 d=lights[i]-world;
    float radius=max(0.,1.-dot(d,d)*.022);
    fire+=radius*radius*(.29+.71*max(0.,dot(n,d)*inversesqrt(.1+dot(d,d))));
  }
  #ifdef ACTORS
    color=mix(color,albedo,.27+.16*night);
  #endif
  color+=(albedo*.92+.16)*vec3(.99,.45,.11)*min(1.4,fire)*(.68+.8*night)*flicker;
  if(lit>0)color+=reflectedLight(world,n)*(.21+albedo*.94)*(.66+.65*night);
  if(vGlow>.5 && vGlow<1.5)color=albedo*(1.03+.08*flicker);
  color*=mix(vec3(1.),vec3(1.09,1.046,.92),warm*(1.-night));
  float farView=smoothstep(100.,245.,viewWidth)*broad;
  float distanceFog=smoothstep(17.+farView*40.,78.+farView*148.,depth-length(cameraPosition-cameraTarget))*(.72+mist*.2)*(1.-.72*farView);
  float edge=mix(smoothstep(45.,92.,length(world.xz)),smoothstep(landSize*.5-61.,landSize*.5-15.,max(abs(world.x),abs(world.z))),broad)*.86;
  float veil=clamp(max(distanceFog,edge)+mist*.13*smoothstep(0.,34.,cameraTarget.z-world.z),0.,.92);
  veil+=lowMist(world,clock)*(1.-veil);
  color=mix(color,fogColor,veil);
  color=clamp(color,vec3(.038,.045,.085),vec3(1.));
  gl_FragColor=vec4(floor(color*43.+hash(gl_FragCoord.xy)*.86)/43.,1.);
}`;
export class Light {
  private shadow = new T.WebGLRenderTarget(2048, 2048, {
    depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType),
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  readonly lights = Array.from({ length: 18 }, () => new T.Vector3(999, 999, 999));
  readonly flares = new BattleLight();
  readonly uniforms = {
    pulses: this.flares.pulses,
    lit: this.flares.lit,
    clock: { value: 0 },
    night: { value: 0 },
    mist: { value: 0 },
    landSize: { value: 252 },
    broad: { value: 0 },
    warm: { value: 0 },
    amber: { value: 0 },
    bankMist: { value: 0 },
    viewWidth: { value: 80 },
    lights: { value: this.lights },
    groundMap: { value: null as T.Texture | null },
    footfall: { value: null as T.DataTexture | null },
    bloodMap: { value: null as T.DataTexture | null },
    bloodRect: { value: new T.Vector4() },
    bloodClock: { value: 0 },
    footBounds: { value: new T.Vector4() },
    wet: { value: 0 },
    shadeMap: { value: this.shadow.depthTexture },
    regimentShadows: { value: null as T.DepthTexture | null },
    regimentMatrix: { value: new T.Matrix4().multiplyScalar(0) },
    shadeMatrix: { value: new T.Matrix4() },
    cameraTarget: { value: new T.Vector3() },
    fogColor: { value: new T.Vector3(0.79, 0.8, 0.89) },
  };
  readonly landscape = this.make('LAND');
  readonly village = this.make();
  readonly human = this.make('ACTORS');
  readonly mob = this.make('ACTORS', true);
  private make(kind?: string, mob = false) {
    const defines: Record<string, number> = {};
    if (kind) defines[kind] = 1;
    if (mob) defines.UNDEAD = 1;
    return new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: this.uniforms,
      defines,
      side: T.DoubleSide,
    });
  }
  updateLights(map: number, works: Building[], hasCamp = true) {
    let i = 0;
    if (hasCamp) for (const [x, z] of fires(map)) this.lights[i++].set(x, ground(x, z, map) + 1.3, z);
    for (const w of works)
      if (w.kind === 'beacon' && i < 18) this.lights[i++].set(w.x, ground(w.x, w.z, map) + 1.8, w.z);
    while (i < 18) this.lights[i++].set(999, 999, 999);
  }
  bake(render: T.WebGLRenderer, objects: T.Mesh[]) {
    const wide = this.uniforms.landSize.value > 300;
    const ortho = wide
      ? new T.OrthographicCamera(-180, 180, 146, -146, 1, 520)
      : new T.OrthographicCamera(-90, 90, 75, -75, 1, 230);
    if (wide) ortho.position.set(-138, 168, -106);
    else ortho.position.set(-69, 84, -50);
    ortho.lookAt(0, 0, wide ? -40 : -17);
    ortho.updateMatrixWorld();
    this.uniforms.shadeMatrix.value.multiplyMatrices(ortho.projectionMatrix, ortho.matrixWorldInverse);
    const scene = new T.Scene();
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide });
    for (const obj of objects) scene.add(new T.Mesh(obj.geometry, mat));
    render.setRenderTarget(this.shadow);
    render.render(scene, ortho);
    render.setRenderTarget(null);
    mat.dispose();
  }
  dispose() {
    this.uniforms.bloodMap.value?.dispose();
    this.shadow.dispose();
    for (const mat of [this.landscape, this.village, this.human, this.mob]) mat.dispose();
  }
}
