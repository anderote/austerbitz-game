import type { Campaign } from './regiment';

// The two services travel with the local army. Funding one reserves the
// staff for the rest of this posting. Neither service adds men to the roll.
export const services = {
  ambulance: {
    name: 'Flying ambulances',
    icon: 'medic',
    effect: '+3 beds, +8 treatments and +8 discharges on the march with a working hospital.',
  },
  escort: {
    name: 'Road escorts',
    icon: 'horse',
    effect: '15% fewer men lost, missing or sick on the road. +1 morale.',
  },
  market: { name: 'Field markets', icon: 'tent', effect: '+6 supplies on victory, up to wagon capacity.' },
  guides: { name: 'Local guides', icon: 'scout', effect: '+3% movement and +1 morale on the field.' },
  drivers: {
    name: 'Wagon drivers',
    icon: 'wagon',
    effect: '+4 ammunition loads and +0.7 m/s cart speed while the train stands.',
  },
  pioneers: {
    name: 'Pioneers',
    icon: 'hammer',
    effect: 'Two more field works allowed. New works cost 2 fewer crowns, with a minimum price of 2.',
  },
  kitchens: {
    name: 'Camp kitchens',
    icon: 'cart',
    effect: 'Regular rations cost 2 fewer supplies, down to 3. +1 morale.',
  },
  school: {
    name: 'Veteran school',
    icon: 'book',
    effect: '+1 personal XP for every surviving soldier who fought in a victory.',
  },
} as const;
export type Service = keyof typeof services;
export type Commission = { key: Service; rank: number };
export const localOffices: Record<string, readonly [Service, Service]> = {
  holland: ['drivers', 'kitchens'],
  malta: ['market', 'kitchens'],
  ireland: ['escort', 'school'],
  ionian: ['guides', 'ambulance'],
  naples: ['market', 'school'],
  dalmatia: ['escort', 'drivers'],
  north: ['pioneers', 'school'],
  italy: ['market', 'guides'],
  rhine: ['drivers', 'pioneers'],
  egypt: ['kitchens', 'escort'],
  alps: ['escort', 'guides'],
  danube: ['ambulance', 'drivers'],
  prussia: ['guides', 'school'],
  poland: ['kitchens', 'ambulance'],
  portugal: ['market', 'drivers'],
  spain: ['escort', 'pioneers'],
  austria: ['ambulance', 'school'],
  lines: ['market', 'pioneers'],
  castile: ['guides', 'drivers'],
  russia: ['ambulance', 'escort'],
  saxony: ['school', 'kitchens'],
  pyrenees: ['pioneers', 'guides'],
  france: ['market', 'ambulance'],
  belgium: ['pioneers', 'ambulance'],
};
export const commissioned = (c: Campaign, key: Service) =>
  !c.route?.replay && c.column?.commission?.key === key ? c.column.commission.rank : 0;
export const isService = (k: string): k is Service => Object.hasOwn(services, k);
export function validCommission(o: Commission | undefined, theatre: string | undefined) {
  if (o === undefined) return true;
  return !!(
    o &&
    theatre &&
    localOffices[theatre]?.includes(o.key) &&
    Number.isInteger(o.rank) &&
    o.rank > 0 &&
    o.rank <= 3
  );
}
