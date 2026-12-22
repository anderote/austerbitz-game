// End-to-end combat regression. Run with npm run test:1812. This is
// deliberately slower than the unit suite. March the same roster all the
// way to Zembin without buying upgrades, simulating normal save/load at
// every departure. Only issue orders available through the battle controls.
import { strict as assert } from 'node:assert';
import { corps } from '../src/regiment/units.ts';
import { newExpedition, nextDay, validate, available } from '../src/regiment/regiment.ts';
import { scene } from '../src/regiment/road.ts';
import { withArmies } from '../src/regiment/army-strength.ts';
import { Battle } from '../src/regiment/battle.ts';

let c = newExpedition(177, 'regular');
// Exercise the same twelve objectives on an existing save and, with
// --armies, on a new campaign with neighbouring regiments in the line.
const armies = process.argv.includes('--armies');
if (armies) withArmies(c);
for (let day = 1; day <= 12; day++) {
  assert.equal(c.night, day);
  const b = new Battle(c),
    o = b.orders;
  const name = scene(b.map).name;
  const deployed = b.fit;
  const ready = available(c).length;
  console.log(day, name, ready, 'ready,', deployed, 'deployed');
  assert(b.begin());
  // Corps numbers stay stable in full battles. In a detachment,
  // give the same assignments to the largest companies of that type.
  let stage = -1;
  const names = {
    Infantry: [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 14, 16, 17, 20, 21, 22, 23],
    Cavalry: [6, 7, 18],
    Artillery: [8, 9, 15, 19],
  };
  const index = {};
  for (const [branch, ids] of Object.entries(names)) {
    const units = b.squads.filter((s) => s.men.length && corps(c.companies[s.id].arm) === branch);
    if (b.party) units.sort((a, b) => b.men.length - a.men.length);
    for (const [i, id] of ids.entries()) index[id] = units[i]?.id ?? -1;
  }
  function move(slot, dest, queue = false, square = false) {
    actual(index[slot], dest, queue, square);
  }
  function actual(id, dest, queue = false, square = false) {
    const s = b.squads[id];
    if (!s?.men.length) return;
    const p =
      typeof dest === 'string' ? o.sites[dest] : Array.isArray(dest) ? { x: dest[0], z: dest[1] } : dest;
    b.move(
      id,
      {
        ...s.order,
        x: p.x,
        z: p.z,
        angle: 0,
        files: square ? Math.ceil(Math.sqrt(s.men.length)) : s.men.length >= 72 ? 13 : 7,
      },
      queue,
    );
  }
  function moves(plan) {
    for (const [id, p] of Object.entries(plan)) move(+id, p);
  }
  function wing(ids, dest, d = 13) {
    let point = typeof dest === 'string' ? o.sites[dest] : dest;
    let x = point.x ?? dest[0],
      z = point.z ?? dest[1];
    for (const [i, id] of ids.entries())
      move(id, [
        x + Math.ceil((i % 5) / 2) * (i % 2 ? 1 : -1) * d,
        z + Math.floor(i / 5) * 9 - (i % 5 ? 4 : 0),
      ]);
  }
  const rider = 6;
  function issue(i) {
    switch (day) {
      case 1:
        if (i === 0) {
          wing([0, 1, 2, 12, 11], 'west');
          wing([3, 4, 5, 13, 14], 'east');
          wing([10, 16, 17, 20, 21], [0, -67]);
          wing([8, 9, 15, 19], [0, -33], 19);
        }
        if (i === 1) wing([10, 16, 17, 20], 'line', 8);
        if (i === 2) {
          wing([10, 16, 17, 20, 21, 22, 23], 'crest', 10);
          moves({ 2: [-34, -97], 4: [14, -102] });
        }
        break;
      case 2:
        if (!i) {
          moves({ 0: [-34, -64], 1: [-49, -76], 2: [-23, -89], 8: [-12, -54], [rider]: 'crest' });
        }
        if (i === 1) {
          moves({ 0: [-71, -93], 1: [-50, -90], [rider]: 'orchard' });
        }
        if (i === 2) {
          moves({ 0: 'upper', 1: [-14, -119], 2: [20, -118], 8: [-12, -80], [rider]: 'upper' });
        }
        break;
      case 3:
        if (!i) {
          wing([1, 2, 4, 10], 'ford', 9);
          wing([5, 0, 3, 11], 'bridge', 9);
          moves({ 8: [-19, -17], 9: [30, -17], 15: [-49, -19], 19: [14, -20] });
        }
        if (i === 1) {
          wing([1, 2, 4, 10, 5, 0, 3, 11], 'line', 10);
          wing([12, 13, 14], [21, -76]);
        }
        if (i === 2) wing([5, 12, 13, 14], 'gate', 10);
        break;
      case 4:
        if (!i) {
          wing([0, 1, 2, 11, 12, 13, 21], 'west');
          wing([3, 4, 5, 10, 14, 16, 17], 'east');
          wing([20, 22, 23], [0, -69]);
          wing([8, 15, 9, 19], [4, -52], 26);
        }
        if (i === 1) {
          wing([20, 22, 23, 11, 12, 13, 21, 14, 16, 17], 'upper', 10);
          moves({ 8: [-28, -68], 15: [4, -72] });
        }
        break;
      case 5:
        if (!i) {
          wing([0, 1, 2, 4, 5], 'line', 11);
          wing([3, 10, 11, 12, 13], [37, -81]);
        }
        if (i === 1) {
          wing([3, 4, 5], 'upper', 10);
          moves({ 8: [-11, -25], 9: [11, -34], 15: [16, -52], 19: [0, -45] });
        }
        if (i === 2) for (const s of b.squads) if (o.eligible(s)) actual(s.id, 'rear');
        break;
      case 6:
        if (!i) {
          wing([1, 2, 4, 10], 'seat', 9);
          wing([0, 3, 5], 'line', 10);
          moves({ 8: [-12, -31], 9: [-37, -30] });
        }
        if (i === 1) {
          wing([1, 2, 4, 10], 'seat', 9);
          wing([0, 3, 5], 'line', 10);
        }
        break;
      case 7:
        if (!i) {
          wing([0, 1, 2, 4], 'west', 9);
          wing([3, 5, 10, 11], 'east', 9);
          wing([8, 9, 15, 19], [4, -23], 19);
          wing([20, 21, 22, 23], [76, -62], 9);
        }
        if (i === 1) {
          wing([0, 1, 2, 4, 3, 5, 10, 11], 'line', 10);
          wing([20, 21, 22, 23, 7], [64, -89], 9);
        }
        if (i === 2) {
          wing([0, 1, 2, 4], 'line', 10);
          wing([3, 5, 10, 11, 12, 13, 14, 16, 17], 'upper', 10);
          wing([20, 21, 22, 23, 7, 18], [49, -117], 10);
          moves({ 8: [-8, -41], 9: [18, -42], 15: [74, -37] });
        }
        if (i === 3) wing([20, 21, 22, 23, 7, 18, 12, 13, 14, 16, 17], 'crest', 9);
        break;
      case 8:
        if (!i) {
          move(rider, 'upper');
          wing([0, 1, 2], 'line', 11);
          move(8, [1, -33]);
        }
        if (i === 1) {
          for (let id = 0; id < 3; id++) move(id, 'line', false, true);
          move(rider, 'line');
        }
        if (i > 1) for (const s of b.squads) if (o.eligible(s)) actual(s.id, i === 2 ? 'road' : 'rear');
        break;
      case 9:
        if (!i) {
          for (const s of b.squads) b.setFire(s.id, 'hold');
          move(6, [-47, -62]);
          move(6, [-42, -67], true);
        }
        if (i === 1) {
          move(6, [-53, -102]);
          move(6, [-15, -108], true);
        }
        if (i === 2) {
          move(6, [-54, -98]);
          move(6, [-51, -44], true);
          move(6, [-15, -16], true);
        }
        break;
      case 10:
        if (!i) {
          wing([3, 4, 5], 'line', 9);
          moves({ 8: [-16, -41], 9: [29, -39] });
          wing([0, 1, 2, 10, 11, 12, 13], [94, -49], 10);
        }
        if (i === 1) {
          wing([3, 4, 5], 'road', 8);
          wing([0, 1, 2, 10, 11, 12, 13, 6, 7], 'rear', 7);
        }
        if (i === 2) {
          wing([0, 1, 2, 10, 11, 12, 13, 6, 7], 'rear', 7);
          wing([3, 4, 5], [44, -39], 11);
        }
        break;
      case 11:
        if (!i) {
          // Keep a large company on each bridge. The wider engagements
          // leave a different mix of survivors on the two approaches.
          wing(armies ? [0, 3, 4] : [0, 1, 2], 'west', armies ? 7 : 11);
          wing(armies ? [1, 2, 5] : [3, 4, 5], 'east', armies ? 7 : 11);
          moves({ 8: [-26, -14], 9: [28, -14], 10: [-8, -72] });
        }
        if (i === 1) {
          wing([3, 2, 0], 'upper', 11);
          wing([1, 4, 5], [-4, -51], 8);
          moves({ 8: [-13, -33], 9: [9, -35], 15: [-1, -21] });
        }
        if (i === 2) {
          moves({ 8: [-15, -37], 9: [6, -43], 15: [-1, -30] });
        }
        break;
      case 12:
        if (!i) {
          wing([12, 1, 11, 10], 'ford', 8);
          wing([13, 4, 5, 3], 'bridge', 8);
          moves({
            8: [-7, -13],
            9: [9, -13],
            15: [-35, -12],
            19: [34, -12],
            0: [-24, -17],
            16: [39, -14],
            6: [-27, 4],
            7: [3, -8],
            18: [23, 0],
          });
        }
        if (i === 1) {
          for (const s of b.squads)
            if (o.eligible(s)) {
              actual(s.id, 'road');
            }
          if (b.time < 205) {
            move(6, [-26, 13]);
            move(7, [-14, 3]);
            move(18, [-7, 1]);
          }
        }
        break;
    }
  }
  for (let t = 0; t < 300 && b.state === 'fight'; t++) {
    if (day === 4 && o.actionPlan?.signal) assert(o.actionPlan.command(0));
    if (o.decision) o.respond(![3, 9].includes(day));
    if (t > 14 && !b.rally && day !== 9 && b.squads.some((s) => s.men.length && s.morale < 38))
      b.soundRally();
    if (stage !== o.index || (t % 42 === 0 && day !== 9)) {
      stage = o.index;
      issue(stage);
    }
    if (((day === 5 && stage === 1) || (day === 11 && stage === 2)) && t % 5 === 2) {
      const left = o.parties.filter((p) => !p.settled);
      if (left.length) {
        const lead = left[0],
          tail = left.at(-1);
        move(3, lead);
        move(4, tail);
        if (day === 11) {
          move(0, { x: lead.x + 7, z: lead.z });
          move(2, { x: lead.x - 9, z: lead.z });
          move(1, tail);
        } else move(6, [-7, -14]);
        move(5, left[1] ?? lead);
      }
    }
    if (day === 12 && t >= 19 && stage === 0 && (t - 19) % 36 === 0) {
      wing([17, 21, 20, 2], [-38, -45], 9);
      wing([14, 22], [30, -42], 9);
      move(23, [-20, -41]);
    }
    // Cover the banks once the engineers finish the decks. Withdraw
    // with the head of the column, then ride back to meet the stragglers.
    if (day === 12 && stage === 0) {
      if (t === 22) moves({ 6: [-62, -120], 7: [-46, -69], 18: [24, -44] });
      if (t === 62) moves({ 6: [-44, -46], 7: [-48, -52], 18: [37, -38] });
      if (t === 110) moves({ 6: [-39, -65], 7: [-47, -72], 18: [-39, -40] });
    }
    b.step(1);
    b.effects.length = 0;

    if (o.complete || o.failed) break;
  }
  assert(o.complete, name + ' · ' + (o.failed || o.summary) + ' · ' + o.detail);
  if (day === 9) assert.equal(b.fit, deployed, 'The silent route should let the riders return intact');
  if (day === 12) {
    const q = o.crossing;
    assert(q.kept && q.finished);
    console.log(q.rescued, 'marchers,', q.carts, 'wagons,', q.patients, 'wounded saved');
  }
  console.log('  ' + Math.round(b.time) + ' seconds, ' + b.fit + ' fit at withdrawal');
  assert(b.conclude(), name + ' · unable to take victory');
  assert(validate(c));
  if (day < 12) assert(nextDay(c));
  c = JSON.parse(JSON.stringify(c));
  assert(validate(c), name + ' · save failed validation');
}
assert.equal(c.status, 'victory');
assert.equal(c.history.length, 12);
console.log('All twelve actions won on the same roll');
