import {
  carePlan,
  guardFiles,
  guardFloors,
  projectPower,
  towerCount,
  towerRange,
  type Project,
} from './baggage';
import type { Battle } from './battle';
import { convoyLine } from './camp';
import { pitch } from './rear';
import type { Campaign } from './regiment';

export const killCoins = 5;
const ranks = [5, 10, 15, 20, 25, 32, 40, 50];
const costs = [6000, 8500, 11000, 14500, 18000, 23000, 28000];
export const defences = [
  { name: 'Field hospital', icon: 'medic', projects: ['ward', 'beds', 'surgeons', 'shelter'] },
  { name: 'Stretcher teams', icon: 'returned', projects: ['bearers'] },
  { name: 'Watchtowers', icon: 'fort', projects: ['guard', 'palisade'] },
  { name: 'Breastworks', icon: 'wall', projects: ['walls', 'gabions', 'wrights'] },
] as const;

function setRank(c: Campaign, section: number, level: number) {
  for (const key of defences[section].projects) c.baggage!.rank[key] = level;
  c.hospital = c.baggage!.rank.ward;
}
export function prepareCamp(c: Campaign) {
  defences.forEach((_, i) => setRank(c, i, ranks[0]));
}
function describe(c: Campaign, i: number, level: number) {
  const power = (k: Project) => projectPower(k, level);
  switch (i) {
    case 0:
    case 1: {
      const next = { ...c, baggage: { ...c.baggage!, rank: { ...c.baggage!.rank } } };
      setRank(next, i, level);
      const plan = carePlan(next);
      return i === 0
        ? plan.beds + ' beds · ' + +plan.seconds.toFixed(1) + 's treatment'
        : plan.bearers + ' teams · ' + +plan.pace.toFixed(1) + ' m/s';
    }
    case 2:
      return (
        towerCount(level) +
        (towerCount(level) === 1 ? ' tower · ' : ' towers · ') +
        towerCount(level) * guardFiles(level) * guardFloors(level) +
        ' sentries · ' +
        Math.round(towerRange(power('guard'))) +
        ' m'
      );
    default:
      return (
        Math.round(200 + 130 * power('walls')) +
        ' HP per wall · ' +
        Math.round(power('gabions') * 8) +
        '% protection'
      );
  }
}
export function offerCamp(b: Battle, i: number) {
  if (!b.c.route?.survival || !Number.isInteger(i) || !defences[i] || b.state === 'over') return;
  const c = b.c;
  const item = defences[i],
    level = c.baggage!.rank[item.projects[0]],
    tier = ranks.indexOf(level);
  if (tier < 0) return;
  const cost = costs[tier],
    next = ranks[tier + 1];
  const standing = b.base.some(
    (s) => s.life > 0 && (i === 2 ? s.id === 'guard' : i === 3 ? s.walls : s.id === 'ward'),
  );
  return {
    ...item,
    tier: tier + 1,
    cost,
    next,
    standing,
    now: describe(c, i, level),
    after: next ? describe(c, i, next) : undefined,
  };
}
export function buyCamp(b: Battle, i: number) {
  const offer = offerCamp(b, i);
  if (!offer?.standing || !offer.next || !offer.cost || offer.cost > b.c.stores) return false;
  const { c } = b;
  c.stores -= offer.cost;
  if (b.state === 'fight') b.spent += offer.cost;
  const old = carePlan(c);
  setRank(c, i, offer.next);
  if (b.hospital) {
    const plan = carePlan(c);
    // Keep teams from the chosen baggage detail, patients and all rescue assignments.
    b.hospital.plan.beds += plan.beds - old.beds;
    b.hospital.plan.bearers += plan.bearers - old.bearers;
    b.hospital.plan.pace = plan.pace;
    b.hospital.plan.seconds = plan.seconds;
  }
  // Update the original objects in place. Burning structures and sentries
  // still reference them. New levels never resurrect a destroyed position.
  b.convoyZ = convoyLine(b.map, c.baggage!.rank.walls);
  const sites = pitch(c, b.map);
  let tower = 0;
  for (const post of sites) {
    const prev = post.id === 'guard' ? b.towers[tower++] : b.base.find((s) => s.id === post.id);
    if (!prev) {
      b.base.push(post);
      if (post.id === 'guard') b.towers.push(post);
      continue;
    }
    if (prev.max !== post.max) prev.life = Math.round((prev.life * post.max) / prev.max);
    prev.max = post.max;
    prev.rank = post.rank;
    prev.floors = post.floors;
    prev.sentries = post.sentries;
    prev.walls = post.walls;
  }
  return true;
}
