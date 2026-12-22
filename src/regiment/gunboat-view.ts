import * as T from 'three';
import { seaLevel } from './coast';
import type { Gunboat, Squadron } from './gunboats';
import { Sculpt } from './mesh';
import { launch } from './shore-art';

// A shallow-draft armed launch with a lateen yard, bow gun, rudder and
// three sweeps a side. The folds have a light and shaded face so the
// little sail reads even with the camera looking down on it.
export function gunLaunch(a: Sculpt, enemy: boolean, tender: boolean) {
  a.local(0, 0, 0, 0, () => launch(a, tender), 1.22);
  const tar = 0x44362a,
    wood = 0x855033,
    sail = enemy ? 0xe2c78f : 0xfff1ce;
  a.box(-5.7, 0.18, 0, 0.58, 1.34, 0.17, wood);
  a.beam(-5.9, 0.68, 0, -3.2, 0.91, 0, 0.13, tar);
  for (const side of [-1, 1]) {
    a.beam(-3.62, 0.93, 1.38 * side, 3.84, 0.94, 1.4 * side, 0.17, enemy ? 0xae4130 : 0x27457b);
    for (const x of [-3.2, -1, 1.1]) {
      a.box(x, 0.95, side * 0.86, 0.44, 0.58, 0.45, enemy ? 0x39706a : 0x243956);
      a.box(x, 1.35, side * 0.86, 0.32, 0.36, 0.34, 0xb57547);
      a.box(x, 1.575, side * 0.86, 0.39, 0.17, 0.4, enemy ? 0xbe2920 : 0xf3e6cb);
    }
  }
  if (!tender) {
    a.box(3.73, 0.77, 0, 1.97, 0.39, 0.95, 0x665536);
    a.beam(2.4, 1.04, 0, 5.56, 1.29, 0, 0.4, 0x2b3436);
    a.beam(5.25, 1.27, 0, 5.57, 1.29, 0, 0.48, 0x605845);
    a.box(5.59, 1.29, 0, 0.045, 0.28, 0.28, 0x282122);
  }
  a.beam(-0.45, 0.2, 0, -0.45, 6.64, 0, 0.17, tar);
  a.beam(-4.59, 7.14, -1, 3.66, 2.01, 1, 0.136, wood);
  a.beam(-0.45, 6.14, 0, -4.72, 1.05, 0, 0.048, tar);
  a.beam(-0.45, 6.14, 0, 4.65, 1.69, 0, 0.048, tar);
  for (let i = 0; i < 8; i++) {
    const cloth = (f: number, lo: boolean): [number, number, number] => [
      -4.45 + 7.86 * f,
      lo ? 1.39 + f * 0.68 : 6.89 - 4.8 * f,
      -1 + 2 * f + (lo ? 0.65 : 0) * Math.sin(f * Math.PI),
    ];
    const f = i / 8,
      g = (i + 1) / 8;
    const fabric = [cloth(f, false), cloth(g, false), cloth(g, true), cloth(f, true)];
    const shade = i % 2 ? sail : sail - 0x090907;
    a.quad(fabric, shade);
    a.quad(fabric.reverse(), shade);
  }
  a.beam(-4.76, 0.65, 0, -4.76, 3.7, 0, 0.12, wood);
  const colours = enemy ? [0xb8201d, 0xd12f22, 0xc7291e] : [0x244c96, 0xfff4d4, 0xbe261c];
  for (let i = 0; i < 3; i++)
    a.box(-5.045 - i * 0.57, 3.08 + Math.sin(i * 2) * 0.085, 0, 0.6, 1.22, 0.13, colours[i]);
  if (enemy) a.box(-5.59, 3.06, 0.07, 0.32, 0.33, 0.04, 0xffefc8);
}

function loadTransport(cargo: Gunboat['berth'], material: T.Material) {
  const a = new Sculpt();
  if (cargo === 'train') {
    for (const x of [-1, 0, 1]) {
      a.box(x, 0.4, 0, 0.95, 0.79, 1.4, 0xb67632);
      for (const f of [-0.32, 0.32]) a.box(x + f, 0.4, 0, 0.08, 0.83, 1.44, 0x533323);
    }
    a.box(-0.35, 1.03, 0.1, 1.25, 0.49, 0.86, 0xd6b279);
    a.box(-0.35, 1.03, 0.1, 1.27, 0.52, 0.12, 0x68442c);
  } else if (cargo === 'wounded') {
    for (const side of [-1, 1]) {
      a.box(0, 0.12, side * 0.49, 3.73, 0.13, 0.13, 0x694022);
      a.box(0, 0.55, side * 0.7, 0.53, 0.77, 0.38, 0xd2c198);
      a.box(0, 1.07, side * 0.7, 0.36, 0.37, 0.34, 0xc98545);
      a.box(0, 1.27, side * 0.7, 0.39, 0.23, 0.41, 0xffedd3);
    }
    a.box(0, 0.19, 0, 2.8, 0.16, 1.02, 0xf4e8d1);
    a.box(-0.19, 0.47, 0, 1.95, 0.44, 0.87, 0xfdf3dd);
    a.box(1.05, 0.48, 0, 0.44, 0.4, 0.46, 0xc47e50);
    for (const [w, d] of [
      [0.23, 0.78],
      [0.84, 0.23],
    ])
      a.box(0, 0.71, 0, w, 0.044, d, 0xb0221b);
  } else {
    a.beam(0.3, 0.1, 0, 0.5, 4.29, 0, 0.09, 0x6a461d);
    a.box(0.5, 4.3, 0, 0.24, 0.37, 0.21, 0xffcb48);
    for (const [i, col] of [0x264383, 0xfff3d8, 0xbd241c].entries())
      a.box(0.12 - 0.7 * i, 3.17, 0, 0.72, 1.49, 0.09, col);
    for (const x of [-0.63, 0.8]) {
      a.box(x, 0.66, 0, 0.43, 1.33, 0.54, 0x1f3b70);
      a.box(x, 0.8, 0, 0.46, 0.16, 0.59, 0xffffff);
      a.box(x, 1.52, 0, 0.39, 0.45, 0.38, 0xc68049);
      a.box(x, 1.97, 0, 0.42, 0.59, 0.45, 0x262126);
    }
  }
  return new T.Mesh(a.geometry(), material);
}

export class GunboatView {
  private hulls = new Map<Gunboat, T.Mesh>();
  private fleet?: Squadron;
  update(scene: T.Scene, material: T.Material, fleet: Squadron | undefined, t: number) {
    if (this.fleet !== fleet) {
      for (const mesh of this.hulls.values()) {
        mesh.removeFromParent();
        for (const child of mesh.children) if (child instanceof T.Mesh) child.geometry.dispose();
        mesh.geometry.dispose();
      }
      this.hulls.clear();
      this.fleet = fleet;
      if (fleet)
        for (const boat of fleet.boats) {
          const a = new Sculpt();
          gunLaunch(a, boat.enemy, boat.tender && !boat.berth);
          const mesh = new T.Mesh(a.geometry(), material);
          this.hulls.set(boat, mesh);
          scene.add(mesh);
        }
    }
    if (!fleet) return;
    for (const [boat, mesh] of this.hulls) {
      const sunk = boat.submerged === undefined ? 0 : Math.min(1, (t - boat.submerged) / 5);
      mesh.visible = !boat.passed && sunk < 1;
      if (!mesh.visible) continue;
      if (boat.boarding) {
        if (!mesh.children.length) mesh.add(loadTransport(boat.berth, material));
        // The stern is towards the quay. The load crosses the gangway
        // during the four seconds before the crew gets under way.
        const u = Math.max(0, Math.min(1, (t - boat.boarding.at) / 4));
        mesh.children[0].position.set(
          (boat.x - boat.boarding.from.x) * (1 - u) + 2.22 * u,
          1.09 - 0.45 * u,
          0,
        );
      }
      mesh.position.set(
        boat.x,
        seaLevel - 9 * sunk * sunk + 0.05 * Math.sin(boat.z * 0.4 + t * 1.82),
        boat.z,
      );
      mesh.rotation.set(
        0.045 * Math.cos(boat.x + 0.85 * t) + sunk * 1.2,
        boat.yaw,
        0.019 * Math.sin(boat.z + t) - sunk * 0.5,
        'YXZ',
      );
    }
  }
}
