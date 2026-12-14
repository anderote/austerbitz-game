import * as T from 'three';
// A short list of nearby flashes is shared by the scenery and the troops.
// Keep very distant and overlapping flashes out of the lighting pass.
export const pulseCount = 8;
export const illumination = `
uniform vec4 pulses[${pulseCount}];
uniform int lit;
vec3 reflectedLight(vec3 worldPoint,vec3 n){
  float amount=0.;
  for(int i=0;i<${pulseCount};i++){
    if(i>=lit)break;
    vec3 lightRay=pulses[i].xyz-worldPoint;
    float d2=dot(lightRay,lightRay);
    float light=max(0.,pulses[i].w-d2*.12);
    amount+=light*(.26+.74*max(0.,dot(n,lightRay)*inversesqrt(.02+d2)));
  }
  return vec3(1.,.48,.11)*min(1.22,amount*.92);
}`;
export class BattleLight {
  pulses = { value: Array.from({ length: pulseCount }, () => new T.Vector4()) };
  lit = { value: 0 };
  private scores = new Float32Array(pulseCount);
  private distance = 0;
  reset(focus: T.Vector3, width: number) {
    this.centre = focus;
    this.distance = (width * 0.87 + 16) ** 2;
    this.lit.value = 0;
  }
  private centre = new T.Vector3();
  add(x: number, y: number, z: number, strength: number) {
    if (strength < 0.036) return;
    const dx = x - this.centre.x,
      dz = z - this.centre.z;
    const d2 = dx * dx + dz * dz;
    if (d2 > this.distance) return;
    const score = strength / (1 + 0.0015 * d2);
    let index = this.lit.value;
    const points = this.pulses.value;
    for (let i = 0; i < this.lit.value; i++) {
      const p = points[i];
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < 2.2) {
        if (p.w < strength) {
          p.set(x, y, z, strength);
          this.scores[i] = score;
        }
        return;
      }
      if (index === pulseCount || (this.lit.value === pulseCount && this.scores[i] < this.scores[index]))
        index = i;
    }
    if (this.lit.value < pulseCount) this.lit.value++;
    else if (score <= this.scores[index]) return;
    points[index].set(x, y, z, strength);
    this.scores[index] = score;
  }
}
