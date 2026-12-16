import type { Campaign } from './regiment';

// The first entry is a permanent appointment. Two independent lines of
// paid instruction converge on a final qualification for each individual.
export const specialists = [
  {
    name: 'Baptiste Mercier',
    role: 'Gunsmith',
    mark: 'gear',
    home: 'Saint-Étienne',
    skills: [
      ['gunsmith', 'Inspection', '+2 infantry accuracy'],
      ['sights', 'Sight checks', '+1 m infantry sight'],
      ['tools', 'Tool rolls', '3% shorter infantry firing cycle'],
      ['gauges', 'Gauges', '+2 infantry accuracy'],
      ['proof', 'Proof marks', '+2 wagon loads'],
      ['workshop', 'Travelling workshop', '+2 accuracy and 3% shorter infantry cycle'],
    ],
  },
  {
    name: 'Étienne Vautrin',
    role: 'Forge master',
    mark: 'hammer',
    home: 'Le Creusot',
    skills: [
      ['smith', 'Camp smithy', '10% cheaper camp repairs'],
      ['braces', 'Iron braces', '−1 crown per field work'],
      ['moulds', 'Casting moulds', '4% cheaper camp upgrades'],
      ['salvage', 'Scrap iron', '−1 more crown per field work'],
      ['bolts', 'Standard fittings', '10% cheaper camp repairs'],
      ['foundry', 'Mobile foundry', '6% cheaper camp upgrades'],
    ],
  },
  {
    name: 'René Delorme',
    role: 'Master surgeon',
    mark: 'medic',
    home: 'Montpellier',
    skills: [
      ['surgeon', 'Surgical staff', '+3 points to casualty survival'],
      ['orderlies', 'Orderlies', '+2 stretcher teams'],
      ['wards', 'Ward stewards', '+4 beds'],
      ['runners', 'Bearer drills', '10% faster bearers'],
      ['rounds', 'Morning rounds', '+6 free discharges at dawn'],
      ['faculty', 'Teaching hospital', '+3 survival points and +4 beds'],
    ],
  },
  {
    name: 'Lucien Faure',
    role: 'Quartermaster',
    mark: 'wagon',
    home: 'Lyon',
    skills: [
      ['purveyor', 'Local contracts', '+3 supplies per victory'],
      ['teams', 'Extra teams', '+1 wagon team'],
      ['larder', 'Field kitchen', '−1 supply per ration issue, minimum 3'],
      ['cargo', 'Wagon racks', '+3 wagon loads'],
      ['bread', 'Bakeries', '−1 supply per day on the road, minimum 2'],
      ['charter', 'General stores', '+5 supplies per victory'],
    ],
  },
  {
    name: 'André Bellot',
    role: 'Bandmaster',
    mark: 'drum',
    home: 'Rouen',
    skills: [
      ['band', 'Regimental band', '+2 starting morale'],
      ['cadence', 'Cadence', '5% less fatigue from exertion'],
      ['call', 'Assembly call', '+4 points to rally chance'],
      ['rest', 'Evening airs', '10% faster fatigue recovery'],
      ['choir', 'Company choirs', '+3 starting morale'],
      ['anthem', 'Regimental march', '+5 rally points and 5% less exertion'],
    ],
  },
  {
    name: 'Mathieu Caron',
    role: 'Chief guide',
    mark: 'scout',
    home: 'Grenoble',
    skills: [
      ['guide', 'Local guides', '10% fewer missing on the road'],
      ['passes', 'Mountain passes', '10% less exposure'],
      ['routes', 'Road surveys', '+2% movement in battle'],
      ['hearth', 'Heated billets', '10% less illness on the road'],
      ['scouts', 'Outriders', '+1 m sight for all companies'],
      ['atlas', 'Campaign atlas', '15% fewer missing and 15% less exposure'],
    ],
  },
  {
    name: 'Colette Vallin',
    role: 'Spy',
    mark: 'scout',
    home: 'Strasbourg',
    skills: [
      ['spy', 'Informants', 'Count living troops and undead before deployment'],
      ['returns', 'Muster lists', 'Estimate the size of each wave'],
      ['couriers', 'Couriers', 'Reveal the first approach and its direction on the map'],
      ['rolls', 'Captured rolls', 'Replace estimates with exact wave strengths'],
      ['cipher', 'Ciphers', 'Read every planned approach and identify the commander'],
      ['network', 'Agent network', 'See the forces, batteries and flank detachments in each wave'],
    ],
  },
] as const;
export type Talent = (typeof specialists)[number]['skills'][number][0];
export type Appointments = { desks: number; paid: Talent[] };
export const prices = [24, 16, 16, 32, 32, 58];
export const links = [[], [0], [0], [1], [2], [3, 4]];
export const trained = (c: Campaign, key: Talent) => Number(!!c.baggage?.attaches?.paid.includes(key));
export const desks = (c: Campaign) => c.baggage?.attaches?.desks ?? 2;
export const filled = (c: Campaign) => specialists.reduce((n, p) => n + trained(c, p.skills[0][0]), 0);
export const deskCost = (c: Campaign) => 32 + (desks(c) - 2) * 16;
export function offer(c: Campaign, person: number, i: number) {
  const p = specialists[person],
    skill = p?.skills[i];
  if (!skill || !Number.isInteger(i) || !Number.isInteger(person)) return;
  const key = skill[0],
    done = !!trained(c, key);
  const missing = links[i].filter((j) => !trained(c, p.skills[j][0])).map((j) => p.skills[j][1]);
  const cost = prices[i],
    balance = c.baggage?.supplies ?? 0;
  const reason = done
    ? 'In service'
    : missing.length
      ? 'Requires ' + missing.join(' and ')
      : !i && filled(c) >= desks(c)
        ? 'Add a desk'
        : cost > balance
          ? 'Need ' + (cost - balance) + ' supplies'
          : '';
  return { key, cost, done, reason };
}
export function validAppointments(a: Appointments | undefined) {
  if (a === undefined) return true;
  if (
    !a ||
    !Number.isInteger(a.desks) ||
    a.desks < 2 ||
    a.desks > specialists.length ||
    !Array.isArray(a.paid) ||
    a.paid.length > specialists.length * 6
  )
    return false;
  const seen = new Set<Talent>();
  let count = 0;
  for (const id of a.paid) {
    const p = specialists.find((s) => s.skills.some((t) => t[0] === id));
    if (!p || seen.has(id)) return false;
    const i = p.skills.findIndex((t) => t[0] === id);
    if (!links[i].every((n) => seen.has(p.skills[n][0]))) return false;
    if (!i) count++;
    seen.add(id);
  }
  return count <= a.desks;
}
