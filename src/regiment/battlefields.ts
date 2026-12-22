import { polishFields } from './polish-fields';
import { prussianFields } from './prussian-fields';
import { easternFields } from './eastern-fields';
import { malteseFields } from './maltese-fields';
import { mediterranean } from './mediterranean';
import { lowCountries } from './low-countries';
import { russianFields } from './russian-fields';
import type { Dispatch } from './career';
import type { Station } from './orders-book';
import type { Weather } from './world';

// Survey sketches in regimental metres. The French look towards -z.
// Keep them independent of chapter order, campaign seeds and save versions.
// Sources and the decisions behind each compressed plan are in docs/BATTLEFIELDS.md.
export type Site = [x: number, z: number];
export type Trace = Site[];
export type Place = 'farm' | 'hamlet' | 'church' | 'wood' | 'orchard' | 'earthwork' |
  'tower' | 'granary' | 'mill' | 'ruin' | 'fort' | 'rock' | 'grove' | 'garden' | 'post' | 'cathedral' | 'graveyard' | 'lift' | 'mosque' | 'obelisk' | 'cistern' | 'pyramid';
export type Tactic = 'screen' | 'columns' | 'envelop' | 'ambush' | 'counter' | 'overlap' | 'barrage';
export type Disposition = 'arc' | 'left' | 'right' | 'column' | 'wings' | 'bridgehead' | 'steps' | 'line';
export type Study = {
  note: string;
  weather?: Weather;
  // Each main road runs from home to the far edge. Lanes may run across it.
  route?: Trace;
  lanes?: Trace[];
  branches?: [Trace, Trace];
  channel?: number;
  bays?: import('./coast').Bay[];
  ponds?: import('./coast').PondPlan[];
  ford?: number[];
  // Forward line in x order and company starts on its defended side.
  perimeter?: Trace;
  pickets?: Site[];
  boats?: number[]; // centres of pontoon crossings
  ice?: [x: number, z: number, halfWidth: number, halfDepth: number][];
  ships?: [x: number, z: number, scale: number, direction: 1 | -1][];
  riverZ?: number; // centre of a deeper floodplain
  streams?: Trace[];
  watered?: Trace; // eastern edge of irrigated or cultivated land, from rear to front
  places?: [name: string, x: number, z: number, kind: Place][];
  // x, z, half width, half depth, rise, shear, optional flat summit fraction
  relief?: [number, number, number, number, number, number?, number?][];
  orders?: Partial<Record<Station, Site>>;
  wings?: [number, number, number];
  depth?: number;
  width?: number;
  tactic: Tactic;
  formation: Disposition;
  pressure: string; // L, C, R as seen by the player
  // Fractions of each wave's main force, excluding the supporting wings.
  // Keep the mobilisation budget and the actual soldiers in the itinerary.
  strength?: number[];
  waves?: number;
  battery?: number;
  mounted?: number[]; // squadrons by wave
  detachments?: {x:number,z:number,name:string,square?:boolean}[];
  gate?: {x:number,z:number,name:string,wood?:boolean};
  allies?: number[]; // neighbouring brigades by frontage, clear of deep water
  // A built-up ward within a predominantly open field. Each row is
  // centred on a frontage, with a pavement or a court between the rows.
  terraces?: [x:number,z:number,doors:number,face:number][];
  paving?: [x:number,z:number,halfWidth:number,halfDepth:number][];
  // Flanked curtains, free passages through the gates and town landmarks.
  tents?: Site[];
  avenues?: [x:number,near:number,far:number][];
  masonry?: [x:number,z:number,type:'curtain'|'bastion'|'portal'|'duomo'|'palace'|'brandenburg'|'millGate'|'holsten'|'minster', halfWidth?:number,face?:number][];
  aqueduct?: [x: number, z: number, span: number, arches: number, height: number];
};

export const battlefields: Partial<Record<string, Study>> = {
  ...lowCountries,
  ...mediterranean,
  ...easternFields,
  ...prussianFields,
  ...polishFields,
  ...malteseFields,
  Valmy: {
    note: 'The mill and La Lune face one another across a wet hollow. Keep the guns on the shoulder above it.',
    weather: 'Morning mist', tactic: 'barrage', formation: 'arc', pressure: 'CLCR',
    route: [[0,24],[-5,-9],[-10,-32],[-6,-38],[-9,-45],[-27,-56],[-59,-74],[-88,-133],[-130,-174]],
    lanes: [[[-220,-33],[-95,-42],[-54,-37],[-10,-32],[30,-41],[106,-75],[234,-99]]],
    streams: [[[-214,-86],[-102,-94],[-57,-83],[4,-89],[55,-81],[127,-99],[228,-90]]],
    places: [['Moulin de Valmy',-16,-38,'post'],['La Lune',-46,-131,'post'],['Mont Yvron',91,-68,'post'],['Route de Châlons',-116,-161,'post']],
    relief: [[-11,-40,82,45,1.29,-.09],[-43,-135,115,50,1.36,.09],[89,-65,58,45,1.06],[-10,-86,198,27,-.55]],
  },
  Jemappes: {
    note: 'Flénu wood divides the uphill approaches. The gap on its right leads to the Cuesmes works.',
    tactic:'counter',formation:'right',pressure:'LRC',
    route:[[0,24],[-5,-8],[-32,-45],[-50,-84],[-79,-123],[-100,-214]],
    lanes:[[[-195,-111],[-151,-105],[-74,-95],[-11,-98],[50,-109],[118,-113],[195,-147]],[[66,14],[50,-44],[48,-110],[71,-200]]],
    places:[['Jemappes',-70,-77,'hamlet'],['Bois de Flénu',-13,-65,'wood'],['Cuesmes',66,-97,'earthwork'],['Flénu',-38,-109,'earthwork'],['Mons road',47,-43,'farm']],
    relief:[[3,-106,214,70,3.8,-.09,.3],[-66,-55,54,28,1.1],[51,-85,57,41,1.35]],
    orders:{crest:[5,-99],orchard:[-61,-67],gate:[52,-78]},
  },
  Neerwinden: {
    note:'A high road skirts the left. The tumulus looks down on the cavalry gap between the two villages.',
    tactic:'envelop',formation:'wings',pressure:'RCL',
    route:[[-64,35],[-68,-28],[-91,-58],[-98,-131],[-126,-180]],
    lanes:[[[-179,-38],[-91,-58],[-2,-76],[61,-73],[107,-61],[184,-94]]],
    places:[['Neerwinden',-29,-85,'hamlet'],['Middelwinden',48,-67,'post'],['Overwinden',99,-69,'hamlet'],['High road',-103,-53,'farm']],
    relief:[[48,-67,21,17,2.2],[-101,-77,60,90,1.4]],
  },
  Hondschoote: {
    note:'Cut across the drainage ditches or follow the raised polder roads. Wagons are exposed at the bends.',
    tactic:'columns',formation:'column',pressure:'CLL',depth:42,
    route:[[17,40],[14,-35],[-44,-82],[-48,-147],[15,-201],[23,-308]],
    places:[['Polder farm',-58,-68,'farm'],['The wind pump',34,-40,'mill']],
    streams:[[[-134,-53],[-43,-41],[55,-47],[135,-32]],[[-132,-151],[48,-127],[133,-149]]],
  },
  Wattignies: {
    note:'The road runs across the forest slope. Use the fork to reach the wagons before they round the wood.',
    tactic:'ambush',formation:'wings',pressure:'RLR',
    lanes:[[[-158,-66],[-106,-72],[-48,-95],[10,-99],[89,-95],[163,-78]]],
    places:[['Wood road',-60,-64,'wood'],['Wattignies',71,-95,'hamlet'],['Orchard',42,-44,'orchard']],
    relief:[[25,-113,164,85,3,-.19]],
  },
  Fleurus: {
    note:'The mill, walled gardens and Lambusart make a shallow arc. Leave a route back to the balloon.',
    tactic:'overlap',formation:'arc',pressure:'RRCL',
    lanes:[[[-276,-121],[-111,-47],[6,-50],[118,-71],[231,-146]]],
    places:[['Jumet',-92,-56,'mill'],['Heppignies',-14,-58,'garden'],['Lambusart',103,-58,'earthwork'],['Balloon',9,-23,'post'],['Fleurus',43,-108,'hamlet']],
    relief:[[-95,-55,46,35,1.6],[7,-43,103,46,1.1]],
    orders:{line:[-4,-57]},
  },
  Lodi: {
    note:'The straight timber bridge carries the Adda road. An upstream ford gives room for a turning movement.',
    tactic:'barrage',formation:'bridgehead',pressure:'CCLC',weather:'Clear skies',wings:[-62,0,48],channel:13.8,riverZ:-32.5,
    waves:2,strength:[.6,.28],battery:4,
    route:[[0,58],[0,-65],[12,-89],[11,-135],[44,-230]],
    lanes:[[[-142,-90],[-62,-68],[8,-82],[49,-68],[143,-61]]],
    branches:[[[-62,-51],[-62,-68],[-32,-119],[11,-135],[46,-230]],[[48,-51],[49,-68],[26,-109],[11,-135],[46,-230]]],
    places:[['Ponte di Lodi',0,-33,'post'],['Adda',72,-32,'post'],['Upstream ford',-62,-33,'post'],['Cassina',-32,-82,'farm'],['Road to Crema',14,-106,'post']],
    orders:{ford:[-62,-55],span:[0,-54],far:[0,-67],upper:[10,-88]},
  },
  Arcole: {
    note:'Dykes lead through the marsh to the Alpone. Leaving the causeway costs speed and breaks up a charge.',
    tactic:'columns',formation:'bridgehead',pressure:'RCLR',wings:[-44,2,36],depth:38,
    route:[[0,44],[2,-29],[6,-78],[-12,-112],[-24,-204],[-12,-331]],
    lanes:[[[-44,-28],[-42,-71],[-91,-139],[-102,-291]],[[36,-28],[57,-63],[82,-179],[73,-300]]],
    places:[['Arcole',52,-72,'hamlet'],['Alpone',38,-24,'post'],['Ronco',-46,-36,'post']],
  },
  Rivoli: {
    note:'San Marco overlooks the climb from Osteria. The western spur hides the long way around the plateau.',
    tactic:'envelop',formation:'arc',pressure:'RCLL',width:48,weather:'Clear skies',
    route:[[-7,49],[12,-37],[47,-61],[70,-96],[56,-139],[94,-182],[108,-314]],
    places:[['San Marco',53,-44,'church'],['Osteria',90,-122,'hamlet'],['Rivoli',-38,-64,'farm'],['Western spur',-89,-89,'rock']],
    relief:[[-16,-77,128,105,4,.12,.59],[132,-130,46,191,7],[-121,-169,68,134,5.8],[79,-94,22,75,-2.2]],
  },
  'Great St Bernard': {
    note:'The mule track doubles back between rock shoulders and frozen hollows. Keep a second column below the bends.',
    tactic:'ambush',formation:'column',pressure:'CLCR',depth:66,
    route:[[16,80],[1,-10],[-21,-60],[20,-101],[23,-137],[-21,-174],[-26,-225],[18,-286],[12,-350],[-8,-434]],
    places:[['Hospice road',-35,-63,'church'],['Rock gate',44,-124,'rock']],
  },
  Marengo: {
    note:'The Fontanone runs in front of the farm courts. Back down the road towards San Giuliano to meet the relief.',
    tactic:'columns',formation:'steps',pressure:'CCRL',width:44,
    route:[[18,54],[0,3],[-4,-59],[6,-121],[-8,-196],[-10,-243]],
    streams:[[[-311,-124],[-95,-99],[-28,-87],[2,-83],[54,-89],[83,-121],[192,-159],[316,-153]]],
    lanes:[[[-205,-66],[-75,-53],[-4,-59],[83,-63],[126,-104],[291,-126]]],
    places:[['Marengo',-21,-54,'farm'],['Castel Ceriolo',93,-79,'hamlet'],['San Giuliano road',9,16,'post'],['Cascina',-88,-94,'farm']],
    orders:{crest:[-4,-66],line:[4,-16]},
  },
  Austerlitz: {
    note:'The fog lifts off the Goldbach. The road on the left skirts the Santon, while the right narrows between Sokolnitz and the ice.',
    tactic:'overlap',formation:'left',pressure:'RRCCL',weather:'Freezing fog',width:60,depth:18,
    strength:[.71,.32,.46,.66,.88,1],
    route:[[-44,61],[-47,-7],[-69,-53],[-104,-99],[-126,-174],[-119,-319]],
    lanes:[[[-221,-64],[-103,-99],[1,-114],[64,-117],[160,-141]],[[11,22],[22,-55],[72,-66],[111,-63],[196,-98]]],
    streams:[[[-184,-86],[-76,-77],[-47,-55],[-8,-53],[49,-45],[103,-53],[146,-41],[194,-50]]],
    places:[['Santon',-87,-58,'post'],['Pratzen Heights',5,-121,'post'],['Pratzen',29,-144,'hamlet'],['Sokolnitz',72,-77,'hamlet'],['Telnitz',126,-58,'church'],['Satschan ponds',185,-48,'post']],
    relief:[[-87,-58,31,33,3.1],[1,-130,108,94,5,-.13,.48],[-20,-55,184,29,-1,.07],[114,-135,44,97,-1.6]],
    orders:{left:[-76,-54],right:[76,-55],east:[69,-59],gate:[118,-55],west:[-76,-54],line:[-2,-98],crest:[5,-121],upper:[5,-121]},
  },
  Jena: {
    note:'The guns have come up the Landgrafenberg under cover of darkness. Clear the approaches to the Dornberg before the scattered Prussian wing can unite. Beyond the crest the enemy has left Vierzehnheiligen open to your skirmishers.',
    tactic:'screen',formation:'column',pressure:'CRLL',weather:'Morning mist',
    route:[[-4,54],[-17,-9],[-9,-42],[9,-66],[8,-106],[-15,-146],[-37,-178],[-65,-217],[-125,-285]],
    branches:[[[-80,63],[-75,-7],[-63,-52],[-86,-77],[-94,-129],[-113,-170],[-191,-240],[-210,-291]],
      [[87,63],[91,-8],[74,-54],[60,-79],[80,-116],[115,-141],[134,-185],[183,-278]]],
    lanes:[[[-130,-55],[-72,-58],[-20,-47],[13,-66],[60,-79],[124,-98],[198,-115],[284,-138]],
      [[-285,-138],[-149,-152],[-95,-134],[-15,-146],[58,-151],[115,-141],[165,-122],[246,-144]],
      [[-89,-78],[-43,-88],[7,-105],[54,-117],[111,-141]]],
    streams:[[[-226,-113],[-158,-93],[-138,-67],[-93,-41],[-91,-18]],[[-86,-205],[-34,-178],[16,-164],[65,-186],[111,-213]]],
    orders:{west:[-43,-88],east:[61,-82],line:[5,-103],upper:[-15,-146],gate:[120,-97],crest:[115,-141],orchard:[-91,-131]},
    battery:6,mounted:[2,3],
    places:[['Cospeda',-22,-46,'hamlet'],['Dornberg',4,-103,'post'],['Vierzehnheiligen',-15,-135,'hamlet'],['Closewitz',68,-75,'church'],['Krippendorf',115,-150,'mill'],['Isserstedt',-99,-89,'wood'],['Isserstedt village',-97,-132,'hamlet'],['Rödigen',131,-94,'hamlet'],['Lützeroda',-60,-73,'farm'],['Landgrafenberg',-4,-23,'post'],['',-30,-151,'church'],['',19,-147,'farm'],['',58,-77,'hamlet'],['',-46,-137,'orchard'],['',172,-116,'wood'],['',62,-38,'wood'],['Prussian reserve',-70,-214,'post']],
    relief:[[0,-12,52,76,3],[-17,-114,175,97,3.4,.08,.61],[6,-106,47,41,1.95]],
  },
  Eylau: {
    note:'Frozen pools and a shallow basin separate the churchyard from the Russian guns. Snow will close over the centre. Keep cavalry in hand for the breakthrough and watch the road from Althof for L’Estocq.',
    tactic:'barrage',formation:'left',pressure:'CCRCL',weather:'Whiteout',
    route:[[-24,64],[-25,-15],[-31,-48],[-23,-74],[15,-137],[53,-299]],
    battery:8,mounted:[2,3],width:36,
    branches:[[[-110,65],[-72,-8],[-70,-47],[-102,-108],[-144,-196],[-171,-245],[-134,-299]],
      [[85,65],[83,-25],[93,-64],[133,-132],[175,-165],[197,-254],[252,-295]]],
    streams:[[[-140,-45],[-156,-73],[-179,-98],[-173,-134],[-210,-178]],
      [[51,-69],[65,-53],[75,-37],[106,-21],[110,-5]]],
    ice:[[-94,-98,20,14],[73,-73,18,10],[42,-168,9,12],[-134,-61,12,16]],
    lanes:[[[-250,-82],[-120,-67],[-30,-50],[33,-64],[116,-53],[211,-99]]],
    places:[['Eylau',-46,-58,'hamlet'],['Churchyard',-30,-32,'graveyard'],['Church of Eylau',-40,-29,'church'],['Serpallen',100,-64,'hamlet'],['Russian batteries',6,-157,'post'],['Kutschitten',170,-164,'hamlet'],['Althof road',-138,-185,'post'],['Klein Sausgarten',131,-114,'farm'],['',-48,-36,'farm'],['',-118,-139,'mill'],['',-16,-61,'hamlet'],['',-151,-162,'wood'],['',134,-62,'wood']],
    relief:[[-26,-35,48,37,2.4],[0,-83,119,51,-1.3],[0,-157,137,43,3.5],[-118,-129,58,48,2.5],[106,-119,49,51,2.7]],
    orders:{crest:[-23,-40],east:[94,-52],west:[-57,-54],line:[-21,-40],road:[-23,-15],upper:[-2,-112],gate:[142,-123],drum:[-38,-79]},
  },
  'Lisbon quays': {
    note:'The aqueduct crosses the valley inland. Its piers cover the route from the market to the quay.',
    tactic:'columns',formation:'right',pressure:'LCR',aqueduct:[-106,-84,14,9,16],
    places:[['Águas Livres',-51,-84,'post'],['Quayside',70,-37,'post']],
  },
  Madrid: {
    note:'A broad paved crossing opens into two offset squares. The side streets offer a covered approach to the hospital.',
    tactic:'ambush',formation:'steps',pressure:'RLLC',
    route:[[-11,53],[-11,-42],[6,-74],[6,-114],[26,-160],[28,-235]],
    lanes:[[[-195,-58],[-32,-58],[6,-74],[85,-74],[168,-92]],[[-165,-157],[-92,-128],[20,-135],[176,-133]]],
    places:[['Puerta del Sol',6,-74,'post'],['Plaza Mayor',-67,-58,'post']],
  },
  Somosierra: {
    note:'Four gun positions overlook successive bends. A column can keep to the road while skirmishers climb the shoulders.',
    tactic:'barrage',formation:'column',pressure:'CCRC',depth:62,weather:'Morning mist',
    route:[[4,82],[9,-17],[-12,-51],[16,-86],[19,-119],[-18,-152],[-27,-184],[15,-247],[-3,-319],[10,-391]],
    places:[['Lower battery',-24,-54,'earthwork'],['Second battery',27,-91,'earthwork'],['Third battery',-3,-153,'earthwork'],['Summit battery',-22,-207,'earthwork']],
    orders:{road:[-10,-53],crest:[-10,-209]},
    relief:[[0,-252,223,226,6,.04,.25]],
  },
  Zaragoza: {
    gate: { x: -19, z: -43, name: 'Santa Engracia' },
    note:'Barricades close the ruined blocks. Follow the Coso across the city or take a narrower lane past La Magdalena.',
    tactic:'ambush',formation:'column',pressure:'CLRC',
    waves:3,strength:[.37,.17],
    route:[[6,52],[9,-26],[-13,-73],[-13,-116],[5,-144],[5,-265]],
    lanes:[[[-166,-146],[-72,-120],[-13,-116],[69,-125],[167,-166]],[[63,-24],[65,-88],[69,-125],[87,-198]]],
    places:[['Santa Engracia',-31,-43,'ruin'],['El Coso',-11,-117,'post'],['La Magdalena',83,-119,'church'],['San Agustín',67,-64,'ruin']],
    orders:{line:[-19,-36],orchard:[1,-62],gate:[62,-62],upper:[-11,-116],crest:[68,-124]},
  },
  'Aspern-Essling': {
    note:'Aspern church and the Essling granary guard either end of the line. The open interval is cavalry ground.',
    tactic:'overlap',formation:'wings',pressure:'LLRR',width:48,
    lanes:[[[-249,-113],[-89,-68],[0,-66],[95,-63],[233,-86]]],
    places:[['Aspern',-84,-65,'hamlet'],['Aspern church',-108,-61,'church'],['Essling',87,-65,'hamlet'],['Granary',64,-57,'granary']],
    orders:{left:[-90,-55],right:[86,-55],west:[-90,-55],east:[86,-55]},
    relief:[[3,-99,189,94,-1],[-85,-64,54,39,.95],[86,-68,56,44,.85]],
  },
  Wagram: {
    note:'Ripe grain covers the plain below the Russbach. The bank conceals troops just behind the crest.',
    tactic:'counter',formation:'steps',pressure:'LLCRC',width:80,
    streams:[[[-255,-106],[-147,-114],[-76,-103],[7,-118],[107,-138],[164,-156],[266,-173]]],
    lanes:[[[-318,-111],[-134,-127],[15,-143],[141,-172],[306,-191]]],
    places:[['Deutsch-Wagram',-132,-136,'hamlet'],['Baumersdorf',-9,-134,'hamlet'],['Markgrafneusiedl',138,-174,'tower'],['Russbach',70,-130,'post']],
    relief:[[3,-170,287,69,4,-.17,.42]],
    orders:{west:[-122,-114],east:[126,-150]},
  },
  Salamanca: {
    note:'The two flat-topped Arapiles screen the ground beyond them. The western road passes the exposed end of the line.',
    tactic:'envelop',formation:'left',pressure:'LLRC',width:56,
    places:[['Greater Arapile',27,-49,'post'],['Lesser Arapile',-37,-116,'post'],['Arapiles',-95,-85,'hamlet']],
    relief:[[27,-49,44,28,5.45,-.12,.55],[-37,-116,40,26,4.8,-.25,.59],[-145,-151,93,44,2.9,-.19]],
    lanes:[[[-288,-83],[-99,-71],[-12,-89],[117,-85],[268,-100]]],
  },
  ...russianFields,
  'Quatre Bras': {
    note:'The Brussels road crosses the Nivelles road beyond Gémioncourt. Bossu wood cuts sight lines on the left.',
    tactic:'overlap',formation:'wings',pressure:'LCCR',weather:'Clear skies',
    route:[[0,52],[4,-19],[-2,-76],[0,-115],[-9,-232]],
    lanes:[[[-235,-164],[-90,-140],[0,-115],[71,-101],[230,-74]]],
    places:[['Bois de Bossu',-62,-92,'wood'],['Gémioncourt',-18,-66,'farm'],['Quatre Bras',0,-115,'post'],['La Hutte',89,-56,'wood']],
    relief:[[10,-112,123,42,1.75,.18],[-10,-51,137,31,-.85]],
    orders:{west:[-26,-57],east:[62,-67],upper:[0,-115]},
  },
  Ligny: {
    note:'The brook bends through the fortified lanes. The two road crossings lead up to the plateau at Brye.',
    tactic:'counter',formation:'right',pressure:'RLLC',weather:'Clear skies',
    route:[[16,60],[16,-35],[4,-73],[-18,-132],[-49,-229]],
    streams:[[[-209,-116],[-109,-90],[-41,-86],[4,-73],[68,-84],[124,-76],[230,-131]]],
    lanes:[[[-84,37],[-89,-92],[-117,-208]],[[-198,-98],[-96,-75],[5,-66],[219,-49]]],
    places:[['Saint-Amand',-97,-89,'hamlet'],['En-Haut',-43,-58,'farm'],['En-Bas',-54,-106,'farm'],['Ligny',21,-83,'church'],['Brye',-65,-154,'hamlet']],
    relief:[[-42,-165,177,69,3.7,.03,.43],[4,-75,128,31,-.93]],
  },
  Waterloo: {
    note:'Hougoumont guards the left. La Haye Sainte stands by the Brussels road, with Papelotte beyond the right hollow. The ridge hides the second line.',
    tactic:'counter',formation:'arc',pressure:'LCRR',width:68,depth:22,weather:'Morning mist',
    strength:[.98,.53,.71,.88,1],battery:4,
    route:[[0,56],[2,-1],[5,-67],[5,-129],[14,-219],[21,-372]],
    lanes:[[[-302,-135],[-107,-115],[5,-113],[95,-119],[190,-142],[320,-149]],[[-88,7],[-76,-32],[-86,-83],[-104,-116],[-199,-252]],[[37,-20],[78,-78],[128,-117],[175,-244]],[[62,-62],[108,-31],[155,-31],[204,-42],[279,-65],[400,-60]]],
    places:[['Hougoumont',-68,-35,'post'],['Château wood',-61,-18,'orchard'],['La Haye Sainte',-6,-76,'post'],['Orchard',-10,-60,'orchard'],['Sandpit',21,-79,'rock'],['Papelotte',69,-88,'post'],['Mont-Saint-Jean',-20,-128,'post'],['Plancenoit',135,-30,'hamlet'],['Village church',132,-46,'church'],['Bois de Paris',261,-87,'wood']],
    relief:[[0,-129,265,59,5.1,-.055,.13],[4,-58,172,46,-1.5,.07],[90,-86,58,44,-1.45],[3,2,170,56,1.7,.04],[132,-47,21,17,1.5,.09,.28]],
    orders:{left:[-60,-40],right:[68,-77],line:[-4,-67],road:[7,-115],gate:[132,-31],crest:[-19,-132],west:[-60,-40],east:[68,-77]},
  },
  Capua: {
    note:'The Via Appia meets the Volturno at Ponte Casilino. Aim between the old gate towers or take a lighter crossing upstream.',
    tactic:'barrage',formation:'bridgehead',pressure:'CCRL',wings:[-58,0,63],
    route:[[0,52],[0,-54],[-16,-99],[-14,-174],[-42,-218]],
    places:[['Ponte Casilino',0,-22,'post'],['Volturno',87,-22,'post'],['Via Appia',-13,-95,'post']],
    lanes:[[[-196,-109],[-92,-79],[-5,-68],[104,-66],[186,-113]]],
  },
  Naples: {
    note:'The red brick of Ponti Rossi marks the city approach. Infantry can pass between the piers to turn the street barricades.',
    tactic:'ambush',formation:'steps',pressure:'RLRC',aqueduct:[-77,-49,14,11,12],
    route:[[0,56],[0,-62],[12,-87],[7,-145],[28,-242]],
    places:[['Ponti Rossi',-18,-49,'post'],['Sanità',41,-99,'post']],
  },
};

export function studyOf(field?: Pick<Dispatch, 'name'>) {
  return field && battlefields[field.name];
}
export function pressure(side: string) {
  return side === 'L' ? 0 : side === 'R' ? 2 : 1;
}
