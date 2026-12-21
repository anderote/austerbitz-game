import { describe, it, expect } from 'vitest';
import { FieldSchool, lessons } from './field-school';
import { studied } from './studies';
import { carePlan } from './baggage';

const commands = {
  line: ['select', 'column', 'line'],
  volley: ['hold', 'volley'],
  free: ['free'],
  flags: ['advance'],
  guns: ['canister', 'target'],
  ward: ['ward'],
  skills: ['accuracy', 'watch'],
  kit: ['kit'],
  pile: ['torch', 'target'],
  blue: ['rolls', 'blueFlame', 'blue', 'target'],
  rescue: ['free'],
};
describe('Field school', () => {
  for (const [i, [name, , title]] of lessons.entries()) it('teaches ' + title, () => {
    const f = new FieldSchool(i);
    const { b } = f;
    for (const key of commands[name]) {
      expect(f.brief().actions.map(a => a[0])).toContain(key);
      f.action(key);
      if (key === 'column') expect(f.squad.order.files).toBe(1);
    }
    // Exercise the real battle clock at varying render rates.
    for (let j = 0; f.active && j < 900; j++) f.advance(j % 2 ? 1/60 : 1/25);
    expect(f.done).toBe(true);
    expect(f.brief().result).toBeTruthy();
    const now = b.time;
    f.advance(3);
    expect(b.time).toBe(now);
    expect(b.c.history).toHaveLength(0);
    switch (name) {
      case 'line': expect(f.squad.formation).toBe('line'); break;
      case 'volley': case 'free': case 'guns': expect(f.squad.kills).toBeGreaterThan(0); break;
      case 'flags': expect(f.squad.men.filter(m => m.prize)).toHaveLength(2); break;
      case 'ward': expect(carePlan(b.c).beds).toBe(12); break;
      case 'skills': expect(f.co.training?.perks).toContain('watch'); break;
      case 'kit': expect(f.co.gear.torches).toBe(1); break;
      case 'pile': expect(b.corpses.some(m => m.burn)).toBe(true); break;
      case 'blue':
        expect(studied(b.c, 'blueFlame')).toBe(1);
        expect(b.mobs).toHaveLength(0);
        expect(b.corpses.some(m => m.burn)).toBe(false);
        expect(f.squad.men.some(m => m.man.xp > 0)).toBe(true);
        break;
      case 'rescue':
        expect(b.hospital?.returned).toBe(1);
        expect(f.squad.men).toHaveLength(30);
        expect(b.lost).toEqual([]);
    }
  });
});
