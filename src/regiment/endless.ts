import { prepareCamp } from './endless-camp';
import { carrying, projects, campLimit } from './baggage';
import { deployLine } from './deployment';
import { attributes, branches as trees, promotionSchedule, progress, spend } from './growth';
import { continental } from './itinerary';
import { kitList, kitKeys, fits } from './quartermaster';
import { enlist, newMarch, recruit, freePlaces } from './regiment';
import { branches as science } from './studies';
import { battery, mounted, type Contract } from './units';

export const endlessStartLevel = 100;
const skills = trees.flatMap((t) => t.nodes);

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
    // The level shown on cards is one-based. A battery has a different
    // service threshold from infantry, even at the same level.
    co.past = promotionSchedule(co)[endlessStartLevel - 1];
    const budget = progress(co, co.past);
    const stats = attributes.filter((a) => a !== 'rank' || infantry);
    for (let j = 0; j < budget.stats; j++) spend(co, co.past, stats[j % stats.length]);
    for (let j = 0; j < budget.perks; j++) spend(co, co.past, skills[j % skills.length]);
    spend(co, co.past, battery(co.arm) ? 'fury' : mounted(co.arm) ? 'iron' : 'renewal');
  }
  for (const p of c.roster) {
    // Personal service grades use XP separately from the company level.
    p.xp = 100;
    p.morale = 100;
  }
  c.stores = 100000;
  if (!deployLine(c)) throw Error('No room on the Marchfeld');
  return c;
}
