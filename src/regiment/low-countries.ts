import type { Study } from './battlefields';

// These are playable sectors. Sources, changes of orientation and fictional
// operations are documented with the other studies in docs/BATTLEFIELDS.md.
export const lowCountries:Record<string,Study>={
 'Den Bosch':{
   note:'The raised Vught road threads flooded meadows. Take the sluice or get through the gap by the outer work.',
   formation:'column',tactic:'barrage',pressure:'CLRC',weather:'Rain',depth:32,
   strength:[.74,.43,.7,1],waves:3,
   branches:[[[-7,-8],[-33,-72],[-78,-144],[-102,-244]],[[26,-5],[33,-69],[68,-101],[77,-235]]],
   route:[[9,60],[2,-24],[-9,-48],[-8,-75],[21,-108],[32,-166],[28,-238]],
   lanes:[[[-182,-118],[-110,-106],[-26,-122],[19,-108],[77,-79],[180,-85]],[[66,-14],[51,-42],[54,-105],[72,-206]]],
   streams:[[[-198,-62],[-72,-48],[-23,-55],[17,-48],[70,-69],[180,-46]],[[15,-22],[27,-62],[35,-116],[64,-140]]],
   relief:[[-4,-53,12,62,1.7,-.15,.42],[48,-81,9,63,1.15,-.04,.38],[-72,-62,53,28,-1.8]],
   places:[['Fort Isabella',-43,-65,'fort'],['Vught road',-7,-64,'post'],['Sluice',34,-53,'post'],['St John’s',21,-154,'tower'],['The market',32,-122,'hamlet'],['Mill dyke',-70,-39,'mill']],
   orders:{orchard:[-7,-61],west:[33,-58],gate:[53,-56],upper:[24,-112],line:[-5,-52]}
 },
 Maastricht:{
   note:'Louwberg overlooks the works on Sint Pieter. Two streets flanking a market lead back to the infirmary.',
   formation:'wings',tactic:'ambush',pressure:'LRCC',weather:'Morning mist',width:24,depth:30,
   strength:[.74,.44,.6,.91],waves:3,
   route:[[8,72],[12,-27],[17,-87],[12,-131],[22,-211]],
   lanes:[[[-176,-49],[-83,-56],[-37,-53],[48,-51],[176,-59]],[[-102,14],[-86,-45],[-66,-102],[-80,-219]]],
   streams:[[[114,45],[123,-66],[116,-120],[104,-220]]],
   relief:[[-114,-43,61,56,3.11,.17],[-53,-71,27,31,2.61],[99,-119,29,120,-1.43]],
   places:[['Louwberg',-109,-46,'post'],['Sint Pieter',-54,-76,'fort'],['Tongersepoort',-29,-110,'tower'],['Meuse',121,-114,'post'],['Basilica',23,-103,'church']],
   orders:{west:[-48,-53],east:[48,-51],line:[-5,-96],upper:[22,-124]}
 },
 Nijmegen:{
   note:'The bridge of boats heads to Lent. Cover the low ferry stairs during the squalls or strike the retreating baggage on the other bank.',
   formation:'bridgehead',tactic:'overlap',pressure:'RRLC',weather:'Rain',wings:[-64,2,44],riverZ:-35,channel:8.7,boats:[2,44],
   waves:3,strength:[.56,.48,.8],
   route:[[2,60],[2,-64],[7,-108],[29,-143],[36,-220]],
   lanes:[[[-225,-81],[-112,-66],[-62,-74],[2,-67],[46,-62],[206,-76]],[[25,29],[44,-21],[44,-63],[73,-112],[94,-208]],[[-86,-6],[-64,-18],[-64,-75],[-40,-203]]],
   relief:[[-22,-8,86,25,2,.06],[19,-65,182,14,1.2,.04,.38]],
   places:[['Ferry stairs',11,-19,'post'],['Bridge of boats',2,-35,'post'],['Valkhof',79,-16,'tower'],['Lent',33,-80,'hamlet'],['Waaldijk',-78,-69,'post'],['Mill',-31,-87,'mill']],
   orders:{span:[2,-20],far:[44,-66],bridge:[44,-36],road:[4,13],west:[-64,-62],line:[18,-20]}
 },
 Bommelerwaard:{
   note:'Raised lanes enclose ice and flooded pasture. Two separated grain wagons need help before they can reach the dyke.',
   formation:'arc',tactic:'envelop',pressure:'LRRL',weather:'Snowfall',waves:3,strength:[.79,.57,1],
   route:[[9,58],[8,-19],[11,-47],[-2,-87],[-37,-121],[-19,-189]],
   lanes:[[[-240,-67],[-110,-60],[9,-47],[82,-54],[223,-81]],[[-137,-30],[-110,-60],[-89,-99],[-65,-198]],[[106,17],[80,-55],[71,-114],[112,-190]]],
   streams:[[[-229,-91],[-93,-79],[10,-68],[112,-76],[223,-91]],[[41,-19],[42,-62],[34,-179]]],
   ice:[[-51,-82,30,24],[103,-101,54,19],[-148,-35,30,12],[9,-125,35,15],[63,-35,20,9]],
   relief:[[10,-52,143,10,1.67,.0,.56],[-81,-86,11,90,1.16,-.18]],
   places:[['Western dyke',-93,-61,'post'],['Grain barge',27,-54,'post'],['Winter farm',97,-65,'farm'],['Polder mill',-21,-40,'mill'],['Parish',-75,-121,'church']],
   orders:{west:[-88,-58],east:[86,-54],road:[7,-9],line:[10,-46]}
 },
 'Waal ice':{
   note:'The crossing from Zaltbommel to Tuil spans two frozen channels. A raised strip divides them. Enemy guns can tear open the ice.',
   formation:'steps',tactic:'barrage',pressure:'CLCR',weather:'Freezing fog',depth:12,
   strength:[.54,.37,.56],waves:3,battery:4,
   route:[[0,54],[3,-27],[-19,-83],[-13,-131],[7,-159],[42,-211]],
   lanes:[[[-258,-164],[-106,-149],[-7,-157],[120,-153],[254,-177]],[[-184,-94],[-84,-79],[0,-84],[62,-92],[155,-86]]],
   ice:[[-112,-53,185,20],[115,-61,157,19],[-97,-116,173,24],[119,-119,164,22]],
   relief:[[-74,-83,183,10,1.56,.02,.45],[4,-157,149,11,2.63,.02,.48]],
   places:[['Zaltbommel',-37,-27,'tower'],['The shelf',-20,-84,'post'],['Tuil',8,-166,'hamlet'],['Ferry house',-38,-153,'farm'],['Northern dyke',98,-156,'mill']],
   orders:{west:[-59,-81],east:[56,-90],line:[-18,-85],upper:[-11,-153],gate:[42,-142],rear:[-9,-16]}
 },
 'Den Helder':{
   note:'The squadron sits frozen in the Nieuwe Diep. Reach a ship under Dutch colours while a second company watches the dyke.',
   formation:'right',tactic:'screen',pressure:'LRR',weather:'Freezing fog',width:34,
   strength:[.46,.65],waves:2,
   branches:[[[-98,-9],[-103,-78],[-84,-111],[-77,-184]], [[-43,-12],[29,-48],[96,-78],[103,-116],[97,-178]]],
   route:[[-57,67],[-52,-12],[-63,-51],[-70,-96],[-104,-118],[-116,-183]],
   lanes:[[[-290,-80],[-147,-76],[-67,-68],[-11,-61],[76,-43],[281,-60]],[[-102,7],[-103,-78],[-84,-110],[-77,-181]]],
   ice:[[44,-111,93,59],[134,-96,81,61],[199,-121,110,56],[-10,-138,68,43]],
   ships:[[6,-103,1,1],[69,-90,.9,-1],[134,-126,1.16,1],[189,-80,.68,-1],[34,-145,.69,1]],
   places:[['Koegras',-26,-30,'post'],['Nieuwe Werk',-64,-71,'post'],['Sea lock',-32,-62,'post'],['Nieuwe Diep',87,-124,'post'],['Snelheid',6,-103,'post'],['Dolfijn',69,-90,'post'],['Old Helder',-144,-94,'hamlet'],['Storehouses',-112,-54,'farm']],
   relief:[[-68,-52,101,10,1.32,-.08,.63],[-97,-77,8,56,1.42,.05,.46]],
   orders:{line:[-31,-59],west:[5,-92],east:[68,-80],rear:[-60,-64],road:[-75,-28],upper:[-117,-76]}
 }
};

