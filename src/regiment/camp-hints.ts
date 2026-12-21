import type { Campaign } from './regiment';
import { campPosts, stationFor, type CampPost } from './camp-model';
import {
  carePlan, improvements, missingProject, projectBenefit, projectCost,
  repairCost, standing, type Project,
} from './baggage';

const posts: Record<CampPost, [string, Project?]> = {
  billets: ['Recruit soldiers and expand your troop and field work limits.', 'billets'],
  headquarters: ['Appoint staff and spend research points on permanent campaign upgrades.', 'academy'],
  ward: ['Bearers bring the nearest safe casualties here for treatment. Fallen comrades can be saved after you put down their risen bodies.', 'ward'],
  forge: ['Shorten the firing cycle so your companies reload faster.', 'forge'],
  wagons: ['Store supplies, earn more after victories and carry more wagon loads.', 'wagons'],
  fire: ['Meet your veterans and inspect their records, medals and experience.'],
  kitchen: ['Reduce the supplies spent feeding your army on the march.', 'kitchen'],
  horses: ['Supply fresh horses so cavalry can ride longer before tiring.', 'remounts'],
  guard: ['Staff towers to defend your hospital, barracks and baggage train.', 'guard'],
};
export const paradeHint = 'Review the army by company. Inspect uniforms, strength, skills and equipment.';

export function projectHint(c: Campaign, k: Project) {
  const a = improvements[k], rank = c.baggage!.rank[k] ?? 0;
  const station = k === 'walls' && !standing(c, 'east') ? 'east' : a.site;
  if (!standing(c, station)) return a.name + ' · Out of service. Repair for ' + repairCost(c, station) + ' supplies.';
  const title = a.name + (rank ? ' · Level ' + rank + ' · ' + projectBenefit(c, k, rank) : '');
  const prerequisite = missingProject(c, k);
  if (prerequisite) return title + ' · Build ' + improvements[prerequisite].name + ' first.';
  const cost = projectCost(c, k);
  if (!cost) return title + ' · Fully upgraded';
  return title + ' · ' + (rank ? 'Next' : 'Build') + ' for ' + cost + ' supplies · ' + projectBenefit(c, k, rank + 1);
}
export function campHint(c: Campaign, p: CampPost) {
  const [description, project] = posts[p], site = stationFor(p);
  let text = campPosts[p][5] + ' · ' + description;
  if (site && !standing(c, site)) return text + ' Out of service. Repair for ' + repairCost(c, site) + ' supplies.';
  if (p === 'ward') {
    const h = carePlan(c);
    text += ' ' + h.bearers + ' teams · ' + h.beds + ' beds · ' + Number(h.seconds.toFixed(1)) + 's per patient.';
  }
  if (project) text += ' ' + projectHint(c, project);
  return text;
}
