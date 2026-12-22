import { carePlan, standing, visualRank } from './baggage';
import { fit, type Campaign, type Soldier } from './regiment';

export function mess(c: Campaign) {
  const veterans = c.roster
    .filter((m) => !m.fallen && m.returnDay <= c.night)
    .sort((a, b) => b.xp - a.xp || b.kills - a.kills || a.id - b.id);
  const picked: Soldier[] = [];
  for (const m of veterans)
    if (!picked.some((p) => p.company === m.company)) {
      picked.push(m);
      if (picked.length === 8) break;
    }
  return picked;
}

// Furniture, picking, camera stops and the duty roster use the same places.
export const greenBaize = { x: 1.56, z: 11.21 };
export const washStand = { x: 2.42, z: -17.82 };
export const quietPlot = { x: -5.86, z: 30.45 };
export const surgeries = [
  'Aid tent',
  'Dressing station',
  'Receiving ward',
  'Surgical hospital',
  'Field hospital',
  'Hospital train',
];

export function infirmaryStage(c: Campaign) {
  if (!standing(c, 'ward')) return -1;
  const level = c.baggage?.rank.ward ?? 0;
  return level >= 40 ? 5 : level >= 25 ? 4 : level >= 12 ? 3 : level >= 6 ? 2 : level >= 2 ? 1 : 0;
}

// Only a few graves are visible. The honour roll keeps every name.
export function rollCall(c: Campaign) {
  let dead = 0,
    recent = 0,
    wounded = 0;
  let firstLost: Soldier | undefined, patient: Soldier | undefined;
  for (const m of c.roster) {
    if (m.fallen && m.struck === 'desertion') continue;
    if (m.fallen) {
      dead++;
      if (m.fallen === c.night - 1) recent++;
      if (
        !firstLost ||
        m.fallen > firstLost.fallen ||
        (m.fallen === firstLost.fallen && m.served > firstLost.served)
      )
        firstLost = m;
    } else if (!fit(c, m)) {
      wounded++;
      if (!patient || m.wounds > patient.wounds) patient = m;
    }
  }
  return { dead, recent, wounded, firstLost, patient, markers: Math.min(9, dead) };
}

export function cardParty(c: Campaign, fire = mess(c)) {
  const fits = c.roster.filter((m) => fit(c, m) && !fire.includes(m));
  const seated: Soldier[] = [];
  // Prefer actual pairs, then fill the two spare seats by company.
  const present = new Set(fits.map((m) => m.id));
  const bonded = fits.find((m) => m.personal?.peer && present.has(m.personal.peer));
  if (bonded) seated.push(bonded, fits.find((h) => h.id === bonded.personal?.peer)!);
  for (const m of fits) {
    if (seated.length >= 4) break;
    if (!seated.some((h) => h.company === m.company)) seated.push(m);
  }
  for (const m of fits) {
    if (seated.length >= 4) break;
    if (!seated.includes(m)) seated.push(m);
  }
  return seated;
}
export function cardSeat(i: number) {
  const side = i % 2 ? 1 : -1;
  return {
    x: greenBaize.x + (i < 2 ? 0 : side * 0.98),
    z: greenBaize.z + (i < 2 ? side * 0.98 : 0),
    face: i < 2 ? (side === 1 ? 0 : Math.PI) : (-side * Math.PI) / 2,
  };
}

export type Rounds = {
  name: string;
  detail: string;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  zoom: number;
  link?: [string, string];
};
export function rounds(c: Campaign): Rounds[] {
  const out: Rounds[] = [];
  const { dead, recent, wounded, firstLost, patient } = rollCall(c),
    veterans = mess(c),
    cards = cardParty(c, veterans);
  const visit = (p: Rounds) => out.push(p);
  if (cards.length > 1) {
    const [a, b] = cards,
      friends = a.personal?.peer === b.id;
    const game = friends ? (a.personal?.rival ? 'Rivals at cards' : 'A game between friends') : 'Off duty';
    visit({
      ...greenBaize,
      name: game,
      detail:
        a.name +
        ' and ' +
        b.name +
        ' have the next hand.' +
        (friends ? ' They have served together since posting ' + (a.personal?.since ?? 1) + '.' : ''),
      link: ['person:' + a.id, 'Service record'],
      yaw: 0.54,
      pitch: 0.49,
      zoom: 6.6,
    });
  }
  if (firstLost)
    visit({
      ...quietPlot,
      name: recent ? 'The burial party' : 'The remembrance ground',
      detail:
        (recent ? recent + ' lost at the last posting. ' : '') +
        firstLost.name +
        ' of ' +
        firstLost.home +
        '. ' +
        dead +
        ' remembered.',
      link: ['memorial', 'Roll of honour'],
      yaw: -0.24,
      pitch: 0.54,
      zoom: 5.88,
    });
  const ward = infirmaryStage(c);
  if (ward >= 0) {
    const h = carePlan(c);
    visit({
      name: surgeries[ward],
      x: 14.37,
      z: -5.38,
      yaw: -0.35,
      pitch: 0.58,
      zoom: 3.38,
      detail:
        (patient ? patient.name + ' is in care. ' + wounded + ' wounded. ' : 'All beds are clear. ') +
        h.beds +
        ' beds and ' +
        h.bearers +
        ' stretcher teams ready for the field.',
      link: ['inspect:ward', 'Inspect ward'],
    });
  }
  if (standing(c, 'forge'))
    visit({
      name: 'At the anvil',
      x: -14.91,
      z: 8.05,
      yaw: 0.58,
      pitch: 0.45,
      zoom: 5.72,
      detail:
        'The smiths work between the forge and the wagon park. An improved workshop shortens the firing cycle.',
      link: ['inspect:forge', 'Workshop'],
    });
  if (standing(c, 'billets'))
    visit({
      name: 'Countermarch',
      x: -15.2,
      z: -2.15,
      yaw: -0.49,
      pitch: 0.46,
      zoom: 3.96,
      detail: 'Recruits follow the drum. Watch the rear rank step out as the front files turn.',
      link: ['review-ground', 'Review companies'],
    });
  visit({
    name: 'Horse lines',
    x: 16.2,
    z: 8.6,
    pitch: 0.44,
    yaw: 0.4,
    zoom: 5.9,
    detail: 'The groom brushes down a remount while the teams change over at the wagon park.',
    link: ['inspect:horses', 'Remounts'],
  });
  if (standing(c, 'ward'))
    visit({
      name: 'Wash day',
      ...washStand,
      yaw: 0.42,
      pitch: 0.47,
      zoom: 6.68,
      detail: visualRank(c, 'laundry')
        ? 'The laundry yard takes the bulk of the bedding. The last shirts dry here by the water barrels.'
        : 'The orderlies wash the linen by hand behind headquarters.',
    });
  if (standing(c, 'wagons'))
    visit({
      name: 'The soup kettle',
      x: -3.97,
      z: 10.81,
      yaw: -0.62,
      pitch: 0.42,
      zoom: 6.44,
      detail: 'The cook works over a wood fire. Set the ration before the army marches.',
      link: ['inspect:kitchen', 'Field kitchens'],
    });
  const old = veterans[0];
  if (old)
    visit({
      name: 'At the fire',
      x: 0,
      z: 6.6,
      yaw: 1.29,
      pitch: 0.52,
      zoom: 5.99,
      detail:
        old.name +
        ' of ' +
        old.home +
        ' has a seat tonight. Select a veteran by the fire to see his service record.',
      link: ['person:' + old.id, 'Service record'],
    });
  return out;
}
