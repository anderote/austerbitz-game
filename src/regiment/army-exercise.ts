import { withArmies } from './army-strength';
import { continental } from './itinerary';
import { deployLine } from './deployment';
import { armyFields } from './field-party';
import { enlist, newMarch, oldForts, recruit } from './regiment';
import { fieldIndex } from './world';

// A fresh practice roster, with the same billet limit, field selection,
// wave scaling and actual relief companies as the Grand Campaign.
export function fullArmy(day: number, difficulty: 'regular' | 'imperial') {
  if (!armyFields.has(continental.fields[day - 1]?.name)) return;
  const c = withArmies(newMarch(44, difficulty, true, 'europe'));
  c.baggage!.rank.billets = 50;
  const purse = c.stores;
  c.stores = 90000;
  for (let i = c.companies.length; i < 50; i++) {
    if (enlist(c, 'line') !== i) throw Error('Cannot raise the field army');
  }
  for (let i = 0; i < c.companies.length; i++) recruit(c, i, 40);
  c.stores = purse;
  c.night = day;
  for (const i of [0, 2]) c.companies[i].gear.torches = 1;
  c.works = oldForts(fieldIndex(c));
  if (!deployLine(c)) throw Error('Cannot deploy the field army');
  return c;
}
