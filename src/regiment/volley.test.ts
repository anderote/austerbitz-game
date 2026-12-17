import { it, expect } from 'vitest';
import { Battle, STEP } from './battle';
import { newGrand } from './regiment';
import { slot } from './world';

it('keeps a fresh line firing together over successive volleys', () => {
  const b = new Battle(newGrand(42));
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 200;
  const s = b.squads[1];
  for (const unit of b.squads) b.setFire(unit.id, unit === s ? 'volley' : 'hold');
  s.order = { x: 0, z: 0, files: 20, angle: 0 };
  s.men.forEach((p, i) => Object.assign(p, (p.goal = slot(s.order, i, s.men.length)), { path: [], face: 0 }));
  for (let x = -12; x <= 12; x += 2) {
    b['spawn']({ x, z: -24, goal: x, time: 0, kind: 'lost' });
    Object.assign(b.mobs.at(-1)!, { speed: 0, health: 1000 });
  }
  // Four volleys of two ranks, allowing for a few slower loaders.
  let previous = 0;
  for (const deadline of [4, 14, 24, 34]) {
    while (b.time < deadline && b.state === 'fight') b.step(STEP);
    expect(s.shots - previous).toBeGreaterThanOrEqual(36);
    expect(s.shots - previous).toBeLessThanOrEqual(40);
    previous = s.shots;
  }
});
