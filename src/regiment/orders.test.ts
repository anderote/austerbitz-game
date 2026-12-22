import { describe, expect, it } from 'vitest';
import { Battle, STEP } from './battle';
import { deployLine } from './deployment';
import { newCampaign, newGrand, newMarch, oldForts, validate } from './regiment';
import { dist2, fieldIndex, water } from './world';
import { allFields } from './career';
import { historicalOrders } from './orders-book';
import { obstruction } from './geography';
import { berezina, borodino } from './scenarios';
import { formColumns } from './columns';
import { Party } from './procession';
import { Navigation } from './navigation';

describe('Headquarters', () => {
  it('has a complete set of orders for every posting, with reachable escorted routes on both maps of Russia', () => {
    expect(historicalOrders).toHaveLength(allFields.length);
    const distances: number[] = [];
    let expected = 0, completed = 0, verified = 0,
      choices = 0;
    for (let n = 1; n <= 192; n++) {
      const c = n > 180 ? newMarch(19) : newMarch(12, 'regular', true, 'europe');
      c.night = n > 180 ? n - 180 : n;
      c.works = oldForts(fieldIndex(c));
      deployLine(c);
      const first = new Battle(c);
      const options = first.orders!.script.posts?.length ?? 1;
      if (n <= 180) {
        const o = first.orders!;
        const companies = first.squads.filter((s) => s.men.length);
        const range = o.script.path[0].at.flatMap((k) =>
          companies.map((s) => Math.sqrt(dist2(s.at, o.sites[k]))),
        );
        distances.push(Math.min(...range));
      }
      expect(first.orders!.count).toBeGreaterThanOrEqual(2);
      for (let k = 0; k < options; k++) {
        const b = k ? new Battle(structuredClone(c)) : first;
        const o = b.orders!;
        expect(o.pick(k)).toBe(true);
        choices++;
        // Isolate mission logic from combat. The real navigator still has to
        // get every party through the actual buildings, bridges and broken ice.
        b.state = 'fight';
        b.wave = b.plan.waveCounts.length;
        o.begin();
        expected += o.script.path.reduce((n,s)=>n+(s.loads?.length??0)+(s.action==='cross'?o.crossing!.parties.length:0),0);
        let ticks = 0,
          stage = -1;
        const sent = new Set<number>();
        // Issue real movement orders, including posts behind rivers and walls.
        // Only simulate the companies on duty here. No teleporting into a ring.
        while (!o.complete && !o.failed && ticks++ < 3300) {
          const moving =
            o.step?.action === 'intercept' ||
            (o.step?.action === 'escort' && o.script.engagement === 'colours');
          if (stage !== o.index || (moving && ticks % 24 === 0)) {
            stage = o.index;
            for (const p of o.marks) {
              if (p.goal) continue;
              const n = b.squads[p.index].men.length;
              const files = o.step?.special === 'square' ? Math.max(5, Math.ceil(Math.sqrt(n))) : 18;
              expect(
                b.move(p.index, { ...o.destination(p), angle: 0, files }),
                'Day ' + c.night + ' · ' + p.name,
              ).toBe(true);
              sent.add(p.index);
              if (o.step?.action === 'evacuate') {
                for (const [i, dx] of [[1, -15], [2, 15], [3, 0]]) {
                  expect(b.move(i,{x:p.x+dx,z:p.z+(dx?10:-14),angle:0,files:12})).toBe(true);
                  sent.add(i);
                }
              }
              if (o.rallying)
                for (let i = 1; i < o.musterSize; i++) {
                  expect(b.move(i, { ...o.destination(p), angle: 0, files: 16 })).toBe(true);
                  sent.add(i);
                }
            }
          }
          b.time += 0.125;
          b['clock']++;
          for (const i of sent) {
            const s = b.squads[i];
            if (s.men.some((p) => p.moving || dist2(p, p.goal) > 0.01)) b['updateSquad'](s, 0.125);
          }
          for (const p of o.parties)
            if (!p.waiting && !p.settled && (water(p.x, p.z, b.map) || obstruction(p.x, p.z, b.map, 0.01)))
              throw Error('Escorts left the road at ' + n);
          b.mobs.length = 0;
          o.update(0.125);
          if (o.decision) expect(o.respond(true)).toBe(true);
        }
        expect(o.complete, 'Day ' + n + ' ' + o.objective).toBe(true);
        verified += o.escorts;
        completed += o.index;
      }
    }
    // Some close defences are intentional. Most fields should ask for a march.
    expect(distances.filter((n) => n < 25).length).toBeLessThan(12);
    expect(distances.sort((a, b) => a - b)[90]).toBeGreaterThan(70);
    expect(verified).toBe(expected);
    expect(completed).toBeGreaterThanOrEqual(choices * 2);
    expect(choices).toBeGreaterThan(210);
  }, 60000);
  it('treats a defended objective and convoy survival separately, leaves seven nights alone', () => {
    expect(new Battle(newCampaign(99)).orders).toBeUndefined();
    for (const difficulty of ['regular', 'story'] as const) {
      const c = newGrand(543, difficulty),
        b = new Battle(c);
      b.begin();
      const o = b.orders!;
      expect(o.index).toBe(0);
      b.wave = b.plan.waveCounts.length;
      b['spawns'].length = 0;
      b.mobs.length = 0;
      for (const s of b.squads) for (const p of s.men) p.z = 21;
      o.grace = 0.01;
      b.step(STEP);
      expect(b.victorySeconds).toBe(30);
      expect(b.conclude()).toBe(true);
      // Unmet orders cost the bonus. With no enemy left and the army
      // still standing, they do not independently end a campaign.
      expect(b.report?.won).toBe(true);
      expect(b.report?.orders?.met).toBe(0);
      expect(b.resolve).toBe(100);
      expect(validate(c)).toBe(true);
    }
  });
  it('shows separate targets, explains a shortfall and records the wounded crossing outside the army roll', () => {
    const c = berezina(),
      b = new Battle(c);
    b.begin();
    const q = b.orders!.crossing!;
    q.lit = true;
    q.clock = 68;
    for (const p of q.parties) p.done = true;
    q.rescued = 1338;
    q.carts = 24;
    q.patients = 57;
    b.orders!.update(0.1);
    expect(b.orders!.failed).toContain('102 more marchers');
    expect(b.orders!.result()).toMatchObject({
      saved: 1338,
      carts: 24,
      crossing: { patients: 57, seconds: 68 },
    });
    expect(q.kept).toBe(false);
    q.rescued = 1440;
    q.carts = 12;
    expect(q.kept).toBe(true);
  });
  it('releases the rear guard for the Zembin road as soon as the last file is clear', () => {
    const b = new Battle(berezina()), o = b.orders!, q = o.crossing!;
    b.begin();
    b.step(0.25);
    q.lit = true;
    q.clock = 68;
    for (const p of q.parties) p.done = true;
    q.rescued = 1440;
    q.carts = 12;
    o.update(0.1);
    expect(o.waiting).toBe(false);
    expect(o.step?.action).toBe('retire');
    expect(o.marks[0].name).toBe('Zembin road');
    expect(o.marks[0].x).toBeCloseTo(q.outlets[0].x, 0);
    expect(o.marks[0].z).toBeGreaterThan(14);
    b.wave = 2;
    expect(o.counterOrder).toBeUndefined();
  });
  it('dispatches the named pair to different bridgeheads together and keeps previously assigned troops in place', () => {
    const b = new Battle(berezina()),
      o = b.orders!;
    expect(o.pair([])).toBeUndefined();
    b.begin();
    expect(o.pair([])!.every((p) => p.hold)).toBe(true);
    const pair = o.pair([4, 5])!;
    const ids = pair.map((e) => e.s.id);
    expect(new Set(ids).size).toBe(2);
    expect(o.pair(ids)!.map((p) => p.s.id)).toEqual(ids);
    expect(o.dispatchPair([ids[0], ids[0]])).toBe(false);
    const old = b.squads.map((s) => s.order);
    expect(o.dispatchPair(ids)).toBe(true);
    expect(o.pair(ids)!.every((p) => p.hold)).toBe(true);
    expect(o.dispatchPair(ids)).toBe(false);
    for (const s of b.squads) if (!ids.includes(s.id)) expect(s.order).toEqual(old[s.id]);
    expect(b.time).toBe(0);
  });
  it('holds a bridge for one crew, stalls for the other and can repair the lost crossing', () => {
    const c = berezina(),
      b = new Battle(c),
      o = b.orders!,
      q = o.crossing!;
    expect(q.parties.reduce((n, p) => n + (p.cargo === 'foot' ? p.number : 0), 0)).toBe(2400);
    expect(q.parties.filter((p) => p.cargo === 'train')).toHaveLength(24);
    b.begin();
    b.step(0.25);
    expect(q.lit).toBe(true);
    q.crews[0].health = 0;
    for (const s of b.squads) {
      s.at = { x: 64, z: 16 };
      for (const p of s.men) {
        p.x = 64;
        p.z = 16;
      }
    }
    const t = q.clock;
    o.update(0.25);
    expect(q.clock).toBe(t);
    const s = b.squads[0];
    s.at = q.crews[0];
    for (const p of s.men) {
      p.x = s.at.x;
      p.z = s.at.z;
    }
    o.update(0.25);
    expect(q.clock).toBeGreaterThan(t);
    expect(b.withdraw()).toBe(true);
    expect(b.report?.orders?.withdrawal).toBe(true);
    expect(b.withdraw()).toBe(false);
  });
  it('turns living opponents into actual allied soldiers and preserves headcount at the armistice', () => {
    // Use the actual armistice field. Borodino has a standing redoubt
    // garrison of its own as soon as the first wave starts.
    const c = borodino();
    c.night = 5;
    c.history.push({ ...c.history[2], night: 4 });
    c.works = oldForts(fieldIndex(c));
    deployLine(c);
    const b = new Battle(c);
    expect(b.orders?.script.engagement).toBe('armistice');
    b.begin();
    for (const enemy of formColumns(b.map, 1, 4, 1, 120)) b['spawn']({ ...enemy, z: -26, kind: 'lost' });
    const k = b.allies.length;
    b.answerTruce(true);
    expect(b.joined).toBe(120);
    expect(b.allies.length).toBe(k + 120);
    expect(b.wings.at(-1)?.truce).toBe(true);
    expect(b.mobs.filter((m) => !!m.health)).toHaveLength(0);
    b['finish'](true);
    expect(b.report!.support?.fielded).toBe(k + 120);
    expect(validate(b.c)).toBe(true);
  });
  it('checks a moving party again after a new obstruction and keeps it off the water', () => {
    const b = new Battle(berezina()),
      nav = new Navigation([], b.map);
    const p = new Party('train', { x: 33, z: -52 }, [{ x: 33, z: -12 }], 0);
    p.advance(nav, 0.6);
    const hole = { x: 33, z: -35, radius: 3 };
    nav.cut(hole);
    for (let i = 0; i < 720 && !p.done; i++) {
      p.advance(nav, STEP);
      expect(Math.hypot(p.x - hole.x, p.z - hole.z)).toBeGreaterThan(3);
      expect(water(p.x, p.z, b.map)).toBe(false);
    }
    expect(p.done).toBe(true);
  });
});
