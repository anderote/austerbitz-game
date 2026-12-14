import { describe, it, expect } from 'vitest';
import { Battle } from './battle';
import { newGrand, nextDay, validate, type Campaign } from './regiment';
import { exchange, novice, temperament, distinction, veteran, scar } from './distinctions';
import { service } from './growth';

function field(c: Campaign = newGrand(313)) {
  const b = new Battle(c);
  b.begin();
  b['spawns'].length = 0;
  b.countdown = 200;
  return b;
}

describe('Regimental service', () => {
  it('keeps captains, battle scars, portraits and the story of a succession in a rolling save', () => {
    const b = field(),
      c = b.c,
      s = b.squads[1];
    const officer = s.men.find((m) => m.man.role === 'officer')!;
    const next = s.men.find((m) => m.man.role === 'private')!;
    next.man.role = 'sergeant';
    const hurt = s.men.find((m) => m.man.role === 'private')!;
    next.man.xp = 12;
    hurt.man.wounds = 1;
    officer.hp = hurt.hp = 0;
    b.lost.push(officer.man.id);
    b.hurt.push(hurt.man.id);
    b['finish'](true);
    const r = b.report!.citations!;
    expect(next.man.role).toBe('officer');
    expect(next.man.personal?.predecessor).toBe(officer.man.id);
    expect(next.man.personal?.medals).toContain('command');
    expect(r.captains).toContain(next.man.id);
    expect(r.scars).toBe(1);
    const wound = hurt.man.personal!.scars![0];
    expect(scar(hurt.man, wound)).toBe(true);
    nextDay(c);
    const saved = JSON.parse(JSON.stringify(c)) as Campaign;
    expect(validate(saved)).toBe(true);
    saved.detail = { day: saved.night, ids: [1] }; // Follow the successor into the next detachment.
    const second = field(saved);
    second.step(0.4);
    const s2 = second.squads[1];
    expect(s2.men.filter((p) => p.man.role === 'officer').map((p) => p.man.id)).toEqual([next.man.id]);
    expect(s2.kit.command).toBe(temperament(c, next.man));
    const q = saved.roster.find((p) => p.id === hurt.man.id)!;
    expect(scar(q, wound)).toBe(true);
    q.personal!.scars!.push(wound);
    expect(validate(saved)).toBe(false);
  });
  it('credits the soldier who took a standard and the company that earned the tradition', () => {
    const c = newGrand(4),
      co = c.companies[1];
    co.record = { flags: 1, unbroken: 4 };
    const b = field(c),
      s = b.squads[1],
      p = s.men[0];
    b.duty!.standard(p, 7);
    b.duty!.standard(p, 7);
    expect(b.duty!.drops).toHaveLength(1);
    b.step(2);
    expect(b.duty!.citations.colours).toHaveLength(0);
    b.step(2);
    const trophy = b.duty!.citations.colours[0];
    expect(trophy.number).toBe(7);
    expect(trophy.company).toBe(1);
    s.kills = s.merit = 65;
    b['finish'](true);
    expect(c.roster.find((m) => m.id === trophy.man)?.personal?.medals).toContain('eagle');
    expect(distinction(co, 'flags')).toBe(true);
    expect(distinction(co, 'unbroken')).toBe(true);
    expect(validate(c)).toBe(true);
    trophy.number = -5;
    expect(validate(c)).toBe(false);
  });
  it('permits only a compatible camp transfer and awards no free company progress', () => {
    const c = newGrand(15);
    for (let i = 0; i < 3; i++) {
      field(c)['finish'](true);
      nextDay(c);
    }
    const teacher = c.roster.find((m) => m.company === 0 && m.role === 'private')!;
    teacher.xp = 104;
    teacher.kills = 46;
    for (const m of c.roster) if (m.company === 1 && m.role === 'private') m.xp = 0;
    const recipient = novice(c, 1)!;
    recipient.kills = 1;
    const before = c.companies.map((_, i) => service(c, i));
    expect(veteran(c, teacher)).toBe(true);
    expect(exchange(c, teacher.id, 6)).toBe(false);
    expect(exchange(c, teacher.id, 1)).toBe(true);
    expect(exchange(c, teacher.id, 0)).toBe(false);
    expect(teacher.company).toBe(1);
    expect(recipient.company).toBe(0);
    expect(c.companies.map((_, i) => service(c, i))).toEqual(before);
    expect(validate(c)).toBe(true);
    teacher.kills++;
    expect(service(c, 1)).toBe(before[1] + 1);
    for (let i = 0; i < 5; i++) {
      c.detail = { day: c.night, ids: [1] }; // The mentor must march with his students.
      const b = field(c);
      b['finish'](true);
      expect(b.report!.citations!.taught).toBe(i < 4 ? 8 : 0);
      expect(validate(c)).toBe(true);
      nextDay(c);
    }
    expect(teacher.personal!.medals).toContain('teacher');
    expect(teacher.personal!.taught).toBe(32);
    teacher.postedKills = teacher.postedKills! - 1;
    expect(validate(c)).toBe(false);
  });
  it('does not grant battlefield honours, command, or instructor credit on a defeat', () => {
    const b = field(),
      s = b.squads[1];
    const captain = s.men.find((m) => m.man.role === 'officer')!;
    captain.hp = 0;
    b.lost.push(captain.man.id);
    for (const p of s.men) p.man.xp = 24;
    s.kills = s.merit = 2400;
    b['finish'](false);
    expect(b.report!.citations!.captains).toHaveLength(0);
    expect(b.report!.citations!.medals).toBe(0);
    expect(b.c.companies[1].record).toBeUndefined();
    expect(validate(b.c)).toBe(true);
  });
});
