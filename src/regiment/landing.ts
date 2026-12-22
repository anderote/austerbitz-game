import { seaLevel, type Shore } from './coast';
import type { Point } from './world';

// A boat carries two files of ten. Record the slice of the actual company
// in each hull. Dead men, hospital patients and camp detachments never fill
// a bench. No extra infantry are created for the landing.
export const landingTime = 4.8;
export type Cutter = Point & { count: number; first: number; berth: number };
export type Flotilla = { due: number; company: number; cutters: Cutter[]; beach: number };

export class Landing {
  readonly flotillas: Flotilla[] = [];
  constructor(readonly shore: Shore) {}
  launch(company: number, due: number, men: number) {
    const beach = this.shore.bay.beaches![this.flotillas.length];
    const flotilla: Flotilla = { company, due, beach, cutters: [] };
    const n = Math.ceil(men / 20);
    // Full-strength late campaign companies bring as many as fourteen
    // cutters. Close the intervals to stay inside the navigable cove.
    const interval = Math.min(4.52, 39 / Math.max(1, n - 1));
    for (let i = 0; i < n; i++) {
      const z = beach + (i - (n - 1) * 0.5) * interval;
      // Wait alongside the nearest transport, keeping its hull clear on
      // both trips. Even a cutter due late in the action starts here.
      let berth = this.shore.width(z) + 64;
      for (const [at, off, size] of this.shore.bay.ships ?? []) {
        if (Math.abs(z - at) <= 17 * size + 2)
          berth = Math.min(berth, this.shore.width(at) + off - 17 * size - 6);
      }
      // The bow is half a metre up the wet sand when the keel stops.
      flotilla.cutters.push({
        x: this.shore.at(z, 4.34),
        z,
        berth: Math.max(6, berth - this.shore.width(z) - 4.34),
        first: i * 20,
        count: Math.min(20, men - i * 20),
      });
    }
    this.flotillas.push(flotilla);
    return flotilla;
  }
  distance(time: number, w: Flotilla) {
    // Approach from the anchored transports. Check way in the shallows
    // and push back empty after the last file is ashore.
    const t = Math.max(0, w.due - landingTime - time, time - w.due - 2.7);
    return t < 2 ? 0.64 * t * t : (t - 1) * 2.56;
  }
  course(c: Cutter, range: number) {
    // Accelerate away from the transport, then cruise at rowing speed.
    const left = c.berth - range;
    return left <= -3 ? c.berth : left < 3 ? c.berth - (left + 3) ** 2 / 12 : range;
  }
  heave(z: number, time: number, range: number) {
    return seaLevel + 0.08 + 0.13 * Math.min(1, range * 0.28) * Math.sin(z * 0.71 + time * 1.94);
  }
  // The ordinary field renderer draws this company's own uniforms,
  // colours, musicians and officers throughout the crossing.
  passenger(w: Flotilla, i: number, time: number) {
    const side = this.shore.side;
    const c = w.cutters[Math.floor(i / 20)];
    const row = Math.floor((i - c.first) / 2);
    const range = this.course(c, this.distance(time, w));
    const x = c.x + side * (range - 3.51 + row * 0.78);
    const z = c.z + side * (i % 2 ? -0.54 : 0.54);
    const y = this.heave(c.z, time, range) + 0.33;
    const wait = row * 0.17;
    const t = Math.min(1, Math.max(0, (time + landingTime - w.due - wait) / (landingTime - wait - 0.15)));
    const dest = this.position(w, i);
    const stepX = dest.x - x,
      stepZ = dest.z - z;
    return {
      x: x + stepX * t,
      z: z + stepZ * t,
      y,
      face: Math.atan2(-side, 0),
      stride: t > 0 && t < 1 ? t * Math.hypot(stepX, stepZ) * 3.61 : 0,
      onLand: t,
    };
  }
  position(w: Flotilla, i: number) {
    const launch = w.cutters[Math.floor(i / 20)];
    const slot = i - launch.first;
    const z = launch.z + ((slot % 4) - 1.5) * 0.75;
    return { x: this.shore.at(z, -1.2 - (4 - Math.floor(slot / 4)) * 0.88), z };
  }
  destination(w: Flotilla) {
    const z = w.beach;
    return { x: this.shore.at(z, -16), z };
  }
}
