import * as T from 'three';
import { type Ice, lakeLevel } from './ice';

// Store signed distance to the union, so plates and cracks occur only on
// the remaining shoreline. Each impact stamps its own small neighbourhood.
export class BrokenIce {
  private ice?: Ice;
  private drawn = 0;
  private left = 0;
  private front = 0;
  private field = new T.DataTexture();
  private material = new T.ShaderMaterial({
    uniforms: { field: { value: this.field }, time: { value: 0 }, night: { value: 0 } },
    vertexShader: `
      varying vec2 lake, coord;
      void main(){
        vec4 p = modelMatrix * vec4(position,1.);
        lake = p.xz;
        coord = vec2(uv.x,1.-uv.y);
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D field;
      uniform float time, night;
      varying vec2 lake, coord;
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,67.7)))*1741.47);}
      void main(){
        float d = (texture2D(field,coord).r-.5)*4.;
        if(d < -1.15) discard;
        vec2 p = floor(lake*14.)/14.;
        // Angular plates and hairline fractures in the ice beyond the edge.
        vec2 grid = mat2(1.2,.4,-.3,1.45)*p;
        vec2 cell = floor(grid);
        vec2 f = fract(grid);
        float id = hash(cell);
        float seam = min(min(f.x,f.y),abs(f.x+f.y-1.+.45*(id-.5)));
        float edge = d + .38*(id-.5) + .14*(f.x-f.y);
        vec3 col;
        if(edge < -.15){
          if(seam>.038 || edge < -.27-.7*id) discard;
          col=vec3(.19,.40,.55);
        }else if(edge < .11+.12*id){
          col=mix(vec3(.43,.74,.85),vec3(.92,.98,1.),id);
          if(seam<.074) col*=.64;
        }else{
          float wave=sin(p.y*8.+time*1.7+1.8*sin(p.x*2.2+time*.6)+hash(cell))+.65*sin(p.y*16.-p.x*1.6-time);
          col=mix(vec3(.08,.20,.31),vec3(.15,.39,.48),1.-smoothstep(.1,1.45,d));
          col+=vec3(.022,.042,.056)*floor(wave*1.4+.5)*.55;
          if(wave>1.54) col+=vec3(.1,.19,.21);
          if(edge<.68 && id>.73 && seam>.12 && f.x+f.y<.85) col=vec3(.56,.8,.88);
        }
        gl_FragColor=vec4(col*mix(vec3(1.),vec3(.52,.6,.76),night),1.);
      }`,
  });
  private mesh = new T.Mesh(new T.PlaneGeometry(1, 1), this.material);
  constructor(scene: T.Scene) {
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }
  update(ice: Ice | undefined, time: number, night: number) {
    this.mesh.visible = !!ice?.cuts.length;
    if (!ice?.cuts.length) return;
    const scale = 4;
    if (this.ice !== ice) {
      this.ice = ice;
      this.drawn = 0;
      this.left = Math.floor(Math.min(...ice.sheets.map(s => s.x - s.w))) - 2;
      this.front = Math.floor(Math.min(...ice.sheets.map(s => s.z - s.d))) - 2;
      const w = Math.ceil(Math.max(...ice.sheets.map(s => s.x + s.w))) + 2 - this.left;
      const h = Math.ceil(Math.max(...ice.sheets.map(s => s.z + s.d))) + 2 - this.front;
      this.mesh.position.set(this.left + w / 2, lakeLevel + .054, this.front + h / 2);
      this.mesh.scale.set(w, h, 1);
      this.field.dispose();
      this.field = new T.DataTexture(new Uint8Array(w*h*scale*scale), w*scale, h*scale, T.RedFormat);
      this.field.minFilter = this.field.magFilter = T.LinearFilter;
      this.material.uniforms.field.value = this.field;
    }
    this.material.uniforms.time.value = time;
    this.material.uniforms.night.value = night;
    if (this.drawn === ice.cuts.length) return;
    const { width, height, data } = this.field.image;
    for (; this.drawn < ice.cuts.length; this.drawn++) {
      const cut = ice.cuts[this.drawn];
      const x = (cut.x-this.left)*scale-.5, z = (cut.z-this.front)*scale-.5;
      const r = (cut.radius+2)*scale;
      for (let j = Math.max(0,Math.ceil(z-r)); j <= z+r && j < height; j++)
        for (let i = Math.max(0,Math.ceil(x-r)); i <= x+r && i < width; i++) {
          const d = cut.radius - Math.hypot(i-x,j-z)/scale;
          const k = j*width+i;
          data[k] = Math.max(data[k], Math.min(255, Math.round(127.5 + d*63.75)));
        }
    }
    this.field.needsUpdate = true;
  }
}
