// Field types describe what actually wins a battle. Dispatches choose the places,
// clock and sequence, so the same terrain can serve either side of a siege.
export const engagements = {
  holdout: [
    'Timed defence',
    'Hold the marked ground through alternating attacks and lulls. The clock runs while your troops control the ring. Complete both holds to win.',
  ],
  sectors: [
    'Capture the sectors',
    'Other regiments fight on the wings. Take the two outer posts in either order, then seize the rear road. Each capture cuts off local enemy reinforcements.',
  ],
  march: [
    'Marching battle',
    'Scout the blue diamond for early intelligence. Secure both posts in order with a company from the first fight.',
  ],
  breakout: [
    'Breakout',
    'Clear either approach, then gather three companies at the exit on that side for eight seconds.',
  ],
  heights: ['Race for the heights', 'March to the summit and keep it clear through the counterattack.'],
  wings: ['Divided command', 'Send the two wings to different sectors. Keep a reserve between them.'],
  ambush: [
    'Column ambush',
    'Cut off the moving wagons before the striped flag. Return the prize to the rear.',
  ],
  colours: ['Standard raid', 'Take the enemy standard. Stay close to its bearer on the way home.'],
  relief: [
    'Timed relief',
    'Select a company, then its arrival time. It will march from the rear to its deployment position.',
  ],
  assault: ['Fortress assault', 'The garrison starts in position. Clear the approaches to the stronghold.'],
  camp: [
    'Camp defence',
    'Protect the hospital and wagons through the last wave for the mission bonus. The depot provides basic walls and a guardhouse where your own are missing.',
  ],
  defence: ['Fortress defence', 'Defend the outer works. Expect a second attack from the flank.'],
  withdrawal: ['Fighting withdrawal', 'Open the evacuation route and cover the column.'],
} as const;
export type Engagement = keyof typeof engagements;

// Stable dispatch names, independent of the date a field appears on an itinerary.
export const practiceFields = [
  ['rivoli', 'Rivoli', 'fort'],
  ['lutzen', 'Lützen', 'flag'],
  ['auerstedt', 'Auerstedt', 'people'],
  ['wattignies', 'Wattignies', 'wagon'],
  ['marengo', 'Marengo', 'drum'],
  ['montenotte', 'Montenotte', 'people'],
  ['dego', 'Dego', 'flag'],
  ['jemappes', 'Jemappes', 'shako'],
  ['almeida', 'Almeida', 'fort'],
  ['burgos', 'Burgos castle', 'fort'],
  ['lobau', 'Lobau', 'tent'],
  ['depot', 'Winter depot', 'wagon'],
  ['vyazma', 'Vyazma', 'cart'],
  ['bailen', 'Bailén', 'people'],
] as const;
