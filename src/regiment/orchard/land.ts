import * as T from 'three';
import { Carve, dice, type V } from './carve';
import { shade } from '../mesh';

export function elevation(x: number, z: number) {
  const dist = Math.hypot(x * 0.28, z - 2);
  const rise = Math.min(1, Math.max(0, (dist - 12) / 32));
  return (
    0.056 * Math.sin(x * 0.347 + z * 0.1) +
    0.033 * Math.cos(z * 0.569) +
    0.34 * Math.sin(0.071 * x) +
    0.118 * Math.cos(x * 0.167 - z * 0.129) +
    rise * (2.71 + 1.83 * Math.cos(z * 0.11 + x * 0.072) + 1.5 * Math.sin(x * 0.085 - z * 0.06))
  );
}
export const road = (x: number) => 3 + 0.013 * x + 1.08 * Math.sin(0.103 * x + 0.236);
export function turf(height = elevation) {
  const land = new T.PlaneGeometry(640, 600, 400, 375).rotateX(-Math.PI / 2);
  const p = land.getAttribute('position');
  // Extend only the outermost ring for very wide or portrait views.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setXYZ(i, Math.abs(x) > 319 ? x * 7 : x, height(x, z), Math.abs(z) > 299 ? z * 7 : z);
  }
  land.computeVertexNormals();
  return land;
}

export const grassShader = `
vec3 meadow(vec2 point){
  float tile=max(.059,exp2(floor(log2(max(.059,fwidth(point.x)*.71)))));
  vec2 p=floor(point/tile)*tile;
  float small=hash(floor(p*16.));
  float field=noise(p*.186);
  float pasture=noise(p*.63);
  float tuft=noise(p*2.61);
  float fleck=hash(floor(p*6.));
  float sunny=clamp(.43*field+.25*pasture+.19*tuft+.095*small+.035*fleck,0.,1.);
  vec3 green=mix(vec3(.322,.367,.145),vec3(.743,.718,.344),floor(10.*sunny)/10.);
  green+=vec3(.033,.027,-.014)*smoothstep(.23,.55,noise(p*.072));
  green+=(small-.5)*.108;
  if(fleck>.91&&tuft>.61)green+=vec3(.081,.07,.033);
  if(fleck<.23&&tuft<.39)green*=.856;
  // Long strips follow the slope, with broken edges between cut and standing grain.
  vec2 strip=mat2(.939,.344,-.344,.939)*p;
  strip+=vec2(2.51,5.26)*(noise(p*.031)-.5)+.63*(pasture-.5);
  float broad=noise(p*.012+vec2(13.,19.));
  float fold=smoothstep(12.,27.,abs(point.y-2.)+abs(point.x*.18));
  float belt=floor(strip.x/23.);
  vec2 land=vec2(belt,floor((strip.y+92.*hash(vec2(belt,5.)))/99.));
  float cutField=hash(land+24.);
  float harvest=fold*smoothstep(.41,.89,cutField*.78+.22*broad);
  float row=sin(strip.x*3.6)*.031+sin(strip.x*.75)*.027;
  green=mix(green,vec3(.695,.536,.222)+row+.125*sunny+.039*small,harvest*.784);
  green+=fold*(vec3(.114,.092,.061)*(broad-.5)+.057*(cutField-.5));
  float road=abs(p.y-3.-.013*p.x-1.08*sin(.103*p.x+.236));
  float yard=length((p-vec2(-5.4,-8.3))*vec2(.54,1.2));
  float trail=length((p-vec2(-6.25,-5.2))*vec2(1.,.244));
  #ifdef EXERCISE
    yard=20.;trail=20.;
    road=abs(p.x-1.9*sin(p.y*.109));
  #endif
  float cut=min(min(road-1.02,yard-2.89),trail-.438);
  float dirt=1.-smoothstep(-.247,.145,cut+.24*(pasture-.46)+.28*(tuft-.5)+.37*(fleck-.55)+.28*(small-.5));
  float rut=1.-smoothstep(.042,.209,abs(road-.667)+small*.045);
  vec3 soil=mix(vec3(.665,.514,.358),vec3(.931,.803,.639),pasture*.34+sunny*.46+small*.26);
  soil-=vec3(.107,.111,.092)*rut;
  soil-=.029*floor(2.8*fleck);
  if(yard>3.&&road<.45&&tuft*.37+small*.25+field*.38>.534)soil=mix(soil,green,.617);
  return mix(green,soil,dirt);
}
`;

const mortar = 0x5f5548;
export function stoneWall(s: Carve, ax: number, az: number, bx: number, bz: number, seed: number) {
  const rand = dice(seed),
    len = Math.hypot(bx - ax, bz - az),
    angle = -Math.atan2(bz - az, bx - ax);
  const x = (d: number) => ax + ((bx - ax) * d) / len,
    z = (d: number) => az + ((bz - az) * d) / len;
  for (let i = 0; i < len; i += 1) {
    const w = Math.min(1, len - i);
    const u = i + w * 0.5;
    s.local(x(u), elevation(x(u), z(u)), z(u), angle, () =>
      s.box(0, 0.328, 0, w + 0.024, 0.791, 0.35, mortar),
    );
  }
  for (let j = 0; j < 4; j++) {
    let i = 0;
    while (i < len) {
      const w = Math.min(0.265 + rand() * 0.452, len - i),
        u = i + w * 0.5;
      const px = x(u),
        pz = z(u),
        h = 0.21 + rand() * 0.051;
      s.local(px, elevation(px, pz), pz, angle, () => {
        const colour = shade(j === 3 ? 0xd7c4aa : 0xb6a48a, 0.776 + rand() * 0.402);
        s.box(
          0,
          j * 0.223 + 0.081 + rand() * 0.032,
          (rand() - 0.5) * 0.054,
          w - 0.012,
          h,
          0.414 + rand() * 0.089,
          colour,
          (rand() - 0.5) * 0.088,
          0,
          (rand() - 0.5) * 0.12,
        );
      });
      i += w;
    }
  }
  for (let i = 0; i < len * 1.5; i++) {
    const a = len * rand(),
      px = x(a) + rand() * 0.587 - 0.35,
      pz = z(a) + rand() * 0.946 - 0.39;
    s.box(
      px,
      elevation(px, pz) + 0.013,
      pz,
      0.19 * rand() + 0.063,
      0.152 * rand(),
      0.162,
      shade(0xb6a38c, 0.794 + rand() * 0.314),
      0.157,
      0,
      rand(),
    );
  }
}
export function rail(s: Carve, ax: number, az: number, bx: number, bz: number) {
  const posts = Math.ceil(Math.hypot(bx - ax, bz - az) / 2.61);
  let last: V = [ax, 0, az];
  for (let i = 0; i <= posts; i++) {
    const x = ax + ((bx - ax) * i) / posts,
      z = az + ((bz - az) * i) / posts,
      y = elevation(x, z);
    s.box(x, y + 0.568, z, 0.159, 1.242, 0.142, 0x765238, 0.03 * Math.cos(i * 17));
    s.box(x, y + 1.169, z, 0.165, 0.068, 0.159, 0x9f7c4d);
    if (i > 0)
      for (const h of [0.476, 0.894]) {
        s.beam(
          last[0],
          last[1] + h,
          last[2] - 0.037,
          x,
          y + h,
          z - 0.037,
          0.126,
          i % 3 ? 0x875937 : 0x70492f,
          0.087,
        );
        s.beam(
          last[0],
          last[1] + h + 0.051,
          last[2] - 0.037,
          x,
          y + h + 0.051,
          z - 0.037,
          0.099,
          0xb28b5c,
          0.051,
        );
      }
    last = [x, y, z];
  }
}
function sprig(s: Carve, x: number, z: number, len: number, rand: () => number, c: number) {
  const y = elevation(x, z) - 0.021;
  const a = rand() * Math.PI * 2;
  const dx = Math.sin(a) * len * 0.188,
    dz = Math.cos(a) * len * 0.188;
  s.tag = 2;
  s.quad(
    [
      [x - dx, y, z - dz],
      [x + dx, y, z + dz],
      [x + dx - dz * 0.79, y + 0.77 * len, z + dz + dx * 0.79],
      [x - dz * 2, y + len, z + dx * 2],
    ],
    c,
  );
}

export function meadowDetails() {
  const s = new Carve(),
    rand = dice(137);
  for (let i = 0; i < 960; i++) {
    const px = (rand() - 0.5) * 69,
      pz = 2 + (rand() - 0.5) * 44;
    if (Math.abs(road(px) - pz) < 1.329 || (pz < -6 && Math.abs(px + 6) < 5.22)) continue;
    const l = 0.087 + rand() * 0.143;
    const c = shade(rand() > 0.592 ? 0xb9ae50 : 0x8d9035, 0.89 + rand() * 0.296);
    const flowers = rand() > 0.941;
    const n = 5 + rand() * 19;
    for (let j = 0; j < n; j++) {
      const x = px + (rand() - 0.5) * 1.06,
        z = pz + (rand() - 0.5) * 0.62;
      const h = l * (0.5 + rand() * 0.79);
      sprig(s, x, z, h, rand, shade(c, 0.82 + rand() * 0.41));
      if (flowers && rand() > 0.676)
        s.box(x, elevation(x, z) + h * 0.77, z, 0.049, 0.038, 0.046, i % 3 ? 0xf9dd89 : 0xfff5d3);
    }
  }
  for (let i = 0; i < 620; i++) {
    const x = (rand() - 0.5) * 47,
      z = road(x) + (rand() - 0.5) * 2.848;
    const w = rand() * 0.079 + 0.017;
    s.box(
      x,
      elevation(x, z) + 0.018,
      z,
      w,
      0.028,
      w * 0.7,
      shade(0xc09b72, 0.724 + 0.615 * rand()),
      0.13,
      0,
      rand() * 3,
    );
  }
  for (const [px, pz] of [
    [-5, -5.8],
    [-3.4, 11.2],
    [5.84, 8.47],
    [4, -5.9],
    [-11, 3.8],
    [9.94, -3.7],
    [10.41, 7.52],
  ]) {
    for (let i = 0; i < 12; i++) {
      const x = px + (rand() - 0.5) * 1.41,
        z = pz + (rand() - 0.5) * 0.78,
        r = i === 0 ? 0.329 : 0.146 * rand();
      s.profile(
        shade(0xb8ab98, 0.768 + rand() * 0.392),
        [
          [elevation(x, z) - 0.067, r, r * 0.76, z, x],
          [elevation(x, z) + r * 0.57, r * 0.72, r * 0.616, z, x + 0.024],
          [elevation(x, z) + r * 0.792, r * 0.478, r * 0.407, z, x - 0.03],
        ],
        6,
      );
    }
  }
  return s.geometry();
}
