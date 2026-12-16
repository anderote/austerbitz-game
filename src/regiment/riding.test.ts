import { it, expect } from 'vitest';
import { Battle, STEP } from './battle';
import { newExpedition } from './regiment';
import { gallop, undeadContact } from './riding';

for (const arm of ['hussar', 'cuirassier']) {
  it(arm + ' keeps a charge advantage without the old 3.46x hit', () => {
    const hit = (speed: number) => {
      const b = new Battle(newExpedition(23));
      const s = b.squads.find((q) => q.men.length && b.c.companies[q.id].arm === arm)!;
      const p = s.men[0];
      p.gallop = speed;
      p.moving = speed > 0;
      b['spawn']({ x: p.x, z: p.z - 1, time: 0, kind: 'lost', goal: p.x });
      const z = b.mobs.at(-1)!;
      z.health = 100;
      b['fire'](s, p, z, true);
      return { damage: 100 - z.health, pressure: undeadContact(p) };
    };
    const still = hit(0),
      charge = hit(1);
    expect(charge.damage / still.damage).toBeGreaterThan(2.5);
    expect(charge.damage / still.damage).toBeLessThan(3);
    expect(charge.pressure).toBeLessThan(still.pressure);
    let speed = 1;
    for (let tick = 0; tick < 8; tick++) speed = gallop(speed, 0, 1, STEP);
    expect(speed).toBe(0);
  });
}
