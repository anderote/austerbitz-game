import { horseCompanies, horseStrength } from './columns';
import { phase } from './road';
import { trained } from './attaches';
import type { Campaign } from './regiment';
import { fieldIndex, fronts, type battlePlan } from './world';

// Read the same plan as the battle. Never roll a fresh estimate when the
// player changes their picks. The estimates bracket the true strength.
export function intelligence(c: Campaign, plan: ReturnType<typeof battlePlan>, day?: number) {
  if (!trained(c, 'spy')) return;
  const exact = trained(c, 'rolls'),
    estimated = trained(c, 'returns'),
    first = trained(c, 'couriers'),
    routes = trained(c, 'cipher'),
    network = trained(c, 'network');
  const living = plan.regiments.reduce((a, b) => a + b, 0);
  const waves = plan.waveCounts.map((total, i) => {
    const lo = Math.floor(total / 100) * 100;
    const men = plan.regiments[i] ?? 0;
    const flanks = (plan.flanks[i] ?? 0) * plan.wings.length;
    const guns = plan.guns[i] ?? 0;
    const body = !i && plan.army?.living ? plan.army : undefined;
    return {
      strength: exact
        ? total.toLocaleString()
        : estimated
          ? lo
            ? lo.toLocaleString() + '–' + (lo + 99).toLocaleString()
            : '<100'
          : undefined,
      sector: routes || (first && i === 0) ? fronts[plan.fronts[i]] : undefined,
      detail: network
        ? {
            men,
            dead: total - men,
            guns,
            horses:
              (horseCompanies(phase(c, day), i + 1, men - flanks - guns - (body?.attackers ?? 0), plan.support === 'both', fieldIndex(c, day)) + (body?.mounted ?? 0)) *
              horseStrength,
            guard: plan.hollow[i] ?? 0,
            flanks,
          }
        : undefined,
    };
  });
  return { living, dead: plan.total - living, waves, routes };
}
