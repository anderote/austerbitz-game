import type { Arm, Campaign } from './regiment';

// These are fictional balance values for the winter campaign.
export const specialistArms = {
  cuirassier: {
    name: 'Cuirassiers',
    badge: 'shield',
    desc: 'Heavy cavalry. Charge through a line or right-click a fleeing regiment to run it down.',
    reach: 16,
    rate: 1.9,
    power: 2.8,
    grit: 2.25,
    hue: 0x263c70,
  },
  hussar: {
    name: 'Hussars',
    badge: 'horse',
    desc: 'Quick to pursue fleeing enemies. Right-click an enemy to chase its whole group.',
    reach: 20,
    rate: 1.35,
    power: 1.86,
    grit: 1.32,
    hue: 0x962e3b,
  },
  six: {
    name: '6-pounders',
    badge: 'wheel',
    desc: '43 m range · Mobile, small blast.',
    reach: 43,
    rate: 4.4,
    power: 3.2,
    grit: 2.4,
    hue: 0x385c47,
  },
  twelve: {
    name: '12-pounders',
    badge: 'wheel',
    desc: '55 m range · Wider blast against groups.',
    reach: 55,
    rate: 5.6,
    power: 4.9,
    grit: 2.8,
    hue: 0x283951,
  },
  twentyFour: {
    name: '24-pounders',
    badge: 'wheel',
    desc: '68 m range · Largest blast. Slow to redeploy.',
    reach: 68,
    rate: 7.5,
    power: 8,
    grit: 3.4,
    hue: 0x493351,
  },
  gatling: {
    name: 'Gatling gun',
    badge: 'wheel',
    desc: 'An experimental battery from another era. Sweeps fire back and forth across the enemy line.',
    reach: 33.6,
    rate: 0.37,
    power: 1.07,
    grit: 2.1,
    hue: 0x4d4031,
  },
};
export const contracts = {
  light: 84,
  line: 72,
  grenadier: 98,
  cuirassier: 72,
  hussar: 52,
  six: 56,
  twelve: 78,
  twentyFour: 108,
  gatling: 126,
};
export type Contract = keyof typeof contracts;
export const hireTypes = Object.keys(contracts) as Contract[];
export const mounted = (k: Arm) => k === 'cuirassier' || k === 'hussar';
export const battery = (k: Arm) => k === 'six' || k === 'twelve' || k === 'twentyFour' || k === 'gatling';
export const armKeys = { KeyI: 'Infantry', KeyC: 'Cavalry', KeyA: 'Artillery' } as const;
export const corps = (k: Arm) => (battery(k) ? 'Artillery' : mounted(k) ? 'Cavalry' : 'Infantry');
export const enemyHorsePace = 4.8;
export const paceOf = (k: Arm) =>
  k === 'hussar'
    ? 12.1
    : k === 'cuirassier'
      ? 10
      : k === 'light'
        ? 5.9
        : k === 'six'
          ? 3.8
          : k === 'twelve'
            ? 2.9
            : k === 'twentyFour'
              ? 2.05
              : k === 'gatling'
                ? 3.1
                : 4.15;
// Classic games retain their original headcounts and economy.
export const initialSize = (k: Arm, c?: Campaign) =>
  mounted(k)
    ? c?.route
      ? 30
      : 10
    : k === 'six'
      ? 4
      : k === 'twelve'
        ? 3
        : battery(k)
          ? 2
          : c?.route
            ? 120
            : 40;
export const capacity = (k: Arm, c?: Campaign) =>
  battery(k)
    ? 8
    : !c?.route
      ? mounted(k)
        ? 18
        : 52
      : // Established companies keep their roll even if their barracks fall.
        (mounted(k) ? 48 : 144) + (mounted(k) ? 1 : 4) * Math.max(0, (c.baggage?.rank?.billets ?? 0) - 20);
export const priceEach = (k: Arm, c?: Campaign) =>
  battery(k) || mounted(k) ? Math.ceil(contracts[k as Contract] / initialSize(k, c)) : c?.route ? 1 : 3;
export const draftSize = (k: Arm, c?: Campaign) =>
  battery(k) ? 1 : mounted(k) ? (c?.route ? 6 : 2) : c?.route ? 12 : 4;
export const impactRadius = (k: Arm) =>
  k === 'twentyFour' ? 5.2 : k === 'twelve' ? 3.95 : k === 'six' ? 2.86 : 0;
export const unitNoun = (k: Arm) => (mounted(k) ? 'riders' : battery(k) ? 'crews' : 'soldiers');
export const openingNames = [
  'Les Terribles',
  'La Réserve',
  'Les Intrépides',
  'Les Carabins',
  'Le Dauphin',
  'L’Aigle noir',
  'Les Loups',
  'La Foudre',
  'Les Marais',
  'Les Ormes',
  'La Lorraine',
  'Les Vétérans',
  'Les Aiglons',
  'Les Hauts',
  'Les Ardennes',
  'La Savoie',
  'Le Dauphiné',
  'Les Foudres',
  'La Moselle',
  'La Garonne',
  'Les Braves',
  'Les Lions',
  'Les Dauphins',
  'La Vendée',
  'Les Aigles',
  'La Loire',
  'Les Vaillants',
  'Les Chênes',
  'Les Aurores',
  'La Bretagne',
  'Les Dunes',
  'Le Rhône',
  'La Corse',
  'La Champagne',
  'Les Faubourgs',
  'Les Basques',
  'La Seine',
  'Les Pyrénées',
  'Les Sables',
  'Les Remparts',
  'Les Alpins',
  'La Bourgogne',
  'Les Faucons',
  'Les Invincibles',
];

// Only the dock is sorted. The campaign, keyboard groups and field
// standards always refer to the same company numbers.
const dockOrder: Arm[] = [
  'light',
  'line',
  'grenadier',
  'guard',
  'hussar',
  'cuirassier',
  'six',
  'twelve',
  'twentyFour',
  'gatling',
];
export function cardOrder(companies: { arm: Arm }[]) {
  return companies
    .map((_, i) => i)
    .sort((a, b) => dockOrder.indexOf(companies[a].arm) - dockOrder.indexOf(companies[b].arm) || a - b);
}
