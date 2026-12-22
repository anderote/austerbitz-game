// Runs in an isolated browser tab. This deliberately overloads a quiet Seven
// Nights field, so time here is simulated time, not minutes spent playing.
import { Battle } from '../src/regiment/battle';
import { Table } from '../src/regiment/view';
import { newMarch, oldForts, enlist, recruit, validate } from '../src/regiment/regiment';
import { continental } from '../src/regiment/itinerary';
import { deployLine } from '../src/regiment/deployment';
import { fieldIndex } from '../src/regiment/world';

let table,
  battle,
  round = 0;
function resources() {
  const { memory, programs } = table.render.info;
  return { geometry: memory.geometries, textures: memory.textures, programs: programs.length };
}

export function load(name) {
  const c = newMarch(177, 'regular', !!name, name ? 'europe' : undefined);
  if (name) c.night = continental.fields.findIndex((f) => f.name === name) + 1;
  if (!c.night) throw Error('Unknown field ' + name);
  c.works = oldForts(fieldIndex(c));
  deployLine(c);
  battle = new Battle(c);
  table ??= new Table(document.querySelector('canvas'), battle);
  table.change(battle);
  table.home();
  table.draw(battle, 0.016);
  if (name) {
    table.draw(battle, 0.016);
  } else {
    battle.plan.waveCounts[0] = battle.plan.regiments[0] = 0;
    battle.begin();
    battle.countdown = 2000;
    battle.wave = 1;
    table.compose({ x: 3, z: 1 }, 120, 0.15, 0.74, 1);
  }
  return resources();
}

function median(samples) {
  const t = samples.sort((a, b) => a - b)[Math.floor(samples.length / 2)];
  return Math.round(t * 10) / 10;
}

export async function surge() {
  const sim = [],
    draw = [];
  const b = battle;
  for (let i = 0; i < 60; i++) {
    // Feed a mound for four simulated minutes, then give it 48 seconds to
    // settle. Risen units, fighting, fire and movement use normal game code.
    if (i % 5 === 0 && round < 10) {
      for (let k = 0; k < 44; k++) {
        const zombie = b.revenant({ x: (k - 22) * 1.35, z: -12 + (k % 4) * 0.8 }, 'lost', 0);
        zombie.speed = 0.6;
        if (k < 38) b.damageMob(zombie, 200);
      }
    }
    const clock = b.clock;
    const start = performance.now();
    b.step(0.4);
    const then = performance.now();
    if (b.state !== 'fight' || b.clock === clock) throw Error('Pressure fixture stopped at ' + b.time);
    sim.push((then - start) / (b.clock - clock));
    table.draw(b, 0.06);
    b.effects.length = 0;
    draw.push(performance.now() - then);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  round++;
  return {
    ...resources(),
    seconds: b.time,
    fit: b.fit,
    enemies: b.mobs.length,
    bodies: b.corpses.length,
    stepMs: median(sim),
    drawMs: median(draw),
  };
}

export function largeCamp() {
  const c = newMarch(177, 'regular', true, 'europe');
  c.stores = 99000;
  for (const key of Object.keys(c.baggage.rank)) if (key !== 'ward') c.baggage.rank[key] = 47;
  for (let i = c.companies.length; i < 50; i++) {
    if (enlist(c, 'line') !== i) throw Error('Cannot enlist company ' + i);
  }
  if (!validate(c)) throw Error('Invalid camp');
  return JSON.stringify(c);
}

// Use the actual Jena order of battle. Six simulation ticks between draws
// can fill the footprint buffer more than once before the GPU sees it.
export async function grandBattle() {
  const c = newMarch(44, 'regular', true, 'europe');
  c.baggage.rank.billets = 50;
  c.stores = 90000;
  for (let i = c.companies.length; i < 50; i++)
    if (enlist(c, 'line') !== i) throw Error('Cannot raise regiment');
  for (let i = 0; i < 50; i++) recruit(c, i, 40);
  if (!validate(c)) throw Error('Invalid reinforced camp');
  c.night = continental.fields.findIndex((f) => f.name === 'Jena') + 1;
  c.works = oldForts(fieldIndex(c));
  if (!deployLine(c)) throw Error('Cannot deploy the army');
  const b = new Battle(c);
  table.change(b);
  table.home();
  table.draw(b, 0.016);
  if (!b.begin()) throw Error('Cannot start Jena');
  table.compose({ x: 0, z: -90 }, 414, -0.051, 0.74, 1);
  let peak = 0;
  const gl = table.render.getContext();
  for (let i = 0; i < 148; i++) {
    b.step(0.25);
    peak = Math.max(peak, b.men.length + b.mobs.length + b.allies.length);
    table.draw(b, 0.016);
    b.effects.length = 0;
    const error = gl.getError();
    if (error) throw Error('WebGL ' + error + ' at ' + b.time + 's');
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  return {
    peak,
    seconds: b.time,
    roster: c.roster.length,
    waves: b.plan.waveCounts.length,
    scheduled: b.plan.total,
  };
}
