import { russianOrders } from './russian-orders';
import { engagements, type Engagement } from './engagements';
import { itinerary } from './itinerary';
import { allFields, russianStart } from './career';
import { campaignLength, stageDay, stageOf } from './road';
import type { Campaign } from './regiment';

// Each entry follows the atlas in campaign order. Stations are resolved on
// the actual field, after fortifications and the selected posting are known.
export const stationNames = {
  west: 'West post',
  east: 'East post',
  line: 'Centre',
  rear: 'Rear road',
  left: 'Left flank',
  right: 'Right flank',
  upper: 'Upper road',
  road: 'Post road',
  ford: 'West crossing',
  span: 'Middle crossing',
  bridge: 'East crossing',
  far: 'Far bank',
  crest: 'Summit',
  orchard: 'West road',
  gate: 'East road',
  seat: 'Your sector',
  ally: 'Allied sector',
  reserve: 'Reserve',
  drum: 'Drummer',
};
export type Station = keyof typeof stationNames;
export const loads = {
  foot: 'Marchers',
  train: 'Wagons',
  wounded: 'Stretchers',
  flag: 'Colours',
  guides: 'Scouts',
  civilians: 'Families',
  sappers: 'Engineers',
  register: 'Clerks',
  drummer: 'Drummer',
  relic: 'The eagle',
};
export type Load = keyof typeof loads;
export type Action =
  | 'scout'
  | 'bucket'
  | 'breach'
  | 'evacuate'
  | 'choose'
  | 'intercept'
  | 'stand'
  | 'take'
  | 'link'
  | 'relieve'
  | 'pull'
  | 'supply'
  | 'retire'
  | 'escort'
  | 'cross'
  | 'accord'
  | 'bell';
export type Instruction = {
  action: Action;
  labels?: string[];
  prompt?: 'market' | 'horses' | 'signal';
  brief?: string;
  name: string;
  at: Station[];
  seconds: number;
  wave?: number;
  loads?: Load[];
  to?: Station;
  via?: Station;
  berths?: Partial<Record<Load, Station>>;
  choice?: boolean;
  papers?: string; // cargo borne by the company during the next withdrawal
  commit?: boolean; // requires an order into the ring and a halt
  special?:
    | 'balloon'
    | 'square'
    | 'musician'
    | 'colours'
    | 'lamp'
    | 'fog'
    | 'debris'
    | 'dusk'
    | 'fire'
    | 'reserve';
};
export type Posting = [Station, string];
export type DispatchOrders = { victory?: boolean; engagement?: Engagement; path: Instruction[]; posts?: Posting[] };
const stand = (name: string, post: Station, seconds = 13): Instruction => ({
  action: 'stand',
  name,
  at: [post],
  seconds,
});
const take = (name: string, ...at: Station[]): Instruction => ({ action: 'take', name, at, seconds: 5 });
const link = (name: string, a: Station, b: Station, seconds = 10): Instruction => ({
  action: 'link',
  name,
  at: [a, b],
  seconds,
});
const relieve = (name: string, post: Station = 'ally'): Instruction => ({
  action: 'relieve',
  name,
  at: [post],
  seconds: 9,
});
const pull = (name: string, ...at: Station[]): Instruction => ({ action: 'pull', name, at, seconds: 7 });
const stock = (name: string, a: Station, b: Station): Instruction => ({
  action: 'supply',
  name,
  at: [a, b],
  seconds: 6,
});
const back = (name: string, post: Station = 'rear', seconds = 6): Instruction => ({
  action: 'retire',
  name,
  at: [post],
  seconds,
});
const carry = (
  name: string,
  at: Station | Station[],
  loads: Load[],
  to: Station = 'rear',
  via?: Station,
): Instruction => ({ action: 'escort', name, at: Array.isArray(at) ? at : [at], loads, to, via, seconds: 0 });
const carts = (name: string, at: Station | Station[], n: number, to: Station = 'rear', via?: Station) =>
  carry(name, at, Array<Load>(n).fill('train'), to, via);
const second = (o: Instruction, wave = 2): Instruction => ({ ...o, wave });
const effect = (o: Instruction, special: Instruction['special']): Instruction => ({ ...o, special });
const patrol = (...path: Instruction[]): DispatchOrders => ({ path });
const choose = (posts: Posting[], ...path: Instruction[]): DispatchOrders => ({ posts, path });
const rescue: Load[] = ['wounded', 'wounded', 'wounded'];
const detachment: Load[] = ['foot', 'foot', 'foot'];
const operation = (engagement: Engagement, orders: DispatchOrders): DispatchOrders => ({
  ...orders,
  engagement,
});
const breakout = (approach: string, rally: string) =>
  operation(
    'breakout',
    patrol({ ...take(approach, 'orchard', 'gate'), choice: true }, stand(rally, 'seat', 8)),
  );
const ambush = (name: string, from: 'left' | 'right', seconds: number) =>
  operation(
    'ambush',
    patrol(
      { action: 'intercept', name, at: [from], to: from === 'left' ? 'right' : 'left', seconds },
      carry('Bring the captured wagon home', from, ['train']),
    ),
  );
const raid = (name: string, from: 'orchard' | 'gate', to: 'west' | 'east' | 'rear') =>
  operation(
    'colours',
    patrol(effect(stand(name, from, 8), 'colours'), carry('Cover the captured standard', from, ['flag'], to)),
  );
const waterlooPosts: Posting[] = [
  ['left', 'Hougoumont'],
  ['line', 'La Haye Sainte'],
  ['right', 'Papelotte'],
];
const book: DispatchOrders[] = [
  // First Coalition
  patrol(stand('Hold the mill approach', 'line', 10), second(stand('Keep the crest', 'crest', 16))),
  operation(
    'heights',
    patrol(
      { ...take('Choose a way up the ridge', 'orchard', 'gate'), choice: true },
      stand('Hold the Jemappes crest', 'crest', 32),
    ),
  ),
  operation(
    'wings',
    patrol(
      take('Rally the farm pickets', 'west', 'east'),
      carry('Cover three companies', ['west', 'east', 'line'], detachment),
    ),
  ),
  operation(
    'withdrawal',
    patrol(
      pull('Free the dispatch wagon', 'orchard'),
      carts('Lead it out of the polder', 'orchard', 1, 'rear', 'west'),
    ),
  ),
  ambush('Cut the wood road', 'left', 5),
  patrol(
    relieve('Reinforce the centre', 'line'),
    effect(second(stand('Protect the balloon crew', 'crest', 19)), 'balloon'),
  ),
  // Italy
  operation(
    'wings',
    patrol(link('Seal both ravines', 'west', 'east', 13), stand('Unite on the saddle', 'upper', 19)),
  ),
  raid('Take the colours at Dego', 'gate', 'west'),
  patrol(
    stand('Clear the orchard road', 'orchard', 8),
    carts('Cover the grain train', 'orchard', 3, 'rear', 'west'),
  ),
  {
    engagement: 'enfilade', victory: true,
    path: [
      { ...take('Cross the Adda', 'ford', 'span'), labels: ['Upstream ford', 'Bridge exit'],
        choice: true, seconds: 4, brief: 'Get across at either ring. Riders at the ford can draw the guns away from the bridge.' },
      { ...stand('Take the Austrian gun line', 'far', 8), labels: ['Battery'],
        brief: 'Drive the crews from the centre. Infantry can capture guns that the Austrians leave behind.' },
      { ...stand('Break the counterattack', 'upper', 16), labels: ['Causeway'],
        brief: 'Hold the causeway beyond the guns while the rest of the army crosses.' },
    ],
  },
  operation(
    'relief',
    choose(
      [
        ['line', 'Short line'],
        ['orchard', 'Far orchard'],
      ],
      stand('Keep the chosen ground', 'seat', 18),
      second(carry('Cover the relief column', 'left', ['foot', 'flag', 'foot'], 'right', 'line')),
    ),
  ),
  patrol(
    pull('Find the bakery carts', 'west', 'crest', 'east'),
    carts('Lead the bakers home', ['west', 'crest', 'east'], 3),
  ),
  choose(
    [
      ['ford', 'West dyke'],
      ['bridge', 'East dyke'],
    ],
    stand('Clear a causeway', 'seat', 12),
    second(carry('Bring back the colours', 'far', ['flag'], 'rear', 'seat')),
  ),
  operation(
    'heights',
    patrol(
      stand('Win the plateau', 'crest', 12),
      { ...take('Secure two approaches', 'orchard', 'upper', 'gate'), choice: true },
      stand('Repel the counterattack', 'crest', 28),
    ),
  ),
  operation(
    'camp',
    patrol(
      link('Guard both camp approaches', 'west', 'east'),
      carry('Evacuate the wards', ['west', 'east'], [...rescue, ...rescue]),
      second(stand('Hold the hospital road', 'seat', 24)),
    ),
  ),
  // Rhine
  patrol(
    link('Seal the landing', 'ford', 'span'),
    second(carry('Bring in the boatmen', ['ford', 'span'], ['sappers', 'guides', 'foot', 'train'])),
  ),
  patrol(
    take('Find the local guide', 'orchard'),
    carry('Pass the locked estate', 'orchard', ['guides'], 'gate', 'road'),
  ),
  patrol(stand('Secure the town gate', 'gate'), carts('Clear the supply park', 'upper', 5, 'rear', 'gate')),
  ambush('Stop the forest train', 'right', 6),
  choose(
    [
      ['west', 'Wide track'],
      ['east', 'Forest trail'],
    ],
    pull('Clear the windfall', 'seat'),
    carts('Guide twelve wagons', 'upper', 12, 'rear', 'seat'),
  ),
  raid('Seize the hill standard', 'orchard', 'rear'),
  patrol(
    stand('Wait for the first bell', 'upper', 9),
    back('Fall back to the hamlet', 'road'),
    second(carts('Extract the staff wagon', 'road', 1)),
  ),
  operation(
    'march',
    patrol(stand('Secure Woodcutters’ green', 'orchard', 9), stand('Follow the dispatch', 'gate', 12)),
  ),
  operation(
    'wings',
    patrol(link('Join the hill pickets', 'west', 'east', 15), back('Retire to the centre', 'line', 14)),
  ),
  operation(
    'defence',
    patrol(
      take('Release the bridgehead', 'crest'),
      carry('Cover both bridges', ['west', 'east'], ['wounded', 'train', 'foot', 'flag']),
      back('Withdraw the rear guard'),
    ),
  ),
  // Egypt
  {
    engagement:'landing',victory:true,
    path:[
      {...stand('Take water for the column','west',12),labels:['Cistern'],brief:'The first boats are putting in by Marabout. Hold the cistern so that the crews can go forward.'},
      {...take('Open a way into Alexandria','orchard','gate'),labels:['Sea wall','Rosetta Gate'],choice:true,seconds:8,brief:'March along the coast with Menou or turn inland towards the Rosetta Gate. Either opening will do.'},
      {...link('Keep the column supplied','seat','west',22),labels:['Entry','Cistern'],brief:'Hold the entry and the cistern together until both companies form on the beach.'},
    ],
  },
  {
    engagement:'flotilla',victory:true,
    path:[
      {...stand('Silence the river battery','orchard',6),labels:['Lower guns'], brief:'Two French launches are coming upriver on your left. Clear the crews before the boats reach the bend.'},
      {...take('Cover the bend','upper','gate'),choice:true,labels:['Upper guns','Village road'],seconds:9,brief:'Take the upper battery to protect the boats or cut the cavalry off at the village. Choose one.'},
      {...stand('Hold the landing','line',17),labels:['Landing stage'],brief:'Keep the landing open until the surviving boats are through. Losing both means fighting out every wave.'},
    ],
  },
  {
    engagement:'squares', victory:true,
    path:[
      {...stand('Form square on the right','line',15),special:'square',labels:['Desaix’s square'],brief:'Set a company to Square and hold the desert flank. Face another company across the gap to rake the charge.'},
      {...take('Cut off the Mamluks','orchard','gate'),choice:true,seconds:8,labels:['Inner trench','Giza road'],brief:'Choose one. Take the trench to silence the guns or cut the road to drive off the horsemen.'},
      {...link('Join Bon at the Nile','upper','crest',12),labels:['River works','Village exit'],brief:'Clear the waterside guns and shut the way out of Embabeh. Hold both rings at once.'},
    ]
  },
  {
    engagement:'investment',victory:true,path:[
      {...take('Cover the siege lines','right','west'),labels:['Cavalry camp','Village well'],seconds:8,commit:true,brief:'Halt at the well and at the camp on your right, together or in sequence. Capture the camp before the riders form up.'},
      {action:'breach',name:'Breach the fort',at:['line'],labels:['South wall'],seconds:15,brief:'Bombard the centre of the south wall with Attack ground or halt pioneers just outside. Watch the east road.'},
      {...stand('Enter the courtyard','gate',12),labels:['Fort interior']},
    ]
  },
  {
    engagement:'triangle',victory:true,posts:[['west','Baggage camp'],['east','Eastern fields']],path:[
      {...stand('Bring up a square','seat',9),special:'square',brief:'Form Square at the chosen post. The other relief column marches to the opposite side of the plain.'},
      {...link('Break the encirclement','seat','crest',11),labels:['Relief position','Kléber’s front'],brief:'Leave one company in place. Send another through the riders and keep both posts clear. The sooner you reach Kléber the more troops he can rally.'},
      {...take('Close the escape route','gate','upper'),choice:true,labels:['Jordan road','Baggage tents'],seconds:9,brief:'Pursue the horsemen towards the Jordan or seize the camp before the baggage can leave.'},
    ]
  },
  {
    engagement:'sortie',victory:true,
    posts:[['ford','Seaward bridge'],['span','Inland bridge']],
    path:[
      {...pull('Cover the last trench','line'),seconds:12,labels:['Last parallel'],brief:'Halt in the trench. Leave the two lost guns or send infantry to crew them. Use Hold fire to slip away.'},
      {...back('Cut the field bridge','seat',7),brief:'Pull the guard across your chosen bridge and halt on the near bank. The bridge will come down behind you.'},
      {...back('Withdraw towards Haifa','rear',6),labels:['Carmel road'],brief:'March the same company back to the coast road. The other bridge and the inland ford remain open.'}
    ],
  },
  {
    engagement:'neck',victory:true,
    path:[
      {...take('Break the outer line','west','east'),labels:['Sheikh hill','Well hill'],seconds:7,brief:'Send infantry up both hillocks. A mounted company between the hills can cut off the retreat.'},
      {...stand('Cut the neck of the peninsula','line',13),labels:['Village track']},
      {...stand('Storm the central redoubt','upper',19),labels:['Redoubt']},
    ],
  },
  {
    engagement:'pincer',victory:true,
    posts:[['west','Reynier · Matariya'],['east','Friant · Desert flank']],
    path:[
      {...stand('Lead the dawn attack','seat',10),brief:'One wing attacks. The other approaches when your advance draws in the Ottoman reserve.'},
      {...link('Close the jaws','gate','crest',12),labels:['Matariya','Obelisk road'],brief:'Keep men in the village while another company blocks the road past the obelisk. Watch the Cairo road behind you.'},
      {...take('Break out to Bilbeis','road','upper'),seconds:10,choice:true,labels:['Cairo road','Vizier’s camp'],brief:'Ride back to cut off the column bound for Cairo or carry the fight on to the vizier’s camp.'},
    ]
  },
  {
    engagement:'embarkation', victory:true,
    posts:[['west','Patients first'],['line','Colours first'],['east','Baggage first']],
    path:[
      {action:'accord',name:'Receive the terms',at:['gate'],labels:['Flag of truce'],commit:true,seconds:6,brief:'Halt at the flag while the envoys meet. Accept British passage to France or risk a fighting withdrawal.'},
      {...carry('Open the road to the transports','seat',['wounded','flag','train'],'span'),
       berths:{wounded:'ford',flag:'span',train:'bridge'},brief:'Send a company to the assembly point. Guard the three piers until the colours and at least one other boat are clear of the harbour.'},
    ]
  },
  // Alps and Italy
  patrol(
    pull('Unhook the field kitchens', 'west', 'road', 'east'),
    carts('Take the kitchens downhill', ['west', 'road', 'east'], 3),
  ),
  operation(
    'march',
    patrol(stand('Secure Ferry meadow', 'orchard', 9), stand('Follow the dispatch', 'gate', 12)),
  ),
  choose(
    [
      ['west', 'Hospice'],
      ['east', 'High pass'],
    ],
    take('Open the snow track', 'upper', 'seat'),
    carts('Escort the sledges', 'upper', 4, 'rear', 'seat'),
  ),
  operation(
    'assault',
    patrol(
      link('Hold the town and cliff track', 'west', 'gate'),
      carts('Thread the baggage train', 'upper', 6, 'rear', 'gate'),
    ),
  ),
  operation(
    'assault',
    patrol(
      { ...take('Break through either gate', 'orchard', 'gate'), choice: true },
      stand('Occupy the citadel', 'upper', 23),
    ),
  ),
  patrol(
    link('Guard the vineyard lanes', 'west', 'east'),
    second(carry('Welcome reinforcements', 'rear', detachment, 'crest')),
  ),
  operation(
    'relief',
    patrol(
      stand('Delay at the marker', 'crest', 9),
      back('Retire by the farms', 'line'),
      second(stand('Retake the road marker', 'crest', 14)),
    ),
  ),
  // Danube
  patrol(
    take('Reclaim the bridgeheads', 'ford', 'bridge'),
    carry('Receive the advance guard', 'far', detachment, 'line', 'span'),
  ),
  patrol(
    stand('Protect the patrols', 'line', 8),
    carry('Shepherd the infantry', 'left', ['guides', 'foot', 'foot'], 'right', 'line'),
  ),
  patrol(
    link('Keep both banks open', 'ford', 'bridge'),
    second(carry('Cover the island picket', 'far', ['foot', 'sappers'], 'rear', 'span')),
  ),
  operation(
    'heights',
    patrol(stand('Secure the lower terrace', 'road', 12), stand('Hold the abbey heights', 'crest', 36)),
  ),
  operation(
    'assault',
    patrol(link('Close both city gates', 'orchard', 'gate', 10), stand('Accept the surrender', 'upper', 18)),
  ),
  patrol(
    take('Clear the post road', 'orchard', 'gate'),
    effect(second(stand('Keep the way lit', 'road')), 'fire'),
  ),
  operation(
    'wings',
    patrol(
      take('Reach both detachments', 'west', 'east'),
      carry('Reunite at the crossroads', ['west', 'east'], ['foot', 'foot'], 'road'),
    ),
  ),
  {
    engagement: 'pratzen',victory:true,
    path:[
      {...take('Draw the columns off the heights','east','gate'), choice:true, seconds:7,
        labels:['Sokolnitz','Telnitz'],
        brief:'Hold either Goldbach crossing. An early defence will draw reserves from the heights. Keep fresh infantry in the mist.'},
      {...take('Storm the Pratzen Heights','upper'),labels:['Pratzen Heights'],seconds:8,
        brief:'Send fresh companies up the middle. Expect the Russian Guard to march as the mist clears.'},
      {...link('Hold both ends of the line','crest','seat',40),labels:['Pratzen','Goldbach crossing'],
        brief:'Keep the heights and your original crossing at the same time. Cut the road behind the columns in the hollow.'},
    ],
  },
  // Prussia
  {
    victory:true, engagement:'guides',
    path:[
      {...take('Find the scouts in Oschitz wood','orchard'), seconds:5,labels:['Forest road'],brief:'Reach the fork before the Saxon patrol comes down the slope. Hold the fork to find the missing guides.'},
      {...take('Cross the Wisenta','gate'), seconds:7,labels:['Mill bridge'],brief:'The screen is falling back through Schleiz. Seize the river road while it is still open.'},
      {...carry('Lead the advance guard into Schleiz','orchard',['guides','flag','foot'],'upper','gate'),brief:'Send a company back to the guides at the fork. Keep the mill bridge and the north road clear for the advance guard.'},
    ],
  },
  {
    victory:true, engagement:'shelf',
    path:[
      {...take('Turn the Saale position','west','east'), seconds:7,choice:true,labels:['Beulwitz road','Saalfeld'],brief:'Either secure the heights above Beulwitz or enter Saalfeld along the river. The Prussian horse can answer one approach at a time.'},
      {...link('Take the Sandberg and hold the approach','crest','seat',12),labels:['Sandberg','Your approach'],brief:'Leave one company where you broke through. Send a second to the Sandberg. Keep both in place against the cavalry.'},
      {...stand('Cut the road to Rudolstadt','upper',8),labels:['Rudolstadt road'],brief:'The enemy is making for the northern road. Occupy the junction to close the valley.'},
    ],
  },
  operation(
    'heights',
    patrol(
      { ...take('Take either approach', 'orchard', 'gate'), choice: true },
      stand('Hold the heights of Jena', 'crest', 38),
    ),
  ),
  operation(
    'march',
    patrol(stand('Secure Hassenhausen', 'orchard', 9), stand('Follow the dispatch', 'gate', 12)),
  ),
  {
    victory:true, engagement:'causeways',
    path:[
      {...take('Take a way into Halle','orchard','gate'), choice:true,seconds:7,labels:['Saline road','Town bridge'],brief:'Cross from Passendorf. Choose the salt works on the left or force the main causeway. A small guard covers both.'},
      {...stand('Seize the market square','crest',8),labels:['Markt'],brief:'The reserve is marching past Halle on your right. Bring the guns over the Saale and drive into its flank.'},
      {...link('Separate the reserve from the town','east','upper',12),labels:['Reserve road','Northern exit'],brief:'Hold the reserve road and the north gate at the same time. The regiment on the bridge can reinforce either one.'},
    ],
  },
  {
    victory:true, engagement:'entry',
    path:[
      {...stand('Receive the city keys','gate',5),commit:true,special:'colours',labels:['Brandenburg Gate'],papers:'City keys',brief:'Berlin has opened its gates. Halt a company with an officer or a flag bearer inside the Brandenburg Gate. No shots are to be fired.'},
      {...back('Carry the keys to the palace','upper',4),labels:['Royal Palace'],brief:'March the company with the keys down Unter den Linden. Take it across the Spree and halt in the palace court.'},
      {...link('Mount the guard','west','upper',7),commit:true,labels:['Arsenal','Palace court'],brief:'Keep the company at the palace and post a second by the arsenal across the river.'},
    ],
  },
  {
    victory:true, engagement:'gates',
    path:[
      {...take('Break into Lübeck','gate','east'),labels:['Mill Gate','Hüxter Gate'],seconds:9,choice:true,commit:true,brief:'Halt pioneers before the Mill Gate or turn right through the Hüxter quarter. Cannon shot can open the Mill Gate before the pioneers finish.'},
      {...pull('Save the dock registry','west'),labels:['Salt warehouses'],papers:'Dock registry',brief:'Take the register off the quay. The guard from the north is falling back to the Holsten Gate.'},
      {...back('Carry the register through the Holsten Gate','rear',6),labels:['West road'],brief:'Follow the clerk’s company through the twin brick towers. Clear the retreat road and halt under the flag.'},
    ],
  },
  // Poland
  {
    engagement:'quarters', victory:true,
    path:[
      {...take('Choose a hospital ward','west','east'),choice:true,seconds:6,labels:['Church hospital','New ward'],brief:'The bridge is gone. Clear a church ward inland or take the street overlooking the Vistula. The mounted screen is watching both.'},
      {...link('Secure the approach','line','seat',8),labels:['Royal road','Hospital ward'],brief:'Keep a company at the chosen ward. Another must hold the Royal road for the ambulances.'},
      {...carry('Lead the ambulances into Warsaw','rear',['train','wounded','train'],'gate','line'),labels:['Southern road'],brief:'Collect the column at the southern gate. Stay close through the junction and bring it to the receiving station in Castle Square.'},
    ],
  },
  {
    engagement:'reconnoitre',victory:true,
    path:[
      {...take('Locate Bennigsen’s line','orchard','gate'),choice:true,seconds:5,labels:['Mosin wood','River road'],brief:'Probe along the edge of the wood or follow the higher ground by the river. Keep the guns on the road through the mud.'},
      {...stand('Overrun the gun line','crest',9),labels:['Gołymin road'],brief:'The first Russian line is on the reverse slope. Approach along the ridge from the flank you chose.'},
      {...link('Protect the return route','seat','line',13),labels:['Chosen approach','Zbroszki road'],brief:'Cavalry is coming up behind the batteries. Close the gap between the road and the first position.'},
    ],
  },
  ambush('Intercept the winter stores', 'right', 4),
  operation(
    'wings',
    patrol(
      link('Guard cemetery and village', 'crest', 'east', 15),
      effect(second(relieve('Restore the missing wing')), 'fog'),
    ),
  ),
  {
    engagement:'deppen',victory:true,
    path:[
      {...stand('Cover the gap between the lakes','line',24),labels:['Guttstadt road'],brief:'Send one company up to the gap. Move the slow guns towards Deppen now. Columns are working round the lakes.'},
      {...stand('Guard the bridgehead','gate',15),labels:['Deppen bridge'],brief:'Withdraw towards the Passarge. Leave a rearguard on the village side of the bridge. Horsemen can use the ford on the right.'},
      {action:'evacuate',name:'Rally 40% beyond the Passarge',at:['rear'],seconds:7,labels:['West bank'],brief:'Bring four of every ten soldiers who started the battle back across the river. Gather them at the rear road.'},
    ],
  },
  {
    engagement:'redoubts',victory:true,
    path:[
      {...take('Storm an earthwork','line','east'),choice:true,seconds:8,labels:['Redoubt No. 2','Redoubt No. 1'],brief:'Take either redoubt. There is a gap behind each parapet. Bring a second battalion up in support.'},
      {...stand('Make square in the redoubt','seat',12),special:'square',labels:['Captured work'],brief:'Keep the captured ground. Russian cavalry will attack from the camp as soon as it falls.'},
      {...link('Bring the storming party out','gate','road',9),labels:['Road between the works','Lawden road'],brief:'Fall back in two bodies. Hold the road between the works until the supports reach the junction below.'},
    ],
  },
  {
    engagement:'relief', victory:true,
    path:[
      {...stand('Stand with Lannes','gate',22),labels:['Posthenen'],brief:'Hold the village until the first supporting companies approach. During deployment you can choose your reinforcements for the 25 and 55 second arrivals.'},
      {...take('Break the left wing','orchard','line'),seconds:7,labels:['Sortlack road','South bank'],brief:'Seize both roads south of the mill pond in either order. Direct the reserve to support Ney or advance the battery with Sénarmont.'},
      {...link('Close the exits from Friedland','ford','bridge',12),labels:['Mill bridge','Sortlack bridge'],brief:'Get behind the Russian left. Hold the outer two bridges together before the Guard can bring up a fresh line.'},
    ],
  },
  // Portugal
  patrol(
    take('Mark the mountain road', 'upper', 'road'),
    carry('Beat the storm to town', 'upper', ['train', 'foot', 'train', 'foot'], 'rear', 'road'),
  ),
  operation(
    'heights',
    choose(
      [
        ['west', 'Flour depot'],
        ['east', 'Horse lines'],
      ],
      pull('Salvage the broken wagon', 'seat'),
      stand('Secure the high depot', 'crest', 26),
    ),
  ),
  patrol(
    take('Gather both detachments', 'orchard', 'gate'),
    carry('Escort them to the ships', ['orchard', 'gate'], ['foot', 'foot', 'flag', 'flag'], 'rear'),
  ),
  operation(
    'withdrawal',
    patrol(
      stand('Delay on the outer ridge', 'crest'),
      carry('Escort the colours', 'crest', ['flag'], 'rear', 'west'),
      back('Fall back to the notch', 'west'),
    ),
  ),
  operation(
    'wings',
    patrol(
      link('Reconnect over the ravine', 'west', 'east'),
      carry('Keep the mill road free', 'upper', rescue, 'rear', 'line'),
    ),
  ),
  patrol(
    stand('Secure the northern post', 'upper'),
    carts('Guard the orchard lanes', ['orchard', 'gate'], 6),
  ),
  patrol(
    relieve('Face the river alarm', 'right'),
    carry('Evacuate the surgeons', 'line', ['wounded', 'flag', 'wounded'], 'upper', 'orchard'),
  ),
  // Spain
  patrol(
    link('Open two civilian routes', 'orchard', 'gate'),
    carry('Rescue the field hospital', ['orchard', 'gate'], [...rescue, 'civilians', 'civilians']),
  ),
  breakout('Break through either pass', 'Muster beyond the pass'),
  patrol(
    effect(stand('Raise colours on the ridge', 'crest'), 'colours'),
    second(carry('Cover the allied crossing', 'left', detachment, 'right', 'crest')),
  ),
  operation(
    'heights',
    patrol(take('Clear the lower pass', 'road'), stand('Take the high saddle', 'crest', 26)),
  ),
  operation(
    'assault',
    patrol(
      carry('Deliver terms to the gate', 'rear', ['register'], 'upper', 'line'),
      stand('Protect the delegation', 'upper', 13),
    ),
  ),
  {
    engagement:'siege',victory:true,
    path:[
      {action:'breach', name:'Breach Santa Engracia',at:['line'],labels:['Santa Engracia'],seconds:10,
        brief:'Halt the pioneers outside the wall or order guns to fire at the masonry. Roofs can be set alight.'},
      {...take('Choose a way through the blocks','orchard','gate'),labels:['Mine the block','Cut off San Agustín'],seconds:8,choice:true,commit:true,
        brief:'Halt a company in one ring. The left sets a mine through the block. The right cuts off the convent and turns its defenders.'},
      {...stand('Establish a post on the Coso','upper',16),labels:['El Coso'],
        brief:'Hold the cross street beyond the breach. Entrench in neighbouring houses or bombard them to clear the defenders.'},
    ],
  },
  operation(
    'march',
    patrol(stand('Secure Olive court', 'orchard', 9), stand('Follow the dispatch', 'gate', 12)),
  ),
  raid('Seize the Spanish colours', 'orchard', 'east'),
  // Austria
  patrol(
    stand('Defend the wooded summit', 'crest', 14),
    carry('Cover the isolated brigade', 'upper', detachment, 'rear', 'orchard'),
  ),
  operation(
    'wings',
    patrol(
      effect(link('Raise both standards', 'west', 'east', 12), 'colours'),
      stand('Join at the farms', 'upper', 16),
    ),
  ),
  patrol(
    pull('Clear the wagon park', 'span'),
    effect(carry('Cross the river gate', 'line', ['train', 'train', 'sappers'], 'far', 'span'), 'fire'),
  ),
  operation(
    'heights',
    patrol(stand('Storm the summit', 'crest', 20), link('Keep crest and road', 'crest', 'gate', 16)),
  ),
  patrol(
    carry('Cover the hospital breach', 'upper', rescue, 'rear', 'road'),
    second(take('Occupy the square', 'crest')),
  ),
  choose(
    [
      ['west', 'Aspern'],
      ['east', 'Essling'],
    ],
    stand('Take your village', 'seat', 18),
    second(relieve('Cross to the other village')),
  ),
  operation(
    'camp',
    patrol(
      link('Hold the two island approaches', 'west', 'east', 20),
      second(
        carry(
          'Bring the island engineers inside',
          'orchard',
          ['sappers', 'sappers', 'sappers'],
          'rear',
          'line',
        ),
      ),
      second(stand('Defend the baggage gate', 'gate', 30), 3),
    ),
  ),
  operation(
    'relief',
    patrol(
      link('Close the corps intervals', 'west', 'east', 12),
      second(take('Pass through the openings', 'left', 'right')),
    ),
  ),
  // The Lines
  operation(
    'assault',
    patrol(
      link('Hold both engineer camps', 'west', 'east'),
      second(carry('Recover the crossing crew', 'upper', ['sappers', 'sappers'], 'rear', 'line')),
    ),
  ),
  operation(
    'assault',
    patrol(
      { ...take('Choose a breach', 'orchard', 'gate'), choice: true },
      stand('Plant the flag inside Almeida', 'upper', 26),
    ),
  ),
  patrol(
    take('Scout the chapel', 'orchard'),
    carry('Bring the lead unit home', 'upper', ['flag', 'foot'], 'rear', 'orchard'),
  ),
  patrol(
    take('Survey the heights', 'orchard', 'crest', 'gate'),
    carry('Deliver the survey', 'gate', ['guides', 'register']),
  ),
  ambush('Trap the train on the dyke', 'left', 5),
  patrol(
    back('Retire street by street', 'road'),
    carts('Withdraw the ambulances', 'upper', 2, 'rear', 'west'),
    back('Cross with the rear guard'),
  ),
  operation(
    'wings',
    patrol(link('Occupy both village ends', 'west', 'east', 18), stand('Drive up the road', 'upper', 19)),
  ),
  // Castile
  patrol(
    take('Reach the old works', 'orchard'),
    carry('Bring out the refugees', 'orchard', ['civilians', 'civilians', 'wounded'], 'rear', 'line'),
  ),
  operation(
    'defence',
    patrol(
      effect(link('Light both escape routes', 'west', 'east'), 'lamp'),
      carry('Escort the hospital staff', 'upper', rescue, 'rear', 'west'),
    ),
  ),
  ambush('Cut the marching column', 'right', 7),
  patrol(
    link('Hold the farm entrances', 'west', 'east'),
    carts('Cover seven retreating carts', ['west', 'east'], 7),
  ),
  operation(
    'defence',
    patrol(
      link('Hold both outer works', 'west', 'east', 26),
      second(stand('Defend the castle gate', 'line', 28)),
    ),
  ),
  patrol(
    stand('Guard the flooded ford', 'ford'),
    pull('Right the kitchen wagon', 'ford'),
    carts('Extract the kitchen', 'ford', 1),
  ),
  operation(
    'camp',
    patrol(
      carry('Escort replacements to the depot', 'upper', detachment, 'rear', 'line'),
      second(stand('Guard the infirmary road', 'seat', 24)),
      second(link('Defend both depot gates', 'west', 'east', 23), 3),
    ),
  ),
  operation(
    'withdrawal',
    patrol(
      pull('Free the eagle and surgeons', 'line'),
      carry('Escort them out of the train', 'line', ['relic', ...rescue], 'rear', 'west'),
    ),
  ),
  // The same operational orders follow the regiment on both 1812 routes.
  ...russianOrders,
  // Saxony
  operation(
    'wings',
    patrol(
      link('Occupy the two villages', 'west', 'east', 20),
      link('Hold the connecting road', 'west', 'upper', 16),
    ),
  ),
  patrol(
    take('Climb both ridges', 'west', 'crest'),
    second(carry('Watch the lower crossing', 'left', ['flag', 'foot', 'foot'], 'right', 'line')),
  ),
  operation(
    'defence',
    patrol(
      link('Seal both districts', 'west', 'east'),
      effect(second(stand('Secure the rear parade', 'reserve')), 'dusk'),
    ),
  ),
  patrol(
    carry('Escape the corridor', 'upper', detachment, 'rear', 'orchard'),
    back('Gather the broken column'),
  ),
  ambush('Block the Elbe road', 'left', 5),
  operation(
    'relief',
    choose(
      [
        ['west', 'Left division'],
        ['line', 'Centre'],
        ['east', 'Right division'],
      ],
      stand('Take the shared front', 'seat', 18),
      second(relieve('Release the mobile reserve')),
    ),
  ),
  patrol(
    { action: 'accord', name: 'Negotiate a corridor', at: ['road'], seconds: 6 },
    effect(carry('Escort the doubtful ally', 'road', ['foot', 'wounded', 'flag'], 'rear'), 'dusk'),
  ),
  operation(
    'withdrawal',
    choose(
      [
        ['ford', 'West bridge'],
        ['bridge', 'East bridge'],
      ],
      carry('Empty the chosen gate', 'far', ['foot', 'flag', 'foot'], 'rear', 'seat'),
      second(carry('Extract the bridge crew', 'seat', ['sappers'])),
    ),
  ),
  patrol(
    take('Cut a path through the trees', 'upper', 'orchard'),
    carts('Bend the wagon park around', 'right', 4, 'rear', 'orchard'),
  ),
  // Pyrenees
  patrol(
    relieve('Relieve the hospice', 'crest'),
    carry('Evacuate over the saddle', 'crest', rescue, 'rear', 'west'),
  ),
  operation(
    'withdrawal',
    patrol(
      stand('Delay on the first shoulder', 'upper', 10),
      back('Withdraw to the second', 'west'),
      second(carry('Save the valley colours', 'left', ['foot', 'flag'], 'rear', 'west')),
    ),
  ),
  patrol(
    stand('Open the cliff road', 'left'),
    carry('Carry the colours to safety', 'left', ['flag', 'wounded', 'wounded'], 'east', 'line'),
  ),
  patrol(
    { ...take('Keep two hill forts', 'orchard', 'crest', 'gate'), choice: true },
    second(carry('Cover the hill garrisons', 'seat', ['foot', 'wounded', 'flag'])),
  ),
  operation(
    'wings',
    patrol(link('Join both river posts', 'west', 'east', 15), stand('Hold the junction', 'line', 25)),
  ),
  patrol(
    back('Retire to the vineyard', 'orchard'),
    carts('Extract the queued wagons', 'orchard', 4, 'rear', 'line'),
    second(back('Take the second line')),
  ),
  patrol(
    stand('Hold the armistice hill', 'crest', 20),
    second({ action: 'accord', name: 'Sound the ceasefire', at: ['line'], seconds: 6 }),
  ),
  // France
  patrol(
    take('Recover the château signal', 'crest'),
    carry('Save the school hospital', 'crest', rescue, 'left', 'orchard'),
  ),
  operation(
    'relief',
    patrol(
      link('Connect the snowbound villages', 'west', 'east', 16),
      second(relieve('Bolster the exposed side')),
    ),
  ),
  patrol(
    stand('Keep the causeway open', 'line'),
    carry('Bring both battalions together', ['left', 'right'], ['foot', 'foot'], 'line'),
  ),
  patrol(
    stand('Hold for the recruits', 'road'),
    carry('Guide in three companies', 'rear', detachment, 'road'),
    second(relieve('Call the Guard', 'reserve'), 3),
  ),
  patrol(
    link('Keep the confluence', 'ford', 'span'),
    carry('Bring over the workers', 'far', ['sappers', 'sappers'], 'rear', 'span'),
  ),
  operation(
    'heights',
    patrol(
      effect(take('Light the approaches', 'orchard', 'gate'), 'lamp'),
      stand('Raise the flag on Laon', 'crest', 32),
    ),
  ),
  patrol(
    carry('Cover fleeing families', 'upper', ['civilians', 'civilians', 'train'], 'rear', 'line'),
    effect(second(back('Contract the perimeter', 'line')), 'dusk'),
  ),
  patrol(
    link('Guard the two boulevards', 'west', 'east'),
    second({ action: 'accord', name: 'Ring the ceasefire', at: ['line'], seconds: 7 }),
    carry('Watch the final evacuation', 'line', ['wounded', 'civilians', 'foot']),
  ),
  // Belgium and the Loire
  choose(
    [
      ['west', 'Left road'],
      ['east', 'Right road'],
    ],
    carry('Escort three marching columns', 'rear', detachment, 'upper', 'seat'),
    second(stand('Secure the crossroads', 'upper')),
  ),
  operation(
    'wings',
    patrol(
      take('Clear the two farm lanes', 'west', 'east'),
      link('Hold farm and crossroads', 'west', 'upper', 24),
    ),
  ),
  operation(
    'withdrawal',
    patrol(
      stand('Watch the medical teams', 'east'),
      carry('Extract them along the lane', 'gate', rescue, 'rear', 'east'),
    ),
  ),
  choose(
    [
      ['west', 'Sheltered billets'],
      ['east', 'Dry storehouse'],
    ],
    take('Occupy the chosen shelter', 'seat'),
    carry('Reform the wet column', 'upper', detachment, 'seat'),
  ),
  operation(
    'relief',
    patrol(
      link('Contest both crossings', 'ford', 'bridge'),
      second(carry('Recover the courier', 'far', ['guides'], 'rear', 'span')),
    ),
  ),
  {
    engagement: 'ridge',
    victory: true,
    posts: waterlooPosts,
    path: [
      {...take('Carry the chosen outpost','seat'), seconds:10, brief:'Take the farm you chose. The other sectors have supporting troops. Cannon fire and torches can clear the windows.'},
      {...take('Break the centre','road'), labels:['Mont-Saint-Jean'], seconds:12, brief:'Push past the farms and take the crest where the Brussels road cuts the line. The Guard can rally one of your three sectors.'},
      {...link('Hold the ridge and the eastern road','road','gate',35), labels:['Mont-Saint-Jean','Plancenoit'], brief:'Leave infantry on the ridge. Keep a second force on the road through Plancenoit to stop the Prussians turning your flank.'},
    ],
  },
  patrol(
    link('Hold the last ferry roads', 'west', 'east'),
    carry(
      'Escort the last of the army',
      ['west', 'east'],
      ['wounded', 'civilians', 'flag', 'civilians', 'wounded', 'register', 'relic'],
    ),
    second({ action: 'bell', name: 'Ring the final bell', at: ['rear'], seconds: 5 }, 4),
  ),
  // The Netherlands · 1794–95
  operation(
    'assault',
    patrol(
      take('Open the lock road', 'orchard', 'west'),
      carry('Bring out the lock keepers', 'orchard', ['guides', 'civilians'], 'rear', 'west'),
    ),
  ),
  operation(
    'wings',
    choose(
      [
        ['west', 'West gate'],
        ['east', 'East gate'],
      ],
      link('Join the city gates', 'west', 'east', 9),
      second(carry('Empty the infirmary', 'line', rescue)),
    ),
  ),
  patrol(
    stand('Keep the ferry stairs', 'span', 12),
    carry('Pass the pontoon party', 'far', ['sappers', 'sappers', 'train'], 'road', 'bridge'),
  ),
  patrol(pull('Recover the grain loads', 'west', 'east'), carts('Run the dike road', ['west', 'east'], 2)),
  {
    victory:true,engagement:'soundings',
    posts:[['west','West shelf'],['east','East shelf']],
    path:[
      {...take('Mark the dry shelf','seat'),seconds:6,brief:'Choose a route between the ice sheets. Reach the first stake before the battery ranges in.'},
      {...take('Sound the far channel','upper'),seconds:8,labels:['Tuil'],papers:'Survey book',brief:'Keep a company at the Tuil dyke to record the route. Artillery can shatter the ice.'},
      {...back('Bring the survey book back','rear',5),labels:['Zaltbommel']},
    ]
  },
  {
    victory:true,engagement:'parley',
    posts:[['west','Snelheid'],['east','Dolfijn']],
    path:[
      {...stand('Keep the sea lock open','line',7),labels:['Sea lock'],brief:'The crews will stay aboard under Dutch colours. Cover the gate against the pickets on shore.'},
      {...take('Collect the signed register','seat'),seconds:6,commit:true,papers:'Port register',brief:'Send a company onto the ice and halt beside the chosen ship. A mounted party can make the trip quickly.'},
      {...back('Return to the repair yard','rear',6),labels:['Nieuwe Werk']},
    ]
  },
  // Malta · 1798
  {
    engagement:'landing',victory:true,
    path:[
      {...take('Cover the two beaches','west','east'),labels:['South beach','Village landing'],seconds:9,brief:'Hold the two landing places in either order. Your chosen infantry companies are coming from the transports.'},
      {...take('Get past the headland','gate','line'),labels:['St Lucian','Village road'],choice:true,seconds:8,brief:'Silence the signal gun outside the tower to delay their reserves or take the shorter road through the village.'},
      {...stand('Open the way to Żejtun','upper',21),labels:['Inland road']},
    ],
  },
  {
    engagement:'standards',victory:true,
    path:[
      {...take('Clear the northern batteries','gate','orchard'),seconds:7,labels:['St Paul’s','Mellieħa']},
      {...stand('Collect three captured standards','crest',6),commit:true,papers:'Maltese standards',labels:['Ridge road'],brief:'Halt one company here to collect the three standards. It must take them back to the boats.'},
      {...back('Return the standards to the boats','rear',5),labels:['Embarkation']},
    ],
  },
  {
    engagement:'beacons',victory:true,
    path:[
      {...take('Cut off an inlet battery','west','orchard'),choice:true,seconds:7,labels:['Qalet Marku','Madliena inlet'],brief:'Take either battery. Send another company ahead to the Naxxar road on the right to cut the retreat.'},
      {...stand('Break through the trench','crest',11),labels:['Naxxar trench']},
      {...link('Hold the summit and the captured battery','upper','seat',14),labels:['Signal post','Battery']},
    ],
  },
  {
    engagement:'council',victory:true,
    posts:[['east','Main Gate'],['orchard','Greeks’ Gate']],
    path:[
      {action:'accord',name:'Meet the city council',at:['seat'],commit:true,seconds:6,brief:'Halt a company before the gate. Both sides will hold their fire until the talks end.'},
      {...stand('Post a guard in the cathedral square','upper',12),commit:true,labels:['St Paul’s Square'],papers:'City keys',brief:'Halt a company by the cathedral to receive the keys and leave a guard.'},
      {...back('Bring the keys to the delegation','line',5),labels:['Rabat']},
    ],
  },
  {
    engagement:'island',victory:true,
    path:[
      {...stand('Gain the island end of the causeway','line',9),labels:['Causeway']},
      {...take('Turn the outer work','west','east'),choice:true,seconds:7,labels:['Sliema Creek','Lazaretto'],brief:'Take either flank. Send a fresh company to cover the crossing when the garrison comes out.'},
      {...link('Cut off the fort','gate','line',16),labels:['Land gate','Causeway']},
    ],
  },
  {
    engagement:'capitulation',victory:true,
    path:[
      {...link('Secure both cistern roads','orchard','gate',10),labels:['West cistern','East cistern']},
      {...carts('Bring water to Floriana','rear',3,'line','road'),brief:'Stay with the water train as it comes up the central street under the arches.'},
      {action:'accord',name:'Meet the harbour delegation',at:['crest'],seconds:6,labels:['City Gate']},
    ],
  },
  // Ireland · 1798
  operation(
    'withdrawal',
    patrol(
      pull('Free the stranded launch', 'gate'),
      carts('Bring up the baggage', 'gate', 2, 'rear', 'east'),
    ),
  ),
  patrol(
    stand('Keep the stone bridge', 'span'),
    second(carry('Welcome the volunteers', 'far', ['foot', 'foot', 'flag'], 'rear', 'span')),
  ),
  ambush('Intercept the pass convoy', 'right', 4),
  operation(
    'relief',
    choose(
      [
        ['west', 'Market road'],
        ['line', 'Market square'],
      ],
      effect(stand('Show the colours at market', 'seat'), 'colours'),
      second(relieve('Receive the new companies', 'ally')),
    ),
  ),
  patrol(
    link('Trace the path through the ash', 'west', 'line'),
    carry('Clear the wooded road', 'orchard', rescue, 'rear', 'west'),
  ),
  patrol(
    stand('Hold the dry causeway', 'line', 15),
    carry('Save the muster book', ['east', 'west'], ['register', 'wounded', 'register', 'flag']),
    second(back('Reform by the bog road'), 3),
  ),
  // Ionian Islands · 1798–99
  patrol(
    take('Gather the harbour guard', 'west', 'orchard'),
    carry('Bring off the mail', 'orchard', ['register', 'foot', 'foot'], 'rear', 'west'),
  ),
  operation(
    'heights',
    patrol(
      effect(take('Light the two signals', 'orchard', 'gate'), 'lamp'),
      stand('Hold the lookout', 'crest', 25),
    ),
  ),
  operation(
    'assault',
    patrol(
      pull('Unblock the salt road', 'gate', 'east'),
      carts('Salvage the fort stores', 'gate', 3, 'rear', 'east'),
    ),
  ),
  patrol(
    stand('Hold the convent gate', 'east', 12),
    carry('Escort the families', 'gate', ['civilians', 'civilians', 'wounded'], 'rear', 'east'),
  ),
  patrol(
    effect(take('Look for the island flag', 'orchard', 'gate'), 'colours'),
    carry('Cover the last boat', 'line', ['flag', 'wounded', 'wounded']),
  ),
  operation(
    'defence',
    choose(
      [
        ['west', 'New Fort'],
        ['east', 'Old Fort'],
      ],
      link('Keep the forts in touch', 'west', 'east', 13),
      carry('Empty the hospitals', ['west', 'east'], ['wounded', 'wounded', 'register', 'wounded', 'relic']),
      second(back('Call the harbour roll'), 3),
    ),
  ),
  // Kingdom of Naples · 1806
  patrol(
    link('Secure the river posts', 'ford', 'span', 9),
    carts('Bring the train over', 'far', 3, 'rear', 'span'),
  ),
  raid('Seize the royal colours', 'orchard', 'east'),
  operation(
    'assault',
    patrol(
      effect(pull('Clear the ruined arch', 'gate'), 'debris'),
      carry('Escort the masons', 'line', ['sappers', 'sappers', 'guides'], 'east'),
    ),
  ),
  ambush('Cut the mountain road', 'left', 6),
  patrol(
    link('Mark a dry path', 'line', 'east'),
    carry('Clear the sick carts', 'east', ['wounded', 'train', 'wounded', 'train']),
  ),
  operation(
    'relief',
    choose(
      [
        ['west', 'Olive road'],
        ['east', 'River road'],
      ],
      stand('Keep the signal visible', 'seat', 16),
      second(relieve('Reach the missing wing')),
      effect(second(back('Assemble at the olive press'), 3), 'dusk'),
    ),
  ),
  // Dalmatia · 1809
  patrol(
    take('Find the guides', 'west', 'ford'),
    carry('Escort the timber crew', 'far', ['guides', 'sappers', 'sappers'], 'rear', 'ford'),
  ),
  operation(
    'wings',
    patrol(
      link('Close both defiles', 'west', 'east', 13),
      stand('Meet at the head of the pass', 'upper', 21),
    ),
  ),
  operation(
    'heights',
    patrol(
      stand('Take the high ground', 'crest', 20),
      effect(link('Keep the summit lit', 'crest', 'gate', 18), 'lamp'),
    ),
  ),
  patrol(
    take('Search both clearings', 'orchard', 'gate'),
    carry('Return the courier’s case', 'orchard', ['register', 'guides', 'wounded'], 'rear', 'west'),
  ),
  operation(
    'relief',
    patrol(
      stock('Bring food to market', 'west', 'line'),
      second(carry('Clear the hospital road', 'gate', rescue, 'rear', 'east')),
    ),
  ),
  patrol(
    stand('Watch the summit road', 'crest', 16),
    carry('Pass the train and eagle', 'line', ['train', 'train', 'wounded', 'relic', 'train']),
    second(back('Muster beyond the pass'), 3),
  ),
  // The restored Empire · a separate ending after victory at Waterloo.
  patrol(
    effect(carry('Present the imperial eagle', 'rear', ['flag', 'relic', 'foot'], 'line'), 'colours'),
    second(link('Secure both garden gates', 'west', 'east', 14)),
    effect(second(stand('Hold the palace square', 'line', 18), 4), 'lamp'),
  ),
];
// Use stable atlas IDs across the regional and continental itineraries.
function holdout(first: string, last: string, seconds: number) {
  return operation('holdout', patrol(stand(first, 'line', seconds), stand(last, 'road', seconds + 15)));
}
function sectors(first: string, last: string) {
  return operation('sectors', patrol({ ...take(first, 'west', 'east'), seconds: 8 },
    { ...take(last, 'upper'), seconds: 12 }));
}
book[13] = holdout('Defend the Rivoli plateau', 'Cover the road to Verona', 120);
book[59] = operation('holdout',patrol(
  {...stand('Defend the churchyard','line',180),labels:['Churchyard'],brief:'Hold the cemetery through the squalls. Keep horsemen ready to break the grenadiers or ride down the guns.'},
  {...stand('Keep the road out of Eylau open','road',195),labels:['Western road'],brief:'Pull back to the road as Prussian reserves join the fighting. Time only counts while the post is yours.'},
));
book[81] = holdout('Hold the centre at Eckmühl', 'Defend the road junction', 150);
book[126] = holdout('Hold the forward line at the Nive', 'Protect the withdrawal road', 135);
book[44] = sectors('Take both approaches to Elchingen', 'Secure the upper road');
book[51] = operation('sectors',patrol(
  {...take('Take the approaches to the Dornberg','west','east'), seconds:8,labels:['Lützeroda road','Closewitz'],brief:'Take the two approaches in either order. Send a supporting regiment through the woods or against the scattered Prussian left.'},
  {...take('Break the line at Vierzehnheiligen','upper'),seconds:12,labels:['Village road'],brief:'Bring up the guns and occupy the village before the reserve forms across the road.'},
));
book[113] = sectors('Take the outposts at Lützen', 'Seize the reinforcement route');

export const docket = (c: Campaign) =>
  c.route?.grand && !c.route.custom
    ? itinerary(c).dispatchAt(stageDay(c)).mapId
    : (c.route?.custom ? 1000 : russianStart) + stageDay(c) - 1;
// The player's detachment can take one of two simultaneous assignments.
// The rest of the army handles the other. Both rejoin the historical itinerary.
const secondDuty: Partial<Record<number, DispatchOrders>> = {
  1: ambush('Stop the supply wagons below the ridge', 'left', 6),
  146: raid('Seize the colours at the eastern gate', 'gate', 'west'),
  8: operation(
    'wings',
    patrol(link('Join the two hill roads', 'west', 'east'), stand('Rally on the high road', 'upper', 18)),
  ),
  17: ambush('Intercept the baggage train', 'right', 6),
  26: raid('Take the colours by the orchards', 'orchard', 'east'),
  157: operation(
    'heights',
    patrol(take('Secure the western slope', 'orchard'), stand('Hold the crest', 'crest', 22)),
  ),
  43: raid('Recover the colours at the crossing', 'gate', 'rear'),
  50: ambush('Cut off the retreating column', 'left', 7),
  61: operation(
    'wings',
    patrol(link('Cover the two outposts', 'west', 'east', 13), stand('Hold the junction', 'upper', 16)),
  ),
  68: raid('Capture the standard in the grove', 'orchard', 'west'),
  75: operation(
    'assault',
    patrol(take('Take the outer gate', 'gate'), stand('Hold the inner square', 'upper', 22)),
  ),
  82: ambush('Block the wagons on the eastern road', 'right', 7),
  96: raid('Bring down the guard colours', 'gate', 'east'),
  102: ambush('Seize a supply column before the frost', 'left', 6),
  114: operation(
    'wings',
    patrol(link('Secure both flanks', 'west', 'east', 12), stand('Join on the plateau', 'upper', 19)),
  ),
  124: raid('Take the standard at the breach', 'gate', 'rear'),
  132: ambush('Surprise the enemy baggage', 'right', 6),
};
export function alternateDuty(c: Campaign) {
  if (!c.route || c.route.replay || c.route.custom || c.night > campaignLength(c)) return;
  return secondDuty[docket(c)];
}
const lastStand:DispatchOrders={path:[]};
export const orderBook = (c: Campaign) =>
  c.route?.survival ? lastStand : c.route?.custom
    ? stageOf(c)?.orders
    : c.route && stageDay(c) <= campaignLength(c)
      ? (c.route.alternate === c.night && alternateDuty(c)) || book[docket(c)]
      : undefined;
export const historicalOrders = allFields.map((f) => book[f.id]);

export function canLeaveOnOrders({ victory, engagement }: DispatchOrders) {
  return !!victory || engagement === 'holdout' || engagement === 'sectors' ||
    engagement === 'withdrawal' || engagement === 'breakout' || engagement === 'colours' || engagement === 'ambush';
}

export function ordersBrief(id: number, current?: Campaign) {
  const { engagement, path } =
    (current && id === docket(current) && orderBook(current)) || historicalOrders[id];
  return (engagement ? engagements[engagement][0] + ' · ' : '') + path.map((p) => p.name).join(' → ');
}
