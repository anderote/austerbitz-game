// A reviewable proposal. All choices are local to this page.
const regions = [
  [
    'Italy',
    'village',
    'Lodi · A working mill',
    'Giulia, a miller, offers flour for a fair price.',
    'Packing lists',
    'Travelling bakehouse',
    'Buy flour',
    '+4 goodwill. Regular rations cost 5 fewer supplies next battle.',
    'Hold a supper',
    'Bread, wine and a dance give +6 morale. The next march must be steady.',
    'Bring in the mill carts',
    'Infantry',
    12,
    [
      ['Miller’s brass scale', 'Kit', 'Foot', 'Take 15% longer to exhaust the company’s field stores.'],
      ['Ribbon of Lodi', 'Keepsake', 'Any', 'Gain 6 morale on taking the first objective.'],
      ['Postillion’s bell', 'Kit', 'Cavalry', 'After a relief, recover 12 fatigue once per battle.'],
    ],
  ],
  [
    'Egypt',
    'sun',
    'The Nile · Short water',
    'Salma, a boat owner, can take one load before dusk.',
    'Depot records',
    'Water cart',
    'Pay for water',
    'Cancel the six-supply ration surcharge once.',
    'Give up a boat',
    'Send the sick by river. Discharge 10 more patients at dawn.',
    'Recover the ferry manifest',
    'Cavalry',
    10,
    [
      ['Blue glass flask', 'Kit', 'Any', 'Reduce exertion by 12% on hot maps.'],
      ['Ferryman’s chart', 'Kit', 'Artillery', 'Move 8% faster on roads.'],
      ['Scarlet sash', 'Keepsake', 'Cavalry', 'Recover from a rout with 8 extra morale.'],
    ],
  ],
  [
    'Spain',
    'hill',
    'Castile · A wary village',
    'Inés, a muleteer, will introduce the regiment if its men pay for their lodgings.',
    'Village reports',
    'Interpreters’ tent',
    'Buy billets',
    '+6 goodwill. Gain 3 starting morale.',
    'Hire guides',
    'Reveal the second objective early. Requires 50 goodwill.',
    'Escort a mule train',
    'Infantry',
    14,
    [
      ['Muleteer’s boots', 'Kit', 'Foot', 'Reduce the uphill movement penalty by one third.'],
      ['Pilgrim’s shell', 'Keepsake', 'Any', 'When isolated, gain 6 points to rally chance.'],
      [
        'Drover’s ledger',
        'Kit',
        'Artillery',
        'The company’s first resupply leaves one extra wagon load in reserve.',
      ],
    ],
  ],
  [
    'Austria',
    'medic',
    'Danube · A crowded town',
    'Anna runs a washhouse. She has enough clean linen for one ward.',
    'Ward rounds',
    'Laundry wagon',
    'Wash bedding',
    'Cut illness on the next march by 20%.',
    'Dress wounds',
    'Give the eight longest waiting patients one day of recovery.',
    'Find the hospital convoy',
    'Artillery',
    8,
    [
      ['Linen satchel', 'Kit', 'Any', '+4 points to casualty survival while a medic is present.'],
      ['Silver thimble', 'Keepsake', 'Foot', 'The first wounded soldier returns one day sooner.'],
      ['Orderly’s watch', 'Kit', 'Any', 'Bearers collect this company’s first patient 25% faster.'],
    ],
  ],
  [
    'Russia · Autumn',
    'cart',
    'Smolensk · Before the frost',
    'Vera, a carter, has room for a single chest. There are no replacements.',
    'Supply caches',
    'Winter store',
    'Store fuel',
    'Bank a covered halt for the retreat.',
    'Trade for blankets',
    'Give one company protection on the first freezing march.',
    'Recover the abandoned baggage',
    'Cavalry',
    12,
    [
      ['Felt saddlecloth', 'Kit', 'Cavalry', 'Lose 15% less stamina in snow.'],
      ['Birch map case', 'Kit', 'Foot', 'Retain 2 m of sight in fog.'],
      ['Family miniature', 'Keepsake', 'Any', 'The first rally attempt gains 10 percentage points.'],
    ],
  ],
  [
    'Russia · Winter',
    'ice',
    'Berezina · The abandoned camp',
    'No market or billets remain. An old stove and a broken wagon are all that is left.',
    'Shelter maps',
    'Stove wagon',
    'Burn the timber',
    'Halve exposure for the next march. Give up one wagon load.',
    'Warm the ward',
    'Discharge eight extra patients. Other companies face the cold.',
    'Trace the missing column',
    'Infantry',
    6,
    [
      ['Fur-lined mitts', 'Kit', 'Artillery', 'Recover 15% faster from fatigue in snow.'],
      ['Tarnished eagle', 'Keepsake', 'Any', 'Gain 8 morale the first time the dead rise nearby.'],
      ['Frozen roll book', 'Keepsake', 'Any', 'The first search can escort one extra missing private.'],
    ],
  ],
];
const parties = [
  ['II · Line infantry', 'Infantry', 120, 0, 'Opening objective becomes unassigned.'],
  ['VI · Veterans', 'Infantry', 104, 10, 'The reserve standard leaves with them.'],
  ['VIII · Hussars', 'Cavalry', 30, 5, 'No cavalry left to pursue a rout.'],
  ['IX · Battery', 'Artillery', 4, 0, 'The eastern redoubt loses its battery.'],
];
let area = 0,
  party = 1,
  plan = 0,
  prize = 1;
function setCouncil(raw) {
  const [k, i] = raw.split('-');
  if (k === 'area') {
    area = +i;
    prize = 0;
  }
  if (k === 'party') party = +i;
  if (k === 'plan') plan = +i;
  if (k === 'prize') {
    area = Math.floor(+i / 3);
    prize = +i % 3;
  }
}
function council() {
  const [
    region,
    mark,
    town,
    contact,
    study,
    building,
    offer1,
    desc1,
    offer2,
    desc2,
    mission,
    preferred,
    haul,
    finds,
  ] = regions[area];
  const [name, arm, count, veterancy, warning] = parties[party];
  const odds = 20 + (arm === preferred ? 15 : 0) + veterancy;
  const chosen = finds[prize];
  const choice = (k, n, label, active) =>
    `<button data-council="${k}-${n}" aria-pressed="${active === n}">${label}</button>`;
  return plate(
    'A night in camp',
    'Try a region, choose a local service and detach a company. These sample orders never touch your save.',
    `<div class="halts">${regions.map(([r, k], i) => choice('area', i, icon(k) + r, area)).join('')}</div>
 <div class="council">
 <section><h2>${icon(mark)} ${town}</h2>
 <p>${contact}</p>
 <p class="stamp">${study} → ${building} · 28 supplies once</p>
 <div class="pickers">${choice('plan', 0, offer1, plan)}${choice('plan', 1, offer2, plan)}</div>
 <p>${icon('chest')} 6 supplies this halt · ${plan ? desc2 : desc1}</p>
 <small>One service per halt. A travelling building stays with the regiment. The local offer changes on the road.</small></section>
 <section><h2>${icon('dispatch')} ${mission}</h2>
 <p>Choose one company to miss the battle and reserve training.</p>
 <div class="pickers">${parties.map(([t], i) => choice('party', i, t, party)).join('')}</div>
 <p class="warning">${count} ${arm === 'Artillery' ? 'guns' : 'soldiers'} away · ${warning}</p>
 <small>Refuse the order if it breaks the mission’s minimum force or leaves no field command. Let the player recall the company until deployment.</small></section>
 <section><h2>${icon('award')} At the next camp</h2>
 <p>${name} returns with ${haul} supplies and a ${odds}% chance of a find.</p>
 <small>20% base · ${arm === preferred ? '+15%' : '0%'} for ${preferred.toLowerCase()} work · +${veterancy}% experience. Two misses guarantee a find next time.</small>
 <p class="stamp">${chosen[0]} · ${chosen[1]} · ${chosen[2]}</p>
 <p>${chosen[3]}</p></section></div>
 <div class="return">Company collection · Choose one of 18 possible finds to preview its mission</div>
 <div class="cabinet">${regions
   .map(
     ([r, k, ...rest], i) =>
       `<section><h3>${icon(k)} ${r}</h3>${rest
         .at(-1)
         .map(([n, slot, who], j) =>
           choice(
             'prize',
             i * 3 + j,
             `<b>${icon(slot === 'Kit' ? 'gear' : 'award')} ${n}</b><small>${who} · ${slot}</small>`,
             area * 3 + prize,
           ),
         )
         .join('')}</section>`,
   )
   .join('')}</div>
 <footer>${icon('book')}<span>Equip one kit and one keepsake per company. Transfer at camp. Keep the finder, battle and date in the journal. Draw unowned items first. A lost company returns its collection to the regiment.</span></footer>`,
    'Design proposal',
  );
}
