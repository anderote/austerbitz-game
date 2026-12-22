import * as T from 'three';
import { Cast, Paint } from './pigment';
import type { Uniform } from './wardrobe';
import type { Figure } from './figures';
import { level, type Detail } from './levels';
// All positions stay in Battle coordinates. Reject whole figures in clip
// space before reading their poses, never remove anyone from the simulation.
export class CompanyCast {
  ink = 0;
  detail: Detail = 'near';
  private groups = new Map<string, Cast>();
  private matrix = new T.Matrix4();
  private w = 0;
  private h = 0;
  visible = 0;
  private shadow: T.InstancedMesh;
  private transform = new T.Matrix4();
  constructor(readonly paint: Paint) {
    const shape = new T.CircleGeometry(1, 7).rotateX(-Math.PI / 2);
    this.shadow = new T.InstancedMesh(
      shape,
      new T.ShaderMaterial({
        vertexShader:
          'void main(){gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
        fragmentShader: 'void main(){gl_FragColor=vec4(.12,.089,.098,.56);}',
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      16384,
    );
    this.shadow.count = 0;
    this.shadow.frustumCulled = false;
    this.shadow.instanceMatrix.setUsage(T.DynamicDrawUsage);
    paint.world.add(this.shadow);
  }
  begin() {
    this.ink = 0;
    this.visible = this.shadow.count = 0;
    const cam = this.paint.camera;
    this.detail = level(
      this.detail,
      (this.paint.render.domElement.width / (cam.right * 2)) * (this.paint.economy ? 0.634 : 1),
    );
    cam.updateMatrixWorld();
    this.matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.w = 1 + 3.2 / cam.right;
    this.h = 1 + 3.4 / cam.top;
  }
  inside(x: number, y: number, z: number, radius = 0) {
    const a = this.matrix.elements;
    return (
      Math.abs(x * a[0] + y * a[4] + z * a[8] + a[12]) <= this.w + radius / this.paint.camera.right &&
      Math.abs(x * a[1] + y * a[5] + z * a[9] + a[13]) <= this.h + radius / this.paint.camera.top
    );
  }
  put(
    f: Figure,
    x: number,
    y: number,
    z: number,
    angle: number,
    frame: number,
    size: number,
    fall = 0,
    brightness = 1,
    uniform?: Uniform,
    detail = this.detail,
    stride = 0,
    turn = 0,
  ) {
    let key = f + detail;
    let g = this.groups.get(key);
    // Submit another batch if this type is unusually common. Graphics never
    // decide how many members are admitted to a formation or wave.
    while (g?.full) {
      key += '+';
      g = this.groups.get(key);
    }
    if (!g) {
      const count =
        f === 'colour' || f === 'looseColour' || f === 'drum' || f.startsWith('mounted') || f === 'kettledrum' ? 48 : 2304;
      this.groups.set(key, (g = new Cast(this.paint, f, count, detail)));
    }
    this.visible++;
    g.add(x, y, z, angle, frame, size, fall, brightness, uniform, stride, turn, fall ? 0 : this.ink);
    if (f !== 'looseColour' && detail === 'far' && !fall && this.shadow.count < this.shadow.instanceMatrix.count) {
      this.transform
        .makeScale(0.513 * size, 1, 0.398 * size)
        .setPosition(x - 0.286 * size, y + 0.071, z - 0.135 * size);
      this.shadow.setMatrixAt(this.shadow.count++, this.transform);
    }
  }
  bed(x: number, y: number, z: number, angle: number, frame: number, size: number, uniform: Uniform) {
    let g = this.groups.get('bivouac');
    if (!g) this.groups.set('bivouac', (g = new Cast(this.paint, 'russian', 256, 'near', 'sleep')));
    this.visible++;
    g.add(x,y,z,angle,frame,size,0,1,uniform);
  }
  flush() {
    this.shadow.visible = this.shadow.count > 0;
    if (this.shadow.visible) {
      this.shadow.instanceMatrix.clearUpdateRanges();
      this.shadow.instanceMatrix.addUpdateRange(0, this.shadow.count * 16);
      this.shadow.instanceMatrix.needsUpdate = true;
    }
    for (const q of this.groups.values()) q.flush();
  }
}
