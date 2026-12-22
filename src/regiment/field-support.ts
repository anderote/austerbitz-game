import { orderBook, type DispatchOrders } from './orders-book';
import type { Campaign } from './regiment';

export type FieldSupport = 'detached' | 'camp' | 'both';

// The duty travels with a dispatch, including its single-country and practice
// versions. In particular, taking the ambush instead of the ridge leaves the
// baggage behind. Custom scenarios and Seven Nights keep their existing rules.
export function detachedOrders(script?: DispatchOrders) {
  switch (script?.engagement) {
    case 'entry':
    case 'march':
    case 'breakout':
    case 'ambush':
    case 'standards':
    case 'council':
    case 'embarkation':
    case 'parley':
    case 'colours':
    case 'withdrawal':
      return true;
    default:
      return !script?.engagement && script?.path[0]?.action === 'retire';
  }
}
export const detached = (c: Campaign) => !!c.route && !c.route.custom && detachedOrders(orderBook(c));

export function fieldSupport(
  script: DispatchOrders | undefined,
  living: boolean,
  name: string,
): FieldSupport {
  if (detachedOrders(script)) return 'detached';
  if (!living || !script) return 'camp';
  // Keep the dedicated defence scenarios and the introductory field intact.
  if (script.engagement) return ['heights', 'wings', 'assault', 'sectors', 'pratzen'].includes(script.engagement) ? 'both' : 'camp';
  return name !== 'Valmy' && ['stand', 'take'].includes(script.path[0].action) ? 'both' : 'camp';
}

export const supportNames = { detached: 'Fixed force', camp: 'Regimental camp', both: 'Two camps' };
export const supportNotes = {
  detached:
    'The train stays behind. No replacements, supply wagons or field hospital. Wounded rejoin the train after battle.',
  camp: 'Your hospital, baggage and camp defences deploy behind the line.',
  both: 'Both armies can bring wounded back into action. Cut enemy evacuation by holding the flag with four men for 8 seconds or destroying all hospital tents or both wagons. Torches, cannon fire and zombies can wreck the camp.',
};
