import { prepareCamp } from './endless-camp';
import { carrying, projects, campLimit } from './baggage';
import { deployLine } from './deployment';
import { promotionSchedule, attributes, branches as trees } from './growth';
import { continental } from './itinerary';
import { kitList, kitKeys, fits } from './quartermaster';
import { careerThresholds, enlist, newMarch, recruit, freePlaces } from './regiment';
import { branches as science } from './studies';
import { battery, mounted, type Contract } from './units';

// The entire establishment is present on the Marchfeld. This is a fresh
// exercise and never transfers soldiers, kills or money to a campaign.
export function survivalArmy(seed = 1809) {
  const c = newMarch(seed, 'imperial', true, 'europe');
  c.night = continental.fields.findIndex((f) => f.name === 'Wagram') + 1;
  c.route!.survival = true;
  c.name = 'Grande Armée';
  c.works = [];
  const train = c.baggage!;
  for (const k of projects) train.rank[k] = campLimit;
  train.research = { points: 0, learned: science.flatMap((b) => b.nodes.map((n) => n.key)), edition: 2 };
  prepareCamp(c);
  train.supplies = carrying(c);
  c.glory = 9999;
  c.stores = 200000;
  const guns: Contract[] = ['six', 'twelve', 'twentyFour', 'twentyFour', 'gatling', 'gatling', 'twelve'];
  const riders: Contract[] = ['cuirassier', 'hussar', 'cuirassier', 'hussar'];
  const foot: Contract[] = ['line', 'line', 'grenadier', 'light', 'line', 'grenadier'];
  for (const arm of [...guns, ...riders, ...Array.from({ length: 30 }, (_, i) => foot[i % foot.length])]) {
    if (enlist(c, arm) < 0) throw Error('Cannot raise the Grande Armée');
  }
  const rest = c.companies.filter((co) => !mounted(co.arm) && !battery(co.arm)).length;
  let n = rest;
  for (const [i, co] of c.companies.entries()) {
    if (battery(co.arm) || mounted(co.arm)) recruit(c, i, 100);
  }
  for (const [i, co] of c.companies.entries()) {
    const infantry = !battery(co.arm) && !mounted(co.arm);
    if (infantry) recruit(c, i, Math.ceil(freePlaces(c) / n--));
    for (const k of kitKeys) if (fits(co, k)) co.gear[k] = kitList[k].tiers.length - 1;
    const schedule = promotionSchedule(co),
      earned = schedule.length - 1;
    co.past = schedule[earned];
    const skills = trees.flatMap((t) => t.nodes);
    const stats = attributes.filter((a) => a !== 'rank' || infantry);
    const levels = Math.floor(earned / 3);
    co.training = {
      hero: battery(co.arm) ? 'fury' : mounted(co.arm) ? 'iron' : 'renewal',
      perks: skills,
      mastery: Object.fromEntries(
        skills.map((k, j) => [k, Math.floor((levels + skills.length - 1 - j) / skills.length) - 1]),
      ),
      points: Object.fromEntries(stats.map((k, j) => [k, Math.floor((earned + j) / stats.length)])),
    };
  }
  for (const p of c.roster) {
    p.xp = careerThresholds.at(-1)!;
    p.morale = 100;
  }
  c.stores = 100000;
  if (!deployLine(c)) throw Error('No room on the Marchfeld');
  return c;
}
