import { coastalTower, moorings, seaColour } from './shore-art';
import { groveTrees } from './groves';
import { verges } from './verges';
import { aqueduct, casilino, localHouse } from './regional-art';
import { Surface } from './district';
import { tower, type MillSite } from './windmill';
import { lakeDepth } from './ice';
import type { Building } from './regiment';
import { touches } from './engineering';
import { bivouac, fires, millSite } from './camp';
import type { FieldEngineering } from './field-engineering';
import { country, type Feature } from './geography';
import { drawSite } from './field-sites';
import { citadel, curtainWall, desertHouse, palm, pyramid, townhouse, outcrop } from './landmark-art';
import { scene, mapOffset } from './road';
import { arena, river, decks, landscape, parcels } from './world';
import * as T from 'three';
import { bridgeOfBoats } from './fleet';
import {
  clamp,
  ground,
  randomStream,
  road,
  extent,
  brook,
  bankWidth,
  channelFront,
  fieldPlot,
  bridgeWidth,
  bridgeKind,
  fork,
  signalHills,
  existingForts,
} from './world';
import { Sculpt, shade } from './mesh';

export function surface(map: number) {
  const texture = document.createElement('canvas');
  const EXTENT = extent(map),
    land = country(map),
    bounds = arena(map);
  const district = parcels[map - mapOffset],
    type = scene(map)?.field?.type;
  const res = 2048;
  texture.width = texture.height = res;
  const ctx = texture.getContext('2d')!;
  const data = ctx.createImageData(res, res);
  const rng = randomStream(751 + map);
  const s = res / (EXTENT * 2);
  const grain = (n: number) => {
    let k = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    k = Math.imul(k ^ (k >>> 16), 0x45d9f3b);
    return ((k ^ (k >>> 16)) & 0xffff) / 65535;
  };
  function noise(x: number, z: number) {
    const i = Math.floor(x),
      j = Math.floor(z);
    const a = x - i,
      b = z - j,
      h = i + j * 1647;
    return (
      ((1 - a) * grain(h) + a * grain(h + 1)) * (1 - b) +
      ((1 - a) * grain(h + 1647) + a * grain(h + 1648)) * b
    );
  }
  const snow =
    land?.surface ??
    (landscape(map) === 1 ? [226, 211, 181] : landscape(map) === 2 ? [182, 208, 227] : [203, 213, 226]);
  const dirt = land?.track ?? (landscape(map) === 1 ? [141, 116, 94] : [151, 133, 125]);
  const water =
    landscape(map) === 1 ? [111, 129, 128] : landscape(map) === 2 ? [88, 139, 173] : [103, 153, 185];
  const sand = land?.season === 'desert';
  const local = land?.district;
  const cobbles = sand
    ? [191, 149, 99]
    : land?.season === 'winter'
      ? [149, 150, 154]
      : local?.south
        ? [154, 136, 119]
        : [128, 120, 115];
  const fields =
    local?.crops ??
    (land?.season === 'summer'
      ? [
          [184, 185, 92],
          [141, 113, 70],
          [201, 155, 72],
          [116, 140, 55],
        ]
      : landscape(map) === 1
        ? [
            [205, 182, 126],
            [154, 111, 74],
            [182, 147, 78],
            [137, 139, 87],
          ]
        : landscape(map) === 2
          ? [
              [169, 173, 162],
              [134, 123, 115],
              [187, 163, 128],
              [145, 157, 139],
            ]
          : [
              [180, 180, 155],
              [147, 124, 108],
              [202, 166, 105],
              [152, 165, 134],
            ]);
  const channels = Array.from({ length: res }, (_, i) => (river(map) ? brook(i / s - EXTENT, map) : -1000));
  for (let j = 0; j < res; j++) {
    const z = j / s - EXTENT;
    const track = road(z, map);
    const left = fork(z, map, -1),
      right = fork(z, map, 1);
    for (let i = 0; i < res; i++) {
      const x = i / s - EXTENT;
      const noiseFine = noise(x * 2.5, z * 2.5);
      const medium = noise(x * 0.62, z * 0.62);
      const patch = noise(x * 0.155, z * 0.155);
      const wide = noise(x * 0.063, z * 0.063);
      const grain = (rng() - 0.5) * 9;
      const d = Math.abs(x - track);
      const side = x < 0 ? left : right;
      const lane = Math.abs(x - side);
      const route = local?.surfaceAt(x, z) ?? Surface.Land;
      const paved = route === Surface.Street ? 3 : (land?.paving?.(x, z) ?? 0);
      const plot = fieldPlot(x, z, map, channels[i], track, side, paved, route);
      const cross = Math.min(
        local ? (route >= Surface.Lane ? 0.4 : Infinity) : Math.abs(z - 12 - Math.sin(x * 0.22) * 1.5),
        land ? Math.abs(z - bounds.rear + 1.8 - Math.sin(x * 0.18) * 0.38) : Infinity,
      );
      const verge = (medium - 0.48) * 1.75 + (noiseFine - 0.5) * 0.5;
      const bare = Math.max(
        z < 10 ? 0.87 - (lane - 0.9) * 0.66 + verge : -1,
        1 - (d - 1.5) * 0.6 + verge,
        0.7 - (cross - 0.85) * 0.65 + verge,
        (patch * 0.68 +
          medium * 0.21 +
          noiseFine * 0.11 -
          (land && land.season !== 'winter' ? 0.64 : landscape(map) === 1 ? 0.465 : 0.64)) *
          5.7,
        (Math.max(Math.abs(x) - bounds.right + 2, Math.abs(z) + bounds.front - 5) * 0.042 +
          medium * 0.6 +
          wide * 0.4 -
          0.51) *
          1.7,
      );
      const rut =
        Math.max(0, 1 - Math.abs(d - 0.98) * 4.7) * 23 +
        (z < 10 ? Math.max(0, 1 - Math.abs(lane - 0.74) * 5) * 16 : 0) +
        Math.max(0, 1 - Math.abs(cross - 0.7) * 4.9) * 13;
      const t = clamp(Math.floor(bare * 5) / 5, 0, 1);
      const row = plot % 2 ? x + z * (district?.tilt ?? 0.224) : z - x * (district?.tilt ?? 0.178);
      const ridged = plot ? Math.abs((((row + 150) * 1.38) % 1) - 0.5) : 0;
      const groundCover = plot
        ? clamp(
            (sand && local?.study?.watered ? 1.05 : landscape(map) === 1 ? 0.95 : 0.65) +
              (wide - 0.52) * 0.42 -
              (patch - 0.42) * 0.72 +
              medium * 0.23 -
              ridged * 0.77,
            0,
            1,
          )
        : 0;
      const furrow = plot
        ? ridged < 0.137
          ? 17
          : ridged > 0.4
            ? -8
            : 0
        : landscape(map) === 1 && d > 6 && z < 10 && Math.abs(Math.sin((x - z * 0.27) * 2.45)) < 0.31
          ? 17
          : 0;
      const ripple =
        sand && wide > 0.38 && bare < 0.2
          ? Math.sin((z + x * 0.23 + wide * 3.1 + patch * 0.37) * 2.27) * (wide - 0.38) * 21
          : 0;
      // Stagger the joints of the street stones. Leave wheel tracks
      // exposed so the faster approach roads remain legible in town.
      let joint = 0;
      if (paved) {
        const r = z * 1.34,
          u = x * 0.84 + (Math.floor(r) & 1) * 0.5;
        const grout = u - Math.floor(u) < 0.17 || r - Math.floor(r) < 0.15;
        const colour = (Math.floor(u) * 11 + Math.floor(r) * 7) & 7;
        joint = (paved === 2 ? 13 : paved === 3 ? -6 : 0) + (grout ? -30 : 3) + colour * 1.8;
      }
      const tone =
        Math.round(
          ((noiseFine - 0.5) * 14 +
            (medium - 0.5) * 13 +
            (patch - 0.5) * 19 +
            (wide - 0.5) * 24 +
            grain -
            rut -
            furrow +
            ripple) /
            5,
        ) * 5;
      const frozen = land?.lakes ? lakeDepth(land.lakes, x, z) : -1;
      const drift = frozen >= 0 && patch + medium * 0.25 > 1.016;
      const crystal =
        (medium - 0.5) * 23 +
        grain * 0.68 +
        (wide - 0.5) * 32 +
        (Math.abs((x + z * 0.44) % 4.2) < 0.22 ? 9 : 0);
      const shore = Math.abs(z - channels[i]) - bankWidth[map] + (noiseFine - 0.5) * 0.35;
      for (let k = 0; k < 3; k++) {
        const raw = snow[k] * (1 - t) + dirt[k] * t;
        const paving = paved ? cobbles[k] + joint : raw;
        const base = paved
          ? paving + (raw - paving) * (local?.urban ? t * 0.19 : Math.max(t * 0.49, d < 1.6 ? 0.75 : 0))
          : raw;
        const shade =
          !district || paved || bare > 0.48
            ? 0
            : type === 'Marsh' || type === 'Forest'
              ? Math.max(0, wide + patch * 0.49 - 0.64) *
                (type === 'Marsh' ? [54, 36, 9][k] : [43, 36, 27][k])
              : type === 'Pass' || type === 'Ridge'
                ? Math.max(0, wide + 0.23 * medium - 0.45) * [19, 22, 6][k]
                : 0;
        const mud = local?.marsh && !paved && z < -11 && d > 2.6 && lane > 1.85 && route < Surface.Lane;
        const stream = route === Surface.Stream && d > 2.55 && lane > 1.95;
        const field = stream
          ? [77, 116, 119][k] + tone
          : route === Surface.Bank && d > 2.5 && lane > 2
            ? (local?.frost ? [142, 151, 122] : [102, 124, 73])[k] + tone + patch * 12
            : mud && wide + 0.32 * patch > 0.69
              ? [78, 112, 106][k] + tone * 0.82
              : (plot ? raw * (1 - groundCover) + fields[plot - 1][k] * groundCover : base) + tone - shade;
        data.data[4 * (j * res + i) + k] =
          frozen > 0
            ? frozen < 0.12 + noiseFine * 0.071 || drift
              ? (k === 0 ? 182 : k === 1 ? 215 : 229) + crystal * 0.54
              : (k === 0 ? 84 : k === 1 ? 158 : 191) + crystal + (1 - frozen) * 31
            : shore < -0.15
              ? water[k] + tone * 0.64 + (medium > 0.72 ? 21 : 0)
              : shore < 0.3
                ? water[k] * 0.42 + snow[k] * 0.58 + tone
                : shore < 0.97
                  ? field * 0.9
                  : field;
      }
      data.data[4 * (j * res + i) + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  ctx.translate(res / 2, res / 2);
  ctx.scale(s, s);
  if (local) {
    for (const water of local.streams) {
      ctx.beginPath();
      for (const [x, z] of water) ctx.lineTo(x, z);
      for (const [width, ink] of [
        [6.6, '#4e632d5c'],
        [4.1, '#434838cc'],
        [3.55, '#cbc09596'],
        [3.18, '#6893a2c4'],
        [1.9, '#346c7f77'],
      ] as const) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = width;
        ctx.stroke();
      }
      // Paint light riffles over the ford and the deeper thread of water.
      const marks = randomStream(map + 33);
      for (let j = 1; j < water.length; j++) {
        const [x, z] = water[j - 1],
          [u, v] = water[j],
          len = Math.hypot(x - u, z - v);
        for (let k = 0; k < len; k += 0.64) {
          const px = x + ((u - x) * k) / len,
            pz = z + ((v - z) * k) / len;
          const track = Math.min(Math.abs(px - road(pz, map)), Math.abs(px - fork(pz, map, px < 0 ? -1 : 1)));
          if (track < 2.58) {
            ctx.fillStyle = '#ddc78b96';
            ctx.fillRect(px - 0.46, pz - 1.83, 0.97, 3.65);
          }
          ctx.fillStyle = marks() < 0.3 ? '#4d6456dd' : '#effafa85';
          ctx.fillRect(px, pz + 3 * (marks() - 0.5), 0.33 + 0.87 * marks(), 0.14);
        }
      }
    }
    // Paired wagon ruts follow each secondary road, including cross streets.
    ctx.lineJoin = 'round';
    if(local.blocks){
      // Set the roadbed into the paving. A pale kerb either side and
      // paired gutters help read the continuous streets through a square.
      ctx.save();
      ctx.beginPath();
      for(const line of local.lanes) {
        ctx.moveTo(...line[0]);
        for(let i=1;i<line.length;i++)ctx.lineTo(...line[i]);
      }
      for (const [size,color] of [[8.78,'#38242866'],[8.39,'#e5c9a591'],[7.48,'#291d1b83'],[7.08,'#797169aa']] as const){
        ctx.lineWidth=size;
        ctx.strokeStyle=color;
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const line of local.lanes) {
      ctx.beginPath();
      for (const [x, z] of line) ctx.lineTo(x, z);
      ctx.lineWidth = local.urban ? 3.9 : 2.28;
      ctx.strokeStyle = local.urban ? '#49372751' : '#704b2e67';
      ctx.stroke();
      ctx.lineWidth = local.urban ? 3.32 : 1.62;
      ctx.strokeStyle = local.urban ? '#e2c69754' : '#edca8a94';
      ctx.stroke();
    }
  }
  if (land?.lakes) {
    const rnd = randomStream(1721 + map);
    ctx.save();
    ctx.beginPath();
    for (const l of land.lakes) {
      ctx.moveTo(l.x + l.w, l.z);
      ctx.ellipse(l.x, l.z, l.w, l.d, 0, 0, 2 * Math.PI);
    }
    ctx.clip();
    for (const l of land.lakes) {
      for (let i = 0; i < l.d * l.w * 0.71; i++) {
        const x = l.x + (rnd() * 2 - 1) * l.w,
          z = l.z + (rnd() * 2 - 1) * l.d;
        ctx.fillStyle = rnd() < 0.83 ? '#e2faff85' : '#163e5b58';
        ctx.fillRect(x, z, 0.21 + rnd() * 2.29, 0.06 + rnd() * 0.13);
      }
      for (let i = 0; i < 10; i++) {
        const cx = l.x + (rnd() * 2 - 1) * l.w,
          cz = l.z + (rnd() * 2 - 1) * l.d;
        for (let k = 0; k < 3; k++) {
          const a = k * 2.094 + rnd();
          let x = cx,
            z = cz;
          ctx.beginPath();
          ctx.moveTo(x, z);
          for (let j = 0; j < 4; j++) {
            const bend = a + (rnd() - 0.5) * 1.24;
            x += Math.cos(bend) * (1 + rnd());
            z += Math.sin(bend) * (1 + rnd());
            ctx.lineTo(x, z);
          }
          ctx.lineWidth = 0.24;
          ctx.strokeStyle = '#1c628278';
          ctx.stroke();
          ctx.lineWidth = 0.11;
          ctx.strokeStyle = '#d9f7ffc8';
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  if (river(map))
    for (let i = 0; i < 800; i++) {
      const x = (rng() - 0.5) * bounds.right * 2,
        z = brook(x, map) + (rng() - 0.5) * 3.3;
      ctx.fillStyle = rng() < 0.8 ? '#e8faff64' : '#3146605a';
      ctx.fillRect(x, z, 0.13 + rng() * 1.98, 0.12 + rng() * 0.21);
    }
  if (river(map))
    for (let i = 0; i < 64; i++) {
      let x = (rng() - 0.5) * 104,
        z = brook(x, map) + rng() * 2.9 - 1.45;
      ctx.beginPath();
      ctx.moveTo(x, z);
      for (let j = 0; j < 5; j++) ctx.lineTo((x += 0.17 + rng() * 0.46), (z += rng() - 0.5));
      ctx.lineWidth = 0.1;
      ctx.strokeStyle = '#d4e7ffad';
      ctx.stroke();
    }
  // Worn tracks, prints, snow clumps, fine debris.
  for (let i = 0; i < 15200; i++) {
    const x = (rng() - 0.5) * (land ? bounds.right * 2 : 142),
      z = land ? bounds.front + rng() * (bounds.rear - bounds.front) : (rng() - 0.5) * 99;
    ctx.fillStyle = rng() < 0.55 ? '#32415a24' : '#ffffff72';
    ctx.fillRect(x, z, 0.05 + rng() * 0.34, 0.07 + rng() * 0.18);
  }
  for (let k = 0; k < 28; k++) {
    let x = (rng() - 0.5) * 56,
      z = 21,
      dr = (rng() - 0.5) * 0.65;
    ctx.fillStyle = '#51463a3b';
    for (let i = 0; i < 12 + rng() * 50; i++) {
      ctx.fillRect(x + (i % 2 ? 0.12 : -0.12), z, 0.14, 0.29);
      x += dr;
      z -= 0.65 + rng() * 0.2;
      dr += rng() * 0.1 - 0.05;
    }
  }
  if (land?.coast) seaColour(ctx,land.coast,EXTENT,map);
  function ao(x: number, z: number, w: number, d: number, alpha = 0.42) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(w, d);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, 'rgba(23,29,46,' + alpha + ')');
    gradient.addColorStop(1, 'rgba(23,29,46,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const grid = land ? 460 : 328;
  const geo = new T.PlaneGeometry(EXTENT * 2, EXTENT * 2, grid, grid);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  // The walking surface includes the stone deck. The underlying river bed
  // stays low and uninterrupted so daylight shows through all five arches.
  const span = bridgeKind(map, 0) === 'roman' ? brook(0, map) : Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      run = Math.abs(z - span);
    let y = Math.abs(x) < 4.6 && run < 11.6 ? -0.47 * clamp((6.1 - run) / 1.4, 0, 1) : ground(x, z, map);
    if (river(map) && z > channelFront[map]-1 && z < -13) {
      const q = Math.abs(z-brook(x,map));
      if(q < bankWidth[map] && decks[map].some(v=>Math.abs(v-x)<bridgeWidth(v)*.5+.7 && (bridgeKind(map,v)==='timber'||bridgeKind(map,v)==='pontoon')))
        y -= .51*clamp((bankWidth[map]-q)/1.1,0,1);
    }
    pos.setY(i,y);
  }
  geo.computeVertexNormals();
  const tex = new T.CanvasTexture(texture);
  tex.flipY = false;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  return { tex, geo, ao };
}

export type Glow = { x: number; y: number; z: number; size: number; fire: boolean };
export type Setting = ReturnType<typeof village>;
export function village(map: number, hasCamp = true) {
  const land = surface(map);
  const place = country(map),
    bounds = arena(map),
    winter = !place || place.season === 'winter',
    sand = place?.season === 'desert';
  const district = scene(map)?.field?.type;
  const streets = district === 'City' || district === 'Town' || district === 'Fortress';
  const fringe = place ? bounds.right + 6 : 68,
    beyond = place ? arena(map).front - 41 : -68;
  const art = new Sculpt();
  const trees: { building?: Feature; deck?: boolean; x: number; z: number; start: number; end: number; hidden?: boolean }[] = [];
  const rng = randomStream(1037 + map * 813);
  const floor = (x: number, z: number) => ground(x, z, map);
  const variants = randomStream(4471 + map * 53);
  const windows: Glow[] = [],
    smoke: number[][] = [];
  const timber = 0x603d34,
    iron = 0x2b2731,
    snow = winter ? 0xe5edf6 : sand ? 0xcf9555 : place.season === 'ash' ? 0x4d4143 : 0x96634b,
    planks = 0x96603d,
    slate = 0x4c526a,
    gold = 0xffcb62;
  const glow = (x: number, y: number, z: number, size: number, fire = false) => {
    const [wx, wy, wz] = art.world(x, y, z);
    windows.push({ x: wx, y: wy, z: wz, size, fire });
  };
  function luminous(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    art.tag = 1;
    art.box(x, y, z, w, h, d, c);
    art.tag = 0;
  }
  function gable(w: number, h: number, d: number, rise: number, roof: number, wall: number) {
    const half = w / 2 + 0.52;
    const len = Math.hypot(half, rise);
    for (const side of [-1, 1]) {
      const x = side * half * 0.5,
        theta = -side * Math.atan2(rise, half);
      art.box(x, h + rise / 2, 0, len, 0.37, d + 1, roof, theta);
      art.tag = winter ? 0 : 3;
      art.box(x, h + rise / 2 + 0.27, 0, len + 0.04, 0.23, d + 1.06, winter ? snow : roof, theta);
      art.tag = 0;
      for (let k = 0; k < 7; k++)
        art.box(side * half, h - 0.03, (rng() - 0.5) * d, 0.21, 0.2 + rng() * 0.52, 0.12, snow);
      const z = (d / 2) * side;
      art.quad(
        [
          [-w / 2, h - 0.12, z],
          [w / 2, h - 0.12, z],
          [0, h + rise, z],
        ],
        wall,
      );
      art.box(0, h + rise * 0.4, z, 0.2, rise, 0.26, timber);
    }
    art.box(0, h + rise + 0.28, 0, 0.41, 0.25, d + 1.2, snow);
  }
  function windowAt(x: number, y: number, z: number, yaw: number, tall = false) {
    art.local(x, y, z, yaw, () => {
      const h = tall ? 2.32 : 1.18;
      art.box(0, 0, 0, 1.15, h + 0.26, 0.19, timber);
      luminous(0, 0, 0.11, 0.83, h, 0.12, rng() < 0.8 ? 0xffb54a : 0xffdf96);
      art.box(0, 0, 0.19, 0.1, h, 0.09, timber);
      art.box(0, 0.07, 0.19, 0.92, 0.11, 0.09, timber);
      art.box(0, -h * 0.5, 0.15, 1.23, 0.1, 0.36, snow);
      glow(0, 0, 0.33, 2.65);
    });
  }
  function house(x: number, z: number, yaw: number, church = false, tint = 0xc49778) {
    if (sand) {
      land.ao(x, z, 7.4, 6.4, 0.68);
      art.local(x, floor(x, z), z, yaw, () => desertHouse(art, 4.35, 3.6, 5.6, Math.floor(variants() * 60)));
      return;
    }
    const w = church ? 7.5 : 7 + rng() * 1.5,
      d = church ? 12 : 5 + rng() * 2,
      h = church ? 6 : 3.38 + rng() * 1.32;
    land.ao(x, z, w * 1.2, d * 1.05, 0.7);
    art.local(x, floor(x, z), z, yaw, () => {
      art.tag = 5;
      art.box(0, h / 2 - 0.4, 0, w, h + 0.8, d, tint);
      art.tag = 2;
      art.box(0, -1.32, 0, w + 0.46, 3.82, d + 0.46, 0x797078);
      art.tag = 0;
      for (const side of [-1, 1]) {
        for (const other of [-1, 1]) art.box((side * w) / 2, h / 2, (other * d) / 2, 0.29, h, 0.29, timber);
        for (const f of [0.17, 0.88]) art.box(0, h * f, 0, w + 0.22, 0.22, d + 0.22, timber);
        for (let k = 0; k < (church ? 4 : 2); k++)
          windowAt(
            (side * w) / 2,
            h * 0.52,
            -d * 0.5 + 1.66 + (k * (d - 3.32)) / (church ? 3 : 1),
            (side * Math.PI) / 2,
            church,
          );
        windowAt(side * w * 0.31, h * 0.48, d / 2, 0);
        windowAt(side * w * 0.3, h * 0.48, -d / 2, Math.PI);
        if (!church) {
          art.beam(-w * 0.44, h * 0.87, side * d * 0.5, -w * 0.21, 0.58, side * d * 0.5, 0.18, timber);
          art.beam(w * 0.44, h * 0.87, side * d * 0.5, w * 0.21, 0.58, side * d * 0.5, 0.18, timber);
        }
      }
      art.box(0, 1.32, d / 2, 1.65, 2.64, 0.23, timber);
      for (let i = 0; i < 5; i++) art.box(-0.58 + i * 0.29, 1.22, d * 0.5 + 0.13, 0.24, 2.33, 0.15, planks);
      art.box(0, 0.19, d * 0.5 + 0.5, 2.55, 0.38, 1.15, slate);
      gable(w, h, d, church ? 4.8 : 2.65, church ? slate : 0x8c4939, tint);
      if (church) {
        art.local(0, 0, d * 0.5 + 0.24, 0, () => {
          art.box(0, 5.32, 0, 3.85, 12.2, 3.7, 0xe6d1b5);
          for (let i = 0; i < 3; i++) {
            art.box(0, 7.5 + i * 1.9, 0, 4.15, 0.32, 4.15, slate);
            art.box(0, 7.75 + i * 1.9, 0, 4.26, 0.21, 4.26, snow);
          }
          for (let side = 0; side < 4; side++)
            art.local(0, 0, 0, (side * Math.PI) / 2, () => {
              windowAt(0, 10.38, 1.85, 0);
              art.box(0, 6.55, 1.9, 1.25, 1.25, 0.12, iron, Math.PI / 4);
              art.box(0, 6.55, 2, 0.97, 0.97, 0.1, gold, Math.PI / 4);
              art.box(0, 6.76, 2.1, 0.1, 0.48, 0.08, iron);
              art.box(0.17, 6.5, 2.1, 0.4, 0.1, 0.08, iron);
            });
          art.box(0, 1.69, 1.92, 2.12, 3.4, 0.26, timber);
          art.box(0, 1.61, 2.07, 1.82, 3.23, 0.14, planks);
          art.box(0, 1.67, 2.17, 0.1, 3.24, 0.1, timber);
          art.cone(0, 11.48, 0, 3.45, 1.6, 1.4, 4, slate, Math.PI / 4);
          art.cone(0, 12.77, 0, 1.75, 0.22, 4.6, 8, 0x425279);
          art.cone(0, 17.32, 0, 0.44, 0.15, 0.45, 6, gold);
          art.box(0, 18.4, 0, 0.16, 1.94, 0.16, gold);
          art.box(0, 18.68, 0, 1.25, 0.15, 0.15, gold);
        });
      } else {
        art.box(w * 0.24, h + 2.1, -d * 0.25, 1.05, 3.5, 1, 0x9e5543);
        art.box(w * 0.24, h + 3.9, -d * 0.25, 1.25, 0.36, 1.21, timber);
        art.box(w * 0.24, h + 4.13, -d * 0.25, 1.29, 0.17, 1.25, snow);
        smoke.push(art.world(w * 0.24, h + 4.33, -d * 0.25));
      }
    });
  }
  function datePalm(x: number, z: number, size: number) {
    land.ao(x, z, size * 0.43, size * 0.38);
    palm(art, x, floor(x, z), z, size, variants() * Math.PI * 2);
  }
  function pine(x: number, z: number, size: number) {
    if (sand) return datePalm(x, z, size);
    const y = floor(x, z);
    art.box(x, y + size * 0.34 - 0.4, z, size * 0.064, size * 0.73, size * 0.066, timber);
    const green = [0x1f4546, 0x2c5151, 0x365b5b, 0x183842][Math.floor(rng() * 4)];
    const tiers = size > 5 ? 4 : 3;
    for (let i = 0; i < tiers; i++) {
      const r = size * (0.26 - i * 0.042),
        yy = y + size * (0.18 + i * 0.162);
      const h = size * (0.43 - i * 0.015),
        spin = rng() * 2;
      art.cone(x, yy, z, r, 0, h, 7, green, spin);
      if (winter && size > 4 && Math.abs(x) < 36 && Math.abs(z) < 36) {
        for (let k = 0; k < 8; k++) {
          const angle = spin + k * 0.785;
          const dx = Math.sin(angle),
            dz = Math.cos(angle);
          const l = r * (0.81 + 0.32 * Math.abs(Math.sin(18.3 * k + z)));
          const bx = x + l * dx,
            bz = z + l * dz,
            by = yy - 0.1 + Math.sin(k * 4 + x) * 0.16;
          art.beam(x, yy + h * 0.47, z, bx, by, bz, 0.36, green, r * 0.36);
          art.cone(bx, by - 0.12, bz, r * 0.19, 0, h * 0.37, 5, green, spin);
          art.cone(bx, by + 0.02, bz, r * 0.18, 0, h * 0.37, 5, 0xd1deee, spin);
        }
      }
      if (winter && (i || rng() > 0.27))
        art.cone(x, yy + h * 0.16, z, r * 0.89, 0, h * 0.9, 7, i === tiers - 1 ? 0xf8fbff : 0xd3e3ed, spin);
    }
    land.ao(x, z, size * 0.42, size * 0.42);
  }
  function bare(x: number, z: number, size: number) {
    if (sand) return datePalm(x, z, size * 0.85);
    const y = floor(x, z);
    const wood = rng() > 0.55 ? 0x59403e : 0x978480;
    art.beam(x, y - 0.55, z, x + 0.4, y + size, z, 0.33, wood);
    for (let i = 0; i < 8; i++) {
      const a = rng() * 6.28,
        r = size * (0.19 + rng() * 0.12),
        h = y + size * (0.35 + i * 0.067);
      const u = x + r * Math.cos(a),
        v = z + r * Math.sin(a);
      art.beam(x + 0.19, h, z, u, h + r * 0.68, v, 0.16, wood);
      art.beam(u, h + r * 0.68, v, u + 0.33, h + r * 1.4, v - 0.15, 0.09, wood);
      art.beam(u, h + r * 0.68, v, u + (u - x) * 0.52, h + r * 0.91, v + (v - z) * 0.48, 0.08, wood);
    }
    land.ao(x, z, size * 0.4, size * 0.4);
  }
  function fence(x: number, z: number, x2: number, z2: number, segments: number) {
    const yaw = -Math.atan2(z2 - z, x2 - x);
    for (let i = 0; i <= segments; i++) {
      const a = x + (i * (x2 - x)) / segments,
        b = z + (i * (z2 - z)) / segments;
      const y = floor(a, b), start = art.indexCount;
      art.box(a, y + 0.64, b, 0.24, 1.96, 0.25, timber, 0, 0, yaw);
      art.box(a, y + 1.65, b, 0.27, 0.16, 0.27, snow, 0, 0, yaw);
      if (i < segments) {
        const c = a + (x2 - x) / segments,
          d = b + (z2 - z) / segments;
        for (const h of [0.53, 1.2, 1.31])
          art.beam(a, y + h, b, c, floor(c, d) + h, d, h > 1.2 ? 0.12 : 0.18, h > 1.2 ? snow : planks);
      }
      trees.push({x:a,z:b,start,end:art.indexCount});
    }
  }
  function cart(x: number, z: number, angle: number) {
    art.local(x, landscape(map) === 2 && z > 22 ? 0.43 : floor(x, z), z, angle, () => {
      art.box(0, 0.83, 0, 2.17, 0.26, 3.7, timber);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++)
          art.box(side, 1 + i * 0.23, 0, 0.16, 0.2, 3.7, shade(planks, 0.86 + i * 0.05));
        for (const p of [-1.25, 1.25]) {
          for (let k = 0; k < 10; k++) {
            const a = (k * Math.PI) / 5;
            art.box(
              side * 1.28,
              0.76 + 0.71 * Math.cos(a),
              p + 0.71 * Math.sin(a),
              0.19,
              0.17,
              0.51,
              iron,
              0,
              a,
            );
            art.beam(
              side * 1.28,
              0.76,
              p,
              side * 1.28,
              0.76 + 0.68 * Math.cos(a),
              p + 0.68 * Math.sin(a),
              0.09,
              planks,
            );
          }
          art.box(side * 1.27, 0.76, p, 0.4, 0.32, 0.32, timber);
        }
        art.box(side * 0.8, 0.86, -2.97, 0.13, 0.14, 3.14, planks);
      }
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.56;
        art.box(0.82 * Math.sin(a), 1.72 + 0.95 * Math.cos(a), 0, 0.67, 0.18, 3.56, 0xd6b98f, -a);
      }
    });
    land.ao(x, z, 2.6, 3.6, 0.62);
  }
  function tent(x: number, z: number, angle: number) {
    art.local(x, floor(x, z), z, angle, () => {
      for (const side of [-1, 1]) {
        art.box(side * 1, 1.25, 0, 3.87, 0.14, 4.7, 0xe9d3aa, -side * 1.015);
        art.beam(side * 2.45, 0.02, 2.6, 0, 3.02, 2.34, 0.13, timber);
        art.quad(
          [
            [0, 3, 2.28],
            [side * 0.81, -0.36, 2.28],
            [side * 2, -0.36, 2.28],
          ],
          0xb69579,
        );
      }
      art.box(0, 2.94, 0, 0.17, 0.17, 5.28, timber);
      art.quad(
        [
          [0, 3, -2.27],
          [2, -0.3, -2.27],
          [-2, -0.3, -2.27],
        ],
        0xd5b894,
      );
    });
    land.ao(x, z, 3.6, 4.4);
  }
  function fire(x: number, z: number) {
    const h = floor(x, z);
    art.local(x, h, z, 0, () => {
      art.cone(0, 0, 0, 1.07, 0.84, 0.19, 9, 0x413539);
      for (let i = 0; i < 6; i++) art.box(0, 0.22 + i * 0.022, 0, 0.34, 0.34, 1.89, timber, 0, 0, i * 0.74);
      art.tag = 1;
      art.cone(0, 0.34, 0, 0.63, 0.19, 0.78, 7, 0xff8022);
      art.cone(0, 0.48, 0, 0.49, 0, 0.87, 7, 0xffda58);
      art.tag = 0;
      glow(0, 1.04, 0, 5.4, true);
    });
    land.ao(x, z, 2.8, 2.8, 0.7);
  }
  function stack(x: number, z: number) {
    const y = floor(x, z);
    land.ao(x, z, 3.8, 3.2);
    art.cone(x, y - 0.45, z, 2.06, 1.73, 2.85, 12, 0xb98746);
    art.cone(x, y + 2.39, z, 2.12, 0, 2.21, 12, 0xcda35f);
    art.cone(x, y + 2.83, z, 1.82, 0, 1.91, 12, snow);
    for (let i = 0; i < 25; i++) {
      const a = (i * 6.28) / 25;
      art.beam(
        x + Math.sin(a) * 2.06,
        y - 0.15,
        z + Math.cos(a) * 2.06,
        x + Math.sin(a) * 1.76,
        y + 2.39,
        z + Math.cos(a) * 1.76,
        0.18,
        i % 2 ? 0xd9ab5b : 0xa67739,
      );
    }
    art.cone(x, y + 0.87, z, 2.04, 2.01, 0.15, 12, timber);
  }
  function watchtower(x: number, z: number) {
    const y = floor(x, z);
    land.ao(x, z, 5.5, 5.8);
    art.cone(x, y - 1, z, 3.25, 2.7, 8.8, 8, 0x867a76);
    for (let i = 0; i < 8; i++) {
      art.local(x, y, z, i * Math.PI * 0.25 + Math.PI * 0.125, () => {
        art.box(0, 7.5, 2.55, 2.3, 0.5, 0.4, 0x5f5052);
        art.box(0, 8, 2.55, 2.36, 0.16, 0.53, snow);
        art.box(0, 8.41, 2.51, 1.14, 1.07, 0.61, 0x6d6264);
        art.box(0, 9.02, 2.51, 1.23, 0.22, 0.76, snow);
        if (i % 2 === 0) {
          art.box(0, 6.2, 2.62, 0.63, 1.37, 0.2, iron);
          luminous(0, 6.2, 2.74, 0.29, 1.08, 0.12, 0xffbb42);
          glow(0, 6.15, 2.87, 3.72);
          art.box(0, 3.3, 2.79, 0.92, 2.6, 0.08, 0x932826);
          art.box(0, 3.3, 2.84, 0.16, 2.6, 0.07, brassTrim);
          art.box(0, 2.16, 2.84, 0.95, 0.13, 0.08, brassTrim);
        }
      });
    }
  }
  const brassTrim = 0xcaaa66;
  // Only river maps have abutments, decks and reeds.
  for (const x of decks[map]) {
    const z = brook(x, map);
    const w = bridgeWidth(x);
    const span = 2 * bankWidth[map] + 4;
    const style = bridgeKind(map, x);
    if (style === 'roman') {
      casilino(art, z, w);
      continue;
    }
    if (style === 'ford') {
      for (let j = 0; j < 22; j++) {
        const v = x + (rng() - 0.5) * w,
          u = z + (rng() - 0.5) * span;
        art.box(v, floor(v, u) + 0.01, u, 0.4 + rng() * 0.38, 0.15, 0.44, 0xa89472, 0, 0, rng());
      }
      for (const sign of [-1, 1])
        art.box(x + sign * w * 0.49, 0.48, z + sign * span * 0.42, 0.17, 1.6, 0.17, timber);
      continue;
    }
    const stone = style === 'stone';
    const start = art.indexCount;
    if (style === 'pontoon') bridgeOfBoats(art,x,floor(x,z),z,w,span);
    const n = Math.ceil(span / (stone ? 0.73 : 0.42));
    for (let j = 0; j < n; j++) {
      const u = z - span / 2 + ((j + 0.5) * span) / n;
      const y = floor(x, u);
      const h = stone ? 0.46 : 0.24;
      art.box(
        x,
        y + 0.078 - h / 2,
        u,
        w + rng() * 0.12,
        h,
        span / n - 0.017,
        shade(stone ? 0x81787a : planks, 0.74 + 0.44 * rng()),
      );
      for (const side of [-1, 1]) {
        const v = x + side * (w / 2 - 0.14);
        art.box(v, y + 0.07, u, 0.36, 0.22, span / n, stone ? slate : timber);
        if (j === 0 || j === n - 1 || j === Math.floor(n / 2) || (span > 16 && (j % 12 === 0))) {
          art.box(v, y - 0.13, u, 0.25, 2.48, 0.25, stone ? slate : timber);
          art.box(v, y + 1.15, u, 0.32, 0.13, 0.32, snow);
          if (j === n - 1) {
            art.box(v, y + 1.59, u, 0.12, 1.56, 0.12, iron);
            luminous(v, y + 2.11, u, 0.35, 0.5, 0.36, 0xffce6b);
            glow(v, y + 2.11, u, 3.9);
            art.cone(v, y + 2.37, u, 0.37, 0.07, 0.32, 5, iron);
          }
        }
        const left = u - (span / n) * 0.5,
          right = u + (span / n) * 0.5;
        art.beam(
          v,
          floor(x, left) + 0.84,
          left,
          v,
          floor(x, right) + 0.84,
          right,
          0.13,
          stone ? slate : timber,
        );
        if (j % 4 === 0) art.box(v - side * 0.35, y + 0.106, u, 0.55, 0.08, span / n, snow);
      }
    }
    if (!stone) trees.push({deck:true,x,z,start,end:art.indexCount});
    land.ao(x, z, w * 0.78, span * 0.76, 0.45);
  }
  if (river(map))
    for (let i = 0; i < 260; i++) {
      const x = (rng() - 0.5) * (place ? 276 : 108);
      if (decks[map].some((v) => Math.abs(v - x) < 3.7)) continue;
      const z = brook(x, map) + (bankWidth[map] + rng() * 0.96) * (i % 2 === 1 ? -1 : 1);
      const y = floor(x, z);
      if (i % 3 === 0) {
        const r = 0.3 + rng() * 0.69;
        art.box(x, y - 0.04, z, r, 0.6 * r, 0.78 * r, 0x686671, 0.1, 0.15, i);
        art.box(x, y + 0.28 * r, z, r * 1.02, 0.16 * r, 0.8 * r, snow, 0.1, 0.15, i);
      } else {
        for (let k = 0; k < 3; k++)
          art.beam(
            x,
            y - 0.13,
            z,
            x + rng() * 0.52 - 0.26,
            y + 0.25 + rng() * 0.83,
            z + rng() * 0.5,
            0.041,
            0xa6743e,
          );
      }
    }
  // Broken gun platforms with a survey staff and a half ring of snowy masonry.
  for (const h of signalHills[map]) {
    land.ao(h.x, h.z, 7.1, 6.4, 0.26);
    if (!place?.district && !existingForts[map].includes(signalHills[map].indexOf(h)))
      for (let i = -9; i <= 9; i++) {
        if (i === 3 || i === 4 || i === -6) continue;
        const a = i * 0.155,
          x = h.x + Math.sin(a) * 5.7,
          z = h.z - Math.cos(a) * 5.7;
        const y = floor(x, z);
        art.local(x, y, z, -a, () => {
          const ht = 0.25 + rng() * 0.23 + (landscape(map) === 2 ? 0.19 : 0);
          art.box(0, ht / 2 - 0.17, 0, 0.88, ht + 0.38, 0.82, shade(0x73696a, 0.87 + rng() * 0.28));
          art.box(0, ht + 0.043, 0, 0.9, 0.11, 0.85, snow);
          if (i % 3 === 1) art.box(0, ht + 0.13, 0, 0.54, 0.25, 0.39, 0x766b68, 0.08, 0.14);
        });
      }
    if (
      place?.district &&
      (existingForts[map].includes(signalHills[map].indexOf(h)) ||
        place.features.some((f) => Math.abs(h.x - 7.2 - f.x) < f.w + 1 && Math.abs(h.z - f.z) < f.d + 1))
    )
      continue;
    const x = h.x - 7.2,
      z = h.z + 0.55,
      y = floor(x, z);
    art.box(x, y + 1.81, z, 0.103, 3.94, 0.103, timber);
    art.cone(x, y + 3.76, z, 0.16, 0, 0.34, 5, brassTrim);
    art.box(x + 0.68, y + 3.19, z, 1.34, 0.75, 0.04, 0x41455c);
    art.box(x + 0.39, y + 3.19, z, 0.48, 0.76, 0.06, 0xeac273);
    art.box(x + 1.16, y + 3.19, z, 0.31, 0.76, 0.06, 0xb43935);
    land.ao(x, z, 0.87, 0.69);
  }

  // A convoy is pitched behind the active ground. A settlement, when there
  // is one, sits beside the columns and leaves the central road open.
  const yard = bivouac(map);
  const mills: MillSite[] = [];
  function mill(x: number, z: number, scale = 1) {
    const site = { x, y: floor(x, z), z, yaw: z < 0 ? -0.28 : 1.16, scale };
    tower(art, site, winter);
    mills.push(site);
    land.ao(x, z, 5.8 * scale, 5.8 * scale, 0.65);
  }
  if (yard) {
    const rear = bounds.rear;
    if (yard.village) {
      const [u, d] = yard.village,
        sign = Math.sign(u);
      for (const [k, [dx, dz]] of [
        [0, 0],
        [12, 1],
        [5, 12],
        [20, 13],
        [24, 2],
        [33, 12],
      ].entries()) {
        const x = u + dx * sign,
          z = rear + d + dz;
        house(
          x,
          z,
          k % 2 ? -sign * 1.45 : Math.PI + sign * 0.18,
          k === 3 && map !== 8,
          [0xdbad81, 0x8e674d, 0xab7051, 0xcca16b][k % 4],
        );
        if (map === 8 && k % 2 === 1) {
          fire(x - 3, z + 1);
          smoke.push([x, floor(x, z) + 6, z]);
        }
      }
      fence(u + sign * 6, rear + d + 6, u + sign * 25, rear + d + 6, 8);
    }
    if (hasCamp) {
      for (const x of yard.towers ?? []) watchtower(x, rear + 5.6);
      for (const side of [-1, 1]) {
        const x = side * 5,
          z = rear + 6,
          y = floor(x, z);
        art.box(x, y + 3.73, z, 0.16, 7.9, 0.16, timber);
        art.cone(x, y + 7.65, z, 0.33, 0, 0.74, 6, brassTrim);
        for (let i = 0; i < 3; i++)
          art.box(
            x + side * (i + 0.5) * 0.95,
            y + 6.27,
            z,
            0.97,
            1.96,
            0.095,
            [0x214084, 0xf9efcd, 0xbf3426][i],
          );
        const start =
          yard.village && Math.sign(yard.village[0]) === side
            ? Math.abs(yard.village[0]) + 42
            : yard.mill && Math.sign(yard.mill[0]) === side
              ? 49
              : 39;
        fence(side * (start + 5), rear + 2.2, side * (start + 27), rear + 2.2, 10);
        for (let i = 0; i < 16; i++) {
          const x = side * (start + 5 + rng() * 44),
            z = rear + 6 + rng() * 13;
          if (map === 7 || map === 11 || rng() > 0.65) pine(x, z, 4 + rng() * 6);
          else bare(x, z, 4 + rng() * 5);
        }
      }
    }
  } else {
    if (landscape(map) === 0) {
      house(-35, 19, 1.31, true, 0xdac5a6);
      for (let i = 0; i < 13; i++) {
        const x = -31 - rng() * 11,
          z = 16 + rng() * 6,
          y = floor(x, z),
          w = rng() * 0.4 + 0.53;
        art.box(x, y + 0.65, z, w, 1.56, 0.36, 0x747888, 0.13 - rng() * 0.26);
        art.box(x, y + 1.46, z, w + 0.1, 0.13, 0.45, snow);
      }
    } else if (landscape(map) === 1) {
      for (const [x, z] of [
        [69, -37],
        [68, -43],
        [67, 9],
        [-68, -6],
        [-69, -12],
        [38, -70],
        [-41, -69],
      ])
        stack(x, z);
      for (let i = 0; i < 2150; i++) {
        const x = (rng() - 0.5) * 62,
          z = (rng() - 0.5) * 30 - 7;
        if (
          Math.abs(x) < 8 ||
          (river(map) && Math.abs(z - brook(x, map)) < Math.max(3,bankWidth[map]+0.65)) ||
          Math.abs(Math.sin((x - 0.27 * z) * 2.45)) > 0.72
        )
          continue;
        const y = floor(x, z);
        for (let j = 0; j < 3; j++)
          art.quad(
            [
              [x - 0.06, y - 0.1, z],
              [x + 0.04, y - 0.1, z],
              [x + 0.06 * j, y + 0.39 + rng() * 0.57, z + 0.04],
            ],
            0xc39851,
          );
      }
    } else {
      watchtower(-36, 17);
      watchtower(36, 17);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 10; i++) {
          const x = (5 + i * 2.8) * side,
            z = 21.2,
            y = floor(x, z);
          art.box(x, y + 0.2, z, 2.88, 1.65, 1.25, 0x655c5b);
          art.box(x, y + 1.12, z, 2.91, 0.22, 1.37, snow);
          art.box(x, y + 1.3, z, 1.13, 0.84, 1.35, 0x817879);
          art.box(x, y + 1.77, z, 1.26, 0.15, 1.42, snow);
        }
        for (let i = 0; i < 4; i++) {
          const x = side * 4.1,
            z = 22 + i * 5.35;
          art.box(x, 0.69, z, 0.82, 4, 0.82, 0x4f4545);
          art.box(x, 2.73, z, 1, 0.25, 1, 0x78645b);
          art.box(x, 3.5, z, 0.11, 3.7, 0.11, timber);
          art.box(x + side * 0.74, 4.67, z, 1.54, 1, 0.1, 0xac3026);
          art.box(x + side * 0.49, 4.67, z, 0.9, 1, 0.12, 0xfdf1c9);
          art.box(x + side * 0.25, 4.67, z, 0.48, 1, 0.14, 0x1c4884);
        }
      }
      for (let j = 0; j < 3; j++) cart(0, 25 + j * 5, 0.08);
      art.box(0, -0.94, 30, 158, 0.23, 16, 0x5284a2);
      for (let i = 0; i < 225; i++) {
        const x = (rng() - 0.5) * 122,
          z = 23 + rng() * 14;
        art.box(x, -0.82 + rng() * 0.16, z, rng() * 4, 0.08, rng() * 0.9, 0xb3d6ee, 0, 0, rng() * 0.54);
      }
      for (let i = 0; i < 46; i++) {
        const z = 20 + i * 0.44;
        art.box(0, 0.16, z, 7 + rng() * 0.25, 0.49, 0.42, shade(planks, 0.8 + rng() * 0.36));
        for (const side of [-1, 1]) {
          if (i % 5 === 0) art.box(side * 3.22, 0.03, z, 0.37, 3.3, 0.38, timber);
          art.box(side * 3.22, 1.3, z, 0.27, 0.29, 0.45, timber);
          art.box(side * 3.22, 1.49, z, 0.27, 0.09, 0.45, snow);
        }
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        if ((side < 0 && i === 1) || (landscape(map) === 2 && i === 2)) continue;
        house(
          side * (fringe + 4 + rng() * 2),
          18 - i * 10,
          -side * 1.35,
          false,
          [0x9a7868, 0xd6b698, 0x865d49, 0xb08f77][i],
        );
      }
      if (landscape(map) !== 2) house(side * 19, 24.5, Math.PI + side * 0.32, false, 0xc1a389);
      if (landscape(map) !== 2) house(side * 11, 29.3, Math.PI - side * 0.2);
      for (let i = 0; i < 5; i++) {
        const x = side * (14 + i * 3.54),
          z = 20.4 + rng() * 1.8;
        if (i % 2) bare(x, z, 4 + rng() * 5);
        else pine(x, z, 4 + rng() * 4);
      }
      fence(side * 6, 20.15, side * 26, 20.15, 8);
      fence(side * (fringe - 0.5), 16, side * (fringe - 0.5), 5, 5);
      fence(side * (fringe - 0.5), 1, side * (fringe - 0.5), -15, 7);
      fence(side * (fringe - 0.5), -31, side * (fringe - 0.5), -49, 8);
      // Farm courtyards and boundary orchards sit beyond the marchable area.
      house(side * 56, beyond - 5, side * 0.22, false, 0xc69e78);
      house(side * 45, beyond - 4, side * 0.17, false, 0x8e5951);
      if (landscape(map) === 2 && side === 1) house(side * 31, beyond - 7, 0.21, true, 0xe1c191);
      cart(side * 52, beyond, side * 1.2);
      fence(side * 43, beyond + 1, side * 61, beyond + 1, 7);
      for (let row = 0; row < 2; row++)
        for (let j = 0; j < 5; j++)
          bare(side * (fringe + 1 + row * 4.5 + j * 0.3), -53 + j * 4.5, 3.9 + rng() * 1.62);
      for (let i = 0; i < 3; i++) tent(side * (8 + i * 4.9), 17.25, Math.PI + side * 0.2);
      if (landscape(map) !== 2) for (let i = 0; i < 2; i++) cart(side * (4.5 + i * 4), 22.1, side * 0.22);
      for (let i = 0; i < 18; i++) {
        const x = side * (i < 6 ? 6.9 + rng() * 12.9 : 21.6 + rng() * 7.7),
          z = i < 6 ? 14.18 + rng() * 0.28 : 14.68 + rng() * 3.22;
        const y = floor(x, z);
        if (i % 3 === 0) {
          art.cone(x, y - 0.1, z, 0.38, 0.4, 1.22, 8, planks);
          for (const h of [0.11, 0.9]) art.cone(x, y + h, z, 0.425, 0.425, 0.1, 8, iron);
        } else {
          art.box(x, y + 0.29, z, 0.97, 0.8, 0.82, planks, 0, 0, 0.12);
          art.box(x, y + 0.71, z, 1, 0.09, 0.88, snow, 0, 0, 0.12);
        }
        land.ao(x, z, 1.12, 1.1);
      }
    }
  }
  const structures = new Map<Feature, [number, number]>();
  const trunks = new Map<number, [number, number]>();
  const site = millSite(map);
  if (site && !place?.features.some((f) => f.kind === 'mill' && f.x === site.x && f.z === site.z))
    mill(site.x, site.z);
  if (place) {
    const local = place.district;
    if (local?.study?.aqueduct) aqueduct(art, local, floor);
    for (const f of place.features) {
      const { x, z, w, d } = f,
        y = floor(x, z);
      const start = art.indexCount;
      const first = art.vertexCount;
      const record = () => {
        structures.set(f, [first, art.vertexCount]);
        trees.push({ building: f, x, z, start, end: art.indexCount });
      };
      if (f.finish === 'pier') {
        land.ao(x, z, w * 2, d * 2, 0.73);
        continue;
      }
      if (
        local &&
        ((f.kind === 'house' && (!f.design || f.design === 'house' || f.design === 'barn')) ||
          (f.finish && f.kind === 'wall'))
      ) {
        land.ao(x, z, w * 1.65, d * 1.72, 0.77);
        const house = f.finish
          ? f
          : {
              ...f,
              finish: f.design === 'barn' ? ('shed' as const) : ('cottage' as const),
              variant: Math.floor(variants() * 256),
            };
        art.local(x, y, z, (f.face ?? 0) * Math.PI * 0.5, () => localHouse(art, house, local));
        record();
        continue;
      }
      if (f.design) {
        land.ao(x, z, w * 1.85, d * 1.86, 0.69);
        art.local(x, y, z, 0, () => drawSite(art, f, winter));
        if (f.design === 'bivouac') {
          glow(x - 1.02, y + .54, z + 2.48, 1.64, true);
          glow(x - .32, y + .42, z + 1.55, .75);
        }
        if (f.design === 'ward' || f.design === 'manor' || f.design === 'house') {
          for (const k of [-1, 1]) glow(x + w * 0.65 * k, y + 1.76, z + d + 0.04, 1.12);
        }
        record();
        continue;
      }
      if (f.kind === 'mill') {
        if (!mills.some((m) => m.x === x && m.z === z)) mill(x, z, site?.x === x && site.z === z ? 1 : w / 4);
        record();
        continue;
      }
      if (
        f.kind === 'fort' ||
        f.kind === 'wall' ||
        f.kind === 'pyramid' ||
        (f.kind === 'house' && (sand || streets))
      ) {
        land.ao(x, z, w * 1.62, d * 1.65, 0.72);
        art.local(x, y, z, 0, () => {
          if (f.kind === 'fort' && local?.region === 'maltese' && scene(map).field?.type === 'Coast') coastalTower(art,w,d,f.height);
          else if (f.kind === 'fort') citadel(art, f, place.season);
          else if (f.kind === 'wall') curtainWall(art, f, place.season);
          else if (f.kind === 'pyramid') pyramid(art, f);
          else if (sand) desertHouse(art, w, d, f.height, Math.floor(variants() * 60));
          else townhouse(art, f, place.season, Math.floor(variants() * 84));
        });
        record();
        continue;
      }
      if (f.kind === 'house') {
        house(x, z, 0, false, [0xcaa880, 0xa0644b, 0xdac59c, 0xc79763][Math.floor(rng() * 4)]);
        record();
        continue;
      }
      if (f.kind === 'grove') {
        land.ao(x, z, w * 1.33, d * 1.38, 0.32);
        for (const {x:u,z:v,h,j,trunk} of groveTrees(f,map)) {
          const branchStart = art.vertexCount;
          const orchard = f.finish === 'orchard';
          const base = floor(u,v);
          const tree = { x: u, z: v, start: art.indexCount, end: 0 };
          trees.push(tree);
          if (
            sand ||
            place.name === 'Pine valley' ||
            (local?.region === 'alpine' && !orchard) ||
            (winter && place.name !== 'Birch glades' && j % 2 === 0)
          ) {
            pine(u, v, h);
            trunks.set(trunk,[branchStart,art.vertexCount]);
            tree.end = art.indexCount;
            continue;
          }
          land.ao(u, v, 2.1, 1.55, 0.42);
          art.box(u, base + h * 0.29, v, 0.26, h * 0.75, 0.29, winter ? 0xd6c5b0 : 0x54382b);
          for (let k = 0; k < 3; k++) {
            const dx = (k === 1 ? -1 : 1) * h * (0.19 + 0.08 * rng()),
              dz = (k % 2 ? 0.19 : -0.16) * h;
            const high = base + h * (0.58 + k * 0.12);
            art.beam(u, base + h * 0.36, v, u + dx, high, v + dz, 0.13, winter ? 0x958278 : 0x6d4536);
            const leaf =
              local?.leaves ??
              (place.season === 'summer' ? [0x3a6232, 0x5c7c37, 0x94a348] : [0x815326, 0xb45e25, 0xdf9c2e]);
            if (!winter) {
              art.tag = 4;
              art.cone(u + dx * 0.76, high - 0.94, v + dz * 0.73, 1.45, 1.1, 1.7, 7, leaf[k], k);
              art.cone(
                u + dx * 0.76,
                high + 0.68,
                v + dz * 0.73,
                1.13,
                0.31,
                0.86,
                7,
                leaf[Math.min(2, k + 1)],
                k,
              );
              art.tag = 0;
              if (orchard && local?.spring) {
                for (const dx2 of [-0.64, 0.52])
                  art.box(
                    u + dx * 0.7 + dx2,
                    high + 0.47,
                    v + dz * 0.8,
                    0.61,
                    0.43,
                    0.56,
                    k % 2 ? 0xf2dbb4 : 0xefb5a2,
                    0.13,
                  );
              }
            } else {
              art.box(u, base + h * (0.24 + k * 0.11), v, 0.28, 0.18, 0.32, 0x524e47);
              art.beam(u + dx, high, v + dz, u + dx * 0.88, high + h * 0.27, v + dz * 0.91, 0.08, 0x7e6959);
            }
          }
          trunks.set(trunk,[branchStart,art.vertexCount]);
          tree.end = art.indexCount;
        }
        continue;
      }
      land.ao(x, z, w * 1.56, d * 1.55, 0.67);
      if (f.kind === 'quarry') {
        outcrop(art, f, place.season, floor, variants);
        continue;
      }
      art.box(x, y - 0.38, z, w * 2, 1.65, d * 2, 0x584a49);
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 7; i++) {
          const h = 1.22 + rng() * 2.9;
          art.box(
            x + w * sign,
            y + h * 0.5,
            z + (i - 3) * d * 0.298,
            0.45,
            h,
            d * 0.32,
            i % 2 ? 0x845449 : 0x775048,
          );
          if (i % 3 === 0) art.box(x + (i - 3) * w * 0.29, y + 1.63, z + sign * d, 0.46, 4.3, 0.43, 0x362d31);
        }
        art.beam(x + w * sign, y + 3.38, z - d, x - w * 0.24 * sign, y + 0.76, z + 1, 0.54, 0x332731);
        for (let j = 0; j < 9; j++)
          art.box(
            x + (rng() - 0.5) * w * 1.74,
            y + 0.69,
            z + sign * d * 0.9,
            1.28,
            rng() * 1.52,
            0.84,
            0x815d4b,
            0.13,
            0.24,
            rng(),
          );
        if (place.season === 'ash') {
          fire(x + sign * 1.8, z + sign);
          smoke.push([x + sign * 1.8, y + 2.3, z + sign]);
        }
      }
    }
  }
  const coast = place?.coast;
  if (coast) moorings(art,coast,place.season === 'winter');
  if (place?.district) verges(art, map, place.district, land.ao, trees);
  // Forest silhouettes and sparse trees frame the sight lines.
  for (let i = 0; i < 560; i++) {
    const x = (rng() - 0.5) * (place ? bounds.right * 2 + 57 : 162),
      z =
        (rng() - 0.5) * (place ? bounds.rear - bounds.front + 100 : 166) +
        (place ? (bounds.rear + bounds.front) * 0.5 : 0);
    if (
      (coast && coast.distance(x,z)<5) ||
      (Math.abs(x) < fringe + 1 && z > beyond && z < (place ? bounds.rear + 26 : 31)) ||
      (landscape(map) === 2 && z > 21 && z < 40)
    )
      continue;
    if (Math.abs(x) > 63 && Math.abs(x) < 77 && z < 24 && z > -57) continue;
    if (z < -67 && Math.abs(x) > 39 && Math.abs(x) < 64) continue;
    if (Math.abs(x) < 5 && z < 0) continue;
    if (sand && rng() < 0.67) continue;
    const h = 4 + rng() * (sand ? 5.5 : 10);
    if (rng() > 0.16) pine(x, z, h);
    else bare(x, z, h * 0.79);
  }
  for (let i = 0; i < 41; i++) {
    const side = i % 2 ? 1 : -1,
      x = side * (fringe + rng() * 4),
      z = -45 + rng() * 62;
    if (
      (coast && coast.distance(x,z)<4) ||
      (z > 4 && x < 0) ||
      (landscape(map) === 2 && x > 0 && Math.abs(z + 5) < 5) ||
      (landscape(map) === 1 && z < 5)
    )
      continue;
    if (i % 4 === 0) bare(x, z, 6 + rng() * 4);
    else pine(x, z, 3.7 + rng() * 5);
  }
  for (let i = 0; i < 23; i++) {
    const x = (i % 2 ? 1 : -1) * (9 + rng() * 34),
      z = beyond + 1 - rng() * 12;
    if (i % 3) pine(x, z, 4 + rng() * 5);
    else bare(x, z, 4 + rng() * 5);
  }
  // Harvested rows break the outline of the far slopes without masking a unit.
  for (let i = 0; i < 7500; i++) {
    const x = (rng() - 0.5) * (bounds.right * 2 + 5),
      z = rng() * (22 - bounds.front) + bounds.front - 11;
    const plot = fieldPlot(x, z, map);
    if (!plot) continue;
    const stubble = plot === 3 || plot === 1,
      y = floor(x, z);
    const color = winter
      ? 0xb1aa96
      : place?.district?.spring
        ? stubble
          ? 0x8dba48
          : 0x5e9434
        : stubble
          ? rng() < 0.5
            ? 0xc18639
            : 0xd5ad66
          : plot === 4
            ? 0x7c8553
            : 0x986f4f;
    const h = 0.1 + rng() * (stubble ? 0.41 : 0.24);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 0.09;
      art.quad(
        [
          [u - 0.047, y - 0.09, z],
          [u + 0.059, y - 0.07, z],
          [u + 0.029 + j * 0.15, y + h * (1 - 0.24 * Math.abs(j)), z + 0.071],
        ],
        color,
      );
    }
  }
  for (let i = 0; i < 1720; i++) {
    const x = (rng() - 0.5) * (bounds.right * 2 + 4),
      z = (rng() - 0.5) * (place ? 138 : 82) - (place ? 48 : 20);
    if (
      (coast && coast.distance(x,z)<1.4) ||
      place?.district?.surfaceAt(x, z) ||
      place?.paving?.(x, z) ||
      (place?.lakes && lakeDepth(place.lakes, x, z) > 0)
    )
      continue;
    if (Math.abs(x - road(z, map)) < 2.45 || Math.abs(z - brook(x, map)) < bankWidth[map]) continue;
    const y = floor(x, z);
    if (i % 5 === 0) {
      const f = 0.14 + rng() * (Math.abs(x) > 24 ? 0.61 : 0.25);
      art.box(x, y + 0.03, z, f * 1.6, f, f, sand ? 0x94542c : 0x7b797d, 0.12, 0.22, i);
      art.box(x, y + 0.06 + f * 0.34, z, f * 1.66, f * 0.41, f * 1.04, snow, 0.12, 0.22, i);
    } else {
      const col = rng() > 0.45 ? 0x9b876b : 0xbdb095;
      const h = 0.09 + rng() * 0.38;
      for (let j = -1; j <= 1; j++) {
        const dx = j * (0.07 + rng() * 0.18);
        art.quad(
          [
            [x - 0.036, y - 0.08, z],
            [x + 0.052, y - 0.08, z],
            [x + dx, y + h * rng() + 0.08, z + 0.09],
          ],
          col,
        );
      }
    }
  }
  if (hasCamp) for (const [x, z] of fires(map)) fire(x, z);
  if (hasCamp)
    for (const x of [-5.2, 5.2, -26.9, 26.9]) {
      const z = yard ? bounds.rear + (Math.abs(x) > 20 ? 1 : 4) : Math.abs(x) > 20 ? 12 : 18;
      const y = floor(x, z);
      art.box(x, y + 1.87, z, 0.26, 4.1, 0.23, timber);
      art.box(x, y + 3.58, z, 1.76, 0.23, 0.21, timber);
      for (const side of [-1, 1]) {
        const u = x + 0.71 * side;
        art.box(u, y + 3.03, z, 0.42, 0.87, 0.41, iron);
        luminous(u, y + 3.05, z, 0.5, 0.58, 0.49, 0xffcc63);
        glow(u, y + 3.1, z, 3.27);
      }
    }
  // Keep the whole forest in one draw. Remove just the crowns and trunks
  // cleared by engineering without rebuilding the terrain or its texture.
  const geometry = art.geometry(),
    index = geometry.index!,
    original = trees.length ? index.array.slice() : null;
  function clearSites(works: Building[], ruins?: ReadonlySet<Feature>, engineering?:FieldEngineering) {
    if (!original) return;
    let dirty = false;
    for(const t of trees) {
      const hidden = t.deck ? engineering?.open(t.x) === false : t.building ? !!ruins?.has(t.building) :
        !!engineering?.felled(t) || works.some(w=>touches(w,t,1.55));
      if(!!t.hidden!==hidden){ t.hidden=hidden; dirty=true; }
    }
    if (!dirty) return;
    let source = 0,
      dest = 0;
    for (const t of trees) {
      if (!t.hidden) continue;
      index.array.set(original.subarray(source, t.start), dest);
      dest += t.start - source;
      source = t.end;
    }
    index.array.set(original.subarray(source), dest);
    geometry.setDrawRange(0, dest + original.length - source);
    index.needsUpdate = true;
  }
  return { land, geometry, windows, smoke, clearSites, mills, structures, trunks };
}
