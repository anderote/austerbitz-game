import { createArmy, muster, settle } from '../src/coop/army';
const a = createArmy(88);
for (let day = 1; day <= 12; day++) {
  const b = muster(a.c);
  console.log(day, b.plan.title, b.plan.total, b.fit, b.party?.ids, b.begin());
  for (let n = 0; n < 24000 && b.state === 'fight'; n++) {
    b.step();
    if (b.canConclude) b.conclude();
  }
  console.log(b.time, b.c.status, b.kills, b.fit, b.remaining);
  if (b.state !== 'over' || b.c.status === 'defeat') break;
  settle(a, b);
}
