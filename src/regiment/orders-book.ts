import { passage } from './passage';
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
  name: string;
  at: Station[];
  seconds: number;
  wave?: number;
  loads?: Load[];
  to?: Station;
  via?: Station;
  choice?: boolean;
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
export type DispatchOrders = { path: Instruction[]; posts?: Posting[] };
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
const book: DispatchOrders[] = [
  // First Coalition
  patrol(stand('Hold the mill approach', 'line', 10), second(stand('Keep the crest', 'crest', 16))),
  patrol(
    { ...take('Take two hill posts', 'west', 'crest', 'east'), choice: true },
    second(relieve('Relieve the sister battalion')),
  ),
  patrol(
    take('Rally the farm pickets', 'west', 'east'),
    carry('Cover three companies', ['west', 'east', 'line'], detachment),
  ),
  patrol(
    pull('Free the dispatch wagon', 'orchard'),
    carts('Lead it out of the polder', 'orchard', 1, 'rear', 'west'),
  ),
  patrol(
    take('Search the clearings', 'orchard', 'upper', 'gate'),
    second(stand('Keep the wood road', 'road')),
  ),
  patrol(
    relieve('Reinforce the centre', 'line'),
    effect(second(stand('Protect the balloon crew', 'crest', 19)), 'balloon'),
  ),
  // Italy
  patrol(take('Seize the saddle', 'upper'), second(link('Close the two ravines', 'west', 'east'))),
  patrol(take('Regroup the pickets', 'west', 'road'), second(stand('Retake the churchyard', 'upper'))),
  patrol(
    stand('Clear the orchard road', 'orchard', 8),
    carts('Cover the grain train', 'orchard', 3, 'rear', 'west'),
  ),
  patrol(
    carry('Escort two engineer parties', 'line', ['sappers', 'sappers'], 'far', 'span'),
    effect(second(stand('Keep the alley clear', 'gate', 15)), 'debris'),
  ),
  choose(
    [
      ['line', 'Short line'],
      ['orchard', 'Far orchard'],
    ],
    stand('Keep the chosen ground', 'seat', 18),
    second(carry('Cover the relief column', 'left', ['foot', 'flag', 'foot'], 'right', 'line')),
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
  patrol(
    stand('Defend the plateau', 'crest', 20),
    take('Raise the two flank signals', 'west', 'east'),
    second(stand('Deny the last approach', 'crest'), 3),
  ),
  patrol(
    link('Guard both hospital exits', 'west', 'east'),
    carry('Evacuate the wards', ['west', 'east'], [...rescue, ...rescue]),
    second(relieve('Receive the relief column', 'line')),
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
  patrol(
    take('Enter the tree line', 'crest', 'upper'),
    second(relieve('Hold for the next division', 'orchard')),
  ),
  choose(
    [
      ['west', 'Wide track'],
      ['east', 'Forest trail'],
    ],
    pull('Clear the windfall', 'seat'),
    carts('Guide twelve wagons', 'upper', 12, 'rear', 'seat'),
  ),
  patrol(
    effect(take('Signal from the abbey', 'crest'), 'colours'),
    second(relieve('Join the column below', 'line')),
  ),
  patrol(
    stand('Wait for the first bell', 'upper', 9),
    back('Fall back to the hamlet', 'road'),
    second(carts('Extract the staff wagon', 'road', 1)),
  ),
  patrol(
    take('Find the hill guides', 'crest'),
    carry('Bring back the lost battalion', 'upper', detachment, 'rear', 'orchard'),
  ),
  patrol(link('Guard the farm exits', 'west', 'east', 14), second(relieve('Shore up the broken flank'), 3)),
  patrol(
    take('Release the bridgehead', 'crest'),
    carry('Cover both bridges', ['west', 'east'], ['wounded', 'train', 'foot', 'flag']),
    back('Withdraw the rear guard'),
  ),
  // Egypt
  patrol(
    take('Capture the cistern', 'west'),
    carry('Receive four boatloads', ['left', 'right'], [...detachment, 'foot'], 'line'),
  ),
  patrol(
    stand('Secure the landing', 'orchard'),
    carts('Escort the Nile flotilla', 'orchard', 4, 'right', 'gate'),
  ),
  patrol(
    link('Hold the intervals', 'west', 'east', 16),
    effect(second(carry('Guide the dust-bound courier', 'left', ['guides'], 'right', 'line')), 'fog'),
  ),
  patrol(
    take('Secure the well', 'gate'),
    carry('Move the hospital', 'gate', [...rescue, 'train'], 'left', 'line'),
  ),
  patrol(
    relieve('Reach the isolated square', 'crest'),
    carry('Lead out the wounded', 'crest', rescue, 'rear', 'road'),
  ),
  patrol(
    pull('Release the siege teams', 'orchard', 'gate'),
    carts('Pull the train to shore', ['orchard', 'gate'], 4),
    back('Reach the last boat'),
  ),
  patrol(take('Take the shore camps', 'left', 'right'), second(stand('Keep the dividing ridge', 'crest'))),
  patrol(
    stand('Open the ruins', 'line', 8),
    carry('Escort three messengers', 'right', ['guides', 'guides', 'guides'], 'left', 'line'),
  ),
  choose(
    [
      ['west', 'Patients first'],
      ['line', 'Colours first'],
      ['east', 'Baggage first'],
    ],
    stand('Secure the chosen quay', 'seat', 8),
    carry('Cover the embarkation', 'seat', ['wounded', 'flag', 'train'], 'rear'),
  ),
  // Alps and Italy
  patrol(
    pull('Unhook the field kitchens', 'west', 'road', 'east'),
    carts('Take the kitchens downhill', ['west', 'road', 'east'], 3),
  ),
  patrol(
    stand('Hold the ferry meadow', 'span', 12),
    second(carry('Cover the crossing', 'far', ['foot', 'foot', 'flag', 'foot'], 'rear', 'span')),
  ),
  choose(
    [
      ['west', 'Hospice'],
      ['east', 'High pass'],
    ],
    take('Open the snow track', 'upper', 'seat'),
    carts('Escort the sledges', 'upper', 4, 'rear', 'seat'),
  ),
  patrol(
    link('Hold the town and cliff track', 'west', 'gate'),
    carts('Thread the baggage train', 'upper', 6, 'rear', 'gate'),
  ),
  patrol(
    take('Enter the courtyards', 'orchard', 'gate'),
    second(stock('Restock both depots', 'orchard', 'gate')),
  ),
  patrol(
    link('Guard the vineyard lanes', 'west', 'east'),
    second(carry('Welcome reinforcements', 'rear', detachment, 'crest')),
  ),
  patrol(
    stand('Delay at the marker', 'crest', 9),
    back('Retire by the farms', 'line'),
    second(take('Retake the road marker', 'crest'), 3),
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
  patrol(
    take('Climb the abbey steps', 'west', 'orchard', 'upper'),
    second(stand('Hold the terrace', 'crest')),
  ),
  patrol(
    link('Hold the city gates', 'west', 'east', 15),
    effect(second(stand('Receive the prisoners', 'reserve', 10)), 'reserve'),
  ),
  patrol(
    take('Clear the post road', 'orchard', 'gate'),
    effect(second(stand('Keep the way lit', 'road')), 'fire'),
  ),
  patrol(
    take('Reach both detachments', 'west', 'east'),
    carry('Reunite at the crossroads', ['west', 'east'], ['foot', 'foot'], 'road'),
  ),
  choose(
    [
      ['crest', 'Pratzen heights'],
      ['east', 'Lake village'],
    ],
    effect(stand('Hold through the fog', 'seat', 20), 'fog'),
    second(relieve('Stop the flank collapsing')),
  ),
  // Prussia
  patrol(
    take('Find the forest guides', 'orchard'),
    carry('Lead in the advance guard', 'orchard', ['guides', 'flag', 'foot'], 'rear', 'road'),
  ),
  patrol(
    stand('Take the river shelf', 'east'),
    carry('Cover three battalions', 'upper', detachment, 'right', 'east'),
  ),
  patrol(
    stand('Open the western ascent', 'left'),
    second(link('Keep the farm crossings', 'west', 'east', 15)),
  ),
  patrol(
    effect(stand('Hold the centre in fog', 'line', 19), 'fog'),
    second(carry('Meet the late brigades', ['left', 'right'], ['flag', 'foot', 'flag', 'foot'], 'line')),
  ),
  patrol(
    take('Restore the column', 'orchard', 'gate'),
    carry('Wait for the last stretcher', 'gate', rescue, 'rear', 'east'),
    back('Close the gate behind you', 'east'),
  ),
  patrol(
    take('Post three city guards', 'orchard', 'crest', 'gate'),
    second(stand('Hold the boulevard', 'line')),
  ),
  patrol(
    pull('Recover the dock registry', 'west'),
    carry('Guide the clerks to the quay', 'west', ['register', 'train', 'foot'], 'right', 'road'),
  ),
  // Poland
  patrol(
    take('Claim the lodgings', 'gate'),
    second(carry('Guide the ambulances', 'rear', ['train', 'wounded', 'train'], 'gate')),
  ),
  patrol(
    stand('Mark a dry route', 'crest'),
    carts('Lead the train off the flats', 'left', 5, 'rear', 'crest'),
  ),
  patrol(
    effect(take('Sound the assembly', 'west', 'east', 'upper'), 'musician'),
    second(stand('Rally at the fires', 'line')),
  ),
  patrol(
    link('Guard cemetery and village', 'crest', 'east', 15),
    effect(second(relieve('Restore the missing wing')), 'fog'),
  ),
  patrol(
    take('Find the skirmishers', 'orchard', 'upper'),
    second(carry('Follow the second bell', 'upper', ['guides', 'foot', 'foot'], 'east', 'gate')),
  ),
  patrol(
    stand('Cover the earthworks', 'east'),
    carry('Move the field hospital', 'east', rescue, 'west', 'line'),
    second(stand('Close the breach', 'line'), 3),
  ),
  patrol(
    relieve('Reach the advance guard', 'gate'),
    second(link('Open the relief corridor', 'line', 'east')),
  ),
  // Portugal
  patrol(
    take('Mark the mountain road', 'upper', 'road'),
    carry('Beat the storm to town', 'upper', ['train', 'foot', 'train', 'foot'], 'rear', 'road'),
  ),
  choose(
    [
      ['west', 'Flour depot'],
      ['east', 'Horse lines'],
    ],
    take('Enter the high depot', 'crest'),
    pull('Salvage the broken wagon', 'seat'),
  ),
  patrol(
    take('Gather both detachments', 'orchard', 'gate'),
    carry('Escort them to the ships', ['orchard', 'gate'], ['foot', 'foot', 'flag', 'flag'], 'rear'),
  ),
  patrol(
    stand('Delay on the outer ridge', 'crest'),
    carry('Escort the colours', 'crest', ['flag'], 'rear', 'west'),
    back('Fall back to the notch', 'west'),
  ),
  patrol(
    link('Reconnect over the ravine', 'west', 'east'),
    carry('Keep the mill road free', 'upper', rescue, 'rear', 'line'),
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
  patrol(
    take('Find the watering point', 'line'),
    carry('Bring in the stragglers', 'left', detachment, 'line'),
    back('Escape the closing line'),
  ),
  patrol(
    effect(stand('Raise colours on the ridge', 'crest'), 'colours'),
    second(carry('Cover the allied crossing', 'left', detachment, 'right', 'crest')),
  ),
  patrol(
    take('Clear four mountain bends', 'west', 'orchard', 'upper', 'gate'),
    second(stand('Wait for the returning column', 'east')),
  ),
  patrol(
    carry('Deliver terms to the gate', 'rear', ['register'], 'upper', 'line'),
    stand('Protect the delegation', 'upper', 13),
  ),
  patrol(
    pull('Open the ruined courtyard', 'orchard'),
    effect(
      carry(
        'Lead out civilians and wounded',
        'orchard',
        ['civilians', 'wounded', 'civilians', 'wounded'],
        'rear',
        'gate',
      ),
      'debris',
    ),
  ),
  patrol(
    stand('Guard the interval', 'line'),
    second(carry('Watch the grassland march', 'left', detachment, 'right', 'road')),
  ),
  patrol(
    take('Join the moving line', 'west', 'line', 'east'),
    second(relieve('Fill the long interval', 'right')),
  ),
  // Austria
  patrol(
    stand('Defend the wooded summit', 'crest', 14),
    carry('Cover the isolated brigade', 'upper', detachment, 'rear', 'orchard'),
  ),
  patrol(
    effect(link('Signal between estates', 'orchard', 'gate'), 'colours'),
    second(stand('Keep the hop road', 'line')),
  ),
  patrol(
    pull('Clear the wagon park', 'span'),
    effect(carry('Cross the river gate', 'line', ['train', 'train', 'sappers'], 'far', 'span'), 'fire'),
  ),
  patrol(
    take('Climb to the villages', 'west', 'crest', 'gate'),
    second(relieve('Hold the signal ridge', 'crest')),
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
  patrol(
    pull('Clear the island camp', 'orchard'),
    carry('Guide three work parties', 'rear', ['sappers', 'sappers', 'sappers'], 'orchard', 'line'),
    second(relieve('Wake the reserve', 'reserve')),
  ),
  patrol(
    link('Close the corps intervals', 'west', 'east', 12),
    second(take('Pass through the openings', 'left', 'right')),
  ),
  // The Lines
  patrol(
    link('Hold both engineer camps', 'west', 'east'),
    second(carry('Recover the crossing crew', 'upper', ['sappers', 'sappers'], 'rear', 'line')),
  ),
  patrol(
    stand('Guard the relief road', 'road'),
    effect(second(relieve('Close the star fort gap', 'east')), 'debris'),
  ),
  patrol(
    take('Scout the chapel', 'orchard'),
    carry('Bring the lead unit home', 'upper', ['flag', 'foot'], 'rear', 'orchard'),
  ),
  patrol(
    take('Survey the heights', 'orchard', 'crest', 'gate'),
    carry('Deliver the survey', 'gate', ['guides', 'register']),
  ),
  patrol(
    stock('Feed the winter kitchens', 'west', 'east'),
    second(stand('Cover the hungry column', 'crest')),
  ),
  patrol(
    back('Retire street by street', 'road'),
    carts('Withdraw the ambulances', 'upper', 2, 'rear', 'west'),
    back('Cross with the rear guard'),
  ),
  patrol(stand('Keep a village foothold', 'west'), second(link('Hold plain and village', 'west', 'right'))),
  // Castile
  patrol(
    take('Reach the old works', 'orchard'),
    carry('Bring out the refugees', 'orchard', ['civilians', 'civilians', 'wounded'], 'rear', 'line'),
  ),
  patrol(
    effect(link('Light both escape routes', 'west', 'east'), 'lamp'),
    carry('Escort the hospital staff', 'upper', rescue, 'rear', 'west'),
  ),
  patrol(relieve('Reach the separated wing', 'left'), second(link('Bridge the interval', 'orchard', 'gate'))),
  patrol(
    link('Hold the farm entrances', 'west', 'east'),
    carts('Cover seven retreating carts', ['west', 'east'], 7),
  ),
  patrol(
    stand('Hold the outer courtyard', 'upper', 9),
    back('Regroup in the second yard', 'crest'),
    second(relieve('Meet relief in the inner yard', 'line')),
  ),
  patrol(
    stand('Guard the flooded ford', 'ford'),
    pull('Right the kitchen wagon', 'ford'),
    carts('Extract the kitchen', 'ford', 1),
  ),
  patrol(
    carry('Bring in replacement troops', 'upper', detachment, 'line'),
    second(carry('Clear the sick ward', 'line', rescue)),
  ),
  patrol(
    pull('Free the eagle and surgeons', 'line'),
    carry('Escort them out of the train', 'line', ['relic', ...rescue], 'rear', 'west'),
  ),
  // The Russian campaign shares these orders on its smaller fields.
  patrol(
    stand('Open the cathedral road', 'line'),
    carts('Cover the wagon descent', 'far', 4, 'rear', 'span'),
  ),
  patrol(
    pull('Free the sunken flour carts', 'orchard', 'gate'),
    carts('Return them to the mill', ['orchard', 'gate'], 4, 'line'),
  ),
  choose(
    [
      ['west', 'West post'],
      ['line', 'Post road'],
      ['east', 'East post'],
    ],
    link('Keep both forts linked', 'west', 'east'),
    second(carry('Guide the reserve in', 'rear', detachment, 'seat')),
  ),
  patrol(
    { ...take('Protect a forward work', 'west', 'east'), choice: true },
    second(carry('Recover the drummer', 'drum', ['drummer'], 'line')),
    { action: 'accord', name: 'Decide the Russian truce', at: ['line'], seconds: 5 },
  ),
  patrol(
    { action: 'accord', name: 'Open the truce post', at: ['line'], seconds: 6 },
    carry('Cover the common lane', 'upper', [...rescue, 'foot'], 'rear', 'line'),
  ),
  choose(
    [
      ['orchard', 'West depot'],
      ['gate', 'East depot'],
    ],
    effect(carts('Empty the chosen depot', 'seat', 4, 'rear', 'crest'), 'fire'),
    second(back('Abandon the burning square', 'line')),
  ),
  patrol(
    relieve('Find the lost company', 'upper'),
    carry('Escort it down the terraces', 'upper', ['flag', 'foot'], 'rear', 'gate'),
  ),
  patrol(
    take('Mark the frozen trail', 'orchard', 'crest'),
    carry('Guard the hospital column', 'orchard', ['train', ...rescue], 'rear', 'crest'),
  ),
  patrol(
    effect(stand('Form square in the hollow', 'crest', 9), 'square'),
    carry('Lead out the detached column', 'crest', ['foot', 'wounded', 'foot'], 'rear', 'east'),
  ),
  patrol(
    take('Locate the ice patrols', 'orchard', 'upper', 'gate'),
    carry('Skirt the frozen lake', ['orchard', 'upper', 'gate'], ['guides', 'foot', 'wounded']),
  ),
  patrol(
    stock('Resupply the two bastions', 'west', 'east'),
    effect(
      second(carry('Evacuate the armourers', 'far', ['sappers', 'train', 'sappers'], 'rear', 'span')),
      'dusk',
    ),
  ),
  patrol(
    { action: 'cross', name: 'Keep both crossings open', at: ['ford', 'bridge'], seconds: passage.seconds },
    second(back('Withdraw the rear guard', 'road', 9), 3),
  ),
  // Saxony
  patrol(
    link('Protect the outer villages', 'orchard', 'gate'),
    second(link('Relieve the inner villages', 'west', 'east')),
  ),
  patrol(
    take('Climb both ridges', 'west', 'crest'),
    second(carry('Watch the lower crossing', 'left', ['flag', 'foot', 'foot'], 'right', 'line')),
  ),
  patrol(
    link('Seal both districts', 'west', 'east'),
    effect(second(stand('Secure the rear parade', 'reserve')), 'dusk'),
  ),
  patrol(
    carry('Escape the corridor', 'upper', detachment, 'rear', 'orchard'),
    back('Gather the broken column'),
  ),
  patrol(
    effect(take('Relight the forest lodges', 'orchard', 'crest', 'gate'), 'lamp'),
    second(link('Hold the picket chain', 'west', 'east')),
  ),
  choose(
    [
      ['west', 'Left division'],
      ['line', 'Centre'],
      ['east', 'Right division'],
    ],
    stand('Take the shared front', 'seat', 18),
    second(relieve('Release the mobile reserve')),
  ),
  patrol(
    { action: 'accord', name: 'Negotiate a corridor', at: ['road'], seconds: 6 },
    effect(carry('Escort the doubtful ally', 'road', ['foot', 'wounded', 'flag'], 'rear'), 'dusk'),
  ),
  choose(
    [
      ['ford', 'West bridge'],
      ['bridge', 'East bridge'],
    ],
    carry('Empty the chosen gate', 'far', ['foot', 'flag', 'foot'], 'rear', 'seat'),
    second(carry('Extract the bridge crew', 'seat', ['sappers'])),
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
  patrol(
    stand('Delay on the first shoulder', 'upper', 10),
    back('Withdraw to the second', 'west'),
    second(carry('Save the valley colours', 'left', ['foot', 'flag'], 'rear', 'west')),
  ),
  patrol(
    stand('Open the cliff road', 'left'),
    carry('Carry the colours to safety', 'left', ['flag', 'wounded', 'wounded'], 'east', 'line'),
  ),
  patrol(
    { ...take('Keep two hill forts', 'orchard', 'crest', 'gate'), choice: true },
    second(carry('Cover the hill garrisons', 'seat', ['foot', 'wounded', 'flag'])),
  ),
  patrol(link('Protect both ferries', 'ford', 'bridge'), second(stand('Guard the winter ward', 'reserve'))),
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
  patrol(
    link('Connect the snowbound villages', 'west', 'east', 16),
    second(relieve('Bolster the exposed side')),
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
  patrol(
    relieve('Relieve the high wing', 'upper'),
    effect(second(take('Relight the signal lamps', 'orchard', 'crest', 'gate')), 'lamp'),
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
  patrol(
    take('Reach the three postings', 'orchard', 'west', 'line'),
    second(link('Defend crossroads and farm', 'line', 'west')),
  ),
  patrol(
    stand('Watch the medical teams', 'east'),
    carry('Extract them along the lane', 'gate', rescue, 'rear', 'east'),
  ),
  choose(
    [
      ['west', 'Sheltered billets'],
      ['east', 'Dry storehouse'],
    ],
    take('Occupy the chosen shelter', 'seat'),
    carry('Reform the wet column', 'upper', detachment, 'seat'),
  ),
  patrol(
    link('Contest both crossings', 'ford', 'bridge'),
    second(carry('Recover the courier', 'far', ['guides'], 'rear', 'span')),
  ),
  choose(
    [
      ['left', 'Hougoumont'],
      ['line', 'La Haye Sainte'],
      ['right', 'Papelotte'],
    ],
    stand('Hold your sector', 'seat', 22),
    second(relieve('Reinforce the shaken sector')),
    effect(second(stand('Seal the sunken lane', 'road', 14), 4), 'dusk'),
  ),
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
  patrol(
    take('Open the lock road', 'orchard', 'west'),
    carry('Bring out the lock keepers', 'orchard', ['guides', 'civilians'], 'rear', 'west'),
  ),
  choose(
    [
      ['west', 'West gate'],
      ['east', 'East gate'],
    ],
    link('Join the city gates', 'west', 'east', 9),
    second(carry('Empty the infirmary', 'line', rescue)),
  ),
  patrol(
    stand('Keep the ferry stairs', 'span', 12),
    carry('Pass the pontoon party', 'far', ['sappers', 'sappers', 'train'], 'road', 'bridge'),
  ),
  patrol(pull('Recover the grain loads', 'west', 'east'), carts('Run the dike road', ['west', 'east'], 2)),
  patrol(
    effect(stand('Mark the frozen channel', 'line'), 'fog'),
    second(
      carry('Recover the ice patrol', ['orchard', 'gate'], ['guides', 'foot', 'guides'], 'rear', 'road'),
    ),
  ),
  patrol(
    take('Find the harbour flags', 'gate', 'crest'),
    carry('Carry the port register', 'gate', ['register', 'register', 'flag'], 'rear', 'east'),
    second(back('Regroup on shore'), 3),
  ),
  // Malta · 1798
  patrol(
    take('Find both landing parties', 'west', 'east'),
    carry('Recover the boat crews', ['west', 'east'], detachment),
  ),
  patrol(
    effect(link('Connect the signal stations', 'west', 'east'), 'lamp'),
    second(stock('Supply the landing camp', 'road', 'east')),
  ),
  patrol(stand('Hold the limestone shelf', 'crest', 15), second(relieve('Relieve the signal party', 'east'))),
  choose(
    [
      ['orchard', 'Orchard gate'],
      ['east', 'Hill gate'],
    ],
    stand('Open the council road', 'orchard'),
    carry('Escort the town council', 'orchard', ['register', 'civilians', 'register'], 'rear', 'west'),
  ),
  patrol(
    effect(pull('Clear the fallen masonry', 'line'), 'debris'),
    carry('Bring the engineers through', 'line', ['sappers', 'wounded', 'sappers']),
  ),
  patrol(
    link('Secure both cistern roads', 'orchard', 'gate'),
    carts('Deliver the water barrels', ['orchard', 'gate'], 4, 'rear', 'line'),
    second(stand('Guard the harbour gate', 'line'), 3),
  ),
  // Ireland · 1798
  patrol(pull('Free the stranded launch', 'gate'), carts('Bring up the baggage', 'gate', 2, 'rear', 'east')),
  patrol(
    stand('Keep the stone bridge', 'span'),
    second(carry('Welcome the volunteers', 'far', ['foot', 'foot', 'flag'], 'rear', 'span')),
  ),
  patrol(
    effect(take('Find the hill guides', 'orchard', 'gate'), 'fog'),
    stand('Keep the pass in sight', 'crest', 16),
  ),
  choose(
    [
      ['west', 'Market road'],
      ['line', 'Market square'],
    ],
    effect(stand('Show the colours at market', 'line'), 'colours'),
    second(relieve('Receive the new companies', 'west')),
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
  patrol(
    effect(link('Light the ridge beacons', 'west', 'east', 14), 'lamp'),
    second(relieve('Bring the picket down', 'crest')),
  ),
  patrol(
    pull('Unblock the salt road', 'gate', 'east'),
    carts('Salvage the fort stores', 'gate', 3, 'rear', 'east'),
  ),
  patrol(
    stand('Hold the convent gate', 'east', 12),
    carry('Escort the families', 'gate', ['civilians', 'civilians', 'wounded'], 'rear', 'east'),
  ),
  patrol(
    effect(take('Look for the island flag', 'orchard', 'gate'), 'colours'),
    carry('Cover the last boat', 'line', ['flag', 'wounded', 'wounded']),
  ),
  choose(
    [
      ['west', 'New Fort'],
      ['east', 'Old Fort'],
    ],
    link('Keep the forts in touch', 'west', 'east', 13),
    carry('Empty the hospitals', ['west', 'east'], ['wounded', 'wounded', 'register', 'wounded', 'relic']),
    second(back('Call the harbour roll'), 3),
  ),
  // Kingdom of Naples · 1806
  patrol(
    link('Secure the river posts', 'ford', 'span', 9),
    carts('Bring the train over', 'far', 3, 'rear', 'span'),
  ),
  patrol(take('Open the market way', 'west', 'line'), second(stock('Deliver the flour', 'line', 'east'))),
  patrol(
    effect(pull('Clear the ruined arch', 'gate'), 'debris'),
    carry('Escort the masons', 'line', ['sappers', 'sappers', 'guides'], 'east'),
  ),
  patrol(
    effect(relieve('Reach the far picket', 'upper'), 'fog'),
    second(stand('Keep the gap open', 'line', 17)),
  ),
  patrol(
    link('Mark a dry path', 'line', 'east'),
    carry('Clear the sick carts', 'east', ['wounded', 'train', 'wounded', 'train']),
  ),
  choose(
    [
      ['west', 'Olive road'],
      ['east', 'River road'],
    ],
    stand('Keep the signal visible', 'seat', 16),
    second(relieve('Reach the missing wing')),
    effect(second(back('Assemble at the olive press'), 3), 'dusk'),
  ),
  // Dalmatia · 1809
  patrol(
    take('Find the guides', 'west', 'ford'),
    carry('Escort the timber crew', 'far', ['guides', 'sappers', 'sappers'], 'rear', 'ford'),
  ),
  patrol(
    link('Signal along the defile', 'line', 'crest'),
    second(relieve('Bring up the rear guard', 'west')),
  ),
  patrol(
    { ...take('Recover two way stations', 'west', 'east', 'crest'), choice: true },
    effect(second(stand('Signal the next column', 'road')), 'lamp'),
  ),
  patrol(
    take('Search both clearings', 'orchard', 'gate'),
    carry('Return the courier’s case', 'orchard', ['register', 'guides', 'wounded'], 'rear', 'west'),
  ),
  patrol(
    stock('Bring food to market', 'west', 'line'),
    second(carry('Clear the hospital road', 'gate', rescue, 'rear', 'east')),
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
export const docket = (c: Campaign) =>
  c.route?.grand && !c.route.custom
    ? itinerary(c).dispatchAt(stageDay(c)).mapId
    : (c.route?.custom ? 1000 : russianStart) + stageDay(c) - 1;
export const orderBook = (c: Campaign) =>
  c.route?.custom
    ? stageOf(c)?.orders
    : c.route && stageDay(c) <= campaignLength(c)
      ? book[docket(c)]
      : undefined;
export const historicalOrders = allFields.map((f) => book[f.id]);
