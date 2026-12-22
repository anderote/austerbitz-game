import * as T from 'three';
import type { Landing } from './landing';
import { launch } from './shore-art';
import { Sculpt } from './mesh';

// Share a single hull mesh across both boat divisions. Sailors are
// supplied by the same field figure pool used after they land.
export class BoatView {
  private hull?: T.BufferGeometry;
  private boats: T.Mesh[] = [];
  update(scene: T.Scene, material: T.Material, fleet: Landing | undefined, t: number) {
    if (!fleet) {
      if (this.hull) {
        for (const m of this.boats) m.removeFromParent();
        this.boats.length = 0;
        this.hull.dispose();
        this.hull = undefined;
      }
      return;
    }
    let count = 0;
    for (const wave of fleet.flotillas) {
      const rowed = fleet.distance(t, wave);
      const side = fleet.shore.side;
      for (const c of wave.cutters) {
        const range = fleet.course(c, rowed);
        const x = c.x + side * range;
        if (Math.abs(x) > fleet.shore.edge + 44) continue;
        if (!this.hull) {
          const build = new Sculpt();
          launch(build);
          this.hull = build.geometry();
        }
        let boat = this.boats[count++];
        if (!boat) {
          boat = new T.Mesh(this.hull, material);
          this.boats.push(boat);
          scene.add(boat);
        }
        boat.visible = true;
        const wavePhase = c.z * 0.71 + t * 1.94;
        const sea = Math.min(1, range * 0.28);
        boat.position.set(x, fleet.heave(c.z, t, range), c.z);
        boat.rotation.set(
          0.05 * sea * Math.cos(wavePhase),
          side === 1 ? Math.PI : 0,
          0.035 * sea * Math.sin(wavePhase * 0.8),
        );
      }
    }
    for (let i = count; i < this.boats.length; i++) this.boats[i].visible = false;
  }
}
