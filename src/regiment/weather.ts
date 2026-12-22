import * as T from 'three';
import { randomStream } from './world';
import type { Light } from './light';
import type { Battle } from './battle';

// Weather is independent of the capped transient smoke/impact pools. Move
// each world-space flake on the GPU and recycle it behind the camera's far
// edges, so zooming or panning neither drags the snow nor exposes a seam.
export class Weather {
  readonly points: T.Points;
  private readonly pixel = { value: 0.05 };
  private readonly gust = { value: 0 };
  private readonly rain = { value: 0 };
  private readonly cinders = { value: 0 };
  constructor(scene: T.Scene, light: Light) {
    const rnd = randomStream(81817);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      'position',
      new T.BufferAttribute(Float32Array.from({ length: 120000 * 3 }, rnd), 3),
    );
    const { clock, cameraTarget, viewWidth } = light.uniforms;
    const material = new T.ShaderMaterial({
      uniforms: {
        clock,
        cameraTarget,
        viewWidth,
        pixel: this.pixel,
        gust: this.gust,
        cinders: this.cinders,
        rain: this.rain,
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float clock, viewWidth, pixel, gust, cinders, rain;
        uniform vec3 cameraTarget;
        varying vec4 color;
        void main(){
          float phase=position.x*74.1+position.z*41.9;
          float size=fract(phase*24.63);
          float w=fract(phase*16.37);
          float y=fract(position.y-clock*(.061+w*.037)*(1.-cinders*.5+rain*6.5));
          vec2 wind=vec2(.65+w*.86,.24+size*.22)*(1.+gust*4.+rain*1.85);
          vec2 field=vec2(480.,440.);
          vec2 origin=position.xz*field + wind*clock;
          origin.x+=sin(clock*1.51+phase)*.52 + sin(clock*.49+origin.y*.14)*gust*2.;
          vec2 xz=mod(origin-cameraTarget.xz+field*.5,field)-field*.5;
          vec3 world=vec3(xz.x+cameraTarget.x, y*26.-2., xz.y+cameraTarget.z);
          float opacity=(.53+.32*w)*smoothstep(0.,.12,1.-y)*smoothstep(0.,.06,y);
          // Fade world-space haze at tactical zoom, keeping individual pixels legible.
          float width=(.04+.108*size)/pixel;
          float farView=smoothstep(115.,325.,viewWidth);
          gl_PointSize=max(1.,width*(1.+.35*gust));
          opacity*=clamp(width,.18,1.)*(1.-farView*.52);
          opacity*=1.-smoothstep(.44,.5,max(abs(xz.x)/field.x,abs(xz.y)/field.y));
          vec3 tone=mix(vec3(1.,.987,1.),w<.78?vec3(.21,.16,.13):vec3(1.,.58,.18),cinders);
          if(rain>.5) {
             tone=vec3(.76,.88,1.);
             opacity*=.45;
             gl_PointSize=min(22.,max(2.,(.48+.52*size)/pixel));
          }
          color=vec4(tone,opacity);
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }
      `,
      fragmentShader: `
        varying vec4 color;
        uniform float rain;
        void main(){
          if(rain>.5&&abs(gl_PointCoord.x+.18*gl_PointCoord.y-.59)>.028+.6*fwidth(gl_PointCoord.x))discard;
          gl_FragColor=color;
        }
      `,
    });
    this.points = new T.Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
    scene.add(this.points);
  }
  update(name: Battle['plan']['weather'], pixel: number, intensity = 1) {
    this.pixel.value = pixel;
    this.gust.value = Number(name === 'Whiteout');
    this.rain.value = Number(name === 'Rain');
    this.cinders.value = Number(name === 'Falling ash');
    this.points.visible = intensity > .001 && name !== 'Clear skies' && name !== 'Morning mist';
    this.points.geometry.setDrawRange(
      0,
      Math.round(intensity * (this.gust.value ? 120000 : this.rain.value ? 68400 : this.cinders.value ? 34500 : 49300)),
    );
  }
}
