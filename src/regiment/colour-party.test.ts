import { formColumns } from './columns';
import { describe, it, expect, vi } from 'vitest';
import { Battle, STEP, type Man } from './battle';
import { fieldRole } from './colour-party';
import { newGrand, newCampaign, validate } from './regiment';
import { dist2 } from './world';
import { flag, makeFigure, Joint } from './orchard/figures';
import { displayField, type Stage, troopModel } from './orchard/field';

function field(id = 1, classic = false) {
  const c = classic ? newCampaign(9) : newGrand(9);
  const b = new Battle(c);
  b.plan.regiments[0] = b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 400;
  const s = b.squads[id],
    bearer = s.men.find((p) => fieldRole(p) === 'bearer')!;
  expect(bearer).toBeDefined();
  return { b, s, bearer };
}
function hit(b: Battle, p: Man, wound = false) {
  vi.spyOn(b, 'rng').mockReturnValueOnce(wound ? 0 : 0.9999);
  b['hurtMan'](p, 1e4);
}
describe('Retrieving the company standard', () => {
  it('holds the colour party back from a swarm, then recovers when the way opens', () => {
    const {b,s,bearer} = field();
    bearer.x = s.at.x;
    bearer.z = Math.min(...s.men.map(p=>p.z))-13;
    hit(b,bearer);
    const flag = s.fallenColours!;
    const crowd = Array.from({length:7},(_,i)=>{
      const m = b.revenant(flag, 'lost', 0);
      Object.assign(m, { x:flag.x+i-3, z:flag.z-3, speed:0, attack:40 });
      return m;
    });
    for(const q of b.squads) b.setFire(q.id,'hold');
    b.step(.7);
    expect(flag.runner).toBeUndefined();
    for(const m of crowd) m.health=0;
    b.step(.7);
    expect(flag.runner).toBeDefined();
  });
  it('keeps the same men on the fallen colours when the swarm closes behind them', () => {
    const { b, s, bearer } = field();
    bearer.x = s.at.x;
    bearer.z = Math.min(...s.men.map(p => p.z)) - 14;
    for (const q of b.squads) b.setFire(q.id, 'hold');
    hit(b, bearer);
    b.step(0.6);
    const flag = s.fallenColours!, runner = flag.runner!, escort = flag.escorts![0].man;
    for (let i = 0; i < 8; i++) {
      const m = b.revenant(flag, 'lost', 0);
      Object.assign(m, { x: flag.x + 5, z: flag.z + i - 4, speed: 0, attack: 100 });
    }
    b.step(1);
    expect(b.rescueRoutes.swarmed(flag)).toBe(true);
    expect(flag.runner).toBe(runner);
    expect(flag.escorts![0].man).toBe(escort);
    b.step(5);
    expect(s.fallenColours).toBeUndefined();
    expect(fieldRole(runner)).toBe('bearer');
  });
  it('passes recovery to the escort when a runner falls', () => {
    const { b, s, bearer } = field();
    bearer.x = s.at.x;
    bearer.z = Math.min(...s.men.map(p => p.z)) - 15;
    hit(b, bearer);
    b.step(0.35);
    const flag = s.fallenColours!;
    expect(flag.escorts).toHaveLength(1);
    const escort = flag.escorts![0].man;
    hit(b, flag.runner!);
    expect(flag.runner === escort).toBe(true);
    b.step(15);
    expect(fieldRole(escort)).toBe('bearer');
    expect(dist2(escort, escort.goal)).toBeLessThan(0.2);
  });
  it.each([false, true])(
    'drops at the casualty, walks one man out, restores the aura and returns him to formation (classic %s)',
    (classic) => {
      const { b, s, bearer } = field(1, classic);
      const old = s.men.map((p) => p.man.role);
      const at = { x: bearer.x, z: bearer.z };
      hit(b, bearer);
      expect(s.fallenColours).toMatchObject(at);
      expect(b.corpses.at(-1)?.job).not.toBe('bearer');
      b.step(5 * STEP);
      expect(s.sources).not.toContain(bearer);
      expect(s.fallenColours?.runner).toBeUndefined();
      b.step(STEP);
      const runner = s.fallenColours!.runner!;
      expect(runner).toBeDefined();
      expect(runner.man.company).toBe(s.id);
      const slot = { ...runner.goal };
      expect(fieldRole(runner)).not.toBe('bearer');
      expect(b.addStaff([s.id], 'bearer')).toHaveLength(0);
      let reached = false;
      for (let i = 0; i < 100 && s.fallenColours; i++) {
        b.step(STEP);
        if (dist2(runner, at) < 0.55 ** 2) reached = true;
      }
      expect(reached).toBe(true);
      expect(s.fallenColours).toBeUndefined();
      expect(fieldRole(runner)).toBe('bearer');
      expect(s.sources).toContain(runner);
      expect(runner.ranged).toBe(false);
      expect(runner.goal).toEqual(slot);
      expect(old.filter((job) => job === 'bearer')).toHaveLength(1);
      expect(runner.man.role).toBe('private');
      expect(s.men.filter((p) => fieldRole(p) === 'bearer')).toEqual([runner]);
      b.step(2);
      expect(dist2(runner, slot)).toBeLessThan(0.05);
      expect(b.addStaff([s.id], 'bearer')).toHaveLength(0);
      hit(b, runner);
      expect(s.fallenColours).toMatchObject({ x: runner.x, z: runner.z });
      b.step(3);
      expect(s.men.filter((p) => fieldRole(p) === 'bearer')).toHaveLength(1);
      b['finish'](true);
      expect(validate(structuredClone(b.c))).toBe(true);
    },
  );
  it('raises a dropped standard after 0.3 seconds within reach', () => {
    const { s, b, bearer } = field();
    hit(b, bearer);
    b.step(6 * STEP);
    const flag = s.fallenColours!,
      runner = flag.runner!;
    Object.assign(runner, { x: flag.x, z: flag.z });
    b.step(7 * STEP);
    expect(s.fallenColours).toBe(flag);
    b.step(STEP);
    expect(fieldRole(runner)).toBe('bearer');
  });
  it('cancels a live attempt on rout, even right over the flag, and resumes after rally', () => {
    const { s, b, bearer } = field();
    hit(b, bearer);
    b.step(0.6);
    const f = s.fallenColours!;
    expect(f.runner).toBeDefined();
    s.routing = 30;
    b.step(2);
    expect(f.runner).toBeUndefined();
    expect(f.held).toBe(0);
    expect(s.fallenColours).toBe(f);
    expect(s.men.some((p) => fieldRole(p) === 'bearer')).toBe(false);
    s.routing = 0;
    b.step(3);
    expect(s.fallenColours).toBeUndefined();
  });
  it('does not dispatch men while routing or across an obstruction, and retries a failed rescue', () => {
    const { s, b, bearer } = field();
    s.routing = 30;
    hit(b, bearer);
    b.step(1);
    const flag = s.fallenColours!;
    expect(flag.runner).toBeUndefined();
    s.routing = 0;
    const blocked = vi.spyOn(b.roads, 'clear').mockReturnValue(false);
    b.step(1);
    expect(flag.runner).toBeUndefined();
    blocked.mockRestore();
    b.step(0.2);
    expect(flag.runner).toBeDefined();
    hit(b, flag.runner!);
    expect(flag.runner).toBeUndefined();
    expect(s.fallenColours).toBe(flag);
    b.step(3);
    expect(s.fallenColours).toBeUndefined();
  });
  it('keeps an acting bearer through the return of the wounded man, without duplicating his flag', () => {
    const { s, b, bearer } = field();
    hit(b, bearer, true);
    b.step(3);
    const replacement = s.men.find((p) => fieldRole(p) === 'bearer');
    expect(replacement).toBeDefined();
    expect(b['rejoin'](bearer)).toBe(true);
    b.step(0.25);
    expect(bearer.man.role).toBe('bearer');
    expect(fieldRole(bearer)).toBe('private');
    expect(s.men.filter((p) => fieldRole(p) === 'bearer')).toEqual([replacement]);
  });
  it('gives the standard to a rider and leaves distant flags on the ground', () => {
    const { s, b, bearer } = field(6);
    const at = { x: bearer.x, z: bearer.z };
    bearer.z -= 60;
    hit(b, bearer);
    b.step(1);
    expect(s.fallenColours!.runner).toBeUndefined();
    Object.assign(s.fallenColours!, at);
    b.step(4);
    const rider = s.men.find((p) => fieldRole(p) === 'bearer');
    expect(rider).toBeDefined();
    expect(troopModel(b.c.companies[s.id].arm, fieldRole(rider!))).toBe('mountedColour');
  });
  it('lets an allied wing recover its own colours and stops when it withdraws', () => {
    const { b } = field();
    const w = b.wings[0];
    const first = w.men.find((p) => fieldRole(p) === 'bearer')!;
    b['hurtMan'](first, 1e4);
    expect(w.fallenColours).toBeDefined();
    b.step(3);
    const next = w.men.find((p) => fieldRole(p) === 'bearer')!;
    expect(next).toBeDefined();
    expect(w.fallenColours).toBeUndefined();
    b['hurtMan'](next, 1e4);
    w['shook'] = 120;
    b.step(2);
    expect(w.routingOut).toBe(true);
    expect(w.fallenColours).toBeDefined();
    expect(w.fallenColours?.runner).toBeUndefined();
  });
  it('moves the original standard off the fallen bearer and onto the captor', () => {
    const b = new Battle(newGrand(41));
    b.begin();
    const s = b.squads[1];
    const p = s.men.find((m) => fieldRole(m) === 'private')!;
    const slot = formColumns(b.map, 1, 4, 1, 120).find((d) => d.troop.role === 'standard')!;
    slot.troop.unit.rival = 'Austrian';
    b['spawn']({ ...slot, kind: 'lost', x: p.x, z: p.z });
    const m = b.mobs.at(-1)!;
    const calls: Parameters<Stage['put']>[] = [];
    const stage: Stage = {
      detail: 'near', inside: () => true, begin() { calls.length = 0; },
      flush() {}, put(...args) { calls.push(args); },
    };
    const flags = () => {
      displayField(stage, b, true);
      return calls.filter(([f, , , , , , , , , u]) => flag(f) && u?.flag === 0xffcb37);
    };
    const [original] = flags();
    expect(original[0]).toBe('colour');
    b['damageMob'](m, 10000);
    b.mobs.pop();
    b.time += 4;
    expect(flags().map((a) => a[0])).toEqual(['looseColour']);
    b.friends.update([p]);
    b.duty!['salvage'](4);
    p.x += 10;
    const held = flags();
    expect(held).toHaveLength(1);
    expect(held[0][1]).toBe(p.x);
    expect(held[0][9]).toEqual(original[9]);
  });
  it('uses the bearer’s pole and cloth without a second soldier', () => {
    const parts = (f: 'looseColour' | 'colour') => {
      const g = makeFigure(f);
      const tags = g.getAttribute('tag');
      const vertices = [];
      for (let i = 0; i < tags.count; i++) {
        const tag = tags.getX(i);
        if (f === 'colour' && tag !== Joint.Prop && tag !== Joint.Cloth) continue;
        const v = g.getAttribute('position');
        vertices.push(tag, v.getX(i), v.getY(i), v.getZ(i), g.getAttribute('fabric').getX(i));
      }
      return vertices;
    };
    expect(parts('looseColour')).toEqual(parts('colour'));
  });
  it('gives an enemy guard the same speedup when recovering its own dropped colours', () => {
    const b = new Battle(newGrand(41));
    b.begin();
    const slot = formColumns(b.map, 1, 4, 1, 120).find((d) => d.troop.role === 'line')!;
    b['spawn']({ ...slot, kind: 'lost', x: 0, z: -51 });
    const m = b.mobs.at(-1)!,
      d = b.duty!;
    b.hostiles.update([m]);
    const drop = d.standard(m, 7, false, 'foot', 1, m.troop!.unit.rival)!;
    b.time = drop.at + 0.99;
    d['salvage'](STEP);
    expect(d.seek(m)).toBeUndefined();
    b.time = drop.at + 1;
    d['salvage'](1.5);
    expect(d.seek(m)).toBe(drop);
    d['salvage'](0.25);
    expect(d.recaptured.has(m)).toBe(false);
    d['salvage'](0.25);
    expect(d.recaptured.get(m)).toBe(drop.colours);
  });
  it('interrupts an enemy colour guard as soon as its detachment breaks', () => {
    const b = new Battle(newGrand(41));
    b.begin();
    const d = b.duty!;
    const slot = formColumns(b.map, 1, 4, 1, 120).find((d) => d.troop.role === 'line')!;
    b['spawn']({ ...slot, kind: 'lost', x: 0, z: -51 });
    const m = b.mobs.at(-1)!;
    b.hostiles.update([m]);
    const drop = d.standard(m, 7, false, 'foot', 1, m.troop!.unit.rival)!;
    drop.at = b.time - 3;
    d['salvage'](STEP);
    expect(d.seek(m)).toBe(drop);
    m.troop!.unit.retreat = true;
    expect(d.seek(m)).toBeUndefined();
    d['salvage'](4);
    expect(d.drops).toContain(drop);
    expect(d.recaptured.size).toBe(0);
  });
});
