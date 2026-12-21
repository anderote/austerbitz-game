import { it, expect } from 'vitest';
import { Battle, companyFigures, STEP } from './battle';
import { newCampaign, newGrand } from './regiment';
import { firingDepth, points } from './growth';
import { slot } from './world';

it('adds two full ranks to independent fire without changing training or borrowing volley power', () => {
  for (const c of [newCampaign(42), newGrand(42)]) {
    const b = new Battle(c), s = b.squads[1], co = c.companies[s.id];
    co.training = { perks: ['volley'], points: { rank: 2 } };
    const base = firingDepth(co) / 100;
    b.setFire(s.id, 'hold');
    const single = companyFigures(b, s);
    b.setFire(s.id, 'free');
    const free = companyFigures(b, s);
    expect(free.depth).toBeCloseTo(base + 2);
    expect(free.damage).toBeCloseTo(single.damage);
    expect(free.aim).toBeCloseTo(single.aim);
    b.setFire(s.id, 'volley');
    const volley = companyFigures(b, s);
    expect(volley.depth).toBeCloseTo(base + Number(!!c.route));
    expect(volley.damage).toBeGreaterThan(free.damage * 1.19);
    expect(points(co, 'rank')).toBe(2);
  }
});

it('actually fires three full ranks at will and closes the third rank when volley resumes', () => {
  const b = new Battle(newGrand(42));
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 200;
  const s = b.squads[1];
  for (const unit of b.squads) b.setFire(unit.id, unit === s ? 'free' : 'hold');
  s.men = s.men.filter(m => m.ranged).slice(0, 40);
  s.order = { x: 0, z: 0, files: 10, angle: 0 };
  s.at = { x: 0, z: 0 };
  s.men.forEach((p, i) => Object.assign(p, (p.goal = slot(s.order, i, 40)), { path: [], face: 0 }));
  for (let x = -5; x <= 5; x++) {
    b['spawn']({ x, z: -22, goal: x, time: 0, kind: 'lost' });
    Object.assign(b.mobs.at(-1)!, { speed: 0, health: 1000 });
  }
  b.step(3);
  expect(s.men.filter(p => p.attacks)).toHaveLength(30);
  expect(s.men.slice(30).every(p => !p.attacks)).toBe(true);
  b.setFire(s.id, 'volley');
  b.step(STEP);
  expect(s.men.filter(p => !p.rearRank)).toHaveLength(20);
});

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
