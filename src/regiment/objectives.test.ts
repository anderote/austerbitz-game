import { describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { request, patrolRadius, assignment, fixedPost } from './objectives';
import { newGrand, oldForts } from './regiment';
import { allChapters, allFields } from './career';
import { fieldIndex, order } from './world';
import { best } from './road';
function field(day: number) {
  const c = newGrand(144);
  c.night = day;
  c.works = oldForts(fieldIndex(c));
  const b = new Battle(c);
  expect(b.begin()).toBe(true);
  b['spawns'].length = 0;
  b.countdown = 200;
  return b;
}
function send(b: Battle, id: number) {
  const s = b.squads[id];
  expect(b.move(id, order(b.sortie.target, s.order, undefined, s.men.length, b.map))).toBe(true);
}
describe('Optional missions', () => {
  it('teaches all six assignments in the opening chapter, with variety throughout', () => {
    const c = newGrand(1);
    const kinds = Array.from({ length: 6 }, (_, i) => request(i + 1, c).kind);
    expect(new Set(kinds).size).toBe(6);
    expect(kinds[0]).toBe('hold');
    for (const chapter of allChapters) {
      if (chapter.fields.length >= 4)
        expect(new Set(chapter.fields.map(assignment)).size, chapter.name).toBeGreaterThan(1);
    }
    expect(allFields.every((f) => kinds.includes(assignment(f)))).toBe(true);
    expect(request(4).kind).toBe('hold');
    expect(request(4, true).kind).toBe('hold');
  });
  it('permits a second company to finish the signal chain and reveal reserves', () => {
    const b = field(2);
    send(b, 0);
    b.step(10);
    expect(b.sortie.second).toBe(true);
    expect(b.orders!.revealed).toBe(false);
    send(b, 1);
    b.step(18);
    expect(b.heldBy).toBe(1);
    expect(b.orders!.revealed).toBe(true);
  });
  it('keeps an escort together until the same company brings the party back', () => {
    const b = field(3);
    send(b, 0);
    b.step(12);
    expect(b.sortie.escort).toBe(0);
    send(b, 1);
    b.step(18);
    expect(b.heldBy).toBe(-1);
    send(b, 0);
    b.step(19);
    expect(b.heldBy).toBe(0);
    expect(b.sortie.waitingForReturn).toBe(false);
  });
  it('restores the original rendezvous when the escort breaks', () => {
    const b = field(3);
    send(b, 0);
    b.step(12);
    b.squads[0].routing = 7;
    b.sortie.update(0.05);
    expect(b.sortie.escort).toBe(-1);
    expect(b.sortie.target).toEqual(b.objectiveSite);
    expect(b.heldBy).toBe(-1);
  });
  it('counts real packs collected by multiple companies', () => {
    const b = field(4);
    expect(fixedPost(b.objectiveSite)).toBe(false);
    for (const id of [1, 0, 1]) {
      b.duty!.drop(b.squads[id].men[0], 'Supplies', true);
      b.step(1);
    }
    expect(b.duty!.recovered).toBe(3);
    expect(b.heldBy).toBe(1);
  });
  it('counts only enemies defeated in the marked perimeter', () => {
    const b = field(5);
    const p = b.objectiveSite;
    for (let i = 0; i < 22; i++) b.sortie.defeated({ x: p.x + patrolRadius + 1, z: p.z }, 1);
    for (let i = 0; i < 15; i++) b.sortie.defeated(p, 2);
    expect(b.heldBy).toBe(-1);
    b.sortie.defeated(p, 0);
    expect(b.heldBy).toBe(0);
  });
  it.each([true, false])('requires custody of the trophy through the last tick (lost %s)', (lost) => {
    const b = field(6),
      s = b.squads[1];
    b.duty!.standard(s.men[0], 7);
    b.step(4);
    expect(b.duty!.citations.colours.length).toBe(1);
    expect(b.heldBy).toBe(-1);
    if (lost) s.routing = 5;
    b['finish'](true);
    expect(b.heldBy).toBe(lost ? -1 : 1);
    expect(best(b.c, 6) & 4).toBe(lost ? 0 : 4);
  });
});
