import { brickGate, minster } from './hansa';
import { brandenburg } from './brandenburg';
import { masonry } from './bastions';
import { russianLandmark } from './russian-art';
import type { Feature } from './geography';
import type { District, Region } from './district';
import { Sculpt, shade } from './mesh';
import { easternLandmark } from './eastern-art';
import { frigate } from './fleet';
import { desertHouse } from './landmark-art';

// Colours are sRGB bytes like the rest of the miniature scenery. Silhouettes,
// eave pitches and details remain legible when the camera is pulled back.
const paint: Record<Region, [walls: number[], roof: number[], wood: number, shutters: number]> = {
  flemish: [[0xb05c44, 0x934739, 0xe7cda1], [0x444355, 0x99422d], 0x59352a, 0x305147],
  dutch: [[0x994539, 0xaa4c31, 0x713e38], [0x433f4e, 0xa0432d], 0x4d352b, 0x11493c],
  rhine: [[0xd7b489, 0xf3ddaf, 0xc28960], [0x7e362c, 0x423f50], 0x53352e, 0x546147],
  alpine: [[0xa86c3b, 0x955637, 0xd4ab78], [0x493c3c, 0x5e5149], 0x492d22, 0x276350],
  irish: [[0xeaddc3, 0xa0987f, 0xd5bd93], [0x9d773e, 0xb38542], 0x523725, 0x20604b],
  russian: [[0x916143, 0x754634, 0xaf7a49], [0x574634, 0x58625b], 0x4d3026, 0x385a72],
  italian: [[0xeeb76d, 0xd5774a, 0xf1c590], [0xb5502f, 0x9b4128], 0x624235, 0x355841],
  iberian: [
    [0xf3dfba, 0xe6c396, 0xd5a069, 0xd98a61, 0xf2d899, 0xd6ccaf],
    [0xb85a38, 0x994328, 0xb37345, 0x884036, 0x915342],
    0x593528,
    0x284952,
  ],
  adriatic: [[0xe4cbab, 0xe1bb7a, 0xc19368], [0xac472a, 0xb85a31], 0x5c4035, 0x315f72],
  maltese: [[0xeccd92, 0xd6ad72, 0xe1bb86], [0xb38355, 0xc29369], 0x684535, 0x145e53],
  egyptian: [[0xc58f57, 0xecbd76, 0xd4ad79], [0xb88151, 0x95643d], 0x503620, 0x33645a],
  french: [[0xe5c69b, 0xc99872, 0xd6ac79], [0x454256, 0x575365], 0x4a3534, 0x436981],
};
const cream = 0xf6dca9,
  stone = 0x807266,
  iron = 0x312934,
  glaze = 0x333446;
const cloth = [0x9f3024, 0x2e6570, 0xc88032, 0x2f6957, 0x28406b];
// An actual opening, with separate stones on both faces and a curved intrados.
// Local x runs across the opening, y=0 is the spring line.
export function masonryArch(
  a: Sculpt,
  radius: number,
  rise: number,
  d: number,
  rim: number,
  color: number,
  cap: number,
  n = 12,
) {
  for (let i = 0; i < n; i++) {
    const left = (Math.PI * i) / n,
      right = (Math.PI * (i + 1)) / n;
    const x0 = radius * Math.cos(left),
      x1 = radius * Math.cos(right);
    const y0 = rise * Math.sin(left),
      y1 = rise * Math.sin(right);
    const col = shade(color, i % 3 === 0 ? 0.82 : 1);
    a.quad(
      [
        [x0, y0, d],
        [x1, y1, d],
        [x1, y1, -d],
        [x0, y0, -d],
      ],
      shade(color, 0.51),
    );
    for (const s of [-1, 1]) {
      const x = x0 * s,
        u = x1 * s,
        z = s * d;
      a.quad(
        [
          [x, y0, z],
          [x, cap, z],
          [u, cap, z],
          [u, y1, z],
        ],
        color,
      );
      const t = z + 0.05 * s;
      const trim = rise + rim;
      a.quad(
        [
          [x, y0, t],
          [(radius + rim) * Math.cos(left) * s, trim * Math.sin(left), t],
          [(radius + rim) * Math.cos(right) * s, trim * Math.sin(right), t],
          [u, y1, t],
        ],
        shade(col, 1.25),
      );
    }
  }
}
export function aqueduct(a: Sculpt, plan: District, floor: (x: number, z: number) => number) {
  const [start, z, span, count, height] = plan.study!.aqueduct!;
  const brick = plan.study?.aqueduct && plan.region === 'italian';
  const color = brick ? 0xa64833 : plan.region === 'maltese' ? 0xd3b17a : 0x9a8a74;
  let ground = -Infinity;
  for (let i = 0; i <= count; i++) ground = Math.max(ground, floor(start + i * span, z));
  const top = ground + height;
  for (let i = 0; i <= count; i++) {
    const x = start + span * i,
      y = floor(x, z);
    a.box(x, (top + y - 2.1) * 0.5, z, 2.4, top - y + 2.1, 2.66, color);
    a.box(x, y - 0.25, z, 2.68, 2.9, 2.98, shade(color, 0.81));
    a.box(x, y + 1.2, z, 2.82, 0.28, 3.09, shade(color, 1.13));
    for (let j = 2; j < top - y - 1; j += 1.28) a.box(x, y + j, z, 2.43, 0.13, 2.68, shade(color, 0.83));
    if (!i) continue;
    const rise = height * 0.34;
    const spring = top - rise - 1.15;
    a.local(x - span / 2, spring, z, 0, () =>
      masonryArch(a, span / 2 - 1.16, rise, 1.17, 0.48, color, rise + 1),
    );
    a.box(x - span / 2, top - 0.12, z, span + 0.08, 0.33, 2.87, shade(color, 1.24));
    a.box(x - span / 2, top - 0.62, z, span + 0.02, 0.65, 2.52, shade(color, 0.94));
    for (const s of [-1, 1])
      a.box(x - span / 2, top + 0.28, z + s * 1.11, span, 0.56, 0.4, shade(color, 1.07));
    if (brick)
      for (const dx of [-span / 4, span / 4]) {
        a.local(x - span / 2 + dx, top + 0.72, z, 0, () =>
          masonryArch(a, span / 4 - 0.5, 1.32, 0.66, 0.28, color, 1.86, 8),
        );
        a.box(x - span / 2 + dx - span / 4, top + 1.27, z, 1.02, 2.16, 1.48, color);
      }
    if (brick) {
      a.box(x, top + 1.27, z, 1.02, 2.16, 1.48, color);
      a.box(x - span / 2, top + 2.65, z, span, 0.37, 1.72, shade(color, 1.35));
    }
  }
}

export function casilino(a: Sculpt, z: number, w: number) {
  // Five arched bays. Screen the ends of the span with the abutments.
  const span = 2.36,
    color = 0xbd9772;
  a.local(0, 0, z, Math.PI / 2, () => {
    for (let i = -2; i <= 2; i++) {
      const x = span * i;
      a.local(x, -0.19, 0, 0, () => masonryArch(a, 1.03, 1.13, w * 0.5, 0.2, color, 1.66, 9));
      if (i < 2)
        for (const side of [-1, 1]) {
          const u = x + span / 2,
            z = side * w * 0.5;
          a.cone(u, -0.67, z, 0.7, 0.49, 1.15, 4, 0x93785f);
          a.cone(u, 0.48, z, 0.52, 0.11, 0.74, 4, 0xbd9a76);
        }
      for (const k of [-1, 1]) {
        a.box(x + k * span * 0.5, 0.31, 0, 0.33, 2.18, w + 0.06, shade(color, 0.86));
        a.box(x, 1.55, k * (w * 0.5 - 0.12), span, 0.87, 0.37, color);
        a.box(x, 2.05, k * (w * 0.5 - 0.12), span, 0.14, 0.41, 0xe4cba3);
      }
    }
    for (let k = -2; k <= 2; k++)
      a.box(0, 1.37, k * w * 0.19, span * 5, 0.25, w * 0.187, k % 2 ? 0xae9074 : 0xc1a485);
    a.box(0, 2.53, w * 0.5 - 0.12, 0.7, 1.22, 0.66, 0xe4d2ac);
    a.box(0, 2.71, w * 0.5 + 0.24, 0.4, 0.66, 0.14, 0x543930);
    a.cone(0, 3.1, w * 0.5 - 0.12, 0.72, 0, 0.73, 4, 0x94442e, 0.785);
    for (const s of [-1, 1])
      for (let j = 0; j < 10; j++) {
        const y = 1.48 * (1 - (j + 0.5) / 10);
        a.box(s * (5.9 + 0.55 * (j + 0.5)), y - 0.92, 0, 0.71, 1.74, w - 0.07, shade(color, 0.89));
        a.box(
          s * (5.9 + 0.55 * (j + 0.5)),
          y - 0.14,
          0,
          0.58,
          0.32,
          w,
          shade(color, j % 2 ? 0.97 : 1.03),
          -0.263 * s,
        );
        for (const t of [-1, 1])
          a.box(
            s * (5.9 + 0.55 * (j + 0.5)),
            y + 0.25,
            t * (w / 2 - 0.12),
            0.57,
            0.53,
            0.34,
            color,
            -0.263 * s,
          );
      }
  });
}
function stall(a: Sculpt, w: number, d: number, height: number, v: number) {
  const color = cloth[v % 5];
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      a.box(s * (w - 0.45), height * 0.41, t * (d - 0.38), 0.15, height, 0.16, 0x70462a);
  a.box(0, 0.53, 0, 2 * w - 0.4, 1.22, 2 * d - 0.47, 0x874e2d);
  for (let j = 0; j < 9; j++) {
    const x = w * ((2 * (j + 0.5)) / 9 - 1),
      stripe = j % 2 ? 0xffe7ae : color;
    a.box(x, height - 0.34, 0, (2 * w) / 9 + 0.02, 0.12, d * 2, stripe, 0, 0.14);
    a.box(x, height - 0.5 - 0.14 * d, d, (2 * w) / 9, 0.39, 0.12, stripe);
    a.cone(x, 1.12, 0, 0.42, 0.23, 0.29, 6, [0xac3f26, 0x898a3c, 0xe89c34][j % 3]);
  }
}

export function localHouse(a: Sculpt, f: Feature, plan: District) {
  const { region, season } = plan;
  const { finish, height: H, variant: v = 0, face = 0 } = f;
  const w = (face % 2 ? f.d : f.w) - 0.21,
    d = (face % 2 ? f.w : f.d) - 0.21;
  const snow = season === 'winter' && !plan.frost;
  if(finish==='minster')return minster(a);
  if(finish==='holsten'||finish==='millGate')return brickGate(a,v===1,finish==='holsten');
  if(finish==='brandenburg')return brandenburg(a,v);
  if(finish==='curtain'||finish==='bastion'||finish==='archLeft'||finish==='archRight'||finish==='duomo'||finish==='palace')
    return masonry(a,finish,w+.21,d+.21,H,region);
  if(finish==='derrick'){
    a.box(0,.34,0,4.5,1.75,4.5,stone);
    for(const s of [-1,1]){
      a.box(0,1.34,s*1.61,4.05,.49,.49,0x75422d);
      a.beam(0,1.5,s*1.61,0,5.6,0,.43,0x714630);
      a.beam(1.73*s,1.49,0,0,4.73,0,.4,0x714630);
    }
    a.box(0,4.91,0,.73,8.7,.77,0x3f291f);
    a.beam(-1.75,4.71,0,6.48,7.84,0,.59,0x815234);
    a.beam(0,2.77,0,3.71,6.67,0,.31,0x5f3925);
    a.beam(0,9.25,0,6.43,7.79,0,.12,iron);
    a.beam(5.94,7.68,0,5.94,2.69,0,.104,iron);
    a.box(5.94,2.65,0,.27,.53,.29,iron);
    for(let i=0;i<3;i++)a.box(-1.44,4.69+i*.41,0,1.09,.4,1.42,0x776857);
    a.box(-1.44,5.8,0,1.19,.15,1.49,snow?0xebe5d8:cream);
    for(const s of [-1,1]){
      a.beam(-.63,4,s*.85,.63,4,s*.85,.25,iron);
      a.box(0,4,s*.82,1.07,.91,.32,0x936537);
    }
    return;
  }
  if (finish==='sluice') {
    // Oak doors, iron gudgeons, a long counterweight and two turning posts.
    a.box(0,.4,0,w*2.2,1.2,2.16,stone);
    for(let j=-8;j<=8;j++)
      a.box(j*w/8,1.8,0,w/8-.032,2.26,.65,j%3?0x71442d:0x573427);
    for(const h of [1.12,2.72]) a.box(0,h,0,w*2.1,.22,.88,iron);
    a.beam(-w+.35,1.16,.41,w-.35,2.7,.41,.27,0xa3734d);
    a.box(-.03,3.11,0,w*2.21,.4,.65,0x3f302a);
    for(const s of [-1,1]){
      a.box(s*(w-.37),1.92,0,.72,4.32,.94,0x503227);
      a.box(s*(w-.37),4.16,0,.84,.23,1.06,iron);
      a.cone(s*(w-.37),4.21,0,.31,.14,.46,6,cream);
      for(let h=1.4;h<=3.68;h+=1.05) a.box(s*(w-.37),h,0,.82,.26,1.09,iron);
    }
    a.box(-2.7,3.55,0,2.67,.54,.95,0x2d2526);
    for(let i=0;i<3;i++)a.box(-3.65+.8*i,3.56,0,.24,.57,1.03,cream);
    return;
  }
  if (finish === 'lift' || finish === 'mosque' || finish === 'obelisk' || finish === 'cistern')
    return easternLandmark(a,finish);
  if (finish === 'frigate') return a.local(0,0,0,0,()=>frigate(a),v/100);
  if (finish === 'cathedral' || finish === 'watchtower' || finish === 'rampart' || finish === 'palisade')
    return russianLandmark(a, f, snow);
  if (finish === 'bank') {
    // Turf over a timber revetment. The forward face is battered, with
    // wicker gabions protecting the parapet at the ends of each run.
    if(w<2 && d<1.2) {
      for(let i=0;i<4;i++){
        const h=H/4;
        a.box(0,i*h+(i===0?h*.5-.6:h*.5),-i*.11,w*2+.12,h+(i===0?1.2:.05),d*2+.17-i*.16,[0x785338,0x956141,0x88663b,0x947244][i]);
        a.box(0,(i+.5)*h,-d-.12-i*.034,w*2+.08,h*.84,.28,i%2?0x613721:0x744327);
      }
      a.box(0,H-.02,-.38,w*2+.08,.21,d*1.43,snow?0xe1e1d9:0x707634);
      for(const sign of [-1,1]) {
        a.box(sign*w*.72,H*.44,-d-.33,.22,H*1.22,.24,0x482c22);
        const x=sign*(w-.41);
        a.cone(x,H-.17,-.12,.41,.44,.74,7,0x99693a);
        for(let i=0;i<3;i++)a.cone(x,H+i*.22,-.12,.46,.46,.08,7,0x553d26);
        a.cone(x,H+.54,-.12,.38,.23,.14,7,snow?0xe5e1d9:0x744929);
      }
      return;
    }
    a.box(0, (H - 1.2) * 0.5, 0, w * 2 + 0.41, H + 1.2, d * 2 + 0.24, 0x815736);
    a.box(0, H - 0.14, 0, w * 2 + 0.44, 0.28, d * 2 + 0.39, snow ? 0xe2e1d6 : 0x81804c);
    for (let i = 0; i < 3; i++)
      a.box(0, H - 0.41 - i * 0.4, -d - 0.14, w * 2 + 0.4, 0.31, 0.27, i % 2 ? 0x70442b : 0x503524);
    return;
  }
  if (finish === 'gatehouse' || finish === 'fountain' || finish === 'belfry') {
    const fountain = finish === 'fountain',
      tower = finish === 'belfry';
    for (let i = 0; i < 4; i++) {
      const h = fountain ? 0.22 : H * 0.226;
      a.cone(
        0,
        h * i - 0.03,
        0,
        w * (1.1 - i * 0.042),
        w * (1.1 - i * 0.042),
        h + 0.04,
        tower ? 4 : 8,
        i % 2 ? 0xb19a80 : 0x988673,
        Math.PI / 4,
      );
    }
    if (fountain) {
      a.cone(0, 0.87, 0, w * 0.84, w * 0.84, 0.06, 9, 0x578998);
      a.cone(0, 0.9, 0, 0.36, 0.2, 1.42, 7, cream);
      a.cone(0, 1.84, 0, 0.38, 0.93, 0.42, 9, 0xd3b389);
      a.cone(0, 2.23, 0, 0.18, 0.21, 0.5, 6, 0x765e45);
    } else {
      a.cone(0, H * 0.88, 0, w * 1.07, w * 1.07, 0.39, 8, 0xd2b28b, 0.4);
      if (!tower) {
        for (let i = 1; i < 8; i++)
          a.cone(
            0,
            H * 0.106 * i,
            0,
            w * (1.115 - i * 0.02),
            w * (1.115 - i * 0.02),
            0.105,
            8,
            i % 2 ? 0xb29b87 : 0x827061,
            Math.PI / 4,
          );
        a.cone(0, H * 0.906, 0, w * 1.06, w * 1.06, 0.22, 8, 0xe1c199);
      }
      for (let i = 0; i < 8; i++)
        a.local(0, H * 0.62, 0, (i * Math.PI) / 4, () => {
          a.box(0, 0, w * 0.972, 0.4, 1.34, 0.27, iron);
          a.box(0, H * 0.32, w * 0.93, 0.87, 0.96, 0.52, 0xbda27e);
        });
      if (tower) a.cone(0, H * 0.91, 0, w * 1.21, 0, H * 0.17, 4, 0x574755, 0.785);
    }
    return;
  }
  if (finish === 'cloister') return cloister(a, v);
  if (finish === 'market') return stall(a, w, d, H, v);
  if (region === 'egyptian') return desertHouse(a, w, d, H, v);
  // Plastered merchants’ houses and coloured metal roofs on the main
  // streets. The nearby suburbs and country isbas still show their logs.
  const merchant = region === 'russian' && (finish === 'store' || finish === 'tenement') && v % 4 !== 0;
  const [walls, tiles, timber, shutter] = merchant
    ? ([
        [0xeec779, 0xb0c5b1, 0xeadab7, 0xcc8465, 0x99b1bf],
        [0x456763, 0x46576c, 0x763f36, 0x314f45],
        0x63382c,
        0x365256,
      ] as const)
    : paint[region];
  const store = finish === 'store',
    shed = finish === 'shed',
    log = region === 'russian' && !merchant;
  const frame = region === 'rhine',
    stepped = region === 'dutch' || (region === 'flemish' && v % 3 === 0);
  const flat = region === 'maltese',
    chalet = region === 'alpine';
  const rise = flat ? 0.42 : Math.min(H * 0.43, stepped ? 2.85 : plan.south ? 1.38 : chalet ? 1.65 : 2.26);
  const h = H - rise;
  const urban = finish === 'tenement' || store;
  const plaster = shed ? shade(timber, 1.52) : shade(walls[v % walls.length], 0.91 + (v % 7) * 0.024);
  const roof = snow ? 0xdfe6eb : shade(tiles[(v >> 2) % tiles.length], 0.82 + ((v >> 3) % 6) * 0.057);
  // Window fittings lie on the facade. A single rectangle takes the
  // place of the five faces buried in the wall of every sash and shutter.
  const panel = (x: number, y: number, z: number, w: number, h: number, c: number) => {
    a.quad(
      [
        [x - w / 2, y - h / 2, z],
        [x + w / 2, y - h / 2, z],
        [x + w / 2, y + h / 2, z],
        [x - w / 2, y + h / 2, z],
      ],
      c,
    );
  };
  const trim = shade(cream, 0.9 + (v % 3) * 0.05);
  const levels = Math.max(1, Math.round(h / 2.99));
  a.tag = 5;
  a.box(0, (h - 1.67) / 2, 0, w * 2, h + 1.67, d * 2, plaster);
  a.tag = 2;
  a.box(0, -0.66, 0, w * 2 + 0.21, 2.17, d * 2 + 0.18, stone);
  a.tag = 0;
  if (merchant) {
    for (const x of [-1, 1]) a.box(x * (w - 0.25), h / 2, 0, 0.51, h, 2 * d + 0.18, trim);
    a.box(0, h - 0.32, 0, w * 2 + 0.28, 0.31, d * 2 + 0.37, trim);
  }
  if (log || chalet || shed)
    for (let k = 0.54; k < h; k += 0.49)
      a.box(0, k, 0, w * 2 + 0.08, 0.12, d * 2 + 0.07, shade(plaster, 0.69));
  for (const s of [-1, 1]) {
    a.local(0, 0, 0, s === 1 ? 0 : Math.PI, () => {
      a.box(0, 1.13, d, shed ? 3.33 : 1.22, 2.42, 0.19, timber);
      a.box(0, 2.39, d + 0.09, shed ? 3.53 : 1.53, 0.16, 0.21, frame ? timber : trim);
      a.box(0.39, 1.15, d + 0.12, 0.13, 0.16, 0.09, 0xc7994d);
      if (shed) {
        for (const sign of [-1, 1]) {
          a.beam(0, 0.12, d + 0.12, 1.54 * sign, 2.21, d + 0.12, 0.13, 0xd3a674);
          a.box(sign * (w - 0.38), 1.97, d, 0.86, 0.72, 0.16, iron);
        }
        return;
      }
      for (let k = 0; k < levels; k++) {
        const y = 1.5 + (k * h) / levels;
        if (k > 0 || frame) a.box(0, y - 1.22, d, 2 * w + 0.13, 0.15, 0.19, frame ? timber : trim);
        for (const i of [-1, 0, 1]) {
          if (!i && !k) continue;
          const x = i * w * 0.61;
          const glow = (v + i + 3 * k) % 5 === 0;
          panel(x, y, d + 0.045, 1.11, 1.42, glow ? 0xfbb368 : glaze);
          panel(x, y - 0.68, d + 0.13, 1.31, 0.15, log ? 0x91c1ba : trim);
          panel(x, y + 0.18, d + 0.082, 1.08, 0.09, shade(trim, 0.89));
          if (s > 0 || k === 0) {
            panel(x, y, d + 0.1, 0.08, 1.35, trim);
            for (const sign of [-1, 1]) panel(x + sign * 0.69, y, d + 0.07, 0.31, 1.35, shutter);
          }
        }
      }
      if (frame || log || chalet) {
        for (const sign of [-1, 1]) {
          a.box(sign * (w - 0.09), h * 0.5, d, 0.21, h, 0.3, timber);
          if (frame) {
            a.box(sign * w * 0.32, h * 0.5, d, 0.16, h, 0.17, timber);
            a.beam(sign * w * 0.34, h * 0.48, d + 0.13, sign * (w - 0.14), h - 0.12, d + 0.13, 0.16, timber);
          }
        }
      }
      if (s < 0) return;
      if (urban) streetDetails(a, w, d, h, v, store, trim, shutter, plan);
      if (store) {
        const stripes = 7;
        for (let i = 0; i < stripes; i++) {
          const x = w * (((i + 0.5) * 1.58) / stripes - 0.79),
            stripe = i % 2 ? trim : cloth[v % 5];
          a.box(x, 2.52, d + 0.54, (w * 1.58) / stripes + 0.02, 0.14, 1.43, stripe, 0, 0.26);
          a.box(x, 2.23, d + 1.19, (w * 1.58) / stripes, 0.33, 0.13, stripe);
        }
        a.beam(w - 0.21, 3.31, d, w - 0.21, 3.31, d + 1.35, 0.14, iron);
        a.box(w - 0.21, 2.72, d + 0.95, 0.19, 0.92, 0.88, shade(shutter, 1.14));
      } else if ((plan.south || chalet || region === 'french') && levels > 1) {
        const y = 0.36 + h / levels;
        a.box(0, y, d + 0.27, w * 1.62, 0.22, 0.85, trim);
        a.box(0, y + 0.98, d + 0.66, w * 1.62, 0.13, 0.12, iron);
        for (let k = -5; k <= 5; k++) a.box(w * k * 0.15, y + 0.47, d + 0.66, 0.095, 0.96, 0.11, iron);
        if (flat) {
          a.box(0, y + 0.93, d + 0.34, 2.62, 2.14, 0.99, shutter);
          for (let i = -1; i <= 1; i++) a.box(i * 0.77, y + 1.29, d + 0.85, 0.58, 1.05, 0.1, 0x526e71);
          a.box(0, y + 2.05, d + 0.36, 2.98, 0.17, 1.21, shade(shutter, 0.78));
        }
      }
    });
    a.local(0, 0, 0, (s * Math.PI) / 2, () => {
      for (let k = 0; k < levels; k++) {
        const y = 1.52 + (k * h) / levels;
        if (urban) panel(0, y - 1.16, w + 0.082, 2 * d, 0.16, trim);
        for (const i of [-1, 1]) {
          const x = d * 0.51 * i;
          panel(x, y, w + 0.041, 1.1, 1.36, shed ? timber : (v + i + k + 9) % 7 === 0 ? 0xf8b871 : glaze);
          panel(x, y - 0.7, w + 0.094, 1.35, 0.15, shed ? timber : trim);
          if (!shed) {
            panel(x, y + 0.07, w + 0.082, 1.04, 0.087, trim);
            panel(x, y, w + 0.094, 0.086, 1.31, trim);
            for (const sign of [-1, 1]) panel(x + sign * 0.706, y, w + 0.06, 0.35, 1.38, shutter);
          }
        }
      }
      if (urban && !stepped && !flat) {
        panel(0, h + 0.42, w + 0.085, 0.74, 0.7, glaze);
        panel(0, h + 0.062, w + 0.13, 0.97, 0.18, trim);
        if (v % 3 === 1) {
          const y = h / levels + 0.26;
          a.box(0, y, w + 0.3, d * 1.61, 0.18, 0.82, trim);
          a.box(0, y + 0.89, w + 0.68, d * 1.63, 0.1, 0.14, iron);
          for (let j = -4; j <= 4; j++) panel(j * d * 0.196, y + 0.43, w + 0.7, 0.112, 0.89, iron);
        }
      }
    });
  }
  if (flat) {
    a.box(0, h, 0, 2 * w + 0.33, 0.22, 2 * d + 0.33, trim);
    for (const sign of [-1, 1]) {
      a.box(w * sign, h + 0.27, 0, 0.21, 0.57, 2 * d + 0.21, plaster);
      a.box(0, h + 0.27, d * sign, w * 2, 0.57, 0.21, plaster);
    }
    // Walkable Maltese roofs often have a separate stair head, cistern
    // or working terrace. Break up the silhouette of neighbouring lots.
    if (v % 4 !== 0) {
      const x = v % 2 ? w * 0.56 : -w * 0.56;
      a.box(x, h + 0.83, 0, 2.06, 1.54, 2.56, shade(plaster, 0.89));
      a.box(x, h + 1.61, 0, 2.24, 0.22, 2.73, trim);
      panel(x, h + 0.8, 1.31, 0.72, 1.26, shutter);
    }
    if (v % 3 === 0) {
      a.cone(-w * 0.39, h + 0.12, d * 0.39, 0.76, 0.68, 1.16, 8, 0xbf774d);
      a.cone(-w * 0.39, h + 1.28, d * 0.39, 0.68, 0.23, 0.42, 8, 0xd48b57);
    }
    return;
  }
  const over = chalet ? 0.5 : 0.24;
  a.tag = snow ? 0 : 3;
  if (stepped) {
    for (const s of [-1, 1]) {
      a.box(
        (s * w) / 2,
        h + rise / 2,
        0,
        Math.hypot(w, rise) + 0.16,
        0.27,
        d * 2,
        roof,
        -s * Math.atan2(rise, w),
      );
      for (let i = 0; i < 5; i++) {
        const y = h + (rise * (i + 0.5)) / 5,
          span = w * (1 - i * 0.205);
        a.box(0, y, s * d, 2 * span, rise / 5 + 0.03, 0.24, plaster);
        a.box(0, y + rise / 10, s * d, 2 * span + 0.11, 0.11, 0.28, trim);
      }
      a.box(0, h + 0.82, s * (d + 0.14), 0.81, 1.1, 0.07, glaze);
    }
  } else if (urban && v % 4 === 2) {
    // A clipped hip on larger corner plots, with a light stone cornice.
    const W = w + over,
      D = d + over,
      r = w * 0.49;
    for (const s of [-1, 1]) {
      a.quad(
        [
          [-s * W, h, s * D],
          [s * W, h, s * D],
          [s * r, H, 0],
          [-s * r, H, 0],
        ],
        roof,
      );
      a.quad(
        [
          [s * W, h, s * D],
          [s * W, h, -s * D],
          [s * r, H, 0],
        ],
        shade(roof, 0.95),
      );
      for (const side of [-1, 1]) a.beam(s * r, H, 0, s * W, h, side * D, 0.18, shade(roof, 1.17));
    }
    a.box(0, H, 0, 2 * r, 0.21, 0.23, shade(roof, 1.13));
    a.box(0, h - 0.13, 0, 2 * W, 0.28, 2 * D, trim);
  } else {
    for (const s of [-1, 1]) {
      a.quad(
        [
          [s * w, h, -s * d],
          [s * w, H, 0],
          [s * w, h, s * d],
        ],
        plaster,
      );
      const pitch = Math.atan2(rise, d);
      a.box(
        0,
        h + rise * 0.5,
        s * d * 0.5,
        2 * (w + over),
        region === 'irish' ? 0.42 : 0.24,
        Math.hypot(rise, d) + over,
        roof,
        0,
        pitch * s,
      );
      a.box(0, h - 0.06, s * (d + 0.1), 2 * (w + over), 0.19, 0.24, shade(roof, 0.78));
      if (!snow && !shed)
        for (let i = 1; i <= 3; i++)
          a.box(
            0,
            h + (rise * i) / 4 + 0.12,
            s * d * (1 - i / 4),
            2 * (w + over),
            0.08,
            0.11,
            shade(roof, 1.13),
          );
    }
    a.box(0, H + 0.1, 0, 2 * (w + over), 0.23, 0.32, shade(roof, 1.13));
    if (!plan.south && urban && v % 3 !== 1) {
      for (const k of [-1, 1]) {
        a.box(k * w * 0.51, h + 0.94, d * 0.57, 1.19, 1.38, 1.44, plaster);
        panel(k * w * 0.51, h + 1.18, d * 0.57 + 0.746, 0.72, 0.76, glaze);
        a.box(k * w * 0.51, h + 1.7, d * 0.53, 1.5, 0.23, 1.93, shade(roof, 0.79), 0, 0.19);
      }
    }
  }
  a.tag = 0;
  if (!shed) {
    const x = w * (v % 3 === 0 ? -0.6 : 0.53),
      height = H + (v % 2) * 0.34;
    a.box(x, height - 0.62, -0.43, 0.69, 2.46, 0.72, 0x814838);
    a.box(x, height + 0.62, -0.43, 0.91, 0.21, 0.92, snow ? 0xeeedf1 : 0xd2966b);
    if (urban)
      for (const s of [-1, 1]) a.cone(x + s * 0.19, height + 0.72, -0.43, 0.164, 0.17, 0.43, 6, 0x794131);
  }
}

function streetDetails(
  a: Sculpt,
  w: number,
  d: number,
  h: number,
  v: number,
  store: boolean,
  trim: number,
  shutter: number,
  plan: District,
) {
  // A shallow sidewalk, limestone corners and kerb, with a worn front step.
  a.box(0, -0.35, d + 0.53, 2 * w + 0.22, 0.91, 1.51, 0x998876);
  a.box(0, 0.045, d + 1.23, 2 * w + 0.22, 0.16, 0.19, 0xc8b39d);
  a.box(0, 0.15, d + 0.25, 1.63, 0.33, 0.57, 0xb29877);
  for (const sign of [-1, 1]) {
    a.box(sign * (w - 0.09), h * 0.5, d, 0.24, h, 0.19, trim);
    if (v % 3 === 0)
      for (let k = 0.7; k < h; k += 1.18) a.box(sign * (w - 0.19), k, d, 0.41, 0.55, 0.24, trim);
  }
  if (store || v % 5 === 2) {
    // Hanging oil lamps, tubs and stacked barrels below each sign.
    const x = -(w - 0.43);
    a.beam(x, 3.18, d, x, 3.18, d + 1.32, 0.095, iron);
    a.beam(x, 2.66, d, x, 3.18, d + 0.63, 0.084, iron);
    a.box(x, 2.69, d + 1.16, 0.29, 0.63, 0.29, 0xffce72);
    a.cone(x, 2.99, d + 1.16, 0.4, 0.1, 0.23, 4, iron, 0.785);
    a.box(x, 2.39, d + 1.16, 0.4, 0.12, 0.4, iron);
    for (let i = 0; i < 1 + (v % 2); i++) {
      const u = x + 0.32 + i * 0.87;
      a.cone(u, 0.1, d + 0.66, 0.41, 0.44, 0.98, 8, 0x996039);
      for (const y of [0.24, 0.96]) a.cone(u, y, d + 0.66, 0.44, 0.46, 0.095, 8, iron);
    }
    if (store) {
      a.box(w * 0.61, 0.53, d + 0.68, 1.64, 0.83, 0.87, 0x9e653e);
      a.box(w * 0.61, 0.91, d + 0.68, 1.79, 0.17, 0.91, 0xce8d50);
      for (let i = 0; i < 4; i++)
        a.cone(w * 0.61 + i * 0.37 - 0.53, 0.99, d + 0.68, 0.23, 0.16, 0.31, 6, i % 2 ? 0xb8441b : 0xd1991f);
    }
  } else if (h > 5.9 && plan.south && v % 2 === 1) {
    const rail = 4.58;
    for (let i = 0; i < 5; i++) {
      const x = w * (i - 2) * 0.313;
      a.box(
        x,
        rail - 0.61,
        d + 0.79,
        w * 0.257,
        1.03 + (i % 2) * 0.49,
        0.08,
        i % 2 ? 0xf0e3c4 : cloth[(v + i) % 5],
        0,
        -0.07,
      );
    }
  } else if (!store) {
    const x = -(w * 0.71);
    a.cone(x, 0.12, d + 0.73, 0.29, 0.51, 0.65, 6, 0xb46947);
    a.cone(x, 0.73, d + 0.73, 0.53, 0.33, 0.86, 7, 0x3e572b);
    a.cone(x, 1.55, d + 0.73, 0.35, 0.11, 0.43, 7, 0x758941);
  }
  if (plan.south && !store && v % 4 === 0) {
    // Tile inset and a recessed, wrought-iron doorway under a stone lintel.
    a.box(0, 1.31, d + 0.08, 1.32, 2.53, 0.076, shutter);
    for (const side of [-1, 1]) a.box(side * 0.76, 1.43, d + 0.1, 0.19, 2.56, 0.29, trim);
    a.cone(0, 2.64, d + 0.08, 0.97, 0.82, 0.22, 8, trim);
  }
}

// Broken cloister at Santa Engracia, shorter surviving bell wall at San
// Agustín. Two arcades enclose the rubble instead of a solid roof.
function cloister(a: Sculpt, east: number) {
  const brick = east ? 0xb05b3c : 0xab7655,
    coping = 0xf0c593,
    dark = 0x4e302b;
  a.box(0, -0.39, 0, 9.42, 1.34, 7.8, 0x8a7058);
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const x = i * 2.93,
        z = side * 3.25;
      for (const s of [-1, 1]) {
        const h = side === 1 && i === 1 && s === 1 ? 1.4 : 2.98;
        a.box(x + s * 1.24, h * 0.5, z, 0.44, h, 0.7, brick);
        a.box(x + s * 1.24, h, z, 0.51, 0.22, 0.88, coping);
      }
      if ((side === 1 && i === 1) || (side === -1 && i === 0 && east)) continue;
      a.local(x, 3.07, z, 0, () => masonryArch(a, 1.04, 1.17, 0.36, 0.195, brick, 1.84, 9));
      a.box(x, 4.93, z, 2.91, 0.19, 0.9, coping);
      if (i < 0 || side < 0) {
        a.box(x, 5.85, z, 2.91, 1.68, 0.74, brick);
        for (const u of [-0.74, 0, 0.74]) a.box(x + u, 5.9, z + side * 0.38, 0.32, 1.09, 0.06, dark);
        a.box(x, 6.74, z, 3, 0.22, 1, 0x783c2d);
      }
    }
  }
  for (let i = 0; i < 7; i++) {
    a.box(-4.27, 2.89, i - 3, 0.72, 5.9, 1, brick);
    const h = 1.76 + (i % 4) * 0.32;
    a.box(4.23, h / 2, i - 3, 0.63, h, 1, brick);
    a.beam(-4.1, 5.5, i - 3, i % 3 === 0 ? 3.8 : -0.77, 4.42 - (i % 3), i - 2.9, 0.3, dark);
  }
  for (let i = 0; i < 32; i++)
    a.box(
      Math.sin(i * 2) * 3.6,
      0.36 + 0.38 * (i % 4),
      2.7 * Math.cos(i * 7),
      0.92,
      0.64,
      0.82,
      i % 3 === 0 ? coping : brick,
      i * 0.73,
      0,
      i * 0.6,
    );
  const top = east ? 5.61 : 8.12;
  a.local(east ? 2.91 : -2.91, 0, -2.65, 0, () => {
    a.box(0, top / 2, 0, 2.86, top, 2.61, brick);
    a.box(0, top, 0, 3.23, 0.31, 2.91, coping);
    for (const k of [-1, 1]) a.box(k * 1.09, top + 1, 0, 0.62, 1.93, 2.53, brick);
    a.local(0, top + 1.86, 0, 0, () => masonryArch(a, 0.78, 0.75, 1.27, 0.23, brick, 1.12, 8));
    a.cone(0, top + 0.72, 0, 0.6, 0.21, 1.24, 8, 0x806239);
    a.box(0, top + 1.98, 0, 0.18, 1.49, 0.18, dark);
    a.box(0, top + 3, 0, 3.11, 0.29, 3.04, coping);
    a.cone(0, top + 3.1, 0, 2.06, 0.07, 1, 4, east ? 0x36505a : 0x973f28, Math.PI * 0.25);
    a.box(0, top + 4.52, 0, 0.11, 1.32, 0.11, iron);
    a.box(0, top + 4.71, 0, 0.83, 0.11, 0.11, iron);
  });
}
