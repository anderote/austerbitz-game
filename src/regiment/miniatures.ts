import type { Doctrine } from './defences';
import type { BufferGeometry } from 'three';
import { kit } from './people';
import { drawWorks, gateLeaf } from './forts';
import { Sculpt } from './mesh';
import { arms, fortifications, type Arm, type Work } from './regiment';
import { isSpecialist } from './specialists';

// The thumbnails use the very same meshes as the field, projected at a fixed
// angle with a tiny depth buffer. No new GPU context or external images.
const cache = new Map<string, string>();
const width = 92,
  height = 70;
function miniature(mesh: BufferGeometry, angle: number, tilt: number, coat?: number) {
  const p = mesh.getAttribute('position'),
    normal = mesh.getAttribute('normal'),
    color = mesh.getAttribute('color'),
    tags = mesh.getAttribute('tag');
  const indices = mesh.index!;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const frame = ctx.createImageData(width, height);
  const depth = new Float32Array(width * height).fill(-Infinity);
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  const c = Math.cos(angle),
    s = Math.sin(angle),
    h = Math.sin(tilt),
    v = Math.cos(tilt);
  const vertices = Array.from({ length: p.count }, (_, i) => {
    const a = p.getX(i),
      b = p.getY(i),
      f = p.getZ(i),
      d = a * s + f * c;
    const x = a * c - f * s,
      y = d * h - b * v,
      z = d * v + b * h;
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
    return { x, y, z };
  });
  const scale = Math.min((width - 4) / (x1 - x0), (height - 5) / (y1 - y0));
  for (const a of vertices) {
    a.x = width * 0.5 + (a.x - (x0 + x1) * 0.5) * scale;
    a.y = height * 0.5 + (a.y - (y0 + y1) * 0.5) * scale;
  }
  for (let i = 0; i < indices.count; i += 3) {
    const idx = indices.getX(i),
      a = vertices[idx],
      b = vertices[indices.getX(i + 1)],
      d = vertices[indices.getX(i + 2)];
    const ux = b.x - a.x,
      uy = b.y - a.y,
      vx = d.x - a.x,
      vy = d.y - a.y;
    const det = ux * vy - vx * uy;
    if (Math.abs(det) < 0.0001) continue;
    const light = 0.81 + 0.36 * normal.getY(idx) + 0.22 * normal.getX(idx) + 0.11 * normal.getZ(idx) * c;
    const uniform = coat !== undefined && tags.getX(idx) === 6;
    const red = light * (uniform ? (coat >> 16) & 255 : color.getX(idx) * 255);
    const green = light * (uniform ? (coat >> 8) & 255 : color.getY(idx) * 255);
    const blue = light * (uniform ? coat & 255 : color.getZ(idx) * 255);
    const right = Math.max(a.x, b.x, d.x),
      bottom = Math.max(a.y, b.y, d.y);
    for (let y = Math.ceil(Math.min(a.y, b.y, d.y)); y <= bottom; y++)
      for (let x = Math.ceil(Math.min(a.x, b.x, d.x)); x <= right; x++) {
        const u = ((x - a.x) * vy - (y - a.y) * vx) / det;
        const w = ((y - a.y) * ux - (x - a.x) * uy) / det;
        if (u < -0.0001 || w < -0.0001 || u + w > 1.0001) continue;
        const z = a.z + u * (b.z - a.z) + w * (d.z - a.z),
          j = y * width + x;
        if (depth[j] >= z) continue;
        depth[j] = z;
        frame.data[j * 4] = red;
        frame.data[j * 4 + 1] = green;
        frame.data[j * 4 + 2] = blue;
        frame.data[j * 4 + 3] = 255;
      }
  }
  ctx.putImageData(frame, 0, 0);
  mesh.dispose();
  return canvas.toDataURL();
}
function stamp(id: string, make: () => string) {
  let url = cache.get(id);
  if (!url) {
    url = make();
    cache.set(id, url);
  }
  return '<img class="miniature" alt="" draggable="false" src="' + url + '">';
}
export function buildingImage(kind: Work, tier = 1, path?: Doctrine, wing?: Doctrine) {
  return stamp('work-' + kind + tier + (path ?? '') + (wing ?? ''), () => {
    const s = new Sculpt();
    const w = {
      kind,
      tier,
      path,
      wing,
      angle: 0,
      x: 0,
      z: 0,
      max: fortifications[kind].life,
      life: fortifications[kind].life,
      built: 0,
      cost: 0,
    };
    drawWorks(s, w, 0);
    if (kind === 'gate') gateLeaf(s, w, 0);
    return miniature(s.geometry(), -0.58, 0.52);
  });
}
export function unitImage(arm: Arm) {
  return stamp('unit-' + arm, () => {
    const mesh = kit(
      isSpecialist(arm)
        ? arm
        : arm === 'grenadier' || arm === 'guard'
          ? 'tall'
          : arm === 'light'
            ? 'bayonet'
            : 'line',
    );
    return miniature(mesh, Math.PI - 0.86, isSpecialist(arm) ? 0.36 : 0.2, arms[arm].hue);
  });
}
