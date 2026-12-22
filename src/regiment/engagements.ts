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
  enfilade: ['Under the guns', 'The battery fires down the wooden bridge. Take the upstream ford to draw it off, or send a column straight through. Secure the guns and the road beyond.'],
  pursuit: ['Pursuit', 'Get eyes on the retreat before the last files leave. Horsemen can scout twice as fast. Cut the road to win.'],
  salvage: ['Race against fire', 'Use a ford while the road bridge is down. Stop the fire in the market, then decide whether the lead companies turn aside for food.'],
  armistice: ['Hospital lane', 'Meet the envoy in the gardens. Bring the wounded through the town. Your decision determines who covers the road.'],
  inferno: ['City on fire', 'Save one warehouse. Keep water moving from the quay while the wind spreads fire, then get out through the river gate.'],
  bridgehead: ['Bridgehead', 'Take the mill dam or lay a deck on the road bridge. Reinforce the monastery and hold the square against the counterattack.'],
  causeway: ['Running battle', 'Press the screen back, form square against the horsemen, then fall back by bounds. Clear the road before the columns meet.'],
  raid: ['Night raid', 'Approach under cover. Musketry or a close patrol will wake the pickets. Signal from a mill, seize the rolls and get out.'],
  escape: ['Save the regiment', 'Retire from the ravine. Bring forty percent of the men who marched in to the river bend. Every company counts.'],
  salvageTrain: ['The last horses', 'Regroup at the bridges. Decide which wagons keep their horses. Protect the party from the college until it reaches the road.'],
  withdrawal: ['Fighting withdrawal', 'Open the evacuation route and cover the column.'],
} as const;
export type Engagement = keyof typeof engagements;

// Stable dispatch names, independent of the date a field appears on an itinerary.
export const practiceFields = [
  ['lodi', 'Lodi', 'shako'],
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
  ['ligny', 'Ligny', 'drum'],
  ['smolensk', 'Smolensk', 'fort'],
  ['dorogobuzh', 'Dorogobuzh', 'flag'],
  ['vyazma', 'Vyazma', 'cart'],
  ['mozhaisk', 'Mozhaisk', 'people'],
  ['moscow', 'Moscow', 'fire'],
  ['maloyaroslavets', 'Maloyaroslavets', 'fort'],
  ['medyn', 'Medyn', 'shako'],
  ['yelnya', 'Yelnya', 'flag'],
  ['krasny', 'Krasny', 'people'],
  ['orsha', 'Orsha', 'wagon'],
  ['bailen', 'Bailén', 'people'],
] as const;
