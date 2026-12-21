import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { Battle, STEP, type Corpse } from './battle';
import { displayField, type Stage } from './orchard/field';
import { newCampaign } from './regiment';
import { Light } from './light';
import { Effects } from './effects';
import type { Setting } from './terrain';

function session() {
  const b = new Battle(newCampaign(521));
  b.plan.waveCounts[0] = 0;
  b.begin();
  b.countdown = 200;
  b.effects.length = 0;
  const effects = new Effects(new Scene(), new Light());
  const set = { windows: [], smoke: [] } as unknown as Setting;
  const frame = (gore = true) => {
    effects.update(b, set, 0, 0, 0.016, gore, 0.08);
    b.effects.length = 0;
  };
  frame();
  return { b, effects, frame };
}
describe('Battlefield effects', () => {
  it('settles a burning body into one cooling ash patch on simulation time', () => {
    const { b, effects, frame } = session();
    const body: Corpse = { x: 3, z: -13, angle: 0, id: 26, kind: 'man', ci: 1, time: -2 };
    b.corpses.push(body);
    b.pyres.ignite(body, 2);
    const { start, end } = body.burn!;
    const progress: number[] = [];
    const stage: Stage = {
      detail: 'near', begin() {}, inside: () => true, flush() {},
      put(...args) {
        if (args[1] === body.x && args[3] === body.z && args[7]! < 0) progress.push(-args[11]!);
      },
    };
    const render = (time: number) => {
      b.time = time;
      b.pyres.update();
      displayField(stage, b, true);
      frame();
    };
    render(start);
    expect(effects['formingAsh'].mesh.count).toBe(0);
    render(start + 0.8 * (end - start));
    render(b.time);
    expect(progress[1]).toBeCloseTo(0.8);
    expect(progress[2]).toBe(progress[1]);
    expect(effects['formingAsh'].mesh.count).toBe(1);
    expect(effects['ash'].mesh.count).toBe(0);
    render(end + 0.1);
    render(end + 14);
    expect(progress).toHaveLength(3);
    expect(effects['formingAsh'].mesh.count).toBe(0);
    expect(effects['ash'].mesh.count).toBe(1);
  });
  it('leaves a single stain after pickup and respects the gore switch', () => {
    const { b, effects, frame } = session();
    const mesh = effects['remains']['pools'].mesh;
    b.corpses.push({ x: 3, z: -13, angle: 0.77, id: 26, kind: 'man', ci: 1, time: -2, transient: true });
    frame();
    frame();
    expect(mesh.count).toBe(1);
    b.corpses.length = 0;
    frame(false);
    expect(mesh.visible).toBe(false);
    frame();
    expect(mesh.visible).toBe(true);
    expect(mesh.count).toBe(1);
    b.time = 1;
    frame();
    const { bloodMap, bloodRect } = effects['light'].uniforms;
    expect(bloodMap.value!.image.data.some(v => v > 0)).toBe(true);
    const upload = bloodMap.value!.version;
    frame();
    expect(bloodMap.value!.version).toBe(upload);
    frame(false);
    expect(bloodRect.value.z).toBe(0);
    frame(true);
    expect(bloodRect.value.z).toBeGreaterThan(0);
    effects['remains'].begin(new Battle(newCampaign(23)));
    expect(bloodMap.value).toBeNull();
    expect(bloodRect.value.z).toBe(0);
  });
  it('carries tall dark smoke downwind and lets the plume outlive the fire', () => {
    const { b, effects, frame } = session();
    for (let i = 0; i < 16; i++)
      b.corpses.push({ x: 3, z: -13, angle: 0, id: i, kind: 'man', ci: 1, time: -2 });
    b.pyres.ignite(b.corpses[0], 2);
    const clouds = effects['plumes'].cloud;
    const soot = effects['soot'];
    const update = (time: number) => {
      b.time = time;
      b.pyres.update();
      frame();
    };
    update(1);
    expect(soot.puffs.length).toBeGreaterThan(0);
    const { x, y, wind } = soot.puffs[0];
    update(5.75);
    let k = 0;
    for (let i = 1; i < clouds['geo'].instanceCount; i++)
      if (clouds['centre'].getY(i) > clouds['centre'].getY(k)) k = i;
    expect(clouds['centre'].getY(k)).toBeGreaterThan(y + 7);
    expect((clouds['centre'].getX(k) - x) * Math.sign(wind)).toBeGreaterThan(1);
    const count = soot.puffs.length;
    frame();
    expect(soot.puffs.length).toBe(count);
    const last = Math.max(...b.corpses.map(c => c.burn?.end ?? 0));
    update(last - 0.7);
    update(last + 0.4);
    expect(soot.puffs.length).toBeGreaterThan(0);
    update(last + 17);
    expect(soot.puffs).toHaveLength(0);
  });
  it('separates the blast, settling debris and high smoke and stops them on pause', () => {
    const { b, effects, frame } = session();
    b.effects.push({ kind: 'burst', x: 2, z: -5, size: 2 });
    frame();
    const live = () => effects['particles'].map((p) => p.type);
    for (const k of ['blast', 'debris', 'ember', 'smoke']) expect(live()).toContain(k);
    b.step(0.85);
    frame();
    expect(live()).not.toContain('blast');
    expect(live()).not.toContain('debris');
    b.step(2.35);
    frame();
    const n = live().length;
    expect(n).toBeGreaterThan(0);
    expect(live().every((k) => k === 'smoke')).toBe(true);
    for (let i = 0; i < 20; i++) frame();
    expect(live().length).toBe(n);
    b.step(2);
    frame();
    expect(live()).toHaveLength(0);
  });
  it('follows game time during pause and fast forward', () => {
    const { b, effects, frame } = session();
    b.effects.push({ kind: 'shot', x: 1, z: 2, angle: Math.PI / 2 });
    frame();
    const live = () => effects['particles'].map((p) => p.type);
    expect(live()).toContain('flash');
    for (let i = 0; i < 12; i++) frame();
    expect(live()).toContain('flash');
    b.step(4 * STEP);
    frame();
    expect(live()).not.toContain('flash');
    expect(live()).toContain('smoke');
    b.step(3);
    frame();
    // The last ink curls linger after the original plume would expire.
    expect(live()).toContain('smoke');
    b.step(2);
    frame();
    expect(live()).toHaveLength(0);
  });
  it('carries hit direction and raised footing into the effect, with immediate gore toggle', () => {
    const { b, effects, frame } = session();
    const p = b.squads[1].men[3];
    p.lift = 2.45;
    b['hurtMan'](p, 0.01, Math.PI / 2);
    expect(b.effects.at(-1)).toMatchObject({ kind: 'hit', lift: 2.45, angle: Math.PI / 2 });
    frame();
    const drops = () => effects['particles'].filter((v) => v.type === 'blood');
    expect(drops().length).toBeGreaterThan(1);
    expect(drops().every((v) => v.dx > 0)).toBe(true);
    frame(false);
    expect(drops()).toHaveLength(0);
    b['hurtMan'](p, 2000, 0.1);
    expect(b.effects.at(-1)).toMatchObject({ kind: 'fall', angle: 0.1, lift: 2.45 });
    frame(false);
    expect(drops()).toHaveLength(0);
  });
  it('lifts each body from its own place before it can attack, once on the game clock', () => {
    const { b, frame, effects } = session();
    const runners: Parameters<Stage['put']>[] = [];
    const cast: Stage = {
      detail: 'near',
      begin() {
        runners.length = 0;
      },
      inside: () => true,
      flush() {},
      put(...args) {
        // A line soldier keeps his coat even when the simulation assigns the runner strain.
        if (args[0] === 'fallen') runners.push(args);
      },
    };
    const cloth = effects['remains']['down'];
    const from: Corpse = { x: 3, z: -13, angle: 0.77, id: 26, kind: 'man', ci: 1, time: -1 };
    const due = b.time + 1;
    b.corpses.push(from);
    b.restless.push({ from, due });

    const render = () => {
      displayField(cast, b, true);
      frame();
    };
    render();
    expect(cloth).toContain(from);
    expect(runners.length).toBe(0);
    b.step(0.5);
    render();
    expect(cloth).not.toContain(from);
    expect(runners.length).toBe(1);
    expect(b.mobs).toHaveLength(0);
    expect(runners[0][1]).toBe(from.x);
    const uniform = runners[0][9];
    expect(uniform).toBeDefined();
    const prone = () => runners[0][7]!;
    const first = prone();
    expect(first).toBeLessThan(-0.5);
    render();
    expect(prone()).toBe(first);
    b.step(0.25);
    render();
    expect(prone()).toBeGreaterThan(first);
    expect(prone()).toBeLessThan(0);
    b.step(0.25);
    render();
    expect(b.risen).toBe(1);
    expect(b.mobs).toHaveLength(1);
    expect(b.mobs[0].kind).toBe('runner');
    expect(b.restless).toHaveLength(0);
    expect(b.corpses).not.toContain(from);
    expect(runners.length).toBe(1);
    expect(prone()).toBe(0);
    expect(runners[0][9]).toEqual(uniform);
  });
  it('bounds both effects draws during a mass volley and clears stale flashes on restart', () => {
    const { b, effects, frame } = session();
    for (let i = 0; i < 2200; i++) b.effects.push({ kind: 'shot', x: i % 25, z: 0, angle: 0 });
    frame();
    expect(effects['particles'].length).toBeLessThanOrEqual(8192);
    for (const cloud of [effects['dust'], effects['glow']]) {
      const g = cloud['geo'];
      expect(g.instanceCount).toBeLessThanOrEqual(g.getAttribute('style').count);
      expect(g.getAttribute('tailPos').count).toBe(g.getAttribute('centerPos').count);
    }
    const next = new Battle(newCampaign(522));
    effects.update(next, { windows: [], smoke: [] } as unknown as Setting, 0, 0, 0, true, 0.08);
    expect(effects['particles']).toHaveLength(0);
  });
});
